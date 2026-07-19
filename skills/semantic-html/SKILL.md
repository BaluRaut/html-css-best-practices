---
name: semantic-html
description: "Use when writing HTML markup: choosing the semantic element (header/nav/main/article/section/aside/footer, lists, button vs div), document outline, and landmarks. The highest-leverage accessibility and SEO decision, made at author time."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/semantic-html
---

# Semantic HTML

The browser, search engines, and every assistive technology read your markup to figure out what
things *are*. A `<div>` says nothing. A `<button>`, `<nav>`, or `<article>` says exactly what it is —
and browsers hand you keyboard support, focus, roles, and landmark navigation for free. Semantic HTML
is the cheapest accessibility and maintainability win available: pick the element that means it.

The rule underneath every section below: **use the element whose meaning matches the content.** Reach
for `<div>`/`<span>` only when there is genuinely no meaning to convey — a pure styling hook.

## The document skeleton: landmarks

Screen-reader users don't read top-to-bottom; they jump between *landmarks*. Sectioning and landmark
elements (`<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`) generate an accessibility tree that
lets a user say "skip to main content" or "list all navigation regions." Wrap everything in `<div>`s
and none of that exists.

```html
<!-- Bad: a wall of divs. Zero landmarks, zero meaning. -->
<div class="header">…</div>
<div class="nav">…</div>
<div class="content">…</div>
<div class="footer">…</div>
```

```html
<!-- Good: real landmarks. Assistive tech can enumerate and jump between them. -->
<header>…</header>
<nav aria-label="Primary">…</nav>
<main>…</main>
<footer>…</footer>
```

Here is a minimal page shape rendered live — the borders show the regions a landmark map would expose:

```preview
<style>
  .page { font: 14px/1.4 system-ui, sans-serif; color:#0f172a; }
  .page > * { padding:10px 12px; border-radius:6px; margin-bottom:6px; }
  header { background:#dbeafe; }
  nav { background:#ede9fe; }
  main { background:#dcfce7; display:grid; grid-template-columns:2fr 1fr; gap:6px; }
  main > article, main > aside { background:rgba(255,255,255,.7); padding:8px; border-radius:5px; }
  footer { background:#fee2e2; }
  .tag { font-size:11px; font-weight:700; letter-spacing:.05em; opacity:.6; text-transform:uppercase; }
</style>
<div class="page">
  <header><span class="tag">header</span> — site title, logo</header>
  <nav><span class="tag">nav</span> — Home · Docs · About</nav>
  <main>
    <article><span class="tag">article + main</span><p>Primary content.</p></article>
    <aside><span class="tag">aside</span><p>Related links.</p></aside>
  </main>
  <footer><span class="tag">footer</span> — © 2026 · contact</footer>
</div>
```

> 🟢 **Best practice** — Every page gets exactly one `<main>` for its primary content, and it should
> not be nested inside `<article>`/`<aside>`/`<nav>`/`<header>`/`<footer>`. `<main>` is the target of
> the browser's built-in "skip to content" behavior and the screen-reader main-landmark jump.

> 🟡 **Optimization** — Label repeated landmarks so they're distinguishable. Two `<nav>`s ("Primary",
> "Footer") or two `<aside>`s should each carry `aria-label` (or `aria-labelledby`). A single `<nav>`
> needs no label — "navigation" is already announced. **When NOT:** don't add `aria-label` to a lone
> landmark or one already named by a visible heading via `aria-labelledby`; you'd just create noise.

### header/footer are contextual

`<header>` and `<footer>` aren't only page-level. Inside `<article>` or `<section>` they mean *that
section's* header/footer (byline, publish date, tags). Only a `<header>`/`<footer>` that is a direct
child of `<body>` (not nested in another sectioning element) becomes the `banner` / `contentinfo`
page landmark.

## Sections and the heading outline

Use `<section>` for a thematic grouping that would earn a heading in a table of contents. Use
`<article>` for a self-contained, independently distributable unit — a blog post, a comment, a product
card, a forum reply. If you could syndicate it in a feed and it would still make sense, it's an
`<article>`.

