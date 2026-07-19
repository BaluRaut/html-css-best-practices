---
name: css-performance
description: "Use when CSS is slow: diagnosing layout thrash and forced reflows, expensive selectors, and fixing them with content-visibility, contain, will-change (sparingly), and shipping less CSS."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/css-performance
---

# CSS Performance

Most "slow CSS" advice on the web is about the wrong thing. Selector matching is rarely your
bottleneck on modern engines. What actually costs frames is **layout and paint work** — recomputing
geometry, repainting large areas, and (worst of all) forcing the browser to do that work
synchronously in the middle of your JavaScript. This page is about where the time really goes and
the small set of CSS tools that move the needle: skipping offscreen rendering, containing layout,
and animating only the properties the compositor can handle cheaply.

The mental model: the browser turns your styles into frames through a pipeline —
**style → layout (reflow) → paint → composite**. Cheap changes touch only the last stage. Expensive
changes invalidate the whole pipeline for a large subtree. Performance work is mostly about staying
low in that pipeline and shrinking how much of the tree each change dirties.

## Selector performance is (mostly) a myth

Developers spend real effort "optimizing" selectors — flattening descendant combinators, worrying
about the universal selector. On any browser from the last decade, style recalculation for a normal
page is sub-millisecond. Engines match right-to-left, hash by key selector, and are aggressively
optimized. A `.card .title` is not going to show up in your profiler.

> 🟢 **Best practice** — Write selectors for clarity and maintainability, not for imagined speed.
> Measure with the DevTools Performance panel *before* changing anything. The "Recalculate Style"
> bars are what selectors cost — they are almost never your problem.

Selectors *can* matter, but only at scale and with specific patterns: a giant DOM (tens of thousands
of nodes) re-styled frequently, deeply expensive `:has()` conditions that walk large subtrees, or
`*` combined with attribute matching applied to everything. Those are edge cases. Reach for a
profiler before assuming you're in one.

```css
/* Micro-optimizing this is wasted effort on modern engines */
.nav > ul > li > a { color: blue; }   /* "slow"? No. */
.nav a           { color: blue; }      /* not measurably faster in practice */
```

## The real killer: forced synchronous layout (layout thrashing)

The browser batches layout. It waits until the end of a frame, then computes geometry once. But the
moment your JavaScript *reads* a geometric property — `offsetHeight`, `offsetWidth`,
`getBoundingClientRect()`, `scrollTop`, `getComputedStyle()` — after you've *written* a style that
dirties layout, the browser must flush layout *right now* to give you a correct answer. Do that in a
loop and you get **layout thrashing**: read, write, read, write, forcing a full reflow every
iteration.

```js
// BAD — forced synchronous layout on every iteration.
// Each read of offsetHeight flushes the layout that the previous write invalidated.
for (const el of boxes) {
  const h = el.offsetHeight;        // READ  → forces layout
  el.style.height = h * 2 + 'px';   // WRITE → invalidates layout
}
```

```js
// GOOD — batch reads, then batch writes. One layout, not N.
const heights = boxes.map(el => el.offsetHeight);                   // all READS first
boxes.forEach((el, i) => el.style.height = heights[i] * 2 + 'px');  // then WRITES
```

> 🔴 **Advanced / gotcha** — Interleaving DOM reads and writes is the single most common cause of
> real rendering jank. It's invisible in code review because each line looks innocent; only the
> read-after-write *ordering* creates the stall. **When this bites:** any loop that measures then
> mutates, scroll handlers that read `scrollTop` then set styles, libraries that animate `top`/`left`
> in JS. Fix by separating a read phase from a write phase, or use `requestAnimationFrame` +
> `IntersectionObserver` instead of measuring in a loop. It's JS-triggered, but CSS layout is what's
> being forced — so it lives here.

This is fundamentally a CSS-property problem: if you only ever write and read *compositor* properties
(`transform`, `opacity`), there's no layout to flush in the first place.

## Animate only compositor-friendly properties

Animating `width`, `height`, `top`, `left`, `margin`, or `padding` re-runs layout **every frame** —
for the element and often its siblings and ancestors. Animating `box-shadow`, `background`, or
`color` re-runs paint every frame. Animating `transform` and `opacity` runs on the **compositor
thread**: the layer is already painted, the GPU just moves and blends it. That's the difference
between a locked 60fps and a stutter.

