## Introduction

A mobile release cannot be rolled back. Once a build is on users' devices, a bad feature stays until people update, and many never do. Firebase Remote Config gives you a server-side lever: values the app reads at runtime and you change from the console without a new build. Used well, it supports feature flags, staged rollouts and kill switches. Used carelessly, it adds a network dependency to startup, values that change mid-task, and typos that break production faster than any code change.

This article uses the React Native Firebase v27 modular API (`@react-native-firebase/remote-config`). The aim is a setup that fails safe: if a fetch fails or a value is malformed, the app still behaves correctly.

## How a value is resolved

Remote Config keeps three layers on the device:

1. **In-app defaults**, which you ship in the binary and set with `defaultConfig`.
2. **Fetched values**, which are downloaded and cached but not yet visible to the app.
3. **Active values**, which are the fetched values after `activate`. Reads return these.

A read returns the active remote value if one exists, otherwise the in-app default, otherwise a static zero value: an empty string, `0` or `false`. `getValue(rc, key).getSource()` tells you which one you got: `'remote'`, `'default'` or `'static'`. A `'static'` result usually means the key is missing from your defaults, which is a bug.

Fetching and activating are separate on purpose. `fetchConfig` downloads values. `activate` applies them. `fetchAndActivate` does both. Keeping them separate lets you decide *when* values change, which is the key to avoiding UI flicker.

Fetches are rate-limited on the client. The minimum fetch interval in React Native Firebase defaults to 12 hours, and a fetch inside that window returns cached values. Lower it during development to see changes immediately. In production, keep it long enough that you are not fetching on every launch. Excessive fetching gets throttled, which shows up as `lastFetchStatus === 'throttled'`.

## Implementation

### Defaults and settings

Defaults are not a fallback you add later. They are the configuration your app runs on whenever the network is unavailable, which includes the first launch on a plane. Design every boolean so that `false` is the safe state. Then a missing or unparseable value, which reads as `false`, turns a feature off. It never turns one on. A kill switch is named `checkout_disabled`, not `checkout_enabled`.

```ts
import {
  activate,
  fetchConfig,
  getRemoteConfig,
} from '@react-native-firebase/remote-config';

// Every flag is designed so that `false` is the safe state.
export const DEFAULTS = {
  new_checkout_enabled: false,
  checkout_disabled: false, // kill switch
  search_page_size: 20,
  home_layout: 'classic',
};

export type ConfigKey = keyof typeof DEFAULTS;

export async function initRemoteConfig(): Promise<void> {
  const rc = getRemoteConfig();
  rc.settings = {
    minimumFetchIntervalMillis: __DEV__ ? 0 : 60 * 60 * 1000,
    fetchTimeoutMillis: 10_000,
  };
  rc.defaultConfig = DEFAULTS;
  // Apply what the previous session fetched, then fetch for next launch.
  await activate(rc).catch(() => false);
  fetchConfig(rc).catch(err => console.warn('Remote Config fetch', err));
}
```

This is Firebase's "load new values for next startup" strategy. Startup never waits on the network, and values never change while the app is open. The cost is that a change reaches a given user on their second launch after you publish it. If you need fresh values on the first screen, as A/B tests that assign users at startup often do, use `fetchAndActivate` behind the splash screen instead, with a short timeout. The default fetch timeout of one minute is far too long to block startup.

The `settings` and `defaultConfig` setters write to native code asynchronously; React Native Firebase queues those writes so a following `activate` or fetch sees them.

### Typed, validated access

Console values are strings typed by people. `asNumber()` returns `0` for anything that is not a number, and `asBoolean()` returns `false` for anything outside a small set of truthy strings. A typo therefore does not throw. It becomes a valid-looking wrong value. Wrap reads in functions that validate the value and fall back to the shipped default.

```ts
import {
  getRemoteConfig,
  getValue,
} from '@react-native-firebase/remote-config';
import { DEFAULTS, type ConfigKey } from './remoteConfig';

const HOME_LAYOUTS = ['classic', 'compact'] as const;
type HomeLayout = (typeof HOME_LAYOUTS)[number];

function raw(key: ConfigKey): string {
  return getValue(getRemoteConfig(), key).asString().trim().toLowerCase();
}

export function flag(key: 'new_checkout_enabled' | 'checkout_disabled') {
  const value = raw(key);
  if (value === 'true') return true;
  if (value === 'false') return false;
  return DEFAULTS[key]; // malformed value: keep the shipped default
}

export function searchPageSize(): number {
  const n = Number(raw('search_page_size'));
  return Number.isInteger(n) && n >= 5 && n <= 100
    ? n
    : DEFAULTS.search_page_size;
}

export function homeLayout(): HomeLayout {
  const value = raw('home_layout');
  return (HOME_LAYOUTS as readonly string[]).includes(value)
    ? (value as HomeLayout)
    : 'classic';
}
```

