---
name: css-responsive
description: "Use when building responsive or fluid CSS: container queries (size the component, not the viewport), clamp() for fluid type and spacing, logical properties for internationalization, and why viewport-breakpoint-only design is fading."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/responsive
---

# Responsive & Fluid Layout

Responsive design used to mean one thing: media queries that snap the layout at a handful of
viewport widths. That model is now the *fallback*, not the foundation. The viewport is the wrong
thing to measure — a card doesn't care how wide the *window* is, it cares how much room *it* was
given. And most "responsive" values don't need to snap at all; they can flow continuously.

This page covers the modern toolkit: **container queries** (size a component to its container),
**`clamp()`** (fluid type and space with no breakpoints), **logical properties** (spacing that
follows writing mode and RTL for free), **`min()`/`max()`**, and the **new viewport units**
(`dvh`/`svh`/`lvh`) that fix the mobile URL-bar bug. Media queries still matter — but they should be
the last tool you reach for, not the first.

## Container queries: size the component, not the window

The problem: a media query asks "how wide is the *viewport*?" But a component's ideal layout depends
on how wide *its slot* is. The same card sits in a wide main column, a narrow sidebar, and a
three-up grid — three different widths at the *same* viewport size. Viewport media queries can't tell
these apart, so you end up threading state down as modifier classes (`.card--sidebar`,
`.card--compact`) that duplicate the breakpoint logic everywhere the component is used.

Container queries invert this. You declare an element a **query container**, then style its
descendants based on *that container's* size. The component becomes genuinely context-independent:
drop it anywhere and it adapts to the space it's actually in.

> 🟡 **Optimization** — Container queries reached **Baseline 2023** (interoperable across Chrome,
> Edge, Firefox, and Safari since February 2023) and became **Baseline Widely available** in 2025.
> Safe for most audiences today; if you must support browsers older than ~2023, ship a sensible
> single-column default and treat the query as progressive enhancement. **When NOT to use it:** for
> page-level layout that genuinely tracks the *window* (a top nav collapsing, an overall page grid) —
> that's what the viewport is for. Container queries are for *components*.

```css
/* BAD — the card's layout is dictated by the viewport, so the same card
   can't reflow independently in a sidebar vs. a wide column. */
@media (min-width: 700px) {
  .card { grid-template-columns: 120px 1fr; }
}
```

```css
/* GOOD — the parent is a container; the card responds to the parent's width. */
.card-slot { container-type: inline-size; }

.card { display: grid; gap: 12px; }
@container (min-width: 380px) {
  .card { grid-template-columns: 120px 1fr; }
}
```

`container-type: inline-size` means "track the inline (usually horizontal) size." Below is one card
in two different-width slots — no viewport change, no extra classes, same markup:

```preview
<style>
  .row { display: flex; gap: 16px; font-family: system-ui, sans-serif; }
  .slot { container-type: inline-size; border: 2px dashed #94a3b8; padding: 8px; border-radius: 10px; }
  .wide { flex: 0 0 300px; }
  .narrow { flex: 0 0 150px; }
  .card { display: grid; gap: 8px; background: #6d28d9; color: #fff; padding: 12px; border-radius: 8px; }
  .thumb { background: #c4b5fd; border-radius: 6px; height: 52px; }
  .card h4 { margin: 0; font-size: 15px; }
  .card p { margin: 0; font-size: 12px; opacity: .85; }
  @container (min-width: 260px) {
    .card { grid-template-columns: 72px 1fr; align-items: center; }
  }
</style>
<div class="row">
  <div class="slot wide"><div class="card"><div class="thumb"></div><div><h4>Wide slot</h4><p>Two-column: thumb beside text.</p></div></div></div>
  <div class="slot narrow"><div class="card"><div class="thumb"></div><div><h4>Narrow slot</h4><p>Stacks.</p></div></div></div>
</div>
```

### Container query units and named containers

Inside a query container you also get **container-relative units**: `cqi` (1% of the container's
inline size), `cqb` (block size), plus `cqmin`/`cqmax`. These let padding, font size, or gaps scale
to the *container* instead of the viewport — pairs beautifully with `clamp()`.