```preview
<style>
  .row { display: flex; gap: 16px; padding: 16px; font: 13px system-ui; }
  .box { width: 90px; height: 60px; border-radius: 8px; display: grid;
         place-items: center; color: #fff; text-align: center; cursor: pointer; }
  /* GOOD: compositor-only, runs off the main thread */
  .good { background: #16a34a; transition: transform .3s ease; }
  .good:hover { transform: translateX(20px) scale(1.06); }
  /* BAD: animating left + width forces layout every frame */
  .bad { background: #dc2626; position: relative; left: 0;
         transition: left .3s ease, width .3s ease; }
  .bad:hover { left: 20px; width: 120px; }
</style>
<div class="row">
  <div class="box good">hover: transform</div>
  <div class="box bad">hover: left/width</div>
</div>
```

Both boxes *look* like they move on hover, but the green one is essentially free and the red one
reflows the flex row on every frame. To move something cheaply, animate `transform: translate()`,
not `left`/`top`. To resize cheaply, animate `transform: scale()` (accepting that it scales content
too) rather than `width`/`height`.

> 🟢 **Best practice** — Default every UI animation to `transform` and/or `opacity`. If you find
> yourself transitioning a layout or paint property, ask whether a transform can achieve the same
> visual. This is the highest-leverage, zero-risk CSS-performance habit.

## `content-visibility: auto` — skip rendering offscreen content

For long pages — feeds, docs, chat logs, huge tables — the browser still lays out and paints content
far below the fold on first render. `content-visibility: auto` tells it to **skip all rendering work
(layout and paint) for an element while it's offscreen**, then do it lazily as the element approaches
the viewport. On long pages this can cut initial render time dramatically.

The catch: a skipped element has no laid-out size, so the scrollbar would be wrong and jump as
content renders. Pair it with **`contain-intrinsic-size`** to reserve an estimated placeholder size.
Use the `auto <size>` form so the browser *remembers* the real size once measured and reuses it.

```preview
<style>
  .feed { height: 130px; overflow-y: scroll; border: 1px solid #94a3b8;
          border-radius: 8px; font: 13px system-ui; }
  .item { content-visibility: auto; contain-intrinsic-size: auto 44px;
          padding: 12px; border-bottom: 1px solid #e2e8f0; }
  .item:nth-child(odd) { background: #eef2ff; }
  .item:nth-child(even){ background: #f8fafc; }
</style>
<div class="feed">
  <div class="item">Item 1 — offscreen siblings skip layout + paint until scrolled near</div>
  <div class="item">Item 2</div>
  <div class="item">Item 3</div>
  <div class="item">Item 4</div>
  <div class="item">Item 5</div>
  <div class="item">Item 6</div>
  <div class="item">Item 7</div>
  <div class="item">Item 8 — scrollbar stays stable thanks to contain-intrinsic-size</div>
</div>
```

```css
/* Apply to each repeated chunk of a long list/feed, not to the whole page */
.list-item {
  content-visibility: auto;
  contain-intrinsic-size: auto 120px; /* remembered real size, falling back to 120px */
}
```

> 🟡 **Optimization** — `content-visibility: auto` is **Baseline (newly available since September
> 2024)** — Chrome/Edge, Firefox, and Safari 18+. `contain-intrinsic-size` is now **Widely available**
> (as of 2026). Big win for genuinely long, uniform lists. **When NOT to use it:** short pages (no
> content is offscreen — pure overhead), content you need findable by in-page **Ctrl+F** or anchor
> links before it renders (behavior has changed over time — verify against your target), anything
> measured synchronously by JS while collapsed (it reports the placeholder size), and cases where a
> bad `contain-intrinsic-size` guess causes visible scroll jump. Don't slap it on every element — it
> adds containment bookkeeping. Verify current behavior on caniuse for your support target.

## `contain` — draw a box around the damage

`content-visibility` is built on the **CSS Containment** spec. The `contain` property lets you promise
the browser that an element's internals won't affect the outside — so when something inside changes,
the browser can limit layout/paint invalidation to that subtree instead of the whole page.

- `contain: layout` — the element's internal layout can't change external layout.
- `contain: paint` — descendants are clipped to the box and can't paint outside it.
- `contain: content` — shorthand for `layout paint style`.
- `contain: strict` — adds `size` too (you must supply a size); the strongest, most restrictive.

```preview
<style>
  .widget { contain: content; width: 180px; padding: 12px; border-radius: 8px;
            border: 2px solid #7c3aed; background: #faf5ff; font: 13px system-ui; color:#3b0764;}
  .badge { display: inline-block; background: #7c3aed; color: #fff;
           padding: 2px 8px; border-radius: 999px; font-size: 12px; }
</style>
<div class="widget">
  <span class="badge">contained</span>
  <p style="margin:8px 0 0">Updates inside this widget invalidate only its own subtree.</p>
</div>
```

