## Introduction

Most React Native performance problems come from one of three places. Either React renders too much, the JavaScript thread is busy when a frame is due, or the app does too much before the first screen appears. Users see these as dropped frames while scrolling, taps that respond late and a long splash screen. None of these problems is fixed by rewriting screens in native code. You fix them by measuring which thread is busy, then moving or removing that work.

This article assumes React Native 0.82 or later, which runs only on the New Architecture, with Hermes, React 19, React Navigation 7 and Reanimated 4. Older apps still benefit, but some APIs below changed recently.

## How rendering works on the New Architecture

A React Native app has a JavaScript thread, where your components, state updates and business logic run, and a UI (main) thread, which handles native views, gestures and drawing. Fabric, the New Architecture renderer, takes the React tree, computes layout with Yoga and commits the result to native views. JSI lets JavaScript hold references to C++ objects and call native methods directly. That replaces the old asynchronous JSON bridge, and *bridgeless mode* removes the bridge entirely.

The New Architecture has been the default since React Native 0.76. From 0.82 it is the only runtime, and later releases remove legacy code from builds. Two practical consequences:

- React 18+ concurrent features such as `useTransition` and `useDeferredValue` work, so urgent updates (typing) can interrupt non-urgent ones (re-rendering a long result list).
- Synchronous native calls are possible. They are fast, but a slow synchronous TurboModule method now blocks the JS thread instead of resolving later.

Hermes compiles your bundle to bytecode at build time, so the device does not parse JavaScript source at launch. Hermes V1 became the default engine in React Native 0.84; apps already on Hermes get it without configuration changes.

## Measure before you change anything

Profile a release-like build. Development mode adds runtime checks and warnings that can make a fast screen look slow. Use these tools in this order:

1. The React Native DevTools Performance panel (0.83+), which shows JavaScript execution, React tracks, network events and your own `performance.mark` timings on one timeline.
2. The React Profiler in DevTools, with "highlight updates" on, to see which components re-render and why.
3. Android Studio's profiler or Xcode Instruments when the main thread is the problem, for example during heavy layout, image decoding or native SDK work.

The question to answer is always the same: which thread missed the frame, and what was it doing?

## Reducing work on the JS thread

### Unnecessary re-renders

A parent re-render re-renders every child unless the child is memoized and its props are referentially stable. In a list row, an inline arrow function as `onPress` defeats `memo` on every render.

```tsx
import { memo, useCallback } from "react";
import { FlatList, Pressable, Text } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

type Order = { id: string; title: string; total: string };
type RowProps = { order: Order; onOpen: (id: string) => void };

const OrderRow = memo(function OrderRow({ order, onOpen }: RowProps) {
  return (
    <Pressable onPress={() => onOpen(order.id)}>
      <Text>{order.title}</Text>
      <Text>{order.total}</Text>
    </Pressable>
  );
});

type Stack = { Order: { id: string } };

export function OrderList({ orders }: { orders: Order[] }) {
  const navigation = useNavigation<NativeStackNavigationProp<Stack>>();
  // Stable identity, so OrderRow's memo comparison holds.
  const onOpen = useCallback(
    (id: string) => navigation.navigate("Order", { id }),
    [navigation],
  );
  return (
    <FlatList
      data={orders}
      keyExtractor={(o) => o.id}
      renderItem={({ item }) => <OrderRow order={item} onOpen={onOpen} />}
    />
  );
}
```

The React Compiler, now stable, applies the equivalent of `memo`, `useMemo` and `useCallback` automatically at build time. It works with Metro; in Expo SDK 54+ you enable it with `experiments.reactCompiler` in the app config. It removes most hand-written memoization, but only for code that follows the Rules of React. A component that mutates props or reads refs during render is skipped or behaves unexpectedly. Keep its lint rules on and test before you delete existing `useMemo` calls, because removing them can change the compiled output.

### Let urgent updates win

When a text input drives an expensive list, defer the list instead of debouncing the keystrokes:

```tsx
import { useDeferredValue, useMemo, useState } from "react";

export function useProductSearch(products: Product[]) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const results = useMemo(
    () => products.filter((p) => p.name.includes(deferredQuery)),
    [products, deferredQuery],
  );
  const isStale = query !== deferredQuery;
  return { query, setQuery, results, isStale };
}

type Product = { id: string; name: string };
```

React renders the input with the new value first, then renders the results in the background and abandons that render if another keystroke arrives. React can only interrupt between components, so one 200 ms synchronous loop still blocks. Split or move that kind of work.

