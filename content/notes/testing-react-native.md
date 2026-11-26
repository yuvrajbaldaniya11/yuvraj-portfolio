## Introduction

React Native apps are awkward to test for a specific reason: much of the behavior that matters sits behind native code that does not exist under Jest. That includes push tokens, secure storage, navigation transitions, permissions and the real network. Two failure modes are common: snapshot tests that break on every style tweak, and a large end-to-end suite that is slow and fails at random.

A mix that works in practice has three layers. Plain unit tests cover logic. React Native Testing Library (RNTL) covers screens, with native modules mocked at clear boundaries and the network mocked at the HTTP level. A thin layer of end-to-end flows runs on real builds. This article sets that up with Jest, RNTL 14 and MSW, and compares Maestro and Detox for the end-to-end layer.

## What each layer is for

- **Unit tests** cover pure code: DTO mappers, validation, price and date formatting, reducers and state machines. They are fast, deterministic and cheap to keep.
- **Component and screen tests** render real components in Jest through a test renderer, query them the way a user would (by role, label or text) and interact with them using `userEvent`. They catch most UI logic bugs, such as broken loading and error states or form validation, in milliseconds.
- **End-to-end tests** drive a real binary on an emulator or simulator. They are the only layer that exercises native modules, the real navigation stack, permissions and the release build configuration. They are also the slowest and most brittle, so keep them for a handful of critical journeys: sign in, the core purchase or creation flow, and a deep link or two.

The proportion matters more than the tool: rely mostly on end-to-end tests and the suite is slow and flaky, rely only on Jest and native configuration bugs reach users.

RNTL 14 is a significant release. It requires React 19 and React Native 0.78 or later, it renders through the `test-renderer` package instead of the deprecated `react-test-renderer`, and `render`, `fireEvent`, `renderHook` and `act` are now async. Every `render` must be awaited. Teams still on React 18 stay on RNTL 13, and the project ships codemods (`rntl-v14-update-deps`, `rntl-v14-async-functions`) for the migration.

## Setting up Jest and RNTL

From React Native 0.85 the Jest preset lives in the `@react-native/jest-preset` package, and the old `react-native` preset was removed in 0.87. Expo projects use `jest-expo` instead. Install `@testing-library/react-native` and the `test-renderer` line that matches your React minor version, as described in the RNTL migration guide.

```js
// jest.config.js
const transpile = [
  '(jest-)?react-native',
  '@react-native(-community)?',
  '@react-navigation',
  '@react-native-firebase',
].join('|');

module.exports = {
  preset: '@react-native/jest-preset', // 'jest-expo' for Expo apps
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  transformIgnorePatterns: [`node_modules/(?!(${transpile})/)`],
};
```

Many React Native libraries publish untranspiled code, which is why `transformIgnorePatterns` needs an allow-list. When Jest reports `SyntaxError: Cannot use import statement outside a module` from `node_modules`, the fix is usually to add that package here.

### Mocking native modules at the right boundary

Under Jest there is no native side, so modules that call native code must be mocked. The cleaner option is to mock your own wrapper, such as an `analytics` service, rather than the SDK, which keeps tests independent of SDK internals (see [Production-Ready React Native App Architecture](/notes/react-native-app-architecture)). Where a screen uses an SDK directly, mock only the functions it calls. Check first whether a library ships official Jest mocks.

```ts
// jest.setup.ts
import { server } from '@/test/server';

jest.mock('@/services/analytics', () => ({ track: jest.fn() }));

// React Native Firebase modular API: mock only what the app calls
jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: jest.fn(() => ({})),
  getToken: jest.fn(async () => 'test-fcm-token'),
  onMessage: jest.fn(() => jest.fn()),
  onNotificationOpenedApp: jest.fn(() => jest.fn()),
  getInitialNotification: jest.fn(async () => null),
}));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

### Mocking the network with MSW

Stubbing `fetch` or your API module with `jest.fn()` tests your assumptions about the API rather than your code's handling of it. Mock Service Worker intercepts requests at the network level in Node, so the real HTTP client, headers, JSON parsing and error mapping all run. The RNTL docs recommend it for this reason. The examples use the MSW 2.x API. MSW 3 is ESM-only, so read its migration guide and Jest setup notes before upgrading.

```tsx
// src/test/server.ts
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const API = 'https://api.example.com';
export const orders = [
  { _id: 'o1', total_paise: 49900, status: 'PAID',
    created_at: '2026-01-05T10:00:00Z' },
];

export const server = setupServer(
  http.get(`${API}/orders`, () => HttpResponse.json(orders)),
);

// src/test/render.tsx
import type { ReactElement } from 'react';
import { render } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

export function renderWithProviders(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}
```

A fresh `QueryClient` per test prevents cached data leaking between tests. Turning retries off makes error states appear immediately instead of after TanStack Query's backoff.

### A screen test with userEvent

```tsx
// src/features/orders/screens/OrdersScreen.test.tsx
import { screen, userEvent } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { API, server } from '@/test/server';
import { renderWithProviders } from '@/test/render';
import { OrdersScreen } from './OrdersScreen';