> 🟡 **Optimization** — `contain` is widely supported and useful for self-contained, frequently
> updating widgets (live tickers, cards in a virtualized list, isolated components). **When NOT to
> use it:** as a blanket rule. `contain: paint`/`strict` establish new containing blocks and clip
> overflow — tooltips, dropdowns, and `position: fixed` children can be trapped or clipped
> unexpectedly. `contain: size` requires you to provide dimensions or the element collapses to zero.
> Apply it deliberately to leaf-ish components you understand, not to layout containers.

## `will-change` is not a free speedup

`will-change: transform` hints that a property will animate, so the browser can promote the element
to its own compositor layer *ahead of time* and avoid a hitch when the animation starts. It sounds
like "make this fast," so people sprinkle it everywhere. That's a mistake: every promoted layer costs
**GPU memory**, and too many layers can make the whole page *slower* — especially on mobile where
memory is tight.

```css
/* BAD — permanent layers on hundreds of elements; memory blows up */
* { will-change: transform; }
.card { will-change: transform, opacity; } /* left on forever */
```

```css
/* GOOD — scope it narrowly, and ideally add/remove it right around the animation */
.modal { will-change: transform; }         /* one element that actually animates */
/* or apply on interaction, remove when idle (via JS) so the layer isn't permanent */
.btn:hover { will-change: transform; }
```

> 🔴 **Advanced / gotcha** — `will-change` creates real, retained compositor layers — it trades
> memory for a smoother animation *start*. **When NOT to use it:** on many elements at once, on `*`,
> or as a permanent style you never remove. Don't use it to "fix" jank you haven't profiled — if an
> animation is already smooth, adding it only wastes memory. Rule of thumb: apply to a handful of
> elements at most, prefer adding it just before the animation and removing it after, and never leave
> it globally on. Also: promoting an element can subtly change stacking/paint order, so confirm the
> layout still looks right.

## Ship less CSS, and don't let it block

The fastest CSS to parse is the CSS you didn't send. A megabyte of framework utilities, most unused
on a given page, is style-recalc surface area and bytes on the wire. Two concrete wins:

**Avoid `@import` in CSS.** An `@import` inside a stylesheet is discovered only *after* the parent
sheet downloads and parses, then it blocks rendering while the imported sheet loads — serial
round-trips on the critical path. Use `<link>` tags in HTML (parallel discovery) or bundle at build
time.

```css
/* BAD — request waterfall: base.css must load and parse before theme.css is even requested */
@import url("typography.css");
@import url("theme.css");
```

```html
<!-- GOOD — the browser sees all three immediately and fetches them in parallel -->
<link rel="stylesheet" href="base.css">
<link rel="stylesheet" href="typography.css">
<link rel="stylesheet" href="theme.css">
```

> 🟢 **Best practice** — Keep CSS out of the request waterfall: prefer parallel `<link>`s (or a
> bundler) over `@import`, and remove unused rules. Trimming dead CSS shrinks download, parse, and
> style-recalc cost in one move.

> 🟡 **Optimization** — Inlining small **critical CSS** (above-the-fold styles) in the `<head>` and
> deferring the rest removes a render-blocking round-trip and improves First Contentful Paint.
> **When NOT to use it:** as a manual, hand-maintained blob — it drifts out of sync with your real
> styles fast and duplicates bytes. Only automate it (via a build step) and only when your FCP
> metrics actually show render-blocking CSS as the bottleneck. For small sites a single cached
> stylesheet is simpler and fine.

## What to reach for, in order

| Symptom | First thing to check | Tool |
| --- | --- | --- |
| Janky JS-driven animation/scroll | Reads interleaved with writes | Batch read/write phases; `rAF` |
| Janky CSS transition | Animating layout/paint props | Switch to `transform`/`opacity` |
| Slow first render on a long page | Offscreen content laid out eagerly | `content-visibility: auto` + `contain-intrinsic-size` |
| A widget's updates repaint too much | Invalidation escaping the subtree | `contain: content` |
| Animation *start* hitches | Layer promoted mid-animation | `will-change` (sparingly, then remove) |
| Slow initial load | Too much / render-blocking CSS | Drop `@import`, trim unused, critical CSS |

The throughline: **profile first, then stay low in the render pipeline**. Compositor over paint, paint
over layout, and never force layout synchronously in a loop.

## Sources

- [content-visibility — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility)
- [The CSS content-visibility property is now Baseline Newly available — web.dev](https://web.dev/blog/css-content-visibility-baseline)
- [content-visibility — caniuse](https://caniuse.com/css-content-visibility)
- [contain-intrinsic-size — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/contain-intrinsic-size)
- [contain — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/contain)
- [will-change — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/will-change)
- [Avoid large, complex layouts and layout thrashing — web.dev](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing)
- [Animation performance and frame rate — MDN](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Animation_performance_and_frame_rate)
- [Render-blocking CSS — web.dev](https://web.dev/articles/critical-rendering-path/render-blocking-css)
