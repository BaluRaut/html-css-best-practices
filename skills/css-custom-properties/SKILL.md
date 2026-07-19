---
name: css-custom-properties
description: "Use when working with CSS custom properties (variables): theming and design tokens, the fallback and inheritance rules, scoping, and @property for typed, animatable custom properties. The pattern behind dark mode and design systems."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/custom-properties
---

# Custom Properties (CSS Variables)

A custom property is any property whose name starts with `--`, holding a value you read back with
`var()`. They look like Sass or Less variables, but they are a fundamentally different thing:
Sass variables are **compile-time text substitution** — gone by the time the browser sees the CSS.
Custom properties are **live, runtime values** that participate in the cascade, **inherit** down the
tree, respond to media queries and `:hover`, and can be read and written from JavaScript. That one
difference — runtime, not build-time — is the whole reason they matter, and the source of every
surprising behavior below.

Custom properties are Baseline **widely available** (every modern engine since 2016–2017); use them
freely. The typed `@property` extension is newer — Baseline 2024 — and gets its own section.

## Declaring and reading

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

## They inherit — that's the superpower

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

## Scoping: local variables beat global ones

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

## The invalid-value gotcha (IACVT)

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

## Theming with re-scoped tokens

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

## Bridging to JavaScript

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

## Tricks: the space toggle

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

## `@property`: typed, animatable custom properties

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

## Common patterns worth memorizing

| Pattern | How | Why |
|---|---|---|
| Design tokens | `:root { --space-4: 16px }` | One source of truth, inherits everywhere |
| Component knob | `.card { --gap: 12px }` | Local override without new classes |
| Theming | Re-scope `--bg`/`--fg` per theme | Swap values, not rules |
| Responsive value | `--cols: 1; @media(...) { --cols: 3 }` | Media query sets a variable, layout reads it |
| Safe fallback | `var(--x, 6px)` | Survives missing tokens |
| Animatable | `@property` + `transition: --x` | Typed values interpolate |

## Sources

- [MDN — Custom properties (`--*`)](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/--*)
- [MDN — `var()`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/var)
- [MDN — `@property`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@property)
- [MDN — CSS Properties and Values API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Properties_and_Values_API)
- [MDN — `CSS.registerProperty()`](https://developer.mozilla.org/en-US/docs/Web/API/CSS/registerProperty_static)
- [web.dev — @property: next-gen CSS variables (Baseline)](https://web.dev/blog/at-property-baseline)
- [web.dev — Baseline 2024](https://web.dev/blog/baseline-project-2024)
- [caniuse — CSS custom properties (variables)](https://caniuse.com/css-variables)
- [caniuse — CSS `@property`](https://caniuse.com/mdn-css_at-rules_property)
