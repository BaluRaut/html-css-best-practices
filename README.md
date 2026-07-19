# HTML & CSS Best Practices

A current, verified reference for **modern HTML and CSS** — semantics, forms, accessibility, Grid,
container queries, `:has()`, `oklch()`, dark mode — taught through **live, runnable previews**.
Every page is also a **Claude Code skill**.

**Live:** https://baluraut.github.io/html-css-best-practices/

## Why this exists

Most HTML/CSS advice on the web predates the last few years of the platform — container queries,
cascade layers, `:has()`, `oklch()`, `light-dark()`, subgrid, `content-visibility`. Every feature
here notes its **Baseline / browser-support floor** (universal vs newly interoperable), checked
against MDN, web.dev, and caniuse — so you know what's actually safe to ship.

And because CSS is *visual*, the examples **render live** in a sandboxed preview next to the code —
you see `:has()`, Grid, and `oklch()` actually work, not just read them.

The companion to [Frontend Best Practices](https://baluraut.github.io/frontend-best-practices/)
(React / TypeScript / JavaScript).

## One source, two outputs

Content lives once, in [`src/content/*.md`](src/content/). The Vite + MUI site renders it, and
[`scripts/build-skills.mjs`](scripts/build-skills.mjs) compiles the same files into
`skills/<name>/SKILL.md` Agent Skills. They can't drift.

## Use the skills

```bash
npm run skills           # regenerate skills/ from src/content
npm run skills:install   # regenerate and copy into ~/.claude/skills/
```

Or copy the pre-built [`skills/`](skills/) directory straight in:

```bash
cp -r skills/* ~/.claude/skills/     # personal, all projects
cp -r skills/* .claude/skills/       # project-scoped, checked into a repo
```

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # tsc -b && vite build → dist/
```

## Deploy

Pushing to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): it builds the
site, regenerates the skills, and publishes `dist/` to GitHub Pages. One-time: **Settings → Pages →
Source: GitHub Actions**.

## License

MIT
