// The single source of truth for what exists.
//
// Each doc is one markdown file in this directory. The SAME files are compiled into
// Claude skills by `scripts/build-skills.mjs`: the site renders them, the skills are
// generated from them, so the two can never drift.

export type Section = 'fundamentals' | 'html' | 'css' | 'meta'

export interface Doc {
  slug: string
  title: string
  /** Shown on cards and used verbatim as the Claude skill `description`. */
  blurb: string
  section: Section
  tags: string[]
  /** If set, this doc is compiled to ~/.claude/skills/<name>/SKILL.md */
  skill?: string
}

export const SECTIONS: Record<Section, { title: string; blurb: string }> = {
  fundamentals: {
    title: 'How the Browser Works',
    blurb:
      'The model every other page assumes: the box model, how the browser turns your markup and styles into pixels, and how the cascade actually resolves.',
  },
  html: {
    title: 'HTML',
    blurb:
      'Markup that means something: semantics, forms, media, metadata, and accessibility — the structure everything else is built on.',
  },
  css: {
    title: 'CSS',
    blurb:
      'Modern CSS as it is in 2026: the cascade and layers, Grid and Flexbox, container queries, :has(), oklch color, and the architecture to keep it maintainable.',
  },
  meta: {
    title: 'Using This as Claude Skills',
    blurb: 'Every page here is also an Agent Skill. How that works, and how to install them.',
  },
}

