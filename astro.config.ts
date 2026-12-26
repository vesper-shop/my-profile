import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://kawa.ee",
  image: {
    domains: ["moment.kawa.ee"],
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
