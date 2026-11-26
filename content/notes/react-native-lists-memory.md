## Introduction

Long lists are where React Native apps most often feel slow, and they are where memory problems first show. A feed of a few thousand image cards can drop frames, show blank areas while scrolling fast and keep growing in memory until Android kills the process in the background. These are two separate problems that often appear together: the list renders more than it needs to, and the app holds memory it no longer needs.

This article covers React Native 0.82+ (New Architecture), FlashList v2, `expo-image` and the React Native Firebase modular API.

## How virtualized lists work

`FlatList` is built on `VirtualizedList`. It renders a *window* of items around the viewport and replaces the rest with empty space of the estimated size. As you scroll, it mounts new items in batches on the JS thread and unmounts items that leave the window. Three things decide whether this feels smooth:

- How much work it takes to render one item.
- Whether the list knows item sizes without measuring them.
- Whether new batches render before the user scrolls into empty space.

FlashList takes a different approach. Instead of unmounting and remounting, it *recycles*: a component instance that scrolls off screen is reused for a new item with new props. Mounting costs much less, but you take on a new kind of bug, state that belongs to the previous item.

## Tuning FlatList

Each prop below trades blank areas against JS work or memory. The defaults come from the React Native docs.

| Prop | Default | Real effect |
| --- | --- | --- |
| `keyExtractor` | `item.key`, `item.id`, then index | Stable keys preserve rows when data changes |
| `getItemLayout` | none | Skips measurement and enables `scrollToIndex` |
| `initialNumToRender` | 10 | Items in the first render; cover one screen |
| `maxToRenderPerBatch` | 10 | Bigger batches fill faster but block taps |
| `windowSize` | 21 | Viewports kept mounted; lower uses less memory |
| `removeClippedSubviews` | true on Android | Detaches off-screen views; can drop content on iOS |

Two of these are commonly misread. `windowSize` is measured in viewport heights (21 means about ten screens above and ten below), so reducing it is the main memory lever. `removeClippedSubviews` detaches views rather than freeing them, so it mostly saves draw time, not memory.

```tsx
import { memo, useCallback } from "react";
import { FlatList, Text, View } from "react-native";

type Message = { id: string; text: string };
const ROW_HEIGHT = 72;

const MessageRow = memo(function MessageRow({ text }: { text: string }) {
  return (
    <View style={{ height: ROW_HEIGHT }}>
      <Text numberOfLines={2}>{text}</Text>
    </View>
  );
});

export function MessageList({ data }: { data: Message[] }) {
  const renderItem = useCallback(
    ({ item }: { item: Message }) => <MessageRow text={item.text} />,
    [],
  );
  return (
    <FlatList
      data={data}
      keyExtractor={(m) => m.id}
      renderItem={renderItem}
      getItemLayout={(_, index) => ({
        length: ROW_HEIGHT,
        offset: ROW_HEIGHT * index,
        index,
      })}
      windowSize={11}
      maxToRenderPerBatch={8}
    />
  );
}
```

`getItemLayout` is only correct if every row really is `ROW_HEIGHT`, including separators. If the font scale changes row height and the layout function does not know, `scrollToIndex` lands in the wrong place. Either fix the height in the layout or leave `getItemLayout` out.

## FlashList v2

FlashList v2 is a rewrite that runs only on the New Architecture. It no longer needs `estimatedItemSize`; it measures items itself, and the estimate props from v1 are gone. Use it when you have long or mixed-content lists. In v2 the masonry layout is a `masonry` prop rather than a separate component.

```tsx
import { FlashList, useRecyclingState } from "@shopify/flash-list";
import { Pressable, Text } from "react-native";

type Post = { id: string; kind: "text" | "photo"; body: string };

function PostCard({ post }: { post: Post }) {
  // Resets when this recycled instance shows a different post.
  const [expanded, setExpanded] = useRecyclingState(false, [post.id]);
  return (
    <Pressable onPress={() => setExpanded((v) => !v)}>
      <Text numberOfLines={expanded ? undefined : 3}>{post.body}</Text>
    </Pressable>
  );
}

export function Feed({ posts }: { posts: Post[] }) {
  return (
    <FlashList
      data={posts}
      keyExtractor={(p) => p.id}
      getItemType={(p) => p.kind}
      renderItem={({ item }) => <PostCard post={item} />}
    />
  );
}
```

`getItemType` keeps photo cells recycling into photo cells, so a text row never has to rebuild into an image layout. Plain `useState` in `PostCard` would carry "expanded" over to whichever post reuses the instance next. Also avoid explicit `key` props inside the item tree, which force remounts and defeat recycling; FlashList provides `useMappingHelper` for keys inside `.map()` calls.

