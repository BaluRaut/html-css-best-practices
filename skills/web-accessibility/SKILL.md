---
name: web-accessibility
description: "Use when making a web UI accessible: semantic HTML first (the first rule of ARIA is do not use ARIA), roles and labels only to fill gaps, focus management and keyboard operability, visible focus, color contrast, and prefers-reduced-motion. WCAG 2.2 made practical."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/accessibility
---

# Accessibility

Accessibility (a11y) is not a layer you add at the end — it is the direct output of using the right
element, wiring up the right label, and not breaking the keyboard. Get the markup right and most of
WCAG comes for free. This page is the practical WCAG 2.2 checklist: semantics first, ARIA only for
gaps, keyboard operability, visible focus, contrast, motion, and the 2.2 target-size rule.

The single highest-leverage move lives on the [Semantic HTML](semantic-html) page; forms deserve
their own treatment on the [Forms](forms) page. This page is the connective tissue.

## The first rule of ARIA: don't use ARIA

ARIA (Accessible Rich Internet Applications) adds roles, states, and properties that describe UI to
assistive technology. It is a patch for gaps native HTML can't express — not a styling or
convenience layer. The official first rule of ARIA authoring: **if a native element with the
semantics and behavior you need already exists, use it, and don't repurpose an element and bolt a
role on.**

A native `<button>` is focusable, is in the tab order, fires on Enter and Space, exposes a "button"
role, and announces its label — all for free. A `<div role="button">` gives you the role and
nothing else: you now owe `tabindex="0"`, a keydown handler for Enter *and* Space, and you still
don't get the form-submit or `:disabled` behavior.

```html
<!-- Bad: reimplementing a button badly. Not keyboard-operable without JS. -->
<div class="btn" role="button" onclick="save()">Save</div>

<!-- Good: everything works, zero JS required for the semantics. -->
<button type="button" onclick="save()">Save</button>
```

> 🟢 **Best practice** — Reach for a native element before a `role`. `<button>`, `<a href>`,
> `<label>`, `<nav>`, `<dialog>`, `<details>`/`<summary>`, and the form controls cover the vast
> majority of "interactive widget" needs and bring keyboard + AT behavior built in. ARIA changes
> only what a screen reader announces — it never adds behavior. A wrong role is worse than no role.

> 🔴 **Advanced / gotcha** — `role` and `aria-*` override the accessibility tree silently, with no
> visual signal. `<ul role="navigation">` destroys the list semantics; `aria-hidden="true"` on a
> focusable element creates a "phantom" control a keyboard reaches but a screen reader can't name.
> **When NOT to use it:** don't add ARIA to a native element that already has the semantics — you can
> only make it worse. Validate real changes with a screen reader (VoiceOver, NVDA), not by reading
> the source.

## Keyboard operability

Every interactive control must be reachable and operable with the keyboard alone — Tab to move,
Enter/Space to activate, arrows within composite widgets. This is WCAG 2.1.1 (Keyboard) and it is
non-negotiable: keyboard-only users, switch users, and most screen-reader users never touch a mouse.

The test is free: put the mouse down and Tab through the page. If you can't reach it, or reaching it
does nothing, it's broken.

- **Use natively focusable elements.** `<a href>`, `<button>`, and form controls are in the tab
  order automatically. A `<div>` or `<span>` is not.
- **`tabindex="0`** adds a custom element to the natural tab order. **`tabindex="-1`** makes an
  element focusable by script only (for focus management), not by Tab.
- **Never use positive `tabindex`** (`tabindex="1"`, `2`…). It rips elements out of DOM order into a
  separate, brittle tab sequence that's near-impossible to keep correct.

> 🔴 **Advanced / gotcha** — Positive `tabindex` is an anti-pattern. It forces *every* focusable
> element on the page to compete in a manual ordering, and one new control breaks the sequence.
> **When NOT to use it:** essentially always — fix tab order by fixing DOM order instead. Reserve
> `tabindex="-1"` for programmatic focus targets (e.g. a heading you move focus to after routing).

