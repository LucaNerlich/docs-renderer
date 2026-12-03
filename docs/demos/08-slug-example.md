---
title: Slug override example
description: Demonstrates frontmatter slug overriding the filesystem path.
order: 2
slug: /examples/custom-slug/
---

# Slug override example

This file lives at `docs/demos/08-slug-example.md`, but the public URL is `/examples/custom-slug/` because of the `slug` frontmatter field.

The abandoned filesystem path `/demos/08-slug-example/` is listed in `redirects.ts` so Coolify/nginx can issue a `301` to the canonical slug.
