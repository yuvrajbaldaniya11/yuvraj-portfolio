## Introduction

Every codebase grows a shared component folder. The hard part is keeping it useful. Shared components fail in two opposite ways. Some are too rigid: a `Button` that cannot take an icon, so screens fork it. Others are too configurable: a `Card` with thirty props, half of which interact in ways nobody remembers. Both end with teams copying components instead of reusing them.

This article covers how to design component APIs that stay small, how to express variants and design tokens so React and React Native can share them, how to make accessibility part of the contract, and how to document and test components that many screens depend on.

## Composition versus configuration

There are two broad ways to make a component flexible.

**Configuration** adds props for each new need. It is quick at first, and callers get a tidy one-line usage. The cost compounds: every prop is a branch inside the component, combinations multiply, and the component starts to own decisions that belong to the screen.

**Composition** gives the component a structure and lets callers pass the content. The component owns layout, spacing and behavior. Callers own what goes in each slot.

```tsx
// Configuration: every new need becomes another prop.
const configured = (
  <Card
    title="Order #1042"
    subtitle="Paid"
    showBadge
    badgeTone="success"
    footerButtonText="View"
    onFooterButtonPress={openOrder}
  />
);

// Composition: the card owns layout, the caller owns content.
const composed = (
  <Card>
    <Card.Header>
      <Card.Title>Order #1042</Card.Title>
      <Badge tone="success">Paid</Badge>
    </Card.Header>
    <Card.Footer>
      <Button label="View" onPress={openOrder} />
    </Card.Footer>
  </Card>
);
```

A useful rule: use configuration for things the design system decides, such as `variant`, `size` and `tone`, which come from a closed set of values. Use composition for things the screen decides, such as text, icons, extra actions and custom content. When you are about to add a prop like `footerButtonText`, the component probably wants a slot instead.

Compound components such as `Card.Header` are just named sub-components attached to the root, for example with `Object.assign(CardRoot, { Header: CardHeader })`. They keep related pieces discoverable without a global namespace.

## Implementation approach

### Design tokens as the shared layer

Tokens are named design decisions: colors, spacing, radii and type scales. Components reference tokens, never raw values. This lets you add dark mode, rebrand, or share a look between a React web app and a React Native app without touching component code.

```ts
type ColorToken =
  | "bg" | "surface" | "text" | "muted"
  | "primary" | "onPrimary" | "danger" | "onDanger";

export type Theme = {
  color: Record<ColorToken, string>;
  space: Record<"xs" | "sm" | "md" | "lg" | "xl", number>;
  radius: Record<"sm" | "md" | "pill", number>;
};

export const lightTheme = {
  color: {
    bg: "#ffffff", surface: "#f8fafc", text: "#0f172a",
    muted: "#64748b", primary: "#2563eb", onPrimary: "#ffffff",
    danger: "#dc2626", onDanger: "#ffffff",
  },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 },
  radius: { sm: 4, md: 8, pill: 999 },
} satisfies Theme;
```

`satisfies Theme` checks that a `darkTheme` has exactly the same keys, without widening the literal values. Name tokens by role (`primary`, `onPrimary`, `danger`), not by appearance (`blue600`). A role survives a rebrand, while a token named `blue600` is wrong as soon as the brand color is green.

Numbers are unitless on purpose. React Native reads them as density-independent pixels. On the web you can convert the same object into CSS custom properties (`--space-md: 12px`) once at the root, so components use `var(--space-md)` and theme switching never re-renders the tree.

### Variants, theming and accessibility in one component

In React Native, a themed button reads tokens from context and maps each variant to token roles:

```tsx
import { Pressable, StyleSheet, Text, type PressableProps } from "react-native";
import { useTheme } from "./theme"; // returns the active Theme

type ButtonProps = Omit<PressableProps, "children" | "style"> & {
  label: string;
  variant?: "primary" | "secondary" | "danger";
  loading?: boolean;
};

export function Button({
  label, variant = "primary", loading = false, disabled, ...rest
}: ButtonProps) {
  const t = useTheme();
  const colors = {
    primary: { bg: t.color.primary, fg: t.color.onPrimary },
    secondary: { bg: t.color.surface, fg: t.color.text },
    danger: { bg: t.color.danger, fg: t.color.onDanger },
  }[variant];
  const isDisabled = disabled === true || loading;
  return (
    <Pressable
      {...rest}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      hitSlop={8}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: colors.bg, borderRadius: t.radius.md },
        (pressed || isDisabled) && styles.dimmed,
      ]}
    >
      <Text style={{ color: colors.fg }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 48, paddingHorizontal: 16, justifyContent: "center" },
  dimmed: { opacity: 0.6 },
});
```

