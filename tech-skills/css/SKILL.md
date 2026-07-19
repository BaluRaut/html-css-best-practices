---
name: css
description: "Use for any CSS work — layout, the cascade, theming, responsive design, color, animation, dark mode, or performance. A consolidated, Baseline-verified best-practices reference for modern CSS (2026): Grid/Flexbox, cascade layers, custom properties, :has() and nesting, container queries, oklch, and architecture — with bad-vs-good examples and browser-support notes."
metadata:
  source: https://baluraut.github.io/html-css-best-practices
---

# CSS — Best Practices (consolidated)

A single-file, Baseline-verified CSS reference, consolidated from [baluraut.github.io/html-css-best-practices](https://baluraut.github.io/html-css-best-practices/). Every rule is labelled 🟢 best practice / 🟡 optimization / 🔴 advanced-gotcha, with bad-vs-good examples and browser-support notes. ```preview blocks are live-rendered demos on the site; here they read as code. These are guidelines and trade-offs, not laws.

## Contents

- [How the browser renders](#how-the-browser-renders)
- [The Cascade, Specificity & Layers](#the-cascade-specificity-layers)
- [Layout: Grid vs Flexbox](#layout-grid-vs-flexbox)
- [Custom Properties (CSS Variables)](#custom-properties-css-variables)
- [Modern CSS Selectors](#modern-css-selectors)
- [Responsive & Fluid Layout](#responsive-fluid-layout)
- [Color](#color)
- [CSS Architecture: Scaling Styles Without the Spiral](#css-architecture-scaling-styles-without-the-spiral)
- [Animations & transitions](#animations-transitions)
- [Dark mode](#dark-mode)
- [CSS Performance](#css-performance)

---

## How the browser renders

To write fast, predictable CSS you need a mental model of what the browser actually does with it. Every visual property you set feeds a pipeline: the browser computes styles, works out geometry, fills in pixels, and stitches layers together. Knowing which stage a given property touches is the difference between an animation that runs at 120fps and one that jank-stutters at 15fps.

This is the fundamentals page. The [performance](./css-performance) and [animation](./animations) pages assume the box model, the pixel pipeline, and stacking contexts covered here.

### The box model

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

#### Margins don't add to the box — and they collapse

Margin is *outside* the border and never counts toward `width`/`height` under any `box-sizing`. It also has a quirk that padding doesn't: **vertical margins collapse**. Adjacent top/bottom margins between block siblings (and between a parent and its first/last child) merge into a single margin equal to the *larger* of the two, not their sum. So two stacked paragraphs with `margin: 20px 0` sit 20px apart, not 40px.

> 🔴 **Advanced / gotcha** — Margin collapse only happens in **block flow**, and only vertically. It's suppressed by flex/grid containers, by `overflow` other than `visible`, by padding/border between the margins, and by absolute positioning. If a child's top margin mysteriously "leaks out" of its parent, that's collapse — give the parent `padding-top`, `border`, or `display:flow-root`. When you want reliable spacing, prefer a one-directional convention (`margin-block-end` only) or `gap` inside flex/grid, which never collapses.

#### Logical properties over physical

`margin-left`/`width` are *physical*. Their logical equivalents — `margin-inline-start`, `inline-size`, `padding-block` — follow the writing mode and text direction, so a layout built with them mirrors correctly for right-to-left languages and vertical scripts without overrides.

> 🟡 **Optimization** — Reach for logical properties (`inline-size`, `margin-block`, `padding-inline`, `inset`) when a design must support RTL or vertical writing modes. Baseline since 2023; safe in every current browser. **When not to bother:** a strictly LTR-only product gains nothing but unfamiliarity for the team — physical properties are fine there, just be consistent.

### The rendering pipeline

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

#### will-change and layer promotion — a sharp tool

Promoting an element to its own compositor layer lets the GPU move it around cheaply. The browser auto-promotes elements it expects to animate, but you can hint ahead of time with `will-change: transform`.

> 🔴 **Advanced / gotcha** — `will-change` is a hint, not a free upgrade. Each promoted layer costs GPU memory, and over-promotion can *slow the page down* or blur text. **When not to use it:** never slap it on many elements or leave it on permanently. Apply it just before an animation (e.g. on `:hover` of a parent) and remove it after; if you can't measure a win in DevTools, drop it. Don't use the old `translateZ(0)` "hack" as a blanket promoter either.

#### Forced synchronous layout (layout thrashing)

Layout normally runs once per frame, batched. But if your JS **reads** a geometry property (`offsetWidth`, `getBoundingClientRect()`, `scrollTop`, `getComputedStyle`) right after **writing** a style, the browser must reflow *synchronously* to answer the read — mid-frame. Do that in a loop (read, write, read, write…) and you get **layout thrashing**: dozens of forced reflows per frame.

> 🔴 **Advanced / gotcha** — Batch DOM reads, then batch writes. Read all the measurements you need first, then apply all the mutations. This applies to JS, not CSS, but it's the most common rendering-perf bug, so know the shape of it: a `for` loop that alternates `el.style.height = ...` with `otherEl.offsetHeight` is quadratic reflow.

#### Skipping work with content-visibility

`content-visibility: auto` tells the browser it may skip layout and paint for an element that's **off-screen**, rendering it only when it scrolls near the viewport. On long pages this can cut initial render dramatically.

> 🟡 **Optimization** — `content-visibility: auto` on large, repeating off-screen sections (feed items, long articles) skips their layout/paint until needed. **Baseline 2024** (interoperable across Chrome, Edge, Firefox 125+, Safari 18+). Pair it with `contain-intrinsic-size` so the skipped element still reserves space and the scrollbar doesn't jump. **When not to use it:** on above-the-fold content (no benefit), on small elements (overhead outweighs savings), or when in-page find (Ctrl-F) / anchor-scroll accuracy into hidden content is critical — test those flows. Check caniuse for your support target if you must support older Safari.

```css
.post {
  content-visibility: auto;
  contain-intrinsic-size: auto 500px; /* estimated height, avoids scroll jump */
}
```

### Stacking contexts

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

#### Keep a z-index scale

> 🟢 **Best practice** — Don't invent `z-index` numbers per component. Define a small named scale (e.g. `--z-dropdown: 100; --z-sticky: 200; --z-modal: 400; --z-toast: 500`) as [custom properties](./custom-properties) and reference those. It turns "what number beats the header?" into a design decision instead of an arms race of `9999`, `99999`, `999999`.

### Formatting contexts (block, inline, flex, grid)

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

### Sources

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

---

## The Cascade, Specificity & Layers

Two rules set the same property on the same element. Which one wins? That decision is the
**cascade** — the algorithm at the core of the "C" in CSS. Most "why won't this style apply?"
bugs are cascade bugs: a value *is* being applied, just not the one you meant. Learn the sort order
once and the guessing stops.

### The cascade in one sort

When the browser has to pick a value for a property on an element, it gathers every declaration that
targets it and sorts them by these criteria **in order**. Each step is a tie-breaker for the one
above — you only reach specificity if origin and layer already tied.

1. **Origin & importance** — where the rule came from (user-agent stylesheet, user stylesheet,
   your author styles) crossed with `!important`. Normal author styles beat the browser's defaults;
   `!important` inverts the whole table (see below).
2. **Cascade layers** (`@layer`) — within one origin, later-declared layers win over earlier ones.
   Unlayered author styles beat *all* layers.
3. **Specificity** — the id/class/type score of the selector.
4. **Order of appearance** — the last matching declaration in source order wins.

Inline `style="…"` and shadow-DOM encapsulation slot in as extra steps, but the four above cover
almost everything you write. Note what is *not* on the list: how "deeply nested" your CSS file is,
how long the selector is, or which file it lives in. Only the selector's specificity score counts.

> 🟢 **Best practice** — When a style "won't apply," open DevTools and inspect the element's
> computed styles. Struck-through declarations lost the cascade; the panel shows exactly which rule
> won and why. Reason about the sort order instead of adding another selector and hoping.

### Specificity: count, don't guess

A selector's specificity is a three-part score **(IDs, classes, types)** — written here as `(a, b, c)`.
Compare left-to-right like version numbers: any number of classes never beats a single id.

| Selector | IDs | Classes\* | Types | Score |
|---|---|---|---|---|
| `*`, `:where(…)` | 0 | 0 | 0 | `(0,0,0)` |
| `li`, `::before` | 0 | 0 | 1 | `(0,0,1)` |
| `.card`, `[type=text]`, `:hover` | 0 | 1 | 0 | `(0,1,0)` |
| `.card .title` | 0 | 2 | 0 | `(0,2,0)` |
| `#header` | 1 | 0 | 0 | `(1,0,0)` |
| `a:not(#x)` | 1 | 0 | 1 | `(1,0,1)` |

\* The "classes" column also counts attribute selectors and pseudo-classes.

Key facts most people get wrong:

- `(0,1,0)` — a **single class** — outranks `(0,0,99)`. Eleven type selectors still lose to one class.
- The universal selector `*` and anything inside `:where()` contribute **nothing**.
- `:not(X)`, `:is(X)`, and `:has(X)` add the specificity of their *most specific* argument — the
  pseudo-class itself is free.
- Inline `style` attributes beat any selector; only `!important` overrides them.

This demo pits one class against three type selectors. The class wins — `(0,1,0)` beats `(0,0,3)` —
even though it appears *first* in source order, because specificity is checked before source order:

```preview
<style>
  html body div .tag { background: #94a3b8; }   /* (0,1,3) via one class + types */
  .tag { background: #7c3aed; }                  /* (0,1,0) — declared first, but... */
  .box { font: 14px system-ui; padding: 12px; }
  .tag {
    color: #fff; padding: 10px 16px; border-radius: 999px;
    display: inline-block; font-weight: 700;
  }
</style>
<div class="box"><div><span class="tag">Grey wins: html body div .tag is (0,1,3) &gt; .tag (0,1,0)</span></div></div>
```

> 🔴 **Advanced / gotcha** — `:is()` and `:not()` take the specificity of their heaviest argument.
> `:is(a, #huge)` scores `(1,0,0)` for *every* match, even the `a`. That one accidental id inside an
> `:is()` list can quietly out-rank a whole file of class selectors. **When it bites:** grouping a
> loose selector with a heavy one in `:is()`. Reach for `:where()` when you want the grouping but not
> the weight.

### `:where()` — the zero-specificity tool

`:where()` matches exactly like `:is()` but always scores `(0,0,0)`. That makes it the single most
useful cascade tool: it lets you write broad, convenient selectors that are trivially easy to
override. Wrap your defaults, resets, and library styles in `:where()` and any later plain-class
rule wins without a fight. Baseline since January 2021 — safe everywhere.

The demo below styles the same link with a `(0,1,1)` selector wrapped in `:where()` and a plain
`(0,0,1)` type selector declared *after* it. Because `:where()` weighs nothing, the later, lighter
rule wins:

```preview
<style>
  .demo :where(nav.menu) a { color: crimson; text-decoration-color: crimson; }
  .demo a { color: seagreen; text-decoration-color: seagreen; }
  .demo { font: 16px/1.6 system-ui; padding: 12px; }
  .demo a { font-weight: 700; }
</style>
<div class="demo">
  <nav class="menu">
    <a href="#">I am green — the plain <code>a</code> rule wins</a>
  </nav>
  <p>The <code>:where(nav.menu) a</code> rule has (0,1,1) worth of selector,
     but <code>:where()</code> zeroes it out, so the later <code>a { color: seagreen }</code> takes over.</p>
</div>
```

> 🟡 **Optimization** — Author library and reset styles inside `:where()` so consumers override them
> with plain classes, no `!important` or specificity-matching needed. **When NOT to use it:** for a
> rule you actually *want* to be hard to override (e.g. a `.is-disabled` state that must stick).
> Zero specificity means the next stray selector silently wins — that's a footgun for intentional
> states.

### Cascade layers: order without specificity wars

`@layer` lets you declare an explicit priority order for groups of rules **independent of
specificity**. A declaration in a later layer beats one in an earlier layer *even if the earlier
selector is far more specific*. This is the clean fix for the classic problem: your design-system
CSS uses `#id`-heavy selectors and your app styles can't override them without escalating.

The order is set the **first** time a layer name appears — establish it up front with an empty
`@layer` statement, then fill the layers in any order:

```css
/* Priority is fixed here, low → high, regardless of where rules are written. */
@layer reset, base, components, utilities;

@layer components {
  #sidebar .btn { background: navy; }   /* (1,1,0) — very specific */
}
@layer utilities {
  .btn-danger { background: crimson; }  /* (0,1,0) — but a LATER layer */
}
```

Here `.btn-danger` (score `(0,1,0)`) beats `#sidebar .btn` (score `(1,1,0)`) because `utilities`
outranks `components`. Specificity never gets consulted — the layer comparison already decided it.
This demo makes the inversion visible: the low-specificity rule in the later layer wins.

```preview
<style>
  @layer base, theme;
  @layer base {
    /* High specificity: id + class */
    .swatch #chip { background: #94a3b8; }
  }
  @layer theme {
    /* Low specificity: one class — but a LATER layer, so it wins */
    .chip { background: #7c3aed; }
  }
  .swatch { font: 14px/1.5 system-ui; padding: 12px; }
  .swatch #chip {
    color: #fff; padding: 16px 20px; border-radius: 8px;
    display: inline-block; font-weight: 700;
  }
</style>
<div class="swatch">
  <span id="chip" class="chip">Purple wins — a (0,1,0) rule in a later layer<br>beats a (1,1,0) rule in an earlier one</span>
</div>
```

A few rules worth memorizing:

- **Unlayered styles beat all layers.** Any normal rule *not* inside a `@layer` outranks every
  layered rule. So layers are for the code you want to be *overridable*; keep your top-priority app
  styles unlayered (or in the last layer).
- Layers can nest (`@layer components.card`), and you can assign an imported sheet to a layer with
  `@import url(bootstrap.css) layer(vendor);` — the ideal way to cage a third-party stylesheet.
- Re-opening a layer name adds to the existing layer; it does not create a new one or change its
  position.

> 🟡 **Optimization** — Establish your whole layer order in one statement at the top of your entry
> stylesheet (`@layer reset, tokens, base, layout, components, utilities;`). It documents your
> architecture in one line and makes every later override predictable. **Support caveat:** `@layer`
> is Baseline (widely available) since March 2022 — safe for evergreen browsers, but there's no
> graceful fallback. A browser that doesn't understand `@layer` ignores the *entire* block, so
> don't ship layered CSS as the only path if you must support pre-2022 engines. Check caniuse for
> your support target.

> 🔴 **Advanced / gotcha** — `!important` **reverses** the layer order. Among important
> declarations, the *earliest* layer wins, and important beats all normal declarations. So an
> `!important` in your `reset` layer will trump an `!important` in `utilities`. This is deliberate
> (it lets low-level layers force critical rules), but it surprises everyone the first time. **When
> it bites:** debugging why a "utility" `!important` won't take — an earlier layer already claimed
> it with its own `!important`.

### Inheritance is not the cascade

The cascade picks a value *for a specific property on a specific element*. **Inheritance** is the
separate step that fills in properties you didn't set at all, by copying the parent's *computed*
value. Only some properties inherit — mostly text-related ones (`color`, `font-*`, `line-height`,
`letter-spacing`, `visibility`) — while box properties (`margin`, `padding`, `border`, `background`,
`display`) do not.

```preview
<style>
  .box { font: 16px system-ui; padding: 12px; }
  .parent {
    color: #7c3aed;           /* inherits down */
    border: 2px solid #7c3aed; /* does NOT inherit */
    padding: 10px;
  }
  .parent p { margin: 6px 0; }
</style>
<div class="box">
  <div class="parent">
    color set here
    <p>This paragraph is purple — <code>color</code> inherited. But it has no border: <code>border</code> doesn't inherit.</p>
  </div>
</div>
```

Four keywords let you drive inheritance explicitly on any property:

| Keyword | Effect |
|---|---|
| `inherit` | Force the parent's computed value (even for non-inherited props). |
| `initial` | Reset to the property's spec default (e.g. `color: initial` → usually black). |
| `unset` | `inherit` if the property inherits, else `initial`. |
| `revert` | Roll back to the value the *previous origin* (usually the UA stylesheet) would set. |

> 🟢 **Best practice** — Use `all: revert` (not `all: initial`) to neutralize inherited styles on a
> component root while keeping sensible UA defaults. `initial` strips even the browser's baseline —
> e.g. it makes `display` compute to `inline`, collapsing your block layout. `revert` gives you the
> "fresh element" behavior people actually want.

### `!important` is a smell, not a tool

`!important` yanks a declaration out of the normal cascade into a separate, higher tier (and, as
above, inverts layer order). It works — which is exactly the problem. Every `!important` is a
promise that *nothing* may override this, and the only way to beat it later is another `!important`,
which is how stylesheets spiral into `!important` arms races.

```css
/* ❌ The escalation spiral — each fix needs a bigger hammer */
.btn            { background: blue !important; }
.btn.btn-danger { background: red  !important; }  /* now everything downstream needs !important too */
```

```css
/* ✅ Express priority structurally instead */
@layer components { .btn { background: blue; } }
@layer utilities  { .btn-danger { background: red; } }  /* later layer wins, cleanly */
```

Before typing `!important`, ask which of these you actually needed:

- **"My rule loses to a more specific one."** → Lower the *winner's* specificity (or wrap it in
  `:where()`), or move your rule to a later `@layer`.
- **"I'm fighting a third-party stylesheet."** → Import it into an early layer:
  `@import url(vendor.css) layer(vendor);` — now your unlayered styles win by default.
- **"I need a utility class to always win."** → Put utilities in the last layer, not `!important`
  on each one.

> 🔴 **Advanced / gotcha** — There is exactly one broadly-defensible use of `!important`: overriding
> inline styles injected by JavaScript you don't control (a widget, an ad tag) when you have no other
> hook. **When NOT to use it:** everywhere else. If you own both stylesheets, `!important` is a sign
> the architecture — layers, specificity, source order — needs fixing, not a heavier hammer.
> Utility-first frameworks are the notable exception: they lean on layers (or a single `!important`
> convention) *by design*, which is fine because the whole system agrees on it.

### Mental model: the questions in order

When a value surprises you, walk the sort order top-down and stop at the first difference:

1. Is a competing rule `!important`? (And if so, which layer/origin is it in?)
2. Are the rules in different `@layer`s? Later layer wins. Unlayered beats layered.
3. Same layer — which selector has higher **specificity**? Count ids, then classes, then types.
4. A genuine tie? The one written **last** wins.

Ninety percent of cascade bugs resolve at step 2 or 3 once you actually count instead of guessing.

### Sources

- [MDN — Cascade, specificity, and inheritance](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_cascade/Cascade)
- [MDN — Specificity](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_cascade/Specificity)
- [MDN — Cascade layers (`@layer`)](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer)
- [MDN — `:where()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:where)
- [MDN — `:is()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:is)
- [MDN — Inheritance](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_cascade/Inheritance)
- [web.dev — Cascade layers](https://web.dev/articles/cascade-layers)
- [web.dev — The cascade (Learn CSS)](https://web.dev/learn/css/the-cascade)
- [caniuse — CSS Cascade Layers](https://caniuse.com/css-cascade-layers)
- [caniuse — `:where()` / `:is()`](https://caniuse.com/css-matches-pseudo)

---

## Layout: Grid vs Flexbox

Modern CSS layout is two complementary engines, not one. **Flexbox** lays content out along a
single axis — a row *or* a column that can wrap. **Grid** lays content out on two axes at once —
rows *and* columns aligned to a shared structure. Almost every "how do I position this?" question
resolves cleanly once you pick the right one, and the float/`position: absolute` hacks that used to
answer it can be retired for good.

The one-line heuristic: **content-driven, one direction → Flexbox. Structure-driven, two directions
→ Grid.** They nest freely — a Grid cell is a perfectly good flex container, and vice versa.

### Flexbox: one axis, content-sized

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

### Grid: two axes, structure-first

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

#### Named regions with `grid-template-areas`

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

### Centering: `place-items` and `place-content`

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

### `gap` — spacing without margin math

`gap` (and its `row-gap` / `column-gap` longhands) puts space *between* items only — no leading or
trailing margin, no `:last-child` margin resets, no collapsing surprises. It works in Grid,
Flexbox, and multi-column. In Flexbox it's Baseline since **April 2021** (Safari 14.1 was the last
engine to ship it); check caniuse if you must support older Safari.

> 🟡 **Optimization** — Replace margin-based spacing with `gap` in every flex/grid container. **The
> one caveat:** `gap` spaces items *within a single container* — it can't space out margins between
> separate containers or apply to a non-flex/grid element. For flowing prose, `margin` (or the owl
> selector `* + *`) is still the right tool.

### `subgrid` — align nested grids to the parent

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

### Intrinsic sizing: `min-content`, `max-content`, `fit-content`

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

### Retire the old hacks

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

### Combining them

The real answer to most layouts is "both." Use Grid for the page-level, two-dimensional skeleton;
drop Flexbox inside individual cells for one-dimensional content that flows and wraps. A card grid
(`repeat(auto-fit, minmax(…))`) whose cards are flex columns (`display:flex; flex-direction:column`)
so a footer pins to the bottom is the canonical modern component — two engines, each doing the job
it's best at.

> 🟢 **Best practice** — Don't pick a single tool for a whole page. Grid for the 2D structure,
> Flexbox for the 1D pieces inside it. They're designed to nest, and mixing them is idiomatic, not a
> compromise.

### Sources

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

---

## Custom Properties (CSS Variables)

A custom property is any property whose name starts with `--`, holding a value you read back with
`var()`. They look like Sass or Less variables, but they are a fundamentally different thing:
Sass variables are **compile-time text substitution** — gone by the time the browser sees the CSS.
Custom properties are **live, runtime values** that participate in the cascade, **inherit** down the
tree, respond to media queries and `:hover`, and can be read and written from JavaScript. That one
difference — runtime, not build-time — is the whole reason they matter, and the source of every
surprising behavior below.

Custom properties are Baseline **widely available** (every modern engine since 2016–2017); use them
freely. The typed `@property` extension is newer — Baseline 2024 — and gets its own section.

### Declaring and reading

You declare a custom property like any other property, and consume it with `var(--name, fallback)`.
The optional second argument is the fallback used when the property is **not set** (or is explicitly
set to the guaranteed-invalid `initial`).

```css
:root {
  --brand: #7c3aed;
  --space: 8px;
}
.btn {
  background: var(--brand);
  padding: var(--space) calc(var(--space) * 2);
  /* fallback used only if --radius was never defined */
  border-radius: var(--radius, 6px);
}
```

Custom property **names are case-sensitive** (`--Brand` ≠ `--brand`), and their values are almost
free-form text — the browser doesn't validate them until they're substituted into a real property.
That laxness is what enables the tricks later, and the gotcha next.

> 🟢 **Best practice** — Define global design tokens on `:root` (or `html`) so they inherit
> everywhere, and always give `var()` a sensible fallback for values that might be missing in some
> contexts. The fallback is your safety net when a component is used outside the subtree that
> defines its tokens.

### They inherit — that's the superpower

Because custom properties inherit, setting one on an ancestor cascades it to the entire subtree.
Override it on a nested element and only that branch changes. This is how a single component adapts
to context without new class names — the child reads `var(--x)` and gets whichever value the nearest
ancestor supplied.

```preview
<style>
  .tree { --pad: 6px; --c: #7c3aed; font: 14px system-ui; }
  .node {
    background: var(--c); color: #fff; padding: var(--pad);
    margin: 6px 0; border-radius: 6px;
  }
  /* Re-scope the SAME variables on one branch — only it changes */
  .branch { --c: #0ea5e9; --pad: 14px; }
</style>
<div class="tree">
  <div class="node">--c and --pad inherited from .tree</div>
  <div class="branch">
    <div class="node">Same var() calls, new values — re-scoped on .branch</div>
  </div>
</div>
```

> 🟢 **Best practice** — Lean on inheritance instead of duplicating values. Set a component's knobs
> once on its root element (`.card { --card-gap: 12px }`) and let every part read `var(--card-gap)`.
> Theming, spacing scales, and density toggles all fall out of re-scoping one variable on an
> ancestor.

### Scoping: local variables beat global ones

You don't have to put everything on `:root`. Declaring a custom property on a selector scopes it to
that element and its descendants — a *local* variable. This keeps component internals out of the
global namespace and lets the same variable name mean different things in different components.

```css
/* Global tokens */
:root { --gap: 8px; }

/* Component-local knob, namespaced to avoid collisions */
.card {
  --card-gap: 12px;
  display: grid;
  gap: var(--card-gap);
}
```

> 🟡 **Optimization** — Namespace component-internal variables (`--card-gap`, not `--gap`) so a
> global token and a local one never clash by accident. **When NOT to bother:** truly global design
> tokens (`--color-brand`, `--space-4`) *should* live unprefixed on `:root` — that's the shared
> vocabulary the whole system reads.

### The invalid-value gotcha (IACVT)

Here is the single most surprising custom-property behavior. When `var(--x)` substitutes a value
that is **invalid for the property it lands in**, CSS does **not** use the `var()` fallback, and it
does **not** keep the previously declared value. The property becomes **`unset`** — which means the
*inherited* value if that property inherits, otherwise its *initial* value. This is called being
**invalid at computed value time** (IACVT).

```css
:root { --stop: red; }        /* fine as a color */
.box {
  color: green;               /* you might expect this to survive */
  --stop: 20px;               /* oops, someone set it to a length */
  color: var(--stop);         /* 20px is not a color → IACVT */
}
/* Result: color is NOT green, NOT the var() fallback — it's `unset`,
   so color inherits from the parent (or goes to initial black). */
```

The trap: `--stop` *is* defined, so a `var(--stop, fallback)` fallback would never fire — a fallback
only covers the *undefined/guaranteed-invalid* case, not the wrong-type case. The defense is
`@property` (below), which validates the type up front and substitutes a safe `initial-value`
instead of collapsing to `unset`.

> 🔴 **Advanced / gotcha** — An invalid `var()` substitution falls back to the **inherited or
> initial** value, never to the property's other declarations and (usually) not to the `var()`
> fallback. A stray `--x` of the wrong type can silently make text black or a background transparent
> with no error shown in DevTools. **When it bites:** reusing one variable across property types, or
> letting JS write an unvalidated value. Register the property with `@property` to get a typed,
> predictable fallback instead.

### Theming with re-scoped tokens

The idiomatic theming pattern: read every color through a variable, then swap the variables — not
the rules — per theme. One component definition, many looks, no duplicated selectors. Here the same
`.card` markup renders two ways because each wrapper re-scopes the tokens.

```preview
<style>
  .card {
    --bg: #f4f4f5; --fg: #18181b; --accent: #7c3aed;
    background: var(--bg); color: var(--fg);
    border-left: 5px solid var(--accent);
    padding: 12px 14px; border-radius: 8px;
    font: 14px system-ui; margin: 8px 0;
  }
  .dark {
    --bg: #18181b; --fg: #fafafa; --accent: #a78bfa;
  }
</style>
<div class="card">Light card — reads the default tokens</div>
<div class="dark">
  <div class="card">Dark card — identical markup, re-scoped tokens</div>
</div>
```

> 🟢 **Best practice** — Build themes and dark mode by overriding a small set of semantic tokens
> (`--bg`, `--fg`, `--accent`) on a wrapper or under `@media (prefers-color-scheme: dark)`, rather
> than rewriting component rules per theme. The components stay theme-agnostic; only the token layer
> knows about light vs. dark.

### Bridging to JavaScript

Because they're live, custom properties are the clean handoff between JS and CSS. JS writes a value;
CSS decides what to do with it. No inline-style-per-property, no class explosion.

```css
.tooltip { transform: translate(var(--x, 0), var(--y, 0)); }
```
```js
el.style.setProperty('--x', `${mouseX}px`);   // CSS owns the rendering
```

> 🟡 **Optimization** — Push a single custom property from JS and let CSS `calc()`/`clamp()` derive
> everything downstream, instead of computing final pixel values in JS and setting many inline
> styles. **Support caveat:** none for the basics — but writing an *animated* custom property from JS
> every frame won't smoothly transition unless it's registered with `@property` (see below), because
> the browser otherwise treats it as an untyped string.

### Tricks: the space toggle

Since values are unvalidated text, you can store a *fragment* of a declaration in a variable. The
"space toggle" hack stores either `initial` (the guaranteed-invalid value, which makes the whole
declaration drop out) or a single space (valid, so the declaration applies). Toggling one variable
flips a style on and off — a poor-man's boolean, useful before `:has()` was everywhere.

```css
.badge {
  --on: ;                                  /* a space = "on" */
  --shadow: var(--on) 0 2px 6px #0006;     /* applies when --on is a space */
  box-shadow: var(--shadow, none);
}
.badge.is-off { --on: initial; }           /* initial = "off" → declaration drops */
```

> 🔴 **Advanced / gotcha** — Space-toggle and similar tricks (storing partial values, `--on: ;`)
> are clever but *cryptic* — the next reader has no idea `--on: ;` is a boolean. **When NOT to use
> it:** almost always now. Prefer `:has()`, data-attributes, or `@container style()` queries for
> conditional styling; reach for space-toggle only when nothing else expresses a runtime boolean in
> pure CSS, and comment it heavily.

### `@property`: typed, animatable custom properties

Plain custom properties are untyped strings, which is why you can't *animate* them (the browser
can't interpolate between two strings like `0deg` and `360deg`) and why IACVT collapses to `unset`.
`@property` registers a custom property with a **type** (`syntax`), an **inheritance** flag, and an
**`initial-value`**. That unlocks two things: the browser now knows how to interpolate the value (so
you can `transition`/animate it), and an invalid value falls back to your defined `initial-value`
instead of `unset`.

```css
@property --angle {
  syntax: '<angle>';        /* the type */
  inherits: false;
  initial-value: 0deg;      /* required for non-universal syntax */
}
.spinner {
  background: conic-gradient(from var(--angle), #7c3aed, #0ea5e9, #7c3aed);
  transition: --angle 0.6s ease;   /* now interpolatable */
}
.spinner:hover { --angle: 360deg; }
```

`@property` is **Baseline 2024** (newly available since July 2024: Chrome/Edge 85, Safari 16.4,
Firefox 128). It is projected to reach "widely available" in January 2027 — until then, treat
animated custom properties as an enhancement, not a dependency. The demo below animates a registered
`<angle>` to spin a conic-gradient on hover; on an engine predating the support above, it simply
won't rotate.

```preview
<style>
  @property --a {
    syntax: '<angle>';
    inherits: false;
    initial-value: 0deg;
  }
  .ring {
    width: 96px; height: 96px; border-radius: 50%;
    background: conic-gradient(from var(--a), #7c3aed, #0ea5e9, #ec4899, #7c3aed);
    transition: --a 0.8s linear;
    margin: 12px auto;
    display: grid; place-items: center;
    color: #fff; font: 12px system-ui;
  }
  .ring:hover { --a: 360deg; }
  .wrap { font: 13px system-ui; text-align: center; }
</style>
<div class="wrap">
  <div class="ring">hover me</div>
  Registered &lt;angle&gt; animates; plain vars can't.
</div>
```

You can also register from JavaScript with `CSS.registerProperty({ name, syntax, inherits,
initialValue })` — equivalent to the at-rule, useful when the type is computed at runtime.

> 🟡 **Optimization** — Register any custom property you intend to **animate/transition**, and any
> that feeds a `background`/`color` where a wrong-typed value would be catastrophic — the
> `initial-value` gives you a guaranteed, typed fallback instead of IACVT collapsing to `unset`.
> **Support caveat:** Baseline 2024 (newly available). Safe for evergreen browsers today; if you
> must support pre-2023 Safari or pre-July-2024 Firefox, keep the animation as progressive
> enhancement and check caniuse for your target.

> 🔴 **Advanced / gotcha** — For any `syntax` other than the universal `'*'`, `initial-value` is
> **required** and must be a valid, computationally independent value — omit it and the whole
> `@property` rule is invalid and ignored. There is also no safe default for `inherits`; set it
> explicitly every time. **When it bites:** copying a `@property` block and forgetting
> `initial-value`, then wondering why the animation silently does nothing.

### Common patterns worth memorizing

| Pattern | How | Why |
|---|---|---|
| Design tokens | `:root { --space-4: 16px }` | One source of truth, inherits everywhere |
| Component knob | `.card { --gap: 12px }` | Local override without new classes |
| Theming | Re-scope `--bg`/`--fg` per theme | Swap values, not rules |
| Responsive value | `--cols: 1; @media(...) { --cols: 3 }` | Media query sets a variable, layout reads it |
| Safe fallback | `var(--x, 6px)` | Survives missing tokens |
| Animatable | `@property` + `transition: --x` | Typed values interpolate |

### Sources

- [MDN — Custom properties (`--*`)](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/--*)
- [MDN — `var()`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/var)
- [MDN — `@property`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@property)
- [MDN — CSS Properties and Values API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Properties_and_Values_API)
- [MDN — `CSS.registerProperty()`](https://developer.mozilla.org/en-US/docs/Web/API/CSS/registerProperty_static)
- [web.dev — @property: next-gen CSS variables (Baseline)](https://web.dev/blog/at-property-baseline)
- [web.dev — Baseline 2024](https://web.dev/blog/baseline-project-2024)
- [caniuse — CSS custom properties (variables)](https://caniuse.com/css-variables)
- [caniuse — CSS `@property`](https://caniuse.com/mdn-css_at-rules_property)

---

## Modern CSS Selectors

Selectors are the API between your markup and your styles. For a decade the model was one-directional: you could only style an element based on itself, its ancestors, or an earlier sibling — never based on what it *contains* or what comes *after* it. That constraint forced JavaScript and extra class names into problems that were really styling problems.

That era is over. `:has()` gives you a parent/forward-sibling selector. `:is()`/`:where()` let you group selectors *and* deliberately control specificity. Native nesting removed the last big reason to reach for Sass. And a set of stateful pseudo-classes (`:focus-visible`, `:focus-within`, `:user-invalid`) let CSS react to interaction and validation without a line of script.

This page covers the modern selector toolkit, the specificity traps hiding inside it, and the exact Baseline status of each feature.

### `:has()` — the relational (parent / previous-sibling) selector

`:has(...)` matches an element **if a relative selector matches something inside (or after) it**. It is anchored to the *outer* element but tested against the inner one — so you finally style a parent based on its children.

The classic wins:

```css
/* Style a card differently when it contains an image */
.card:has(img) { grid-template-rows: auto 1fr; }

/* A <label> whose control is required */
label:has(+ input:required)::after { content: " *"; color: red; }

/* A form section that contains an invalid field */
fieldset:has(:user-invalid) { border-color: red; }

/* "Previous sibling" — style a heading that is followed by a <figure> */
h2:has(+ figure) { margin-bottom: 0; }
```

Because `:checked`, `:focus`, and `:hover` are selectors, `:has()` reacts to state with **zero JavaScript**:

```preview
<style>
  .panel {
    font-family: system-ui, sans-serif;
    border: 2px solid #cbd5e1; border-radius: 10px;
    padding: 14px; transition: border-color .2s, background .2s;
  }
  .panel:has(input:checked) { border-color: #16a34a; background: #f0fdf4; }
  .panel label { display: flex; gap: 8px; align-items: center; cursor: pointer; }
  .msg { margin: 10px 0 0; color: #16a34a; font-weight: 600; display: none; }
  .panel:has(input:checked) .msg { display: block; }
</style>
<div class="panel">
  <label><input type="checkbox"> I accept the terms</label>
  <p class="msg">Thanks — the parent panel restyled itself.</p>
</div>
```

Here the whole panel — the *ancestor* of the checkbox — restyles when the box is checked. Before `:has()` this needed a sibling-combinator hack or JS.

A card reacting to its own content, with no marker class added by hand:

```preview
<style>
  .cards { display: flex; gap: 12px; font-family: system-ui, sans-serif; }
  .card {
    flex: 1; border: 1px solid #e2e8f0; border-radius: 10px;
    padding: 12px; transition: box-shadow .2s, border-color .2s;
  }
  .card:has(img) { border-color: #7c3aed; box-shadow: 0 4px 12px rgba(124,58,237,.25); }
  .card img { width: 100%; height: 44px; border-radius: 6px; display: block; margin-bottom: 8px; }
  .card h4 { margin: 0; font-size: 14px; }
  .card p { margin: 4px 0 0; font-size: 12px; color: #64748b; }
</style>
<div class="cards">
  <div class="card">
    <img alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='44'%3E%3Crect width='100' height='44' fill='%237c3aed'/%3E%3C/svg%3E">
    <h4>Has an image</h4>
    <p>:has(img) lifts it.</p>
  </div>
  <div class="card">
    <h4>No image</h4>
    <p>Plain border.</p>
  </div>
</div>
```

> 🟡 **Optimization** — `:has()` is **Baseline 2023** (interoperable across Chrome/Edge 105+, Safari 15.4+, Firefox 121+ since December 2023). It collapses whole categories of JS-driven class toggling into one line. Use it freely when your support target is 2023+.
> **When NOT to use it:** if you must support pre-2023 browsers (e.g. Firefox ≤120), `:has()` silently doesn't match — verify against [caniuse](https://caniuse.com/css-has) for your target and provide a fallback. Also note `:has()` **cannot be nested inside another `:has()`**, and pseudo-elements are not valid inside it.

> 🔴 **Advanced / gotcha** — `:has()` takes the **specificity of its most specific argument**, exactly like `:is()`. So `.card:has(#hero)` has specificity `1,0,1` (the ID counts) even though no ID element is being *styled*. A stray ID or heavy selector inside `:has()` can quietly make the rule impossible to override.
> **When NOT to use it:** don't put high-specificity selectors inside `:has()` if you plan to override the rule later. Wrap the argument in `:where()` — `:has(:where(#hero))` — to keep the contribution at zero.

### `:is()` and `:where()` — grouping and specificity control

Both take a **forgiving selector list** and match if any selector in it matches. They shorten repetitive group selectors:

```css
/* Before */
header a:hover, nav a:hover, footer a:hover { text-decoration: underline; }

/* After */
:is(header, nav, footer) a:hover { text-decoration: underline; }
```

"Forgiving" means an unknown or unsupported selector in the list is ignored instead of invalidating the whole rule — useful for progressive enhancement.

The critical difference between the two is **specificity**:

| Pseudo-class | Specificity contribution | Use it to… |
|---|---|---|
| `:is(...)` | The **most specific** selector in the list | Group selectors while keeping normal weight |
| `:where(...)` | Always **zero** `(0,0,0)` | Author base/reset styles that are trivial to override |

```css
/* Zero-specificity base styles — any later real selector wins easily */
:where(ul, ol) { margin: 0; padding: 0; }
:where(.btn) { padding: .5em 1em; }   /* .btn.primary overrides with no fight */
```

> 🟢 **Best practice** — Author resets, design-system defaults, and library base styles inside `:where()` so consumers override them with plain class selectors and never hit a specificity war. `:is()`/`:where()` are Baseline (widely available since 2021).

> 🟡 **Optimization** — Use `:is()` to flatten long comma lists and to write compact combinator groups. The forgiving list also lets you speculatively include a newer selector that older browsers skip.
> **When NOT to use it:** `:is()` **raises** a rule's specificity to its heaviest argument — see the gotcha below. When you only want grouping without a specificity change, reach for `:where()` instead.

> 🔴 **Advanced / gotcha** — The `:is()` specificity trap: `:is(.card, #widget) p` scores `1,0,1` for **every** match, because `#widget` is the most specific branch — even paragraphs inside `.card` inherit that ID-level weight. This surprises people migrating from Sass placeholder groups.
> **When NOT to use it:** don't mix wildly different specificities in one `:is()` when the rule targets low-specificity elements. Split them, or isolate the heavy branch: `:is(.card, :where(#widget)) p`.

### Native CSS nesting and the `&` selector

You can now nest rules natively — no preprocessor. The nesting selector `&` refers to the enclosing rule's selector.

```preview
<style>
  .menu {
    font-family: system-ui, sans-serif;
    list-style: none; margin: 0; padding: 0;
    display: flex; gap: 8px;

    & li {
      padding: 6px 12px; border-radius: 6px;
      background: #e2e8f0; cursor: pointer; transition: .15s;

      &:hover { background: #7c3aed; color: #fff; }
    }
  }
</style>
<ul class="menu">
  <li>Home</li>
  <li>Docs</li>
  <li>About</li>
</ul>
```

Rules for native nesting:

- A nested rule needs the parent to be referenced. When a nested selector starts with an **element/type name** (e.g. `div`), the current spec allows it, but **Chrome 112–119 / Safari 16.5–17.1 rejected it** — write `& div` to be safe across those versions.
- `&` can be repeated and combined: `&:hover`, `&.active`, `.dark &` (parent-in-context).
- Bare declarations should come **before** nested rules inside a block for the most predictable parsing.

> 🟡 **Optimization** — Native nesting is **Baseline 2023** (Chrome/Edge 112+, Firefox 117+, Safari 16.5+; the relaxed `&` grammar landed by Chrome 120 / Safari 17.2). It removes the most common reason teams keep Sass.
> **When NOT to use it:** below the 2023 line, verify on [caniuse](https://caniuse.com/css-nesting). And keep nesting **shallow** (1–2 levels) — deep nesting recreates the bloated, over-specific selectors that made Sass painful. Nesting is not free indentation; every level is a real descendant combinator.

> 🔴 **Advanced / gotcha** — Native nesting is **not textual like Sass**. The browser wraps the parent selector in an implicit `:is()`. So `.a, #b { & .c {} }` resolves to `:is(.a, #b) .c` with specificity `1,0,1` — the `#b` leaks its weight onto `.c`. Sass would emit two separate selectors totaling `0,0,2`. Same-looking code, different specificity.
> **When NOT to use it:** don't assume Sass-equivalent output when a nested parent is a comma list containing a high-specificity selector. If the difference matters, un-nest that branch or wrap the parent in `:where()`.

### `:not()` — negation

`:not(...)` matches elements that do **not** match its argument. Modern `:not()` accepts a selector list:

```css
/* Every list item except the last gets a divider */
li:not(:last-child) { border-bottom: 1px solid #eee; }

/* Buttons that are neither primary nor disabled */
button:not(.primary, [disabled]) { opacity: .9; }
```

> 🟢 **Best practice** — Prefer a single, simple argument (`:not(.foo)`) for readable, predictable rules. Like `:is()`/`:has()`, `:not()` takes the **specificity of its most specific argument**, so `:not(#x)` adds ID-level weight. Note `:not(a):not(b)` and `:not(a, b)` both mean "matches neither a nor b" — keep negations lightweight, and pair a common one like `:not(:last-child)` with `gap` where you can.

### Interaction & validation pseudo-classes

#### `:focus-visible` — focus rings only when they help

`:focus` fires on *any* focus, including mouse clicks, which is why people used to `outline: none` (and destroyed keyboard accessibility). `:focus-visible` matches only when the browser heuristically decides a visible indicator is warranted — essentially keyboard/programmatic focus.

```css
/* Never do this — kills keyboard accessibility */
button:focus { outline: none; }

/* Do this — ring for keyboard users, quiet for mouse users */
button:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
```

> 🟢 **Best practice** — Style focus indicators with `:focus-visible` (Baseline, widely available since 2022) instead of `:focus`. Never remove focus outlines without providing a visible replacement. If you support ancient browsers, keep a `:focus` fallback and let `:focus-visible` refine it.

#### `:focus-within` — react when anything inside is focused

Matches an element when it, or any descendant, holds focus. Perfect for lifting a whole field group or menu.

```preview
<style>
  .field {
    font-family: system-ui, sans-serif; max-width: 260px;
    border: 2px solid #cbd5e1; border-radius: 8px; padding: 10px 12px;
    transition: border-color .2s, background .2s;
  }
  .field:focus-within { border-color: #2563eb; background: #eff6ff; }
  .field label { display: block; font-size: 12px; color: #64748b; margin-bottom: 4px; }
  .field:focus-within label { color: #2563eb; }
  .field input { border: none; background: transparent; outline: none; font-size: 15px; width: 100%; }
</style>
<div class="field">
  <label>Email</label>
  <input type="email" placeholder="Click here to focus the group">
</div>
```

#### `:user-valid` / `:user-invalid` — validation without premature red

`:valid` / `:invalid` match immediately on page load — an empty required field is "invalid" before the user has typed anything, so naive validation styling screams red at an untouched form. `:user-valid` / `:user-invalid` match **only after the user has interacted** with the control, which is what you almost always want.

```preview
<style>
  .uv { font-family: system-ui, sans-serif; max-width: 260px; }
  .uv input {
    padding: 8px; border: 2px solid #cbd5e1; border-radius: 6px;
    width: 100%; font-size: 14px; box-sizing: border-box;
  }
  .uv input:user-valid { border-color: #16a34a; }
  .uv input:user-invalid { border-color: #dc2626; }
  .hint { font-size: 12px; color: #64748b; margin: 6px 0 0; }
</style>
<form class="uv">
  <input type="email" required placeholder="Type an email, then click away">
  <p class="hint">Green when valid, red only after you interact — not on load.</p>
</form>
```

> 🟡 **Optimization** — Prefer `:user-invalid`/`:user-valid` over `:invalid`/`:valid` for user-facing error styling — they respect the "don't yell before they type" principle. They reached cross-browser support in late 2023 (Firefox early, Safari 16.5, Chrome 119).
> **When NOT to use it:** for support targets before late 2023, check [caniuse](https://caniuse.com/mdn-css_selectors_user-invalid) and fall back to `:invalid` gated behind a submit-attempt class, or scope it with `:focus` so untouched fields stay neutral.

### Quick reference

| Selector | What it does | Baseline | Specificity note |
|---|---|---|---|
| `:has(sel)` | Match on descendant/next-sibling | 2023 | Most specific arg |
| `:is(a, b)` | Grouping, forgiving list | Widely avail. | Most specific arg |
| `:where(a, b)` | Grouping at zero weight | Widely avail. | Always `0,0,0` |
| `& / nesting` | Native nested rules | 2023 | Parent wrapped in `:is()` |
| `:not(a, b)` | Negation | Widely avail. | Most specific arg |
| `:focus-visible` | Keyboard-style focus | Widely avail. | Normal |
| `:focus-within` | Focus on any descendant | Widely avail. | Normal |
| `:user-invalid` | Invalid *after* interaction | ~late 2023 | Normal |

### Sources

- [MDN: `:has()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:has) · [caniuse: `:has()`](https://caniuse.com/css-has)
- [MDN: `:is()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:is) · [MDN: `:where()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:where)
- [MDN: Using CSS nesting](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_nesting/Using_CSS_nesting) · [caniuse: CSS nesting](https://caniuse.com/css-nesting) · [Sass and native nesting](https://sass-lang.com/blog/sass-and-native-nesting/)
- [MDN: `:not()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:not) · [MDN: Specificity](https://developer.mozilla.org/en-US/docs/Web/CSS/Specificity)
- [MDN: `:focus-visible`](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible) · [MDN: `:focus-within`](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-within)
- [MDN: `:user-invalid`](https://developer.mozilla.org/en-US/docs/Web/CSS/:user-invalid) · [MDN: `:user-valid`](https://developer.mozilla.org/en-US/docs/Web/CSS/:user-valid)
- [web.dev: Baseline 2023](https://web.dev/blog/baseline2023)

---

## Responsive & Fluid Layout

Responsive design used to mean one thing: media queries that snap the layout at a handful of
viewport widths. That model is now the *fallback*, not the foundation. The viewport is the wrong
thing to measure — a card doesn't care how wide the *window* is, it cares how much room *it* was
given. And most "responsive" values don't need to snap at all; they can flow continuously.

This page covers the modern toolkit: **container queries** (size a component to its container),
**`clamp()`** (fluid type and space with no breakpoints), **logical properties** (spacing that
follows writing mode and RTL for free), **`min()`/`max()`**, and the **new viewport units**
(`dvh`/`svh`/`lvh`) that fix the mobile URL-bar bug. Media queries still matter — but they should be
the last tool you reach for, not the first.

### Container queries: size the component, not the window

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

#### Container query units and named containers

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

### `clamp()`: fluid type and spacing without breakpoints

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

### Logical properties: spacing that follows writing mode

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

### `min()` and `max()`: guardrails inline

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

### Viewport units and the mobile URL-bar problem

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

### De-emphasize breakpoint-only design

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

### When you do write a media query: mobile-first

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

### Sources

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

---

## Color

Color in CSS used to mean picking hex codes out of a design tool and hoping they looked balanced.
Modern CSS gives you a perceptual color model (`oklch()`), a way to compute one color from another
(`color-mix()`, relative color syntax), and a way to express both theme values in a single
declaration (`light-dark()`). Together they turn a palette from a pile of magic strings into a
system you can reason about.

This page assumes a modern support target. Every "new" feature below is dated with its Baseline
status — verify against your own analytics before shipping.

### Why hex and HSL mislead you

The core problem: `#hex`, `rgb()`, and `hsl()` are defined in terms of how a display emits light, not
how an eye perceives it. Two colors with the same HSL *lightness* can look wildly different in
brightness, and equal numeric steps produce uneven visual steps.

The classic trap is HSL: `hsl(60 100% 50%)` (yellow) and `hsl(240 100% 50%)` (blue) share `L = 50%`,
yet the yellow is blindingly bright and the blue is dark. If you build a design system on HSL
lightness, your "same lightness" tokens won't *look* like the same lightness.

```preview
<style>
  .row { display: flex; height: 90px; font: 12px/90px system-ui; text-align: center; }
  .row > div { flex: 1; color: #000; }
  .y { background: hsl(60 100% 50%); }
  .g { background: hsl(120 100% 50%); }
  .b { background: hsl(240 100% 50%); color:#fff; }
</style>
<div class="row">
  <div class="y">HSL L=50%</div>
  <div class="g">HSL L=50%</div>
  <div class="b">HSL L=50%</div>
</div>
```

All three swatches claim `L = 50%`, but perceived brightness swings from dazzling to nearly black.
That is the gap `oklch()` closes.

### oklch(): the perceptual default

`oklch()` describes a color as **L**ightness (0–1 or 0%–100%), **C**hroma (0 to ~0.4, how saturated),
and **H**ue (0–360°). It is built on the Oklab perceptual color space, so equal lightness numbers
look equally light across hues, and equal steps produce even visual ramps. That predictability is
exactly what a token system wants.

> 🟢 **Best practice** — Author your design-system color tokens in `oklch()`. Perceptually uniform
> lightness means a single lightness value reads the same across every hue, ramps are even, and
> lightening/darkening is one predictable axis. `oklch()` is **Baseline 2023** (interoperable across
> Chrome/Edge 111, Safari 15.4, Firefox 113 since May 2023).

Watch how an even lightness ramp in OKLCH produces even *visual* steps — something you cannot get by
stepping HSL lightness:

```preview
<style>
  .ramp { display: flex; height: 90px; }
  .ramp > div { flex: 1; }
  .s1 { background: oklch(0.95 0.12 145); }
  .s2 { background: oklch(0.80 0.14 145); }
  .s3 { background: oklch(0.65 0.16 145); }
  .s4 { background: oklch(0.50 0.15 145); }
  .s5 { background: oklch(0.35 0.12 145); }
  .s6 { background: oklch(0.20 0.08 145); }
</style>
<div class="ramp">
  <div class="s1"></div><div class="s2"></div><div class="s3"></div>
  <div class="s4"></div><div class="s5"></div><div class="s6"></div>
</div>
```

Each swatch drops lightness by ~0.15 at a fixed hue and chroma. The steps read evenly — the
foundation of a good tint/shade scale.

```css
/* Token scale: one hue, one chroma, lightness is the only axis you step */
:root {
  --brand-hue: 145;
  --brand-chroma: 0.15;
  --brand-100: oklch(0.95 0.05 var(--brand-hue));
  --brand-500: oklch(0.65 var(--brand-chroma) var(--brand-hue));
  --brand-900: oklch(0.25 0.08 var(--brand-hue));
}
```

> 🔴 **Advanced / gotcha** — High chroma at extreme lightness can fall **outside the sRGB gamut**.
> Browsers gamut-map out-of-range OKLCH colors, but the mapped result may not match your mental
> model, and two different chroma values can clamp to the *same* on-screen color. When NOT to rely on
> it: don't push chroma past ~0.2–0.25 for mid lightness on sRGB targets without checking the actual
> rendered swatch. Keep chroma modest, or opt into wide gamut deliberately (see below).

### color-mix(): computed tints, shades, and alpha

`color-mix()` blends two colors in a chosen color space at a chosen ratio. It is the CSS-native way
to derive a hover state, a tint, a shade, or a translucent variant *from a single source token* —
so changing one variable cascades everywhere.

> 🟢 **Best practice** — Derive state colors with `color-mix()` instead of hand-picking a second hex.
> `color-mix(in oklch, var(--brand) 85%, black)` is a darker brand that stays on-hue. It is
> **Baseline 2023** (same rollout as `oklch()`). Mix **in `oklch`** (or `srgb` when you specifically
> need the legacy look) — the interpolation space changes the result.

```preview
<style>
  .chips { display: flex; gap: 8px; padding: 12px; font: 12px system-ui; }
  .chip { flex:1; height:64px; border-radius:8px; display:flex; align-items:flex-end; padding:6px; color:#fff; }
  .base  { background: oklch(0.55 0.17 265); }
  .tint  { background: color-mix(in oklch, oklch(0.55 0.17 265), white 40%); color:#000; }
  .shade { background: color-mix(in oklch, oklch(0.55 0.17 265), black 30%); }
  .fade  { background: color-mix(in oklch, oklch(0.55 0.17 265), transparent 60%); color:#000; }
</style>
<div class="chips">
  <div class="chip base">base</div>
  <div class="chip tint">+ white</div>
  <div class="chip shade">+ black</div>
  <div class="chip fade">+ transparent</div>
</div>
```

One source color, three derived variants — all recomputed automatically if you change the base.

```css
/* A common pattern: alpha without a second color declaration */
.overlay { background: color-mix(in srgb, var(--ink) 12%, transparent); }
/* Hover = nudge toward black, keeping hue coherent */
.btn:hover { background: color-mix(in oklch, var(--brand) 88%, black); }
```

> 🟡 **Optimization** — `color-mix()` is great for a *few* derived states at author-time. When NOT
> to use it: don't build a whole 10-step ramp out of nested `color-mix()` calls — it's hard to read
> and the intermediate steps aren't perceptually controlled. For a full scale, author explicit
> `oklch()` tokens (above) or generate them in your build.

### Relative color syntax: transform an existing color

Relative color syntax lets you take an origin color apart and rebuild it: `oklch(from <color> L C H)`
exposes the channels as keywords (`l`, `c`, `h`, `alpha`) you can reuse or feed to `calc()`. It's the
tool for "same color but 20% lighter" or "same hue, half the chroma" when you don't control the
origin as separate variables.

```css
/* Derive a lighter, less saturated variant from ONE token */
--brand: oklch(0.55 0.17 265);
--brand-soft: oklch(from var(--brand) calc(l + 0.2) calc(c * 0.6) h);
/* Force any incoming color to a fixed alpha */
--ghost: oklch(from var(--brand) l c h / 0.15);
```

```preview
<style>
  .rc { display:flex; gap:8px; padding:12px; font:12px system-ui; }
  .rc > div { flex:1; height:64px; border-radius:8px; color:#fff; display:flex; align-items:center; justify-content:center; }
  .o  { background: oklch(0.55 0.17 265); }
  .l  { background: oklch(from oklch(0.55 0.17 265) calc(l + 0.25) c h); color:#000; }
  .d  { background: oklch(from oklch(0.55 0.17 265) calc(l - 0.2) c h); }
</style>
<div class="rc">
  <div class="o">origin</div>
  <div class="l">l + 0.25</div>
  <div class="d">l − 0.2</div>
</div>
```

> 🟡 **Optimization** — Relative color syntax is **Baseline 2024** (interoperable once Firefox 128
> shipped in July 2024; Chrome 119 and Safari 16.4 earlier). It is newer than `color-mix()`. When NOT
> to use it: if your target includes browsers older than mid-2024, prefer `color-mix()` or explicit
> tokens, or provide a plain-color fallback declaration first. Also note channel keywords are
> unitless numbers inside `calc()` — `l` is 0–1, `h` is degrees — mixing that up silently produces
> garbage.

### light-dark(): both themes in one declaration

`light-dark(<light-value>, <dark-value>)` returns the first value when the used color scheme is light
and the second when it's dark. It removes the need for a duplicated dark-mode block for color tokens —
you declare the pair once, and the browser picks based on `color-scheme`.

It only works when `color-scheme` is set (on `:root` or an ancestor), because that's what tells the
function which branch is active.

```preview
<style>
  :root { color-scheme: light dark; }
  .panel {
    color-scheme: light dark;
    background: light-dark(oklch(0.97 0.01 250), oklch(0.22 0.02 250));
    color:       light-dark(oklch(0.25 0.03 250), oklch(0.92 0.02 250));
    border: 1px solid light-dark(#d8dce5, #3a3f4b);
    padding: 16px; border-radius: 8px; font: 14px system-ui;
  }
</style>
<div class="panel">
  This panel follows the preview frame's color scheme. Toggle your OS/browser theme to see
  <b>light-dark()</b> swap both background and text.
</div>
```

> 🟡 **Optimization** — `light-dark()` is **Baseline 2024** (interoperable since May 2024: Chrome/Edge
> 123, Safari 17.5, Firefox 120). It's the cleanest way to express theme color pairs. When NOT to use
> it: it only switches *color* values (not layout, font-weight, or arbitrary properties), and it
> requires `color-scheme` to be declared — without it you always get the light branch. For a
> user-toggle theme (not just OS preference) you still drive it by setting `color-scheme` on the
> root. Provide a fallback color for pre-2024 targets.

> 🔴 **Advanced / gotcha** — In this page's demos, `light-dark()` follows the **sandboxed iframe's**
> resolved scheme, which may differ from the article around it. That's expected: the function reads
> the nearest `color-scheme`, and each demo sets its own. If your component looks "stuck" in one
> theme, check that an ancestor actually declares `color-scheme`.

### color-scheme: opt into native theming

`color-scheme: light dark` tells the browser your element supports both themes, so it renders form
controls, scrollbars, and the default canvas in the matching native style — and it's the switch that
`light-dark()` reads. Set it on `:root` for the whole document.

> 🟢 **Best practice** — Declare `color-scheme: light dark;` on `:root` for any site that supports
> both themes. Without it, native UI (inputs, scrollbars, `<select>` popups) stays light even when
> your custom colors go dark, producing jarring white form fields on a dark page. Widely supported
> for years — safe to use unconditionally.

```css
:root { color-scheme: light dark; }
/* Force one scheme for a specific subtree if needed */
.always-dark { color-scheme: dark; }
```

### Wide-gamut color with display-p3

Modern displays render more colors than sRGB. `color(display-p3 R G B)` reaches the ~30% larger P3
gamut for more vivid greens, reds, and cyans. Use a progressive-enhancement pattern: a sRGB fallback
first, then the wide-gamut value, optionally gated on a media query.

> 🟡 **Optimization** — The `color()` function and `display-p3` are **Baseline 2023**. When NOT to use
> it: P3 only helps on wide-gamut screens; on sRGB displays the color is gamut-mapped back, so don't
> rely on P3 to carry *meaning* (states, warnings) — it must degrade gracefully. Always ship an sRGB
> fallback and reserve P3 for "make it pop," not "make it legible."

```css
.accent {
  background: #e5006d;                    /* sRGB fallback for old engines */
  background: oklch(0.62 0.28 3);         /* browser gamut-maps if needed  */
}
@supports (color: color(display-p3 1 0 0)) {
  @media (color-gamut: p3) {
    .accent { background: color(display-p3 0.92 0 0.42); }
  }
}
```

### Contrast: color choices are accessibility choices

Perceptual lightness helps, but it does **not** guarantee WCAG contrast. `oklch()` lightness is not
the same metric as WCAG contrast ratio, and it is not APCA either. You still must measure text
against its background.

> 🟢 **Best practice** — Verify text/background pairs meet **WCAG 2.2**: at least **4.5:1** for normal
> text, **3:1** for large text (≥24px, or ≥18.66px bold) and for meaningful UI/graphics boundaries.
> Don't infer contrast from OKLCH lightness alone — check the actual ratio with a tool (browser
> DevTools shows it in the color picker).

> 🔴 **Advanced / gotcha** — CSS `contrast-color()` (auto-pick a readable text color for a given
> background) is **not** Baseline as of mid-2026 — support is partial and the syntax has churned
> (it superseded the earlier `color-contrast()` proposal). When NOT to use it: don't ship
> `contrast-color()` as your only mechanism for readable text; check caniuse for your support target
> and keep an explicit fallback color.

### Quick reference

| Feature | What it's for | Baseline |
| --- | --- | --- |
| `oklch()` / `oklab()` | Perceptually uniform tokens & ramps | 2023 |
| `color-mix()` | Derived tints/shades/alpha from one color | 2023 |
| `color(display-p3 …)` | Wide-gamut vivid accents (with fallback) | 2023 |
| Relative color (`from`) | Rebuild a color from another's channels | 2024 |
| `light-dark()` | Both theme colors in one declaration | 2024 |
| `color-scheme` | Native theming + drives `light-dark()` | widely available |
| `contrast-color()` | Auto-contrasting text color | not Baseline — check caniuse |

Default posture: **author tokens in `oklch()`, derive states with `color-mix()`, express themes with
`light-dark()` under a `color-scheme` root, and always verify contrast.** Reach for relative color
syntax and P3 knowingly, with fallbacks, when your support target allows.

### Sources

- [oklch() — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/oklch)
- [oklch() support — caniuse](https://caniuse.com/mdn-css_types_color_oklch)
- [Baseline 2023 — web.dev](https://web.dev/blog/baseline2023)
- [color-mix() — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/color-mix)
- [color-mix() — Chrome for Developers](https://developer.chrome.com/docs/css-ui/css-color-mix)
- [Using relative colors — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Colors/Using_relative_colors)
- [Relative color syntax support — caniuse](https://caniuse.com/css-relative-colors)
- [CSS relative color syntax — Chrome for Developers](https://developer.chrome.com/blog/css-relative-color-syntax/)
- [light-dark() — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/light-dark)
- [color-scheme-dependent colors with light-dark() — web.dev](https://web.dev/articles/light-dark)
- [color-scheme — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme)
- [color() / display-p3 — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/color)
- [color-gamut media feature — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/color-gamut)
- [Understanding WCAG contrast (1.4.3 / 1.4.11) — W3C](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

---

## CSS Architecture: Scaling Styles Without the Spiral

Every CSS codebase past a few hundred lines faces the same two questions: **where does a style
apply** (scope) and **which rule wins when two collide** (order). Every methodology — BEM, Tailwind,
CSS Modules, `@scope`, plain modern CSS — is just a different answer to those two questions. Pick by
the trade-off you can live with, not by fashion. This page lays out the honest options and shows how
`@layer` gives you an order backbone that works *underneath* whichever one you choose.

### The two problems every approach solves

CSS has no module system by default: every selector is global and the [cascade](./cascade) decides
ties by specificity then source order. That produces two failure modes as a codebase grows:

1. **Leakage** — a `.title` rule written for the header restyles a `.title` in the footer. This is a
   *scope* problem.
2. **Escalation** — you can't override a vendor `#nav ul li a` without writing something even more
   specific, so specificity ratchets upward until everything is `!important`. This is an *order*
   problem.

An architecture is a discipline that keeps both bounded. The approaches differ mainly in *how they
enforce scope* (naming convention, build-time hashing, or a real language feature) and *whether they
need a build step*.

### `@layer`: the order backbone (use it under everything)

Before choosing a naming methodology, fix the *order* problem once with cascade layers. `@layer` lets
you declare an explicit priority order for groups of rules **independent of specificity** — a rule in
a later layer beats one in an earlier layer even if the earlier selector is far more specific. Declare
the order once at the top of your entry sheet and the whole cascade becomes predictable.

```css
/* One line documents your entire architecture, low → high priority. */
@layer reset, tokens, base, layout, components, utilities;

@layer components {
  #sidebar .btn { background: navy; }   /* (1,1,0) — very specific */
}
@layer utilities {
  .bg-red { background: crimson; }       /* (0,1,0) — but a LATER layer, so it wins */
}
```

The low-specificity utility wins because its layer outranks `components`; specificity is never
consulted. This is the clean fix for the vendor-override problem — cage a third-party sheet in an
early layer and your own unlayered (or later-layered) styles win by default:

```css
@import url("bootstrap.css") layer(vendor);   /* now your styles beat it without a fight */
```

> 🟢 **Best practice** — Treat `@layer` as the architecture, and your naming methodology (BEM,
> utilities, whatever) as what fills the layers. Establish the full order in one statement up front so
> every override is decided by *which layer*, not by counting selectors. `@layer` is Baseline widely
> available since March 2022 — safe across evergreen browsers.

> 🔴 **Advanced / gotcha** — Two traps. (1) **Unlayered styles beat every layer** — a normal rule not
> inside any `@layer` outranks all layered rules, so a stray unlayered selector can silently win.
> Keep almost everything layered. (2) `!important` **reverses** layer order: among important
> declarations the *earliest* layer wins. **When it bites:** a browser that predates `@layer` (pre-2022
> engines) ignores the entire block, so don't ship layered CSS as the only code path if you must
> support them. Check caniuse for your support target.

### Nesting: structure without a preprocessor

Native CSS nesting lets you write related rules together, mirroring markup structure, with no Sass.
It reached **Baseline Widely Available in June 2026**, so as of now it's safe in evergreen browsers.

```preview
<style>
  .card {
    font: 15px/1.5 system-ui; padding: 16px; border-radius: 10px;
    background: #1e293b; color: #e2e8f0; max-width: 320px;
    & .card__title { margin: 0 0 6px; font-weight: 700; color: #a5b4fc; }
    & p { margin: 0; color: #94a3b8; }
    &:hover { outline: 2px solid #6366f1; }
  }
</style>
<div class="card">
  <div class="card__title">Nested, no build step</div>
  <p>Title, paragraph, and hover state all live inside one <code>.card</code> block.</p>
</div>
```

> 🟡 **Optimization** — Nest one or two levels to co-locate a component's parts and states. **When
> NOT to use it:** deep nesting (3+ levels) recreates the Sass problem it was meant to cure — it
> silently inflates specificity and couples your CSS to your DOM shape. If you find yourself nesting
> deeply, that's a signal to use flat, named classes instead. Also note the nested selector's
> specificity: `&` carries the parent's weight, and un-`&`-prefixed nested selectors behave like
> `:is()`, taking their most-specific argument's score.

### The options, honestly

#### BEM — naming discipline, zero build

BEM (`block__element--modifier`) solves scope by *convention*: every class is namespaced by hand so
`.card__title` can't collide with `.modal__title`. Specificity stays flat (one class each), so
overrides are predictable. It needs no tooling and works in any stack.

```html
<article class="card card--featured">
  <h3 class="card__title">…</h3>
  <button class="card__action card__action--primary">Buy</button>
</article>
```

The cost is verbose, repetitive markup and human-enforced discipline — nothing stops a teammate from
writing `.cardTitle` or nesting a bare `.title`. Best when you want plain CSS, no build step, and
long-lived components (design systems, server-rendered apps).

#### Utility-first (Tailwind) — speed and consistency, verbose markup

Utilities invert the model: tiny single-purpose classes (`.p-4`, `.flex`, `.text-red-500`) compose in
markup, so you rarely write custom CSS or invent names. Consistency comes from a constrained token
scale; the generated sheet stays small because classes are reused, not multiplied. The trade is dense,
noisy markup and a build step (the compiler scans your templates and emits only used classes).

```html
<article class="rounded-lg bg-slate-800 p-4 text-slate-200">
  <h3 class="mb-1 font-bold text-indigo-300">…</h3>
  <button class="rounded bg-indigo-600 px-3 py-1 text-white">Buy</button>
</article>
```

> 🟡 **Optimization** — Utility-first shines for product teams shipping fast with a shared token
> scale and component abstractions (React/Vue) that hide the class soup. **When NOT to use it:**
> hand-authored HTML you'll read often, content-heavy sites, or teams that value clean markup over
> authoring speed — the class strings become hard to scan and diff. It also couples styling to a build
> pipeline; if you want zero tooling, this isn't it.

#### CSS Modules — scoping via build

CSS Modules give *real* local scope by build-time hashing: you write `.title`, import it as a JS
object, and the bundler rewrites it to a unique `.title_a3f9c` so it can't leak. You get plain CSS
authoring with guaranteed isolation, at the cost of a bundler (Vite, webpack) and a JS import per
component. Ideal for component frameworks where CSS already lives beside components.

#### `@scope` — native scoping, finally in the language

`@scope` solves leakage in *plain CSS with no build step* — the thing BEM approximates by hand and
CSS Modules do via hashing. You give a scope root (and optionally a lower boundary) and rules only
match inside it. It reached **Baseline Newly Available at the end of 2025** (Chrome/Edge 118+, Safari
17.4+, Firefox 146+).

```css
/* .card styles apply only inside .card, and stop at any nested .card (donut scope) */
@scope (.card) to (.card .card) {
  :scope { border-radius: 10px; padding: 16px; }
  .title { color: rebeccapurple; }   /* won't touch .title elsewhere */
}
```

The distinctive feature is the `to (…)` **lower boundary** ("donut scope") — styles apply between the
two selectors but not past the inner one, which no preprocessor or naming scheme can express cleanly.

> 🔴 **Advanced / gotcha** — `@scope` is Baseline *newly* available (interoperable only since late
> 2025), not yet *widely* available, so it's a forward-looking choice — verify against your support
> target on caniuse before relying on it in production. Two more sharp edges: (1) scope proximity can
> override specificity in ways that surprise people (a rule whose scope root is *closer* to the element
> can win), and (2) a `:scope` selector adds a class's worth of specificity. **When NOT to use it:**
> if you support pre-2025 browsers, or if BEM/Modules already solve scoping in your stack — `@scope`
> earns its place mainly for the donut boundary.

#### Plain modern CSS — `@layer` + nesting + tokens

You can now build a real architecture with *only* platform features: cascade layers for order, custom
properties for tokens, nesting for structure, and `@scope` (where support allows) or a light naming
convention for scope. No preprocessor, no framework, no runtime. This is the strongest default for new
projects that don't already live inside a component framework — the browser *is* the build tool now.

### Trade-offs at a glance

| Approach | Scope enforced by | Build step | Markup verbosity | Specificity | Best fit |
|---|---|---|---|---|---|
| **BEM** | Naming convention (manual) | No | Medium | Flat (1 class) | Plain-CSS design systems, SSR, any stack |
| **Utility-first** | Composition (no names) | Yes (compiler) | High | Flat, layer-driven by design | Fast product teams w/ component abstraction |
| **CSS Modules** | Build-time hashing | Yes (bundler) | Low | Flat | Component frameworks (React/Vue/Svelte) |
| **`@scope`** | Language feature | No | Low | Root-relative (can surprise) | New code targeting 2025+ browsers |
| **Plain modern CSS** (`@layer`+nesting) | Layers + light naming | No | Low–Medium | You control it | Greenfield, framework-free, evergreen targets |

None is "correct." The honest guidance: **use `@layer` under all of them**, pick BEM if you want zero
build, CSS Modules if you're already in a bundler, utility-first if authoring speed beats markup
cleanliness for your team, and lean on native nesting + `@scope` as they solidify.

### A modern reset (not Normalize)

Old-school Normalize.css *preserves* useful UA defaults and patches cross-browser bugs — valuable in
2015, mostly redundant now that engines have converged. A modern reset instead *removes* defaults
you'll override anyway, so you start from a predictable base. The essentials, in a layer so nothing
fights your components:

```css
@layer reset {
  *, *::before, *::after { box-sizing: border-box; }   /* the single most important line */
  * { margin: 0; }                                     /* kill inconsistent default margins */
  html { -webkit-text-size-adjust: 100%; }             /* prevent iOS font inflation */
  body { min-height: 100svh; line-height: 1.5; -webkit-font-smoothing: antialiased; }
  img, picture, video, canvas, svg { display: block; max-width: 100%; }  /* no inline gap, responsive */
  input, button, textarea, select { font: inherit; }   /* form controls inherit typography */
  p, h1, h2, h3, h4, h5, h6 { overflow-wrap: break-word; }  /* long words don't overflow */
}
```

Here is the one line everyone should internalize — `border-box` makes `width` include padding and
border, so boxes stop overflowing when you add padding:

```preview
<style>
  .row { display: flex; gap: 12px; font: 13px system-ui; }
  .demo { width: 130px; padding: 16px; border: 3px solid; color: #fff; border-radius: 8px; }
  .content-box { box-sizing: content-box; background: #dc2626; }
  .border-box  { box-sizing: border-box;  background: #16a34a; }
</style>
<div class="row">
  <div class="demo content-box">content-box: real width 130+32+6 = 168px</div>
  <div class="demo border-box">border-box: real width stays 130px</div>
</div>
```

> 🟢 **Best practice** — Apply `box-sizing: border-box` to everything as your first reset line, and
> put the whole reset in a `reset` layer so it sits below `base`/`components` and never needs
> `!important` to be overridden. A ~15-line hand-rolled reset beats shipping Normalize for most new
> projects.

> 🟡 **Optimization** — `min-height: 100svh` uses the *small* viewport unit so mobile browser chrome
> (the address bar) doesn't cause the layout jumps that `100vh` triggers. **Support caveat:** `svh` is
> Baseline since 2022–2023; if you must support older engines, declare a `100vh` fallback first. Check
> caniuse for your target.

### Naming and folder structure

Whatever methodology you pick, two conventions pay off immediately:

- **One layer statement is your table of contents.** `@layer reset, tokens, base, layout, components,
  utilities;` at the top of `main.css` documents the whole system's priority in one line.
- **Folder = layer.** A common, low-magic structure maps directories to the cascade order, so the
  file system mirrors the layer order:

```
styles/
  main.css          # @layer statement + @imports, nothing else
  reset.css         # @layer reset
  tokens.css        # @layer tokens   — custom properties: colors, spacing scale, type
  base.css          # @layer base     — element defaults (body, a, h1…)
  layout/           # @layer layout   — grid/flex page scaffolding
  components/       # @layer components — one file per component (card.css, button.css)
  utilities.css     # @layer utilities — last layer, wins by design
```

> 🟢 **Best practice** — Keep tokens (design values) in their own early layer as custom properties,
> separate from the components that *consume* them. Themes and dark mode then become "swap the token
> layer," not "hunt every hard-coded color." One source of truth for values is the highest-leverage
> architecture decision you'll make.

### BEM vs. utility, side by side

Same component, two philosophies — a named-class block versus composed utilities. Both are valid; the
difference is *where the complexity lives* (in a stylesheet vs. in the markup):

```preview
<style>
  .wrap { display: flex; gap: 16px; flex-wrap: wrap; font: 13px system-ui; }
  /* BEM approach — meaning in the class names, styling in CSS */
  .badge { display: inline-block; padding: 4px 10px; border-radius: 999px;
           font-weight: 700; background: #6366f1; color: #fff; }
  .badge--warn { background: #f59e0b; color: #1f2937; }
  /* "Utility" approach — meaning in the composition, no custom CSS per component */
  .inline-block { display: inline-block; } .px-3 { padding-left:10px; padding-right:10px; }
  .py-1 { padding-top:4px; padding-bottom:4px; } .rounded-full { border-radius:999px; }
  .font-bold { font-weight:700; } .bg-emerald { background:#10b981; } .text-white { color:#fff; }
</style>
<div class="wrap">
  <span class="badge">BEM: .badge</span>
  <span class="badge badge--warn">BEM: .badge--warn</span>
  <span class="inline-block px-3 py-1 rounded-full font-bold bg-emerald text-white">Utilities: 7 classes</span>
</div>
```

### Mental model

1. Fix **order** first with `@layer` — it's the backbone every methodology sits on.
2. Fix **scope** with the tool that matches your stack: manual naming (BEM), build-time hashing
   (CSS Modules), or the language (`@scope`, where support allows).
3. Keep specificity **flat** — one class per rule — so the only thing that decides ties is the layer,
   not a selector arms race.
4. Put **values** (tokens) in one place and let components consume them.

Do those four and the codebase scales; skip them and you're back to `!important` by version 3.

### Sources

- [MDN — Cascade layers (`@layer`)](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer)
- [MDN — `@scope`](https://developer.mozilla.org/en-US/docs/Web/CSS/@scope)
- [MDN — CSS nesting](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_nesting)
- [MDN — `box-sizing`](https://developer.mozilla.org/en-US/docs/Web/CSS/box-sizing)
- [web.dev — Cascade layers](https://web.dev/articles/cascade-layers)
- [web.dev — Baseline](https://web.dev/baseline)
- [Frontend Masters — How to `@scope` CSS now that it's Baseline](https://frontendmasters.com/blog/how-to-scope-css-now-that-its-baseline/)
- [caniuse — `@scope`](https://caniuse.com/css-cascade-scope)
- [caniuse — CSS nesting](https://caniuse.com/css-nesting)
- [caniuse — CSS Cascade Layers](https://caniuse.com/css-cascade-layers)
- [web-features explorer — Nesting](https://web-platform-dx.github.io/web-features-explorer/features/nesting/)

---

## Animations & transitions

Motion is the fastest way to make an interface feel broken. A transition that stutters at 15fps reads as *cheap* far more than no transition at all. The good news: smooth animation on the web is mostly a matter of picking the right properties to animate and knowing which stage of the [rendering pipeline](./rendering) they touch. Get that right and the compositor does the work on its own thread at the display's full refresh rate; get it wrong and every frame drags the main thread through layout and paint.

This page covers the performance floor (animate `transform` and `opacity`, almost nothing else), when to reach for `transition` vs `@keyframes`, the accessibility obligation (`prefers-reduced-motion`), and the newer entry/exit and scroll-linked features — with their real Baseline status, because this corner of CSS moved a lot in 2024–2025.

### Animate only `transform` and `opacity`

Recall the pipeline from the [rendering page](./rendering): **style → layout → paint → composite**. Where a property lands in that pipeline decides how expensive it is to animate, because animating means recomputing the property up to 120 times a second.

- **`transform` and `opacity` are composite-only.** The browser can promote the element to its own compositor layer and animate it entirely on the GPU/compositor thread — no layout, no paint, no main-thread work per frame. This is the only class of animation that reliably holds 60–120fps.
- **`width`, `height`, `top`, `left`, `margin`, `padding` trigger layout** ("reflow"). Every frame re-solves the geometry of the element *and its siblings and descendants*, then repaints, then composites. On a busy page this is where jank comes from.
- **`color`, `background`, `box-shadow`, `border-radius` trigger paint** — cheaper than layout but still main-thread pixel work every frame.

So to move something, animate `transform: translate()` — not `left`/`top`/`margin`. To resize it, animate `transform: scale()` — not `width`/`height`. To fade it, animate `opacity`.

> 🔴 **Advanced / gotcha** — Animating layout-triggering properties (`width`, `height`, `top`, `left`, `margin`, positional offsets) is the #1 cause of animation jank. Each frame forces a synchronous reflow of the subtree. **The exception:** a one-off, non-continuous change (a layout that settles in a single frame and isn't tweened) is fine — the cost only compounds when it runs every frame of a 300ms animation. If you must animate size, prefer `scale()` and accept that it scales content too, or measure with the FLIP technique rather than tweening `width` directly.

```css
/* ❌ Janks: every frame re-runs layout for this element and its siblings */
.panel { transition: left 0.3s, width 0.3s; }
.panel:hover { left: 20px; width: 320px; }

/* ✅ Composite-only: runs on the compositor thread, no layout/paint per frame */
.panel { transition: transform 0.3s; }
.panel:hover { transform: translateX(20px) scale(1.1); }
```

Here is the good path live — a hover transition built purely from `transform` and `opacity`:

```preview
<style>
  .cards { display: flex; gap: 16px; padding: 20px; font: 14px system-ui, sans-serif; }
  .card {
    width: 120px; padding: 20px; border-radius: 10px;
    background: #7c3aed; color: #fff; text-align: center;
    opacity: 0.75;
    transition: transform 0.25s ease, opacity 0.25s ease;
  }
  .card:hover {
    transform: translateY(-8px) scale(1.04);
    opacity: 1;
  }
</style>
<div class="cards">
  <div class="card">Hover me</div>
  <div class="card">Hover me</div>
  <div class="card">Hover me</div>
</div>
```

#### `will-change` — a scalpel, not seasoning

`will-change: transform` tells the browser to promote an element to its own layer *ahead* of the animation, avoiding a one-frame hitch when it starts. It works, but each promoted layer costs GPU memory.

> 🟡 **Optimization** — Add `will-change: transform` only to elements you are about to animate, and ideally remove it when the animation is done. **When NOT to use it:** never put it on many elements or in a base rule "just in case" — a page full of `will-change` layers eats memory and can *slow* rendering. If an animation is already smooth, you don't need it. Treat it as a fix for a measured hitch, not a default.

### `transition` vs `@keyframes`

Both interpolate values over time; they answer different questions.

**`transition`** animates *between two states* triggered by a state change — a hover, a class toggle, `:focus`, a media query flip. It's declarative and cheap to write: name the property, the duration, the easing. It cannot loop and cannot describe intermediate stops.

**`@keyframes` + `animation`** describe a *timeline* with named stops (`0%`, `50%`, `100%`), can loop (`infinite`), alternate direction, delay, run in reverse, and play without any state change (on load). Reach for it when you need more than a two-point A→B, or when there's no triggering state.

| Need | Use |
|---|---|
| A→B on hover/focus/toggle | `transition` |
| Runs on load / no trigger | `animation` |
| Loops or ping-pongs | `animation` (`infinite`, `alternate`) |
| Multiple intermediate stops | `@keyframes` |
| Pause/resume, reverse | `animation` (`animation-play-state`, `direction`) |

```preview
<style>
  .loader { display: flex; gap: 10px; padding: 28px; justify-content: center; }
  .dot {
    width: 16px; height: 16px; border-radius: 50%; background: #10b981;
    animation: bounce 1s ease-in-out infinite;
  }
  .dot:nth-child(2) { animation-delay: 0.15s; }
  .dot:nth-child(3) { animation-delay: 0.3s; }
  @keyframes bounce {
    0%, 100% { transform: translateY(0); opacity: 0.5; }
    50%      { transform: translateY(-16px); opacity: 1; }
  }
</style>
<div class="loader">
  <div class="dot"></div>
  <div class="dot"></div>
  <div class="dot"></div>
</div>
```

Note the loop above stays on `transform` and `opacity` — even an always-running animation should be composite-only, because "always running" is exactly when a layout-triggering property does the most damage.

### Timing functions: motion has a personality

The easing curve is what separates mechanical from natural motion. `linear` (constant speed) looks robotic and is right almost only for continuous loops like spinners. Real objects have inertia, so UI motion should ease.

- **`ease-out`** (fast start, slow settle) — the default choice for elements *entering* or responding to a user action. It feels responsive because the movement begins immediately.
- **`ease-in`** (slow start, fast finish) — for elements *leaving*, since accelerating away reads as departure.
- **`ease-in-out`** — for elements that move across the screen and settle.
- **`cubic-bezier(...)`** and **`linear()`** (multi-stop easing, for spring-like curves) — custom control when the four keywords aren't enough.

> 🟡 **Optimization** — Keep UI transitions short: 150–300ms for most state changes, up to ~500ms for larger surfaces entering. **When NOT to draw it out:** durations over ~500ms on interactive feedback make the UI feel sluggish and unresponsive — the user is waiting on your animation. Long, slow motion belongs to ambient/decorative effects, not to button and menu feedback.

```preview
<style>
  .track { padding: 16px 20px; font: 12px system-ui, sans-serif; }
  .track > div {
    height: 22px; width: 22px; border-radius: 50%; background: #f59e0b; margin: 8px 0;
    transition: transform 0.6s;
  }
  .linear   { transition-timing-function: linear !important; }
  .easeout  { transition-timing-function: ease-out !important; }
  .spring   { transition-timing-function: cubic-bezier(.34,1.56,.64,1) !important; }
  .track:hover > div { transform: translateX(220px); }
</style>
<div class="track">
  <span>hover the strip — linear / ease-out / spring (overshoot)</span>
  <div class="linear"></div>
  <div class="easeout"></div>
  <div class="spring"></div>
</div>
```

### Always honor `prefers-reduced-motion`

Motion isn't cosmetic for everyone. Vestibular disorders make large movement, parallax, zoom, and spin genuinely nauseating or disorienting. Users signal this at the OS level ("Reduce motion"), and CSS exposes it as the `prefers-reduced-motion` media query. Ignoring it is an accessibility failure (WCAG 2.1 SC 2.3.3), and it's trivial to respect. Supported in every browser for years — safe with no caveat.

The pattern: author your motion normally, then **remove or tame the non-essential motion** inside `@media (prefers-reduced-motion: reduce)`. Don't strip *all* feedback — a subtle opacity fade is usually fine and still communicates state; it's the movement (translate, scale, parallax, spin) that needs to go.

> 🟢 **Best practice** — Wrap every non-essential animation and transition so it collapses under `prefers-reduced-motion: reduce`. Keep essential state feedback (e.g. a gentle opacity change), drop the movement. This is a hard accessibility requirement, not a nice-to-have.

```css
/* Nuclear option — kills all motion. Blunt but safe as a global backstop. */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

A better, per-component approach opts *into* motion only when the user allows it, so the default state is already correct:

```preview
<style>
  .pref { padding: 20px; font: 13px system-ui, sans-serif; text-align: center; }
  .pulse {
    display: inline-block; padding: 12px 20px; border-radius: 8px;
    background: #ec4899; color: #fff;
  }
  /* Motion is opt-in: only animate when the user has NOT asked to reduce it */
  @media (prefers-reduced-motion: no-preference) {
    .pulse { animation: throb 1.4s ease-in-out infinite; }
  }
  @keyframes throb {
    0%, 100% { transform: scale(1);    opacity: 0.85; }
    50%      { transform: scale(1.08); opacity: 1; }
  }
  .note { margin-top: 12px; color: #64748b; }
</style>
<div class="pref">
  <span class="pulse">Reduced-motion-safe</span>
  <div class="note">Pulses only if your OS "Reduce motion" is OFF — otherwise it sits still.</div>
</div>
```

> 🔴 **Advanced / gotcha** — The `*{ animation-duration: 0.01ms }` global reset is a backstop, not a strategy. It nukes motion the animation *depended on* for meaning too — a spinner that no longer spins still needs to communicate "loading," a carousel that no longer auto-advances still needs controls. **When NOT to rely on it alone:** any animation that conveys state or progress needs a designed reduced-motion fallback, not just an instant snap. Use the global reset to catch stragglers; design the important ones deliberately.

### Entry & exit animations: `@starting-style` and `transition-behavior`

For years you could not transition an element *in* from nothing (newly inserted, or `display: none` → visible) with pure CSS, because there was no "before" state to interpolate from and `display` is a discrete (non-animatable) property. Two features fixed this:

- **`@starting-style`** defines the initial values the browser uses as the *starting point* of the first transition, so an element can animate on first render or when it appears.
- **`transition-behavior: allow-discrete`** lets discrete properties like `display` and `visibility` participate in a transition — instead of flipping at the 0% mark, `display: none` is deferred to the end of the exit transition, so the element stays visible while it fades out.

Together they give you enter *and* exit animations (including for `display: none`, popovers, and dialogs) with no JavaScript `setTimeout` hacks.

> 🟡 **Optimization** — `@starting-style` and `transition-behavior: allow-discrete` reached **Baseline Newly available in August 2024** (Chrome 117+, Safari 17.5+, Firefox 129+). Use them as a **progressive enhancement**: an unsupporting browser skips the transition and simply shows/hides the element instantly — nothing breaks. **When NOT to depend on it:** don't build a flow that *requires* the transition to have completed (e.g. timing logic keyed to it) if you still support pre-2024 browsers; treat the animation as decorative polish over a working show/hide.

```css
.toast {
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity 0.3s ease,
    transform 0.3s ease,
    display 0.3s allow-discrete;   /* let display participate */
}

/* Starting point for the ENTER transition (first render / becoming shown) */
@starting-style {
  .toast { opacity: 0; transform: translateY(12px); }
}

/* The EXIT state — display:none is deferred to the end thanks to allow-discrete */
.toast[hidden] {
  opacity: 0;
  transform: translateY(12px);
  display: none;
}
```

Here the enter animation runs live on load, driven entirely by `@starting-style` (no JS):

```preview
<style>
  .stage { padding: 24px; font: 13px system-ui, sans-serif; }
  .badge {
    display: inline-block; padding: 12px 18px; border-radius: 8px;
    background: #0ea5e9; color: #fff;
    opacity: 1; transform: translateY(0);
    transition: opacity 0.6s ease, transform 0.6s cubic-bezier(.34,1.56,.64,1);
  }
  @starting-style {
    .badge { opacity: 0; transform: translateY(18px) scale(0.9); }
  }
</style>
<div class="stage">
  <span class="badge">I animate in on first paint</span>
</div>
```

### Scroll-driven animations — powerful, not yet Baseline

`animation-timeline` links an animation's progress to *scroll position* instead of the clock: `scroll()` ties it to a scroll container's offset (progress bars, parallax), and `view()` ties it to an element's visibility in the viewport (reveal-on-scroll). It's all declarative CSS — replacing what used to require `IntersectionObserver` or scroll listeners — and because it runs off the main thread it stays smooth.

> 🔴 **Advanced / gotcha** — Scroll-driven animations (`animation-timeline`, `scroll()`, `view()`) are **NOT Baseline as of mid-2026**: shipped in Chromium and Safari, but Firefox still has them behind the `layout.css.scroll-driven-animations` flag in stable (it's an Interop 2026 priority, so it's coming). Global support sits around 82–85% — check caniuse for your target. **When NOT to use it:** never make content *depend* on it. Author the finished/visible state as the default and layer the animation on top, so Firefox users get a static-but-correct page. Don't hide content at `opacity: 0` waiting for a scroll animation that may never run.

```css
/* Progressive enhancement: element is fully visible by default. */
.reveal { opacity: 1; }

/* Browsers that understand view() add the reveal; others ignore these lines. */
@supports (animation-timeline: view()) {
  .reveal {
    animation: fade-in linear both;
    animation-timeline: view();
    animation-range: entry 0% cover 40%;
  }
  @keyframes fade-in {
    from { opacity: 0; transform: translateY(24px); }
    to   { opacity: 1; transform: translateY(0); }
  }
}
```

### View Transitions — a one-line mention

The **View Transitions API** animates between two DOM states (or two pages) by crossfading snapshots the browser captures for you — great for route changes and reordering lists without hand-tweening every element. Same-document view transitions reached **Baseline Newly available in October 2025** (Chrome 111+, Safari 18+, Firefox 144+). The *cross-document* form (`@view-transition` for multi-page apps) is still Chromium-only — Firefox and Safari ignore the at-rule and the navigation simply snaps. Treat it as progressive enhancement; the same-document case needs a JS entry point (`document.startViewTransition`), so it lives mostly outside a pure-CSS reference — but it's the right tool when you reach for full-page transition polish.

### Sources

- [MDN: `@starting-style`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@starting-style)
- [MDN: `transition-behavior`](https://developer.mozilla.org/en-US/docs/Web/CSS/transition-behavior)
- [web.dev: Now in Baseline — animating entry effects](https://web.dev/blog/baseline-entry-animations)
- [MDN: CSS scroll-driven animations](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations)
- [MDN: `animation-timeline`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/animation-timeline)
- [caniuse: `animation-timeline: scroll()`](https://caniuse.com/mdn-css_properties_animation-timeline_scroll)
- [web.dev: Same-document view transitions are now Baseline Newly available](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available)
- [caniuse: View Transitions API (single-document)](https://caniuse.com/view-transitions)
- [MDN: `prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
- [MDN: `will-change`](https://developer.mozilla.org/en-US/docs/Web/CSS/will-change)
- [web.dev: Animations and performance](https://web.dev/articles/animations-guide)

---

## Dark mode

Dark mode is more than swapping black for white. Done well it's four layers, each one optional and additive: tell the browser your page supports both schemes (so *native* UI — scrollbars, form controls, spellcheck underlines — adapts for free), respond to the OS preference, resolve your own colors per scheme, and finally let the user override the OS with a toggle. Skip a layer and you get gray-on-gray form fields, a blinding flash on load, or a toggle that fights the media query.

This page builds those layers in order and flags the one genuinely sharp edge: the **flash of wrong theme (FOWT)**.

### Layer 0: `color-scheme` — the free win

Before any custom colors, tell the browser which schemes your page is designed for. The `color-scheme` property makes *browser-rendered* UI adapt: the canvas background, scrollbars, form controls (`<input>`, `<select>`, checkboxes), and spellcheck underlines all switch to their dark-native rendering.

> 🟢 **Best practice** — Set `color-scheme: light dark` on `:root` as the first thing you do. It's the cheapest, highest-leverage line in your dark-mode stylesheet, and it's the *only* way to get dark native form controls and scrollbars without rebuilding them by hand. Baseline: Widely available (all engines since January 2022).

```css
:root {
  color-scheme: light dark; /* page supports both; native UI adapts */
}
```

The order matters: `light dark` means "prefer light, but dark is fine." Listing only one value (`color-scheme: dark`) forces that scheme regardless of OS preference. There's also an HTML equivalent you should ship for the earliest possible paint (see Layer 4).

```preview
<style>
  .a { color-scheme: light; }
  .b { color-scheme: dark; }
  .box { display:inline-block; padding:14px; margin:6px; border:1px solid #8888; border-radius:8px; }
  label { display:block; font:600 12px sans-serif; margin-bottom:6px; }
</style>
<div class="box a">
  <label>color-scheme: light</label>
  <input type="date"> <input type="checkbox" checked>
  <input type="range">
</div>
<div class="box b">
  <label>color-scheme: dark</label>
  <input type="date"> <input type="checkbox" checked>
  <input type="range">
</div>
```

The two boxes above use identical markup — only `color-scheme` differs. The date picker, checkbox, and range slider render with dark-native chrome in the second box with zero extra CSS.

> 🟡 **Optimization** — `<meta name="color-scheme" content="light dark">` in `<head>` applies the scheme *before* CSS loads, so the very first paint (including the page background) is already correct. **When NOT / caveat:** it's a coarse global signal only — it can't express per-component schemes and it won't reflect a JS toggle. Ship both the meta tag and the CSS property; the meta covers first paint, the CSS covers everything after.

### Layer 1: `prefers-color-scheme` — respect the OS

`prefers-color-scheme` is a media feature that reflects the user's OS-level light/dark setting. It's the baseline mechanism for "just match what the user already chose."

> 🟢 **Best practice** — Author your default (light) colors outside any media query, then override inside `@media (prefers-color-scheme: dark)`. This "light-first, dark-as-override" order degrades gracefully: a browser that somehow ignores the query still renders a usable light theme. Baseline: Widely available since 2020.

```css
:root {
  --bg: #ffffff;
  --fg: #1a1a1a;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #14161a;
    --fg: #e8e8e8;
  }
}
body { background: var(--bg); color: var(--fg); }
```

This works and is universally supported. Its one annoyance: every themed value needs a light declaration *and* a dark override in a separate block, so tokens get defined twice and can drift apart. That's exactly what `light-dark()` fixes.

### Layer 2: `light-dark()` — one place per value

`light-dark(A, B)` returns `A` when the used color scheme is light and `B` when it's dark. It reads the scheme from the `color-scheme` property — which is *why* Layer 0 is a prerequisite, not just a nicety. No media query, no duplicated token block.

> 🟡 **Optimization** — `light-dark()` collapses each themed value to a single line, keeping the light and dark variants literally adjacent so they can't drift. Baseline: **Newly available May 2024** (Chrome/Edge 123, Safari 17.5, Firefox 120). As of mid-2026 it's on the cusp of Widely available but not there yet. **When NOT to use it:** it requires `color-scheme` to be set to work at all, and it silently falls back to the first (light) value in browsers older than the 2024 cutoff — fine as progressive enhancement, risky if your support target includes pre-2024 browsers. Check caniuse for your target.

```preview
<style>
  .demo { color-scheme: light dark; font:14px sans-serif; }
  .swatch {
    color-scheme: light dark;
    padding:16px; border-radius:10px;
    background: light-dark(#f4f0ff, #1e1b2e);
    color:      light-dark(#3b1f78, #d7c9ff);
    border:1px solid light-dark(#c9b8f0, #4a3d7a);
  }
</style>
<div class="demo">
  <div class="swatch">
    One rule set, both schemes. Background, text, and border each pick their
    value from <code>light-dark()</code> based on <code>color-scheme</code>.
  </div>
</div>
```

Because the demo iframe inherits the OS scheme, the swatch above shows your current system preference. Note `light-dark()` isn't limited to backgrounds — use it for borders, `box-shadow` colors, gradient stops, anything taking a `<color>`.

> 🔴 **Advanced / gotcha** — `light-dark()` only resolves against `color-scheme`, and `color-scheme` only accepts the *keywords* `light`/`dark`, never a custom theme name. So `light-dark()` gives you exactly two schemes. The moment you need a third theme (sepia, high-contrast, brand-dark) you must fall back to custom-property token overrides (Layer 3). Don't architect a multi-theme system on `light-dark()` alone.

### Layer 3: token themes with `[data-theme]`

For a real design system — multiple themes, or a user toggle that must override the OS — drive everything through custom-property tokens and switch the whole set with one attribute on `<html>`.

> 🟢 **Best practice** — Define semantic tokens (`--surface`, `--text`, `--border`), not raw colors, and never reference a hex value directly in component CSS. Components read tokens; themes redefine tokens. This is what makes a toggle a one-attribute flip instead of a stylesheet-wide find-and-replace.

```css
/* Default = light */
:root {
  --surface: #ffffff;
  --text:    #1a1a1a;
  --border:  #e2e2e2;
}
/* Follow the OS when the user hasn't chosen */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) {
    --surface: #14161a; --text: #e8e8e8; --border: #2a2e35;
  }
}
/* Explicit user choice wins over the OS */
:root[data-theme="dark"] {
  --surface: #14161a; --text: #e8e8e8; --border: #2a2e35;
  color-scheme: dark;
}
:root[data-theme="light"] {
  color-scheme: light;
}
```

The `:root:not([data-theme])` selector is the key to a correct toggle: follow the OS *only until* the user picks a theme, then let `[data-theme]` take over. Setting `color-scheme` inside the theme blocks keeps native controls in sync with your custom tokens.

```preview
<style>
  .scope[data-theme="light"] { --surface:#fff; --text:#1a1a1a; --border:#e2e2e2; }
  .scope[data-theme="dark"]  { --surface:#14161a; --text:#e8e8e8; --border:#2a2e35; }
  .scope { display:inline-block; margin:6px; }
  .card {
    width:150px; padding:14px; border-radius:10px;
    background:var(--surface); color:var(--text);
    border:1px solid var(--border); font:13px sans-serif;
  }
  .card b { display:block; margin-bottom:6px; }
</style>
<span class="scope" data-theme="light">
  <div class="card"><b>data-theme="light"</b>Same component, tokens swapped.</div>
</span>
<span class="scope" data-theme="dark">
  <div class="card"><b>data-theme="dark"</b>Same component, tokens swapped.</div>
</span>
```

Both cards are the same `.card` rule; only the `data-theme` on their wrapper differs. That's the whole payoff of semantic tokens.

### Layer 4: the toggle and the FOWT

A three-way toggle (Light / Dark / System) writes `data-theme` to `<html>` and persists the choice. This needs a *small* amount of JavaScript — there is no pure-CSS way to persist a preference across page loads.

```html
<!-- Toggle handler (runs anytime, not render-critical) -->
<script>
  function setTheme(mode) {
    // mode: "light" | "dark" | "system"
    if (mode === "system") {
      localStorage.removeItem("theme");
      document.documentElement.removeAttribute("data-theme");
    } else {
      localStorage.setItem("theme", mode);
      document.documentElement.setAttribute("data-theme", mode);
    }
  }
</script>
```

Now the sharp edge. If you set `data-theme` from a script at the *bottom* of the page (or in a deferred bundle), the browser paints the default theme first, then repaints once the script runs — a jarring **flash of wrong theme** on every load for dark-mode users. This is the one dark-mode bug users actually notice.

> 🔴 **Advanced / gotcha — the flash of wrong theme (FOWT).** Fix it with a tiny **render-blocking, inline** script in `<head>`, *before* any stylesheet or body content, that sets `data-theme` before first paint. It must be inline (an external `src` adds a network round-trip during which the wrong theme paints) and it must be synchronous (no `async`/`defer` — those run after paint, defeating the purpose). **When NOT / caveat:** this is the *only* script you deliberately block rendering on; keep it to a few lines. It runs before your CSS, so it can't read computed styles — only `localStorage` and `matchMedia`.

```html
<head>
  <meta name="color-scheme" content="light dark">
  <!-- MUST be inline + synchronous + before stylesheets -->
  <script>
    (function () {
      var saved = localStorage.getItem("theme"); // "light" | "dark" | null
      if (saved) document.documentElement.setAttribute("data-theme", saved);
      // no saved value => no attribute => CSS :not([data-theme]) follows the OS
    })();
  </script>
  <link rel="stylesheet" href="/styles.css">
</head>
```

The logic mirrors the CSS exactly: a saved choice sets the attribute; no saved choice leaves it off so `:root:not([data-theme])` + `prefers-color-scheme` handle System mode. Because it runs before the stylesheet and before body markup, the very first paint is already the right theme.

> 🟡 **Optimization** — Add `<meta name="theme-color">` (optionally two, one per scheme via `media`) so the mobile browser address bar matches your theme. **Caveat:** support is uneven across browsers; treat it as polish, and check caniuse for your targets.

```html
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#14161a" media="(prefers-color-scheme: dark)">
```

### Getting dark colors right

Mechanics aside, dark themes have their own visual rules:

> 🟢 **Best practice** — Don't use pure black (`#000`) for surfaces or pure white (`#fff`) for text. Pure-black backgrounds make elevation and shadows invisible and maximize halation (text smearing) for many readers; a dark gray like `#14161a` with off-white `#e8e8e8` text is calmer and shows depth. Desaturate accent colors slightly for dark — fully saturated hues vibrate against dark surfaces.

> 🟡 **Optimization** — In dark mode, convey elevation with *lighter* surfaces rather than heavier shadows: a raised card is a slightly lighter gray than the page, since shadows barely read on dark backgrounds. **When NOT:** don't lighten endlessly — cap it at a few elevation steps or high surfaces wash out toward gray.

> 🟡 **Optimization** — Dim large media in dark mode so bright images don't dominate a dark page: `img { filter: brightness(0.85); }` inside your dark theme. **When NOT to use it:** never filter logos, icons, or photos where color fidelity matters (product shots, avatars) — scope it narrowly, and prefer author-provided dark art when you have it.

### Putting it together

The layers stack; each is independently useful:

| Layer | Mechanism | Buys you | Baseline |
|---|---|---|---|
| 0 | `color-scheme: light dark` + meta | Native UI (controls, scrollbars) adapts | Widely available (2022) |
| 1 | `@media (prefers-color-scheme)` | Follow the OS preference | Widely available (2020) |
| 2 | `light-dark()` | One rule per themed value | Newly available (2024) |
| 3 | `[data-theme]` token overrides | Multi-theme + user override | Widely available (custom props) |
| 4 | Inline head script | Kills the flash of wrong theme | — (plain JS) |

A pragmatic modern stack: meta tag + `color-scheme` (Layer 0), token themes for anything beyond two schemes or a toggle (Layer 3), and the inline head script (Layer 4). Reach for `light-dark()` (Layer 2) to cut token duplication once your support target clears the 2024 cutoff.

### Sources

- [color-scheme — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme)
- [prefers-color-scheme — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme)
- [light-dark() — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/light-dark)
- [light-dark() support — caniuse](https://caniuse.com/mdn-css_types_color_light-dark)
- [CSS color-scheme-dependent colors with light-dark() — web.dev](https://web.dev/articles/light-dark)
- [Improve dark mode default with color-scheme and a meta tag — web.dev](https://web.dev/articles/color-scheme)
- [Color themes with Baseline CSS features — web.dev](https://web.dev/articles/baseline-in-action-color-theme)
- [meta name="color-scheme" — MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/color-scheme)

---

## CSS Performance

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

### Selector performance is (mostly) a myth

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

### The real killer: forced synchronous layout (layout thrashing)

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

### Animate only compositor-friendly properties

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

### `content-visibility: auto` — skip rendering offscreen content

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

### `contain` — draw a box around the damage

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

### `will-change` is not a free speedup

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

### Ship less CSS, and don't let it block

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

### What to reach for, in order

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

### Sources

- [content-visibility — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility)
- [The CSS content-visibility property is now Baseline Newly available — web.dev](https://web.dev/blog/css-content-visibility-baseline)
- [content-visibility — caniuse](https://caniuse.com/css-content-visibility)
- [contain-intrinsic-size — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/contain-intrinsic-size)
- [contain — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/contain)
- [will-change — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/will-change)
- [Avoid large, complex layouts and layout thrashing — web.dev](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing)
- [Animation performance and frame rate — MDN](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Animation_performance_and_frame_rate)
- [Render-blocking CSS — web.dev](https://web.dev/articles/critical-rendering-path/render-blocking-css)
