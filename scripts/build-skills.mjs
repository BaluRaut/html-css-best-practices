// Compile the site's content into Claude Agent Skills.
//
// One source of prose, two outputs: the Vite site renders src/content/*.md, and this
// script turns the same files into skills/<name>/SKILL.md. They cannot drift because
// there is only one copy of the text.
//
// The frontmatter targets the INTERSECTION of the three skill authorities (the
// agentskills.io open standard, the Claude API contract, and Claude Code): always a
// kebab-case `name` matching the directory, always a `description` under 1024 chars
// that leads with WHEN to use the skill (the description is what decides whether the
// skill ever triggers, and it gets truncated, so the trigger goes first).
//
// Usage:  node scripts/build-skills.mjs         # writes ./skills/
//         node scripts/build-skills.mjs --install # also copies into ~/.claude/skills/

import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const CONTENT = join(ROOT, 'src/content')
const OUT = join(ROOT, 'skills')

// Which docs become skills, and the description that drives their triggering.
// Kept in step with the `skill` field in src/content/registry.ts.
const SKILLS = [
  { name: 'browser-rendering', src: 'rendering', description: 'Use when reasoning about how the browser renders a page or why some CSS is slow: the box model, the style→layout→paint→composite pipeline, what forces a reflow vs a cheap repaint/composite, and stacking contexts. The model behind the CSS performance advice.' },
  { name: 'semantic-html', src: 'semantic-html', description: 'Use when writing HTML markup: choosing the semantic element (header/nav/main/article/section/aside/footer, lists, button vs div), document outline, and landmarks. The highest-leverage accessibility and SEO decision, made at author time.' },
  { name: 'html-metadata', src: 'document-metadata', description: 'Use when writing the HTML <head>: charset, the viewport meta, title and meta description, Open Graph/Twitter cards, favicons, canonical URLs, and lang. The metadata that controls rendering, sharing previews, and search.' },
  { name: 'html-forms', src: 'forms', description: 'Use when building HTML forms: associating labels with inputs, choosing input types and autocomplete tokens, native constraint validation before JavaScript, fieldset/legend, and the accessibility that makes forms usable by keyboard and screen reader.' },
  { name: 'html-media', src: 'media', description: 'Use when adding images or media to HTML: srcset and sizes for responsive images, <picture> with AVIF/WebP, width/height to prevent layout shift, lazy loading (and never on the LCP image), fetchpriority, and writing real alt text.' },
  { name: 'web-accessibility', src: 'accessibility', description: 'Use when making a web UI accessible: semantic HTML first (the first rule of ARIA is do not use ARIA), roles and labels only to fill gaps, focus management and keyboard operability, visible focus, color contrast, and prefers-reduced-motion. WCAG 2.2 made practical.' },
  { name: 'html-tables', src: 'tables', description: 'Use when marking up tabular data in HTML: th with scope, caption, thead/tbody/tfoot, header associations, and knowing when a table is correct versus abusing one for layout. Plus definition lists and other structured markup.' },
  { name: 'css-cascade', src: 'cascade', description: 'Use when CSS specificity or the cascade is fighting you: how a value is actually resolved (origin, layers, specificity, source order), cascade layers (@layer), inheritance, :is()/:where() for controlling specificity, and why !important is a smell.' },
  { name: 'css-layout', src: 'layout', description: 'Use when building CSS layout: choosing Grid vs Flexbox (and combining them), subgrid, intrinsic sizing, gap, and the modern layout patterns that replace float and absolute-position hacks.' },
  { name: 'css-custom-properties', src: 'custom-properties', description: 'Use when working with CSS custom properties (variables): theming and design tokens, the fallback and inheritance rules, scoping, and @property for typed, animatable custom properties. The pattern behind dark mode and design systems.' },
  { name: 'css-selectors', src: 'selectors', description: 'Use when writing modern CSS selectors: :has() (the parent selector), :is()/:where(), native CSS nesting, and newer pseudo-classes — including the specificity implications each one carries.' },
  { name: 'css-responsive', src: 'responsive', description: 'Use when building responsive or fluid CSS: container queries (size the component, not the viewport), clamp() for fluid type and spacing, logical properties for internationalization, and why viewport-breakpoint-only design is fading.' },
  { name: 'css-color', src: 'color', description: 'Use when working with color in CSS: oklch() for perceptually-even palettes, color-mix() for computed variants, relative color syntax, light-dark(), color-scheme, and wide-gamut and contrast concerns.' },
  { name: 'css-architecture', src: 'css-architecture', description: 'Use when organizing CSS at scale: choosing between BEM, utility-first (Tailwind), CSS Modules, and scoped styles; a modern reset; naming; and the cascade-layer strategy that prevents specificity wars.' },
  { name: 'css-animations', src: 'animations', description: 'Use when animating with CSS: keeping it at 60fps by animating transform and opacity (not layout), transitions vs keyframes, entry/exit and scroll-driven animations, and always honoring prefers-reduced-motion.' },
  { name: 'css-dark-mode', src: 'dark-mode', description: 'Use when implementing dark mode in CSS: color-scheme, prefers-color-scheme, the light-dark() function, custom-property token themes, a user toggle, and the render-blocking script that prevents the flash of wrong theme.' },
  { name: 'css-performance', src: 'css-performance', description: 'Use when CSS is slow: diagnosing layout thrash and forced reflows, expensive selectors, and fixing them with content-visibility, contain, will-change (sparingly), and shipping less CSS.' },
]

