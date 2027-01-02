// Photographs every project for its link preview: public/previews/<project>.jpg. Build first; needs Chrome and `npm install -g @playwright/cli`.
// Name projects to redo only those: node scripts/make-previews.mjs poke-the-jelly
// Then it lays them all out in one picture for the README, .github/all-work.jpg. For that picture alone: node scripts/make-previews.mjs --sheet
import { execSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(execSync("npm root -g", { encoding: "utf8" }).trim() + "/@playwright/cli/")("playwright-core");
const port = 4377, every = readdirSync("src/content/projects").map(f => f.replace(/\.mdx$/, "")), named = process.argv.slice(2), ids = named.length ? named.filter(n => n !== "--sheet") : [...every];
const server = spawn(process.execPath, ["node_modules/astro/bin/astro.mjs", "preview", "--port", port, "--host", "127.0.0.1"], { stdio: "ignore" });
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
const field = (id, key) => readFileSync(`src/content/projects/${id}.mdx`, "utf8").match(new RegExp(`^${key}: *"?(.*?)"?\\r?$`, "m"))[1];
async function shoot(id) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  await page.addInitScript(only => document.addEventListener("readystatechange", () => {   // leave its neighbors out of the ring
    const stage = document.querySelector("#stage"), all = JSON.parse(stage.dataset.pages); stage.dataset.pages = JSON.stringify({ [only]: all[only] });
  }, { once: true }), field(id, "object"));
  for (let go = 0; ; go++) try { await page.goto(`http://127.0.0.1:${port}/work/${id}/`); break; } catch (e) { if (go > 20) throw e; await page.waitForTimeout(300); }
  await page.waitForSelector("body.live", { timeout: 40000 }); await page.waitForSelector("#dawn", { state: "detached", timeout: 40000 });
  await page.evaluate(([name, note, wide]) => {
    document.querySelector("header nav").remove(); document.querySelector("#sound").remove(); document.querySelector("#ways").remove();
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
/** All projects side by side, their colors running through the spectrum, back and forth from row to row. */
async function sheet() {
  const hue = id => { const [r, g, b] = readFileSync(`src/content/projects/${id}.mdx`, "utf8").match(/sand: "#(..)(..)(..)"/).slice(1).map(x => parseInt(x, 16) / 255), hi = Math.max(r, g, b), d = hi - Math.min(r, g, b) || 1; return ((hi === r ? (g - b) / d : hi === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 380) % 360; };
  const list = every.filter(id => existsSync(`public/previews/${id}.jpg`)).sort((a, b) => hue(a) - hue(b)), rows = Math.max(1, Math.round(list.length / 6)), page = await browser.newPage({ viewport: { width: 1680, height: 100 } });
  const cell = id => `<figure class="${/^senior: true/m.test(readFileSync(`src/content/projects/${id}.mdx`, "utf8")) ? "senior" : ""}" style="--c:${readFileSync(`src/content/projects/${id}.mdx`, "utf8").match(/sand: "(#.{6})"/)[1]}"><img src="data:image/jpeg;base64,${readFileSync(`public/previews/${id}.jpg`, "base64")}"><figcaption>${field(id, "name")}</figcaption></figure>`;
  const font = readFileSync("node_modules/@fontsource/familjen-grotesk/files/familjen-grotesk-latin-700-normal.woff2", "base64");
  await page.setContent(`<style>@font-face{font-family:F;src:url(data:font/woff2;base64,${font})}body{margin:0;font:22px/1.05 F}div{display:flex}figure{position:relative;flex:1;height:262px;margin:0;overflow:hidden;background:var(--c)}img{position:absolute;left:50%;top:-34px;width:758px;translate:-190px 0}.senior img{width:590px;top:-27px;translate:-165px 0}figcaption{position:absolute;inset:auto 0 0;padding:46px 14px 14px;letter-spacing:-.02em;color:#1c140c;text-align:center;text-wrap:balance;background:linear-gradient(transparent,var(--c) 56%)}</style>`
    + Array.from({ length: rows }, (_, r) => { const part = list.slice(Math.round(r * list.length / rows), Math.round((r + 1) * list.length / rows)); return `<div>${(r % 2 ? part.reverse() : part).map(cell).join("")}</div>`; }).join(""));
  await page.evaluate(() => document.fonts.ready); mkdirSync(".github", { recursive: true });
  await page.screenshot({ path: ".github/all-work.jpg", quality: 88, fullPage: true }); await page.close();
}
try {
  mkdirSync("public/previews", { recursive: true });
  await Promise.all([0, 1, 2, 3].map(async () => { for (let id; id = ids.shift();) await shoot(id); }));
  await sheet();
} finally { await browser.close(); server.kill(); }