Several choices here are deliberate. `rest` is spread first, so a caller cannot override the role or state, and `style` is omitted from the props, so screens cannot override a variant into something off-brand. If they need different spacing, they wrap the button in a layout component. `label` is a required string, so every button has an accessible name. `loading` disables the button and announces it as busy, which prevents double submissions. The 48-unit minimum height and the `hitSlop` keep the touch target comfortable, in line with the platform guidance from [Android](https://developer.android.com/guide/topics/ui/accessibility/apps) and Apple's Human Interface Guidelines.

### Making accessibility part of the type

Types can enforce accessibility rules that reviewers tend to miss. An icon-only button has no visible text, so the web version requires a label at compile time:

```tsx
import type { ComponentProps, ReactNode } from "react";

type IconButtonProps = Omit<ComponentProps<"button">, "children"> & {
  icon: ReactNode;
  "aria-label": string; // required: an icon alone has no name
};

export function IconButton({
  icon, type = "button", ...rest
}: IconButtonProps) {
  return (
    <button type={type} {...rest}>
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}
```

Intersecting with a required `"aria-label"` turns the optional DOM attribute into a mandatory prop. The default `type="button"` stops the component from accidentally submitting a surrounding form. In React 19, `ref` is an ordinary prop on function components, so it passes through `...rest` without `forwardRef`.

## Common mistakes and pitfalls

- **Prop explosion.** Booleans such as `isLarge`, `isSmall` and `isOutline` that can contradict each other. Replace them with one `size` or `variant` union.
- **Escape hatches everywhere.** Accepting arbitrary `style` or `className` on every component means the design system no longer guarantees anything. Allow them on layout primitives, and restrict them on branded controls.
- **Premature extraction.** Building a shared component from a single use. Wait until the second or third real use shows which parts actually vary.
- **Hard-coded values.** A single `#2563eb` inside a component breaks dark mode for that component.
- **Leaking business logic.** A shared `OrderCard` that fetches orders is no longer reusable. Shared UI takes data through props, and features own the fetching.
- **Inaccessible custom controls.** A `Pressable` or `div` with no role and no label is invisible to screen readers.

## Reliability: changing shared components safely

A shared component is a public API, even inside one repository. Every change can affect screens its author has never seen.

- Prefer additive changes. Add a new variant instead of changing what an existing one looks like.
- Deprecate before you remove. Keep the old prop working, warn in development, and remove it in a later release.
- If components are published as a package across projects, version them with semantic versioning and keep a changelog that lists visual changes, not just API changes.
- Keep tokens in one package or module so React and React Native consume the same source.

Performance matters most in lists. Memoise the theme context value, create static styles once with `StyleSheet.create`, and avoid building large style objects on every render of a row component. See [Advanced Lists, Memory Management and App Responsiveness](/notes/react-native-lists-memory).

## Testing and debugging

- Write a Storybook story for each variant and state, including loading, disabled, long text and right-to-left. The stories are both the documentation and a visual test surface.
- Query by role and accessible name in tests, as in `screen.getByRole("button", { name: "Save" })`. Both React Testing Library and React Native Testing Library support this. A test that cannot find the button by role is reporting a real accessibility bug. See [Testing React Native Applications Effectively](/notes/testing-react-native).
- Add visual regression snapshots (screenshots, not JSON render trees) for the stories, so token changes surface as reviewed diffs.
- Run automated accessibility checks such as axe on web stories. Still test manually with TalkBack and VoiceOver, because automated tools miss focus order and announcement problems.
- When a component looks wrong on one screen only, check its parent's layout first. Most "component bugs" are flexbox constraints imposed from outside.

## Key takeaways

- Use configuration for design-system decisions and composition for screen content.
- Replace contradictory boolean props with a single variant or size union.
- Name tokens by role, type them with `satisfies`, and share them across React and React Native.
- Encode accessibility in the props: required labels, roles, states and adequate touch targets.
- Restrict style overrides on branded controls, and keep business logic out of shared UI.
- Treat shared components as a public API: make additive changes, deprecate before removal, and test by role.
