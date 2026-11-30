# Computed Cloud

Public source for [computedcloud.com](https://computedcloud.com): Samuel McAravey's personal site, technical blog, portfolio, and a small set of browser-based engineering tools.

The site is opinionated on purpose. It is a content-first Astro project for practical writing about systems, integrations, reliability, and the kind of failures that show up after the demo works.

## What is in this repo

- A public blog built from Markdown in `src/content/blog/`
- A portfolio page that highlights selected work, writing, and resume material
- A small tools section for day-to-day engineering utilities
- Editorial notes, research files, and Codex skills used to draft and refine posts

## Stack

- Astro 7
- React 19
- Tailwind CSS 4
- Cloudflare Workers static asset deployment
- Locally bundled fonts through the Astro Fonts API
- Astro-generated Content Security Policy
- Pagefind for local search
- Mermaid and Expressive Code for diagrams and code presentation

## Quick start

Prerequisites:

- Node.js 22.23.4+
- npm

Install and run locally:

```bash
npm install
npm run dev
```

Build and preview:

```bash
npm run build
npm run preview
```

## Draft behavior

There are two different "not published yet" states in this repo.

1. Posts in `src/content/blog/` with `draft: true`
   These are part of the Astro content collection, but they are hidden by default. They only render locally when `PUBLIC_SHOW_DRAFTS=true` and the site is running in dev mode.

2. Files in `src/content_inprogress/`
   These are repo-visible working files but not part of the Astro content collection at all, so they are never built into the site.

Preview collection drafts locally in PowerShell:

```powershell
$env:PUBLIC_SHOW_DRAFTS = "true"
npm run dev
```

## Repository map

- `src/content/blog/`
  Published posts and collection-backed drafts
- `src/content_inprogress/`
  In-progress articles that should stay out of the built site
- `src/pages/`
  Astro routes for the home page, blog, tags, portfolio, search, RSS, and tools
- `src/components/`
  Site chrome, blog UI, and browser-based tools
- `src/utils/`
  Draft filtering, tag normalization, Markdown transforms, and figure/callout helpers
- `notes/`
  Editorial roadmap, per-post backlog, note capture templates, outlines, and research notes
- `.codex/skills/`
  Reusable Codex instructions for drafting, polishing, checking blog posts, and capturing notes
- `public/assets/`
  Blog and portfolio assets
- `scripts/`
  Content and repo maintenance helpers

More detail lives in [docs/repository-guide.md](docs/repository-guide.md) and [docs/editorial-workflow.md](docs/editorial-workflow.md).

## Writing workflow

The repo keeps both published content and the editorial process close together:

- `notes/blog-backlog.yml` is the per-post source of truth
- `notes/plan.md` is the high-level roadmap
- `notes/how-to.md` documents the drafting workflow
- `notes/note-brief-template.md` is the quick capture template for notes
- `notes/research/` and `notes/outlines/` hold supporting material for upcoming posts
- `.codex/skills/make-note` is the fast path for short published notes

For publishable posts:

1. Define the angle and constraints in `notes/blog-backlog.yml`
2. Add outline or research notes under `notes/`
3. Draft the post in `src/content/blog/` with `draft: true`
4. Run the content checks
5. Publish by setting `draft: false` when the post is ready

For rougher work that should not be part of the site build yet, keep it in `src/content_inprogress/`.

## Content checks

This repo has a few lightweight scripts for keeping posts consistent:

- `pwsh scripts/check-ascii.ps1`
- `pwsh scripts/normalize-punctuation.ps1`
- `pwsh scripts/check-ai-tells.ps1`
- `pwsh scripts/check-blog-accessibility.ps1`
- `npm run a11y`

## Deployment

The site is built with `npm run build` and deployed as static assets through Cloudflare Workers. The current production URL is [computedcloud.com](https://computedcloud.com).

## Scheduled publishing

Blog posts and site notes can be merged before they should be public. Add an
ISO 8601 `publishAt` value with an explicit UTC offset. The production build
omits scheduled content from direct routes, archives, tags, RSS, search, and
the portfolio until that time has passed.

```yaml
pubDate: 2026-12-07
publishAt: 2026-12-07T08:00:00-07:00
draft: false
```

The `Scheduled publish` GitHub Actions workflow asks Cloudflare to rebuild near
the start of each hour. Configure a Cloudflare Workers Builds deploy hook as the
`CLOUDFLARE_DEPLOY_HOOK_URL` GitHub Actions secret. Publication can lag the
requested time by the workflow queue time plus the Cloudflare build time.

`draft: true` still overrides `publishAt`. For a local preview of drafts and
future content, run the development server with `PUBLIC_SHOW_DRAFTS=true`.

## Fonts and browser security

Inter, Space Grotesk, and IBM Plex Mono are installed from pinned Fontsource
packages and emitted as site-owned WOFF2 assets by Astro. Visitors do not make
requests to Google Fonts or another font CDN.

Astro generates a Content Security Policy for every HTML page. Inline scripts
and style elements are build-time hashed. Inline style attributes remain
allowed because several interactive tools set layout values dynamically.
Browser tools may connect to HTTPS endpoints because DNS lookup, public IP,
HTTP ping, and Cloud Init imports are explicit user-facing features.

Google Tag Manager is not included. For analytics, enable Cloudflare Web
Analytics with automatic setup for `computedcloud.com`. The CSP permits the
Cloudflare beacon script and same-origin `/cdn-cgi/rum` submissions without
placing a site token in this repository.

## Build environment

Astro 7.4 requires Node.js 22.23.4 or newer. The repository pins that minimum in
`package.json` and `.node-version`.

Use `npm run build:timings` when diagnosing build performance. The Cloud Init
page currently resolves APT signing keys during normal builds. Set
`SKIP_APT_KEY_FETCH=true` only for an offline diagnostic build; preset keys will
be empty in that output and must not be deployed as the production site.

## Conventions

- Keep blog posts, skills, and notes ASCII-only where practical
- Do not commit secrets, credentials, or environment-specific tokens
- Treat claims in posts as facts to verify, not marketing copy
- Prefer small, explicit content and tooling changes over heavy abstraction

## License

This repository uses a split license.

- Source code, configuration, and automation scripts are licensed under [Apache-2.0](LICENSE).
- Blog posts, notes, outlines, research files, docs, and other editorial prose are licensed under [CC BY-NC-ND 4.0](LICENSE-CONTENT).
- Personal documents, trademarks, logos, and third-party assets are excluded from the default licenses unless a file or directory says otherwise.

See [NOTICE](NOTICE) for the repo-level summary.