Headings `<h1>`–`<h6>` are how the *real* outline is built. Assistive tech lets users list all
headings and jump by level — [WebAIM surveys](https://webaim.org/projects/screenreadersurvey10/) put
heading navigation among the most-used screen-reader features. So the nesting has to be truthful:
don't skip levels (an `<h2>` followed by an `<h4>`), and don't pick a heading level for its font size —
that's what CSS is for.

```html
<!-- Bad: heading level chosen for visual size, and a skipped level. -->
<h1>Blog</h1>
<h4>Because I want small text here</h4>   <!-- jumps h1 → h4 -->
```

```html
<!-- Good: levels reflect structure; style the size in CSS. -->
<h1>Blog</h1>
<section>
  <h2>2026 posts</h2>
  <h3>Semantic HTML</h3>
</section>
```

> 🔴 **Advanced / gotcha** — The HTML5 "document outline algorithm" (where each `<section>` would
> reset heading levels, so nested `<h1>`s auto-demote) **was never implemented by any browser or
> screen reader, and has been removed from the HTML spec.** Nested `<h1>`s are all announced as
> level 1. **Do not** use multiple `<h1>`s hoping they'll auto-rank. Use one `<h1>` per page describing
> the whole page, and pick `<h2>`–`<h6>` explicitly by real depth.

> 🟡 **Optimization** — `<hgroup>` groups a heading with a tagline/subtitle `<p>`, keeping the subtitle
> out of the heading text the outline exposes. It's widely supported, but its semantics were redefined
> over the years. **When NOT:** if you just need a styled subtitle, a plain `<p>` after the heading is
> simpler and unambiguous — reach for `<hgroup>` only when you specifically want the subtitle bound to
> the heading without polluting the accessible heading name.

## The big one: `<button>` vs `<div onclick>`

This is the most common and most damaging semantic mistake. A `<div>` (or `<span>`, or an `<a>` with
no `href`) wired to a click handler *looks* clickable but is invisible to the keyboard and to assistive
tech. A real `<button>` gives you, for free:

- **Keyboard focus** — it's in the tab order; a `<div>` is not (without `tabindex="0"`).
- **Activation on Enter *and* Space**, with the correct key semantics.
- **The `button` role**, announced as a button, plus disabled/pressed states.
- **A focus ring**, so keyboard users can see where they are.

To fake all of that on a `<div>` you'd need `role="button"`, `tabindex="0"`, a keydown handler for
Enter and Space, `aria-disabled`, and a visible focus style — reimplementing, badly, what the platform
already ships.

```html
<!-- Bad: not focusable, not keyboard-operable, not announced as a button. -->
<div class="btn" onclick="save()">Save</div>
```

```html
<!-- Good: focusable, Enter/Space work, announced as "Save, button". -->
<button type="button" onclick="save()">Save</button>
```

The demo below renders a real `<button>` beside a `<div>` styled to look identical. **Tab into the
frame** (or click each): the button takes a visible focus ring and sits in the tab order; the div is
skipped entirely by the keyboard.

```preview
<style>
  .row { display:flex; gap:14px; align-items:center; padding:18px; font:14px system-ui,sans-serif; }
  .btn {
    padding:9px 16px; border-radius:8px; border:none; font:inherit; font-weight:600;
    background:#2563eb; color:#fff; cursor:pointer;
  }
  .btn:focus-visible { outline:3px solid #f59e0b; outline-offset:2px; }
  .fake { /* a div dressed as a button — no focus, no tab stop */
    padding:9px 16px; border-radius:8px; background:#94a3b8; color:#fff;
    font-weight:600; cursor:pointer; user-select:none;
  }
  .note { font-size:12px; color:#475569; padding:0 18px 14px; }
</style>
<div class="row">
  <button type="button" class="btn">Real &lt;button&gt;</button>
  <div class="fake">Fake &lt;div&gt;</div>
</div>
<p class="note">Tab through this frame: only the real button gets a focus ring.</p>
```

> 🟢 **Best practice** — If it navigates to a URL, use `<a href>`. If it performs an action (submit,
> open a menu, toggle), use `<button>`. Never a `<div>`/`<span>` with a click handler for either.
> Always set `type` on a button inside a `<form>` — the default is `type="submit"`, which will submit
> the form when you meant an in-page action.

> 🔴 **Advanced / gotcha** — An `<a>` with no `href` is not a link: it's not focusable and gets no
> `link` role. If you find yourself writing `<a onclick>` with no `href`, you wanted a `<button>`.
> **Caveat:** `role="button"` + `tabindex="0"` on a `<div>` is a last resort for markup you truly can't
> refactor — and you still owe it a keydown handler and focus styles, so just use the right element.

See the [accessibility](/accessibility) page for focus management, `:focus-visible`, ARIA, and the
full "when you must fake a control" checklist.

## Lists: ul, ol, dl

Any repeated set of items is a list — nav links, tags, cards, steps. Marking it up as a list tells
screen readers "list of 6 items," lets users jump item-to-item, and communicates order (`<ol>`) when
order matters. A pile of `<div>`s conveys none of that.

- `<ul>` — unordered set (nav items, tags, a feed of cards).
- `<ol>` — order is meaningful (steps, rankings, breadcrumbs).
- `<dl>` — name/value pairs (a glossary, key/value metadata, FAQ term→definition).

```html
<!-- Bad: a "list" the machine can't see. -->
<div class="menu">
  <div class="item">Home</div>
  <div class="item">Docs</div>
</div>
```

```html
<!-- Good: nav + list; announced as "list, 2 items". -->
<nav aria-label="Primary">
  <ul>
    <li><a href="/">Home</a></li>
    <li><a href="/docs">Docs</a></li>
  </ul>
</nav>
```

> 🟡 **Optimization** — `list-style:none` (or a flex/grid layout) on a `<ul>` visually strips the
> bullets but keeps the list *semantics* in every browser — except Safari/WebKit, which drops the
> `list` role when `list-style:none` is applied. If a styled list must announce as a list in VoiceOver,
> add `role="list"` back onto the `<ul>`. **When NOT:** don't sprinkle `role="list"` on every list
> reflexively; add it only where the list role is meaningful and you've removed the markers.

## figure, time, address — the small semantic wins

These carry meaning that plain text throws away:

- `<figure>` + `<figcaption>` — an image, diagram, or code block *with* a caption programmatically
  tied to it. The caption is associated with the content, not just floating text nearby.
- `<time datetime="…">` — a machine-readable date/time. `<time datetime="2026-07-19">last Saturday</time>`
  lets tools parse the real date behind human phrasing.
- `<address>` — contact info for the nearest `<article>` or the page author. Not for arbitrary postal
  addresses — only authorship/contact.

```preview
<style>
  figure { margin:0; max-width:320px; font:14px system-ui,sans-serif; }
  figure .art { height:70px; border-radius:8px;
    background:repeating-linear-gradient(45deg,#c4b5fd 0 12px,#a78bfa 12px 24px); }
  figcaption { margin-top:6px; font-size:12px; color:#475569; font-style:italic; }
</style>
<figure>
  <div class="art" role="img" aria-label="Diagonal purple stripe pattern"></div>
  <figcaption>Fig 1. A figure caption is bound to its content, not just adjacent text.</figcaption>
</figure>
```

## Search regions: `<search>`

For a site or in-page search/filter form, wrap the controls in `<search>`. It carries the implicit
`search` landmark role, so you no longer need `role="search"` on the `<form>`.

```html
<search>
  <form action="/find">
    <label for="q">Search docs</label>
    <input id="q" type="search" name="q">
    <button type="submit">Go</button>
  </form>
</search>
```

> 🟡 **Optimization** — `<search>` is **Baseline (widely available since October 2023)** — Chrome/Edge
> 118, Safari 17, Firefox 118. Above that support line it's a clean replacement for `role="search"`.
> **When NOT:** if your support target includes browsers older than late-2023, keep `role="search"` on
> the `<form>` (or add it as belt-and-braces) — check caniuse for your target. `<search>` marks the
> search *controls*, never the results list.

## When a `<div>` or `<span>` IS the right call

Semantics is about meaning, not about banning generics. `<div>` (block) and `<span>` (inline) are the
*correct* elements when the box exists purely to group or style, with no meaning to announce:

- A flex/grid wrapper that only exists for layout: `<div class="grid">`.
- An inline styling hook around a few words: `<span class="badge">New</span>`.
- A positioning/transform container, an overlay, a spacer.

```html
<!-- Correct: this element means nothing; it's a layout container. -->
<div class="card-grid">
  <article class="card">…</article>
  <article class="card">…</article>
</div>
```

The test: *would a screen-reader user lose anything if this element vanished from the accessibility
tree?* If no — it's presentational — `<div>`/`<span>` is right. If yes — it's a region, a control, a
list, a heading — use the element that means it.

> 🟢 **Best practice** — Don't add ARIA to reproduce something a native element already gives you.
> "No ARIA is better than bad ARIA." A `<button>` beats `<div role="button" tabindex="0">` every time;
> a `<nav>` beats `<div role="navigation">`. Reach for ARIA only to fill genuine gaps native HTML can't.

## Quick reference

| Content | Use | Not |
|---|---|---|
| Site banner / logo area | `<header>` | `<div class="header">` |
| Primary navigation | `<nav>` + `<ul>` | `<div class="menu">` |
| Main page content (one per page) | `<main>` | `<div id="content">` |
| Self-contained, syndicatable unit | `<article>` | `<div class="post">` |
| Thematic group with a heading | `<section>` | `<div class="section">` |
| Tangential / complementary content | `<aside>` | `<div class="sidebar">` |
| Action (submit, toggle, open) | `<button>` | `<div onclick>` |
| Navigation to a URL | `<a href>` | `<span onclick>` |
| Search / filter form region | `<search>` | `<form role="search">`\* |
| Image + caption | `<figure>` / `<figcaption>` | `<div>` + `<p>` |
| A date or time | `<time datetime>` | `<span>` |
| Pure layout / styling hook | `<div>` / `<span>` | (this is correct) |

\* `role="search"` is still a fine fallback below the `<search>` support line.

## Sources

- [MDN: HTML elements reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements)
- [MDN: `<search>` element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/search) — Baseline widely available, October 2023
- [MDN: `<button>` element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button)
- [MDN: `<main>` element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/main)
- [MDN: Heading elements](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/Heading_Elements)
- [MDN Curriculum: Semantic HTML](https://developer.mozilla.org/en-US/curriculum/core/semantic-html/)
- [web.dev: Accessible structure](https://web.dev/learn/accessibility/structure)
- [WHATWG HTML: sections](https://html.spec.whatwg.org/multipage/sections.html) — the document outline algorithm has been removed
- [WebAIM Screen Reader User Survey](https://webaim.org/projects/screenreadersurvey10/) — heading-based navigation usage
- [caniuse: `<search>` element](https://caniuse.com/mdn-html_elements_search)