export const DOCS: Doc[] = [
  // ── Fundamentals ─────────────────────────────────────────────────────────────
  {
    slug: 'rendering',
    title: 'How the Browser Renders a Page',
    blurb:
      'The box model, the pixel pipeline (style → layout → paint → composite), and why some CSS changes are cheap and others force a reflow. The model the rest of the site reasons about.',
    section: 'fundamentals',
    tags: ['box-model', 'reflow', 'repaint', 'composite', 'rendering'],
    skill: 'browser-rendering',
  },

  // ── HTML ─────────────────────────────────────────────────────────────────────
  {
    slug: 'semantic-html',
    title: 'Semantic HTML',
    blurb:
      'Use the element that means what you mean: landmarks, sectioning, lists, and buttons-not-divs. The single highest-leverage accessibility and SEO decision, made for free at author time.',
    section: 'html',
    tags: ['semantics', 'landmarks', 'elements', 'seo', 'a11y'],
    skill: 'semantic-html',
  },
  {
    slug: 'document-metadata',
    title: 'Document & Metadata',
    blurb:
      'The <head> that makes a page work: charset, the viewport meta, title and description, Open Graph, favicons, and lang — the metadata that decides rendering, sharing, and search.',
    section: 'html',
    tags: ['head', 'meta', 'viewport', 'open-graph', 'seo'],
    skill: 'html-metadata',
  },
  {
    slug: 'forms',
    title: 'Forms',
    blurb:
      'Forms that work for everyone: labels tied to inputs, the right input types and autocomplete, native validation before JS, and the accessibility that makes them usable by keyboard and screen reader.',
    section: 'html',
    tags: ['forms', 'labels', 'inputs', 'validation', 'autocomplete'],
    skill: 'html-forms',
  },
  {
    slug: 'media',
    title: 'Images & Media',
    blurb:
      'Responsive, fast, accessible media: srcset and sizes, <picture> with AVIF/WebP, width/height to stop layout shift, lazy loading (and never on the LCP image), and real alt text.',
    section: 'html',
    tags: ['images', 'srcset', 'picture', 'lazy-loading', 'alt'],
    skill: 'html-media',
  },
  {
    slug: 'accessibility',
    title: 'Accessibility',
    blurb:
      'The first rule of ARIA is do not use ARIA: semantic HTML first, roles and labels only to fill gaps, focus management, keyboard operability, and the contrast and motion rules. WCAG made practical.',
    section: 'html',
    tags: ['accessibility', 'aria', 'wcag', 'keyboard', 'focus'],
    skill: 'web-accessibility',
  },
  {
    slug: 'tables',
    title: 'Tables & Structured Data',
    blurb:
      'Data tables done right: th with scope, caption, thead/tbody, and when a table is the correct tool versus abusing one for layout. Plus definition lists and other structured markup.',
    section: 'html',
    tags: ['tables', 'th', 'scope', 'data', 'structure'],
    skill: 'html-tables',
  },

  // ── CSS ──────────────────────────────────────────────────────────────────────
  {
    slug: 'cascade',
    title: 'The Cascade, Specificity & Layers',
    blurb:
      'How CSS actually decides a value: specificity, inheritance, source order, and cascade layers (@layer) that let you tame it. Plus :is()/:where() and why !important is a smell, not a tool.',
    section: 'css',
    tags: ['cascade', 'specificity', 'layers', 'inheritance', 'is-where'],
    skill: 'css-cascade',
  },
  {
    slug: 'layout',
    title: 'Layout: Grid & Flexbox',
    blurb:
      'When to reach for Grid vs Flexbox (it is not either/or), subgrid, intrinsic sizing, and the modern layout patterns that retire the float and position hacks of the past.',
    section: 'css',
    tags: ['grid', 'flexbox', 'subgrid', 'layout', 'sizing'],
    skill: 'css-layout',
  },
  {
    slug: 'custom-properties',
    title: 'Custom Properties',
    blurb:
      'CSS variables done well: theming, the fallback and inheritance rules, scoping, @property for typed animatable vars, and the runtime-token pattern that powers dark mode and design systems.',
    section: 'css',
    tags: ['custom-properties', 'variables', 'theming', 'at-property'],
    skill: 'css-custom-properties',
  },
  {
    slug: 'selectors',
    title: 'Modern Selectors & Nesting',
    blurb:
      ':has() (the parent selector everyone wanted), :is()/:where(), native CSS nesting, and the newer pseudo-classes — with the specificity gotchas each one brings.',
    section: 'css',
    tags: ['selectors', 'has', 'nesting', 'pseudo-classes'],
    skill: 'css-selectors',
  },
  {
    slug: 'responsive',
    title: 'Responsive & Fluid Design',
    blurb:
      'Container queries (size the component, not the viewport), clamp() for fluid type and space, logical properties for internationalization, and why the old breakpoint-only approach is fading.',
    section: 'css',
    tags: ['responsive', 'container-queries', 'clamp', 'logical-properties'],
    skill: 'css-responsive',
  },
  {
    slug: 'color',
    title: 'Modern Color',
    blurb:
      'oklch() for perceptually-even palettes, color-mix() for computed variants, relative color syntax, light-dark(), and the wide-gamut and contrast concerns of color on the modern web.',
    section: 'css',
    tags: ['color', 'oklch', 'color-mix', 'light-dark', 'gamut'],
    skill: 'css-color',
  },
  {
    slug: 'css-architecture',
    title: 'CSS Architecture',
    blurb:
      'Keeping CSS maintainable at scale: BEM vs utility-first vs CSS Modules vs scoped styles, a modern reset, naming, and the layering strategy that stops specificity wars before they start.',
    section: 'css',
    tags: ['architecture', 'bem', 'utility-first', 'css-modules', 'reset'],
    skill: 'css-architecture',
  },
  {
    slug: 'animations',
    title: 'Transitions & Animations',
    blurb:
      'Animation that stays at 60fps: animate transform and opacity (not layout), transitions vs keyframes, the new entry/exit and scroll-driven animations, and always honoring prefers-reduced-motion.',
    section: 'css',
    tags: ['animation', 'transition', 'transform', 'reduced-motion', 'performance'],
    skill: 'css-animations',
  },
  {
    slug: 'dark-mode',
    title: 'Dark Mode',
    blurb:
      'Dark mode without the flash: color-scheme, prefers-color-scheme, the new light-dark() function, custom-property token themes, and the render-blocking script that prevents the wrong-theme flash.',
    section: 'css',
    tags: ['dark-mode', 'color-scheme', 'light-dark', 'theming'],
    skill: 'css-dark-mode',
  },
  {
    slug: 'css-performance',
    title: 'CSS Performance',
    blurb:
      'What actually makes CSS slow: layout thrash, expensive selectors, unmanaged reflows, and the tools to fix them — content-visibility, contain, will-change (used sparingly), and shipping less CSS.',
    section: 'css',
    tags: ['performance', 'content-visibility', 'contain', 'reflow', 'will-change'],
    skill: 'css-performance',
  },

  // ── Meta ─────────────────────────────────────────────────────────────────────
  {
    slug: 'skills',
    title: 'These Docs Are Also Claude Skills',
    blurb:
      'How every page here compiles into an Agent Skill, what the SKILL.md spec requires, and how to install them.',
    section: 'meta',
    tags: ['claude', 'agent-skills', 'skill-md'],
  },
]

