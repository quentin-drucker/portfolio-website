// Finds dead links in the built site (run `npm run build` first). `--internal` skips the network and checks only this site's own pages and files.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
const dist = "dist", base = (process.env.BASE_PATH ?? "/").replace(/\/$/, ""), here = (process.env.SITE_URL ?? "https://quentin-drucker.github.io");
const html = readdirSync(dist, { recursive: true }).map(String).filter(f => f.endsWith(".html"));
const links = new Map(), dead = [], unsure = [];
for (const f of html) for (const [, , raw] of readFileSync(join(dist, f), "utf8").matchAll(/\s(href|src|poster|data-src)="([^"]+)"/g)) {
  const url = raw.replaceAll("&amp;", "&").replaceAll("&#38;", "&"); if (!links.has(url)) links.set(url, f.replaceAll("\\", "/"));
}
const file = p => { const f = join(dist, decodeURIComponent(p)); return existsSync(p.endsWith("/") ? join(f, "index.html") : f) || p.endsWith("/") && existsSync(f) ? f : null; };
for (const [url, page] of links) {
  if (/^(https?:|mailto:|data:)/.test(url)) continue;
  if (url.startsWith("//")) { dead.push(`${url}  (two slashes point to another site, on ${page})`); continue; }
  const [path, hash] = url.split("#"), target = path ? path.split("?")[0] : null;
  if (target && (!target.startsWith(base + "/") || !file(target.slice(base.length)))) dead.push(`${url}  (on ${page})`);
  else if (hash) { const doc = target ? join(dist, target.slice(base.length), "index.html") : join(dist, page); if (!readFileSync(doc, "utf8").includes(`id="${hash}"`)) dead.push(`${url}  (no such section, on ${page})`); }
}
let outside = [];
if (!process.argv.includes("--internal")) {
  outside = [...links].filter(([u]) => /^https?:/.test(u) && !u.startsWith(here + base + "/work/") && !u.includes("fonts."));
  const own = new RegExp(`rel="canonical" href="([^"]+)"`), canon = new Set(html.map(f => readFileSync(join(dist, f), "utf8").match(own)?.[1]));
  outside = outside.filter(([u]) => !canon.has(u));
  await Promise.all(outside.map(async ([url, page]) => {
    for (let go = 0; ; go++) {
      const status = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 link-check" }, signal: AbortSignal.timeout(15000) }).then(r => r.status, e => e.name);
      if (status === 200) return;
      if (status === 404 || status === 410) return void dead.push(`${url}  ${status} (on ${page})`);
      if (go === 1) return void unsure.push(`${url}  ${status}`);   // some sites refuse scripts: open these by hand
    }
  }));
}
console.log(`${links.size} links on ${html.length} pages${outside.length ? `, ${outside.length} of them to other sites` : ", own pages and files only"}.`);
if (unsure.length) console.log("Could not be checked, open by hand:\n  " + unsure.join("\n  "));
if (dead.length) { console.error("Dead:\n  " + dead.join("\n  ")); process.exit(1); }
console.log("No dead links.");
