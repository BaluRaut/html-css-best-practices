---
name: browser-rendering
description: "Use when reasoning about how the browser renders a page or why some CSS is slow: the box model, the style→layout→paint→composite pipeline, what forces a reflow vs a cheap repaint/composite, and stacking contexts. The model behind the CSS performance advice."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/rendering
---

# How the browser renders

To write fast, predictable CSS you need a mental model of what the browser actually does with it. Every visual property you set feeds a pipeline: the browser computes styles, works out geometry, fills in pixels, and stitches layers together. Knowing which stage a given property touches is the difference between an animation that runs at 120fps and one that jank-stutters at 15fps.

This is the fundamentals page. The [performance](./css-performance) and [animation](./animations) pages assume the box model, the pixel pipeline, and stacking contexts covered here.

## The box model

Every element the browser renders is a rectangular box built from four nested areas, from the inside out: **content** (text/image), **padding** (space inside the border), **border**, and **margin** (space outside the border). Their thicknesses stack, so the space a box occupies is bigger than its content.

The trap is `width`. Under the default `box-sizing: content-box`, `width` sizes the **content area only** — padding and border are added *on top*. So `width: 200px; padding: 20px; border: 5px solid` renders a **250px**-wide box. This makes layout math miserable: any padding change silently changes the outer size, and `width: 100%` + padding overflows its parent.

`box-sizing: border-box` fixes this: `width` and `height` then include padding and border, so the number you write is the number you get. Content shrinks to make room instead of the box growing.

> 🟢 **Best practice** — Reset to `border-box` globally. It's the single most useful CSS boilerplate line; every mature framework ships it.

```css
*, *::before, *::after {
  box-sizing: border-box;
}
```

The demo below gives both boxes the *same* `width`, `padding`, and `border`. Only `box-sizing` differs:

```preview
<style>
  .row { display: flex; gap: 16px; font: 13px/1.4 system-ui, sans-serif; }
  .box { width: 160px; padding: 20px; border: 4px solid #1e293b; background: #a78bfa; color: #1e293b; }
  .content-box { box-sizing: content-box; }   /* renders 160+40+8 = 208px wide */
  .border-box  { box-sizing: border-box; }    /* renders exactly 160px wide   */
  .ruler { height: 8px; background: repeating-linear-gradient(90deg,#cbd5e1 0 16px,#94a3b8 16px 32px); }
</style>
<div class="row">
  <div>
    <div class="box content-box">content-box<br>= 208px</div>
    <div class="ruler" style="width:208px"></div>
  </div>
  <div>
    <div class="box border-box">border-box<br>= 160px</div>
    <div class="ruler" style="width:160px"></div>
  </div>
</div>
```

### Margins don't add to the box — and they collapse

Margin is *outside* the border and never counts toward `width`/`height` under any `box-sizing`. It also has a quirk that padding doesn't: **vertical margins collapse**. Adjacent top/bottom margins between block siblings (and between a parent and its first/last child) merge into a single margin equal to the *larger* of the two, not their sum. So two stacked paragraphs with `margin: 20px 0` sit 20px apart, not 40px.

> 🔴 **Advanced / gotcha** — Margin collapse only happens in **block flow**, and only vertically. It's suppressed by flex/grid containers, by `overflow` other than `visible`, by padding/border between the margins, and by absolute positioning. If a child's top margin mysteriously "leaks out" of its parent, that's collapse — give the parent `padding-top`, `border`, or `display:flow-root`. When you want reliable spacing, prefer a one-directional convention (`margin-block-end` only) or `gap` inside flex/grid, which never collapses.

### Logical properties over physical

`margin-left`/`width` are *physical*. Their logical equivalents — `margin-inline-start`, `inline-size`, `padding-block` — follow the writing mode and text direction, so a layout built with them mirrors correctly for right-to-left languages and vertical scripts without overrides.

> 🟡 **Optimization** — Reach for logical properties (`inline-size`, `margin-block`, `padding-inline`, `inset`) when a design must support RTL or vertical writing modes. Baseline since 2023; safe in every current browser. **When not to bother:** a strictly LTR-only product gains nothing but unfamiliarity for the team — physical properties are fine there, just be consistent.

## The rendering pipeline

After parsing HTML into the DOM and CSS into the CSSOM, the browser turns them into pixels through an ordered pipeline. Each stage feeds the next, and skipping stages is what makes things fast:

1. **Style** — match selectors to elements, compute the final value of every property (the [cascade](./cascade) resolves here).
2. **Layout** (a.k.a. **reflow**) — compute the geometry: size and position of every box. Because boxes affect their neighbors, changing one element's geometry can force the browser to recompute a whole subtree — or the whole page.
3. **Paint** — fill in pixels: text, colors, borders, shadows, images. Produces "paint records" for each layer.
4. **Composite** — the compositor thread assembles painted layers in the right order (respecting stacking, opacity, transforms) and hands the frame to the GPU.

The cost rule follows the order: **the earlier the stage you invalidate, the more work cascades downstream.**