> 🔴 **Advanced / gotcha** — A query container **cannot be queried by its own descendants against a
> dimension it sizes from the content.** Setting `container-type: size` (both axes) or `inline-size`
> makes the element establish size containment on the queried axis, so its children's size can't feed
> back into it — otherwise you'd get an infinite loop. In practice: put `container-type` on a
> *wrapper*, not on the element whose intrinsic height you're trying to measure, and prefer
> `inline-size` (`size` also containifies block size, which collapses auto-height elements). **When
> NOT to use it:** don't put `container-type: inline-size` on an element you also expect to size to
> its content's height in the block direction — use a wrapper.

```css
/* Name containers when you have nested ones, so a query targets the right level. */
.sidebar { container: sidebar / inline-size; }  /* shorthand: name / type */
.card-slot { container: card / inline-size; }

@container card (min-width: 380px) { /* ... */ }   /* queries the nearest 'card' */
```

## `clamp()`: fluid type and spacing without breakpoints

The problem: with breakpoints, a heading is `28px` up to 767px, then *jumps* to `44px`. Between those
sizes it's either too big or too small, and the jump is visually abrupt. You're approximating a smooth
curve with a staircase.

`clamp(MIN, PREFERRED, MAX)` gives you the curve directly. The browser picks `PREFERRED` but never
lets it fall below `MIN` or rise above `MAX`. Put a viewport-relative unit in `PREFERRED` and the
value scales continuously with the screen, pinned at both ends so it never gets absurd.

> 🟢 **Best practice** — Use `clamp()` for fluid type, spacing, and container padding.
> `clamp()`, `min()`, and `max()` are **Baseline Widely available** (interoperable since 2020) —
> no caveat, reach for them freely.

```css
/* GOOD — one declaration replaces three breakpoints, and it scales smoothly. */
h1 { font-size: clamp(1.75rem, 1.2rem + 3vw, 2.75rem); }
/*                     ^min      ^preferred  ^max
   The '1.2rem +' base keeps it accessible: because part of the value is rem,
   the text still responds to the user's browser zoom / font-size setting. */
```

> 🔴 **Advanced / gotcha** — A `PREFERRED` that is *pure* `vw` (e.g. `font-size: 4vw`) can break
> zoom: the text scales with the viewport but ignores the user's font-size preference, which is a
> WCAG 1.4.4 (Resize Text) failure. **Always keep a `rem`/`em` term in the preferred value**
> (`1rem + 2vw`), so zooming still enlarges the text. **When NOT to use it:** don't use raw
> viewport units alone for anything a user needs to be able to enlarge.

Here the heading scales with the preview's own width. Because the container is narrow, you're seeing
the lower part of the curve; the same declaration would grow toward its max on a full page:

```preview
<style>
  .wrap { font-family: system-ui, sans-serif; padding: 8px; }
  .fluid {
    margin: 0;
    font-size: clamp(1.25rem, 1rem + 4vw, 3rem);
    line-height: 1.1;
    color: #0f766e;
    font-weight: 800;
  }
  .note { margin: 6px 0 0; font-size: 12px; color: #64748b; }
</style>
<div class="wrap">
  <h1 class="fluid">Fluid heading</h1>
  <p class="note">clamp(1.25rem, 1rem + 4vw, 3rem) — smooth, no breakpoint.</p>
</div>
```

Use the same idea for spacing so gutters breathe on large screens and tighten on phones:

```css
.section { padding-block: clamp(2rem, 5vw, 5rem); }
.stack   { gap: clamp(0.75rem, 2vw, 1.5rem); }
```

## Logical properties: spacing that follows writing mode

The problem: `margin-left`, `padding-top`, `left`, `border-right` are all hard-coded to physical
directions. In a right-to-left language (Arabic, Hebrew) or a vertical writing mode, "left" is the
wrong edge. You end up maintaining an RTL stylesheet that flips every physical property by hand.

Logical properties describe space by its **flow-relative** role instead:

| Physical | Logical | Sets |
|---|---|---|
| `margin-left` / `margin-right` | `margin-inline-start` / `-end` | start/end of the inline (text) axis |
| `margin-top` / `margin-bottom` | `margin-block-start` / `-end` | start/end of the block axis |
| `margin-left` **and** `-right` | `margin-inline` | both inline sides (shorthand) |
| `padding-top` **and** `-bottom` | `padding-block` | both block sides (shorthand) |
| `left` / `top` (positioning) | `inset-inline-start` / `inset-block-start` | flow-relative offsets |
| `width` / `height` | `inline-size` / `block-size` | measure along each axis |
| `text-align: left` | `text-align: start` | reading start |

