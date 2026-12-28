// Turns the ring through every project and stops if a pedestal, its object or its plaque passes through a neighbor, a sign or a fence on the way, or a sign stands in a fence.
// Also stops if signs and fences are missing after someone went to a project through All work and closed it.
// Build first; needs Chrome and `npm install -g @playwright/cli`. Takes about a minute. Give an address to check another copy of the site.
import { execSync, spawn } from "node:child_process";
import { createRequire } from "node:module";
const { chromium } = createRequire(execSync("npm root -g", { encoding: "utf8" }).trim() + "/@playwright/cli/")("playwright-core");
const port = 4378, url = process.argv[2] ?? `http://127.0.0.1:${port}/`, server = process.argv[2] ? null : spawn(process.execPath, ["node_modules/astro/bin/astro.mjs", "preview", "--port", port, "--host", "127.0.0.1"], { stdio: "ignore" });
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 640 } });
  for (let go = 0; ; go++) try { await page.goto(url + "gallery/"); break; } catch (e) { if (go > 20) throw e; await page.waitForTimeout(300); }
  await page.waitForSelector("body.live", { state: "attached", timeout: 40000 }); await page.waitForSelector("#dawn", { state: "detached", timeout: 40000 });
  await page.waitForFunction(() => document.querySelector("#stage canvas").scene, null, { timeout: 40000 });
  await page.waitForTimeout(4000);
  const { hits, seen, poses } = await page.evaluate(async () => {
    const scene = document.querySelector("#stage canvas").scene, ids = Object.keys(JSON.parse(document.querySelector("#stage").dataset.pages)), CELL = .05, FLOOR = .04, wait = ms => new Promise(r => setTimeout(r, ms));
    const V = scene.position.constructor, M = scene.matrix.constructor, shapes = new Map, hits = {}, seen = new Set; let poses = 0;
    /** Points all over the surface of `unit`, in its own space, one for each small cell. Taken again when more of it has loaded. */
    const shape = unit => {
      let size = 0; unit.traverse(o => size += o.isMesh ? o.geometry.attributes.position.count : 0); const old = shapes.get(unit.uuid); if (old?.size === size) return old.points;
      const cells = new Map, back = new M().copy(unit.matrixWorld).invert(), m = new M, one = new M, a = new V, b = new V, c = new V, p = new V;
      unit.traverse(o => {
        if (!o.isMesh || o.visible === false) return; const at = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : at.count;
        for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
          m.multiplyMatrices(back, o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, one); m.multiply(one); }
          for (let i = 0; i + 2 < n; i += 3) {
            [a, b, c].forEach((v, j) => v.fromBufferAttribute(at, ix ? ix.getX(i + j) : i + j).applyMatrix4(m));
            const steps = Math.min(80, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / CELL * 1.3)) || 1;
            for (let u = 0; u <= steps; u++) for (let w = 0; w <= steps - u; w++) { p.copy(a).multiplyScalar(1 - (u + w) / steps).addScaledVector(b, u / steps).addScaledVector(c, w / steps); cells.set([p.x, p.y, p.z].map(x => Math.round(x / CELL)).join(), [p.x, p.y, p.z]); }
          }
        }
      });
      const points = [...cells.values()]; shapes.set(unit.uuid, { size, points }); return points;
    };
    const look = () => {
      poses++; const garden = scene.children.flatMap(o => o.isGroup ? o.children : []).filter(o => /^(sign|fence):/.test(o.name) && o.visible), projects = scene.children.filter(o => ids.includes(o.name) && o.visible), units = [...projects, ...garden].filter(o => Math.abs(o.position.x) < 7 && o.position.z < 0);
      const cells = new Map, p = new V;
      for (const u of units) { seen.add(u.name); for (const q of shape(u)) { p.set(...q).applyMatrix4(u.matrixWorld); if (p.y < FLOOR) continue; const key = [p.x, p.y, p.z].map(x => Math.floor(x / CELL)).join(), had = cells.get(key) ?? cells.set(key, new Set).get(key); had.add(u.name); } }
      const now = {}; for (const names of cells.values()) if (names.size > 1) { const n = [...names]; for (const a of n) for (const b of n) if (a < b && !(a.startsWith("fence") && b.startsWith("fence"))) now[`${a} + ${b}`] = (now[`${a} + ${b}`] ?? 0) + 1; }
      for (const k in now) if (now[k] > 2) hits[k] = Math.max(hits[k] ?? 0, now[k]);
    };
    for (const way of ["1", "-1"]) for (let i = 0; i < (way === "1" ? ids.length : 3); i++) { await wait(way === "1" && !i ? 0 : 250); look(); document.querySelector(`[data-turn="${way}"]`).click(); for (let k = 0; k < 7; k++) { await wait(110); look(); } }
    return { hits, seen: [...seen].sort(), poses };
  });
  console.log(`Looked at ${poses} moments: ${seen.length} projects, signs and fences.`);
  const bad = Object.entries(hits); for (const [pair, n] of bad) console.log(`PASSES THROUGH: ${pair} (${n} places)`);
  // All work moves the ring behind the page, so what stands there afterward must be the same as after turning to it.
  const standing = () => page.evaluate(() => document.querySelector("#stage canvas").scene.children.flatMap(o => o.isGroup ? o.children : []).filter(o => /^(sign|fence):/.test(o.name) && o.visible && Math.abs(Math.atan2(o.position.x, -o.position.z)) < .95).length);
  await page.click('header a[href$="/work/"]'); await page.waitForSelector("work-index"); await page.waitForTimeout(900); await page.click('work-index a[href$="/work/stir-the-stars/"]'); await page.waitForURL("**/stir-the-stars/"); await page.waitForTimeout(1600);
  await page.keyboard.press("Escape"); await page.waitForURL("**/gallery/"); await page.waitForTimeout(2800); const closed = await standing();
  for (const key of ["ArrowRight", "ArrowLeft"]) { await page.keyboard.press(key); await page.waitForTimeout(2300); } const turned = await standing(), whole = closed === turned && turned > 0;
  console.log(whole ? `All ${turned} signs and fences stand after closing a project.` : `MISSING: ${closed} signs and fences after closing a project, ${turned} after turning there.`);
  console.log(bad.length ? "Move them apart (EX, GAP and BREAK in src/scripts/scene.ts)." : "Nothing touches."); process.exitCode = bad.length || !whole ? 1 : 0;
} finally { await browser.close(); server?.kill(); }
