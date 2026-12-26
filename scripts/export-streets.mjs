// Cuts the middle of downtown out of the Seattle street-name map for its gallery object: node scripts/export-streets.mjs <street-names project>
// Streets are polylines per kind of name, buildings are [x, z, width, depth, turn, height]. Numbers are hundredths of the piece's half width.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const from = resolve(process.argv[2] ?? "../street-names-and-who-they-honor"), load = f => import(pathToFileURL(`${from}/src/${f}.js`));
const { unpack } = await load("geo"), { about, KINDS, tally } = await load("names"), map = unpack(JSON.parse(readFileSync(`${from}/public/map.json`, "utf8")));
const t = tally(map.streets.map(s => s.name));
if (t.sourced !== 61 || t.people !== 37 || t.women !== 5 || t.unsure !== 16 || t.bare !== 32) throw Error(`The project page quotes other totals: ${JSON.stringify(t)}`);
const CX = .55, CZ = .55, HALF = 6.75, put = ([x, z]) => [(x - CX) / HALF * 100, (z - CZ) / HALF * 100], pairs = l => Array.from({ length: l.length / 2 }, (_, i) => put([l[2 * i], l[2 * i + 1]]));
const gap = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dz); };
const thin = (l, e) => { if (l.length < 3) return l; let far = 0, at = 0; for (let i = 1; i < l.length - 1; i++) { const d = gap(l[i], l[0], l.at(-1)); if (d > far) { far = d; at = i; } } return far > e ? [...thin(l.slice(0, at + 1), e).slice(0, -1), ...thin(l.slice(at), e)] : [l[0], l.at(-1)]; };
const EDGE = 97, flat = l => l.flatMap(p => p.map(Math.round));
/** The parts of a line inside the square. */
function cut(l) {
  const out = []; let run = [];
  for (let i = 1; i < l.length; i++) {
    let [a, b] = [l[i - 1], l[i]], lo = 0, hi = 1; const d = [b[0] - a[0], b[1] - a[1]];
    for (const k of [0, 1]) for (const s of [-1, 1]) { const v = d[k] * s, room = EDGE - a[k] * s; if (Math.abs(v) < 1e-9) { if (room < 0) lo = 2; } else if (v > 0) hi = Math.min(hi, room / v); else lo = Math.max(lo, room / v); }
    if (lo >= hi) { if (run.length) out.push(run); run = []; continue; }
    const at = k => [a[0] + d[0] * k, a[1] + d[1] * k]; if (!run.length || lo > 0) { if (run.length) out.push(run); run = [at(lo)]; } run.push(at(hi)); if (hi < 1) { out.push(run); run = []; }
  }
  if (run.length) out.push(run); return out;
}
const streets = {};
for (const s of map.streets) for (const l of s.lines) for (const c of cut(pairs(l))) { const p = thin(c, .8); if (p.reduce((n, q, i) => n + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0) > 6) (streets[about(s.name)?.kind ?? "bare"] ??= []).push(flat(p)); }
let bay = pairs(map.water[0][0]);
for (const k of [0, 1]) for (const s of [-1, 1]) bay = bay.flatMap((p, i) => { const q = bay[(i + 1) % bay.length], a = EDGE - p[k] * s, b = EDGE - q[k] * s, x = () => { const f = a / (a - b); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; }; return a >= 0 ? b >= 0 ? [q] : [x()] : b >= 0 ? [x(), q] : []; });
const buildings = map.buildings.map(b => {
  const p = pairs(b.rings[0]); let best = null;
  p.forEach((a, i) => { const q = p[(i + 1) % p.length], t = Math.atan2(q[1] - a[1], q[0] - a[0]), c = Math.cos(t), s = Math.sin(t), u = p.map(v => v[0] * c + v[1] * s), w = p.map(v => v[1] * c - v[0] * s), x = [Math.min(...u), Math.max(...u)], z = [Math.min(...w), Math.max(...w)], W = x[1] - x[0], D = z[1] - z[0]; if (!best || W * D < best.area) { const m = (x[0] + x[1]) / 2, n = (z[0] + z[1]) / 2; best = { area: W * D, box: [m * c - n * s, m * s + n * c, W, D, t] }; } });
  return { ...best, h: b.h };
}).filter(b => Math.max(Math.abs(b.box[0]) + b.box[2] / 2, Math.abs(b.box[1]) + b.box[3] / 2) < 95 && b.area > 9).sort((a, b) => b.area * b.h - a.area * a.h).slice(0, 330)
  .map(({ box: [x, z, w, d, t], h }) => [Math.round(x), Math.round(z), +w.toFixed(1), +d.toFixed(1), +t.toFixed(2), +(h / HALF * 100).toFixed(1)]);
const out = { colors: Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.color])), streets, bay: flat(thin([...bay, bay[0]], .7)), buildings };
writeFileSync("src/data/streets.json", JSON.stringify(out) + "\n"); console.log(Object.entries(streets).map(([k, v]) => `${k} ${v.length}`).join(", "), "| bay", out.bay.length / 2, "| buildings", buildings.length, "|", JSON.stringify(out).length, "bytes");
