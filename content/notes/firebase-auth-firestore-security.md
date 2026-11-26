## Introduction

Firestore lets a mobile app read and write the database directly, with no API server in between. That speeds up development, but it changes where security lives. Anyone can extract your Firebase config from the app bundle and call Firestore with their own code, so client-side checks, hidden buttons and TypeScript types protect nothing. The only authorization that counts runs on Google's servers: Firestore Security Rules, evaluated against the identity Firebase Authentication attached to the request.

This article pairs the two with the React Native Firebase v27 modular API on the client, rules version 2 on the server, and `@firebase/rules-unit-testing` with the Emulator Suite for automated tests.

## The trust model

When a signed-in user calls Firestore, the SDK attaches a short-lived Firebase ID token. In the rules, that token's contents appear as `request.auth`:

- `request.auth.uid` is the user's stable ID, and the main key for ownership checks.
- `request.auth.token` holds verified claims such as `email_verified`, `firebase.sign_in_provider`, and any custom claims set from a trusted server.
- For unauthenticated requests, `request.auth` is `null`.

Rules see two versions of a document. `resource.data` is what is stored now. `request.resource.data` is what the document would be after the write succeeds. Reads and deletes check `resource`. Creates and updates check `request.resource`, and updates usually compare the two.

Two properties of the rules engine shape everything else. First, access is denied unless a rule explicitly allows it. Second, **rules are not filters**. For a query, Firestore checks whether every document the query *could* return is allowed. It does not silently drop the documents that are not allowed. A query for all notes fails, while a query for notes where `ownerId == uid` succeeds, because the rule can prove that every result belongs to the caller.

## Implementation

### Session state with modular Auth

The app needs three states: still restoring the session, signed out, and signed in. `onAuthStateChanged` fires once with the restored user or `null`, then again on every sign-in and sign-out, and returns its own unsubscribe function.

```ts
import { useEffect, useState } from 'react';
import {
  getAuth,
  onAuthStateChanged,
  type User,
} from '@react-native-firebase/auth';

type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: User };

export function useAuthUser(): AuthState {
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  useEffect(
    () =>
      onAuthStateChanged(getAuth(), user => {
        setState(
          user ? { status: 'signedIn', user } : { status: 'signedOut' },
        );
      }),
    [],
  );

  return state;
}
```

Render a splash screen while the status is `loading`. Do not render a sign-in screen, or users with a valid session see it flash. The navigator side of this is covered in [React Navigation, Authentication Flows and Deep Linking](/notes/react-navigation-auth-deep-linking).

### Owner-based rules with validation

