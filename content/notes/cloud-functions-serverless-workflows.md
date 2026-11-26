## Introduction

A mobile app eventually needs code that must not run on the device: awarding points when an order is written, calling a payment provider with a secret key, or deleting expired data every night. Cloud Functions for Firebase is the usual home for this work in a Firebase app, because it already understands Firestore events, Firebase Auth users and App Check tokens.

Writing a function that runs is easy. The harder part is writing one that behaves correctly when Google delivers the same event twice, when a client calls it with a forged payload, and when nobody is using the app at 3 a.m. but you are still paying for an idle instance. This article covers 2nd gen functions with `firebase-functions` v7 and the Admin SDK, written in TypeScript.

## How 2nd gen functions run

2nd gen functions are deployed as Cloud Run services, and event triggers are delivered through Eventarc. That has three practical consequences.

- **One instance can serve many requests at once.** The `concurrency` option defaults to 80 when the function has at least one vCPU. Module-level state is shared between concurrent invocations, so treat it as a cache, never as per-request storage.
- **Event delivery is at-least-once.** A Firestore trigger can fire more than once for the same write. It is rare, but it is in the contract.
- **Retries are off by default.** If an event handler throws, the event is dropped unless you set `retry: true`. With retries on, 2nd gen functions retry with exponential backoff for up to 24 hours.

The package exposes the 2nd gen API from `firebase-functions/v2/firestore`, `firebase-functions/v2/https` and `firebase-functions/v2/scheduler`. In v7 the root entry point is 2nd gen as well, so the shorter `firebase-functions/https` paths used in the current docs resolve to the same code. Pick one style; the explicit `v2` paths make the generation obvious in review. Parameters and secrets come from `firebase-functions/params`.

## Implementation approach

### Idempotent Firestore triggers

Every CloudEvent carries a unique `event.id`, and that ID stays the same when the event is redelivered or retried. Record it in the same transaction as the side effect, and a duplicate delivery becomes a no-op.

```ts
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { initializeApp } from "firebase-admin/app";
import {
  getFirestore, FieldValue, Timestamp,
} from "firebase-admin/firestore";

initializeApp();
const db = getFirestore();
const DAY_MS = 24 * 60 * 60 * 1000;

export const onOrderCreated = onDocumentCreated(
  { document: "orders/{orderId}", region: "asia-south1", retry: true },
  async (event) => {
    const order = event.data?.data();
    if (!order) return;

    const marker = db.doc(`processedEvents/${event.id}`);
    const user = db.doc(`users/${order.userId}`);

    await db.runTransaction(async (tx) => {
      if ((await tx.get(marker)).exists) return; // duplicate delivery
      tx.update(user, { orderCount: FieldValue.increment(1) });
      tx.set(marker, {
        expireAt: Timestamp.fromMillis(Date.now() + 2 * DAY_MS),
      });
    });
  },
);
```

Add a Firestore TTL policy on `expireAt` so the marker collection cleans itself up. Two days is longer than the 24-hour retry window, and that is the only property the marker needs.

Deploy the function in the same region as your Firestore database. A trigger in another region still works, but every event then crosses regions, which adds latency to work the user may be waiting to see.

When the side effect is outside Firestore, such as a payment API call or an FCM send, a transaction cannot cover it. In that case, pass `event.id` as the provider's idempotency key if it supports one. If it does not, write the marker first with `create()`, which fails if the document exists, and accept that a crash between the marker and the call can lose that one side effect. Decide deliberately which failure you prefer, a duplicate or a miss.

### Callable functions with Auth and App Check

Callable functions verify the Firebase ID token and the App Check token for you. Your handler still has to authorise the user and validate every field it receives.

```ts
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";

const couponApiKey = defineSecret("COUPON_API_KEY");

export const redeemCoupon = onCall(
  {
    region: "asia-south1",
    enforceAppCheck: true,      // reject missing or invalid tokens
    consumeAppCheckToken: true, // replay protection, costs latency
    secrets: [couponApiKey],
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Sign in first.");
    }
    if (request.app?.alreadyConsumed) {
      throw new HttpsError("permission-denied", "Token replayed.");
    }
    const code: unknown = request.data?.code;
    if (typeof code !== "string" || !/^[A-Z0-9]{4,16}$/.test(code)) {
      throw new HttpsError("invalid-argument", "Invalid code.");
    }
    // applyCoupon is your own service call; the secret is only
    // readable at runtime, inside the handler
    const redeemed = await applyCoupon(
      couponApiKey.value(), request.auth.uid, code,
    );
    return { redeemed };
  },
);
```

Throw `HttpsError` for anything the client should see. Any other error reaches the client as a generic `internal` error, which is what you want for unexpected failures.

Replay protection (`consumeAppCheckToken`) makes an extra call to the App Check backend on every request, and it forces the client to fetch a fresh limited-use token. Reserve it for low-volume, high-value operations like this one. In React Native Firebase, the client has to opt in to limited-use tokens.

```ts
import { getApp } from "@react-native-firebase/app";
import {
  getFunctions, httpsCallable,
} from "@react-native-firebase/functions";

const functions = getFunctions(getApp(), "asia-south1");
const redeem = httpsCallable<{ code: string }, { redeemed: boolean }>(
  functions,
  "redeemCoupon",
  { limitedUseAppCheckTokens: true },
);

export async function redeemCoupon(code: string) {
  const { data } = await redeem({ code });
  return data.redeemed;
}
```

The region passed to `getFunctions` must match the deployed region, or the call fails with `not-found`.

