## Introduction

Authentication and deep linking look like separate features, but they meet at the navigation root, and most of the bugs live there. Typical symptoms include a sign-in screen that flashes for a frame before the home screen appears, a back gesture that returns a signed-in user to the login form, and a notification tap that opens the app and then goes nowhere because the session was not restored yet.

This article covers how to model signed-in and signed-out navigators with React Navigation 7, restore a session behind the splash screen without flicker, configure deep links, universal links and Android App Links, and route a link or notification tap that arrives before the app knows who the user is.

## How React Navigation 7 handles auth state

The central idea is to stop navigating between auth and app screens at all. You **define which screens exist** based on state, and React Navigation reacts. When the user signs in, the signed-out screens are removed from the navigator and the signed-in screens are added. The navigator then shows the first available screen, and the old screens are no longer in the history, so the back gesture cannot return to them.

React Navigation 7 supports this in both of its APIs. In the static API, each screen or group takes an `if` hook, for example `if: useIsSignedIn`, and `createStaticNavigation` builds the container. In the dynamic API, you render screens conditionally inside the navigator. The examples here use the dynamic API.

Session restore is the other half. On a cold start, the app has to read a stored credential before it knows which set of screens to render. That read is asynchronous, so there is a third state, *restoring*, alongside signed in and signed out. Rendering any navigator during that state causes the flicker, so the native splash screen stays visible until the state is settled.

## Implementation

### Auth state with an explicit restoring phase

Model the three states as a discriminated union, so that no screen can read a user ID while the session is still restoring. The `tokenStore` wraps secure storage, such as `expo-secure-store` or `react-native-keychain`.

```tsx
// app/auth/AuthProvider.tsx (types)
type AuthState =
  | { status: 'restoring' | 'signedOut' }
  | { status: 'signedIn'; userId: string };

type AuthValue = AuthState & {
  signIn: (userId: string, refreshToken: string) => Promise<void>;
  signOut: () => Promise<void>;
};
```

The provider reads the stored session once and tells the pending-link module (shown later) whether a session is active.

```tsx
// app/auth/AuthProvider.tsx (continued)
import { createContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { tokenStore } from '@/services/tokenStore';
import { setSessionActive } from '../navigation/pendingLink';

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'restoring' });
  const update = (next: AuthState) => {
    setSessionActive(next.status === 'signedIn');
    setState(next);
  };

  useEffect(() => {
    // Local read only: no network on the critical path.
    tokenStore.read().then(
      (s) => update(
        s ? { status: 'signedIn', userId: s.userId } : { status: 'signedOut' },
      ),
      () => update({ status: 'signedOut' }),
    );
  }, []);

  const value = useMemo<AuthValue>(() => ({
    ...state,
    signIn: async (userId, refreshToken) => {
      await tokenStore.write({ userId, refreshToken });
      update({ status: 'signedIn', userId });
    },
    signOut: async () => {
      await tokenStore.clear();
      update({ status: 'signedOut' });
    },
  }), [state]);

  return <AuthContext value={value}>{children}</AuthContext>;
}
```

A `useAuth()` hook in the same file reads `AuthContext` with `use()` and throws if the provider is missing. Rendering `<AuthContext>` directly as a provider requires React 19.

The restore step trusts the locally stored session and does not wait for the network. Validating or refreshing the token happens in the background, through the HTTP client. If the refresh is rejected, the client calls `signOut()` and the navigator swaps back. The token mechanics are covered in [JWT Authentication for Mobile Applications](/notes/jwt-auth-mobile).

### The conditional root navigator

```tsx
// app/navigation/RootNavigator.tsx
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as SplashScreen from 'expo-splash-screen';
import { useAuth } from '../auth/AuthProvider';
import { linking } from './linking';
import type { RootStackParamList } from './types';
import { HelpScreen, HomeScreen, OrderScreen, SignInScreen } from './screens';

void SplashScreen.preventAutoHideAsync();
const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const auth = useAuth();
  if (auth.status === 'restoring') return null; // native splash stays up
  const signedIn = auth.status === 'signedIn';

  return (
    <NavigationContainer
      linking={linking}
      onReady={() => void SplashScreen.hideAsync()}
    >
      <Stack.Navigator>
        {signedIn ? (
          <Stack.Group>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Order" component={OrderScreen} />
          </Stack.Group>
        ) : (
          <Stack.Screen name="SignIn" component={SignInScreen} />
        )}
        <Stack.Screen
          name="Help"
          component={HelpScreen}
          navigationKey={signedIn ? 'user' : 'guest'}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
```

