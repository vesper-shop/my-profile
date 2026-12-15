# Technology Stack

This document describes the architecture currently used by the repository.

## Overview

The project is a pnpm workspace containing:

- a React 19 SPA built with Vite+
- TanStack Router file-based client routes
- Cloudflare Workers static assets, packaged and deployed by Void
- the `@my-profile/ui` package

## Core runtime

| Technology              | Role                                                      |
| ----------------------- | --------------------------------------------------------- |
| Vite+                   | Development, build, lint, formatting, and checks          |
| Void                    | Cloudflare packaging and deployment                       |
| React + TanStack Router | Browser SPA and file-based routes                         |
| Tailwind CSS            | CSS-first styling with the existing project design tokens |
| Cloudflare Assets       | Static client files                                       |

Exact versions are recorded in `package.json` and each workspace package manifest.

## Build and routing

`vite.config.ts` installs Void, TanStack Router code generation, React, and Tailwind. Production
creates `dist/client/` for static assets, `dist/ssr/` for Void's own Worker runtime, and a native
Cloudflare Build Output in `.cloudflare/output/v1`. The build also writes one HTML shell per route
(`social.html`, `story.html`) and a `noindex` `404.html`.

The site has no server routes, so every request is served from Cloudflare Assets. The sitemap,
LLM profile files, and share image are static files under `public/`.

Generated files in `.void/`, `dist/`, `.cloudflare/`, and `src/routeTree.gen.ts` are not edited manually.

## Code boundaries

- `src/` contains browser state and UI.
- `packages/ui` contains reusable visual, footer, and terminal components.
- Worker code, if ever added, belongs in `routes/` and `server/`.

## Environment strategy

The site has no environment variables, secrets, or `env.ts` schema. Worker settings and domains
belong in the `cloudflare` section of `void.config.ts`.

## Commands

```bash
pnpm dev       # Local Void/Vite+ development server
pnpm build     # Production build
pnpm deploy    # Production build and Cloudflare deployment
pnpm check     # Codegen, formatting, lint, and TypeScript checks
pnpm lint      # Codegen and lint
pnpm format    # Formatting
```
