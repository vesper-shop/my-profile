import { defineConfig } from "vite-plus";

// Vite+ lint and format settings. Astro builds the site from astro.config.ts.
export default defineConfig({
  lint: {
    ignorePatterns: ["dist/**", ".astro/**"],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  fmt: {
    indent: "tab",
    ignorePatterns: ["dist/**", ".astro/**", "**/*.astro"],
  },
});
