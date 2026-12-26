# Design System

The site uses Anthropic's brand palette and type, as published in the `brand-guidelines` skill of
[anthropics/skills](https://github.com/anthropics/skills). Feature work does not replace the global
theme or font stack.

## Palette

| Token                 | Light     | Dark      | Use                         |
| --------------------- | --------- | --------- | --------------------------- |
| `--background`        | `#faf9f5` | `#141413` | Page                        |
| `--foreground`        | `#141413` | `#faf9f5` | Text                        |
| `--muted-foreground`  | `#6b6a64` | `#b0aea5` | Secondary text              |
| `--border`, `--muted` | `#e8e6dc` | `#30302e` | Rules and quiet surfaces    |
| `--accent`            | `#d97757` | `#d97757` | Underlines, 404, focus ring |
| `--accent-blue`       | `#6a9bcc` | `#6a9bcc` | Second accent (name sweep)  |
| `--accent-green`      | `#788c5d` | `#788c5d` | Third accent (name sweep)   |

`--snow-*`, `--snowball-*`, `--petal-*`, and `--leaf-*` colour the falling effect only.

The brand mid gray `#b0aea5` reads at only 2.1:1 on the light background, so light-mode secondary
text uses the warmer `#6b6a64` (5.2:1).

## Type

- Body: Lora, then Georgia. The Latin fonts are self-hosted through Fontsource; `/zh/` and `/ja/` also load
  Noto Serif from Google Fonts without blocking the first paint, cut to the characters the page uses.
  Photo titles and memos change without a build, so they use the system's Chinese font.
- Headings and labels: Poppins, then Arial (`font-heading`).
- Chinese and Japanese: Noto Serif SC and Noto Serif JP, chosen by the page language.
- The signature: Dancing Script.

## Source of Truth

- `src/styles/tokens.css` defines the colours, fonts, and their Tailwind mappings.
- `src/styles/global.css` holds the base layer and the entrance, sweep, and signature animations.
- `.dark` on the root element switches modes; see the theme section of `ARCHITECTURE.md`.

Components consume semantic utilities such as `bg-muted`, `text-muted-foreground`,
`border-border`, `text-accent`, and `text-foreground`.

## Principles

1. Use the semantic tokens; no feature-local palette.
2. Prefer borders and surface contrast over decorative shadows. The one frosted surface is the top
   edge of the window, where the page fades out as it scrolls under it.
3. Keep controls quiet: the language, theme, and sponsor icons sit in the footer after the links.
   Headphones on the avatar play a random calm Minecraft track from
   `img.yiming1234.cn/minecraft/music/game/`; they turn the accent colour while playing, pause on the
   next press, name the track in their label, and move to another random track when one ends.
   Link exchange is one card below the Friends avatars: my avatar, name, domain, and description as
   they would appear in a friend list, a button that copies them, and a link to the pull requests.
4. Preserve keyboard access, visible focus, labels, and reduced-motion-friendly behavior.