In LTR they behave identically to their physical twins; in RTL or vertical modes they flip
automatically. One stylesheet, every writing mode.

> 🟢 **Best practice** — Default to logical properties for margins, padding, borders, `inset`, and
> sizing. They're **Baseline Widely available** (interoperable since ~2021; Safari 12.2+) and cost
> nothing extra in LTR. The `margin-inline: auto` idiom is the cleanest way to center a block.

```preview
<style>
  .demo { display: flex; gap: 16px; font-family: system-ui, sans-serif; }
  .box {
    padding-block: 10px;       /* top + bottom */
    padding-inline: 16px;      /* left + right (or flipped in RTL) */
    border-inline-start: 4px solid #dc2626;  /* leading edge, follows direction */
    background: #fef2f2; border-radius: 6px; min-width: 90px;
  }
  .ltr { direction: ltr; }
  .rtl { direction: rtl; }
  .tag { font-size: 11px; color: #991b1b; margin-bottom: 4px; }
</style>
<div class="demo">
  <div class="ltr"><div class="tag">direction: ltr</div><div class="box">Accent on the left.</div></div>
  <div class="rtl"><div class="tag">direction: rtl</div><div class="box">التمييز على اليمين</div></div>
</div>
```

The exact same `.box` rule puts the accent border on the reading-start edge in both directions — left
in LTR, right in RTL — with no separate RTL override.

> 🟡 **Optimization** — You don't have to convert an entire legacy codebase overnight. Logical and
> physical properties coexist fine. **When NOT to use it:** when a value is *genuinely* tied to a
> physical direction (e.g. a drop shadow offset that must always fall to the visual bottom-right
> regardless of language) — there, physical is the correct intent, not a bug.

## `min()` and `max()`: guardrails inline

`min()` and `max()` pick the smaller/larger of their arguments at compute time, mixing units freely.
The classic use is a **responsive container without a media query**:

```css
/* "90% of the parent, but never wider than 70ch" — fluid, then capped. */
.container { inline-size: min(90%, 70ch); margin-inline: auto; }

/* "at least 44px for a tap target, or 5vw if that's bigger" */
.tap-target { min-block-size: max(44px, 5vw); }
```

Read `min()` as "cap it here" and `max()` as "floor it here" — counterintuitive, but `min(90%, 70ch)`
*caps* width at `70ch`. `clamp(a, b, c)` is exactly `max(a, min(b, c))` with nicer ergonomics.

> 🟢 **Best practice** — `min(90%, 70ch)` (or a `clamp`) for main content width beats a stack of
> `max-width` + media queries. One line, no breakpoints, and it keeps line length readable at every
> size. Baseline Widely available.

## Viewport units and the mobile URL-bar problem

The problem: `100vh` on mobile is measured against the *largest* viewport — the state with the browser
URL bar retracted. When the URL bar is showing (the default on load), `100vh` is taller than the
visible area, so a full-height hero gets its bottom cut off under the browser chrome. This has been a
notorious mobile bug for years.

The fix is the newer viewport-unit variants:

| Unit | Meaning | Use for |
|---|---|---|
| `svh` | **Small** viewport height — URL bar *showing* (smallest) | Guaranteeing content fits without clipping |
| `lvh` | **Large** viewport height — URL bar *hidden* (largest) | Backgrounds that should fill when chrome retracts |
| `dvh` | **Dynamic** — tracks the current state, updates live | Full-height layouts that should always match the visible area |
| `vh` | Legacy — usually equals `lvh` on mobile | Avoid alone for full-height on mobile |

> 🟡 **Optimization** — `svh`/`lvh`/`dvh` (and the `vw`/`vi`/`vb` siblings) reached **Baseline Widely
> available in 2025** (interoperable across engines since late 2022: Chrome 108, Firefox 101, Safari
> 15.4). Prefer `dvh`/`svh` over `vh` for full-height mobile layouts. **When NOT to use it:** `dvh`
> *animates* as the URL bar slides — if that reflow is distracting for a sticky full-height panel,
> use `svh` (stable, always fits) instead. And keep `min-height`, not `height`, so content taller
> than the viewport can still scroll.

```css
/* BAD — bottom of the hero hides under the mobile URL bar on load. */
.hero { height: 100vh; }
```