Components call `flag('new_checkout_enabled')`, never `getValue` with a string literal, so renaming a key is a compile error, and the clamp stops `search_page_size` from being set to 10,000.

### Conditions, percentile rollouts and kill switches

Conditions in the console decide which users get which value. Useful targeting includes platform, app version, country, language, Analytics audiences and user properties, custom signals set from the client with `setCustomSignals`, and **user in random percentile**. The percentile condition hashes each app instance into a stable bucket, so a user who is in the 5% group stays in it as you widen the rollout to 20% and then 50%. Firebase's Rollouts feature builds on this and adds monitoring through Crashlytics and Analytics. Check the [Remote Config documentation](https://firebase.google.com/docs/remote-config) for the current condition types.

A staged rollout then looks like this:

1. Ship the feature behind `new_checkout_enabled`, with a default of `false`.
2. Enable it for internal testers through a user property or custom signal.
3. Enable it for a small random percentile and watch crash-free users and the relevant funnel.
4. Widen in steps. If the metrics turn, set the value back to `false`.

A kill switch is the same mechanism pointed the other way: a flag that disables an existing feature, such as a payment method with a broken integration, without a release. Combine it with an app-version condition to target only the build that is broken. Kill switches work only if the code path they guard is tested with the switch on before you need it.

### Real-time updates without flicker

React Native Firebase supports real-time Remote Config through `onConfigUpdate`. The SDK keeps a connection open, fetches published changes automatically and bypasses the minimum fetch interval. It does **not** activate them. That is left to you, which is how you avoid flicker.

```ts
import {
  activate,
  getRemoteConfig,
  onConfigUpdate,
} from '@react-native-firebase/remote-config';

// Keys important enough to change the UI mid-session.
const URGENT = new Set(['checkout_disabled']);

export function listenForUrgentConfig(onActivated: () => void) {
  const rc = getRemoteConfig();
  return onConfigUpdate(rc, {
    next: update => {
      const keys = [...update.getUpdatedKeys()];
      if (!keys.some(key => URGENT.has(key))) return; // wait for relaunch
      // activate() applies *every* pending change, not just urgent keys.
      activate(rc)
        .then(() => onActivated())
        .catch(err => console.warn('Remote Config activate', err));
    },
    error: err => console.warn('Remote Config realtime', err.code),
    complete: () => {},
  });
}
```

`onActivated` should bump a version counter, for example in a small store read with `useSyncExternalStore`, so that screens which read flags re-render. Screens that are in the middle of a task, such as a form or a checkout step, should keep the values they started with until the user leaves. Unsubscribe when the app no longer needs real-time updates, because the open connection costs battery and data.

## Common mistakes and pitfalls

- Reading a key that has no in-app default, so it silently becomes `''`, `0` or `false`.
- Calling `fetchAndActivate` and then rendering. This produces a visible jump when the fetch resolves after the first frame.
- Using a minimum fetch interval of `0` in production builds.
- Using Remote Config for secrets. Values are delivered to every client and are readable.
- Using Remote Config for per-user entitlements. Conditions are targeting, not authorization. Enforce access on the server.
- Leaving dead flags in place after a rollout completes. Delete the flag, its default and the old code path.

## Reliability and safety

Treat a console publish as a production deploy. Remote Config keeps a version history and supports rollback to a previous template, so know where that button is before you need it. Restrict who can publish, and prefer changing conditions over editing values that all users share. Keep a single source of truth for keys and defaults in code, and consider a native defaults resource, loaded with `setDefaultsFromResource`, only if native code also needs the values. Flags that gate monetization, such as ad frequency, deserve the same staged rollout as features. The trade-offs are covered in [Ad Placement, User Experience and Revenue Optimization](/notes/ad-placement-ux-revenue).

## Testing and debugging

Unit-test the typed accessors with a mocked `getValue` that returns malformed strings, empty strings and out-of-range numbers, and assert that each falls back to its default. For integration checks, a debug build with a `0` fetch interval, plus a condition that targets your own devices through a custom signal or user property set in debug builds, lets you flip values and watch the result on the next fetch. Log `getSource()` and `lastFetchStatus` in a debug screen. Together they answer most "why is my flag not changing" questions: a stale fetch, throttling, a value that was fetched but not activated, or a missing default. Before every rollout, also run the app with the network disabled to confirm that the defaults alone produce a working app.

## Key takeaways

- In-app defaults are your production configuration whenever the network fails. Make `false` the safe state.
- Separate fetching from activating, and activate at moments when changes will not jar the user.
- Wrap all reads in typed, validated accessors that fall back to defaults.
- Use percentile conditions for staged rollouts and app-version conditions to aim kill switches.
- Use `onConfigUpdate` for urgent changes only. Remember that `activate` applies every pending change.
- Treat publishing like a deploy, with restricted access, review and a known rollback path.
