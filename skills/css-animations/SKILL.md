---
name: css-animations
description: "Use when animating with CSS: keeping it at 60fps by animating transform and opacity (not layout), transitions vs keyframes, entry/exit and scroll-driven animations, and always honoring prefers-reduced-motion."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/animations
---

# Animations & transitions

Motion is the fastest way to make an interface feel broken. A transition that stutters at 15fps reads as *cheap* far more than no transition at all. The good news: smooth animation on the web is mostly a matter of picking the right properties to animate and knowing which stage of the [rendering pipeline](./rendering) they touch. Get that right and the compositor does the work on its own thread at the display's full refresh rate; get it wrong and every frame drags the main thread through layout and paint.

This page covers the performance floor (animate `transform` and `opacity`, almost nothing else), when to reach for `transition` vs `@keyframes`, the accessibility obligation (`prefers-reduced-motion`), and the newer entry/exit and scroll-linked features — with their real Baseline status, because this corner of CSS moved a lot in 2024–2025.

## Animate only `transform` and `opacity`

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

### `will-change` — a scalpel, not seasoning

`will-change: transform` tells the browser to promote an element to its own layer *ahead* of the animation, avoiding a one-frame hitch when it starts. It works, but each promoted layer costs GPU memory.

> 🟡 **Optimization** — Add `will-change: transform` only to elements you are about to animate, and ideally remove it when the animation is done. **When NOT to use it:** never put it on many elements or in a base rule "just in case" — a page full of `will-change` layers eats memory and can *slow* rendering. If an animation is already smooth, you don't need it. Treat it as a fix for a measured hitch, not a default.

## `transition` vs `@keyframes`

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

## Timing functions: motion has a personality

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

## Always honor `prefers-reduced-motion`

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

## Entry & exit animations: `@starting-style` and `transition-behavior`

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

## Scroll-driven animations — powerful, not yet Baseline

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

## View Transitions — a one-line mention

The **View Transitions API** animates between two DOM states (or two pages) by crossfading snapshots the browser captures for you — great for route changes and reordering lists without hand-tweening every element. Same-document view transitions reached **Baseline Newly available in October 2025** (Chrome 111+, Safari 18+, Firefox 144+). The *cross-document* form (`@view-transition` for multi-page apps) is still Chromium-only — Firefox and Safari ignore the at-rule and the navigation simply snaps. Treat it as progressive enhancement; the same-document case needs a JS entry point (`document.startViewTransition`), so it lives mostly outside a pure-CSS reference — but it's the right tool when you reach for full-page transition polish.

## Sources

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
