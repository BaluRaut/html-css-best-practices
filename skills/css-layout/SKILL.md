---
name: css-layout
description: "Use when building CSS layout: choosing Grid vs Flexbox (and combining them), subgrid, intrinsic sizing, gap, and the modern layout patterns that replace float and absolute-position hacks."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/layout
---

# Layout: Grid vs Flexbox

Modern CSS layout is two complementary engines, not one. **Flexbox** lays content out along a
single axis — a row *or* a column that can wrap. **Grid** lays content out on two axes at once —
rows *and* columns aligned to a shared structure. Almost every "how do I position this?" question
resolves cleanly once you pick the right one, and the float/`position: absolute` hacks that used to
answer it can be retired for good.

The one-line heuristic: **content-driven, one direction → Flexbox. Structure-driven, two directions
→ Grid.** They nest freely — a Grid cell is a perfectly good flex container, and vice versa.

## Flexbox: one axis, content-sized

Flexbox distributes items along its **main axis** and aligns them on the **cross axis**. It shines
when you don't know or don't care how many items there are and want them to size to their content
and wrap when they run out of room — toolbars, tag lists, nav bars, button rows.

```preview
<style>
  .bar {
    display: flex;
    flex-wrap: wrap;          /* items drop to the next line instead of overflowing */
    gap: 8px;                 /* consistent spacing, no margin hacks */
    align-items: center;
    padding: 12px;
    font: 14px system-ui;
  }
  .bar .grow { flex: 1; }     /* this one absorbs the leftover space */
  .tag {
    padding: 6px 12px; border-radius: 999px;
    background: #7c3aed; color: #fff; font-weight: 600;
  }
  .grow { background: #e2e8f0; color: #334155; text-align: center; }
</style>
<div class="bar">
  <span class="tag">Home</span>
  <span class="tag">Docs</span>
  <span class="tag">Blog</span>
  <span class="tag grow">flex:1 — I eat the leftover space</span>
  <span class="tag">Sign in</span>
</div>
```

The `flex` shorthand is the whole game: `flex: <grow> <shrink> <basis>`. `flex: 1` means "grow to
fill, shrink if needed, starting from a 0 basis" — equal-width columns. `flex: 0 0 auto` means
"size to content, never grow or shrink" — a fixed pill. Reach for `flex-basis` over `width` in a
flex container so shrink/grow behave predictably.

> 🟢 **Best practice** — Use Flexbox when the number of items is dynamic or content-driven and you
> want one direction with wrapping. Set `flex-wrap: wrap` and a `gap` so the row degrades gracefully
> on narrow screens without a single media query.

> 🔴 **Advanced / gotcha** — The default `min-width: auto` on flex items means an item **refuses to
> shrink below its content's intrinsic size**, so a long word or an overflowing `<pre>` blows the
> layout wider than its container. The fix is `min-width: 0` (or `overflow: hidden`) on the flex
> item. **When it bites:** truncating text with `text-overflow: ellipsis` inside a flex child — it
> silently won't clip until you add `min-width: 0`.

## Grid: two axes, structure-first

Grid defines an explicit set of rows and columns; items are placed into that structure. Use it when
you have a real two-dimensional layout — cards aligned in both directions, a page skeleton, any
"things line up across *and* down" situation.

The single most useful responsive pattern needs **zero media queries**. `repeat(auto-fit,
minmax(MIN, 1fr))` says "fit as many columns as will hold at least MIN wide, then stretch them to
share the row." The grid reflows itself as the container changes:

```preview
<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
    gap: 10px;
    padding: 12px;
    font: 13px system-ui;
  }
  .grid > div {
    background: #7c3aed; color: #fff; font-weight: 600;
    padding: 18px 10px; border-radius: 8px; text-align: center;
  }
</style>
<div class="grid">
  <div>1</div><div>2</div><div>3</div><div>4</div>
  <div>5</div><div>6</div><div>7</div><div>8</div>
</div>
```

> 🟢 **Best practice** — Reach for `repeat(auto-fit, minmax(min, 1fr))` as your default card/gallery
> grid. It's fully interoperable (shipped with Grid in 2017) and replaces a stack of breakpoint
> media queries with one line that adapts to the *container's* real width.

> 🟡 **Optimization** — `auto-fit` vs `auto-fill` differ only when the row isn't full: `auto-fit`
> collapses empty tracks so existing items stretch to fill the row; `auto-fill` keeps the empty
> tracks, so items stay at their `minmax` size and leave gaps. **When NOT to use auto-fit:** when
> you want items to hold a fixed max width and *not* balloon on a wide screen with few items — then
> `auto-fill` (or a `max()` in the minmax) is what you want.

