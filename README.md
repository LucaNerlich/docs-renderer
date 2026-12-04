# docs-renderer

A small static documentation site for markdown files. It uses Vite, React, React Spectrum, and a build-time content pipeline.

- Markdown pages are read from `docs/` at build time.
- Every page is prerendered to static HTML.
- Frontmatter `slug` can override the filesystem URL (always trailing-slash); duplicate routes fail the build.
- `redirects.ts` inventory emits nginx `return 301` rules for Coolify (HTML stubs are fallback-only).
- Selected pages can embed interactive React demos via a Markdown shortcode (client islands; no MDX).
- The sidebar is a collapsible tree generated from the folder structure.
- Search uses a local index generated at build time and fuzzy matching in the browser (Fuse.js; no Algolia).
- Mermaid diagrams are rendered to inline SVG at build time with [Pele](https://pele.run).
- The UI is built with [React Spectrum 2](https://react-spectrum.adobe.com/).
- Prerendered pages keep the article body inline and reference shared chrome via nginx SSI (`/assets/chrome/topbar.html`, `sidebar.html`) so header/nav are fully SSR’d once, not duplicated per page. Page bodies stay out of the main client bundle and load on navigation.
- Optional build-time image optimization (sharp) compresses/resizes rasters copied from `public/` into `dist/`.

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
npm run start
```

`npm run start` and `npm run dev` both start Vite with hot reload. Page edits and `config.yaml` edits trigger a browser reload.

```sh
npm run test
npm run build
npm run preview
```

`npm run test` checks demo shortcodes, route normalization, redirect validation, nav helpers, SSI chrome helpers, and image optimization. `npm run build` type-checks the app, builds the client, prerenders every page into `dist/` with shared chrome fragments + SSI includes, emits `dist/nginx-redirects.conf`, optimizes public rasters in `dist/` (unless disabled), and removes the temporary SSR bundle. `npm run preview` expands those SSI includes so local preview matches Coolify/nginx.

## Docker

```sh
docker build -t docs-renderer .
docker run --rm -p 8080:80 docs-renderer
```

Open <http://localhost:8080>. The image uses a two-stage build: Node builds the static site, then nginx serves `dist/` with SSI for shared chrome, clean directory routes, long-lived asset caching, `404.html` for unknown paths, and exact-match `301` redirects from the build-emitted `nginx-redirects.conf` fragment.

## Project layout

```text
docs/                  Markdown pages and folder configuration
redirects.ts           Typed redirect inventory → nginx 301 snippet
plugins/docs.ts        Build-time scanner, markdown renderer, nav and search index
plugins/routes.ts      Trailing-slash route normalization + slug helpers
plugins/redirects.ts   Expand / validate redirects + nginx emitter
plugins/demo-shortcode.ts  Markdown `{{demo:Name}}` → island placeholder
plugins/optimize-images.ts  Optional sharp resize/re-encode for dist rasters
scripts/prerender.mjs  Renders every route into static HTML + shared chrome SSI
scripts/chrome-ssi.mjs SSI include helpers
docker/nginx.conf      SSI + /etc/nginx/redirects.d/*.conf
src/                   React application
src/App.tsx            App shell, client-side router, demo island hydration
src/components/        Topbar, Sidebar, search palette, table of contents
plugins/ssi-preview.ts Expand SSI includes for `vite preview`
src/demos/             Closed registry of interactive React demos
src/lib/content.ts     Shared content types
src/lib/page-html.ts   On-demand page HTML cache (keeps bodies out of the JS bundle)
src/styles/            Application and markdown styles
```

## Writing pages

Each markdown file in `docs/` becomes one page. By default the route follows the file path (always with a trailing slash):

| File | Route |
| --- | --- |
| `docs/index.md` | `/` |
| `docs/arithmetic/fractions.md` | `/arithmetic/fractions/` |
| `docs/algebra/index.md` | `/algebra/` |
| `docs/demos/08-slug-example.md` with `slug: /examples/custom-slug/` | `/examples/custom-slug/` |

The first level-one heading is used as the page title and is removed from the rendered body. If there is no heading, the file name is used instead.

### Page frontmatter

```yaml
---
title: Solving quadratic equations
description: A short description used for search results and page metadata.
order: 2
slug: /algebra/quadratic-equations/
draft: false
hidden: false
---
```

| Key | Type | Meaning |
| --- | --- | --- |
| `title` | string | Overrides the first heading |
| `description` | string | Page metadata and search description |
| `order` | number | Sort position among sibling pages |
| `slug` | string | Public URL override (normalized to leading + trailing `/`). Sidebar grouping still follows the filesystem folder. |
| `draft` | boolean | Excludes the page from the build |
| `hidden` | boolean | Removes the page from navigation but still builds it |

Two pages that resolve to the same public route **fail the build** (including slug vs path collisions).

### Folder configuration

Every folder, including `docs/`, can contain a `config.yaml`:

```yaml
title: Algebra
order: 20
draft: false
hidden: false
```

| Key | Type | Meaning |
| --- | --- | --- |
| `title` | string | Folder name in the sidebar and breadcrumbs |
| `order` | number | Sort position among siblings |
| `draft` | boolean | Excludes the whole folder from the build |
| `hidden` | boolean | Hides the whole folder from navigation but still builds it |
| `description` | string | Site description when used in `docs/config.yaml` |

`draft` and `hidden` are inherited by descendants. A draft folder cannot be re-enabled by a child page.

Pages and folders without an explicit order sort after ordered items, then alphabetically by title. Folder index pages get the first position in their folder by default.

### Draft and hidden pages

- A **draft** page is not rendered at all. It has no HTML file and is excluded from the sidebar and search index.
- A **hidden** page is rendered at its URL and included in the search index, but omitted from the sidebar and prev/next links.

The demo content uses both: `docs/internal/` is hidden, and `docs/archive/` is a draft folder.

### Redirects (`redirects.ts`)

Keep abandoned public paths in a typed inventory at the repo root — same shape as lucanerlich.com:

```ts
type Redirect = { from: string | string[]; to: string }

export const redirects: Redirect[] = [
  { from: '/demos/08-slug-example/', to: '/examples/custom-slug/' },
  { from: ['/legacy/slug-demo/', '/old/examples/custom-slug/'], to: '/examples/custom-slug/' },
]
```

At build time the engine:

1. Normalizes every `from` / `to` to a trailing-slash site path.
2. **Fails the build** on duplicate `from`, `from` that shadows a canonical page route, missing `to` (not a page and not a redirect chain that reaches a page), cycles, self-redirects, or slash-invalid paths.
3. Emits `dist/nginx-redirects.conf` with one `location = /path/ { return 301 /target/; }` per entry.

**Production (Coolify):** the Docker image copies that fragment into `/etc/nginx/redirects.d/` and `docker/nginx.conf` includes it. Hard loads and bookmarks hit a real **HTTP 301**. The in-app SPA router only knows canonical `pageMap` routes — do not rely on client navigation for redirects.

**Fallback only:** HTML meta-refresh stubs under `dist/<from>/` are optional for hosts without nginx. They are not the Coolify success criterion.

When migrating a site, import or generate this inventory from the existing `redirects.ts` — do not hand-rewrite an ad-hoc nginx map as a second source of truth.

## Markdown

The renderer supports GitHub-Flavored Markdown, including tables, task lists, and fenced code blocks. Code blocks are syntax-highlighted at build time.

Relative links to markdown files are rewritten to their routes:

```md
See [fractions](fractions.md) and [linear equations](../algebra/linear-equations.md).
```

External links open in a new tab. Links to draft pages produce a build warning.

### Mermaid diagrams

Use a `mermaid` code fence:

````md
```mermaid
flowchart LR
  A[Equation] --> B[Simplify]
  B --> C[Solve]
```
````

The diagram is rendered to inline SVG during the build. Colors and fonts are supplied by CSS variables on `.mermaid-diagram`, so diagrams follow light and dark mode without being re-rendered.

### Interactive demo islands

Embed a registered React demo with a shortcode **alone in its own paragraph**:

```md
Here is a live counter:

{{demo:CounterDemo}}

Continue with prose below.
```

Build-time behaviour:

1. A remark step replaces `{{demo:Name}}` with a stable placeholder: `<div class="demo-island" data-demo="Name">…</div>`.
2. The name must exist in the closed registry (`src/demos/names.ts` + `src/demos/registry.ts`). Unknown names **fail the build**.
3. A shortcode that is not alone in its paragraph also **fails the build** (so embeds are never silently left as plain text).
4. After the shell hydrates, the client loads the matching component (code-split) and mounts it into that placeholder.

Adding a demo:

1. Create `src/demos/YourDemo.tsx` (default export).
2. Add `"YourDemo"` to `DEMO_NAMES` in `src/demos/names.ts`.
3. Add a lazy loader in `src/demos/registry.ts`.
4. Reference it from Markdown with `{{demo:YourDemo}}`.

This is intentionally not MDX: authors pick from known names; there is no freeform JSX in Markdown. See `docs/demos/islands.md` for a working example.

## Search

The build emits `dist/search-index.json` with one entry per page section. Each section’s body text is capped (currently 600 characters) so large sites do not ship multi‑megabyte indexes. Search runs entirely in the browser with Fuse.js.

- `Ctrl+K` or `Cmd+K` opens the search palette.
- `/` opens it when focus is not inside an input.
- Arrow keys move between results; `Enter` opens the selected result.
- Hidden pages are searchable. Draft pages are not.

## Static output

Every page is written to its own directory (slug routes included):

```text
dist/index.html
dist/algebra/quadratic-equations/index.html
dist/examples/custom-slug/index.html
dist/assets/chrome/topbar.html
dist/assets/chrome/sidebar.html
dist/search-index.json
dist/nginx-redirects.conf
dist/404.html
dist/assets/...
```

Each page keeps full article markup (readable before JavaScript) and nginx SSI includes for the shared topbar and sidebar. Coolify’s static nginx enables `ssi on` for HTML; `vite preview` expands the same includes locally. After hydrate, the client personalizes active nav + folder collapse.

If a static host serves a fallback page for unknown URLs, the client detects the route mismatch from the `data-route` attribute on `<html>` and renders the correct page without a hydration error. Configure your host to use `404.html` for genuine 404 responses.

## Customising the theme

Design tokens live in `src/index.css` under `:root` and `html[data-theme="dark"]`. Layout, navigation, and search styles are in `src/styles/app.css`. Markdown and Mermaid styles are in `src/styles/markdown.css`.

The header includes a light/dark toggle. The initial theme follows the operating system preference, and the choice is stored in `localStorage`.

## Dist footprint

On the small demo docs build in this repo (8 pages + 404), measured on disk after `pnpm build` (vs #6 collapsed-sidebar shell on the same tree):

| Slice | Before (#6) | After (SSI chrome) | Change |
| --- | ---: | ---: | ---: |
| All page HTML | 82.9 KB | 51.3 KB | −38% |
| Shared chrome (`assets/chrome/*`) | — | ~4.1 KB once | not per page |
| `search-index.json` | 18.6 KB | 14.9 KB | −20% (600 char text cap) |
| Main client JS | ~240 KB | ~240 KB | unchanged |
| Total `dist/` (file sum) | 592.6 KB | 562.0 KB | −5% |

On large sites the HTML win scales with page count × former per-page chrome (often ~10 KB+ / page after #6).

Earlier #6 cut Spectrum-in-HTML, deferred search, and dropped page bodies from the client `pageMap`. This pass stores topbar + full nav once and SSI-includes them.

What changed:

1. **Shared SSI chrome** — full SSR topbar + sidebar emitted once under `assets/chrome/`; pages keep article/TOC inline and `<!--#include virtual="..." -->` for chrome (Coolify nginx).
2. **Search index** — per-section text capped at 600 characters (enough for Fuse + snippets).
3. **Images** — rasters under `public/` are resized/re-encoded into `dist/` with **sharp** after the Vite client build (same-format; WebP/AVIF alternate emit + `<picture>` rewrite is a follow-up). The demo tree ships only `favicon.svg`, so image savings show up on sites that put photos/screenshots in `public/`.

No site footer lives in this engine yet (cutover sites may add one); search UI stays a lazy client island opened from the shared topbar trigger.

### Image optimization (sharp, not ffmpeg)

Still-image compress/resize is handled with [sharp](https://sharp.pixelplumbing.com/) (libvips). ffmpeg is not used: it is a full multimedia toolchain, heavier to install in Node/Docker builds, and unnecessary when the inputs are PNG/JPEG/WebP/AVIF documentation assets rather than video.

Defaults: longest edge 1920px, quality 80, same file extension (URLs stay stable). Skip optimization with `DOCS_OPTIMIZE_IMAGES=0`. Override with `DOCS_IMAGE_MAX_WIDTH` and `DOCS_IMAGE_QUALITY`.

## Notes and limitations

- Images should live in `public/` and be referenced with absolute paths such as `/diagram.png`. Relative images inside `docs/` are not copied. Build-time sharp optimization runs on rasters that Vite copies into `dist/`.
- There is no MDX or LaTeX support. Interactive embeds use the closed demo-island shortcode registry above. Mathematics is written with plain text, code spans, or Mermaid diagrams.
- Asset URLs are absolute. If the site is deployed under a sub-path, set Vite's `base` option and update the generated asset paths.