test('lists orders from the API', async () => {
  await renderWithProviders(<OrdersScreen />);
  expect(await screen.findByText('Order o1')).toBeOnTheScreen();
});

test('recovers from a failed load', async () => {
  server.use(
    http.get(
      `${API}/orders`,
      () => new HttpResponse(null, { status: 500 }),
      { once: true },
    ),
  );
  const user = userEvent.setup();
  await renderWithProviders(<OrdersScreen />);

  await user.press(await screen.findByRole('button', { name: 'Retry' }));

  expect(await screen.findByText('Order o1')).toBeOnTheScreen();
});
```

`findByRole('button', { name: 'Retry' })` only matches if the pressable declares `role="button"` (or `accessibilityRole`). That is a useful side effect, because tests that query by role push the app toward accessible markup. `userEvent.press` runs the full press-in and press-out sequence, so it takes at least 130 ms per press. With Jest fake timers, `userEvent.setup()` advances the timers for you.

## End-to-end: Maestro or Detox

| Concern | Maestro | Detox |
| --- | --- | --- |
| Test format | YAML flows | JavaScript or TypeScript with Jest |
| App setup | Works on any built app | Native build configuration required |
| Waiting | Retries and tolerates delays | Waits until the app is idle |
| Strength | Fast to write, readable by QA | Deterministic, programmable, deep app control |
| Cost | Less control of app internals | Heavier setup and upgrade maintenance |

Maestro treats the app as a black box and is quick to adopt, which suits a small suite of critical flows. Detox is a gray-box tool: it waits until the app is idle, which removes a class of timing flakiness, but it is coupled to React Native internals, so check its compatibility notes when you upgrade React Native.

```yaml
# e2e/sign-in-and-deep-link.yaml
appId: com.example.app
---
- launchApp:
    clearState: true
- tapOn: "Email"
- inputText: "qa+e2e@example.com"
- tapOn: "Password"
- inputText: ${PASSWORD}
- tapOn: "Sign in"
- assertVisible: "Your orders"
- openLink: "myapp://orders/42"
- assertVisible: "Order 42"
```

Run end-to-end tests against a release-like build pointed at a staging backend with seeded accounts, because minification and release configuration differ from debug builds. The deep link step exercises the routing described in [React Navigation, Authentication Flows and Deep Linking](/notes/react-navigation-auth-deep-linking).

## Common mistakes and pitfalls

- **Missing `await` on RNTL 14 APIs.** An un-awaited `render` or `fireEvent` leads to intermittent failures and `act` warnings. Turn on ESLint's `@typescript-eslint/no-floating-promises` rule in test files.
- **Querying by `testID` first.** Prefer role, label and text, and use `testID` as a last resort.
- **Large snapshots.** They fail on every visual change and get updated without being reviewed. Snapshot small, stable output, if anything.
- **Asserting implementation details.** Checking a component's state or how many times a hook ran couples tests to internals.
- **Leaking state between tests.** Shared `QueryClient` instances, module-level stores and handlers left over in `server.use` produce order-dependent failures.
- **Mocking everything.** If a test mocks the HTTP client, the store and the hook, it tests only the mocks.

## Keeping the suite fast and trustworthy

Reliability is about the suite as well as the app. Fail on unhandled requests (`onUnhandledRequest: 'error'` in MSW 2), so that a forgotten mock cannot silently hit a real server. Treat `act` and console errors as failures. Run Jest on every pull request, and run the end-to-end suite on merges or nightly builds. A flaky test should be quarantined and fixed, because a suite that is allowed to fail at random stops catching real regressions. Keep test credentials and staging URLs in CI secrets, never in flows committed to the repo.

## Testing and debugging

When a test fails, look at what the test actually sees. `screen.debug()` prints the rendered host tree. Remember that RNTL 14 renders only host elements, so composite component names do not appear. A missing element often turns out to be hidden content or a role that was never declared. For `act` warnings, find the state update that happens after the test finished, which is usually an unmocked request or an unawaited interaction. In Maestro, `maestro studio` lets you inspect the view hierarchy and build selectors interactively. Detox can record videos and screenshots of failing runs as artifacts.

## Key takeaways

- Use three layers: unit tests for logic, RNTL for screens and a thin end-to-end layer for critical journeys.
- RNTL 14 needs React 19 and `test-renderer`, and its `render`, `fireEvent` and `act` APIs must be awaited.
- Query by role, label and text, and drive interactions with `userEvent`.
- Mock native code at your own service boundaries, and mock the network with MSW rather than stubbing `fetch`.
- Choose Maestro for quick black-box flows, or Detox for gray-box synchronization and deeper control.
- Run end-to-end tests on release-like builds, and fail tests on unhandled requests.
