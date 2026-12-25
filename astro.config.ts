import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";

// The live address is https://quentin-drucker.github.io/. Set SITE_URL and BASE_PATH to build for another one.
export default defineConfig({
  site: process.env.SITE_URL ?? "https://quentin-drucker.github.io",
  base: process.env.BASE_PATH ?? "/",
  trailingSlash: "always",
  integrations: [mdx(), sitemap()],
});
