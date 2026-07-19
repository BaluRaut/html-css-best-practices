---
name: html-forms
description: "Use when building HTML forms: associating labels with inputs, choosing input types and autocomplete tokens, native constraint validation before JavaScript, fieldset/legend, and the accessibility that makes forms usable by keyboard and screen reader."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/forms
---

# Forms

Forms are where accessibility, UX, and security meet the most sharply — and where the platform gives you the most for free. A correctly built HTML form validates input, summons the right mobile keyboard, autofills from the password manager, and announces errors to a screen reader *before you write a single line of JavaScript*. Most "form libraries" exist to re-implement things the browser already does. Start from the native element and only add JS where the platform genuinely falls short.

This page assumes you know what `<form>`, `<input>`, and `<button>` are. It focuses on the decisions that separate a form that merely renders from one that is accessible, resilient, and pleasant to fill out.

## Every control has a real label

The single most common form bug: a control with no programmatically-associated label. A visual caption sitting next to an input is invisible to a screen reader unless it is *linked*. Placeholders are **not** labels — they vanish on input, fail contrast, and are unreliable to assistive tech.

There are two correct ways to associate a label: `for`/`id`, or wrapping.

```html
<!-- BAD: placeholder pretending to be a label; screen reader announces nothing -->
<input type="text" placeholder="Full name">

<!-- BAD: caption text is adjacent but not associated -->
<span>Full name</span>
<input type="text" id="name">
```

```html
<!-- GOOD: explicit association via for/id (id must be unique on the page) -->
<label for="name">Full name</label>
<input type="text" id="name" name="name">

<!-- GOOD: implicit association by wrapping (no id needed) -->
<label>Full name
  <input type="text" name="name">
</label>
```

> 🟢 **Best practice** — Every `<input>`, `<select>`, and `<textarea>` has an associated `<label>`. This is WCAG 2.2 SC 3.3.2 (Labels or Instructions) and 4.1.2 (Name, Role, Value). A linked label also enlarges the click/tap target — clicking the label focuses the control — which is a free usability win, especially for checkboxes and radios.

An associated label also lets you style the control's *labelled* state. Here a properly-labelled field shows a clear, keyboard-visible focus ring:

```preview
<style>
  .field { font: 16px system-ui, sans-serif; max-width: 320px; }
  .field label { display: block; margin-bottom: 4px; font-weight: 600; color: #334155; }
  .field input {
    width: 100%; box-sizing: border-box; padding: 8px 10px; font: inherit;
    border: 1px solid #94a3b8; border-radius: 6px; background: #fff; color: #0f172a;
  }
  .field input:focus-visible {
    outline: 2px solid #6366f1; outline-offset: 1px; border-color: #6366f1;
  }
</style>
<div class="field">
  <label for="e1">Email address</label>
  <input id="e1" type="email" autocomplete="email" placeholder="you@example.com">
</div>
```

> 🔴 **Advanced / gotcha** — `aria-label` / `aria-labelledby` can name a control when a visible `<label>` is impossible (e.g. an icon-only search field). But a real `<label>` is better wherever you can use one: it adds the click target and survives translation tools that ignore ARIA. Never use `aria-label` to paper over a control you *could* have labelled with visible text — sighted keyboard and low-vision users lose the caption. **When NOT to use it:** any field that has, or could have, visible caption text.

## Pick the right input type

The `type` attribute is the cheapest UX and validation upgrade available. The correct type gives you a tuned on-screen keyboard on mobile, free format validation, and appropriate autofill — all at once.

| Type | Use for | You get |
|------|---------|---------|
| `email` | Email addresses | `@`-key keyboard, syntax validation, `multiple` support |
| `tel` | Phone numbers | Numeric telephone keypad (no format validation — use `pattern`) |
| `url` | Web addresses | URL keyboard, protocol validation |
| `number` | Numeric quantities | Spinner, numeric keyboard, `min`/`max`/`step` |
| `date` / `time` / `datetime-local` | Dates & times | Native date picker, locale formatting |
| `search` | Search queries | Clear (×) button, "Search" enter key |
| `password` | Secrets | Masked input, password-manager integration |

All of these are Baseline and have been for years (`type="email"` interoperable since **July 2015**). Unknown types safely fall back to `type="text"`, so there's no support risk.

