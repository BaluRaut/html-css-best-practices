---
name: html-metadata
description: "Use when writing the HTML <head>: charset, the viewport meta, title and meta description, Open Graph/Twitter cards, favicons, canonical URLs, and lang. The metadata that controls rendering, sharing previews, and search."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/document-metadata
---

# Document & Metadata

The `<head>` is invisible, so it rots. But it decides how the browser renders your bytes, how your
link looks when someone pastes it into Slack, and what a screen reader announces. Get the first three
tags right and everything downstream behaves; get them wrong and you ship mojibake, broken zoom, and
blank social previews. This page is the minimal, current `<head>` — mostly code, because that's the job.

## The order matters: charset first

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

## The viewport meta: required for mobile, sharp edge on zoom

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

### The gotcha: `user-scalable=no` breaks accessibility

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

## Title and description: the SEO/sharing baseline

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

## Link previews: Open Graph + Twitter Card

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

## Favicons: the modern minimal set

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

## `theme-color`: nice, not universal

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

## `lang` and `canonical`: two one-liners that matter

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

## A complete, current `<head>`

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

## Quick reference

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

## Sources

- [MDN: Viewport meta element](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Viewport_meta_element)
- [MDN: `<meta name="theme-color">`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/theme-color)
- [MDN: `<link>` rel=icon / apple-touch-icon](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/link)
- [MDN: `<meta charset>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta#charset)
- [MDN: The `lang` attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/lang)
- [WCAG 2.2 SC 1.4.4 Resize Text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)
- [The Open Graph protocol](https://ogp.me/)
- [X: Cards markup reference](https://developer.x.com/en/docs/twitter-for-websites/cards/overview/markup)
- [Evil Martians: How to Favicon](https://evilmartians.com/chronicles/how-to-favicon-in-2021-six-files-that-fit-most-needs)
