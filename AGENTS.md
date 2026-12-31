# Repository Instructions

Read the maintainer documents under `docs/` before substantial changes. This file contains the
current rules for architecture, runtime boundaries, fallbacks, helper functions, and shared types.

## Project Overview

Personal website: one page in English, Chinese, and Japanese, built as a static Astro site and
deployed to Cloudflare Workers static assets with Void.

## Package Manager

Use pnpm commands, not npm or yarn.

## Commands

```bash
pnpm dev       # Astro development server
pnpm build     # Static build into dist/
pnpm preview   # Serve dist/ locally
pnpm deploy    # Build and deploy with Void
pnpm check     # astro sync, formatting, lint, and TypeScript checks
pnpm lint      # astro sync plus Vite+ lint
pnpm format    # Vite+ formatting
pnpm perf      # Lighthouse budgets on the live site; needs the global lhci (npm:@lhci/cli)
```

## Architecture

### Core stack

- **Astro 7** — static pages and build (`astro.config.ts`)
- **Tailwind CSS 4** — CSS-first configuration through `@tailwindcss/vite`
- **Vite+ 1.10** — lint, format, and checks (`vite.config.ts`)
- **Void 1.15** — Cloudflare packaging and deployment (`void.config.ts`, app type `static`)
- **TypeScript 7**

There is no client framework. Browser behaviour is a `<script>` inside the component that needs it.

### Project layout

```text
.
├── public/                 # Sitemap, robots, LLM profile files, and images
├── src/pages/              # /, /zh/, /ja/, and 404
├── src/layouts/            # Document shell and head metadata
├── src/components/         # Home page and its parts
├── src/i18n/               # en, zh, ja strings
├── src/data/               # Profile, experience, friends, blog feed (read at build)
├── src/styles/             # tokens.css and global.css
├── void.config.ts          # Void target, inference, Worker and Cloudflare settings
└── void.lock.json          # Void-recorded Cloudflare resource state
```

Generated files: `.astro/`, `.void/`, `dist/`, and `.wrangler/`. Do not edit them manually.

### Server routing

The site has no server routes. Every page, the sitemap, `/llms.txt`, `/llms-full.txt`, and the
share image (`/profile/me.png`) are static files served by Cloudflare Assets. If a server route is
ever needed, Void reads it from a root `routes/` directory: the path gives the URL, named exports
(`GET`, `POST`) give the methods, and catch-all segments use `[...name].ts`.

### Content

The social policy and the personal story are articles on blog.kawa.ee, not pages of this site.

## Authentication

The site has no sign-in. The other apps and sites sign in with my-auth (auth.yiming1234.cn).

## Environment and deployment

The site needs no secrets or environment variables. The `cloudflare` section of `void.config.ts`
holds only Worker settings and domains. If server code is ever added and needs a value, read it
through `c.env`, never `process.env`.

## Linting and formatting

Vite+ configuration lives in `vite.config.ts`: type-aware linting and type checking are enabled,
and `dist/**` and `.astro/**` are ignored. The formatter writes two-space indentation. `.astro`
files are not type-checked by `pnpm check`; see `docs/TECH.md`.

## Local Rules

- Do not add broad or speculative fallbacks. A `catch` block must have explicit recovery,
  translation, or cleanup behavior.
- Do not use `any`, `unknown`, or `undefined` as a fallback value or type. Write an explicit
  branch, and make a value required when it is always needed.
- Do not create one-line or one-call-site helper functions without a boundary or domain reason.
- UI uses the semantic tokens in `src/styles/tokens.css` (Anthropic palette, Lora and Poppins).
  Do not replace the theme or font stack when changing one feature.
- Do not add unit tests after the code is written. Prefer end-to-end tests of whole features that
  leave a repeatable result. To test a part alone, first list how it can fail, then write the code.
- Before adding complexity for a speculative or very unlikely race or security edge case, explain
  the concrete failure, its likelihood and the cost, and get agreement.
- Put a rule in types, lint or a test when it can be checked there. Keep prose for judgment calls,
  and delete text that restates code.

## Important files

| File                    | Purpose                                                |
| ----------------------- | ------------------------------------------------------ |
| `astro.config.ts`       | Site URL and Tailwind plugin                           |
| `vite.config.ts`        | Vite+ lint and format settings                         |
| `void.config.ts`        | Void application, Worker, and Cloudflare configuration |
| `void.lock.json`        | Void-recorded Cloudflare resource state (committed)    |
| `src/styles/tokens.css` | Colours, radii, and fonts                              |

## License

[AGPL-v3](LICENSE).
