---
name: html
description: "Apply modern HTML best practices when writing or reviewing markup — semantic elements and landmarks, document metadata and the <head>, accessible forms, responsive images and media, ARIA (and when not to use it), tables, and WCAG 2.2 accessibility. Read the referenced files for detail."
metadata:
  source: https://baluraut.github.io/html-css-best-practices
---

# HTML Best Practices

Apply these when writing, reviewing, or refactoring HTML. Each rule on the reference pages is labelled 🟢 best practice / 🟡 optimization / 🔴 advanced-gotcha, with a bad-vs-good example, a "when not to", and its browser-support floor. Sourced from [baluraut.github.io/html-css-best-practices](https://baluraut.github.io/html-css-best-practices/).

## Core principles

- Prefer semantic, accessible, maintainable markup and styles over clever or terse ones.
- Use a modern feature when its browser support fits your target — and state the Baseline/support floor when it matters.
- **These are guidelines and trade-offs, not laws.** Every optimization here says when *not* to apply it.
- Accessibility is not optional polish; it is correctness. Semantic HTML first, ARIA only to fill genuine gaps.
- Prefer platform features (intrinsic layout, container queries, color-scheme) over hand-rolled or JS workarounds.

## Reference files

Read the file for the topic you're working on — each is a focused, self-contained guide:

- **[Semantic HTML](references/semantic-html.md)** — The browser, search engines, and every assistive technology read your markup to figure out what things *are*. A `<div>` says nothing. A `<button>`, `<nav>`, or `<article>` says exa
- **[Document & Metadata](references/document-metadata.md)** — The `<head>` is invisible, so it rots. But it decides how the browser renders your bytes, how your link looks when someone pastes it into Slack, and what a screen reader announces.
- **[Forms](references/forms.md)** — Forms are where accessibility, UX, and security meet the most sharply — and where the platform gives you the most for free. A correctly built HTML form validates input, summons the
- **[Images & Media](references/media.md)** — Images are usually the heaviest thing on a page and the most common cause of layout shift. Getting media right is mostly about four decisions made at author time: **reserve the spa
- **[Accessibility](references/accessibility.md)** — Accessibility (a11y) is not a layer you add at the end — it is the direct output of using the right element, wiring up the right label, and not breaking the keyboard. Get the marku
- **[Tables](references/tables.md)** — A `<table>` is for **tabular data** — a two-dimensional grid where rows and columns both carry meaning (a cell's value depends on which row *and* which column it sits in). Used cor

## When reviewing markup or styles

1. Name the issue (e.g. "div acting as a button — not keyboard-accessible", "id used for styling", "!important").
2. Explain *why* it's a problem — the a11y failure, the specificity war, the layout shift — not just "not idiomatic".
3. Suggest the recommended approach with a minimal change; preserve the visual/behavioral result.
4. Distinguish a real defect (a11y break, broken layout) from a preference — don't inflate style into blockers.

## When refactoring CSS/HTML

Preserve the rendered result. Replace non-semantic markup with the right element, reduce specificity and
nesting, replace magic numbers with tokens/custom properties, prefer intrinsic layout over media queries,
and delete dead rules. Make the smallest change that achieves the goal.

## Performance priorities

Optimize only when it helps. In rough order of real-world impact:

1. set width/height (or aspect-ratio) on media to prevent layout shift (CLS)
2. lazy-load below-the-fold images, never the LCP image (use fetchpriority="high" there)
3. serve modern formats (AVIF/WebP via <picture>) and right-sized images with srcset/sizes
4. defer/async non-critical scripts; preconnect/preload the critical-path origins and LCP resource

Do not introduce complexity without a measurable benefit.

## Output expectations

Generated markup and styles should be semantic, accessible (labels, roles, focus, contrast), responsive,
valid, and use modern platform features appropriate to the support target — with the support floor noted
when a feature is newly Baseline.