## Visible focus: `:focus-visible`, never bare `outline: none`

Removing the focus outline is the most common accessibility regression on the web. Without a visible
focus indicator, a keyboard user has no idea where they are on the page — WCAG 2.4.7 (Focus Visible)
fails and the page becomes unusable without a mouse.

The historical tension: the default outline also appeared on *mouse* click, which designers hated, so
they nuked it globally. `:focus-visible` resolves this — the browser applies it only when it heuristically
decides a focus ring *should* show (keyboard navigation), and not on a plain mouse click of, say, a
button. So you can style a great keyboard ring without it flashing on every click.

```css
/* Bad: obliterates focus for everyone, keyboard users included. */
:focus { outline: none; }

/* Good: suppress the default only when you provide a real replacement. */
:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 2px;
}
```

```preview
<style>
  .demo { display: flex; gap: 12px; font-family: system-ui, sans-serif; padding: 8px; }
  button { padding: 10px 16px; border: 1px solid #94a3b8; border-radius: 8px;
           background: #fff; font-size: 15px; cursor: pointer; }
  /* Click ignores this; press Tab to move focus between the buttons to see the ring. */
  .good:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
  .bad:focus { outline: none; }
</style>
<div class="demo">
  <button class="good">Tab to me (ring)</button>
  <button class="good">Then me (ring)</button>
  <button class="bad">outline:none (no ring — broken)</button>
</div>
```

> 🟢 **Best practice** — Style `:focus-visible`, not `:focus`. It's Baseline Widely available (since
> March 2022), so you can use it without a fallback for modern targets. Make the ring high-contrast
> against *both* the element and the page (`outline` + `outline-offset` beats `box-shadow` because
> outline is never clipped by `overflow: hidden` and ignores border-radius correctly).

> 🟡 **Optimization** — If you must support pre-2022 browsers, keep a plain `:focus` outline as a
> base and *upgrade* it: set the ring on `:focus`, then remove it for the mouse case with
> `:focus:not(:focus-visible) { outline: none; }`. **Support caveat:** old engines that lack
> `:focus-visible` also lack `:not(:focus-visible)`, so they keep the always-on outline — which is
> the safe failure. Check caniuse for your support target.

## Focus management

For dynamic UI — modals, route changes in an SPA, revealed panels — focus doesn't move itself. If you
open a dialog and leave focus behind on the trigger, a keyboard user is now tabbing through the page
*behind* the overlay. Two rules: **move focus into** the new context when it opens, and **restore focus**
to the trigger when it closes.

- The native `<dialog>` element with `.showModal()` does this for you: it moves focus in, traps Tab
  inside, closes on Escape, and restores focus on close. Prefer it over a hand-rolled modal.
- For the rest, the `inert` attribute is the clean tool: put `inert` on everything *outside* the active
  region and its entire subtree becomes non-focusable, non-clickable, and hidden from AT. `inert` is
  Baseline Widely available (since April 2023).

```html
<!-- Everything behind the modal is inert: unreachable by Tab and invisible to screen readers. -->
<main inert>…page content…</main>
<div role="dialog" aria-modal="true" aria-labelledby="dlg-title">
  <h2 id="dlg-title">Confirm delete</h2>
  …
</div>
```

> 🟡 **Optimization** — Prefer native `<dialog>` + `.showModal()` over a custom modal; it hands you
> focus trapping, Escape-to-close, and the top layer for free. **When NOT to use it:** if you need a
> non-modal popover or full control over the backdrop/animation you may still hand-roll — then you owe
> the focus trap, Escape handling, and `inert` (or `aria-hidden`) on the background yourself.

## Logical tab order = logical DOM order

Tab order follows the DOM, not the visual layout. Because CSS (Grid `order`, Flexbox `order`,
absolute positioning) can reorder things visually, it's easy to create a page that reads
top-to-bottom but tabs in a scrambled sequence — a WCAG 2.4.3 (Focus Order) failure.

