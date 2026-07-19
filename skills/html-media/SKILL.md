---
name: html-media
description: "Use when adding images or media to HTML: srcset and sizes for responsive images, <picture> with AVIF/WebP, width/height to prevent layout shift, lazy loading (and never on the LCP image), fetchpriority, and writing real alt text."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/media
---

# Images & Media

Images are usually the heaviest thing on a page and the most common cause of layout shift. Getting media right is mostly about four decisions made at author time: **reserve the space** (no CLS), **ship the right bytes** (format + resolution), **load in the right order** (lazy vs. priority), and **describe it** (alt text). None of these need JavaScript — they are attributes on `<img>` and `<picture>`.

This page assumes the [rendering](rendering) model (how the browser lays out and paints) and pairs with [responsive](responsive) and [css-performance](css-performance).

---

## Reserve space: always give the browser dimensions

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

### When you don't know the pixel size: `aspect-ratio`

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

## Fit an image into a box: `object-fit`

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

## Ship the right bytes: modern formats with `<picture>`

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

## Ship the right resolution: `srcset` + `sizes`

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

### `srcset` vs. `<picture>` — which one?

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

## Load in the right order: lazy loading vs. priority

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

## Describe it: `alt` text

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

### `<figure>` and `<figcaption>`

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

## `<video>` and iframes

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

## Checklist

- [ ] Every `<img>` has `width` + `height` (or `aspect-ratio`) → no CLS
- [ ] `img { height: auto; max-width: 100%; }` so it scales fluidly
- [ ] `object-fit: cover` when both dimensions are constrained
- [ ] `<picture>` serving AVIF → WebP → JPEG for photos; SVG for icons/line art
- [ ] `srcset` + accurate `sizes` for images that render at varied widths
- [ ] LCP image: `fetchpriority="high"`, **no** `loading="lazy"`
- [ ] Below-the-fold images: `loading="lazy"` + `decoding="async"`
- [ ] Real `alt` on content images; `alt=""` on decorative ones
- [ ] `<video>` uses `poster`, `preload="metadata"`, captions, and dimensions

## Sources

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
