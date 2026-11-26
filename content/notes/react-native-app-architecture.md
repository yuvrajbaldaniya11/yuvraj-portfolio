## Introduction

Many React Native codebases lose their shape in the months after the first release. A screen calls `fetch` directly, a second screen copies the response mapping, a native SDK is imported in twelve places, and a small backend change turns into a hunt across the tree.

Architecture in a mobile app is mostly about one question: when something changes, how many files have to change with it? A renamed backend field, a new analytics vendor or a breaking SDK major should each stay local. This article describes a feature-first layout with explicit boundaries between screens, state, services and native modules. It assumes React Native 0.82+ with TypeScript, where the New Architecture is the only option.

## Layers and the direction of dependencies

It helps to think in four kinds of code, each with a different reason to change:

- **Screens and components** change when the design or the flow changes.
- **Feature logic and state** change when product rules change: what an order is, when it can be cancelled.
- **Services** change when infrastructure changes: the HTTP client, storage, analytics, crash reporting.
- **Native modules and SDKs** change on their vendor's schedule, often with breaking majors.

The rule that keeps these apart is the direction of imports: screens import feature hooks, hooks import services, services wrap native SDKs, and nothing points the other way. When the arrows only point inward, a vendor upgrade touches one wrapper file instead of every screen that logs an event.

State follows the same split. Server state (orders, profiles, feeds) is a cache of data the backend owns, and a library such as TanStack Query v5 handles fetching, caching, retries and invalidation for it. Client state (a draft form, a selected filter, the current theme) is owned by the app and usually fits in component state, a small Context or a store such as Redux Toolkit or Zustand. Mixing the two in one global store is a common source of stale data and needless re-renders. The trade-offs are covered in [Redux Toolkit vs Context API vs React Query](/notes/redux-toolkit-context-react-query).

## A feature-first structure

Group code by feature rather than by file type. A `screens/` folder with forty files tells you nothing about the product. A `features/orders/` folder tells you where every order-related change goes.

```text
src/
  app/                  entry, providers, root navigator
  features/
    auth/
    orders/
      api.ts            endpoints and DTO-to-model mapping
      hooks.ts          useOrders, useCancelOrder
      screens/
      components/
      index.ts          the feature's public surface
  shared/
    ui/                 design-system components
    lib/                pure helpers: money, dates
  services/
    http.ts             the only place that calls fetch
    analytics.ts        wrapper over Firebase Analytics
    storage.ts
```

Each feature exports what other code may use from `index.ts`: usually its screens for the navigator and a few hooks. Everything else is private. Navigation stays in `app/`, because the navigator is the one place that has to know about every feature. See [React Navigation, Authentication Flows and Deep Linking](/notes/react-navigation-auth-deep-linking) for how that root is structured.

### One HTTP client at the boundary

Every request should pass through a single client. That is where timeouts, auth headers and error normalization live, so screens never have to deal with raw `Response` objects.

```ts
// services/http.ts
// ApiError: an Error subclass with readonly `status` and `code` fields
import { ApiError } from './errors';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';
type Options = { method?: Method; body?: unknown; timeoutMs?: number };

export function createHttp(baseUrl: string, getToken: () => string | null) {
  return async function request<T>(
    path: string,
    { method = 'GET', body, timeoutMs = 15_000 }: Options = {},
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const token = getToken();
    try {
      const res = await fetch(`${baseUrl}${path}`, {
        method,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (res.status === 204) return undefined as T;
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.message ?? `Request failed (${res.status})`;
        throw new ApiError(res.status, data?.code ?? 'http_error', msg);
      }
      return data as T;
    } catch (e) {
      if (!controller.signal.aborted) throw e;
      throw new ApiError(0, 'timeout', 'Request timed out');
    } finally {
      clearTimeout(timer);
    }
  };
}
```

Token refresh belongs here too, so that concurrent requests share one refresh instead of racing. The details are in [JWT Authentication for Mobile Applications](/notes/jwt-auth-mobile).

### Map DTOs to models inside the feature

The backend's shape is not your app's shape. Convert at the edge of the feature, so a renamed field or a change of units becomes a one-line fix.

```ts
// features/orders/api.ts (hook inlined here for brevity)
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';

type OrderDto = {
  _id: string;
  total_paise: number;
  status: 'PENDING' | 'PAID' | 'CANCELLED';
  created_at: string;
};

export type Order = {
  id: string;
  totalPaise: number;
  status: OrderDto['status'];
  createdAt: Date;
};

const toOrder = (dto: OrderDto): Order => ({
  id: dto._id,
  totalPaise: dto.total_paise,
  status: dto.status,
  createdAt: new Date(dto.created_at),
});

export const orderKeys = {
  all: ['orders'] as const,
  detail: (id: string) => ['orders', id] as const,
};

export function useOrders() {
  return useQuery({
    queryKey: orderKeys.all,
    queryFn: async () => (await api<OrderDto[]>('/orders')).map(toOrder),
  });
}
```

