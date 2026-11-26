## Introduction

"Which state library should we use?" is usually the wrong question, because it assumes all state is one kind of thing. A typical React or React Native screen holds at least two very different kinds: data that lives on a server and is only cached on the device, and data that exists only in the client, such as a selected tab, a draft or a theme. Push both through one tool and you end up either rewriting a cache by hand in Redux, or forcing UI state through a fetching library that was never meant for it.

This article separates the two and shows where Redux Toolkit 2, the Context API and TanStack Query v5 (still widely called React Query) each fit. It also covers the re-render costs that decide how far Context can be stretched.

## Server state versus client state

**Server state** is owned by the backend. Your copy is a snapshot that starts going stale the moment it arrives. Managing it means caching, deduplicating identical requests, refetching when data is stale or the app returns to the foreground, retrying failures, paginating, and invalidating after mutations. None of that is application logic, and writing it by hand in reducers is where most "Redux boilerplate" comes from.

**Client state** is owned by the app. Examples include which items are selected, a multi-step form in progress, an editor's undo stack, the active theme and feature-flag overrides. It is synchronous, it never goes stale, and the client is its single source of truth.

Once you split them, the choice becomes much simpler:

| Concern | TanStack Query v5 | Redux Toolkit 2 | Context API |
| --- | --- | --- | --- |
| Best for | Server state | Complex shared client state | Rarely changing dependencies |
| Caching and dedup | Built in | Via RTK Query | None |
| Stale and refetch logic | Built in | Via RTK Query | None |
| Re-render scope | Per query, tracked fields | Per selector | Every consumer on any change |
| DevTools | Query Devtools | Redux DevTools, time travel | React DevTools only |
| Setup cost | Low | Moderate | Very low |
| Extra dependency | Yes | Yes | No |

## Implementation approach

### Server state with TanStack Query v5

Version 5 uses a single object argument everywhere. The first-load flag is `isPending`, and `cacheTime` was renamed `gcTime`.

```tsx
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api, type Todo } from "./api";

export const todoKeys = {
  all: ["todos"] as const,
  list: (filter: string) => ["todos", "list", filter] as const,
};

export function useTodos(filter: string) {
  return useQuery({
    queryKey: todoKeys.list(filter),
    queryFn: () => api.getTodos(filter),
    staleTime: 30_000,
    gcTime: 5 * 60_000,
  });
}

export function useToggleTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (todo: Todo) =>
      api.updateTodo(todo.id, { done: !todo.done }),
    // Returning the promise keeps the mutation pending until refetch.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: todoKeys.all }),
  });
}
```

In a component, `const { data, isPending, isError, error } = useTodos(filter)` narrows correctly. After you return early on `isPending` and `isError`, `data` is typed as defined. Two screens that call `useTodos("open")` share one request and one cache entry. A query-key factory like `todoKeys` keeps the keys consistent, so invalidation actually reaches the queries you mean.

`staleTime` is the setting most teams need to change. The default is zero, so every new mount refetches. Set it per resource, based on how quickly that data really changes.

### Client state with Redux Toolkit 2

Redux earns its place when client state is shared across distant screens, changes through many distinct events, or benefits from an inspectable action log. Examples are an editor, a cart with local rules, or a multi-step wizard.

```ts
import {
  configureStore,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";

type EditorState = { selectedIds: string[]; draftTitle: string };
const initialState: EditorState = { selectedIds: [], draftTitle: "" };

const editorSlice = createSlice({
  name: "editor",
  initialState,
  reducers: {
    toggleSelected(state, action: PayloadAction<string>) {
      const i = state.selectedIds.indexOf(action.payload);
      if (i === -1) state.selectedIds.push(action.payload);
      else state.selectedIds.splice(i, 1);
    },
    draftTitleChanged(state, action: PayloadAction<string>) {
      state.draftTitle = action.payload;
    },
  },
});

export const { toggleSelected, draftTitleChanged } = editorSlice.actions;

export const store = configureStore({
  reducer: { editor: editorSlice.reducer },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
```

The "mutations" inside reducers are safe because Immer turns them into immutable updates. `.withTypes()` (React Redux 9.1 and later) replaces the older hand-written typed hooks.

### Context for low-frequency dependencies

Context is a way to inject dependencies. It is not a state manager. It suits values that change rarely and are read widely, such as the theme, the locale, the signed-in user's identity or an API client instance.