> 🟢 **Best practice** — Reach for the specific type before `type="text"`. `type="email"` alone gives you syntax validation and the right keyboard for free. For `number`, remember it rejects non-numeric characters entirely — do **not** use it for things like credit-card numbers, phone numbers, or postal codes that may contain spaces, dashes, or leading zeros; use `type="text"` with `inputmode` + `pattern` there.

### `inputmode` for keyboards without changing semantics

Sometimes you want a numeric keyboard but not the `type="number"` semantics (spinners, value sanitizing). `inputmode` is a pure *hint* to the virtual keyboard that changes nothing about validation or submitted value.

```html
<!-- One-time code: numeric keypad, but preserves leading zeros and exact string -->
<label for="otp">Verification code</label>
<input id="otp" type="text" inputmode="numeric" autocomplete="one-time-code"
       pattern="[0-9]{6}" maxlength="6">
```

> 🟡 **Optimization** — `inputmode` (Baseline widely available since **December 2021**) is a display hint only; it does not constrain input or validate anything. **When NOT to rely on it:** never treat it as validation, and don't set it where the `type` already implies the right keyboard (`type="email"` already summons the `@` keyboard). Values: `numeric`, `decimal`, `tel`, `email`, `url`, `search`, `text`, `none`.

## Autocomplete tokens are not optional

`autocomplete` tokens tell the browser and password manager exactly what a field holds, so autofill is accurate and — for passwords and OTPs — *secure*. This is a genuine security and UX win, not a nicety: correct `current-password` / `new-password` tokens let password managers offer the right credential and generate strong passwords; `one-time-code` enables OS-level SMS-code autofill.

```html
<!-- BAD: generic or disabled autocomplete defeats password managers & autofill -->
<input type="text"     name="e"        autocomplete="off">
<input type="password" name="p">

<!-- GOOD: precise tokens -->
<input type="email"    name="email"    autocomplete="email">
<input type="password" name="password" autocomplete="current-password">
<!-- On a signup form, the new-password token triggers strong-password generation -->
<input type="password" name="new"      autocomplete="new-password">
```

> 🟢 **Best practice** — Add `autocomplete` tokens to every field that maps to known personal data (`name`, `email`, `tel`, `street-address`, `postal-code`, `cc-number`, `one-time-code`, …). This satisfies WCAG 2.2 SC 1.3.5 (Identify Input Purpose) and helps users with motor and cognitive disabilities most. Address and payment tokens are grouped into a single autofill "section" by the browser automatically.

> 🔴 **Advanced / gotcha** — `autocomplete="off"` is widely *ignored* by browsers on login and password fields (they favor password managers on purpose), so it does not do what its name suggests. Reserve `off` for the narrow cases where autofill is genuinely wrong: CAPTCHA answers, one-time tokens you don't want remembered, and search-like fields. **When NOT to use it:** never blanket-apply `autocomplete="off"` to a whole form — you break autofill for the users who need it and gain nothing on the credential fields anyway.

## Native validation before JavaScript

The constraint-validation attributes — `required`, `pattern`, `min`, `max`, `minlength`, `maxlength`, `step` — validate on submit with zero script, show a native error bubble, and block submission. They work even if your JS fails to load. Use them as the baseline; layer JS on top only for cross-field rules (e.g. "passwords match") the platform can't express.

```html
<form>
  <label for="age">Age</label>
  <input id="age" type="number" name="age" required min="18" max="120">

  <label for="zip">ZIP code</label>
  <input id="zip" type="text" name="zip" required
         inputmode="numeric" pattern="[0-9]{5}"
         title="Five digits, e.g. 94103">

  <button>Submit</button>
</form>
```

> 🟢 **Best practice** — Express every constraint you can in HTML attributes first. It's declarative, resilient to JS failure, keyboard/screen-reader accessible, and localized by the browser. Always pair `pattern` with a human-readable `title` — some browsers surface it in the validation message, and it documents intent.

> 🔴 **Advanced / gotcha** — Do **not** add `novalidate` to the `<form>` unless you are fully replacing native validation with your own accessible implementation. `novalidate` silently disables *all* constraint checking (`required`, `pattern`, everything) and is a common cause of "why isn't my required field required." **When NOT to use it:** any form relying on native constraints.

## Style validation with `:user-invalid`, not `:invalid`

