---
name: css-dark-mode
description: "Use when implementing dark mode in CSS: color-scheme, prefers-color-scheme, the light-dark() function, custom-property token themes, a user toggle, and the render-blocking script that prevents the flash of wrong theme."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/dark-mode
---

# Dark mode

Dark mode is more than swapping black for white. Done well it's four layers, each one optional and additive: tell the browser your page supports both schemes (so *native* UI — scrollbars, form controls, spellcheck underlines — adapts for free), respond to the OS preference, resolve your own colors per scheme, and finally let the user override the OS with a toggle. Skip a layer and you get gray-on-gray form fields, a blinding flash on load, or a toggle that fights the media query.

This page builds those layers in order and flags the one genuinely sharp edge: the **flash of wrong theme (FOWT)**.

## Layer 0: `color-scheme` — the free win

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

## Layer 1: `prefers-color-scheme` — respect the OS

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

## Layer 2: `light-dark()` — one place per value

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

## Layer 3: token themes with `[data-theme]`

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

## Layer 4: the toggle and the FOWT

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

## Getting dark colors right

Mechanics aside, dark themes have their own visual rules:

> 🟢 **Best practice** — Don't use pure black (`#000`) for surfaces or pure white (`#fff`) for text. Pure-black backgrounds make elevation and shadows invisible and maximize halation (text smearing) for many readers; a dark gray like `#14161a` with off-white `#e8e8e8` text is calmer and shows depth. Desaturate accent colors slightly for dark — fully saturated hues vibrate against dark surfaces.

> 🟡 **Optimization** — In dark mode, convey elevation with *lighter* surfaces rather than heavier shadows: a raised card is a slightly lighter gray than the page, since shadows barely read on dark backgrounds. **When NOT:** don't lighten endlessly — cap it at a few elevation steps or high surfaces wash out toward gray.

> 🟡 **Optimization** — Dim large media in dark mode so bright images don't dominate a dark page: `img { filter: brightness(0.85); }` inside your dark theme. **When NOT to use it:** never filter logos, icons, or photos where color fidelity matters (product shots, avatars) — scope it narrowly, and prefer author-provided dark art when you have it.

## Putting it together

The layers stack; each is independently useful:

| Layer | Mechanism | Buys you | Baseline |
|---|---|---|---|
| 0 | `color-scheme: light dark` + meta | Native UI (controls, scrollbars) adapts | Widely available (2022) |
| 1 | `@media (prefers-color-scheme)` | Follow the OS preference | Widely available (2020) |
| 2 | `light-dark()` | One rule per themed value | Newly available (2024) |
| 3 | `[data-theme]` token overrides | Multi-theme + user override | Widely available (custom props) |
| 4 | Inline head script | Kills the flash of wrong theme | — (plain JS) |

A pragmatic modern stack: meta tag + `color-scheme` (Layer 0), token themes for anything beyond two schemes or a toggle (Layer 3), and the inline head script (Layer 4). Reach for `light-dark()` (Layer 2) to cut token duplication once your support target clears the 2024 cutoff.

## Sources

- [color-scheme — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme)
- [prefers-color-scheme — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme)
- [light-dark() — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/light-dark)
- [light-dark() support — caniuse](https://caniuse.com/mdn-css_types_color_light-dark)
- [CSS color-scheme-dependent colors with light-dark() — web.dev](https://web.dev/articles/light-dark)
- [Improve dark mode default with color-scheme and a meta tag — web.dev](https://web.dev/articles/color-scheme)
- [Color themes with Baseline CSS features — web.dev](https://web.dev/articles/baseline-in-action-color-theme)
- [meta name="color-scheme" — MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/color-scheme)
