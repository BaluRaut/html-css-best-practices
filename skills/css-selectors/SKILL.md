---
name: css-selectors
description: "Use when writing modern CSS selectors: :has() (the parent selector), :is()/:where(), native CSS nesting, and newer pseudo-classes — including the specificity implications each one carries."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/selectors
---

# Modern CSS Selectors

Selectors are the API between your markup and your styles. For a decade the model was one-directional: you could only style an element based on itself, its ancestors, or an earlier sibling — never based on what it *contains* or what comes *after* it. That constraint forced JavaScript and extra class names into problems that were really styling problems.

That era is over. `:has()` gives you a parent/forward-sibling selector. `:is()`/`:where()` let you group selectors *and* deliberately control specificity. Native nesting removed the last big reason to reach for Sass. And a set of stateful pseudo-classes (`:focus-visible`, `:focus-within`, `:user-invalid`) let CSS react to interaction and validation without a line of script.

This page covers the modern selector toolkit, the specificity traps hiding inside it, and the exact Baseline status of each feature.

## `:has()` — the relational (parent / previous-sibling) selector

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

## `:is()` and `:where()` — grouping and specificity control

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

## Native CSS nesting and the `&` selector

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

## `:not()` — negation

`:not(...)` matches elements that do **not** match its argument. Modern `:not()` accepts a selector list:

```css
/* Every list item except the last gets a divider */
li:not(:last-child) { border-bottom: 1px solid #eee; }

/* Buttons that are neither primary nor disabled */
button:not(.primary, [disabled]) { opacity: .9; }
```

> 🟢 **Best practice** — Prefer a single, simple argument (`:not(.foo)`) for readable, predictable rules. Like `:is()`/`:has()`, `:not()` takes the **specificity of its most specific argument**, so `:not(#x)` adds ID-level weight. Note `:not(a):not(b)` and `:not(a, b)` both mean "matches neither a nor b" — keep negations lightweight, and pair a common one like `:not(:last-child)` with `gap` where you can.

## Interaction & validation pseudo-classes

### `:focus-visible` — focus rings only when they help

`:focus` fires on *any* focus, including mouse clicks, which is why people used to `outline: none` (and destroyed keyboard accessibility). `:focus-visible` matches only when the browser heuristically decides a visible indicator is warranted — essentially keyboard/programmatic focus.

```css
/* Never do this — kills keyboard accessibility */
button:focus { outline: none; }

/* Do this — ring for keyboard users, quiet for mouse users */
button:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
```

> 🟢 **Best practice** — Style focus indicators with `:focus-visible` (Baseline, widely available since 2022) instead of `:focus`. Never remove focus outlines without providing a visible replacement. If you support ancient browsers, keep a `:focus` fallback and let `:focus-visible` refine it.

### `:focus-within` — react when anything inside is focused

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

### `:user-valid` / `:user-invalid` — validation without premature red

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

## Quick reference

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

## Sources

- [MDN: `:has()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:has) · [caniuse: `:has()`](https://caniuse.com/css-has)
- [MDN: `:is()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:is) · [MDN: `:where()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:where)
- [MDN: Using CSS nesting](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_nesting/Using_CSS_nesting) · [caniuse: CSS nesting](https://caniuse.com/css-nesting) · [Sass and native nesting](https://sass-lang.com/blog/sass-and-native-nesting/)
- [MDN: `:not()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:not) · [MDN: Specificity](https://developer.mozilla.org/en-US/docs/Web/CSS/Specificity)
- [MDN: `:focus-visible`](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible) · [MDN: `:focus-within`](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-within)
- [MDN: `:user-invalid`](https://developer.mozilla.org/en-US/docs/Web/CSS/:user-invalid) · [MDN: `:user-valid`](https://developer.mozilla.org/en-US/docs/Web/CSS/:user-valid)
- [web.dev: Baseline 2023](https://web.dev/blog/baseline2023)