const MAX_DESCRIPTION = 1024 // open-standard limit

function frontmatter({ name, description }) {
  if (description.length > MAX_DESCRIPTION) {
    throw new Error(`description for "${name}" is ${description.length} chars (> ${MAX_DESCRIPTION})`)
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64) {
    throw new Error(`name "${name}" is not valid kebab-case (<=64 chars, no leading/trailing hyphen)`)
  }
  // description is single-line and quoted so a colon or '#' can't break the YAML.
  const desc = JSON.stringify(description)
  return `---\nname: ${name}\ndescription: ${desc}\nmetadata:\n  source: https://baluraut.github.io/html-css-best-practices/${SKILLS.find((s) => s.name === name).src}\n---\n`
}

function build() {
  rmSync(OUT, { recursive: true, force: true })
  mkdirSync(OUT, { recursive: true })

  for (const skill of SKILLS) {
    const body = readFileSync(join(CONTENT, `${skill.src}.md`), 'utf8').trim()
    const dir = join(OUT, skill.name)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'SKILL.md'), `${frontmatter(skill)}\n${body}\n`)
    console.log(`  ✓ skills/${skill.name}/SKILL.md  (${body.split('\n').length} lines)`)
  }

  writeFileSync(
    join(OUT, 'README.md'),
    [
      '# React Best Practices — Claude Skills',
      '',
      'Generated from the reference site by `scripts/build-skills.mjs`. Do not edit by hand —',
      'edit `src/content/*.md` and re-run the build.',
      '',
      '## Install',
      '',
      '```bash',
      '# personal skills (available in every project)',
      'cp -r skills/* ~/.claude/skills/',
      '',
      '# or, project-scoped (checked in with a repo)',
      'cp -r skills/* .claude/skills/',
      '```',
      '',
      'Claude loads a skill when your request matches its `description`. Nothing to import.',
      '',
      '## Skills',
      '',
      ...SKILLS.map((s) => `- **${s.name}** — ${s.description}`),
      '',
    ].join('\n'),
  )

  console.log(`\nBuilt ${SKILLS.length} skills → ${OUT}`)

  if (process.argv.includes('--install')) {
    const target = join(homedir(), '.claude', 'skills')
    mkdirSync(target, { recursive: true })
    for (const skill of SKILLS) {
      cpSync(join(OUT, skill.name), join(target, skill.name), { recursive: true })
    }
    console.log(`Installed ${SKILLS.length} skills → ${target}`)
  }
}

if (!existsSync(CONTENT)) {
  console.error(`content dir not found: ${CONTENT}`)
  process.exit(1)
}
build()
