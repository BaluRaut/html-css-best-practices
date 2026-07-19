---
name: css-architecture
description: "Use when organizing CSS at scale: choosing between BEM, utility-first (Tailwind), CSS Modules, and scoped styles; a modern reset; naming; and the cascade-layer strategy that prevents specificity wars."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/css-architecture
---

# CSS Architecture: Scaling Styles Without the Spiral

Every CSS codebase past a few hundred lines faces the same two questions: **where does a style
apply** (scope) and **which rule wins when two collide** (order). Every methodology — BEM, Tailwind,
CSS Modules, `@scope`, plain modern CSS — is just a different answer to those two questions. Pick by
the trade-off you can live with, not by fashion. This page lays out the honest options and shows how
`@layer` gives you an order backbone that works *underneath* whichever one you choose.

## The two problems every approach solves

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

## `@layer`: the order backbone (use it under everything)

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

## Nesting: structure without a preprocessor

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

## The options, honestly

### BEM — naming discipline, zero build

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

### Utility-first (Tailwind) — speed and consistency, verbose markup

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

### CSS Modules — scoping via build

CSS Modules give *real* local scope by build-time hashing: you write `.title`, import it as a JS
object, and the bundler rewrites it to a unique `.title_a3f9c` so it can't leak. You get plain CSS
authoring with guaranteed isolation, at the cost of a bundler (Vite, webpack) and a JS import per
component. Ideal for component frameworks where CSS already lives beside components.

### `@scope` — native scoping, finally in the language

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

### Plain modern CSS — `@layer` + nesting + tokens

You can now build a real architecture with *only* platform features: cascade layers for order, custom
properties for tokens, nesting for structure, and `@scope` (where support allows) or a light naming
convention for scope. No preprocessor, no framework, no runtime. This is the strongest default for new
projects that don't already live inside a component framework — the browser *is* the build tool now.

## Trade-offs at a glance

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

## A modern reset (not Normalize)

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

## Naming and folder structure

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

## BEM vs. utility, side by side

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

## Mental model

1. Fix **order** first with `@layer` — it's the backbone every methodology sits on.
2. Fix **scope** with the tool that matches your stack: manual naming (BEM), build-time hashing
   (CSS Modules), or the language (`@scope`, where support allows).
3. Keep specificity **flat** — one class per rule — so the only thing that decides ties is the layer,
   not a selector arms race.
4. Put **values** (tokens) in one place and let components consume them.

Do those four and the codebase scales; skip them and you're back to `!important` by version 3.

## Sources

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
