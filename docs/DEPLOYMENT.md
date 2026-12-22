# Deployment

The site builds with Astro and deploys as the `my-profile` Cloudflare Worker.

## Runtime Resources

| Binding  | Type   | Purpose           |
| -------- | ------ | ----------------- |
| `ASSETS` | Assets | Built static site |

The `cloudflare` section of `void.config.ts` is the source of truth for resource bindings;
`void.lock.json` records the resolved resources and is committed. The site has no environment
variables or secrets.

## Domains

`void.config.ts` binds `kawa.ee`, `www.kawa.ee`, `yiming1234.cn`, and `www.yiming1234.cn`
to the Worker as custom domains. Cloudflare Single Redirects, configured on each zone rather than in
this repository, run before the Worker and send `www.kawa.ee` and `www.yiming1234.cn` (301) to their
apex domains.

Transform Rules on the `kawa.ee` zone answer `Accept: text/markdown` with the built `index.md` files
and add `Vary: Accept`, the home page `Link` header, and the content types of
`/.well-known/api-catalog` and `/.well-known/ai-catalog.json`. The negotiation, `Vary`, and `Link`
rules also cover `design.kawa.ee`, `ui.kawa.ee`, and `sticker.kawa.ee`. Another rule serves the MCP
server cards of `blog.kawa.ee` and `memos.kawa.ee` at `/.well-known/mcp/server-card.json`. Do not add
`_headers` or `routing.headers`: either puts a Worker in front of every request.

The zone is signed with DNSSEC, and NETIM holds its key. Delete the key there before changing
nameservers. `SVCB` records under `_agents` announce the AI catalog and the two MCP servers (DNS-AID).

## Commands

```bash
pnpm dev      # Astro development server
pnpm check    # astro sync, lint, formatting checks, and TypeScript
pnpm build    # static build into dist/
pnpm deploy   # build and deploy with `void deploy --platform cloudflare`
```

Workers Builds runs `pnpm check && pnpm build` on every push to `main` and then deploys with the same
`void deploy` command, so a failing check stops the deploy. GitHub Actions (`commit-ci.yml`) runs on pull requests
only. Do not run
`pnpm deploy` for a pushed commit: two concurrent deploys supersede each other and the build fails.

## Worker Size

The Cloudflare free-plan compressed Worker limit is 3 MiB. `pnpm build` does not report the upload
size; Cloudflare rejects an over-limit upload during `pnpm deploy`, before traffic moves, and Void
keeps the previous deployment active.

## Operational Notes

- The pages, sitemap, LLM profile files, and images are all served directly by Cloudflare Assets;
  the site has no server routes. Unknown paths get `404.html` with a 404 status.
- `nodejs_compat` stays enabled in `void.config.ts` for Void's own Worker runtime.
