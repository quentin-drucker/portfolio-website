import { defineMiddleware } from "astro:middleware";

/** Links that leave the portfolio open in a new tab. This covers every page, so new links need nothing extra. */
export const onRequest = defineMiddleware(async ({ site }, next) => {
  const page = await next();
  if (!page.headers.get("content-type")?.includes("text/html")) return page;
  const html = (await page.text()).replace(/<a (?=[^>]*href="(https?:[^"]*)")(?![^>]*target=)/g, (tag, href) => href === site?.href ? tag : '<a target="_blank" rel="noopener" ');
  return new Response(html, page);
});