> 🔴 **Advanced / gotcha** — `order` and `flex-direction: row-reverse` change *paint* order but not
> DOM/tab order. Reversing a nav visually with `order` sends keyboard focus in the opposite direction
> from what the eye sees. **When NOT to use it:** don't use CSS ordering to fix content that is in the
> wrong source order — fix the HTML. Reserve visual reordering for cases where source order is already
> the correct reading/focus order.

## Skip links

A keyboard user landing on a page shouldn't have to Tab through 40 nav links to reach the content on
every page. A "skip to main content" link — the first focusable element, visually hidden until focused
— jumps straight to `<main>`. This satisfies WCAG 2.4.1 (Bypass Blocks).

```preview
<style>
  .wrap { font-family: system-ui, sans-serif; position: relative; padding-top: 6px; }
  .skip {
    position: absolute; left: 8px; top: -48px;      /* off-screen by default */
    background: #111827; color: #fff; padding: 10px 14px; border-radius: 8px;
    text-decoration: none; transition: top .15s ease;
  }
  .skip:focus { top: 6px; }                          /* slides into view on focus */
  nav { margin-top: 4px; display: flex; gap: 10px; color: #64748b; font-size: 14px; }
  .hint { margin-top: 10px; color: #64748b; font-size: 13px; }
</style>
<div class="wrap">
  <a class="skip" href="#main">Skip to main content</a>
  <nav>Home · Products · Pricing · Blog · About</nav>
  <p class="hint">Press Tab — the hidden skip link appears first, before the nav.</p>
</div>
```

> 🟢 **Best practice** — Make the skip link the first focusable element in the DOM, hide it with
> *positioning* (not `display:none`, which removes it from the tab order entirely), and reveal it on
> `:focus`. Point it at `<main id="main">` so activating it moves reading position too. One skip link
> per page is enough for most sites.

## Alt text and form labels: the non-negotiable minimum

Two omissions cause a huge share of real-world AT failures: images without `alt` and inputs without
labels.

- **Images:** every `<img>` needs `alt`. Describe the *function/meaning*, not "image of…". A purely
  decorative image gets `alt=""` (empty, not missing) so screen readers skip it. See the
  [Images & Media](media) page for the full decision tree.
- **Form controls:** every input needs a programmatic label — a `<label for>` (best), or
  `aria-label` / `aria-labelledby` when no visible text exists. Placeholder text is **not** a label:
  it vanishes on input and often fails contrast. See the [Forms](forms) page.

```html
<!-- Bad: no label; screen reader announces "edit text, blank". -->
<input type="email" placeholder="Email">

<!-- Good: label is associated, clickable, and always present. -->
<label for="email">Email</label>
<input type="email" id="email" name="email" autocomplete="email">
```

> 🟢 **Best practice** — A visible `<label for>` tied to the input by `id` is the gold standard: it's
> announced by AT *and* it enlarges the click/tap target (clicking the label focuses the field), which
> helps target size too. Use `aria-label` only when there is genuinely no visible text (e.g. an
> icon-only search button).

## Color contrast

Text must have a contrast ratio of at least **4.5:1** against its background (WCAG 1.4.3, Level AA);
large text (≥24px, or ≥18.7px bold) needs **3:1**. Non-text UI — icons, input borders, focus rings,
component boundaries — needs **3:1** (WCAG 1.4.11). Low contrast is the single most common automated-audit
failure on the web.

```preview
<style>
  .row { display: flex; gap: 12px; font-family: system-ui, sans-serif; flex-wrap: wrap; }
  .chip { padding: 14px 16px; border-radius: 8px; width: 150px; font-size: 15px; }
  .bad  { background: #e5e7eb; color: #9ca3af; }   /* ~1.6:1 — fails */
  .good { background: #e5e7eb; color: #1f2937; }   /* ~12:1 — passes */
  .label { display: block; font-size: 12px; margin-top: 6px; opacity: .8; }
</style>
<div class="row">
  <div class="chip bad">Hard to read<span class="label">~1.6:1 — fails AA</span></div>
  <div class="chip good">Easy to read<span class="label">~12:1 — passes AA</span></div>
</div>
```