| You change… | Triggers | Cost | Examples |
|---|---|---|---|
| Geometry | Layout → Paint → Composite | Highest | `width`, `height`, `top`, `left`, `margin`, `padding`, `font-size`, `display` |
| Appearance only | Paint → Composite | Medium | `color`, `background`, `box-shadow`, `border-radius`, `visibility` |
| Layer transform/opacity | Composite only | Lowest | `transform`, `opacity` |

`transform` and `opacity` are the two properties the compositor can handle on its **own thread, on the GPU, without touching layout or paint**. That's why they're the only two you should animate for smooth motion — the main thread can be busy running JavaScript and the animation still runs.

> 🟢 **Best practice** — Animate `transform` and `opacity`, never `top`/`left`/`width`/`height`. Moving a box with `transform: translateX()` is composite-only; moving it with `left` reflows every frame. Sizing with `transform: scale()` beats animating `width`.

```css
/* 🔴 Bad — animates layout-triggering properties, reflows on every frame */
.menu { transition: left .2s, height .2s; }
.menu.open { left: 0; height: 320px; }

/* 🟢 Good — composite-only, runs on the compositor thread */
.menu { transition: transform .2s; transform: translateX(-100%); }
.menu.open { transform: translateX(0); }
```

The demo below only animates `transform` and `opacity` on hover — no reflow occurs:

```preview
<style>
  .stage { display:flex; gap:16px; padding:16px; font:13px system-ui,sans-serif; }
  .tile { width:80px; height:80px; border-radius:10px; background:#7c3aed; color:#fff;
          display:grid; place-items:center; text-align:center;
          transition: transform .25s ease, opacity .25s ease; }
  .tile:hover { transform: translateY(-10px) scale(1.08); opacity:.75; }
</style>
<div class="stage">
  <div class="tile">hover<br>me</div>
  <div class="tile">composite<br>only</div>
  <div class="tile">no<br>reflow</div>
</div>
```

### will-change and layer promotion — a sharp tool

Promoting an element to its own compositor layer lets the GPU move it around cheaply. The browser auto-promotes elements it expects to animate, but you can hint ahead of time with `will-change: transform`.

> 🔴 **Advanced / gotcha** — `will-change` is a hint, not a free upgrade. Each promoted layer costs GPU memory, and over-promotion can *slow the page down* or blur text. **When not to use it:** never slap it on many elements or leave it on permanently. Apply it just before an animation (e.g. on `:hover` of a parent) and remove it after; if you can't measure a win in DevTools, drop it. Don't use the old `translateZ(0)` "hack" as a blanket promoter either.

### Forced synchronous layout (layout thrashing)

Layout normally runs once per frame, batched. But if your JS **reads** a geometry property (`offsetWidth`, `getBoundingClientRect()`, `scrollTop`, `getComputedStyle`) right after **writing** a style, the browser must reflow *synchronously* to answer the read — mid-frame. Do that in a loop (read, write, read, write…) and you get **layout thrashing**: dozens of forced reflows per frame.

> 🔴 **Advanced / gotcha** — Batch DOM reads, then batch writes. Read all the measurements you need first, then apply all the mutations. This applies to JS, not CSS, but it's the most common rendering-perf bug, so know the shape of it: a `for` loop that alternates `el.style.height = ...` with `otherEl.offsetHeight` is quadratic reflow.

### Skipping work with content-visibility

`content-visibility: auto` tells the browser it may skip layout and paint for an element that's **off-screen**, rendering it only when it scrolls near the viewport. On long pages this can cut initial render dramatically.

> 🟡 **Optimization** — `content-visibility: auto` on large, repeating off-screen sections (feed items, long articles) skips their layout/paint until needed. **Baseline 2024** (interoperable across Chrome, Edge, Firefox 125+, Safari 18+). Pair it with `contain-intrinsic-size` so the skipped element still reserves space and the scrollbar doesn't jump. **When not to use it:** on above-the-fold content (no benefit), on small elements (overhead outweighs savings), or when in-page find (Ctrl-F) / anchor-scroll accuracy into hidden content is critical — test those flows. Check caniuse for your support target if you must support older Safari.

```css
.post {
  content-visibility: auto;
  contain-intrinsic-size: auto 500px; /* estimated height, avoids scroll jump */
}
```

## Stacking contexts

When boxes overlap, their front-to-back order is governed by **stacking contexts**. A stacking context is a self-contained group: everything inside it is painted as one unit, and `z-index` values only compete *within the same context*. A child can never escape its parent's stacking layer, no matter how large its `z-index`.

The root `<html>` element forms the base stacking context. New ones are created by, among other triggers:

- `position: absolute | relative` **with** a `z-index` other than `auto`
- `position: fixed` or `position: sticky` (always)
- `opacity` less than 1
- `transform`, `filter`, `perspective`, `clip-path`, `mask` (any non-`none` value)
- `will-change` naming a property that would create one
- `isolation: isolate`
- a flex/grid **child** with a `z-index` other than `auto`

Within a context, paint order is: the context's background/borders, then negative-`z-index` children, then in-flow blocks, then floats, then in-flow inline content, then `z-index: auto`/`0` positioned elements, then positive-`z-index` children — ties broken by DOM order (later wins).

