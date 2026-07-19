// Build CONSOLIDATED, one-file-per-technology Claude skills from the same src/content.
//
// The granular skills (build-skills.mjs) trigger precisely; these bundles are the
// comprehensive per-tech references — one SKILL.md each for CSS and HTML. Same single
// source of prose, so they can never drift from the site.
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
      'Use for any CSS work — layout, the cascade, theming, responsive design, color, animation, dark mode, or performance. A consolidated, Baseline-verified best-practices reference for modern CSS (2026): Grid/Flexbox, cascade layers, custom properties, :has() and nesting, container queries, oklch, and architecture — with bad-vs-good examples and browser-support notes.',
    slugs: [
      'rendering', 'cascade', 'layout', 'custom-properties', 'selectors',
      'responsive', 'color', 'css-architecture', 'animations', 'dark-mode', 'css-performance',
    ],
  },
  {
    name: 'html',
    title: 'HTML',
    description:
      'Use for any HTML work — semantic markup, document metadata and the <head>, forms, images and media, accessibility, or tables. A consolidated best-practices reference: the right element for the job, landmarks and heading hierarchy, labelled accessible forms, responsive media, ARIA (and when not to use it), and WCAG 2.2 made practical.',
    slugs: ['semantic-html', 'document-metadata', 'forms', 'media', 'accessibility', 'tables'],
  },
]

function slugAnchor(title) {
  return title.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-')
}

// Demote every heading one level — but ONLY outside fenced code blocks, so a `#` comment inside a
// ```preview or ```css block is not mistaken for a heading and corrupted.
function demoteHeadings(md) {
  let inFence = false
  return md
    .split('\n')
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence
        return line
      }
      if (!inFence && /^#{1,5}\s/.test(line)) return `#${line}`
      return line
    })
    .join('\n')
}

function build() {
  rmSync(OUT, { recursive: true, force: true })
  mkdirSync(OUT, { recursive: true })

  for (const tech of TECHS) {
    const parts = []
    const toc = []
    for (const slug of tech.slugs) {
      let body
      try {
        body = readFileSync(join(CONTENT, `${slug}.md`), 'utf8').trim()
      } catch {
        console.warn(`  ! ${tech.name}: missing ${slug}.md — skipped`)
        continue
      }
      // Demote every heading one level so the page's H1 becomes an H2 section and the file keeps one H1.
      const h1 = body.match(/^#\s+(.+)$/m)?.[1] ?? slug
      toc.push(`- [${h1}](#${slugAnchor(h1)})`)
      parts.push(demoteHeadings(body))
    }

    const frontmatter =
      `---\n` +
      `name: ${tech.name}\n` +
      `description: ${JSON.stringify(tech.description)}\n` +
      `metadata:\n  source: ${SITE}\n---\n`

    const header =
      `# ${tech.title} — Best Practices (consolidated)\n\n` +
      `A single-file, Baseline-verified ${tech.title} reference, consolidated from ` +
      `[${SITE.replace('https://', '')}](${SITE}/). Every rule is labelled 🟢 best practice / ` +
      `🟡 optimization / 🔴 advanced-gotcha, with bad-vs-good examples and browser-support notes. ` +
      `\`\`\`preview blocks are live-rendered demos on the site; here they read as code. ` +
      `These are guidelines and trade-offs, not laws.\n\n` +
      `## Contents\n\n${toc.join('\n')}\n\n---\n`

    const md = `${frontmatter}\n${header}\n${parts.join('\n\n---\n\n')}\n`
    const dir = join(OUT, tech.name)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'SKILL.md'), md)
    console.log(`  ✓ tech-skills/${tech.name}/SKILL.md  (${md.split('\n').length} lines, ${tech.slugs.length} pages)`)
  }

  console.log(`\nBuilt ${TECHS.length} consolidated tech skills → ${OUT}`)

  if (process.argv.includes('--install')) {
    const target = join(homedir(), '.claude', 'skills')
    mkdirSync(target, { recursive: true })
    for (const tech of TECHS) {
      cpSync(join(OUT, tech.name), join(target, tech.name), { recursive: true })
    }
    console.log(`Installed ${TECHS.length} tech skills → ${target}`)
  }
}

build()
