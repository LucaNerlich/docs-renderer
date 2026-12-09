# docs-renderer

Static documentation site for Markdown. Vite + React + React Spectrum, with a build-time content pipeline.

- Reads pages from `docs/` and prerenders every route to static HTML (and a sibling `.md` source artifact).
- Clean routes without a trailing slash (`/` for the site root); optional frontmatter `slug`; duplicate routes fail the build.
- Markdown content negotiation: `/page.md` or `Accept: text/markdown` returns the page source.
- Shared topbar/sidebar via nginx SSI; article bodies stay out of the prod client bundle (`vite` serve keeps `page.html` for HMR).
- Local Fuse.js search index; Mermaid → SVG via [Pele](https://pele.run); optional sharp image optimize.
- Lazy-loaded image lightbox ([yet-another-react-lightbox](https://yet-another-react-lightbox.com/)): every content image on a page forms one zoomable gallery.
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
    DIST["dist/\npages · *.md · chrome · search-index\nnginx-redirects.conf · assets"]
  end

  subgraph serve [Serve]
    NGINX["nginx\nSSI · 301s · *.md / Accept · static files"]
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
    DP["docsPlugin\nvirtual:docs · *.md · search-index.json\nnginx-redirects.conf"]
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

Skip image optimize with `DOCS_OPTIMIZE_IMAGES=0`. Override with `DOCS_IMAGE_MAX_WIDTH` (default 1920), `DOCS_IMAGE_QUALITY` (default 80) and `DOCS_LIGHTBOX_MAX_WIDTH` (default 8192, see [Image lightbox](#image-lightbox)).

## Docker

```sh
docker build -t docs-renderer .
docker run --rm -p 8080:80 docs-renderer
```

Node builds `dist/`; nginx serves it with SSI, clean directory routes, Markdown artifacts, asset caching, `404.html`, and exact-match `301`s from `nginx-redirects.conf`.

## Project layout

```text
docs/                      Markdown + folder config.yaml
redirects.ts               Typed redirect inventory → nginx 301s
plugins/docs.ts            Scanner, markdown, nav, search index, *.md emit
plugins/markdown-negotiate.ts  Route ↔ *.md paths, Accept parsing, Vite middleware
plugins/routes.ts          Canonical path + slug helpers
plugins/redirects.ts       Validate + emit nginx redirects
plugins/demo-shortcode.ts  {{demo:Name}} → island placeholder
plugins/obsidian.ts        Obsidian embeds, wiki links, callouts
plugins/doc-images.ts      docs/ image lookup + content-hashed URLs
plugins/optimize-images.ts sharp resize/re-encode in dist/ + lightbox variants
plugins/ssi-preview.ts     Expand SSI for vite preview
scripts/prerender.mjs      Static HTML + shared chrome SSI
scripts/chrome-ssi.mjs     SSI include helpers
docker/nginx.conf          SSI + redirects.d + Markdown negotiation
src/                       React app, demos, styles
```

## Content management

Content is filesystem-based under `docs/`. There is no CMS: add or move Markdown files, optionally add a `config.yaml` in a folder, and rebuild (or let `npm run start` reload). The build scans the tree and produces pages, sidebar nav, search index, and redirect rules.

| Piece | Role |
| --- | --- |
| `docs/**/*.md` | One page each |
| `docs/**/config.yaml` | Folder label, sort, visibility, sidebar expand |
| `docs/config.yaml` | Site title + description (root folder config) |
| `docs/**/_attachments/` | Obsidian attachments (images). Never pages, nav, or search; only referenced images are published |
| `redirects.ts` | Abandoned public URLs → canonical routes (nginx 301s) |
| `public/` | Static assets, referenced with absolute paths (`/logo.png`) |

Sidebar structure follows the **folder tree**, not slug overrides. Slugs change the public URL only.

### Pages and routes

Each `docs/**/*.md` file is one page. Default route follows the path (no trailing slash; site root is `/`):

| File | Route |
| --- | --- |
| `docs/index.md` | `/` |
| `docs/arithmetic/fractions.md` | `/arithmetic/fractions` |
| `docs/algebra/index.md` | `/algebra` |
| `docs/demos/08-slug-example.md` with `slug: /examples/custom-slug` | `/examples/custom-slug` |

First `#` heading is the title (removed from the body); otherwise the file name is used. Duplicate public routes **fail the build**.

### Page frontmatter

```yaml
---
title: Solving quadratic equations
description: Used for search results and page metadata.
order: 2
slug: /algebra/quadratic-equations
draft: false
hidden: false
search: true
---
```

| Key | Meaning |
| --- | --- |
| `title` | Overrides the first heading |
| `description` | Metadata and search description |
| `order` | Sort among siblings |
| `slug` | Public URL override (`/…`). Sidebar still follows the filesystem folder |
| `draft` | Excluded from the build (no HTML, nav, or search) |
| `hidden` | Built and searchable; omitted from sidebar and prev/next |
| `search` | Set `false` to omit from `search-index.json` (nav still follows `hidden`) |

### Folder config (`config.yaml`)

Every folder under `docs/` (including the root) may include `config.yaml` or `config.yml`. That file configures the **folder node** in the sidebar and how draft/hidden inherit to descendants.

```yaml
title: Arithmetic
order: 10
expanded: true
color: "#b45309"
draft: false
hidden: false
```

| Key | Meaning |
| --- | --- |
| `title` | Folder label in sidebar and breadcrumbs (defaults to a humanized folder name) |
| `order` | Sort among sibling folders/pages (lower first) |
| `expanded` | Sidebar starts open for this folder (`true`). Default is collapsed |
| `color` | Optional sidebar title color (any CSS color). Hover and active states keep it |
| `draft` | Whole folder skipped before reading pages or parsing frontmatter; descendants cannot opt back in |
| `hidden` | Folder and descendants omitted from nav; pages still build and are searchable |
| `description` | On **`docs/config.yaml` only**: site-wide description (also used as page fallback) |
| `theme` | On **`docs/config.yaml` only**: CSS color token overrides (see [Theme](#theme)) |

Root `docs/config.yaml` also supplies the site **title** (header / `<title>` suffix) when set.

**Inheritance:** a page is draft/hidden if its own frontmatter sets it **or** any ancestor folder does. Sorting: explicit `order` first; unordered items after, then by title.

**Folder index:** a folder's `index.md` is its landing page. The sidebar folds it into the folder title: the title links to `/folder` and the chevron expands the children, so the index page is not listed as a duplicate child entry. A folder whose only page is `index.md` shows as a plain page link instead of a folder row, titled with the folder `config.yaml` `title` (else the page title) and keeping the folder `color`. An index page's last breadcrumb uses the same label as its sidebar entry (the folder title for hidden index pages), not the page's own title.

**Sidebar expand:** folders start collapsed at every nesting level in SSI chrome and on first paint. `expanded: true` opts in only that folder — nested children stay collapsed unless they also set `expanded: true`. After hydrate, a stored `localStorage` set (`docs-collapsed-folders-v2`) wins when present; otherwise defaults apply — collapsed, plus `expanded: true` folders, plus ancestors of the current route (and the active folder on its own index route) so the active page stays visible.

Demo content: `docs/arithmetic/` sets `expanded: true` (nested `docs/arithmetic/extra/` still starts collapsed); `docs/algebra/advanced/` is a nested folder without `expanded`; `docs/internal/` is hidden; `docs/archive/` is draft.

### Redirects

When you rename a page, change a `slug`, or retire a URL, keep the old path working with a redirect inventory at the repo root — same shape as lucanerlich.com:

```ts
type Redirect = { from: string | string[]; to: string }

export const redirects: Redirect[] = [
  { from: '/demos/08-slug-example', to: '/examples/custom-slug' },
  { from: ['/legacy/slug-demo', '/old/examples/custom-slug'], to: '/examples/custom-slug' },
]
```

How they work:

1. **Author** lists abandoned `from` paths and a canonical `to` in `redirects.ts` (string or string[] for many→one). Trailing slashes are optional in the inventory; the build strips them.
2. **Build** normalizes every path to no-trailing-slash form, then **fails** on duplicate `from`, `from` that shadows a built page, missing `to` (must reach a page, possibly via a redirect chain), cycles, self-redirects, or invalid paths.
3. **Emit** `dist/nginx-redirects.conf` — exact-match rules for each entry and its trailing-slash twin: `location = /old { return 301 /new; }` plus `location = /old/ { … }`.
4. **Serve (Docker / Coolify):** the image copies that fragment into `/etc/nginx/redirects.d/`; `docker/nginx.conf` includes it. Hard loads and bookmarks get a real **HTTP 301**. nginx also 301s other `/page/` URLs to `/page`.
5. **Client SPA does not apply the inventory** — in-app navigation only knows canonical `pageMap` routes (and strips a trailing slash via `history.replaceState`). Inventory redirects matter for full page loads / external links.

HTML meta-refresh stubs under `dist/<from>/` are optional for hosts without nginx; they are not the Coolify success path. Keep `redirects.ts` as the single source of truth — do not hand-maintain a second nginx map.

## Markdown content negotiation

Every published page also emits its **source Markdown** (frontmatter included) next to the HTML route:

| HTML route | Markdown artifact |
| --- | --- |
| `/` | `dist/index.md` → `/index.md` |
| `/algebra/fractions` | `dist/algebra/fractions.md` → `/algebra/fractions.md` |
| `/examples/custom-slug` (via `slug`) | `dist/examples/custom-slug.md` |

**Path-based (works everywhere):** request `/some/page.md`. Static hosts, `vite preview`, Docker/nginx, and `npm start` all serve `text/markdown`.

**Accept-based:** send `Accept: text/markdown` (or `text/x-markdown`) **without** also listing `text/html` / `application/xhtml+xml`, against the normal HTML URL (`/some/page` or `/`). Vite `start` / `preview` parse q-values and prefer Markdown only when its quality is higher than HTML. nginx uses a simpler `map`: if the header mentions HTML, it keeps HTML; otherwise a Markdown Accept serves the sibling `.md` file. Browsers keep getting HTML; agents/curl that ask for Markdown get the source.

Hosts that only expose static files (no nginx Accept map) still support `*.md` URLs from the build output — document that path for CDN-only deploys.

```sh
curl -sL http://127.0.0.1:8080/algebra/fractions.md
curl -sL -H 'Accept: text/markdown' http://127.0.0.1:8080/algebra/fractions
```

## Markdown

GFM (tables, task lists, fenced code). Code is highlighted at build time. Relative `.md` links rewrite to routes; external links open in a new tab; links to drafts warn.

### Images

Keep images next to the page under `docs/`, ideally in the page's `_attachments/` folder (Obsidian's default when `attachmentFolderPath` is `./_attachments`). Both syntaxes work:

```md
![[Pasted image 20261204114416.png]]
![[diagram.svg|640]]            <!-- width; 640x320 sets width and height -->
![[diagram.svg|Architecture]]   <!-- alt text -->
![Architecture](./_attachments/diagram%20v2.png)
![Architecture](<_attachments/diagram v2.png>)
```

Targets resolve like Obsidian: relative to the page, then the page's `_attachments/`, then from the `docs/` root, then a filename that is unique anywhere under `docs/`. Supported: png, jpg/jpeg, gif, webp, avif, apng, bmp, svg. Missing, ambiguous (same filename in several folders), draft-folder, or outside-`docs/` targets log a build warning and are left as written.

Only images referenced by published pages are served (`npm run start`) and copied to `dist/assets/docs/<name>-<hash>.<ext>`. The content hash keeps URLs stable while the file is unchanged, so nginx can cache them as immutable. Raster images are then optimized with the rest of `dist/`. Images in `draft: true` folders are never published.

`_attachments/` folders at any depth are attachment-only: Markdown files inside them never become pages, routes, nav entries, or search results, and no `config.yaml` is needed.

Absolute paths (`/logo.png`) still point at `public/` and are left unchanged.

### Image lightbox

Every image in the rendered page body opens in a lightbox. All of a page's images form one gallery in document order (arrow keys or buttons to navigate), with the alt text as caption and zoom (buttons, `+`/`-`, mouse wheel, pinch, double-click). Images inside links, demo islands, or an element with `data-no-lightbox` are skipped; site chrome and Mermaid SVGs are not images in the page body.

- **Lazy:** `src/components/ContentLightbox.tsx` only adds `role="button"`, `tabindex="0"` and delegated listeners. The library, its plugins and CSS live in the `ImageLightbox` chunk, which loads on the first hover, focus or click on an image. If the chunk fails to load, an error boundary keeps the page mounted, a short alert asks the reader to try again, and the next click retries the import.
- **Keyboard:** Tab to an image, Enter or Space opens it, Escape closes it and focus returns to the image.
- **Full resolution in production:** the build caps inline rasters at `DOCS_IMAGE_MAX_WIDTH` (1920 px), which makes very wide screenshots (for example journey canvases) unreadable even when zoomed. For docs images wider than that cap, the build also emits `<name>-<hash>.lightbox.webp` (the hash covers the source plus target size and encoding settings, so changed settings get a new immutable URL), capped at `DOCS_LIGHTBOX_MAX_WIDTH` (8192 px; WebP's hard limit is 16383). If a variant is over 4 MB, it is re-encoded at lower quality. The page HTML gets `data-lightbox-src|width|height`. The lightbox starts with the already loaded inline image and fetches the variant only when the screen density or zoom needs more pixels. `npm run start` serves originals, so it never emits variants, and neither does `DOCS_OPTIMIZE_IMAGES=0`, which keeps inline images at full size.

### Obsidian links and callouts

Wiki links resolve to page routes:

```md
[[Guide]]                  <!-- unique note name anywhere under docs/ -->
[[customers/acme]]         <!-- explicit path; folders link to their index.md -->
[[acme]]                   <!-- folder name matches its index.md if no acme.md exists -->
[[Guide|read the guide]]   <!-- custom label -->
[[Guide#Setup & Config]]   <!-- heading anchor (same ids as the page TOC) -->
[[#Local heading]]         <!-- heading on the same page -->
```

Lookup order: relative to the page, from the `docs/` root, then a unique note name (or unique path suffix). Links to missing or draft pages, and ambiguous names, warn and render as plain text. Links to non-Markdown files (`[[report.pdf]]`) stay as written.

Callouts use Obsidian syntax; `+`/`-` make them foldable (`<details>`, open/closed):

```md
> [!warning] Custom title
> Body text.

> [!faq]- Collapsed by default
> Hidden until opened.
```

Types: note, abstract (summary, tldr), info, todo, tip (hint, important), success (check, done), question (help, faq), warning (caution, attention), failure (fail, missing), danger (error), bug, example, quote (cite). Unknown types use note styling.

Not supported (left as plain text): note embeds `![[Other note]]`, `==highlights==`, `%% comments %%`.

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

`dist/search-index.json` — one entry per h2/h3 section (`plugins/search-chunk.ts`), body text hard-capped at 600 characters (`SEARCH_TEXT_MAX`). Empty `section` / `breadcrumb` fields are omitted. Fuse.js in the browser; the palette lazy-loads the index (prefetch on search-trigger hover/focus) and highlights snippets from Fuse `includeMatches`.

- Platform-aware `Ctrl K` / `⌘ K`, or `/` when not in an input
- Arrows + Enter to open
- `hidden` pages stay searchable (nav-only); drafts are not
- `search: false` omits a page from the Fuse index while still building it

## Static output

```text
dist/index.html
dist/index.md
dist/<route>/index.html
dist/<route>.md            # sibling of the HTML directory (slug-aware)
dist/assets/chrome/{topbar,sidebar}.html
dist/search-index.json
dist/nginx-redirects.conf
dist/404.html
dist/assets/docs/...   images referenced from docs/ (+ .lightbox.webp variants)
dist/assets/...
```

Pages keep article markup inline and SSI-include shared chrome. After hydrate, the client updates active nav and applies folder-collapse prefs. Unknown URLs should serve `404.html`; if a host falls back to another page, the client uses `data-route` on `<html>` to recover without a hydration error. See [Markdown content negotiation](#markdown-content-negotiation).

## Theme

Design tokens: `src/styles/tokens.css` (`:root` / `html[data-theme="dark"]`, see [Design tokens](#design-tokens)). Base element styles: `src/index.css`. Layout/search: `src/styles/app.css`. Markdown/Mermaid: `src/styles/markdown.css`. Lightbox (lazy): `src/styles/lightbox.css`. Light/dark toggle follows OS preference and stores the choice in `localStorage`.

Override color tokens in the **root** `docs/config.yaml` without touching CSS:

```yaml
theme:
  light:
    accent: "#0b6bcb"
    accent-strong: "#095aa8"
  dark:
    accent: "#7ab8ff"
    accent-strong: "#a5cfff"
```

Keys are token names without the `--` prefix (`accent`, `bg`, `text`, `border`, `code-bg`, `danger`, ...); values are any valid CSS color. The build emits a small CSS module imported after the base styles. Only the root config is read; `theme` in a nested folder config is ignored with a warning. Unknown tokens, non-string values, and values containing `;`, `{`, `}`, `<`, `>`, quotes, backslashes, comments or newlines fail the build.

Folder titles can opt into their own color in the folder config:

```yaml
title: Algebra
color: "#b45309"
```

Only the sidebar label changes; hover and active states keep the theme colors.

### Design tokens

`src/styles/tokens.css` holds every design value; the component styles (`src/index.css`, `src/styles/*.css`) only reference tokens. Colour tokens have a light value on `:root` and a dark value on `html[data-theme="dark"]`. The `theme` keys above can override the surface, text, border, code, accent and `danger` colours; override any other token with plain CSS on `:root`.

| Category | Tokens |
| --- | --- |
| Layout | `--topbar-height`, `--sidebar-width`, `--toc-width`, `--content-width` |
| Type | `--font-sans`, `--font-mono`; `--font-size-xs` / `sm` / `md` / `base` / `lg` (11, 13, 14, 15, 16px) and `--font-size-display`; `--font-weight-semibold` / `bold`; `--line-height-tight` / `snug` / `normal` / `relaxed`; `--letter-spacing-tight` / `caps` |
| Spacing | `--space-2xs` to `--space-6xl`: 2, 4, 8, 12, 16, 20, 24, 32, 48, 64, 96px |
| Radii | `--radius-xs` (4px), `--radius-sm` (6px), `--radius` (8px), `--radius-lg` (12px) |
| Colour | `--bg`, `--bg-subtle`, `--bg-muted`, `--bg-elevated`, `--text`, `--text-strong`, `--text-muted`, `--text-faint`, `--border`, `--border-strong`, `--code-bg`, `--code-border`, `--accent`, `--accent-strong`, `--accent-bg`, `--accent-border`, `--on-accent`, `--brand`, `--brand-alt`, `--success`, `--warning`, `--danger`, `--purple`, `--syntax-*` |
| Effects | `--shadow-sm`, `--shadow-lg`, `--scrim`, `--focus-ring` |
| Layers | `--z-sticky`, `--z-drawer` (scrims sit one below), `--z-overlay` |
| Motion | `--duration-fast` (120ms), `--duration-slow` (200ms) |

Reuse the closest existing token, and derive one-off values with `calc()` or `color-mix()` instead of adding a token. Article typography inside `.doc-content` stays in `em` / `rem` so it follows the reader's font size.

Breakpoints are plain literals because custom properties do not work in `@media` queries: `1180px` (TOC rail becomes the floating "On this page" button, also `MOBILE_TOC_QUERY` in `src/components/Toc.tsx`), `1024px` (sidebar becomes a drawer) and `720px` (compact top bar and larger touch targets).

## Notes

- Put page images under `docs/` (see [Images](#images)); `public/` with absolute paths (`/diagram.png`) still works for site-wide assets.
- No MDX or LaTeX. Math via plain text, code spans, or Mermaid.
- Absolute asset URLs — for a sub-path deploy, set Vite `base` and update generated paths.