```tsx
import { createContext, use, useMemo, useState } from "react";
import type { ReactNode } from "react";

type Theme = "light" | "dark";
type ThemeValue = { theme: Theme; setTheme: (t: Theme) => void };

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  // React 19: the context object can be rendered as the provider.
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeValue {
  const ctx = use(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used in ThemeProvider");
  return ctx;
}
```

The `null` default plus a throwing hook turns a missing provider into a clear error instead of a silent `undefined`.

### RTK Query: server state inside Redux

If the app already uses Redux, RTK Query (shipped inside `@reduxjs/toolkit`) offers the same caching, deduplication and invalidation model as TanStack Query, and keeps everything in one store and one set of DevTools.

```ts
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { Todo } from "./api";

export const todosApi = createApi({
  reducerPath: "todosApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/api" }),
  tagTypes: ["Todo"],
  endpoints: (build) => ({
    getTodos: build.query<Todo[], string>({
      query: (filter) => `todos?filter=${encodeURIComponent(filter)}`,
      providesTags: ["Todo"],
    }),
    toggleTodo: build.mutation<Todo, Todo>({
      query: (todo) => ({
        url: `todos/${todo.id}`,
        method: "PATCH",
        body: { done: !todo.done },
      }),
      invalidatesTags: ["Todo"],
    }),
  }),
});

export const { useGetTodosQuery, useToggleTodoMutation } = todosApi;
```

Add `todosApi.reducer` under its `reducerPath` and concatenate `todosApi.middleware` in `configureStore`. Without the middleware, caching and invalidation do not run. A reasonable default is TanStack Query when Redux is not already in the project, because it is a smaller commitment, and RTK Query when Redux is already there, so the app does not run two caching systems.

## Common mistakes and pitfalls

- Copying query results into Redux or `useState`. That creates a second, stale copy. Read from the query hook wherever you need the data.
- Using one large context for everything. Any change re-renders every consumer of that context.
- Creating the context value inline (`value={{ theme, setTheme }}`) without memoisation, so every provider render is treated as a change.
- Leaving `staleTime` at zero everywhere and then fighting the refetch storms that follow.
- Using unstable query keys, such as objects built in a different order, or missing variables. Every input to `queryFn` belongs in the key.
- Writing Redux selectors that return new arrays or objects (`state.items.filter(...)`). The selector result changes on every store update. Use `createSelector` for derived data.
- Putting non-serialisable values (class instances, functions, Dates) in Redux state. It breaks DevTools and persistence.

## Re-render costs and performance

The deciding difference between these tools is how precisely they re-render.

**Context** has no selectors. When the provider's `value` changes identity, every component that reads that context re-renders, and `memo` on those components does not stop it. That is fine for a theme that changes once a session. It is a real cost for something like a cart total that changes on every tap and is read by fifty list rows. The fixes are to split contexts by how often they change, to put the setter in a separate context from the value, or to move fast-changing state into a store with selector subscriptions.

**Redux** subscribes through `useSelector`. A component re-renders only when its selected value changes by reference. Keep selections narrow, and memoise derived data with `createSelector`.

**TanStack Query** tracks which result fields a component reads. A component that only reads `data` does not re-render when `isFetching` flips during a background refetch. The `select` option narrows this further, for example `select: (todos) => todos.length`.

On React Native this matters more than on the web, because a re-render storm on the JS thread shows up as dropped frames. See [Optimizing React Native Performance and Rendering](/notes/react-native-performance).

## Testing and debugging

- **TanStack Query:** create a fresh `QueryClient` per test with `retry: false` in its default query options, and mock the network at the HTTP layer (for example with MSW) rather than mocking the hooks. On the web, `@tanstack/react-query-devtools` shows keys, staleness and observers. It renders DOM, so a React Native app needs a separate DevTools plugin for the same view.
- **Redux Toolkit:** reducers are pure, so test them directly (`reducer(initialState, action)`). For components, render with a real store built by a `makeStore()` helper, not a mocked store. Redux DevTools shows each action and the state diff it caused.
- **Context:** render with the real provider. If a test passes without the provider, the default value is hiding a bug.
- When chasing re-renders, enable "Highlight updates when components render" in the React DevTools settings, or record a profiler session, before you reach for `memo`.

## Key takeaways

- Classify state first. Server state and client state need different tools.
- Use TanStack Query v5, or RTK Query in a Redux app, for anything that comes from an API.
- Use Redux Toolkit for complex, widely shared client state that benefits from actions and DevTools.
- Use Context for low-frequency dependencies, not for state that changes often.
- Never copy server data into a client store. Read it from the cache.
- Re-render scope is the main performance difference: per selector, per tracked field, or every consumer.
