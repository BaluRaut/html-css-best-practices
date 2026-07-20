---
name: css
description: "Apply modern CSS best practices when writing, reviewing, or refactoring styles — layout (Grid/Flexbox), the cascade and specificity, cascade layers, custom properties, :has() and nesting, container queries, oklch color, responsive/fluid design, animation, dark mode, and performance. Baseline-verified for 2026. Read the referenced files for detail."
metadata:
  source: https://baluraut.github.io/html-css-best-practices
---

# CSS Best Practices

Apply these when writing, reviewing, or refactoring CSS. Each rule on the reference pages is labelled 🟢 best practice / 🟡 optimization / 🔴 advanced-gotcha, with a bad-vs-good example, a "when not to", and its browser-support floor. Sourced from [baluraut.github.io/html-css-best-practices](https://baluraut.github.io/html-css-best-practices/).

## Core principles

- Prefer semantic, accessible, maintainable markup and styles over clever or terse ones.
- Use a modern feature when its browser support fits your target — and state the Baseline/support floor when it matters.
- **These are guidelines and trade-offs, not laws.** Every optimization here says when *not* to apply it.
- Accessibility is not optional polish; it is correctness. Semantic HTML first, ARIA only to fill genuine gaps.
- Prefer platform features (intrinsic layout, container queries, color-scheme) over hand-rolled or JS workarounds.

## Reference files

Read the file for the topic you're working on — each is a focused, self-contained guide:

- **[How the browser renders](references/rendering.md)** — To write fast, predictable CSS you need a mental model of what the browser actually does with it. Every visual property you set feeds a pipeline: the browser computes styles, works
- **[The Cascade, Specificity & Layers](references/cascade.md)** — Two rules set the same property on the same element. Which one wins? That decision is the
- **[Layout: Grid vs Flexbox](references/layout.md)** — Modern CSS layout is two complementary engines, not one. **Flexbox** lays content out along a single axis — a row *or* a column that can wrap. **Grid** lays content out on two axes
- **[Custom Properties (CSS Variables)](references/custom-properties.md)** — A custom property is any property whose name starts with `--`, holding a value you read back with
- **[Modern CSS Selectors](references/selectors.md)** — Selectors are the API between your markup and your styles. For a decade the model was one-directional: you could only style an element based on itself, its ancestors, or an earlier
- **[Responsive & Fluid Layout](references/responsive.md)** — Responsive design used to mean one thing: media queries that snap the layout at a handful of viewport widths. That model is now the *fallback*, not the foundation. The viewport is 
- **[Color](references/color.md)** — Color in CSS used to mean picking hex codes out of a design tool and hoping they looked balanced. Modern CSS gives you a perceptual color model (`oklch()`), a way to compute one co
- **[CSS Architecture: Scaling Styles Without the Spiral](references/css-architecture.md)** — Every CSS codebase past a few hundred lines faces the same two questions: **where does a style apply** (scope) and **which rule wins when two collide** (order). Every methodology —
- **[Animations & transitions](references/animations.md)** — Motion is the fastest way to make an interface feel broken. A transition that stutters at 15fps reads as *cheap* far more than no transition at all. The good news: smooth animation
- **[Dark mode](references/dark-mode.md)** — Dark mode is more than swapping black for white. Done well it's four layers, each one optional and additive: tell the browser your page supports both schemes (so *native* UI — scro
- **[CSS Performance](references/css-performance.md)** — Most "slow CSS" advice on the web is about the wrong thing. Selector matching is rarely your bottleneck on modern engines. What actually costs frames is **layout and paint work** —

## When reviewing markup or styles

1. Name the issue (e.g. "div acting as a button — not keyboard-accessible", "id used for styling", "!important").
2. Explain *why* it's a problem — the a11y failure, the specificity war, the layout shift — not just "not idiomatic".
3. Suggest the recommended approach with a minimal change; preserve the visual/behavioral result.
4. Distinguish a real defect (a11y break, broken layout) from a preference — don't inflate style into blockers.

## When refactoring CSS/HTML

Preserve the rendered result. Replace non-semantic markup with the right element, reduce specificity and
nesting, replace magic numbers with tokens/custom properties, prefer intrinsic layout over media queries,
and delete dead rules. Make the smallest change that achieves the goal.

## Performance priorities

Optimize only when it helps. In rough order of real-world impact:

1. animate only transform and opacity (composite-only, 60fps); animating layout props (width/top/margin) causes jank
2. forced synchronous layout / layout thrash (reading offsetHeight then writing in a loop) — the real slow path, not selectors
3. skip offscreen work with content-visibility:auto + contain-intrinsic-size on long pages
4. ship less CSS; avoid @import (it blocks); will-change only sparingly (it creates layers, not free speed)

Do not introduce complexity without a measurable benefit.

## Output expectations

Generated markup and styles should be semantic, accessible (labels, roles, focus, contrast), responsive,
valid, and use modern platform features appropriate to the support target — with the support floor noted
when a feature is newly Baseline.
