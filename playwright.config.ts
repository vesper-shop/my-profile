import { defineConfig } from "@playwright/test";

const baseURL = "http://localhost:4322";

export default defineConfig({
  testDir: "e2e",
  outputDir: "e2e/.results",
  reporter: "list",
  use: { baseURL, colorScheme: "light" },
  webServer: {
    // Without the flag Astro detaches the server when an agent starts it.
    command: "pnpm build && pnpm preview --port 4322 --ignore-lock",
    url: baseURL,
  },
});
