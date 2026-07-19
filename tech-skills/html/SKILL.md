---
name: html
description: "Use for any HTML work — semantic markup, document metadata and the <head>, forms, images and media, accessibility, or tables. A consolidated best-practices reference: the right element for the job, landmarks and heading hierarchy, labelled accessible forms, responsive media, ARIA (and when not to use it), and WCAG 2.2 made practical."
metadata:
  source: https://baluraut.github.io/html-css-best-practices
---

# HTML — Best Practices (consolidated)

A single-file, Baseline-verified HTML reference, consolidated from [baluraut.github.io/html-css-best-practices](https://baluraut.github.io/html-css-best-practices/). Every rule is labelled 🟢 best practice / 🟡 optimization / 🔴 advanced-gotcha, with bad-vs-good examples and browser-support notes. ```preview blocks are live-rendered demos on the site; here they read as code. These are guidelines and trade-offs, not laws.

## Contents

- [Semantic HTML](#semantic-html)
- [Document & Metadata](#document-metadata)
- [Forms](#forms)
- [Images & Media](#images-media)
- [Accessibility](#accessibility)
- [Tables](#tables)

---

## Semantic HTML

The browser, search engines, and every assistive technology read your markup to figure out what
things *are*. A `<div>` says nothing. A `<button>`, `<nav>`, or `<article>` says exactly what it is —
and browsers hand you keyboard support, focus, roles, and landmark navigation for free. Semantic HTML
is the cheapest accessibility and maintainability win available: pick the element that means it.

The rule underneath every section below: **use the element whose meaning matches the content.** Reach
for `<div>`/`<span>` only when there is genuinely no meaning to convey — a pure styling hook.

### The document skeleton: landmarks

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

#### header/footer are contextual

`<header>` and `<footer>` aren't only page-level. Inside `<article>` or `<section>` they mean *that
section's* header/footer (byline, publish date, tags). Only a `<header>`/`<footer>` that is a direct
child of `<body>` (not nested in another sectioning element) becomes the `banner` / `contentinfo`
page landmark.

### Sections and the heading outline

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

### The big one: `<button>` vs `<div onclick>`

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

### Lists: ul, ol, dl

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

### figure, time, address — the small semantic wins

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

### Search regions: `<search>`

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

### When a `<div>` or `<span>` IS the right call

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

### Quick reference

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

### Sources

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

---

## Document & Metadata

The `<head>` is invisible, so it rots. But it decides how the browser renders your bytes, how your
link looks when someone pastes it into Slack, and what a screen reader announces. Get the first three
tags right and everything downstream behaves; get them wrong and you ship mojibake, broken zoom, and
blank social previews. This page is the minimal, current `<head>` — mostly code, because that's the job.

### The order matters: charset first

The browser starts parsing bytes before it knows the encoding. If it hits non-ASCII content before it
sees `<meta charset>`, it may re-decode the stream — wasted work, or worse, garbled text. The spec
requires the charset declaration to appear within the **first 1024 bytes** of the document, so it goes
first, before `<title>` (a title with an accented character could otherwise push it past the limit).

```html
<!-- Bad: title before charset; an accented char in <title> is decoded wrong -->
<head>
  <title>Café Ambiance</title>
  <meta charset="utf-8">
</head>
```

```html
<!-- Good: charset is the very first thing in <head> -->
<head>
  <meta charset="utf-8">
  <title>Café Ambiance</title>
</head>
```

> 🟢 **Best practice** — Make `<meta charset="utf-8">` the first child of `<head>`, and serve UTF-8.
> `utf-8` is the only valid encoding for the modern web (HTML spec mandates it); lowercase, no
> `text/html` `http-equiv` form needed. This is universally supported and has no caveat.

### The viewport meta: required for mobile, sharp edge on zoom

Without a viewport meta, mobile browsers assume a ~980px desktop canvas and shrink it to fit, so your
responsive CSS never triggers and text is tiny. The viewport meta tells the browser "one CSS pixel =
one device-independent pixel," which is what makes `width: 100%` and media queries mean what you think.

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

That is the whole recommendation for 99% of pages. `width=device-width` matches the layout viewport to
the device; `initial-scale=1` sets the starting zoom. Don't add more unless you have a specific reason
(`viewport-fit=cover` for notched-device edge-to-edge layouts is the main legitimate extra).

> 🟢 **Best practice** — Ship exactly `width=device-width, initial-scale=1`. Put it early in `<head>`
> so layout is known before first paint. It's supported everywhere and carries no downside.

#### The gotcha: `user-scalable=no` breaks accessibility

The tempting-but-wrong move is to lock zoom so your carefully-tuned layout can't be "messed up":

```html
<!-- Bad: this is a WCAG failure -->
<meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no, maximum-scale=1">
```

Pinch-to-zoom is how low-vision users read. Disabling it fails **WCAG 2.2 SC 1.4.4 (Resize Text)**,
which requires content to scale to at least 200% without loss of function. Your layout should survive
zoom anyway — that's what responsive CSS is for.

> 🔴 **Advanced / gotcha** — `user-scalable=no` (and `maximum-scale` below ~2) blocks pinch-zoom and
> is an accessibility failure. iOS Safari has **ignored these since iOS 10** to protect users, but
> Android Chrome still honors them — so the only effect is breaking zoom for the users who need it most.
> **When NOT to use it:** essentially never on a content page. The one defensible case is a full-screen
> canvas/map app that implements its own pinch-gesture zoom, and even then prefer `touch-action` over
> disabling the browser's zoom globally.

### Title and description: the SEO/sharing baseline

`<title>` is the tab label, the bookmark name, the top blue line in search results, and the default
link-preview headline. `<meta name="description">` is the gray snippet under it — not a ranking factor,
but it's your ad copy for the click.

```html
<title>Refund policy — Acme Store</title>
<meta name="description" content="How to return an item, refund timelines, and who to contact. Free returns within 30 days.">
```

> 🟢 **Best practice** — Give every page a unique, human-first `<title>` (~50–60 chars before search
> engines truncate) and a unique `description` (~150–160 chars). Front-load the distinctive words;
> put the site name last. Duplicate titles across pages are the single most common metadata bug.

### Link previews: Open Graph + Twitter Card

When someone shares your URL, Slack/Discord/iMessage/LinkedIn/Facebook read **Open Graph** tags;
X reads **Twitter Card** tags (falling back to OG). There is no HTML standard here — it's a de-facto
protocol, so you copy the incantation. The four OG tags that matter are `title`, `description`,
`image`, and `url`; `twitter:card` picks the layout.

```html
<!-- Open Graph (Slack, Facebook, LinkedIn, iMessage, Discord…) -->
<meta property="og:title" content="Refund policy — Acme Store">
<meta property="og:description" content="Free returns within 30 days.">
<meta property="og:image" content="https://acme.example/og/refunds.png">
<meta property="og:url" content="https://acme.example/refunds">
<meta property="og:type" content="website">

<!-- Twitter/X: large image card, reuses OG where it can -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://acme.example/og/refunds.png">
```

The visual payoff — that's what a scraper turns those tags into:

```preview
<style>
  .og { max-width: 340px; border: 1px solid #cbd5e1; border-radius: 12px;
        overflow: hidden; font-family: system-ui, sans-serif; background: #fff; }
  .og-img { height: 118px; background: linear-gradient(135deg,#6366f1,#a855f7);
            display: grid; place-items: center; color: #fff; font-weight: 700; letter-spacing: .04em; }
  .og-body { padding: 10px 12px; }
  .og-host { font-size: 11px; text-transform: uppercase; color: #64748b; letter-spacing: .05em; }
  .og-title { font-size: 15px; font-weight: 600; color: #0f172a; margin: 2px 0 3px; }
  .og-desc { font-size: 12px; color: #475569; line-height: 1.4; }
</style>
<div class="og">
  <div class="og-img">1200 × 630</div>
  <div class="og-body">
    <div class="og-host">acme.example</div>
    <div class="og-title">Refund policy — Acme Store</div>
    <div class="og-desc">Free returns within 30 days.</div>
  </div>
</div>
```

> 🟡 **Optimization** — Add OG/Twitter tags to shareable pages. The cost is real: `og:image` should be
> **1200×630** (1.91:1) with an **absolute** HTTPS URL — relative URLs and missing dimensions are the
> top reasons previews render blank. Scrapers cache aggressively, so validate with each platform's
> debugger and expect stale previews after edits. **When NOT to use it:** internal tools, auth-gated
> app screens, and `noindex` pages nobody shares — it's dead metadata to maintain there.

### Favicons: the modern minimal set

The favicon story used to mean 20+ files. It has consolidated: vendors moved to the W3C web manifest
and standard SVG, so `browserconfig.xml`, mstile images, and Safari pinned-tab SVGs are obsolete.
Three references cover essentially everything:

```html
<!-- 1. SVG: crisp at any DPI, can adapt to dark mode; modern browsers prefer it -->
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<!-- 2. ICO fallback (16/32/48 inside one file) for older engines; served at /favicon.ico too -->
<link rel="icon" href="/favicon.ico" sizes="32x32">
<!-- 3. iOS home-screen icon: 180×180 PNG, opaque background, ~10% padding -->
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
```

When several `rel="icon"` links match, the browser uses `type`/`sizes` to choose and — per spec — the
**last** equally-suitable one wins, so order the ICO fallback before the SVG if you want SVG to take
precedence in engines that support both.

> 🟡 **Optimization** — Prefer an SVG favicon; it's one scalable file and can flip colors with an
> embedded `@media (prefers-color-scheme: dark)`. **Support caveat:** SVG favicons are Chrome 80+,
> Firefox 41+, Edge 79+, **Safari 16+** — so keep the `favicon.ico` fallback for older Safari and
> legacy engines. `apple-touch-icon` is non-standard but still the only way iOS Safari picks a
> home-screen icon, so keep it even though it's Apple-specific. **When NOT to use SVG-only:** if your
> support target includes Safari 15 or older, don't drop the ICO.

### `theme-color`: nice, not universal

`theme-color` tints the browser UI (mobile address bar, some PWA chrome) to match your brand, and it
accepts a `media` attribute so it can differ per color scheme.

```html
<meta name="theme-color" content="#0f172a" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
```

> 🟡 **Optimization** — `theme-color` is **not Baseline** (per MDN): it works in Chrome/Android and
> iOS/iPadOS Safari, but **desktop Safari and Firefox ignore it**. Treat it as pure enhancement.
> **When NOT to use it:** don't rely on it for anything functional (e.g., don't assume the address bar
> matches your header) — it's cosmetic and absent on major browsers. Check caniuse for your target.

### `lang` and `canonical`: two one-liners that matter

`lang` on `<html>` tells screen readers which voice/pronunciation to use, enables correct hyphenation
and `:lang()` styling, and drives translation offers. `<link rel="canonical">` tells search engines
which URL is authoritative when the same content is reachable via multiple paths (tracking params,
`www`/apex, trailing slashes), consolidating ranking signals onto one.

```html
<html lang="en">
  <head>
    <link rel="canonical" href="https://acme.example/refunds">
```

The `lang` attribute isn't just for assistive tech — the CSS `:lang()` selector and `quotes` property
key off it, so the *same* markup renders locale-correct punctuation:

```preview
<style>
  p { font: 16px/1.6 system-ui, sans-serif; margin: 6px 0; }
  :lang(en) q { quotes: '“' '”'; }
  :lang(fr) q { quotes: '«\00a0' '\00a0»'; }
  :lang(de) q { quotes: '„' '“'; }
  .row { padding: 4px 10px; border-left: 3px solid #6366f1; }
</style>
<div class="row" lang="en"><p><q>The browser picks the quotes.</q> — lang="en"</p></div>
<div class="row" lang="fr"><p><q>The browser picks the quotes.</q> — lang="fr"</p></div>
<div class="row" lang="de"><p><q>The browser picks the quotes.</q> — lang="de"</p></div>
```

> 🟢 **Best practice** — Always set `lang` on `<html>` (use a valid BCP 47 tag: `en`, `en-GB`,
> `pt-BR`). It's the highest-value, lowest-effort a11y win in the whole `<head>`. Add `lang` on inline
> elements when the language changes mid-page.

> 🟡 **Optimization** — Add a self-referencing `rel="canonical"` on indexable pages to collapse
> duplicate URLs. **When NOT to use it:** don't point canonical at a *different* page's URL unless the
> content truly is a duplicate — a wrong canonical tells Google to drop *this* page from the index,
> which is a self-inflicted deindexing. Leave it off paginated series and truly distinct pages.

### A complete, current `<head>`

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">

  <title>Refund policy — Acme Store</title>
  <meta name="description" content="Free returns within 30 days; refund timelines and contacts.">
  <link rel="canonical" href="https://acme.example/refunds">

  <!-- Favicons: SVG + ICO fallback + iOS -->
  <link rel="icon" href="/favicon.ico" sizes="32x32">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">

  <!-- Link previews -->
  <meta property="og:title" content="Refund policy — Acme Store">
  <meta property="og:description" content="Free returns within 30 days.">
  <meta property="og:image" content="https://acme.example/og/refunds.png">
  <meta property="og:url" content="https://acme.example/refunds">
  <meta property="og:type" content="website">
  <meta name="twitter:card" content="summary_large_image">

  <!-- Cosmetic UI tint (enhancement only) -->
  <meta name="theme-color" content="#0f172a" media="(prefers-color-scheme: dark)">
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
</head>
```

### Quick reference

| Tag | Purpose | Support |
| --- | --- | --- |
| `<meta charset="utf-8">` | Text decoding; must be in first 1024 bytes | Universal |
| `<meta name="viewport" …>` | Mobile layout scale | Universal |
| `user-scalable=no` | Blocks zoom — **avoid** | WCAG failure; iOS ignores it |
| `<title>` / `description` | Tab, search result, preview headline | Universal |
| Open Graph / Twitter Card | Link previews | De-facto (scraper-dependent) |
| SVG favicon | Scalable, dark-mode-aware icon | Chrome/FF/Edge; **Safari 16+** |
| `apple-touch-icon` | iOS home-screen icon | iOS Safari only (non-standard) |
| `theme-color` | Browser UI tint | **Not Baseline** (no desktop Safari/Firefox) |
| `lang` on `<html>` | a11y, hyphenation, `:lang()` | Universal |
| `rel="canonical"` | Duplicate-URL consolidation | Search engines |

### Sources

- [MDN: Viewport meta element](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Viewport_meta_element)
- [MDN: `<meta name="theme-color">`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/theme-color)
- [MDN: `<link>` rel=icon / apple-touch-icon](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/link)
- [MDN: `<meta charset>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta#charset)
- [MDN: The `lang` attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/lang)
- [WCAG 2.2 SC 1.4.4 Resize Text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)
- [The Open Graph protocol](https://ogp.me/)
- [X: Cards markup reference](https://developer.x.com/en/docs/twitter-for-websites/cards/overview/markup)
- [Evil Martians: How to Favicon](https://evilmartians.com/chronicles/how-to-favicon-in-2021-six-files-that-fit-most-needs)

---

## Forms

Forms are where accessibility, UX, and security meet the most sharply — and where the platform gives you the most for free. A correctly built HTML form validates input, summons the right mobile keyboard, autofills from the password manager, and announces errors to a screen reader *before you write a single line of JavaScript*. Most "form libraries" exist to re-implement things the browser already does. Start from the native element and only add JS where the platform genuinely falls short.

This page assumes you know what `<form>`, `<input>`, and `<button>` are. It focuses on the decisions that separate a form that merely renders from one that is accessible, resilient, and pleasant to fill out.

### Every control has a real label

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

### Pick the right input type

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

#### `inputmode` for keyboards without changing semantics

Sometimes you want a numeric keyboard but not the `type="number"` semantics (spinners, value sanitizing). `inputmode` is a pure *hint* to the virtual keyboard that changes nothing about validation or submitted value.

```html
<!-- One-time code: numeric keypad, but preserves leading zeros and exact string -->
<label for="otp">Verification code</label>
<input id="otp" type="text" inputmode="numeric" autocomplete="one-time-code"
       pattern="[0-9]{6}" maxlength="6">
```

> 🟡 **Optimization** — `inputmode` (Baseline widely available since **December 2021**) is a display hint only; it does not constrain input or validate anything. **When NOT to rely on it:** never treat it as validation, and don't set it where the `type` already implies the right keyboard (`type="email"` already summons the `@` keyboard). Values: `numeric`, `decimal`, `tel`, `email`, `url`, `search`, `text`, `none`.

### Autocomplete tokens are not optional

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

### Native validation before JavaScript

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

### Style validation with `:user-invalid`, not `:invalid`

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

### Group related controls with `<fieldset>` and `<legend>`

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

### Connect error messages with `aria-describedby`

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

### Submission and buttons

- Use `<button type="submit">` (the default `type` inside a form is already `submit`) for the primary action, and `<button type="button">` for anything that must *not* submit. A bare `<button>` inside a form submits it — a frequent surprise on "toggle" or "add row" buttons.
- Keep a real submit button so **Enter-to-submit** works; a form with a single text field submits on Enter only if a submit control exists.
- Set `name` on every field you want in the payload — controls without a `name` are never submitted, regardless of `id`.

> 🟢 **Best practice** — Always set an explicit `type` on `<button>` elements inside forms. `type="button"` for JS-only actions, `type="submit"` for the one that sends the form. The unlabeled default (`submit`) is the cause of countless accidental submissions.

### Quick checklist

- [ ] Every control has an associated `<label>` (`for`/`id` or wrapping) — placeholders don't count.
- [ ] The most specific `type` is used (`email`, `tel`, `url`, `number`, `date`, `search`).
- [ ] `autocomplete` tokens on all personal-data fields; `current-password`/`new-password`/`one-time-code` where relevant.
- [ ] Native constraints (`required`, `pattern`, `min`/`max`, `minlength`) express validation before any JS.
- [ ] User-facing validation styling uses `:user-invalid` / `:user-valid`.
- [ ] Radio/checkbox groups wrapped in `<fieldset>` + `<legend>`.
- [ ] Errors and help linked via `aria-describedby`; errors in a `role="alert"` region; not color-only.
- [ ] Buttons have explicit `type`; every submitted field has a `name`.

### Sources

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

---

## Images & Media

Images are usually the heaviest thing on a page and the most common cause of layout shift. Getting media right is mostly about four decisions made at author time: **reserve the space** (no CLS), **ship the right bytes** (format + resolution), **load in the right order** (lazy vs. priority), and **describe it** (alt text). None of these need JavaScript — they are attributes on `<img>` and `<picture>`.

This page assumes the [rendering](rendering) model (how the browser lays out and paints) and pairs with [responsive](responsive) and [css-performance](css-performance).

---

### Reserve space: always give the browser dimensions

The single highest-impact rule. If the browser doesn't know an image's size before it loads, it lays the page out with the image collapsed to zero height, then **reflows everything below** when the bytes arrive. That jump is Cumulative Layout Shift (CLS), a Core Web Vital — and it moves the button out from under a user's thumb.

The fix: give the intrinsic `width` and `height` as **attributes** (unitless pixels). The browser divides them into an aspect ratio and reserves a correctly-shaped box _before_ the image loads. Your CSS can still resize the image freely — the attributes are used only to compute the ratio, not to lock a pixel size.

```html
<!-- bad: no dimensions → image pops in, page reflows (CLS) -->
<img src="hero.jpg" alt="…" />

<!-- good: intrinsic size as attributes → space reserved up front -->
<img src="hero.jpg" alt="…" width="1600" height="900" />
```

```css
/* CSS still controls the rendered size; the ratio is preserved automatically */
img {
  height: auto;
  max-width: 100%;
}
```

> 🟢 **Best practice** — Put `width` and `height` on every `<img>` (and `<video>`), or set `aspect-ratio` in CSS. Pair it with `img { height: auto; max-width: 100%; }` so the image scales fluidly while keeping its shape. This is the cheapest CLS win there is, and it costs nothing.

#### When you don't know the pixel size: `aspect-ratio`

For images whose dimensions you genuinely can't know at author time (user uploads, CMS content), reserve the box with the CSS `aspect-ratio` property instead. It is **Baseline widely available** (interoperable since 2021), so it's safe everywhere.

```preview
<style>
  .ratio-box {
    aspect-ratio: 16 / 9;
    width: 260px;
    background: repeating-linear-gradient(45deg, #1e293b 0 12px, #334155 12px 24px);
    border-radius: 8px;
    display: grid;
    place-items: center;
    color: #cbd5e1;
    font: 600 13px system-ui;
  }
</style>
<div class="ratio-box">16 / 9 reserved before load</div>
```

The striped box holds its 16:9 shape no matter the container width — so content below never jumps.

---

### Fit an image into a box: `object-fit`

Once a box has a fixed shape (from `aspect-ratio` or a grid cell), the image inside rarely matches it. `object-fit` decides how the image fills the box — the image equivalent of `background-size`. It is **Baseline widely available**.

- `cover` — fill the box, cropping overflow. **The default you want** for thumbnails and hero images.
- `contain` — fit the whole image inside, letterboxing empty space.
- `fill` — stretch to the box, **distorting** the image (the old default; almost never what you want).
- `object-position` — nudge which part stays visible when cropping (e.g. `object-position: top`).

```preview
<style>
  .fit-row { display: flex; gap: 10px; font: 600 11px system-ui; text-align: center; color: #64748b; }
  .fit-row figure { margin: 0; }
  .fit-row img {
    width: 120px; height: 70px;
    border: 2px solid #e2e8f0; border-radius: 6px;
    display: block; margin-bottom: 4px;
    background: #f1f5f9;
  }
  .cover   { object-fit: cover; }
  .contain { object-fit: contain; }
  .fill    { object-fit: fill; }
</style>
<div class="fit-row">
  <figure><img class="cover"   src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Crect width='120' height='120' fill='%237c3aed'/%3E%3Ccircle cx='60' cy='60' r='42' fill='%23fbbf24'/%3E%3C/svg%3E" alt="round badge, cropped to fill"><figcaption>cover</figcaption></figure>
  <figure><img class="contain" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Crect width='120' height='120' fill='%237c3aed'/%3E%3Ccircle cx='60' cy='60' r='42' fill='%23fbbf24'/%3E%3C/svg%3E" alt="round badge, whole, letterboxed"><figcaption>contain</figcaption></figure>
  <figure><img class="fill"    src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Crect width='120' height='120' fill='%237c3aed'/%3E%3Ccircle cx='60' cy='60' r='42' fill='%23fbbf24'/%3E%3C/svg%3E" alt="badge stretched into an oval"><figcaption>fill (distorted)</figcaption></figure>
</div>
```

The circle stays round under `cover` and `contain` but squashes into an ellipse under `fill` — that distortion is the tell that you're using the wrong value.

> 🟢 **Best practice** — When you constrain both `width` and `height` on an image, set `object-fit: cover` so it crops instead of distorting. The image's intrinsic ratio no longer has to match the box.

---

### Ship the right bytes: modern formats with `<picture>`

Choosing the format is the biggest byte-size lever. Rough ordering, best compression first:

| Format | Typical vs. JPEG | Baseline status |
| --- | --- | --- |
| **AVIF** | ~50% smaller | **Baseline newly available (2024)** |
| **WebP** | ~25–30% smaller | Baseline widely available (all browsers) |
| **JPEG / PNG** | baseline | Universal |

Because AVIF is only _newly_ interoperable (Chrome/Edge/Firefox for a while, Safari since 16.4 / late 2023), you can't drop the fallbacks yet. `<picture>` lets the browser pick the **first `<source>` it understands** and fall through otherwise. Order matters: most-preferred format first.

```html
<picture>
  <source srcset="hero.avif" type="image/avif" />
  <source srcset="hero.webp" type="image/webp" />
  <!-- the <img> is the mandatory fallback AND the alt/size carrier -->
  <img src="hero.jpg" alt="…" width="1600" height="900" />
</picture>
```

The `<img>` inside `<picture>` is **not optional** — it's the fallback for browsers that match no `<source>`, and it's where `alt`, `width`/`height`, `loading`, and other attributes live. A `<picture>` with no `<img>` renders nothing.

> 🟡 **Optimization** — Serve **AVIF then WebP then JPEG** via `<picture>`. **Cost:** you must generate and store multiple encodes, and AVIF encoding is CPU-heavy (do it in your build/CDN, not per-request). **When NOT to use it:** for a single small icon the byte savings are noise — reach for SVG or a plain `<img>` instead. Verify against caniuse for your support target if you serve AVIF-only without a fallback.

> 🟢 **Best practice** — For logos, icons, and line art, use **SVG**, not a raster format. It's resolution-independent (crisp at every DPR), usually smaller, and stylable with CSS. Reserve `<picture>`/AVIF for photographic content.

---

### Ship the right resolution: `srcset` + `sizes`

A phone at 2× DPR showing a 320px-wide image needs a 640px file, not your 1600px desktop hero. `srcset` offers the browser a menu of files; `sizes` tells it how wide the image will _render_ so it can pick before layout is final. The browser chooses based on viewport, DPR, and (sometimes) network.

**Width descriptors (`w`) + `sizes`** — the flexible, common case:

```html
<img
  src="photo-800.jpg"
  srcset="photo-400.jpg 400w, photo-800.jpg 800w, photo-1600.jpg 1600w"
  sizes="(min-width: 60rem) 50vw, 100vw"
  alt="…"
  width="1600" height="900" />
```

`sizes` reads: "at ≥60rem viewports the image occupies 50% of the viewport width, otherwise 100%." The browser multiplies that by DPR and picks the smallest `w` that covers it. **If `sizes` is wrong, the whole optimization is wrong** — an inaccurate `sizes` makes the browser download too much or too little.

**Density descriptors (`x`)** — simpler, for fixed-size images (icons, avatars) that don't change with the viewport:

```html
<img src="avatar.png" srcset="avatar.png 1x, avatar@2x.png 2x" alt="…" width="48" height="48" />
```

> 🟡 **Optimization** — Use `srcset`/`sizes` for any image that renders at meaningfully different sizes across viewports. **Cost:** generating the variants, and keeping `sizes` in sync with your actual CSS layout — a stale `sizes` silently wastes bytes. **When NOT to use it:** a small fixed-size image (say ≤ its 1× pixels everywhere) doesn't need `w` descriptors; a plain `src`, or at most `1x/2x`, is enough. `srcset` itself is universally supported.

> 🔴 **Advanced / gotcha** — `<img sizes="auto" loading="lazy">` lets the browser infer `sizes` from the laid-out width, removing the sync problem. But it is **not Baseline** (limited support as of 2026) and only works _with_ lazy loading. **Caveat:** ship a real `sizes` fallback and check caniuse for `sizes=auto` before relying on it.

#### `srcset` vs. `<picture>` — which one?

They solve different problems and compose:

- **`srcset`/`sizes`** = _resolution switching_. Same image, different sizes, browser decides. Use this by default.
- **`<picture>` with `<source>`** = _you decide_. Format switching (`type=`) or **art direction** (`media=` to swap to a differently-cropped image at a breakpoint — e.g. a tight portrait crop on mobile, wide landscape on desktop).

```html
<picture>
  <source media="(max-width: 40rem)" srcset="hero-portrait.jpg" />
  <img src="hero-wide.jpg" alt="…" width="1600" height="900" />
</picture>
```

---

### Load in the right order: lazy loading vs. priority

`loading="lazy"` defers an image until it nears the viewport, saving bytes on long pages. It's **Baseline and broadly supported**. But it's a trap on the wrong image.

> 🔴 **Advanced / gotcha** — **Never put `loading="lazy"` on your LCP image** (the hero, the largest above-the-fold image). Lazy loading delays its request until layout settles, which _directly regresses_ Largest Contentful Paint. Lazy is for **below-the-fold** content only. **When NOT to use it:** anything visible on first paint, and don't blanket-apply it to the first few images in a list — measure where the fold is.

For the LCP image, do the opposite — tell the browser it's important:

```html
<!-- above-the-fold hero: prioritize it, don't lazy-load it -->
<img src="hero.avif" alt="…" width="1600" height="900"
     fetchpriority="high" decoding="async" />

<!-- below-the-fold: defer -->
<img src="figure.avif" alt="…" width="800" height="600"
     loading="lazy" decoding="async" />
```

> 🟡 **Optimization** — `fetchpriority="high"` on the LCP image bumps it ahead of other downloads and can noticeably improve LCP. It's a hint that became **Baseline newly available (late 2024)**; older browsers simply ignore it, so it's safe to add today. **When NOT to use it:** don't mark several images `high` — priority is relative, and if everything is high, nothing is. Pick the one LCP image.

> 🟡 **Optimization** — `decoding="async"` lets the browser decode the image off the main thread so it doesn't block rendering of surrounding content. **Caveat:** the effect is small and browser heuristics are already good; it's a safe, cheap addition but not a silver bullet. Don't use `decoding="sync"` on the LCP image expecting a win — measure.

> 🟡 **Optimization** — Preload a critical LCP image the browser can't discover early (e.g. a CSS `background-image` or one injected late) with `<link rel="preload" as="image" href="hero.avif" fetchpriority="high">` in the `<head>`. **When NOT to use it:** if the image is a normal `<img>` in the initial HTML, the preload scanner already finds it — preloading is redundant and can even deprioritize other resources. See [document-metadata](document-metadata).

---

### Describe it: `alt` text

`alt` is not optional metadata — it's the image's content for screen-reader users, for when the image fails to load, and for search engines. The rule is about **function, not description**.

- **Informative image** → `alt` conveys the same information the image does. Describe the _point_, not every pixel. A chart's `alt` states its takeaway.
- **Decorative image** (dividers, background flourishes, an icon next to text that already says the same thing) → **`alt=""`** (empty, not missing). This tells assistive tech to skip it. Omitting `alt` entirely instead makes some screen readers read the filename aloud.
- **Functional image** (an image that _is_ a link or button) → `alt` describes the **destination/action**, e.g. `alt="Home"` on a logo link, not `alt="company logo"`.
- **Text in the image** → `alt` contains that text verbatim.

```html
<!-- bad: redundant filler, "image of" is implied, no info -->
<img src="chart.png" alt="image of a chart" />

<!-- good: states what the chart shows -->
<img src="chart.png" alt="Revenue grew 40% from Q1 to Q4 2025" />

<!-- decorative: explicitly empty so it's skipped -->
<img src="swoosh.svg" alt="" />
```

> 🟢 **Best practice** — Write `alt` for **every** `<img>`: meaningful text for content images, `alt=""` for decorative ones. Skip "image of…" / "photo of…" — the element already announces itself as an image. This is the highest-leverage accessibility fix on most pages. See [accessibility](accessibility).

#### `<figure>` and `<figcaption>`

When an image needs a **visible** caption (as opposed to alt text, which is not shown), wrap it in `<figure>` and describe it with `<figcaption>`. The caption and the image are then programmatically associated.

```preview
<style>
  figure { margin: 0; max-width: 240px; font: 13px/1.4 system-ui; }
  figure img { width: 100%; display: block; border-radius: 8px 8px 0 0; }
  figcaption { padding: 8px 10px; background: #0f172a; color: #94a3b8; border-radius: 0 0 8px 8px; font-size: 12px; }
</style>
<figure>
  <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='120'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%232563eb'/%3E%3Cstop offset='1' stop-color='%237c3aed'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='240' height='120' fill='url(%23g)'/%3E%3C/svg%3E" alt="Coastal survey site, looking north" width="240" height="120">
  <figcaption>Fig 1. Survey site, looking north — May 2025.</figcaption>
</figure>
```

`alt` and `<figcaption>` do different jobs: `alt` replaces the image for people who can't see it; the caption adds context for everyone. Don't duplicate one into the other.

---

### `<video>` and iframes

The same reserve-space and lazy rules extend beyond `<img>`:

- **Dimensions / CLS** — set `width`/`height` or `aspect-ratio` on `<video>` and embedded `<iframe>` players too; they shift layout just like images.
- **`<video>`** — use `poster` for a first-frame placeholder (reserve its space), `preload="metadata"` to fetch only enough to know duration (not the whole file), and `playsinline` so mobile Safari doesn't force fullscreen. Provide captions with `<track kind="captions">`.
- **Autoplay** — only `muted` autoplay is allowed by browsers, and it must respect `prefers-reduced-motion` (see [animations](animations)). Give users a pause control.

```html
<video width="1280" height="720" poster="poster.jpg"
       preload="metadata" controls playsinline>
  <source src="clip.webm" type="video/webm" />
  <source src="clip.mp4" type="video/mp4" />
  <track kind="captions" src="clip.en.vtt" srclang="en" label="English" default />
</video>
```

> 🔴 **Advanced / gotcha** — `preload="auto"` on a `<video>` (or a raw autoplaying background video) can pull megabytes before the user ever presses play, wrecking your data budget and competing with the LCP image for bandwidth. **When NOT to use it:** default to `preload="metadata"` (or `none` for below-the-fold clips); reserve `auto` for a video you're confident the user came to watch.

---

### Checklist

- [ ] Every `<img>` has `width` + `height` (or `aspect-ratio`) → no CLS
- [ ] `img { height: auto; max-width: 100%; }` so it scales fluidly
- [ ] `object-fit: cover` when both dimensions are constrained
- [ ] `<picture>` serving AVIF → WebP → JPEG for photos; SVG for icons/line art
- [ ] `srcset` + accurate `sizes` for images that render at varied widths
- [ ] LCP image: `fetchpriority="high"`, **no** `loading="lazy"`
- [ ] Below-the-fold images: `loading="lazy"` + `decoding="async"`
- [ ] Real `alt` on content images; `alt=""` on decorative ones
- [ ] `<video>` uses `poster`, `preload="metadata"`, captions, and dimensions

### Sources

- [MDN: `<img>` element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/img) — attributes, alt, dimensions
- [MDN: Responsive images (`srcset`/`sizes`/`<picture>`)](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Responsive_images)
- [MDN: `object-fit`](https://developer.mozilla.org/en-US/docs/Web/CSS/object-fit)
- [MDN: `aspect-ratio`](https://developer.mozilla.org/en-US/docs/Web/CSS/aspect-ratio)
- [web.dev: Optimize Cumulative Layout Shift](https://web.dev/articles/optimize-cls)
- [web.dev: Optimize Largest Contentful Paint](https://web.dev/articles/optimize-lcp)
- [web.dev: `fetchpriority`](https://web.dev/articles/fetch-priority)
- [web.dev: Browser-level image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading)
- [caniuse: AVIF](https://caniuse.com/avif) — Baseline newly available 2024
- [caniuse: `srcset`/`sizes`](https://caniuse.com/srcset) · [caniuse: `loading=lazy`](https://caniuse.com/loading-lazy-attr)
- [Web Platform Status (Baseline): AVIF](https://webstatus.dev/features/avif) · [fetch-priority](https://webstatus.dev/features/fetch-priority)

---

## Accessibility

Accessibility (a11y) is not a layer you add at the end — it is the direct output of using the right
element, wiring up the right label, and not breaking the keyboard. Get the markup right and most of
WCAG comes for free. This page is the practical WCAG 2.2 checklist: semantics first, ARIA only for
gaps, keyboard operability, visible focus, contrast, motion, and the 2.2 target-size rule.

The single highest-leverage move lives on the [Semantic HTML](semantic-html) page; forms deserve
their own treatment on the [Forms](forms) page. This page is the connective tissue.

### The first rule of ARIA: don't use ARIA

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

### Keyboard operability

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

### Visible focus: `:focus-visible`, never bare `outline: none`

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

### Focus management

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

### Logical tab order = logical DOM order

Tab order follows the DOM, not the visual layout. Because CSS (Grid `order`, Flexbox `order`,
absolute positioning) can reorder things visually, it's easy to create a page that reads
top-to-bottom but tabs in a scrambled sequence — a WCAG 2.4.3 (Focus Order) failure.

> 🔴 **Advanced / gotcha** — `order` and `flex-direction: row-reverse` change *paint* order but not
> DOM/tab order. Reversing a nav visually with `order` sends keyboard focus in the opposite direction
> from what the eye sees. **When NOT to use it:** don't use CSS ordering to fix content that is in the
> wrong source order — fix the HTML. Reserve visual reordering for cases where source order is already
> the correct reading/focus order.

### Skip links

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

### Alt text and form labels: the non-negotiable minimum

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

### Color contrast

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

### Respect `prefers-reduced-motion`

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

### Announce dynamic changes with `aria-live`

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

### Target size (WCAG 2.2)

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

### Enhance validation feedback with `:user-valid`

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

### The 10-minute manual audit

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

### Sources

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

---

## Tables

A `<table>` is for **tabular data** — a two-dimensional grid where rows and columns both carry
meaning (a cell's value depends on which row *and* which column it sits in). Used correctly, tables
are one of the most powerful accessibility wins in HTML: screen readers announce the row and column
headers as the user moves between cells, so a blind user knows that `4.2` is "Portland — Rainfall".
Used for *layout*, tables destroy that experience and lock you into rigid markup.

Everything in this page — `<table>`, `<caption>`, `<thead>`/`<tbody>`/`<tfoot>`, `scope`,
`headers`/`id` — is **Baseline: Widely available** and has been interoperable across browsers for a
decade. There is no support risk in doing tables *right*. The risk is doing them wrong.

### Never use tables for layout

This is the one hard rule.

> 🔴 **Advanced / gotcha** — `<table>` for page layout is an accessibility and maintainability
> failure. Screen readers enter "table mode" and announce "row 3, column 2" for your sidebar, the
> markup can't reflow on mobile, and the source order is frozen to the visual grid. Use CSS Grid or
> Flexbox for layout. **When is a table still correct?** Only when the content is genuinely tabular:
> a schedule, a price matrix, a spec sheet, financial data. If you'd never add a `<th>` because no
> cell is a "header" for others, it isn't a table.

```html
<!-- Bad: table as a layout scaffold -->
<table>
  <tr>
    <td><nav>…</nav></td>
    <td><main>…</main></td>
  </tr>
</table>

<!-- Good: layout is CSS's job -->
<div class="page">   <!-- display: grid; grid-template-columns: 240px 1fr; -->
  <nav>…</nav>
  <main>…</main>
</div>
```

The one grudging exception is HTML email, where legacy clients (older Outlook) still lack CSS layout
support — a rendering-engine limitation, not an endorsement. On the web, never.

### The full anatomy of a data table

A correct table names itself with a `<caption>`, separates its header rows from its body with
`<thead>`/`<tbody>` (and totals in `<tfoot>`), and marks every header cell as a `<th>` with a
`scope`. That last part is what makes it navigable.

> 🟢 **Best practice** — Put a `<caption>` first, inside `<table>`. It is the table's accessible
> name — a screen reader announces it when entering the table and lists it in the table roster,
> so users can decide whether to dig in. Prefer a real `<caption>` over an `aria-label`; it's
> visible, translatable, and needs no ARIA.

> 🟢 **Best practice** — Give every header cell `scope="col"` or `scope="row"`. Browsers *guess*
> associations when `scope` is missing, but the guess is unreliable for anything beyond a trivial
> single-header-row grid. Explicit `scope` is cheap insurance and the single highest-value thing
> you can do for table a11y.

```preview
<style>
  .tbl-demo { font: 14px/1.5 system-ui, sans-serif; color: #1e293b; }
  .tbl-demo table { border-collapse: collapse; width: 100%; }
  .tbl-demo caption {
    caption-side: top; text-align: left; font-weight: 600;
    padding: 0 0 8px; color: #475569;
  }
  .tbl-demo th, .tbl-demo td {
    padding: 8px 12px; border: 1px solid #cbd5e1; text-align: left;
  }
  .tbl-demo thead th { background: #4338ca; color: #fff; }
  .tbl-demo th[scope="row"] { background: #eef2ff; }
  .tbl-demo tbody tr:nth-child(even) td { background: #f8fafc; }
  .tbl-demo tfoot td, .tbl-demo tfoot th { font-weight: 700; background: #f1f5f9; }
  .tbl-demo td { text-align: right; font-variant-numeric: tabular-nums; }
</style>
<div class="tbl-demo">
  <table>
    <caption>Q3 sales by region (units)</caption>
    <thead>
      <tr>
        <th scope="col">Region</th>
        <th scope="col">Jul</th>
        <th scope="col">Aug</th>
        <th scope="col">Sep</th>
      </tr>
    </thead>
    <tbody>
      <tr><th scope="row">North</th><td>120</td><td>135</td><td>150</td></tr>
      <tr><th scope="row">South</th><td>98</td><td>102</td><td>141</td></tr>
      <tr><th scope="row">West</th><td>210</td><td>198</td><td>223</td></tr>
    </tbody>
    <tfoot>
      <tr><th scope="row">Total</th><td>428</td><td>435</td><td>514</td></tr>
    </tfoot>
  </table>
</div>
```

Notes on the structure:

- **`<thead>`/`<tbody>`/`<tfoot>`** group rows semantically. You may put `<tfoot>` before or after
  `<tbody>` in source; browsers render it last regardless. Grouping also lets sticky headers and
  print engines "repeat the header on each page" work.
- **The first cell of each data row is a `<th scope="row">`**, not a `<td>`. A row header ("North")
  labels the cells beside it, exactly as a column header labels the cells below it.
- **`border-collapse: collapse`** merges the doubled cell borders into single lines. Style with CSS;
  the old `border`, `cellpadding`, `cellspacing`, `bgcolor`, and `align` attributes are deprecated —
  and `summary` is obsolete (use `<caption>` or a nearby paragraph).

> 🟡 **Optimization** — `font-variant-numeric: tabular-nums` on numeric cells makes digits
> monospaced so columns of numbers align to the same width per digit. **When NOT:** if the font has
> no tabular figures the property is a no-op; and for right-aligned integer columns the alignment
> already reads fine, so it's polish, not a fix.

### Right-align numbers, not text

A quick readability rule that costs nothing:

> 🟢 **Best practice** — Left-align text columns; right-align numeric columns (and their headers).
> Numbers compare by place value, so aligning them on the right lets the eye scan magnitudes down a
> column. This is a convention, not an ARIA requirement, but it makes dense tables dramatically more
> scannable.

### Complex headers: `headers` + `id`

`scope` handles the common case where each cell answers to exactly one column header and one row
header. When headers span (`colspan`/`rowspan`) or a cell sits under *two* levels of column header,
`scope` alone can't express the association. Then reach for `headers`/`id`: give each header an
`id`, and give each data cell a `headers` attribute listing the space-separated `id`s that describe
it.

```html
<table>
  <caption>Contact directory</caption>
  <tr>
    <th id="name" scope="col" rowspan="2">Name</th>
    <th id="contact" scope="colgroup" colspan="2">Contact</th>
  </tr>
  <tr>
    <th id="email" scope="col">Email</th>
    <th id="phone" scope="col">Phone</th>
  </tr>
  <tr>
    <th id="r-amina" scope="row" headers="name">Amina</th>
    <td headers="r-amina contact email">amina@ex.com</td>
    <td headers="r-amina contact phone">555-0101</td>
  </tr>
</table>
```

Here `scope="colgroup"` says "Contact" heads the two columns under it, and each phone/email cell
names all three headers that apply to it (`r-amina contact phone`). A screen reader can now announce
"Amina, Contact, Phone, 555-0101".

> 🔴 **Advanced / gotcha** — `headers`/`id` is verbose, brittle, and easy to get subtly wrong (a
> typo'd `id` silently breaks the association with no visible symptom). Every `id` must be unique in
> the whole document. **When NOT to reach for it:** if you can restructure a monster table into two
> simpler tables where `scope` suffices, do that instead — simpler tables are better for *everyone*,
> not just screen-reader users. Only use `headers`/`id` when the data is irreducibly two-level.

> 🟡 **Optimization** — the `abbr` attribute on a `<th>` gives assistive tech a shorter label to
> announce for a wordy header (`<th abbr="Qty">Quantity ordered</th>`), so it isn't re-read in full
> for every cell in the column. **When NOT:** if the header is already short, skip it — an `abbr`
> that merely restates the text is noise.

### Responsive pattern 1: the scroll wrapper (default choice)

Wide tables overflow narrow viewports. The safest fix is to **keep the table intact** and let it
scroll horizontally inside a wrapper. Restructuring markup for mobile risks the table's semantics;
scrolling never does.

The trap: a scroll container that only responds to a mouse wheel or touch is invisible to
keyboard-only users. Make the wrapper **focusable and a landmark** so it can be tabbed to and
scrolled with arrow keys, and label it.

```preview
<style>
  .scroll-wrap {
    overflow-x: auto;
    max-width: 340px;                /* simulate a phone */
    border: 1px solid #cbd5e1;
    border-radius: 8px;
  }
  .scroll-wrap:focus-visible { outline: 3px solid #4338ca; outline-offset: 2px; }
  .scroll-wrap table {
    border-collapse: collapse; font: 13px/1.4 system-ui, sans-serif;
    white-space: nowrap; color: #1e293b;
  }
  .scroll-wrap th, .scroll-wrap td { padding: 7px 12px; border-bottom: 1px solid #e2e8f0; }
  .scroll-wrap thead th { background: #f1f5f9; text-align: right; }
  .scroll-wrap thead th:first-child { text-align: left; }
  .scroll-wrap td { text-align: right; font-variant-numeric: tabular-nums; }
  .scroll-wrap th[scope="row"] {
    position: sticky; left: 0; background: #fff; text-align: left;
    box-shadow: 1px 0 0 #cbd5e1;
  }
  .scroll-wrap caption { padding: 6px 12px; text-align: left; font-weight: 600; color:#475569; }
</style>
<div class="scroll-wrap" tabindex="0" role="region" aria-label="Quarterly metrics">
  <table>
    <caption>Scroll sideways →</caption>
    <thead>
      <tr>
        <th scope="col">Metric</th><th scope="col">Q1</th><th scope="col">Q2</th>
        <th scope="col">Q3</th><th scope="col">Q4</th><th scope="col">YoY</th>
      </tr>
    </thead>
    <tbody>
      <tr><th scope="row">Revenue</th><td>1.2M</td><td>1.4M</td><td>1.5M</td><td>1.9M</td><td>+22%</td></tr>
      <tr><th scope="row">Users</th><td>40k</td><td>52k</td><td>61k</td><td>77k</td><td>+31%</td></tr>
      <tr><th scope="row">Churn</th><td>3.1%</td><td>2.8%</td><td>2.6%</td><td>2.2%</td><td>-29%</td></tr>
    </tbody>
  </table>
</div>
```

```html
<div class="scroll-wrap" tabindex="0" role="region" aria-label="Quarterly metrics">
  <table> … </table>
</div>
```

> 🟢 **Best practice** — Wrap wide tables in `overflow-x: auto` and make that wrapper keyboard
> reachable: `tabindex="0"` + `role="region"` + an `aria-label` (or `aria-labelledby` pointing at
> the caption). Without `tabindex`, keyboard and switch users can't scroll to the hidden columns at
> all. This is the recommended pattern for scrollable regions in the ARIA authoring guidance.

> 🔴 **Advanced / gotcha** — Do **not** achieve scrolling by putting `display: block; overflow: auto`
> **on the `<table>` itself**. Overriding a table element's `display` (to `block`, `flex`, `grid`,
> etc.) strips its implicit ARIA table/row/cell roles in several browser + screen-reader
> combinations, so the grid stops being announced as a table. Always scroll a *wrapper* element and
> leave the `<table>` as `display: table`. Same reason to be careful with the card pattern below.

> 🟡 **Optimization** — `position: sticky` pins a `<thead>` (`top: 0`) or the row-header column
> (`left: 0`) so labels stay visible while scrolling. It's Baseline and great for long/wide tables.
> **When NOT / caveat:** sticky needs a scroll container with a constrained size to have anything to
> stick against, sticky cells need an explicit `background` (they're transparent by default and
> content shows through), and sticky inside `overflow` clips can be finicky — test on your targets.

### Responsive pattern 2: restructure into cards (use sparingly)

The other approach collapses each row into a stacked "card" on narrow screens, using a
`data-label` attribute echoed by CSS `::before` so each value keeps its column name.

```css
@media (max-width: 30rem) {
  table, tbody, tr, td { display: block; }        /* ⚠ see gotcha */
  thead { display: none; }                         /* hide the header row */
  tr { margin-bottom: 1rem; border: 1px solid #ccc; }
  td { display: flex; justify-content: space-between; }
  td::before { content: attr(data-label); font-weight: 600; }
}
```
```html
<td data-label="Region">North</td>
```

> 🔴 **Advanced / gotcha** — The card pattern sets `display: block` on table elements, which (as
> above) **removes the table's ARIA semantics** — screen readers no longer announce it as a table
> with row/column context. You partly compensate with `data-label` text, but the two-dimensional
> relationships are gone. **When NOT to use it:** prefer the scroll wrapper by default. Reach for
> cards only when columns are genuinely independent labels (not a matrix where cross-referencing row
> × column matters), and test with a screen reader. If you must, consider re-adding roles with
> `role="table"`/`"row"`/`"cell"`/`"columnheader"` — verbose, but restores semantics.

### When it isn't a table at all: `<dl>`

Not every "label: value" layout is tabular. A **single** entity's attributes — one product's specs,
one person's profile fields — is a *list of name–value pairs*, which is exactly what a description
list `<dl>` is for. Data is tabular only when it's a 2-D grid across multiple records.

```preview
<style>
  .dl-demo { font: 14px/1.5 system-ui, sans-serif; color: #1e293b; max-width: 320px; }
  .dl-demo dl {
    display: grid; grid-template-columns: max-content 1fr;
    gap: 6px 16px; margin: 0;
    border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 16px;
  }
  .dl-demo dt { font-weight: 600; color: #4338ca; }
  .dl-demo dd { margin: 0; }
</style>
<div class="dl-demo">
  <dl>
    <dt>Display</dt><dd>6.1&quot; OLED</dd>
    <dt>Weight</dt><dd>174 g</dd>
    <dt>Battery</dt><dd>3200 mAh</dd>
    <dt>Storage</dt><dd>128 GB</dd>
  </dl>
</div>
```

Rule of thumb:

| Content | Element |
| --- | --- |
| One record's attributes (spec sheet, metadata, glossary) | `<dl>` with `<dt>`/`<dd>` |
| Many records × shared columns (schedule, price matrix, results) | `<table>` |
| A flat sequence with no columns | `<ul>` / `<ol>` |
| Page/section layout | CSS Grid / Flexbox — never a table |

> 🟢 **Best practice** — Reach for `<dl>` when there's **one** subject and a set of named
> properties. CSS Grid on the `<dl>` (`grid-template-columns: max-content 1fr`) gives you clean
> aligned key/value rows without any table semantics or `<th scope>` overhead — and it reflows to a
> single stacked column trivially. Multiple `<dt>`s can share one `<dd>` (synonyms) and one `<dt>`
> can have multiple `<dd>`s (several values), which no table row expresses cleanly.

### Checklist

- [ ] Content is genuinely tabular (row × column both carry meaning) — else use `<dl>`/`<ul>`/Grid.
- [ ] `<caption>` present as the first child, naming the table.
- [ ] `<thead>`/`<tbody>` (and `<tfoot>` for totals) group the rows.
- [ ] Every header cell is `<th>` with `scope="col"` or `scope="row"`.
- [ ] Complex/spanned headers use `headers`/`id` — or the table is split into simpler ones.
- [ ] Numeric columns right-aligned; text left-aligned.
- [ ] Wide tables live in an `overflow-x: auto` wrapper that is `tabindex="0"` + `role="region"` +
      labeled.
- [ ] No `display` override on the `<table>` element itself that would strip its semantics.
- [ ] No deprecated presentational attributes (`border`, `cellpadding`, `bgcolor`, `align`,
      `summary`).

### Sources

- [MDN: `<table>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/table)
- [MDN: `<th>` (scope, headers, abbr)](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/th)
- [MDN: `<caption>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/caption)
- [MDN: `<dl>` description list](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dl)
- [MDN: HTML table accessibility](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Table_accessibility)
- [MDN: `position: sticky`](https://developer.mozilla.org/en-US/docs/Web/CSS/position#sticky_positioning)
- [web.dev: Learn — tables / responsive design](https://web.dev/learn/design)
