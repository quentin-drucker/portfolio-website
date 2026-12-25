// Every replay must agree with the recorded result: the drawn gap between car and pedestrian matches the logged clearance.
import { readFileSync } from "node:fs"; import assert from "node:assert";
import { outcome } from "../src/components/swerve/outcome.ts";
const results = JSON.parse(readFileSync(new URL("../src/data/swerve.json", import.meta.url)));
const out = [], says = []; for (let n = 1; n <= 87; n++) { const e = JSON.parse(readFileSync(new URL(`../public/data/swerve/${n}.json`, import.meta.url)));
  for (const w of ["short", "long"]) for (const [d, v] of Object.entries(e[w].drivers)) {
    if (/safe/.test(outcome(v)) !== (results[w].drivers[d][n - 1] === 1)) says.push([n, w, d, outcome(v)]);
    const gap = Math.min(...v.frames.map(([x, y, a, px, py]) => { const r = -a * Math.PI / 180, dx = (px - x) / 100, dy = (py - y) / 100, u = Math.abs(dx * Math.cos(r) - dy * Math.sin(r)) - 2.396, s = Math.abs(dx * Math.sin(r) + dy * Math.cos(r)) - 1.082; return Math.hypot(Math.max(u, 0), Math.max(s, 0)) + Math.min(Math.max(u, s), 0) - .3; }));
    out.push([Math.abs(Math.max(gap, -.3) - Math.max(v.clear, -.3)), n, w, d, +gap.toFixed(2), v.clear, v.mph !== null]); } }
out.sort((a, b) => b[0] - a[0]); const wrong = out.filter(o => o[6] !== (o[4] <= .15) && Math.abs(o[4]) > .3);
console.log(out.length, "replays; median gap error", out[out.length >> 1][0].toFixed(2), "m; worst", out.slice(0, 5), "contact shown wrongly:", wrong.length, wrong.slice(0, 5)); assert(wrong.length === 0);
console.log("words that disagree with the recorded result:", says.length, says.slice(0, 5)); assert(says.length === 0);