## Images

In image-heavy lists, decoded bitmaps take far more memory than the JavaScript objects do. A 3000×2000 photo decodes to roughly 24 MB at 4 bytes per pixel, whatever its file size. Ask the server or CDN for thumbnails sized to the cell, and use a caching image component.

```tsx
import { Image } from "expo-image";

export function Thumb({ uri, id }: { uri: string; id: string }) {
  return (
    <Image
      source={{ uri }}
      recyclingKey={id}
      cachePolicy="memory-disk"
      contentFit="cover"
      style={{ width: 96, height: 96 }}
    />
  );
}
```

`recyclingKey` clears the previous image when a recycled cell receives a new item, so the old photo does not flash up. `expo-image` downscales to the view size by default (`allowDownscaling`). For the next screen's hero image, `Image.prefetch` warms the cache.

## Leaks: listeners, timers, subscriptions and closures

A JavaScript leak is a reference that outlives its purpose. Common causes in React Native:

- Listeners on `AppState`, `Keyboard`, `Dimensions` or `Linking` that are never removed.
- `setInterval` polling that keeps running after the screen is gone.
- Realtime subscriptions such as Firestore `onSnapshot` or sockets that are never unsubscribed.
- Closures stored somewhere long-lived, such as a module-level `Map`, a singleton emitter or a global cache, that capture a whole screen's state.

Stack navigators make this worse. Screens under the top of a stack stay mounted, so a mount-time effect keeps running while the user is three screens deeper. Tie live work to focus, not mount:

```tsx
import { useCallback } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import {
  doc,
  getFirestore,
  onSnapshot,
} from "@react-native-firebase/firestore";

type Handlers = {
  onData: (data: unknown) => void;
  refreshEta: () => void;
};

export function useLiveOrder(id: string, { onData, refreshEta }: Handlers) {
  useFocusEffect(
    useCallback(() => {
      const ref = doc(getFirestore(), "orders", id);
      const unsubscribe = onSnapshot(ref, (snap) => onData(snap.data()));
      const timer = setInterval(refreshEta, 30_000);
      const sub = AppState.addEventListener("change", (state) => {
        if (state === "active") refreshEta();
      });
      return () => {
        unsubscribe();
        clearInterval(timer);
        sub.remove();
      };
    }, [id, onData, refreshEta]),
  );
}
```

Every registration in the effect has a matching line in the cleanup. Make that a code review rule. For `fetch`, pass an `AbortController` signal and abort it in cleanup so a slow response cannot update a screen the user has left.

## Common mistakes and pitfalls

- Passing a new `data` array or inline `renderItem` on every parent render, which re-renders every visible row.
- Mutating the `data` array in place. `FlatList` is a `PureComponent` and will not notice.
- Forgetting `extraData` when rows depend on state outside `data`, such as a selected ID.
- Nesting a vertical list inside a `ScrollView` with the same orientation, which disables virtualization.
- Copying FlashList v1 code into v2, including `estimatedItemSize` and `MasonryFlashList`.
- Loading full-resolution images into 96 dp thumbnails.

## Memory and responsiveness under pressure

Android does not show a friendly error when memory runs out. The OS kills background processes more aggressively, which shows up as cold starts when the user returns. Native out-of-memory errors appear in crash reports, usually while decoding bitmaps. Design for that:

- Keep list windows small on low-RAM devices.
- Avoid caching full API responses in memory forever; bound caches by size.
- Persist navigation and form state that the user would be annoyed to lose.

## Testing and debugging

Use the Memory panel in React Native DevTools to take Hermes heap snapshots. Take one, open and close a screen five times, then take another and compare them. Objects that grow with each visit are your leak. Native memory and bitmaps do not appear there; use Android Studio's Memory Profiler or `adb shell dumpsys meminfo <package>`, and Xcode Instruments (Allocations, Leaks) on iOS. Test scrolling on a low-end Android device with fast flings, and check that blank areas recover quickly. For JS-thread profiling in general, see [Optimizing React Native Performance and Rendering](/notes/react-native-performance).

## Key takeaways

- Virtualization only helps if items are cheap to render and props are stable.
- `windowSize` is the main memory lever in `FlatList`; `removeClippedSubviews` mostly saves draw time.
- Use `getItemLayout` only when row heights are truly fixed.
- FlashList v2 needs the New Architecture, drops `estimatedItemSize` and recycles instances, so reset per-item state with `useRecyclingState`.
- Size images to the cell and use `recyclingKey` in recycled lists.
- Pair every listener, timer and subscription with cleanup, and tie live work to screen focus.
- Confirm leaks with heap snapshots, not intuition.
