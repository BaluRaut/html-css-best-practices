---
name: html-tables
description: "Use when marking up tabular data in HTML: th with scope, caption, thead/tbody/tfoot, header associations, and knowing when a table is correct versus abusing one for layout. Plus definition lists and other structured markup."
metadata:
  source: https://baluraut.github.io/html-css-best-practices/tables
---

# Tables

A `<table>` is for **tabular data** — a two-dimensional grid where rows and columns both carry
meaning (a cell's value depends on which row *and* which column it sits in). Used correctly, tables
are one of the most powerful accessibility wins in HTML: screen readers announce the row and column
headers as the user moves between cells, so a blind user knows that `4.2` is "Portland — Rainfall".
Used for *layout*, tables destroy that experience and lock you into rigid markup.

Everything in this page — `<table>`, `<caption>`, `<thead>`/`<tbody>`/`<tfoot>`, `scope`,
`headers`/`id` — is **Baseline: Widely available** and has been interoperable across browsers for a
decade. There is no support risk in doing tables *right*. The risk is doing them wrong.

## Never use tables for layout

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

## The full anatomy of a data table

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

## Right-align numbers, not text

A quick readability rule that costs nothing:

> 🟢 **Best practice** — Left-align text columns; right-align numeric columns (and their headers).
> Numbers compare by place value, so aligning them on the right lets the eye scan magnitudes down a
> column. This is a convention, not an ARIA requirement, but it makes dense tables dramatically more
> scannable.

## Complex headers: `headers` + `id`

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

## Responsive pattern 1: the scroll wrapper (default choice)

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

## Responsive pattern 2: restructure into cards (use sparingly)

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

## When it isn't a table at all: `<dl>`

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

## Checklist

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

## Sources

- [MDN: `<table>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/table)
- [MDN: `<th>` (scope, headers, abbr)](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/th)
- [MDN: `<caption>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/caption)
- [MDN: `<dl>` description list](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dl)
- [MDN: HTML table accessibility](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Table_accessibility)
- [MDN: `position: sticky`](https://developer.mozilla.org/en-US/docs/Web/CSS/position#sticky_positioning)
- [web.dev: Learn — tables / responsive design](https://web.dev/learn/design)
