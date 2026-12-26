// Photographs every project for its link preview: public/previews/<project>.jpg. Build first; needs Chrome and `npm install -g @playwright/cli`.
// Name projects to redo only those: node scripts/make-previews.mjs poke-the-jelly
import { execSync, spawn } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(execSync("npm root -g", { encoding: "utf8" }).trim() + "/@playwright/cli/")("playwright-core");
const port = 4377, ids = process.argv.length > 2 ? process.argv.slice(2) : readdirSync("src/content/projects").map(f => f.replace(/\.mdx$/, ""));
const server = spawn(process.execPath, ["node_modules/astro/bin/astro.mjs", "preview", "--port", port, "--host", "127.0.0.1"], { stdio: "ignore" });
const browser = await chromium.launch({ channel: "chrome" });
const field = (id, key) => readFileSync(`src/content/projects/${id}.mdx`, "utf8").match(new RegExp(`^${key}: *"?(.*?)"?\\r?$`, "m"))[1];
async function shoot(id) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  await page.addInitScript(only => document.addEventListener("readystatechange", () => {   // leave its neighbors out of the ring
    const stage = document.querySelector("#stage"), all = JSON.parse(stage.dataset.pages); stage.dataset.pages = JSON.stringify({ [only]: all[only] });
  }, { once: true }), field(id, "object"));
  for (let go = 0; ; go++) try { await page.goto(`http://127.0.0.1:${port}/work/${id}/`); break; } catch (e) { if (go > 20) throw e; await page.waitForTimeout(300); }
  await page.waitForSelector("body.live", { timeout: 40000 });
  await page.evaluate(([name, note, wide]) => {
    document.querySelector("header nav").remove(); document.querySelector("#ways").remove();
    const card = document.createElement("div"), h = document.createElement("h1"), p = document.createElement("p");
    h.textContent = name; p.textContent = note; card.append(h, p); document.querySelector("main").replaceChildren(card);
    card.style.cssText = `position:fixed;left:${wide ? 672 : 642}px;right:50px;bottom:52px`; p.style.cssText = "margin:0;font-size:28px;line-height:1.25;font-weight:600";
    h.style.cssText = "margin:0 0 18px;line-height:.95;letter-spacing:-.04em;font-weight:700"; document.querySelector("#home").style.fontSize = "24px";
    if (!wide) document.querySelector("#stage").style.cssText += "transform:scale(1.2);transform-origin:26% 55%";
    document.querySelector("main").style.cssText = `position:fixed;inset:0;background:linear-gradient(105deg,transparent ${wide ? 47 : 43}%,color-mix(in srgb,var(--bg) 88%,transparent) ${wide ? 72 : 57}%)`;   // quieter sand behind the words
    let size = 92; do h.style.fontSize = `${size -= 2}px`; while (h.scrollWidth > h.clientWidth || h.offsetHeight > 300);
  }, [field(id, "name"), field(id, "note"), id === "learning-to-swerve"]);   // the car already fills its side
  await page.waitForTimeout(5000);   // the camera settles and the object finishes loading
  await page.screenshot({ path: `public/previews/${id}.jpg`, quality: 86, scale: "css" });
  await page.close();
}
try {
  mkdirSync("public/previews", { recursive: true });
  await Promise.all([0, 1, 2, 3].map(async () => { for (let id; id = ids.shift();) await shoot(id); }));
} finally { await browser.close(); server.kill(); }