> 🟢 **Best practice** — Check contrast in your design tokens, not per-component after the fact. Test
> against the *actual* background (including semi-transparent overlays and hover states), and remember
> disabled controls are exempt but still shouldn't rely on color alone. Never encode meaning in color
> only (WCAG 1.4.1) — pair red/green with an icon, text, or shape.

> 🟡 **Optimization** — Modern CSS can help you *hit* contrast targets programmatically:
> perceptually-uniform `oklch()` lightness and `color-mix()` make it easier to build tonal ramps that
> stay legible. **Support caveat:** those are Baseline 2023 — see the [Modern Color](color) page — and
> they help you *pick* colors but never *verify* the ratio; always measure the final pair.

## Respect `prefers-reduced-motion`

Large motion — parallax, big slides, spinners, autoplaying transforms — can trigger nausea, dizziness,
and migraines in users with vestibular disorders (WCAG 2.3.3). The OS "reduce motion" setting exposes
this via a media query. Honor it: cut or shrink non-essential motion.

```css
/* Design with motion, then remove it for those who ask. */
.card { transition: transform .3s ease; }
.card:hover { transform: translateY(-6px); }

@media (prefers-reduced-motion: reduce) {
  .card { transition: none; }
  .card:hover { transform: none; }
}
```

> 🟡 **Optimization** — A blunt global guard —
> `@media (prefers-reduced-motion: reduce) { *, ::before, ::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } }`
> — is a pragmatic safety net in a reset. **When NOT to use it:** it also kills *functional* motion
> (a loading spinner, a progress bar, a state transition that communicates meaning). "Reduce" means
> reduce, not "remove everything" — prefer replacing big movement with a fade over deleting all
> feedback. `prefers-reduced-motion` is Baseline Widely available (since January 2020).

## Announce dynamic changes with `aria-live`

When content updates without a page reload — a form error appears, a toast fires, a cart count
changes, search results load — a sighted user sees it but a screen-reader user hears nothing unless
you tell AT to announce it. An `aria-live` region does that.

- `aria-live="polite"` — announce when the user is idle (status messages, "3 results found"). Use
  this by default; `role="status"` is the built-in equivalent.
- `aria-live="assertive"` — interrupt immediately (critical errors only). `role="alert"` is the
  equivalent. Overuse is hostile — it barges over whatever the user was reading.

```html
<!-- The container is in the DOM at page load, empty. Injecting text later gets announced. -->
<div role="status" aria-live="polite">
  <!-- JS sets: "Settings saved." -->
</div>
```

> 🔴 **Advanced / gotcha** — The live region must already exist in the DOM *before* you put content
> in it; AT watches it for mutations. Injecting a *whole* `aria-live` element and its text in one shot
> is frequently missed. **When NOT to use it:** don't make large or frequently-changing regions live
> (a whole results table set to `assertive` is a nightmare), and never put static content in one. Keep
> live regions small and targeted.

## Target size (WCAG 2.2)

New in WCAG 2.2 (2023): **Success Criterion 2.5.8, Target Size (Minimum), Level AA** — interactive
targets should be at least **24×24 CSS pixels**, so users with motor impairments or on touchscreens
can hit them. Tiny icon buttons, cramped pagination, and dense toolbar controls are the usual
offenders.