```css
/* GOOD — fills the actual visible area; content can still overflow-scroll. */
.hero { min-block-size: 100dvh; }     /* logical + dynamic viewport unit */
/* Prefer svh if you want a rock-steady height that never reflows: */
.hero-stable { min-block-size: 100svh; }
```

## De-emphasize breakpoint-only design

Breakpoints aren't obsolete — but the default should be *layouts that don't need them*. Before
writing a media query, ask whether the job is better done by something intrinsic:

- **Column that wraps on its own** → `flex-wrap: wrap` + `flex-basis`, or
  `grid-template-columns: repeat(auto-fit, minmax(220px, 1fr))`. The grid reflows from N columns to 1
  with zero media queries.
- **Component that adapts to its slot** → container query, not viewport query.
- **A value that should scale** → `clamp()` / `min()` / `max()`, not a breakpoint jump.
- **Genuinely page-level, window-driven change** (top nav, overall page shell, print) → *now* a media
  query is the right tool.

```preview
<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(90px, 1fr));
    gap: 8px; font-family: system-ui, sans-serif;
  }
  .grid > div {
    background: #2563eb; color: #fff; padding: 14px 8px;
    border-radius: 6px; text-align: center; font-size: 13px;
  }
</style>
<div class="grid">
  <div>1</div><div>2</div><div>3</div><div>4</div><div>5</div><div>6</div>
</div>
```

That grid — `repeat(auto-fit, minmax(90px, 1fr))` — packs as many columns as fit and reflows to fewer
(down to one) as space shrinks, with **no media queries at all**. This intrinsic-first approach is the
heart of modern responsive design: media queries handle the exceptions, not the rule.

> 🟡 **Optimization** — Reach for `auto-fit` vs `auto-fill` deliberately: `auto-fit` collapses empty
> tracks so the present items stretch to fill the row; `auto-fill` keeps empty phantom tracks,
> leaving gaps. **When NOT to use it:** if you want items to keep a fixed width and *not* stretch when
> there are few of them, use `auto-fill` (or a fixed track size), not `auto-fit`.

## When you do write a media query: mobile-first

For the breakpoints you *do* need, default to **mobile-first** — base styles target the small screen,
and `min-width` queries *add* complexity as the viewport grows. Writing `max-width` queries instead
means starting from the most complex layout and clawing things back, which is harder to reason about and
loads desktop-weight CSS as the baseline that phones must still parse.

```css
/* 🔴 desktop-first: the base is the heavy layout; every query undoes it for smaller screens */
.layout { display: grid; grid-template-columns: 240px 1fr; }
@media (max-width: 800px) { .layout { grid-template-columns: 1fr; } }

/* 🟢 mobile-first: the base is the simple single column; queries ADD the sidebar when there's room */
.layout { display: grid; grid-template-columns: 1fr; }
@media (min-width: 800px) { .layout { grid-template-columns: 240px 1fr; } }
```

> 🟢 **Best practice** — base styles are the phone layout; `min-width` queries progressively enhance
> upward. The mental model is additive ("what does more space let me add?") rather than subtractive, and
> it pairs naturally with the intrinsic-first patterns above. Keep each query *adjacent to the rule set
> it modifies*, not in a separate breakpoints file, so a component's responsive behaviour reads in one
> place.

> 🟡 **Optimization** — mobile-first is the right default, not an absolute law. **When it doesn't
> matter:** an intrinsic layout (`auto-fit` grid, `clamp`, container queries) often needs *no* media
> query at all — in which case there's no "direction" to pick. And a genuinely desktop-only tool (a
> data-dense dashboard that isn't used on phones) can reasonably start from its real target. Mobile-first
> is about managing complexity, not a ritual.

## Sources

- [Container queries — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries)
- [CSS Container Queries (Size) — caniuse](https://caniuse.com/css-container-queries)
- [Baseline 2023 — web.dev](https://web.dev/blog/baseline2023)
- [The large, small, and dynamic viewport units — web.dev](https://web.dev/blog/viewport-units)
- [Viewport unit variants (svh, lvh, dvh) — caniuse](https://caniuse.com/viewport-unit-variants)
- [clamp() — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/clamp)
- [min() — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/min)
- [max() — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/max)
- [Logical properties for margins, borders, and padding — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values/Margins_borders_padding)
- [Logical Properties — web.dev](https://web.dev/learn/css/logical-properties)
- [CSS length values (viewport units) — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/length)