The old `:valid` / `:invalid` pseudo-classes match the moment the page loads — so an empty `required` field is `:invalid` and turns red *before the user has typed anything*, which is hostile UX. The newer `:user-valid` / `:user-invalid` pseudo-classes only match **after the user has interacted** with the field (edited it, or attempted submit), which is exactly the timing you want for inline feedback.

Both are **Baseline Widely available** (interoperable across Chrome, Edge, Firefox, and Safari since **November 2023**), so they're safe for most production targets today — check caniuse if you must support browsers older than that.

```css
/* BAD: yells at the user about empty fields on first paint */
input:invalid { border-color: red; }

/* GOOD: feedback only after the user has engaged with the field */
input:user-invalid { border-color: #dc2626; }
input:user-valid   { border-color: #16a34a; }
```

```preview
<style>
  .f { font: 16px system-ui, sans-serif; max-width: 320px; }
  .f label { display: block; margin-bottom: 4px; font-weight: 600; color: #334155; }
  .f input {
    width: 100%; box-sizing: border-box; padding: 8px 10px; font: inherit;
    border: 2px solid #94a3b8; border-radius: 6px; background: #fff; color: #0f172a;
  }
  .f input:user-valid   { border-color: #16a34a; }
  .f input:user-invalid { border-color: #dc2626; background: #fef2f2; }
  .hint { font-size: 13px; color: #64748b; margin-top: 4px; }
</style>
<div class="f">
  <label for="u1">Email — type something, then click away</label>
  <input id="u1" type="email" required placeholder="name@example.com">
  <p class="hint">Border turns red only after you leave an invalid value, green when valid.</p>
</div>
```

> 🟡 **Optimization** — Prefer `:user-invalid` / `:user-valid` over `:invalid` / `:valid` for all *user-facing* styling; it eliminates the "everything is red on load" problem without any JS. **Support caveat:** widely available only since November 2023 — for older targets, either accept `:invalid` or emulate the interaction gate with a JS-toggled class. Note `:user-invalid` also fires on failed submit, so users still get feedback if they submit without touching a field.

## Group related controls with `<fieldset>` and `<legend>`

A set of radio buttons or checkboxes needs a *group* label — the question the options answer. `<fieldset>` groups them and `<legend>` names the group; screen readers announce "Notify me by, Email, radio button, 1 of 3." Without it, each option is announced with no context.

```html
<fieldset>
  <legend>Notify me by</legend>
  <label><input type="radio" name="notify" value="email" checked> Email</label>
  <label><input type="radio" name="notify" value="sms"> SMS</label>
  <label><input type="radio" name="notify" value="push"> Push</label>
</fieldset>
```

```preview
<style>
  fieldset { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px;
             font: 16px system-ui, sans-serif; max-width: 320px; accent-color: #0ea5e9; }
  legend { font-weight: 700; padding: 0 6px; color: #334155; }
  fieldset label { display: flex; gap: 8px; align-items: center; padding: 3px 0; color: #0f172a; }
</style>
<fieldset>
  <legend>Notify me by</legend>
  <label><input type="radio" name="notify" checked> Email</label>
  <label><input type="radio" name="notify"> SMS</label>
  <label><input type="radio" name="notify"> Push</label>
</fieldset>
```

> 🟢 **Best practice** — Wrap every radio group, and any set of related checkboxes, in `<fieldset>`/`<legend>`. Radios sharing a `name` are mutually exclusive; the `<legend>` is the accessible name for that choice. This is the correct structure for "choose one" and "choose many" questions.

> 🟡 **Optimization** — `accent-color` tints native checkboxes, radios, and range/progress controls to your brand without rebuilding them (94%+ global support; core support in Safari since 15.4). It's the low-effort path to on-brand controls that keep all native accessibility and platform behavior. **When NOT to use it:** if you need full visual control (custom shapes, animated checks) it only sets the accent tint — for that you build a custom control, and then you own all the a11y. Treat `accent-color` as progressive enhancement: unsupported browsers just show default controls.

```preview
<style>
  .opts { font: 16px system-ui, sans-serif; accent-color: #7c3aed;
          display: flex; flex-direction: column; gap: 10px; color: #0f172a; }
  .opts label { display: flex; gap: 8px; align-items: center; }
  .opts input { width: 18px; height: 18px; }
</style>
<div class="opts">
  <label><input type="checkbox" checked> Subscribe to updates</label>
  <label><input type="range" min="0" max="100" value="70" style="width:160px"></label>
</div>
```