The splash is hidden in `onReady`, which fires after the container has resolved the initial URL and mounted the first screen. That gives one clean transition from splash to the correct screen. The `Help` screen is shared, and its `navigationKey` makes sure that it is reset rather than kept when the auth state flips. With React Native CLI, `react-native-bootsplash` plays the same role as `expo-splash-screen`.

### Linking config, notifications and pending links

The `linking` object maps URLs to screens. It also lets you replace the URL sources, so a notification tap can enter through the same path as a link. The notification's `data.url` holds a full app URL such as `myapp://orders/42`. A small service wraps the React Native Firebase modular messaging API, so the navigation code never imports the SDK directly.

```ts
// services/push.ts
import {
  getInitialNotification,
  getMessaging,
  onNotificationOpenedApp,
} from '@react-native-firebase/messaging';

const urlFrom = (data?: Record<string, unknown>) =>
  typeof data?.url === 'string' ? data.url : undefined;

export async function initialPushUrl() {
  return urlFrom((await getInitialNotification(getMessaging()))?.data);
}

export function onPushUrl(cb: (url: string | undefined) => void) {
  return onNotificationOpenedApp(getMessaging(), (m) => cb(urlFrom(m.data)));
}
```

The linking config then treats a push URL as one more URL source:

```ts
// app/navigation/linking.ts
import { Linking } from 'react-native';
import type { LinkingOptions } from '@react-navigation/native';
import { initialPushUrl, onPushUrl } from '@/services/push';
import { admit, setDeliver } from './pendingLink';
import type { RootStackParamList } from './types';
// SignIn, Home, Help: undefined; Order: { orderId: string }

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['myapp://', 'https://app.example.com'],
  config: {
    screens: {
      SignIn: 'login',
      Home: '',
      Order: 'orders/:orderId',
      Help: 'help',
    },
  },
  async getInitialURL() {
    const url = (await Linking.getInitialURL()) ?? (await initialPushUrl());
    return url ? admit(url) : undefined;
  },
  subscribe(listener) {
    setDeliver(listener);
    const handle = (url?: string) => {
      const next = url ? admit(url) : undefined;
      if (next) listener(next);
    };
    const sub = Linking.addEventListener('url', (e) => handle(e.url));
    const unsubscribePush = onPushUrl(handle);
    return () => {
      sub.remove();
      unsubscribePush();
      setDeliver(null);
    };
  },
};
```

When a signed-out user opens `myapp://orders/42`, the `Order` screen does not exist yet. The small module below holds that URL and replays it once the signed-in screens have mounted.

```ts
// app/navigation/pendingLink.ts
let sessionActive = false;
let pending: string | null = null;
let deliver: ((url: string) => void) | null = null;

const isPublic = (url: string) => /\/(login|help)\/?$/.test(url);

export function setSessionActive(active: boolean) {
  sessionActive = active;
  if (!active) pending = null;
}

/** Returns the URL to handle now, or holds it until sign-in. */
export function admit(url: string): string | undefined {
  if (sessionActive || isPublic(url)) return url;
  pending = url;
  return undefined;
}

export function setDeliver(fn: ((url: string) => void) | null) {
  deliver = fn;
}

/** Call from the first signed-in screen, e.g. in Home's useEffect. */
export function replayPendingLink() {
  const url = pending;
  pending = null;
  if (url) deliver?.(url);
}
```

`HomeScreen` calls `replayPendingLink()` in a mount effect. At that point the `Order` route is registered, so the replayed URL resolves normally. React Navigation 7 also has a built-in option for this case: `UNSTABLE_routeNamesChangeBehavior="lastUnhandled"` on the navigator restores the last state it could not handle, such as a deep link to a screen that was not rendered yet, once the available screens change. It was added in a 7.x minor release (`@react-navigation/core` 7.13), and the `UNSTABLE_` prefix means it may change without a major version bump, so pin your version if you rely on it.