Consider a notes app in which each note belongs to exactly one user. The rules have to enforce four things. Only the owner can read or delete a note. A note can be created only for yourself. Ownership can never change. And the document shape is fixed, with bounded string sizes and server-generated timestamps.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() {
      return request.auth != null;
    }
    function isOwner(data) {
      return signedIn() && data.ownerId == request.auth.uid;
    }
    function validNote(data) {
      return data.keys().hasOnly(
          ['ownerId', 'title', 'body', 'createdAt', 'updatedAt'])
        && data.title is string
        && data.title.size() > 0 && data.title.size() <= 120
        && data.body is string && data.body.size() <= 20000
        && data.updatedAt == request.time;
    }

    match /notes/{noteId} {
      allow read, delete: if isOwner(resource.data);
      allow create: if isOwner(request.resource.data)
        && validNote(request.resource.data)
        && request.resource.data.createdAt == request.time;
      allow update: if isOwner(resource.data)
        && request.resource.data.diff(resource.data).affectedKeys()
            .hasOnly(['title', 'body', 'updatedAt'])
        && validNote(request.resource.data);
    }
    // No other match blocks: every other path is denied.
  }
}
```

A few details matter here. `hasOnly` rejects unexpected fields, so a client cannot add `isAdmin: true` to a document that some other code later trusts. `affectedKeys().hasOnly(...)` allows an update to touch only the editable fields, which makes `ownerId` and `createdAt` immutable. Comparing timestamps with `request.time` forces the client to use `serverTimestamp()`, so a device with a wrong clock cannot backdate data. If a referenced field is missing, evaluation errors, and an error counts as a denial.

### Client code that matches the rules

The client has to write exactly the shape the rules expect and query in a way the rules can prove safe.

```ts
import { getAuth } from '@react-native-firebase/auth';
import {
  collection,
  doc,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from '@react-native-firebase/firestore';

const db = getFirestore();

export async function createNote(id: string, title: string) {
  const uid = getAuth().currentUser?.uid;
  if (!uid) throw new Error('Not signed in');
  await setDoc(doc(db, 'notes', id), {
    ownerId: uid,
    title,
    body: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export function watchMyNotes(uid: string, onChange: (n: number) => void) {
  // The filter must match the rule, or the whole query is rejected.
  const mine = query(collection(db, 'notes'), where('ownerId', '==', uid));
  return onSnapshot(mine, snap => onChange(snap.size));
}
```

### App Check

Rules decide *who* may access data. [App Check](https://firebase.google.com/docs/app-check) adds evidence that a request comes from your genuine app on a genuine device, using Play Integrity on Android and App Attest or DeviceCheck on Apple platforms. It raises the cost of scripted abuse that uses your public config. It does not replace rules, because a determined attacker can still drive the real app.

```ts
import { getApp } from '@react-native-firebase/app';
import {
  initializeAppCheck,
  ReactNativeFirebaseAppCheckProvider,
} from '@react-native-firebase/app-check';

// Call once at startup, before any Firestore, Functions or Storage use.
export function setUpAppCheck() {
  const provider = new ReactNativeFirebaseAppCheckProvider();
  provider.configure({
    android: { provider: __DEV__ ? 'debug' : 'playIntegrity' },
    apple: {
      provider: __DEV__ ? 'debug' : 'appAttestWithDeviceCheckFallback',
    },
  });
  return initializeAppCheck(getApp(), {
    provider,
    isTokenAutoRefreshEnabled: true,
  });
}
```

Debug builds use the debug provider, and you register their debug tokens in the Firebase console. Roll out in two steps. First ship the SDK and watch the App Check metrics until almost all traffic is verified. Then turn on enforcement for each product. Enforcing too early blocks users who are still on older app versions without App Check.

## Common mistakes and pitfalls

- Leaving test-mode rules, such as `allow read, write: if request.time < ...`, in place after launch.
- Writing `allow read, write: if request.auth != null;`. That lets every signed-in user read and overwrite everyone's data.
- Expecting rules to filter query results instead of matching the query's constraints to the rules.
- Validating on create but not on update, so a later update can rewrite the owner or add fields.
- Trusting `request.resource.data.role` or similar client-written fields for authorization. Roles belong in custom claims or in documents that only trusted servers write.
- Forgetting that the Admin SDK, in Cloud Functions or your own backend, bypasses rules entirely. Validate in that code path too.

## Security and reliability considerations

For roles such as admin or moderator, set custom claims from a trusted environment with the Admin SDK and check `request.auth.token.admin == true` in the rules. Claims reach the client only when the ID token refreshes, so after changing a role, call `getIdToken(user, true)` on the client or wait for the hourly refresh. Use `get()` and `exists()` in rules sparingly. Each lookup is billed as a document read, and the number of lookups per request is capped. If you require verified email for sensitive collections, check `request.auth.token.email_verified`. Finally, treat rules like code: keep `firestore.rules` in the repository, review changes, and deploy it from CI with `firebase deploy --only firestore:rules` instead of editing it in the console.

## Testing and debugging

Rules deserve automated tests because a one-character change can open the whole database. The Firestore emulator runs your rules locally, and `@firebase/rules-unit-testing` gives you contexts for specific users. The test below uses Vitest. Version 6 of the library targets the `firebase` 13 JS SDK, and version 5 targets `firebase` 12.

```ts
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, test } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-notes', // demo- prefix: never touches a real project
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
beforeEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

const newNote = (ownerId: string) => ({
  ownerId, title: 'Groceries', body: '',
  createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
});

test('only the owner can read, nobody can transfer', async () => {
  const alice = env.authenticatedContext('alice').firestore();
  const bob = env.authenticatedContext('bob').firestore();
  await assertSucceeds(setDoc(doc(alice, 'notes/n1'), newNote('alice')));
  await assertFails(getDoc(doc(bob, 'notes/n1')));
  await assertFails(setDoc(doc(bob, 'notes/n2'), newNote('alice')));
  const transfer = { ownerId: 'bob', updatedAt: serverTimestamp() };
  await assertFails(updateDoc(doc(alice, 'notes/n1'), transfer));
});
```

Run it with `firebase emulators:exec --only firestore "npx vitest run"` so the emulator starts and stops around the suite. Recent `firebase-tools` releases require Java 21 or later for the emulators. Write a failing case for every allow rule. A suite that only proves the happy path cannot catch a rule that is too loose. A useful check is to loosen a rule on purpose and confirm that a test fails. When a request is denied unexpectedly, the Emulator UI's Requests view shows which rule line evaluated to false, and the Rules Playground in the console can simulate a single request against deployed rules.

## Key takeaways

- Every Firestore request from the client is untrusted. Security Rules are the authorization layer.
- Key ownership on `request.auth.uid`, and make the owner field immutable.
- Validate document shape on create and update, with `hasOnly`, type and size checks, and `request.time`.
- Rules are not filters, so queries must include the constraints the rules depend on.
- Add App Check for evidence of a genuine app, and enforce it only after metrics confirm adoption.
- Test rules in the emulator with `@firebase/rules-unit-testing`, including the denial cases.
