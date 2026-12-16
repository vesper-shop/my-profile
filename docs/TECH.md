# Technology Stack

## Overview

| Technology        | Role                                                     |
| ----------------- | -------------------------------------------------------- |
| Astro             | Static pages, components, and the build                  |
| Tailwind CSS      | CSS-first styling through `@tailwindcss/vite`            |
| rough-notation    | The hand-drawn underlines                                |
| Vite+             | Lint, formatting, and TypeScript checks (`vp check`)     |
| Void              | Cloudflare packaging and deployment of the static output |
| Cloudflare Assets | Serves every file; the site has no server routes         |

Exact versions are recorded in `package.json`. The `vite` override in `pnpm-workspace.yaml` makes
Astro build with the Vite+ core.

## Build

`astro build` writes every page and the contents of `public/` to `dist/`. `void.config.ts` declares
the app as `static` with `outputDir: "dist"`, and `routing.notFound: "404-page"` serves `404.html`
for any other path.

## Type checking

`pnpm check` runs `astro sync` and `vp check`, which type-checks the `.ts` files with TypeScript 7.
`astro check` does not support TypeScript 7, so `.astro` files are checked by the build only.
TypeScript 7.1 adds content mappers (`@astrojs/ts-content-mapper`), which will type-check `.astro`
files with `tsc`.

## Environment strategy

The site has no environment variables or secrets. Worker settings and domains belong in the
`cloudflare` section of `void.config.ts`.

## Commands

```bash
pnpm dev       # Astro development server
pnpm build     # Static build into dist/
pnpm preview   # Serve dist/ locally
pnpm deploy    # Build and deploy with Void
pnpm check     # astro sync, formatting, lint, and TypeScript checks
pnpm lint      # astro sync and lint
pnpm format    # Formatting
```