Exceptions matter: the rule is satisfied if targets have enough **spacing** (a 24px circle centered
on each doesn't overlap its neighbors), if an **equivalent** larger control exists elsewhere, for
**inline** links inside a sentence, for **user-agent** default controls, and where a specific size is
**essential**. (AAA-level 2.5.5 asks for a stronger 44×44px.)

```preview
<style>
  .bar { display: flex; align-items: center; gap: 6px; font-family: system-ui, sans-serif;
         flex-wrap: wrap; }
  button { border: 1px solid #94a3b8; background: #fff; border-radius: 6px; cursor: pointer; }
  .tiny { width: 16px; height: 16px; padding: 0; font-size: 10px; }       /* fails 2.5.8 */
  .ok   { min-width: 24px; min-height: 24px; padding: 4px; font-size: 13px; } /* passes */
  .cap  { width: 100%; font-size: 12px; color: #64748b; }
</style>
<div class="bar">
  <span class="cap">Too small — 16px (fails):</span>
  <button class="tiny">×</button><button class="tiny">＋</button><button class="tiny">✎</button>
  <span class="cap">At least 24px (passes):</span>
  <button class="ok">×</button><button class="ok">＋</button><button class="ok">✎</button>
</div>
```

> 🟢 **Best practice** — Give interactive controls `min-height`/`min-width` of at least 24px (44px is
> a friendlier touch default). You can keep a small *visual* icon and enlarge the *hit area* with
> padding or a transparent `::before` overlay — target size is about the clickable region, not the
> glyph.

## Enhance validation feedback with `:user-valid`

The old `:valid`/`:invalid` pseudo-classes match from page load, so a required empty field is styled
"invalid" in angry red before the user has typed a single character. `:user-valid` and
`:user-invalid` only match *after* the user has interacted — the correct UX for inline validation.

```preview
<style>
  form { font-family: system-ui, sans-serif; max-width: 280px; }
  label { display: block; font-size: 13px; margin-bottom: 4px; }
  input { width: 100%; padding: 8px; border: 2px solid #94a3b8; border-radius: 6px; font-size: 14px; }
  input:user-valid   { border-color: #16a34a; }
  input:user-invalid { border-color: #dc2626; }
  .hint { font-size: 12px; color: #64748b; margin-top: 6px; }
</style>
<form>
  <label for="e">Email (type, then click away)</label>
  <input id="e" type="email" required placeholder="you@example.com">
  <p class="hint">Border turns green/red only after you interact — not on load.</p>
</form>
```

> 🟡 **Optimization** — Prefer `:user-invalid` over `:invalid` for inline error styling so you don't
> shout at users before they start. It's Baseline Widely available (since November 2023). **When NOT
> to use it:** color alone isn't enough (WCAG 1.4.1) — pair the border with a text error message tied
> to the field via `aria-describedby`, and check caniuse if you must support older browsers. See the
> [Forms](forms) page for the full validation pattern.

## The 10-minute manual audit

Automated tools (axe, Lighthouse) catch maybe 30–40% of issues. The rest need a human. A fast pass:

| Step | What to do | Catches |
|---|---|---|
| **Tab through** | Keyboard only, no mouse | Unreachable controls, lost focus, bad order |
| **Watch the focus ring** | Is it always visible? | `outline:none` regressions |
| **Zoom to 200%** | Browser zoom (WCAG 1.4.4) | Clipped/overlapping text, broken reflow |
| **Turn on a screen reader** | VoiceOver (⌘F5) / NVDA | Missing labels, wrong roles, silent updates |
| **Unplug color** | Grayscale the page | Meaning encoded in color alone |
| **Run axe DevTools** | Automated scan | Contrast, missing alt, ARIA misuse |

> 🟢 **Best practice** — Do the keyboard-and-screen-reader pass on real assistive tech before you
> ship, not just the automated scan. The 60% that tools miss — logical focus order, sensible
> announcements, meaningful alt text, operable custom widgets — is exactly the part that decides
> whether the page is actually usable.

## Sources

- [MDN: `:focus-visible`](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible) — Baseline Widely available (March 2022)
- [MDN: `:user-valid`](https://developer.mozilla.org/en-US/docs/Web/CSS/:user-valid) — Baseline Widely available (November 2023)
- [MDN: `prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) — Baseline Widely available (January 2020)
- [MDN: `inert`](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/inert) — Baseline Widely available (April 2023)
- [W3C: WCAG 2.2 Understanding 2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- [W3C: WAI-ARIA Authoring Practices — Read Me First (first rule of ARIA)](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/)
- [MDN: ARIA](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA)
- [MDN: `aria-live`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-live)
- [W3C: WCAG 2.2 Understanding 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [MDN: `<dialog>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog)
- [web.dev: Accessibility](https://web.dev/learn/accessibility/)
