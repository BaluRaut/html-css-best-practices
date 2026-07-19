---
name: css-color
description: "Use when working with color in CSS: oklch() for perceptually-even palettes, color-mix() for computed variants, relative color syntax, light-dark(), color-scheme, and wide-gamut and contrast concerns."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/color
---

# Color

Color in CSS used to mean picking hex codes out of a design tool and hoping they looked balanced.
Modern CSS gives you a perceptual color model (`oklch()`), a way to compute one color from another
(`color-mix()`, relative color syntax), and a way to express both theme values in a single
declaration (`light-dark()`). Together they turn a palette from a pile of magic strings into a
system you can reason about.

This page assumes a modern support target. Every "new" feature below is dated with its Baseline
status — verify against your own analytics before shipping.

## Why hex and HSL mislead you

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

## oklch(): the perceptual default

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

## color-mix(): computed tints, shades, and alpha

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

## Relative color syntax: transform an existing color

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

## light-dark(): both themes in one declaration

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

## color-scheme: opt into native theming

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

## Wide-gamut color with display-p3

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

## Contrast: color choices are accessibility choices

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

## Quick reference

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

## Sources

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
