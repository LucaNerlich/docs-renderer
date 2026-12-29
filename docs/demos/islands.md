---
title: Demo islands
description: How to embed interactive React demos in Markdown with a shortcode.
order: 1
---

# Demo islands

Selected pages can embed interactive React demos without MDX. Put a shortcode alone in its own paragraph; the build replaces it with a placeholder, and the client hydrates that island after load.

## Example

The shortcode below mounts `CounterDemo` from the closed demo registry:

{{demo:CounterDemo}}

## Authoring

1. Add a React component named `*Demo.tsx` under `src/demos/`.
2. Register its name and `*Demo.tsx` module path in `src/demos/registry.ts`.
3. Embed it with `{{demo:YourDemoName}}` on its own line in Markdown.

Unknown demo names fail the build. Shortcodes inside prose paragraphs (not alone) also fail the build.