### Deferring non-urgent work

`InteractionManager` was deprecated in 0.80, stopped honoring interaction handles in 0.82 and was removed in 0.87. The recommended replacement is `requestIdleCallback`, combined with breaking long tasks into smaller pieces:

```tsx
import { useEffect } from "react";

export function useIdleWarmup(task: () => void) {
  useEffect(() => {
    const id = requestIdleCallback(() => task(), { timeout: 2000 });
    return () => cancelIdleCallback(id);
  }, [task]);
}
```

The `timeout` makes the work run eventually on a busy device, but React Native only honors it from 0.88; earlier versions ignored it, and TypeScript declarations for `requestIdleCallback` also arrived in 0.88. Idle scheduling only changes *when* work starts. A single long task still blocks once it begins.

## Animations on the UI thread

Animations driven by JavaScript state stutter whenever the JS thread is busy. Reanimated 4, which requires the New Architecture and the separate `react-native-worklets` package, runs *worklets* on the UI thread. Scroll-linked effects then keep their frame rate even while React is rendering.

```tsx
import {
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

export function useCollapsingHeader(onShowTop: (v: boolean) => void) {
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });
  const headerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -Math.min(scrollY.value, 96) }],
  }));
  useAnimatedReaction(
    () => scrollY.value > 600,
    (show, prev) => {
      if (show !== prev) scheduleOnRN(onShowTop, show);
    },
  );
  // Pass onScroll to an Animated.FlatList, headerStyle to Animated.View.
  return { onScroll, headerStyle };
}
```

Two judgement calls are built in here. The header moves with `transform`, not `height`, so no layout pass runs on every frame. And the JS thread hears about the scroll only when the threshold is crossed, not 60 or 120 times a second.

## Startup time

Startup cost is mostly the JavaScript that runs before the first render, plus native SDK initialization. To keep it short:

- Keep Metro's inline requires on (the React Native template enables them) so modules are evaluated when first used, not at launch.
- Avoid heavy top-level work in modules imported by `index.js`, such as building large lookup tables, reading all of storage or initializing every SDK.
- Initialize analytics, ads and remote config after the first screen renders, unless the first screen depends on them.
- Show cached data first and refresh it afterwards.

## Common mistakes and pitfalls

- Profiling a debug build and optimizing what development mode made slow.
- Adding `memo` to components whose props are rebuilt on every render, which adds a comparison and saves nothing.
- Storing fast-changing values, such as scroll offset or timers, in React state.
- Animating `width`, `height` or `top` when a transform would do.
- Using `console.log` in hot paths. Logging is not free in release builds unless you strip it.
- Treating deferral as a fix. Deferred work still costs the same; it just runs later.

## Performance in production

Lab profiling misses slow devices. Since 0.83, the Web Performance APIs, including `PerformanceObserver` and Long Tasks, are stable and also work in production builds. That lets you sample long JS tasks from real users:

```ts
const observer = new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (entry.duration > 100) {
      reportLongTask(entry.name, Math.round(entry.duration));
    }
  }
});
observer.observe({ entryTypes: ["longtask"] });

declare function reportLongTask(name: string, ms: number): void;
```

Sample this rather than sending every entry, and report it next to Android vitals and crash data (see [Debugging Android Production Crashes](/notes/android-production-crashes)). Frozen frames and ANRs are often the same problem seen from two places.

## Testing and debugging

Reproduce on a low-end Android device; flagship phones hide JS-thread stalls. Turn on the performance monitor overlay from the dev menu to see JS and UI frame rates separately. If the UI rate drops while the JS rate is fine, look at native layout, overdraw or image decoding, not React. Record a DevTools trace before and after each change, and keep the change only if the trace improves. For list-specific symptoms such as blank cells and memory growth, see [Advanced Lists, Memory Management and App Responsiveness](/notes/react-native-lists-memory).

## Key takeaways

- Find out which thread missed the frame before changing code, and profile release-like builds.
- The New Architecture is the only runtime from 0.82, so concurrent React features and synchronous native calls are available. Slow synchronous calls now block.
- Use the React Compiler or targeted `memo`/`useCallback` to cut re-renders, and keep props referentially stable.
- Use `useDeferredValue` or `useTransition` for expensive updates driven by input.
- Replace `InteractionManager` with `requestIdleCallback` plus smaller tasks.
- Run gesture- and scroll-driven animations as Reanimated worklets, and animate transforms rather than layout.
- Measure long tasks in production with `PerformanceObserver`, not only in the lab.
