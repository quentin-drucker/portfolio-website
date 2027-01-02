// Rebuilds src/data/reach.json, the slime mold in the gallery: node scripts/export-reach.mjs <path to how-far-can-i-get-in-30-minutes>
// Stops if the reach is not what the site shows: 18 square miles from Westlake on a weekday at 8:30 AM by bus and train.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const from = resolve(process.argv[2]), R = 5600   // meters from the middle to the edge of the dish
const { Engine, unpack } = await import(pathToFileURL(`${from}/src/engine.js`)), read = async f => unpack(readFileSync(`${from}/public/data/${f}`))
const e = new Engine(JSON.parse(new TextDecoder().decode(await read('meta.bin'))), await read('reach.bin'))
const start = [-122.3371, 47.6114], r = e.solve({ start, mode: 'bus', day: 0, clock: 30600 }), { shape, area } = e.field(r)
if (Math.round(area[30]) !== 18) throw new Error(`${area[30]} square miles`)
const [gx, gy] = e.toGrid(start), south = e.toGrid([start[0], start[1] - .01])[1] > gy ? 1 : -1, cx = gx * e.sx, cy = gy * e.sy
const near = ([x, y]) => [Math.round(x), Math.round(y)], inside = (x, y) => Math.hypot(x, y) < R - 250

// The outline: the cells within 30 minutes, softened, then traced where they cross one half.
const S = 30, n = 2 * Math.ceil(R / S) + 1, h = (n - 1) / 2; let f = new Float32Array(n * n)
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = (x - h) * S, Y = (y - h) * S, c = Math.floor((cx + X) / S) + Math.floor((cy + Y * south) / S) * e.gw; f[y * n + x] = inside(X, Y) && shape[c] <= 1800 ? 1 : 0 }
for (let k = 0; k < 6; k++) for (const d of [1, n]) f = f.map((v, i) => i < n || i >= n * n - n || i % n === 0 || i % n === n - 1 ? 0 : (f[i - d] + 2 * v + f[i + d]) / 4)
const next = new Map(), at = (i, j) => { const t = (.5 - f[i]) / (f[j] - f[i]); return [((i % n) + ((j % n) - (i % n)) * t - h) * S, ((i / n | 0) + ((j / n | 0) - (i / n | 0)) * t - h) * S] }
for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) {
  const a = y * n + x, c = [a, a + 1, a + n + 1, a + n], on = c.map(i => f[i] >= .5), cut = []
  for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; if (on[k] !== on[m]) cut.push({ id: Math.min(c[k], c[m]) * 2 + (Math.abs(c[k] - c[m]) === 1 ? 0 : 1), p: at(c[k], c[m]), leaves: on[k] }) }
  for (let k = 0; k < cut.length; k++) if (cut[k].leaves) next.set(cut[k].id, { p: cut[k].p, to: cut[(k + 1) % cut.length].id })   // the body stays on one side, so every ring runs the same way
}
const trim = (l, tol) => { // Ramer-Douglas-Peucker
  const [a, b] = [l[0], l.at(-1)], w = Math.hypot(b[0] - a[0], b[1] - a[1]); let far = 0, k = 0
  for (let i = 1; i < l.length - 1; i++) { const d = w ? Math.abs((b[0] - a[0]) * (a[1] - l[i][1]) - (a[0] - l[i][0]) * (b[1] - a[1])) / w : Math.hypot(l[i][0] - a[0], l[i][1] - a[1]); if (d > far) { far = d; k = i } }
  return far > tol ? [...trim(l.slice(0, k + 1), tol).slice(0, -1), ...trim(l.slice(k), tol)] : [a, b]
}
const rings = []
while (next.size) { let id = next.keys().next().value; const l = []; while (next.has(id)) { const q = next.get(id); next.delete(id); l.push(q.p); id = q.to } if (l.length > 9) { l.push(l[0]); const t = trim(l, 5).slice(0, -1); if (t.length > 3) rings.push(t) } }
const size = l => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0) / 2, main = Math.sign(size(rings.reduce((a, b) => Math.abs(size(a)) > Math.abs(size(b)) ? a : b)))
const has = (l, [x, y]) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return p[1] > y !== q[1] > y && x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0] ? !s : s }, false)
const body = rings.filter(l => size(l) * main > 30000).map(l => ({ l, holes: [] }))
for (const l of rings) if (size(l) * main < -30000) body.filter(b => has(b.l, l[0])).sort((a, b) => Math.abs(size(a.l)) - Math.abs(size(b.l)))[0]?.holes.push(l)

// The veins that carry the most routes, joined end to end while their weight stays alike.
const v = e.veins(r), segs = []
for (let i = 0; i < v.length; i += 7) { const p = [v[i] * e.sx - cx, (v[i + 1] * e.sy - cy) * south], q = [v[i + 2] * e.sx - cx, (v[i + 3] * e.sy - cy) * south]; if (v[i + 6] >= 260 && v[i + 5] < 1800 && inside(...p) && inside(...q)) segs.push({ p, q, w: v[i + 6] }) }
const from0 = new Map(); for (const s of segs) { const k = near(s.p).join(); from0.set(k, [...(from0.get(k) ?? []), s]) }
const veins = []
for (const s of segs.sort((a, b) => b.w - a.w)) {
  if (s.used) continue
  const l = [s.p]; let c = s, w = 0, m = 0
  while (c) { c.used = true; l.push(c.q); w += c.w; m++; const o = (from0.get(near(c.q).join()) ?? []).filter(t => !t.used && t.w > s.w / 2.2).sort((a, b) => b.w - a.w)[0]; c = o }
  const t = trim(l, 14); if (t.reduce((d, p, i) => i ? d + Math.hypot(p[0] - t[i - 1][0], p[1] - t[i - 1][1]) : 0, 0) > 90) veins.push([Math.round(w / m), ...t.flatMap(near)])
}
const out = JSON.stringify({ radius: R, body: body.map(b => [b.l, ...b.holes].map(l => l.flatMap(near))), veins }); writeFileSync(new URL('../src/data/reach.json', import.meta.url), out)
console.log(`${(out.length / 1024).toFixed()} KB, ${body.length} bodies, ${rings.length} rings, ${veins.length} veins`)
