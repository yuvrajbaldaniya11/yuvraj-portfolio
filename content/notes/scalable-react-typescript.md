## Introduction

TypeScript makes a small React app pleasant. Whether it keeps a large one changeable depends on where the types come from. In a growing codebase the usual failure is not a missing annotation. It is a type that claims something the program never checked: an API response cast to `User`, a component that accepts six optional booleans that can contradict each other, a `useState<any>` that quietly spreads through a feature.

This article covers the habits that keep types honest as a React 19 and TypeScript 5.x codebase grows: a strict compiler baseline, runtime validation at the network boundary, discriminated unions for UI state, prop and generic component typing, and a project structure that gives each type one obvious home.

## Where static types stop being true

TypeScript checks your code, not your data. Everything the compiler knows ends at `fetch`, `JSON.parse`, `localStorage`, URL parameters and messages from native code. Those values are `unknown` at runtime, whatever the annotation says. A line like `const user = (await res.json()) as User` is not a type. It is an assumption with no check behind it.

So treat every external input as a trust boundary. Parse it once, at the edge, into a type you control. Inside that boundary the compiler can be trusted, because every value in it was either created by your code or validated on the way in. Outside it, nothing is.

The second idea is that types should make invalid states unrepresentable. If a component can be `loading` and `error` at the same time according to its props, someone will eventually render both. A union of explicit states removes that whole class of bugs before any test runs.

## Implementation approach

### A strict compiler baseline

Start strict on day one. Turning strictness on later means fixing hundreds of errors at once, so teams tend to postpone it forever.

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "noEmit": true
  }
}
```

`noUncheckedIndexedAccess` makes `items[0]` return `T | undefined`, which matches what the runtime actually does. `exactOptionalPropertyTypes` separates "the prop is absent" from "the prop is explicitly `undefined`". This one can be noisy with some libraries, so enable it early or not at all. `verbatimModuleSyntax` makes you write `import type` for type-only imports, which keeps bundlers from guessing.

### Validating API responses at the boundary

A schema library such as Zod 4 gives you a runtime check and a static type from a single definition, so the two cannot drift apart.

```ts
import { z } from "zod";

const OrderSchema = z.object({
  id: z.string(),
  status: z.enum(["pending", "paid", "shipped", "cancelled"]),
  totalPaise: z.number().int().nonnegative(),
  items: z.array(
    z.object({ sku: z.string(), qty: z.number().int().positive() }),
  ),
  note: z.string().nullable(),
});

export type Order = z.infer<typeof OrderSchema>;