export const DOCS_BY_SLUG = new Map(DOCS.map((d) => [d.slug, d]))

// "Applies to" — the browser-support floor a page's advice assumes, so a reader knows whether a
// feature is universally safe or newly Baseline. Verified against the research notes / web-platform data.
export const APPLIES_TO: Record<string, string[]> = {
  rendering: ['Every browser'],
  'semantic-html': ['Every browser'],
  'document-metadata': ['Every browser'],
  forms: ['Every browser'],
  media: ['srcset: universal', 'AVIF: Baseline 2024'],
  accessibility: ['Every browser', 'WCAG 2.2'],
  tables: ['Every browser'],
  cascade: ['@layer: Baseline 2022', ':is/:where: universal'],
  layout: ['Grid/Flex: universal', 'subgrid: Baseline 2024'],
  'custom-properties': ['Vars: universal', '@property: Baseline 2024'],
  selectors: [':has: Baseline 2023', 'nesting: Baseline 2023'],
  responsive: ['Container queries: Baseline 2023', 'clamp: universal'],
  color: ['oklch/color-mix: Baseline 2023', 'light-dark: Baseline 2024'],
  'css-architecture': ['Any CSS'],
  animations: ['Transitions: universal', 'scroll-driven: newer'],
  'dark-mode': ['color-scheme: universal', 'light-dark: Baseline 2024'],
  'css-performance': ['content-visibility: Baseline 2024', 'contain: universal'],
}

// Difficulty level per page. Cool blue→violet tones in the UI, deliberately distinct from the
// warm 🟢🟡🔴 kind-labels used inside the callouts.
export const LEVEL: Record<string, 'Beginner' | 'Intermediate' | 'Advanced'> = {
  rendering: 'Beginner',
  'semantic-html': 'Beginner',
  'document-metadata': 'Beginner',
  forms: 'Intermediate',
  media: 'Intermediate',
  accessibility: 'Intermediate',
  tables: 'Beginner',
  cascade: 'Advanced',
  layout: 'Intermediate',
  'custom-properties': 'Intermediate',
  selectors: 'Intermediate',
  responsive: 'Intermediate',
  color: 'Advanced',
  'css-architecture': 'Advanced',
  animations: 'Intermediate',
  'dark-mode': 'Intermediate',
  'css-performance': 'Advanced',
}

// Lazy per-page markdown load (keeps the entry bundle small — an eager glob would inline every page).
const loaders = import.meta.glob('./*.md', {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>

const loaderBySlug = new Map(
  Object.entries(loaders).map(([path, load]) => [
    path.replace(/^\.\//, '').replace(/\.md$/, ''),
    load,
  ]),
)

export function loadBody(slug: string): Promise<string> | undefined {
  return loaderBySlug.get(slug)?.()
}

export function docsInSection(section: Section): Doc[] {
  return DOCS.filter((d) => d.section === section)
}