Here `api` is the instance that `services/api.ts` creates with `createHttp`. The `@/` alias needs `paths` in `tsconfig.json`. Expo's Metro config resolves those paths natively, while a React Native CLI project needs `babel-plugin-module-resolver` as well.

### Wrap native SDKs in services

Screens should not import `@react-native-firebase/*`, an ads SDK or a payment SDK directly. A thin wrapper gives you one typed place to change on a breaking upgrade and one module to mock in tests. Here is a sketch using the React Native Firebase modular API:

```ts
// services/analytics.ts
import { getAnalytics, logEvent } from '@react-native-firebase/analytics';

type EventMap = {
  order_placed: { order_id: string; value: number; currency: 'INR' };
  checkout_failed: { reason: string };
};

export function track<K extends keyof EventMap>(
  name: K,
  params: EventMap[K],
): void {
  logEvent(getAnalytics(), name as string, params);
}
```

The `EventMap` also acts as your event schema: a typo in an event name or a missing parameter becomes a compile error rather than a gap in a dashboard. [Firebase Analytics and Event Tracking Strategy](/notes/firebase-analytics-event-tracking) covers how to design that schema.

### Enforce the boundaries

Conventions erode under deadline pressure unless a tool checks them. ESLint's built-in `no-restricted-imports` rule is enough to stop deep imports into another feature and to stop shared code depending on features.

```js
// eslint.config.js (flat config, ESLint 9)
module.exports = [
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['@/features/*/*'],
          message: 'Import other features via their index.ts.',
        }],
      }],
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}', 'src/services/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['@/features/*'],
          message: 'shared/ and services/ must not depend on features.',
        }],
      }],
    },
  },
];
```

Inside a feature, use relative imports, so the first rule only applies across features.

## Common mistakes and pitfalls

- **Layering by file type.** Top-level `components/`, `hooks/` and `utils/` folders grow without limit, and nobody can tell which code is safe to delete.
- **A `shared/` dumping ground.** Code belongs in `shared/` only once two features really use it. Moving it there early couples features through code that was never meant to be general.
- **Server data copied into a global store.** You then have to handle invalidation, loading flags and retries by hand, and they drift out of sync with the cache.
- **Native SDK calls in components.** Every upgrade becomes a search-and-replace, and tests need native mocks for screens that only wanted to render a list.
- **Over-abstraction.** Repository interfaces, dependency injection containers and use-case classes for a ten-screen app add indirection without adding safety. Add a layer when a real second implementation or a test needs it.
- **Barrel files that re-export everything.** Re-exporting every module from `index.ts` defeats the boundary.

## Reliability and security at the edges

Concentrating I/O in services makes the reliability work tractable. A single HTTP client is the natural place for timeouts, cancellation, retry rules (retry idempotent GETs, never blindly retry a payment POST) and a consistent `ApiError` that screens can render. A single storage service decides what goes into the Keychain or Keystore (refresh tokens, via a library such as `expo-secure-store` or `react-native-keychain`) and what can live in plain AsyncStorage or MMKV (preferences, never secrets).

Wrappers are also where you make third-party failures non-fatal. Analytics, ads and remote config should degrade quietly: if an SDK throws during startup, the app should still open. For flags and kill switches with safe defaults, see [Remote Config and Safe Feature Rollouts](/notes/remote-config-feature-rollouts). Keep environment configuration (API base URLs, public keys) in one typed module, and remember that anything bundled into the app can be read by anyone who downloads it.

Startup cost is an architectural concern too. Avoid module-level side effects in feature files, initialize SDKs lazily where their docs allow, and keep the root provider tree shallow. [Optimizing React Native Performance and Rendering](/notes/react-native-performance) goes deeper on measuring this.

## Testing and debugging

The structure decides how testable the app is. Pure mappers such as `toOrder` and helpers in `shared/lib` get plain unit tests. Feature hooks and screens are tested with React Native Testing Library, with `@/services/analytics` mocked as one module rather than a dozen native calls, and with network calls mocked at the HTTP level. [Testing React Native Applications Effectively](/notes/testing-react-native) covers that mix.

For debugging, the boundaries pay off directly. Log every request and its normalized error once, in the HTTP client, in development builds. Send non-fatal errors from the service layer to Crashlytics with the feature name attached, so a production report points at a feature rather than a generic stack.

> **Tip:** When a change feels as though it needs edits in five unrelated folders, treat that as a signal. Usually a boundary is missing or in the wrong place.

## Key takeaways

- Organize by feature, with a small `index.ts` as each feature's public surface.
- Keep imports pointing inward: screens to hooks to services to native SDKs.
- Treat server state and client state separately, with TanStack Query for the former.
- Map backend DTOs to app models at the feature edge.
- Wrap every native SDK in a typed service so that upgrades and mocks stay in one file.
- Enforce boundaries with lint rules, and add abstraction only when a real need appears.