If you display notifications with Notifee, the tap arrives through `notifee.getInitialNotification()` and the `EventType.PRESS` foreground and background events, not through Firebase. On iOS, Notifee 7+ also reports taps on remote notifications this way. Feed those into the same `admit` path. Notifee is no longer actively maintained, so check its status before adopting it; see [Production Push Notifications with FCM and Notifee](/notes/fcm-notifee-push-notifications).

### Universal links and App Links

Any app can register a custom scheme, but HTTPS links are verified against your domain. On iOS, you add the Associated Domains entitlement (`applinks:app.example.com`) and serve `apple-app-site-association` from `/.well-known/`. On Android, you add an intent filter with `android:autoVerify="true"` and serve `assetlinks.json` with your signing certificate's SHA-256 fingerprint. In Expo these go in `ios.associatedDomains` and `android.intentFilters` in the app config. When the app is not installed, the browser opens the URL, so that page should be a useful fallback.

## Common mistakes and pitfalls

- **Calling `navigate('Home')` after sign-in.** With conditional screens, the state change does the navigation. A manual navigate either errors or races the re-render.
- **Rendering a navigator while restoring.** This causes the sign-in flash. Return `null` and keep the native splash visible.
- **Blocking restore on the network.** A token refresh on the critical path turns a slow network into a slow launch, and offline into a sign-out.
- **Wrong fingerprint in `assetlinks.json`.** With Play App Signing, the key that signs the installed app is Google's app signing key, not your upload key. Use the fingerprint shown in Play Console.
- **Recreating `linking` on every render.** Define it at module level or memoize it, as the React Navigation docs advise.
- **Ignoring the cold start path.** `onNotificationOpenedApp` only covers taps while the app is in the background. Taps that launch the app arrive through `getInitialNotification`.

## Security and reliability

Treat every deep link as untrusted input. It can come from any website, message or other app. Validate parameters before you use them (an `orderId` should match the expected format), and rely on the server to authorize access to the resource. A link must never perform an action on its own: `myapp://pay?amount=…` should at most open a confirmation screen. For OAuth or magic-link redirects, use verified HTTPS links and PKCE rather than a custom scheme that another app could claim, and use the `linking.filter` option to keep those redirect URLs away from the navigator. On sign-out, clear the pending link, as `setSessionActive(false)` does here, so that one user's link is never replayed into another user's session.

## Testing and debugging

Unit-test the link mapping without a device. `getStateFromPath` from `@react-navigation/native` turns a path and your `linking.config` into a navigation state, so you can assert that `orders/42` resolves to `Order` with `{ orderId: '42' }`. For the auth flow, render `RootNavigator` with React Native Testing Library and a mocked `tokenStore`, then check that the right first screen appears for each stored session (see [Testing React Native Applications Effectively](/notes/testing-react-native)). On devices, fire links from the command line:

```bash
# Android: open a link on a running emulator or device
adb shell am start -W -a android.intent.action.VIEW \
  -d "myapp://orders/42" com.example.app

# Android 12+: check App Links verification state
adb shell pm get-app-links com.example.app

# iOS Simulator
xcrun simctl openurl booted "https://app.example.com/orders/42"
```

Test each link with the app killed, in the background and in the foreground, then repeat signed out. These are separate code paths, and cold start is the one that usually breaks.

## Key takeaways

- Define screens by auth state, and let React Navigation 7 switch between them. Never navigate manually between the auth and app stacks.
- Model a *restoring* state, keep the native splash up during it, and hide it in `onReady`.
- Restore from local storage first and validate the token in the background.
- Route links and notification taps through one `linking` config using `getInitialURL` and `subscribe`.
- Hold links that need auth and replay them after sign-in, or use the experimental `lastUnhandled` behavior knowingly.
- Treat deep links as untrusted input, and verify HTTPS links for anything sensitive.