### Named regions with `grid-template-areas`

For a page skeleton — header, sidebar, main, footer — `grid-template-areas` lets you draw the
layout as ASCII art. It's the readable, modern replacement for the old float-based "holy grail"
layout, and re-flowing for mobile is just a second `grid-template` inside a media query.

```preview
<style>
  .page {
    display: grid;
    grid-template-areas:
      "header header"
      "nav    main"
      "footer footer";
    grid-template-columns: 90px 1fr;
    grid-template-rows: auto 1fr auto;
    gap: 6px; height: 150px; padding: 8px;
    font: 12px system-ui;
  }
  .page > * { border-radius: 6px; padding: 8px; color: #fff; font-weight: 600; }
  .h  { grid-area: header; background: #7c3aed; }
  .n  { grid-area: nav;    background: #0ea5e9; }
  .m  { grid-area: main;   background: #334155; }
  .f  { grid-area: footer; background: #64748b; }
</style>
<div class="page">
  <div class="h">header</div>
  <div class="n">nav</div>
  <div class="m">main</div>
  <div class="f">footer</div>
</div>
```

The visual grid in the source *is* the documentation — you can see the layout without a diagram.
Every area name must form a complete rectangle; use `.` for an empty cell.

## Centering: `place-items` and `place-content`

Centering was CSS's oldest embarrassment. It's now one line. Both Grid and Flexbox accept
`place-items: center` (shorthand for `align-items` + `justify-items`) to center every item on both
axes:

```preview
<style>
  .center {
    display: grid;
    place-items: center;      /* dead-center, both axes, one line */
    height: 120px;
    background: #ede9fe; border-radius: 10px;
    font: 15px system-ui;
  }
  .center .badge {
    padding: 14px 22px; border-radius: 8px;
    background: #7c3aed; color: #fff; font-weight: 700;
  }
</style>
<div class="center">
  <span class="badge">Perfectly centered</span>
</div>
```

