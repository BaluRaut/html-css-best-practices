---
name: css-cascade
description: "Use when CSS specificity or the cascade is fighting you: how a value is actually resolved (origin, layers, specificity, source order), cascade layers (@layer), inheritance, :is()/:where() for controlling specificity, and why !important is a smell."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/cascade
---

# The Cascade, Specificity & Layers

Two rules set the same property on the same element. Which one wins? That decision is the
**cascade** — the algorithm at the core of the "C" in CSS. Most "why won't this style apply?"
bugs are cascade bugs: a value *is* being applied, just not the one you meant. Learn the sort order
once and the guessing stops.

## The cascade in one sort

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

## Specificity: count, don't guess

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

## `:where()` — the zero-specificity tool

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

## Cascade layers: order without specificity wars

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

## Inheritance is not the cascade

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

## `!important` is a smell, not a tool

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

## Mental model: the questions in order

When a value surprises you, walk the sort order top-down and stop at the first difference:

1. Is a competing rule `!important`? (And if so, which layer/origin is it in?)
2. Are the rules in different `@layer`s? Later layer wins. Unlayered beats layered.
3. Same layer — which selector has higher **specificity**? Count ids, then classes, then types.
4. A genuine tie? The one written **last** wins.

Ninety percent of cascade bugs resolve at step 2 or 3 once you actually count instead of guessing.

## Sources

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
