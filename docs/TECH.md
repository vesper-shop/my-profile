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

`pnpm check` runs `astro sync`, `vp check` for the `.ts` files, and `tsc` for the `.astro` files.
`tsconfig.astro.json` adds the content mapper that reads them; it is separate because `vp check`
refuses mappers.

## Tests

`pnpm e2e` builds the site and checks it in a browser with Playwright: the three languages and their
Markdown copies, the photos and memos, the theme, the falling effect when it is on, the link card,
and the files agents look for. Run `pnpm exec playwright install chromium` once before.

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
pnpm e2e       # Build and test the site in a browser
pnpm lint      # astro sync and lint
pnpm format    # Formatting
```
