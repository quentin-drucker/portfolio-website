// Writes src/data/land.json, the coastlines on the Slow-Motion Internet globe: node scripts/export-land.mjs <path to slow-motion-internet>
// Natural Earth's smallest map (public domain), as [longitude, latitude, …] in tenths of a degree, one list per outline.
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
const need = createRequire(join(resolve(process.argv[2]), "package.json")), { feature } = need("topojson-client"), topo = need("world-atlas/land-110m.json");
const land = feature(topo, topo.objects.land), shapes = land.type === "FeatureCollection" ? land.features.map(f => f.geometry) : [land.geometry];
const rings = shapes.flatMap(g => g.type === "Polygon" ? [g.coordinates] : g.coordinates).flat().map(ring => {
  let turn = 0;   // follow an outline across the date line instead of jumping back
  const pts = ring.map(([x, y], i) => { if (i) { const jump = x - ring[i - 1][0]; if (jump > 180) turn -= 360; else if (jump < -180) turn += 360; } return [x + turn, y]; });
  if (Math.abs(pts.at(-1)[0] - pts[0][0]) > 180) pts.push([pts.at(-1)[0], -90], [pts[0][0], -90]);   // Antarctica circles the pole
  return pts.flat().map(v => Math.round(v * 10));
});
if (rings.length < 100) throw new Error(`Only ${rings.length} outlines: the map looks incomplete`);
writeFileSync("src/data/land.json", JSON.stringify(rings)); console.log(`${rings.length} outlines, ${Math.round(JSON.stringify(rings).length / 1024)} KB`);
