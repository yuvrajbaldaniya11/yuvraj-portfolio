## Introduction

Push notifications look simple in a demo. In production, the same message has to work with the app in the foreground, in the background or fully quit, on Android and iOS, and after the user has denied the permission, reinstalled the app or switched accounts. Many push bugs appear only in release builds, with the app killed, on one platform.

This article covers a production setup built on Firebase Cloud Messaging (FCM) for delivery and Notifee for display. It uses the React Native Firebase v27 modular API and `@notifee/react-native` 9.x.

> **Warning:** Notifee is no longer actively maintained: a notice saying so was added to its README in April 2026, and the repository is now archived. Its maintainers point to `expo-notifications`, and a community fork, `react-native-notify-kit`, says it is a drop-in replacement. The concepts below apply to all three. For a new project, check the [Notifee repository](https://github.com/invertase/notifee) and choose deliberately instead of defaulting to it.

## How FCM delivers messages

FCM has two payload shapes, and the choice between them decides who displays the notification.

- A **notification message** has a `notification` block. While the app is in the background or quit, the operating system displays it for you, and you cannot run code first.
- A **data-only message** has only a `data` block of string key-value pairs. Nothing is displayed unless your code displays it, which gives you full control over channels, grouping, actions and deduplication.

React Native Firebase sends both shapes to two entry points: `onMessage` in the foreground, where nothing is displayed automatically, and `setBackgroundMessageHandler` in the background and quit states. Data-only messages are treated as low priority and may never reach the handler unless they set `priority: "high"` on Android and `content-available` on iOS. Even then, iOS treats background pushes as best effort, throttling them and withholding them when Background App Refresh is off.

A common pattern is to send data-only on Android, where your handler can display it through Notifee, and an APNs alert on iOS, which the system displays reliably even when the app is not running. One FCM HTTP v1 message can carry both through platform overrides:

```json
{
  "message": {
    "token": "<registration token>",
    "data": {
      "type": "chat",
      "threadId": "t_42",
      "title": "Asha",
      "body": "Running 10 minutes late"
    },
    "android": { "priority": "high" },
    "apns": {
      "payload": {
        "aps": {
          "alert": { "title": "Asha", "body": "Running 10 minutes late" },
          "mutable-content": 1
        }
      }
    }
  }
}
```

## Implementation

### Register handlers before the app

On Android, a background message can start the JavaScript runtime headlessly, with no UI mounted. The handler must therefore be registered at module scope in `index.js`, not inside a component. The same applies to Notifee's background event handler, which runs when the user presses an action button without opening the app.

```js
import { AppRegistry } from 'react-native';
import {
  getMessaging,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import notifee, { EventType } from '@notifee/react-native';
import { displayFromMessage } from './src/notifications/display';
import { markThreadRead } from './src/api/devices';
import App from './App';
import { name as appName } from './app.json';

setBackgroundMessageHandler(getMessaging(), async message => {
  // With a `notification` block the OS already displayed it.
  if (!message.notification) await displayFromMessage(message);
});

notifee.onBackgroundEvent(async ({ type, detail }) => {
  const { notification, pressAction } = detail;
  if (
    type === EventType.ACTION_PRESS &&
    pressAction?.id === 'mark-read' &&
    notification?.id
  ) {
    await markThreadRead(notification.data?.threadId);
    await notifee.cancelNotification(notification.id);
  }
});

AppRegistry.registerComponent(appName, () => App);
```

On iOS, a background message can launch the app and mount your root component invisibly, running effects and analytics. React Native Firebase documents an `isHeadless` launch prop and a `getIsHeadless` helper for skipping rendering in that case.

### Channels, display and permission

On Android 8 and later, every notification belongs to a channel whose importance and sound the user controls; once a channel exists, your code cannot change them. `createChannel` is idempotent, so call it before displaying. Split channels by purpose, such as messages, reminders and promotions, so a user can mute marketing without losing direct messages.

```ts
import notifee, {
  AndroidImportance,
  AuthorizationStatus,
} from '@notifee/react-native';
import type { RemoteMessage } from '@react-native-firebase/messaging';

export const CHANNELS = { messages: 'messages' } as const;

export async function displayFromMessage(msg: RemoteMessage) {
  const data = msg.data ?? {};
  const threadId = typeof data.threadId === 'string' ? data.threadId : null;
  if (!threadId) return; // unknown payload: show nothing
  await notifee.createChannel({
    id: CHANNELS.messages,
    name: 'Direct messages',
    importance: AndroidImportance.HIGH,
  });
  await notifee.displayNotification({
    id: `thread-${threadId}`, // a newer message replaces the old one
    title: msg.notification?.title ?? String(data.title ?? 'New message'),
    body: msg.notification?.body ?? String(data.body ?? ''),
    data: { type: 'chat', threadId },
    android: {
      channelId: CHANNELS.messages,
      pressAction: { id: 'default' }, // without this a tap does nothing
      actions: [{ title: 'Mark read', pressAction: { id: 'mark-read' } }],
    },
  });
}

export async function askForNotifications(): Promise<boolean> {
  // iOS prompt, and POST_NOTIFICATIONS on Android 13+ (targetSdk 33+).
  const { authorizationStatus } = await notifee.requestPermission();
  return authorizationStatus >= AuthorizationStatus.AUTHORIZED;
}
```

Since Android 13, `POST_NOTIFICATIONS` is a runtime permission, and a fresh install that targets API 33 or higher starts with notifications off. Notifee's `requestPermission` covers both the iOS prompt and the Android 13 runtime request. React Native Firebase now marks its own `requestPermission` as deprecated and recommends a dedicated permissions library. Ask in context, for example when the user turns on reminders, not on the first screen. A denial is hard to undo, because the user then has to go to system settings.

On iOS, FCM delivers through APNs. You need the Push Notifications capability, an APNs authentication key uploaded in the Firebase console, and the Background Modes "Remote notifications" setting if you rely on background data messages. React Native Firebase registers with APNs automatically by default.

### Token lifecycle

A registration token identifies an app install, not a user. The server needs to know which tokens belong to which signed-in user, and it must stop using tokens that are no longer valid.

```ts
import { useEffect } from 'react';
import {
  deleteToken,
  getMessaging,
  getToken,
  onTokenRefresh,
} from '@react-native-firebase/messaging';
import { registerDevice, unregisterDevice } from '../api/devices';

export function usePushTokenSync(userId: string | null) {
  useEffect(() => {
    if (!userId) return;
    const messaging = getMessaging();
    // Re-send on every launch so the server can refresh its timestamp.
    getToken(messaging)
      .then(token => registerDevice(userId, token))
      .catch(err => console.warn('FCM token unavailable', err));
    return onTokenRefresh(messaging, token => {
      registerDevice(userId, token).catch(() => {});
    });
  }, [userId]);
}

export async function detachDevice(userId: string) {
  const messaging = getMessaging();
  const token = await getToken(messaging);
  await unregisterDevice(userId, token); // server first
  await deleteToken(messaging); // then invalidate the token itself
}
```

Call `detachDevice` on sign-out. Otherwise the next person to use a shared device receives the previous user's messages.

> **Note:** FCM is moving from registration tokens to registration based on Firebase Installation IDs (FIDs). In React Native Firebase v27, `getToken`, `onTokenRefresh` and `deleteToken` are marked deprecated in favor of `register`, `onRegistered`, `unregister` and `onUnregistered`. Those work only after you opt in to Installation ID messaging, which is off by default. With the opt-in, the token APIs throw, and your backend has to send to an FID instead of a token. Plan it as a client and server migration. See the [server integration guide](https://rnfirebase.io/messaging/server-integration) and Firebase's [registration management guide](https://firebase.google.com/docs/cloud-messaging/manage-tokens).

### Handling taps

There are two ways a notification can be displayed, so there are two ways a tap arrives. Notifications you display with Notifee report presses through `onForegroundEvent` and, for a cold start, `getInitialNotification`. Notifications the operating system displays from a `notification` payload report through React Native Firebase's `onNotificationOpenedApp` and `getInitialNotification`. On iOS, Notifee 7 and later handles taps on remote notifications itself, so they arrive as Notifee `PRESS` events. Notifee's `getInitialNotification` is deprecated on iOS for the same reason.

```ts
import { useEffect } from 'react';
import notifee, { EventType } from '@notifee/react-native';
import {
  getInitialNotification,
  getMessaging,
  onNotificationOpenedApp,
} from '@react-native-firebase/messaging';
import { openFromPayload } from './routing';

// Mount once in the root component. openFromPayload queues the
// target until the navigation container is ready.
export function useNotificationTaps() {
  useEffect(() => {
    const messaging = getMessaging();
    notifee.getInitialNotification().then(initial => {
      if (initial) openFromPayload(initial.notification.data);
    });
    getInitialNotification(messaging).then(message => {
      if (message) openFromPayload(message.data);
    });
    const offNotifee = notifee.onForegroundEvent(({ type, detail }) => {
      if (type === EventType.PRESS) {
        openFromPayload(detail.notification?.data);
      }
    });
    const offFcm = onNotificationOpenedApp(messaging, message => {
      openFromPayload(message.data);
    });
    return () => {
      offNotifee();
      offFcm();
    };
  }, []);
}
```

`openFromPayload` should validate the payload before turning it into a route. Routing taps through the same path as deep links, including for signed-out users, is covered in [React Navigation, Authentication Flows and Deep Linking](/notes/react-navigation-auth-deep-linking).

### Scheduled notifications

For local reminders, Notifee's `createTriggerNotification` takes the notification plus a `TimestampTrigger`. Reusing a notification `id` replaces the pending trigger, which keeps rescheduling idempotent. On Android 12 and later, timestamp triggers depend on the exact-alarm permission. From Android 14, fresh installs of apps targeting API 33 or higher do not get it by default. Check `android.alarm` from `getNotificationSettings()` first, and open `openAlarmPermissionSettings()` only after explaining why. Notifee's manifest declares `SCHEDULE_EXACT_ALARM`, so review the [Android exact alarm guidance](https://developer.android.com/develop/background-work/services/alarms/schedule) and current Play policy. Notifee also documents a cap on active timestamp triggers, so schedule only the next occurrence of a long series.

## Common mistakes and pitfalls

- Registering `setBackgroundMessageHandler` inside a component, so quit-state messages are lost.
- Sending a `notification` block and also displaying the message yourself in the background handler, which produces duplicates.
- Forgetting `pressAction` on Android, so tapping the notification does nothing.
- Treating `data` values as typed. FCM data values are strings, so parse and validate them.
- Testing only on a debug build with the app open.
- Never deleting tokens on sign-out.

## Reliability and security

Make display idempotent: a stable notification `id` per conversation means a retried message replaces the notification instead of stacking. Keep secrets and sensitive content out of payloads, because notification text appears on the lock screen; send an identifier and fetch details after the app opens. On the server, store each token with a last-seen timestamp, prune stale ones, and delete tokens when FCM returns `UNREGISTERED`. Treat a push as a hint, not as guaranteed delivery. Anything the user must not miss should also exist in the app's own data. A [Cloud Function](/notes/cloud-functions-serverless-workflows) that sends pushes should be idempotent on retries.

## Testing and debugging

Test the full matrix: foreground, background and killed, for each payload type, on a physical Android device and iPhone, using release builds. Send test messages through the HTTP v1 API or a small Admin SDK script so the payload matches production; the console composer only sends notification messages. On Android, `adb logcat` shows headless task start-up and FCM delivery, and remember that after a force stop the app receives nothing until it is opened again. On iOS, confirm the APNs key and bundle ID match, and watch delivery in the Console app.

## Key takeaways

- Choose deliberately between notification and data-only payloads. Data-only messages give control but need high priority on Android and are best effort on iOS.
- Register background handlers in `index.js`, at module scope.
- Create purpose-specific Android channels and request notification permission in context.
- Sync tokens with the signed-in user, refresh them on every launch, and delete them on sign-out. Plan for FCM's move to Installation IDs.
- Handle taps from both display paths and route them through the same validated deep-link logic.
- Notifee is archived. Evaluate `expo-notifications` or a maintained fork for new work.
