// Build CONSOLIDATED, one-skill-per-technology Claude skills using PROGRESSIVE DISCLOSURE:
// a lean SKILL.md (principles + how-to + a reference index) plus a references/ folder holding
// the detailed pages, which Claude reads on demand. This is the real Agent Skills mechanism —
// there is no `@include`; SKILL.md points at reference files and the model loads them when needed.
//
//   node scripts/build-tech-skills.mjs            # writes ./tech-skills/
//   node scripts/build-tech-skills.mjs --install  # also copies into ~/.claude/skills/

import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const CONTENT = join(ROOT, 'src/content')
const OUT = join(ROOT, 'tech-skills')
const SITE = 'https://baluraut.github.io/html-css-best-practices'

const TECHS = [
  {
    name: 'css',
    title: 'CSS',
    description:
      'Apply modern CSS best practices when writing, reviewing, or refactoring styles — layout (Grid/Flexbox), the cascade and specificity, cascade layers, custom properties, :has() and nesting, container queries, oklch color, responsive/fluid design, animation, dark mode, and performance. Baseline-verified for 2026. Read the referenced files for detail.',
    perf: [
      'animate only transform and opacity (composite-only, 60fps); animating layout props (width/top/margin) causes jank',
      'forced synchronous layout / layout thrash (reading offsetHeight then writing in a loop) — the real slow path, not selectors',
      'skip offscreen work with content-visibility:auto + contain-intrinsic-size on long pages',
      'ship less CSS; avoid @import (it blocks); will-change only sparingly (it creates layers, not free speed)',
    ],
    slugs: [
      'rendering', 'cascade', 'layout', 'custom-properties', 'selectors',
      'responsive', 'color', 'css-architecture', 'animations', 'dark-mode', 'css-performance',
    ],
  },
  {
    name: 'html',
    title: 'HTML',
    description:
      'Apply modern HTML best practices when writing or reviewing markup — semantic elements and landmarks, document metadata and the <head>, accessible forms, responsive images and media, ARIA (and when not to use it), tables, and WCAG 2.2 accessibility. Read the referenced files for detail.',
    perf: [
      'set width/height (or aspect-ratio) on media to prevent layout shift (CLS)',
      'lazy-load below-the-fold images, never the LCP image (use fetchpriority="high" there)',
      'serve modern formats (AVIF/WebP via <picture>) and right-sized images with srcset/sizes',
      'defer/async non-critical scripts; preconnect/preload the critical-path origins and LCP resource',
    ],
    slugs: ['semantic-html', 'document-metadata', 'forms', 'media', 'accessibility', 'tables'],
  },
]

const CORE_PRINCIPLES = `## Core principles

- Prefer semantic, accessible, maintainable markup and styles over clever or terse ones.
- Use a modern feature when its browser support fits your target — and state the Baseline/support floor when it matters.
- **These are guidelines and trade-offs, not laws.** Every optimization here says when *not* to apply it.
- Accessibility is not optional polish; it is correctness. Semantic HTML first, ARIA only to fill genuine gaps.
- Prefer platform features (intrinsic layout, container queries, color-scheme) over hand-rolled or JS workarounds.`

const CODE_REVIEW = `## When reviewing markup or styles

1. Name the issue (e.g. "div acting as a button — not keyboard-accessible", "id used for styling", "!important").
2. Explain *why* it's a problem — the a11y failure, the specificity war, the layout shift — not just "not idiomatic".
3. Suggest the recommended approach with a minimal change; preserve the visual/behavioral result.
4. Distinguish a real defect (a11y break, broken layout) from a preference — don't inflate style into blockers.`

const REFACTORING = `## When refactoring CSS/HTML

Preserve the rendered result. Replace non-semantic markup with the right element, reduce specificity and
nesting, replace magic numbers with tokens/custom properties, prefer intrinsic layout over media queries,
and delete dead rules. Make the smallest change that achieves the goal.`

const OUTPUT = `## Output expectations

Generated markup and styles should be semantic, accessible (labels, roles, focus, contrast), responsive,
valid, and use modern platform features appropriate to the support target — with the support floor noted
when a feature is newly Baseline.`

function firstPara(md) {
  const lines = md.split('\n')
  let started = false
  const buf = []
  for (const line of lines) {
    if (/^#\s/.test(line)) { started = true; continue }
    if (!started) continue
    if (line.trim() === '') { if (buf.length) break; else continue }
    if (/^[#>|`\-*]/.test(line.trim())) { if (buf.length) break; else continue }
    buf.push(line.trim())
  }
  return buf.join(' ').replace(/\s+/g, ' ').slice(0, 180)
}

function build() {
  rmSync(OUT, { recursive: true, force: true })
  mkdirSync(OUT, { recursive: true })

  for (const tech of TECHS) {
    const dir = join(OUT, tech.name)
    const refDir = join(dir, 'references')
    mkdirSync(refDir, { recursive: true })

    const index = []
    for (const slug of tech.slugs) {
      let body
      try {
        body = readFileSync(join(CONTENT, `${slug}.md`), 'utf8').trim()
      } catch {
        console.warn(`  ! ${tech.name}: missing ${slug}.md — skipped`)
        continue
      }
      writeFileSync(join(refDir, `${slug}.md`), `${body}\n`)
      const title = body.match(/^#\s+(.+)$/m)?.[1] ?? slug
      index.push(`- **[${title}](references/${slug}.md)** — ${firstPara(body)}`)
    }

    const perf =
      `## Performance priorities\n\nOptimize only when it helps. In rough order of real-world impact:\n\n` +
      tech.perf.map((p, i) => `${i + 1}. ${p}`).join('\n') +
      `\n\nDo not introduce complexity without a measurable benefit.`

    const skill =
      `---\n` +
      `name: ${tech.name}\n` +
      `description: ${JSON.stringify(tech.description)}\n` +
      `metadata:\n  source: ${SITE}\n---\n\n` +
      `# ${tech.title} Best Practices\n\n` +
      `Apply these when writing, reviewing, or refactoring ${tech.title}. Each rule on the reference pages ` +
      `is labelled 🟢 best practice / 🟡 optimization / 🔴 advanced-gotcha, with a bad-vs-good example, a ` +
      `"when not to", and its browser-support floor. Sourced from ` +
      `[${SITE.replace('https://', '')}](${SITE}/).\n\n` +
      `${CORE_PRINCIPLES}\n\n` +
      `## Reference files\n\n` +
      `Read the file for the topic you're working on — each is a focused, self-contained guide:\n\n` +
      `${index.join('\n')}\n\n` +
      `${CODE_REVIEW}\n\n${REFACTORING}\n\n${perf}\n\n${OUTPUT}\n`

    writeFileSync(join(dir, 'SKILL.md'), skill)
    console.log(`  ✓ ${tech.name}: SKILL.md (${skill.split('\n').length} lines) + ${index.length} reference files`)
  }

  console.log(`\nBuilt ${TECHS.length} progressive-disclosure tech skills → ${OUT}`)

  if (process.argv.includes('--install')) {
    const target = join(homedir(), '.claude', 'skills')
    mkdirSync(target, { recursive: true })
    for (const tech of TECHS) {
      rmSync(join(target, tech.name), { recursive: true, force: true })
      cpSync(join(OUT, tech.name), join(target, tech.name), { recursive: true })
    }
    console.log(`Installed ${TECHS.length} tech skills → ${target}`)
  }
}

build()
