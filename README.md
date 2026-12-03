# docs-renderer

A small static documentation site for markdown files. It uses Vite, React, React Spectrum, and a build-time content pipeline.

- Markdown pages are read from `docs/` at build time.
- Every page is prerendered to static HTML.
- The sidebar is a collapsible tree generated from the folder structure.
- Search uses a local index generated at build time and fuzzy matching in the browser.
- Mermaid diagrams are rendered to inline SVG at build time with [Pele](https://pele.run).
- The UI is built with [React Spectrum 2](https://react-spectrum.adobe.com/).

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
npm run build
npm run preview
```

`npm run build` type-checks the app, builds the client, prerenders every page into `dist/`, and removes the temporary SSR bundle.

## Docker

```sh
docker build -t docs-renderer .
docker run --rm -p 8080:80 docs-renderer
```

Open <http://localhost:8080>. The image uses a two-stage build: Node builds the static site, then nginx serves `dist/` with clean directory routes, long-lived asset caching, and `404.html` for unknown paths.

## Project layout

```text
docs/                  Markdown pages and folder configuration
plugins/docs.ts        Build-time scanner, markdown renderer, nav and search index
scripts/prerender.mjs  Renders every route into static HTML
src/                   React application
src/App.tsx            App shell and client-side router
src/components/        Sidebar, search palette, table of contents
src/lib/content.ts     Shared content types
src/styles/            Application and markdown styles
```

## Writing pages

Each markdown file in `docs/` becomes one page. Routes are based on the file path:

| File | Route |
| --- | --- |
| `docs/index.md` | `/` |
| `docs/arithmetic/fractions.md` | `/arithmetic/fractions/` |
| `docs/algebra/index.md` | `/algebra/` |

The first level-one heading is used as the page title and is removed from the rendered body. If there is no heading, the file name is used instead.

### Page frontmatter

```yaml
---
title: Solving quadratic equations
description: A short description used for search results and page metadata.
order: 2
draft: false
hidden: false
---
```

| Key | Type | Meaning |
| --- | --- | --- |
| `title` | string | Overrides the first heading |
| `description` | string | Page metadata and search description |
| `order` | number | Sort position among sibling pages |
| `draft` | boolean | Excludes the page from the build |
| `hidden` | boolean | Removes the page from navigation but still builds it |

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

## Search

The build emits `dist/search-index.json` with one entry per page section. Search runs entirely in the browser with Fuse.js.

- `Ctrl+K` or `Cmd+K` opens the search palette.
- `/` opens it when focus is not inside an input.
- Arrow keys move between results; `Enter` opens the selected result.
- Hidden pages are searchable. Draft pages are not.

## Static output

Every page is written to its own directory:

```text
dist/index.html
dist/algebra/quadratic-equations/index.html
dist/search-index.json
dist/404.html
dist/assets/...
```

The generated page contains the full article markup, so it is readable before JavaScript loads. The client hydrates the same React tree.

If a static host serves a fallback page for unknown URLs, the client detects the route mismatch from the `data-route` attribute on `<html>` and renders the correct page without a hydration error. Configure your host to use `404.html` for genuine 404 responses.

## Customising the theme

Design tokens live in `src/index.css` under `:root` and `html[data-theme="dark"]`. Layout, navigation, and search styles are in `src/styles/app.css`. Markdown and Mermaid styles are in `src/styles/markdown.css`.

The header includes a light/dark toggle. The initial theme follows the operating system preference, and the choice is stored in `localStorage`.

## Notes and limitations

- Images should live in `public/` and be referenced with absolute paths such as `/diagram.png`. Relative images inside `docs/` are not copied.
- There is no MDX or LaTeX support. Mathematics is written with plain text, code spans, or Mermaid diagrams.
- Asset URLs are absolute. If the site is deployed under a sub-path, set Vite's `base` option and update the generated asset paths.