## Connect error messages with `aria-describedby`

When a field has help text or an error, the control must point to that text with `aria-describedby` so a screen reader reads it *as part of the field*. A red sentence sitting visually below an input is not connected to it otherwise. For live errors, mark the message region so it's announced when it appears.

```html
<label for="pw">Password</label>
<input id="pw" type="password" name="pw" autocomplete="new-password"
       required minlength="12"
       aria-describedby="pw-help pw-err">

<!-- Persistent help: read after the label -->
<p id="pw-help">At least 12 characters.</p>

<!-- Error: empty until you populate it; announced live -->
<p id="pw-err" role="alert"></p>
```

> 🟢 **Best practice** — Link help text and error text to the control with `aria-describedby` (it accepts a space-separated list of ids). Put the *error* message text in an element with `role="alert"` (or `aria-live="assertive"`) so it's announced when it changes. Don't rely on color alone to signal an error — pair red with an icon or the word "Error" (WCAG 1.4.1, Use of Color).

> 🔴 **Advanced / gotcha** — Do not set `aria-describedby` to an id that doesn't exist, and don't toggle the referenced element's `hidden`/removal in a way that leaves a dangling reference — some screen readers announce nothing or an empty description. **When NOT to use it:** if a field's only "description" is its label, skip `aria-describedby` entirely; over-describing is as noisy as under-describing.

## Submission and buttons

- Use `<button type="submit">` (the default `type` inside a form is already `submit`) for the primary action, and `<button type="button">` for anything that must *not* submit. A bare `<button>` inside a form submits it — a frequent surprise on "toggle" or "add row" buttons.
- Keep a real submit button so **Enter-to-submit** works; a form with a single text field submits on Enter only if a submit control exists.
- Set `name` on every field you want in the payload — controls without a `name` are never submitted, regardless of `id`.

> 🟢 **Best practice** — Always set an explicit `type` on `<button>` elements inside forms. `type="button"` for JS-only actions, `type="submit"` for the one that sends the form. The unlabeled default (`submit`) is the cause of countless accidental submissions.

## Quick checklist

- [ ] Every control has an associated `<label>` (`for`/`id` or wrapping) — placeholders don't count.
- [ ] The most specific `type` is used (`email`, `tel`, `url`, `number`, `date`, `search`).
- [ ] `autocomplete` tokens on all personal-data fields; `current-password`/`new-password`/`one-time-code` where relevant.
- [ ] Native constraints (`required`, `pattern`, `min`/`max`, `minlength`) express validation before any JS.
- [ ] User-facing validation styling uses `:user-invalid` / `:user-valid`.
- [ ] Radio/checkbox groups wrapped in `<fieldset>` + `<legend>`.
- [ ] Errors and help linked via `aria-describedby`; errors in a `role="alert"` region; not color-only.
- [ ] Buttons have explicit `type`; every submitted field has a `name`.

## Sources

- [MDN: `:user-invalid`](https://developer.mozilla.org/en-US/docs/Web/CSS/:user-invalid) — Baseline Widely available since November 2023
- [MDN: `:user-valid`](https://developer.mozilla.org/en-US/docs/Web/CSS/:user-valid) — Baseline Widely available since November 2023
- [MDN: `<label>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/label)
- [MDN: HTML `autocomplete` attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/autocomplete)
- [MDN: `inputmode`](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/inputmode) — Baseline Widely available since December 2021
- [MDN: `<input type="email">`](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/email) — Baseline since July 2015
- [MDN: Client-side form validation](https://developer.mozilla.org/en-US/docs/Learn/Forms/Form_validation)
- [MDN: `accent-color`](https://developer.mozilla.org/en-US/docs/Web/CSS/accent-color)
- [caniuse: accent-color](https://caniuse.com/mdn-css_properties_accent-color) — ~94% global support
- [web.dev: Sign-in form best practices](https://web.dev/articles/sign-in-form-best-practices)
- [WCAG 2.2 SC 1.3.5: Identify Input Purpose](https://www.w3.org/WAI/WCAG22/Understanding/identify-input-purpose.html)
