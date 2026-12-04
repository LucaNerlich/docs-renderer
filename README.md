# docs-renderer

Static documentation site for Markdown. Vite + React + React Spectrum, with a build-time content pipeline.

- Reads pages from `docs/` and prerenders every route to static HTML.
- Trailing-slash routes; optional frontmatter `slug`; duplicate routes fail the build.
- Shared topbar/sidebar via nginx SSI; article bodies stay out of the prod client bundle (`vite` serve keeps `page.html` for HMR).
- Local Fuse.js search index; Mermaid → SVG via [Pele](https://pele.run); optional sharp image optimize.
- Demo islands via `{{demo:Name}}` shortcodes (no MDX). UI: [React Spectrum 2](https://react-spectrum.adobe.com/).

## Architecture

```mermaid
flowchart LR
  subgraph sources [Sources]
    MD["docs/*.md + config.yaml"]
    RED["redirects.ts"]
    PUB["public/"]
  end

  subgraph pipeline [Build-time pipeline]
    DOCS["docsPlugin\nscan · markdown · Pele · demos\nnav · search · redirect validate"]
    CLIENT["Vite client build"]
    SSR["Vite SSR build"]
    PRERENDER["prerender.mjs\nHTML + SSI chrome"]
    IMG["optimizeImagesPlugin\nsharp"]
  end

  subgraph output [Static output]
    DIST["dist/\npages · chrome · search-index\nnginx-redirects.conf · assets"]
  end

  subgraph serve [Serve]
    NGINX["nginx\nSSI · 301s · static files"]
  end

  MD --> DOCS
  RED --> DOCS
  PUB --> CLIENT
  DOCS --> CLIENT
  DOCS --> SSR
  CLIENT --> IMG
  CLIENT --> PRERENDER
  SSR --> PRERENDER
  IMG --> DIST
  PRERENDER --> DIST
  DIST --> NGINX
```

## Screenshots

![Documentation home page with the collapsible sidebar and table of contents](screenshots/home.webp)

| Search | Dark mode |
| --- | --- |
| ![Fuzzy search palette showing section-level results](screenshots/search.webp) | ![Quadratic equations page in dark mode with a Mermaid diagram](screenshots/quadratic-dark.webp) |

<p align="center">
  <img src="screenshots/mobile.webp" width="320" alt="Mobile navigation drawer" />
</p>

## Quick start

```sh
npm install
npm run start   # or: npm run dev
npm run build
npm run preview
```

`start` / `dev` run Vite with HMR (docs + `config.yaml` trigger full reload). `preview` expands SSI includes so local preview matches Coolify/nginx.

## Build

`npm run build` is:

```sh
tsc -b && vite build && vite build --ssr src/entry-server.tsx --outDir dist-ssr && node scripts/prerender.mjs
```

```mermaid
flowchart TD
  T["tsc -b"] --> VC["vite build (client)"]
  VC --> VS["vite build --ssr → dist-ssr"]
  VS --> PR["scripts/prerender.mjs"]
  PR --> DONE["dist/ ready · dist-ssr removed"]

  subgraph clientPlugins [During client Vite build]
    DP["docsPlugin\nvirtual:docs · search-index.json\nnginx-redirects.conf"]
    REACT["react + React Compiler"]
    OPT["optimizeImagesPlugin\ncloseBundle: sharp on dist rasters"]
  end

  VC --- DP
  VC --- REACT
  VC --- OPT

  subgraph prerenderSteps [prerender.mjs]
    CH["Write assets/chrome/{topbar,sidebar}.html"]
    PG["SSR each route → index.html with SSI includes"]
    NF["Write 404.html"]
    RM["Remove dist-ssr"]
  end

  PR --- CH
  PR --- PG
  PR --- NF
  PR --- RM
```

Skip image optimize with `DOCS_OPTIMIZE_IMAGES=0`. Override with `DOCS_IMAGE_MAX_WIDTH` (default 1920) and `DOCS_IMAGE_QUALITY` (default 80).

## Docker

```sh
docker build -t docs-renderer .
docker run --rm -p 8080:80 docs-renderer
```

Node builds `dist/`; nginx serves it with SSI, clean directory routes, asset caching, `404.html`, and exact-match `301`s from `nginx-redirects.conf`.

## Project layout

```text
docs/                      Markdown + folder config.yaml
redirects.ts               Typed redirect inventory → nginx 301s
plugins/docs.ts            Scanner, markdown, nav, search index
plugins/routes.ts          Trailing-slash + slug helpers
plugins/redirects.ts       Validate + emit nginx redirects
plugins/demo-shortcode.ts  {{demo:Name}} → island placeholder
plugins/optimize-images.ts sharp resize/re-encode in dist/
plugins/ssi-preview.ts     Expand SSI for vite preview
scripts/prerender.mjs      Static HTML + shared chrome SSI
scripts/chrome-ssi.mjs     SSI include helpers
docker/nginx.conf          SSI + redirects.d include
src/                       React app, demos, styles
```

## Writing pages

Each `docs/**/*.md` file is one page. Default route follows the path (always trailing slash):

| File | Route |
| --- | --- |
| `docs/index.md` | `/` |
| `docs/arithmetic/fractions.md` | `/arithmetic/fractions/` |
| `docs/algebra/index.md` | `/algebra/` |
| `docs/demos/08-slug-example.md` with `slug: /examples/custom-slug/` | `/examples/custom-slug/` |

First `#` heading is the title (removed from the body); otherwise the file name is used. Duplicate public routes **fail the build**.

### Frontmatter

```yaml
---
title: Solving quadratic equations
description: Used for search results and page metadata.
order: 2
slug: /algebra/quadratic-equations/
draft: false
hidden: false
---
```

| Key | Meaning |
| --- | --- |
| `title` | Overrides the first heading |
| `description` | Metadata and search description |
| `order` | Sort among siblings |
| `slug` | Public URL override (`/…/`). Sidebar still follows the filesystem folder |
| `draft` | Excluded from the build |
| `hidden` | Built and searchable, omitted from nav / prev-next |

### Folder `config.yaml`

```yaml
title: Arithmetic
order: 10
expanded: true
```

Same keys as pages (`title`, `order`, `draft`, `hidden`), plus:

| Key | Meaning |
| --- | --- |
| `description` | Site description when used in `docs/config.yaml` |
| `expanded` | Sidebar folder starts open (`true`). Default is collapsed |

`draft` / `hidden` inherit; a draft folder cannot be re-enabled by a child. Unordered items sort after ordered ones, then by title. Folder index pages default to first in their folder.

Sidebar folders are **collapsed by default at every nesting level** in shared SSI chrome and on first client paint. `expanded: true` opts in only that folder — nested children stay collapsed unless they also set `expanded: true`. After hydrate, a stored `localStorage` collapse set (`docs-collapsed-folders-v2`) wins when present; otherwise the defaults apply (collapsed, plus `expanded: true` folders, plus ancestors of the current route so the active page stays visible).

Demo content: `docs/arithmetic/` sets `expanded: true` (nested `docs/arithmetic/extra/` still starts collapsed); `docs/algebra/advanced/` is a nested folder without `expanded`; `docs/internal/` is hidden; `docs/archive/` is draft.

### Redirects (`redirects.ts`)

```ts
type Redirect = { from: string | string[]; to: string }

export const redirects: Redirect[] = [
  { from: '/demos/08-slug-example/', to: '/examples/custom-slug/' },
  { from: ['/legacy/slug-demo/', '/old/examples/custom-slug/'], to: '/examples/custom-slug/' },
]
```

Build normalizes paths, **fails** on duplicates / shadowed routes / missing targets / cycles / self-redirects, and emits `dist/nginx-redirects.conf`. Docker installs that fragment for real HTTP 301s. HTML meta-refresh stubs are fallback-only for hosts without nginx. Keep `redirects.ts` as the single source of truth.

## Markdown

GFM (tables, task lists, fenced code). Code is highlighted at build time. Relative `.md` links rewrite to routes; external links open in a new tab; links to drafts warn.

### Mermaid

````md
```mermaid
flowchart LR
  A[Equation] --> B[Simplify] --> C[Solve]
```
````

Rendered to inline SVG at build time. Theme colors come from `.mermaid-diagram` CSS variables (light/dark without re-render).

### Demo islands

Shortcode alone in its own paragraph:

```md
{{demo:CounterDemo}}
```

Unknown names or inline shortcodes **fail the build**. Register in `src/demos/names.ts` + `src/demos/registry.ts`, then hydrate client-side (code-split). Not MDX — see `docs/demos/islands.md`.

## Search

`dist/search-index.json` — one entry per section, body text capped at 600 characters. Fuse.js in the browser.

- `Ctrl/Cmd+K`, or `/` when not in an input
- Arrows + Enter to open
- Hidden pages searchable; drafts are not

## Static output

```text
dist/index.html
dist/<route>/index.html
dist/assets/chrome/{topbar,sidebar}.html
dist/search-index.json
dist/nginx-redirects.conf
dist/404.html
dist/assets/...
```

Pages keep article markup inline and SSI-include shared chrome. After hydrate, the client updates active nav and applies folder-collapse prefs. Unknown URLs should serve `404.html`; if a host falls back to another page, the client uses `data-route` on `<html>` to recover without a hydration error.

## Theme

Tokens in `src/index.css` (`:root` / `html[data-theme="dark"]`). Layout/search: `src/styles/app.css`. Markdown/Mermaid: `src/styles/markdown.css`. Light/dark toggle follows OS preference and stores the choice in `localStorage`.

## Notes

- Put images in `public/` with absolute paths (`/diagram.png`). Relative images under `docs/` are not copied.
- No MDX or LaTeX. Math via plain text, code spans, or Mermaid.
- Absolute asset URLs — for a sub-path deploy, set Vite `base` and update generated paths.