`place-items` aligns *each item* within its cell; `place-content` aligns the *whole grid/flex track
group* within the container when there's spare space. For a single child, `display: grid;
place-items: center` is the shortest correct centering recipe in CSS — no transforms, no absolute
positioning, no known dimensions required.

> 🟢 **Best practice** — Center with `display: grid; place-items: center` (or `place-content` for
> flex). It works without knowing the element's size and doesn't remove it from flow the way the old
> `position: absolute; top: 50%; transform: translate(-50%,-50%)` hack did.

## `gap` — spacing without margin math

`gap` (and its `row-gap` / `column-gap` longhands) puts space *between* items only — no leading or
trailing margin, no `:last-child` margin resets, no collapsing surprises. It works in Grid,
Flexbox, and multi-column. In Flexbox it's Baseline since **April 2021** (Safari 14.1 was the last
engine to ship it); check caniuse if you must support older Safari.

> 🟡 **Optimization** — Replace margin-based spacing with `gap` in every flex/grid container. **The
> one caveat:** `gap` spaces items *within a single container* — it can't space out margins between
> separate containers or apply to a non-flex/grid element. For flowing prose, `margin` (or the owl
> selector `* + *`) is still the right tool.

## `subgrid` — align nested grids to the parent

A common frustration: a row of cards where each card is itself a grid (image / title / body /
footer), and you want the titles and footers to line up *across* cards even though their content
lengths differ. Independent grids can't do this — each card sizes its own rows. `subgrid` lets a
nested grid adopt its parent's track lines, so everything aligns to one shared grid.

```preview
<style>
  .cards {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-template-rows: auto auto;
    gap: 10px; padding: 12px; font: 12px system-ui;
  }
  .card {
    display: grid;
    grid-template-rows: subgrid;   /* inherit the parent's row lines */
    grid-row: span 2;              /* this card spans 2 parent rows */
    gap: 6px;
    background: #ede9fe; border-radius: 8px; padding: 8px;
  }
  .card .title { background: #7c3aed; color: #fff; padding: 6px; border-radius: 5px; font-weight: 700; }
  .card .body  { background: #fff; color: #334155; padding: 6px; border-radius: 5px; }
</style>
<div class="cards">
  <div class="card"><div class="title">Short</div><div class="body">Body A</div></div>
  <div class="card"><div class="title">A longer title that wraps</div><div class="body">Body B</div></div>
  <div class="card"><div class="title">Mid title</div><div class="body">Body C — taller body content here to show alignment</div></div>
</div>
```

Notice the three title bars share a baseline row and the three body panels share theirs, even though
the middle title wraps to two lines — because all cards align to the *parent* grid's rows, not their
own. Without `subgrid`, each card's rows would size independently and nothing would line up.

> 🟡 **Optimization** — `subgrid` reached **Baseline Widely available in March 2026** (it was
> Baseline newly available back in September 2023, when Chrome 117 joined Firefox and Safari). It's
> the correct tool for cross-card alignment and card-inside-grid layouts. **Support caveat:** on
> browsers older than ~2023 the item just becomes a normal grid — the cross-card alignment silently
> disappears rather than breaking the page, so treat subgrid as a progressive enhancement and
> confirm the un-aligned fallback is acceptable. Check caniuse for your target.

## Intrinsic sizing: `min-content`, `max-content`, `fit-content`

Track and box sizes don't have to be fixed lengths or `fr` fractions. The intrinsic keywords let the
content decide:

| Keyword | Sizes to… |
|---|---|
| `min-content` | The largest *unbreakable* piece — the longest word; wraps as tightly as possible. |
| `max-content` | The content laid out with **no** wrapping — its full natural width. |
| `fit-content(x)` | `max-content`, but clamped to `x` — grows with content up to a cap, then wraps. |
| `auto` | In a grid track, roughly `max-content` but yields to `fr` and can stretch. |

These are ideal for "as wide as it needs, no wider" columns — a sidebar that hugs its widest label,
a `fit-content(20ch)` caption column. Combine with `minmax()` for a floor and ceiling:
`grid-template-columns: fit-content(200px) 1fr;`.

> 🔴 **Advanced / gotcha** — `min-content` / `max-content` are powerful but easy to misuse for whole
> layouts: `max-content` never wraps, so one long string can force horizontal overflow of the entire
> page. **When NOT to use them:** as the sizing for main content areas that must stay within the
> viewport. Keep them for small, content-hugging tracks (labels, badges, nav), and pair with
> `minmax()`/`clamp()` when overflow is a risk.

## Retire the old hacks

Grid and Flexbox make an entire generation of layout workarounds obsolete. If you're reaching for
these, reach for a layout engine instead:

| Old hack | Modern replacement |
|---|---|
| `float` + clearfix for columns | Grid or Flexbox |
| `position: absolute; top:50%; transform` to center | `place-items: center` |
| `display: inline-block` + `font-size: 0` to kill gaps | Flexbox with `gap` |
| Fixed-width `%` columns + `margin` gutters | `grid-template-columns` + `gap` |
| Negative-margin gutters (old grid frameworks) | `gap` |
| JS "equal height columns" | Grid rows, or Flexbox `align-items: stretch` (the default) |

> 🔴 **Advanced / gotcha** — `float` and `position` still have narrow, legitimate uses: `float` for
> wrapping text around a pull-quote or figure, and `position: absolute`/`sticky` for overlays,
> tooltips, corner badges, and sticky headers. **When NOT to abandon them:** those overlap/pinning
> cases — Grid and Flexbox lay out *in flow* and can't pull an element out of it. Use positioning
> for out-of-flow overlays, layout engines for everything structural.

## Combining them

The real answer to most layouts is "both." Use Grid for the page-level, two-dimensional skeleton;
drop Flexbox inside individual cells for one-dimensional content that flows and wraps. A card grid
(`repeat(auto-fit, minmax(…))`) whose cards are flex columns (`display:flex; flex-direction:column`)
so a footer pins to the bottom is the canonical modern component — two engines, each doing the job
it's best at.

> 🟢 **Best practice** — Don't pick a single tool for a whole page. Grid for the 2D structure,
> Flexbox for the 1D pieces inside it. They're designed to nest, and mixing them is idiomatic, not a
> compromise.

## Sources

- [MDN — CSS grid layout](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout)
- [MDN — CSS flexible box layout](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout)
- [MDN — Subgrid](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout/Subgrid)
- [MDN — `place-items`](https://developer.mozilla.org/en-US/docs/Web/CSS/place-items)
- [MDN — `grid-template-areas`](https://developer.mozilla.org/en-US/docs/Web/CSS/grid-template-areas)
- [MDN — `minmax()`](https://developer.mozilla.org/en-US/docs/Web/CSS/minmax)
- [MDN — `gap`](https://developer.mozilla.org/en-US/docs/Web/CSS/gap)
- [web.dev — CSS subgrid](https://web.dev/articles/css-subgrid)
- [web.dev — Learn CSS: Grid](https://web.dev/learn/css/grid)
- [web.dev — Learn CSS: Flexbox](https://web.dev/learn/css/flexbox)
- [caniuse — CSS Subgrid](https://caniuse.com/css-subgrid)
- [caniuse — gap for Flexbox](https://caniuse.com/flexbox-gap)
- [caniuse — CSS Grid](https://caniuse.com/css-grid)
