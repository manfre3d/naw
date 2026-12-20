---
name: scss-best-practices
description: Write clean, maintainable SCSS for Angular components — design tokens, BEM naming, modern Sass modules, breakpoints, container queries, motion, and accessibility
references:
  - references/design-tokens.md
  - references/naming-and-nesting.md
  - references/responsive-and-motion.md
  - references/anti-patterns.md
---

# Writing SCSS

This project uses SCSS throughout, with a design-token system in `src/styles.scss` and per-component scoped stylesheets. Follow these practices for consistency, maintainability, and correctness.

> **References** — load for deeper coverage:
> - [[references/design-tokens.md]] — CSS custom properties and what each is for
> - [[references/naming-and-nesting.md]] — BEM conventions, SCSS nesting rules, `&` usage
> - [[references/responsive-and-motion.md]] — `clamp()`, breakpoints, `prefers-reduced-motion`
> - [[references/anti-patterns.md]] — before/after for the most common mistakes

## Design Tokens  [[references/design-tokens.md]]

- **ALWAYS** use CSS custom properties (`var(--color-*)`, `var(--radius-*)`, etc.) for color, spacing tokens, shadows, and transitions — never hard-code raw values in component files
- All tokens are defined in `src/styles.scss` under `:root` (one light palette, no theme variants)
- **AVOID** duplicating a token value — if you need a new shade, add a new token to `src/styles.scss`

```scss
// PREFER
color: var(--color-text);
border-radius: var(--radius-md);
box-shadow: var(--shadow);

// AVOID
color: #10131F;
border-radius: 12px;
```

## Naming & Structure  [[references/naming-and-nesting.md]]

- Use flat, descriptive BEM-style class names: `.block`, `.block__element`, `.block--modifier`
- In this project the convention is shorter: `.block-element` and `.block--modifier` (double-dash for modifiers only)
- Keep component stylesheets to the classes that component owns — no reaching into child components
- **PREFER** `&--modifier` and `&:hover` nesting over separate rules at the top level

```scss
// PREFER
.badge-chip {
  padding: 0.2rem 0.6rem;

  &--accent {
    background-color: var(--color-accent-solid);
    color: var(--color-on-accent);
  }

  &--muted {
    color: var(--color-muted);
  }
}

// AVOID
.badge-chip { padding: 0.2rem 0.6rem; }
.badge-chip--accent { background-color: var(--color-accent-solid); }
```

## Sass Module System

- **PREFER** `@use` over `@import` — `@import` is deprecated in Dart Sass
- Side-effect-only imports need no namespace (`@use 'some/library'`); shared mixins/functions use `@use '../partial' as name`
- **AVOID** `@import` for project partials
- No CSS framework: the base element reset lives at the top of `src/styles.scss` — don't reintroduce framework-wide imports for single utilities

## Responsive Design  [[references/responsive-and-motion.md]]

- **PREFER** `clamp(min, preferred, max)` for fluid typography and spacing over hard breakpoints
- Breakpoints come only from `src/app/stage/_layout.scss` (`@use '../stage/layout' as *;`, then `@media #{$stacked}`): never write a width in a component. Inside a panel, prefer a container query on its own size
- On `$one-screen` windows type and spacing follow `svh` as well as `vw`: the page must fit the height
- Write media queries **inside** the rule they modify using SCSS nesting — not at the file bottom

```scss
// PREFER
.hero-bio {
  font-size: 0.975rem;
  max-width: 400px;

  @media #{$stacked} {
    max-width: 100%;
  }
}

// AVOID
.hero-bio { font-size: 0.975rem; max-width: 400px; }
@media (max-width: 860px) { .hero-bio { max-width: 100%; } }
```

## Colour scheme

- Day and night are two sets of tokens in `styles.scss`: `:root` and `:root[data-time='night']`. A new colour token needs a value that works in both
- **AVOID** `@media (prefers-color-scheme: …)` and night selectors in a component when a token can do it: the system's theme is ignored on purpose

## Motion & Accessibility  [[references/responsive-and-motion.md]]

- **ALWAYS** include a `@media (prefers-reduced-motion: reduce)` block for any animation or transition that is non-trivial
- The global `styles.scss` already sets `transition-duration: 0.001ms` on all elements under `prefers-reduced-motion` — component-level animations (`@keyframes`, `animation:`) must be explicitly suppressed
- There are no scroll reveals. A change of view goes through `PageTurn.run`, which skips the animation under reduced motion

```scss
// PREFER
.my-element {
  animation: slide-in 0.5s var(--ease-out) both;
}

@media (prefers-reduced-motion: reduce) {
  .my-element { animation: none; }
}
```

## Layout Primitives

- **PREFER** CSS Grid and Flexbox for every layout; there is no CSS framework
- Use the `inset` shorthand (`inset: 0`) instead of four separate `top/right/bottom/left: 0` declarations
- Use `gap` instead of margins between flex/grid children

## Performance

- **AVOID** universal selectors (`*`) and deep descendant selectors in component styles — they escape `ViewEncapsulation.Emulated`
- Keep `z-index` values meaningful and documented; use a consistent scale (0, 1, 10, 100, 200)
- **AVOID** `!important` — if you need it, the specificity architecture is wrong

## General Principles  [[references/anti-patterns.md]]

- Component stylesheets own only what they render — global utilities live in `styles.scss`
- Theming = tokens; layout = component styles; no overlap
- When in doubt, use a token rather than a raw value
