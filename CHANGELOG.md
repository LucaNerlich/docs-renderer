# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- The search field is a native `<input type="search">`. `@react-spectrum/s2`, `unplugin-parcel-macros` and `gray-matter` are no longer dependencies; frontmatter is parsed with `yaml`.
- Mermaid export menus are a shared React component built on the HTML `popover` attribute.
- Search and the image lightbox share one lazy-loading helper, and the search dialog has a single frame for its loading, error and ready states.
- Demo islands are registered once in `src/demos/registry.ts`.
- Build scripts are TypeScript (`scripts/prerender.ts`), and the docs and search-chunk plugins drop redundant passes and options.

- CSS design tokens moved to `src/styles/tokens.css` and cover colour, type, spacing, radii, shadows, layers, motion and layout. Component styles reference tokens instead of literal values, and all existing custom property names and `theme` overrides keep working.
- Spacing, font sizes, weights, radii and shadows snap to a short token scale, so some UI spacing changes by 1-4px (for example sidebar rows, callout and code block padding). `--code-bg` and `--code-border` now default to `--bg-muted` and `--border`.
- The first breadcrumb shows a home icon instead of the site title. Screen readers still announce the site title, and search breadcrumbs are unchanged.

### Fixed

- Upstreamed fixes from lucanerlich.com: path containment, route validation, heading-id collisions, safe prerender replacement, and focus and navigation handling in the app shell.
- Pandoc / Obsidian trailing heading ids (`## Title {#custom-id}`) are stripped from heading text and TOC labels, and applied as the HTML `id` (rehype-slug keeps authored ids). Plain headings still get github-slugger ids.
- Search snippets no longer show raw HTML such as rendered Mermaid `<figure>` / `<svg>` markup or demo island tags. Raw HTML is left out of indexed text and section titles, while text between inline tags is still indexed.
- The focused search input shows a single rounded focus ring in the theme `--focus-ring` token, instead of a rectangular native outline inside Spectrum's ring.

## [1.1.0] - 2026-12-08

### Added

- Markdown content negotiation for every published page: the build emits a sibling `*.md` artifact (`/` → `index.md`, `/foo/bar/` → `foo/bar.md`), Vite `start` / `preview` serve it for path or `Accept: text/markdown`, and Docker nginx maps the same Accept rule plus `text/markdown` for `*.md` URLs.

### Fixed

- Upstreamed fixes from lucanerlich.com: path containment, route validation, heading-id collisions, safe prerender replacement, and focus and navigation handling in the app shell.
- The last breadcrumb on a folder index page now shows the page's sidebar label (folder `config.yaml` `title`, else the humanized folder name; the page title for single-index folders without a config title) instead of the page's own title, such as its leading H1. Hidden index pages use the folder title.

### Changed

- The search field is a native `<input type="search">`. `@react-spectrum/s2`, `unplugin-parcel-macros` and `gray-matter` are no longer dependencies; frontmatter is parsed with `yaml`.
- Mermaid export menus are a shared React component built on the HTML `popover` attribute.
- Search and the image lightbox share one lazy-loading helper, and the search dialog has a single frame for its loading, error and ready states.
- Demo islands are registered once in `src/demos/registry.ts`.
- Build scripts are TypeScript (`scripts/prerender.ts`), and the docs and search-chunk plugins drop redundant passes and options.

- A folder whose only page is its `index.md` now shows as a plain sidebar page link titled with the folder `config.yaml` title (falling back to the page title) and keeping the folder `color`, instead of a folder row without children.

## [1.0.0] - 2026-12-08

### Added

- Static Markdown documentation site built with Vite and React that reads `docs/`, prerenders every route, and ships a fuzzy search index.
- Sidebar navigation that follows the `docs/` folder tree, with per-folder `config.yaml` for ordering, hidden, and draft content.
- Mermaid diagram rendering with Pele, including readable contrast in dark mode.
- `npm start` script and a multi-stage Docker image that serves the prerendered site with nginx, clean routes, asset caching, and a 404 page.
- Interactive demo islands in Markdown via `{{demo:Name}}` shortcodes, without MDX.
- Frontmatter `slug` overrides for public URLs, and a `redirects.ts` inventory that emits nginx 301 redirects.
- Optional build-time image optimization with sharp, configurable via `DOCS_OPTIMIZE_IMAGES`, `DOCS_IMAGE_MAX_WIDTH`, and `DOCS_IMAGE_QUALITY`.
- Folder `expanded: true` option to open a sidebar folder by default.
- Obsidian syntax support: `![[image]]` embeds, relative images, `[[Page]]` wiki links with labels and heading anchors, and foldable `> [!type]` callouts.
- Image lightbox with zoom, captions, and a counter, plus full-resolution zoom variants for wide images (`DOCS_LIGHTBOX_MAX_WIDTH`).
- Light and dark theme color overrides from a `theme` block in `docs/config.yaml`.
- Per-folder sidebar title colors via `color` in folder `config.yaml`.
- Folder `index.md` pages now act as the folder's sidebar link instead of a duplicate child page.
- Mobile "On this page" table of contents for long docs.
- Search shortcut (Ctrl K or ⌘ K) and a per-page `search: false` opt-out.
- Mermaid diagram Download (PNG, SVG, `.mmd`) and Copy (Mermaid source, SVG, PNG) menus.
- README documentation for authoring, folder configuration, redirects, and the build architecture.

### Changed

- The search field is a native `<input type="search">`. `@react-spectrum/s2`, `unplugin-parcel-macros` and `gray-matter` are no longer dependencies; frontmatter is parsed with `yaml`.
- Mermaid export menus are a shared React component built on the HTML `popover` attribute.
- Search and the image lightbox share one lazy-loading helper, and the search dialog has a single frame for its loading, error and ready states.
- Demo islands are registered once in `src/demos/registry.ts`.
- Build scripts are TypeScript (`scripts/prerender.ts`), and the docs and search-chunk plugins drop redundant passes and options.

- UI is built on React Spectrum 2.
- Pages and client bundles are smaller: the topbar and sidebar are shared through nginx SSI includes, page bodies load on navigation, and search and Spectrum load lazily.
- Sidebar folders start collapsed at every nesting level unless they set `expanded: true`.
- Search returns section-level results with match snippets and prefetches its index on hover or focus for a faster first open.

### Fixed

- Upstreamed fixes from lucanerlich.com: path containment, route validation, heading-id collisions, safe prerender replacement, and focus and navigation handling in the app shell.
- Draft folders are skipped before their pages are read, so their frontmatter can no longer collide with published routes or fail the build.
- Opening search no longer shifts the page or misaligns the search overlay.
- Long code blocks and tables no longer cause horizontal page overflow.
- The mobile sidebar drawer no longer bounces when scrolling.
- Mermaid Download and Copy menus are no longer clipped by wide diagrams.

[Unreleased]: https://github.com/LucaNerlich/docs-renderer/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/LucaNerlich/docs-renderer/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/LucaNerlich/docs-renderer/releases/tag/v1.0.0