export async function fetchOrder(id: string): Promise<Order> {
  const res = await fetch(`/api/orders/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(`GET order failed: ${res.status}`);

  const json: unknown = await res.json();
  const parsed = OrderSchema.safeParse(json);
  if (!parsed.success) {
    // Report the contract break; never pass unchecked data inward.
    console.error("Order contract mismatch", parsed.error.issues);
    throw new Error("Unexpected order response");
  }
  return parsed.data;
}
```

Components never see raw JSON. They receive an `Order` that has been checked. By default, `z.object` strips keys that are not in the schema, so stray server fields do not leak into your state.

### Discriminated unions for UI state

Model the screen's states as a union with a literal tag, and let the compiler enforce exhaustive handling.

```tsx
type LoadState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; error: Error }
  | { status: "success"; data: T };

function assertNever(value: never): never {
  throw new Error(`Unhandled state: ${JSON.stringify(value)}`);
}

// Spinner, ErrorBanner and OrderSummary are ordinary app components.
export function OrderPanel({ state }: { state: LoadState<Order> }) {
  switch (state.status) {
    case "idle":
      return null;
    case "loading":
      return <Spinner />;
    case "error":
      return <ErrorBanner message={state.error.message} />;
    case "success":
      return <OrderSummary order={state.data} />;
    default:
      return assertNever(state);
  }
}
```

`state.data` exists only inside the `success` branch. If someone adds a `"refreshing"` state later, every switch that does not handle it fails to compile. The same pattern works for `useReducer` actions, form steps and payment flows.

### Typing props and generic components

Type props as plain object types, and extend native element props instead of retyping them. For a button, `ComponentProps<"button"> & { variant?: "primary" | "secondary" }` gives you every DOM attribute. In React 19, `ref` is an ordinary prop on function components, so you no longer need `forwardRef` for it to pass through. When a component works over any item type, make it generic so callers keep their types:

```tsx
import type { ReactNode } from "react";

type SelectListProps<T> = {
  items: readonly T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  selectedKey: string | null;
  onSelect: (item: T) => void;
};

export function SelectList<T>({
  items,
  getKey,
  renderItem,
  selectedKey,
  onSelect,
}: SelectListProps<T>) {
  return (
    <ul>
      {items.map((item) => {
        const key = getKey(item);
        return (
          <li key={key}>
            <button
              type="button"
              aria-pressed={key === selectedKey}
              onClick={() => onSelect(item)}
            >
              {renderItem(item)}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
```

`T` is inferred from `items`, so `onSelect` receives an `Order` or a `User` with no casts. Use a function declaration for generic components in `.tsx` files. An arrow function needs the awkward `<T,>` syntax to avoid being parsed as JSX.

### Project structure

Group code by feature so that a schema, its inferred type, its hooks and its components live together:

```text
src/
  app/              providers, router, query client
  features/
    orders/
      api.ts        fetch functions and Zod schemas
      hooks.ts      useOrder, useUpdateOrder
      components/   OrderPanel, OrderSummary
      index.ts      the feature's public exports
  shared/
    ui/             Button, SelectList
    lib/            assertNever, formatters
```

Other features import only from `features/orders/index.ts`. A global `types.ts` file that every module imports tends to become a tangle of unrelated shapes. Types should live next to the code that owns them. For the state-management side of this structure, see [Redux Toolkit vs Context API vs React Query](/notes/redux-toolkit-context-react-query). For the shared `ui` folder, see [Reusable UI Components and Frontend Architecture](/notes/reusable-ui-components).

## Common mistakes and pitfalls

- Using `any` to silence an error. Use `unknown` and narrow it. `any` turns off checking for everything it touches.
- Casting with `as` at the network boundary. A cast is a promise you make to the compiler, not a check.
- Writing interfaces by hand next to a schema. Derive them with `z.infer` so there is one source of truth.
- Closed enums in clients you cannot force-update. A mobile app that cannot be force-updated will reject a new `status` value if its schema is a closed enum. Decide per field whether an unknown value should fail or fall back.
- Using boolean flags for state (`isLoading`, `isError`, `hasData`) instead of a tagged union.
- Typing components as `React.FC<Props>`. It adds nothing a plain function signature does not, and it cannot express generic components.
- Using `@ts-ignore` instead of `@ts-expect-error`. The latter fails once the error disappears, so stale suppressions do not pile up.

## Performance and reliability

Runtime validation costs CPU and bundle size. For typical JSON payloads the parse cost is small next to the network request, but measure on low-end devices before you validate large lists on every poll. Zod 4 also ships a smaller `zod/mini` build for size-sensitive bundles.

Type-checking speed is a reliability concern too: if `tsc` takes minutes, people stop running it locally. Deep conditional types and very large unions are the usual culprits. `tsc --extendedDiagnostics` shows where the time goes, and `tsc --generateTrace` pinpoints slow types. In a monorepo, project references let the compiler check packages incrementally.

Validation failures are production signals. Send them to your error reporter with the schema name and the issue paths, not the whole payload, because the payload may contain personal data.

## Testing and debugging

- Run `tsc --noEmit` in CI as its own required check. Bundlers such as Vite strip types without checking them.
- Test schemas against fixtures captured from the real API, including the error and empty responses.
- Assert types where they matter. Vitest's `expectTypeOf` and `@ts-expect-error` lines can prove that invalid props fail to compile.
- When an inferred type looks wrong, hover it in the editor or assign it to a variable with an explicit annotation. That makes the mismatch show up where it starts, not three files away.

## Key takeaways

- Types describe your code, not your data. Validate external input once, at the boundary.
- Derive static types from runtime schemas so the two cannot drift.
- Model UI state as discriminated unions and enforce exhaustive handling with `never`.
- Extend native element props, and use generics so callers keep their own types.
- Turn strict mode on from the start and treat `any` as a bug.
- Organise by feature so each type has one owner and a public entry point.