> 🔴 **Advanced / gotcha** — The classic `z-index` bug: a modal with `z-index: 9999` still hides behind a header, because the modal lives inside a sibling that has `opacity` or `transform` set — that ancestor made a stacking context, and 9999 only counts *inside it*. The fix is structural: move the modal out to a top-level container (or render it in the top layer via `<dialog>`/popover), not to inflate the number. Raising `z-index` never crosses a context boundary.

The demo: the red box asks for `z-index: 999` but sits inside a `transform`ed parent, so it still loses to the green box in the root context that has only `z-index: 1`.

```preview
<style>
  .scene { position: relative; height: 120px; font: 12px system-ui, sans-serif; }
  .ctx { position: absolute; top: 20px; left: 20px; transform: translateZ(0); /* makes a stacking context */ }
  .red { position: relative; z-index: 999; width: 120px; height: 70px;
         background: #ef4444; color:#fff; padding:8px; border-radius:8px; }
  .green { position: absolute; top: 50px; left: 90px; z-index: 1; width: 120px; height: 70px;
           background: #22c55e; color:#08310f; padding:8px; border-radius:8px; }
</style>
<div class="scene">
  <div class="ctx"><div class="red">z-index: 999<br>(trapped in parent)</div></div>
  <div class="green">z-index: 1<br>(root context, wins)</div>
</div>
```

> 🟡 **Optimization** — Use `isolation: isolate` to *deliberately* create a stacking context on a component root. It sandboxes the component's internal `z-index` values so they can't fight with the rest of the page, without side effects like `opacity` or `transform`. **When not to use it:** don't scatter it everywhere — each isolated root is a new box that inner elements can't escape, which is exactly the trap above if you isolate too aggressively around content that needs to overlay siblings.

### Keep a z-index scale

> 🟢 **Best practice** — Don't invent `z-index` numbers per component. Define a small named scale (e.g. `--z-dropdown: 100; --z-sticky: 200; --z-modal: 400; --z-toast: 500`) as [custom properties](./custom-properties) and reference those. It turns "what number beats the header?" into a design decision instead of an arms race of `9999`, `99999`, `999999`.

## Formatting contexts (block, inline, flex, grid)

How boxes lay themselves out depends on the **formatting context** they participate in. The two classic ones:

- **Block formatting context (BFC)** — boxes stack vertically, each on its own line, filling the inline (horizontal) axis. Margins collapse here. Establishing a *new* BFC (via `overflow: hidden|auto`, `display: flow-root`, flex/grid items, floats, absolute positioning) contains floats and *stops margin collapse* across its boundary.
- **Inline formatting context** — boxes flow horizontally along a baseline, wrapping to new lines; `width`/`height`/vertical margins don't apply to non-replaced inline boxes.

`display: flex` and `display: grid` establish their own formatting contexts with entirely different geometry rules (main/cross axes, tracks) — covered on the [layout](./layout) page.

> 🟢 **Best practice** — When a parent's height collapses because all its children are floated, or a child's margin escapes it, establish a new BFC with `display: flow-root`. It's the explicit, side-effect-free way to say "contain this" — cleaner than the old `overflow: hidden` trick, which can clip shadows and break sticky positioning. Baseline since 2019.

```preview
<style>
  .wrap { font: 13px system-ui, sans-serif; }
  .plain { background:#fde68a; border:2px dashed #b45309; }
  .fr { background:#bbf7d0; border:2px dashed #15803d; display: flow-root; }
  .plain, .fr { margin-bottom:10px; padding:6px; }
  .float { float:left; width:70px; height:44px; margin:4px; border-radius:6px;
           background:#7c3aed; color:#fff; display:grid; place-items:center; }
  .label { font-weight:600; }
</style>
<div class="wrap">
  <div class="plain"><span class="label">no BFC</span> — parent collapses, doesn't wrap the float
    <div class="float">float</div></div>
  <div class="fr"><span class="label">display:flow-root</span> — new BFC contains the float
    <div class="float">float</div></div>
</div>
```

## Sources

- [MDN — The box model](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Box_model)
- [MDN — box-sizing](https://developer.mozilla.org/en-US/docs/Web/CSS/box-sizing)
- [MDN — Mastering margin collapsing](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_box_model/Mastering_margin_collapsing)
- [MDN — CSS logical properties and values](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values)
- [web.dev — Rendering performance (the pixel pipeline)](https://web.dev/articles/rendering-performance)
- [web.dev — Animations guide (compositor-only properties)](https://web.dev/articles/animations-guide)
- [web.dev — Avoid large, complex layouts and layout thrashing](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing)
- [MDN — will-change](https://developer.mozilla.org/en-US/docs/Web/CSS/will-change)
- [MDN — content-visibility](https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility) · [Baseline 2024](https://webstatus.dev/features/content-visibility)
- [MDN — Stacking context](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_positioned_layout/Stacking_context)
- [MDN — Block formatting context](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_display/Block_formatting_context)
- [caniuse — content-visibility](https://caniuse.com/css-content-visibility)