### Scheduled jobs

`onSchedule` creates a Cloud Scheduler job. Process work in bounded batches so that one run stays well inside the timeout.

```ts
import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger } from "firebase-functions";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

export const purgeExpiredInvites = onSchedule(
  {
    schedule: "every day 03:00",
    timeZone: "Asia/Kolkata",
    region: "asia-south1",
    retryCount: 2,
  },
  async () => {
    const db = getFirestore();
    const now = Timestamp.now();
    let deleted = 0;
    for (;;) {
      const snap = await db.collection("invites")
        .where("expiresAt", "<", now).limit(400).get();
      if (snap.empty) break;
      const batch = db.batch();
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      deleted += snap.size;
    }
    logger.info("purged invites", { deleted });
  },
);
```

Deleting a document that is already gone changes nothing, so this job is idempotent and `retryCount` is safe. A job that sends a daily digest is different: retry it only if it records who has already received it.

## Common mistakes and pitfalls

- **Writing back to the triggering document without a guard.** An `onDocumentWritten` trigger that updates its own document fires itself again. Compare `event.data.before` and `after`, and return early when nothing you care about changed.
- **Trusting `request.data`.** The callable SDK checks who is calling, not what they sent. Validate types, lengths and ownership as strictly as in any public API. The same applies to the REST APIs described in [Building Secure REST APIs with Node.js and Express](/notes/secure-rest-apis-node-express).
- **Assuming event order.** Firestore triggers are not delivered in order. Two rapid updates can arrive reversed, so derive state from the current document rather than from the sequence of events.
- **Floating promises.** If the handler returns before an `await` finishes, the instance can be throttled or recycled mid-write. Await everything, or the work will fail intermittently.
- **Secrets in `.env` files or code.** `defineSecret` stores the value in Cloud Secret Manager and binds it only to the functions that list it in `secrets`. Set it with `firebase functions:secrets:set COUPON_API_KEY`.
- **Calling `.value()` at module load.** Parameter values are not available at deploy time, so read them inside the handler.
- **Duplicating Security Rules logic.** If a client could do the write directly under good rules, a function adds latency and cost for nothing. See [Firebase Authentication and Firestore Security](/notes/firebase-auth-firestore-security).

## Cost, cold starts and reliability

A cold start is mostly the time a new instance spends importing dependencies and initialising clients. Keep top-level imports lean, and import a heavy SDK that only one function needs dynamically inside that handler.

`minInstances` keeps instances warm, which removes cold starts for latency-sensitive callables. Warm instances are billed while idle, per function and per instance, so use it only where you have measured cold-start latency, and drive it from a parameter so staging can run with zero.

```ts
import { setGlobalOptions } from "firebase-functions/v2";
import { onCall } from "firebase-functions/v2/https";
import { defineInt } from "firebase-functions/params";

// Set per project in functions/.env.<projectId>
const checkoutWarm = defineInt("CHECKOUT_MIN_INSTANCES", {
  default: 0,
});

setGlobalOptions({
  region: "asia-south1",
  maxInstances: 20, // cap runaway scaling and cost
});

export const startCheckout = onCall(
  { minInstances: checkoutWarm, enforceAppCheck: true },
  async (request) => {
    // ...latency-sensitive work
    return { ok: Boolean(request.auth) };
  },
);
```

Set `maxInstances` on every function, because it is your circuit breaker against a retry storm or a client bug that calls a function in a loop. For background triggers, prefer a higher `concurrency` and fewer instances. For CPU-heavy work, lower concurrency and give each instance more memory.

## Testing and debugging

The Firebase Emulator Suite runs Functions, Firestore, Auth and Pub/Sub locally. Start it with `firebase emulators:start --only functions,firestore,auth`. Put secret values for local runs in `functions/.secret.local`, and never commit that file. In the app, point the SDKs at the emulator in development builds only.

```ts
import { Platform } from "react-native";
import { getApp } from "@react-native-firebase/app";
import {
  getFunctions, connectFunctionsEmulator,
} from "@react-native-firebase/functions";

if (__DEV__) {
  // 10.0.2.2 is the host machine as seen from the Android emulator.
  // A physical device needs your machine's LAN address instead.
  const host = Platform.OS === "android" ? "10.0.2.2" : "localhost";
  connectFunctionsEmulator(
    getFunctions(getApp(), "asia-south1"), host, 5001,
  );
}
```

Test idempotency directly. Invoke the trigger twice with the same event ID, using the `firebase-functions-test` package or by calling the handler's `run` method, and assert that the counter moved once. The emulator does not fire scheduled functions on a timer, so invoke them from `firebase functions:shell` locally, or force a run with `gcloud scheduler jobs run` in a staging project.

In production, use structured `logger` calls, with the event ID and uid as fields rather than text inside a string, so Cloud Logging can filter by them. Add an alert on the function's error rate. A trigger that throws without `retry: true` loses events silently, and its error rate is often the only signal you get.

## Key takeaways

- Treat every event trigger as at-least-once, and make it idempotent with `event.id` recorded in the same transaction as the side effect.
- Enable `retry: true` only after the handler is idempotent, and keep the region aligned with your Firestore database.
- In callable functions, check `request.auth`, enforce App Check, and still validate every field of `request.data`.
- Keep secrets in Secret Manager with `defineSecret`, and read them inside handlers.
- Set `maxInstances` everywhere, and use `minInstances` only where measured latency justifies paying for idle instances.
- Exercise triggers, callables and duplicate deliveries in the Emulator Suite before deploying.
