# React Best Practices — Claude Skills

Generated from the reference site by `scripts/build-skills.mjs`. Do not edit by hand —
edit `src/content/*.md` and re-run the build.

## Install

```bash
# personal skills (available in every project)
cp -r skills/* ~/.claude/skills/

# or, project-scoped (checked in with a repo)
cp -r skills/* .claude/skills/
```

Claude loads a skill when your request matches its `description`. Nothing to import.

## Skills

- **browser-rendering** — Use when reasoning about how the browser renders a page or why some CSS is slow: the box model, the style→layout→paint→composite pipeline, what forces a reflow vs a cheap repaint/composite, and stacking contexts. The model behind the CSS performance advice.
- **semantic-html** — Use when writing HTML markup: choosing the semantic element (header/nav/main/article/section/aside/footer, lists, button vs div), document outline, and landmarks. The highest-leverage accessibility and SEO decision, made at author time.
- **html-metadata** — Use when writing the HTML <head>: charset, the viewport meta, title and meta description, Open Graph/Twitter cards, favicons, canonical URLs, and lang. The metadata that controls rendering, sharing previews, and search.
- **html-forms** — Use when building HTML forms: associating labels with inputs, choosing input types and autocomplete tokens, native constraint validation before JavaScript, fieldset/legend, and the accessibility that makes forms usable by keyboard and screen reader.
- **html-media** — Use when adding images or media to HTML: srcset and sizes for responsive images, <picture> with AVIF/WebP, width/height to prevent layout shift, lazy loading (and never on the LCP image), fetchpriority, and writing real alt text.
- **web-accessibility** — Use when making a web UI accessible: semantic HTML first (the first rule of ARIA is do not use ARIA), roles and labels only to fill gaps, focus management and keyboard operability, visible focus, color contrast, and prefers-reduced-motion. WCAG 2.2 made practical.
- **html-tables** — Use when marking up tabular data in HTML: th with scope, caption, thead/tbody/tfoot, header associations, and knowing when a table is correct versus abusing one for layout. Plus definition lists and other structured markup.
- **css-cascade** — Use when CSS specificity or the cascade is fighting you: how a value is actually resolved (origin, layers, specificity, source order), cascade layers (@layer), inheritance, :is()/:where() for controlling specificity, and why !important is a smell.
- **css-layout** — Use when building CSS layout: choosing Grid vs Flexbox (and combining them), subgrid, intrinsic sizing, gap, and the modern layout patterns that replace float and absolute-position hacks.
- **css-custom-properties** — Use when working with CSS custom properties (variables): theming and design tokens, the fallback and inheritance rules, scoping, and @property for typed, animatable custom properties. The pattern behind dark mode and design systems.
- **css-selectors** — Use when writing modern CSS selectors: :has() (the parent selector), :is()/:where(), native CSS nesting, and newer pseudo-classes — including the specificity implications each one carries.
- **css-responsive** — Use when building responsive or fluid CSS: container queries (size the component, not the viewport), clamp() for fluid type and spacing, logical properties for internationalization, and why viewport-breakpoint-only design is fading.
- **css-color** — Use when working with color in CSS: oklch() for perceptually-even palettes, color-mix() for computed variants, relative color syntax, light-dark(), color-scheme, and wide-gamut and contrast concerns.
- **css-architecture** — Use when organizing CSS at scale: choosing between BEM, utility-first (Tailwind), CSS Modules, and scoped styles; a modern reset; naming; and the cascade-layer strategy that prevents specificity wars.
- **css-animations** — Use when animating with CSS: keeping it at 60fps by animating transform and opacity (not layout), transitions vs keyframes, entry/exit and scroll-driven animations, and always honoring prefers-reduced-motion.
- **css-dark-mode** — Use when implementing dark mode in CSS: color-scheme, prefers-color-scheme, the light-dark() function, custom-property token themes, a user toggle, and the render-blocking script that prevents the flash of wrong theme.
- **css-performance** — Use when CSS is slow: diagnosing layout thrash and forced reflows, expensive selectors, and fixing them with content-visibility, contain, will-change (sparingly), and shipping less CSS.
