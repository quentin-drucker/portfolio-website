// Thins the shipwreck map's sea floor out for its gallery object: node scripts/export-seafloor.mjs <shipwrecks project>
// Heights use the project's own squeezed depth scale, one byte each, west to east and north to south. Wrecks are [x, z] from 0 to 1.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
const from = resolve(process.argv[2] ?? "../shipwrecks-under-new-england"), read = f => readFileSync(`${from}/${f}`);
const { unpack, sample, toY } = await import(pathToFileURL(`${from}/src/sea.js`)), map = JSON.parse(read("public/data/map.json")), ships = JSON.parse(read("src/wrecks.json"));
const drop = n => map.bridges.find(b => b.name === n).drop;
const small = map.charted.filter(([lon, lat]) => !ships.some(w => Math.hypot((w.lon - lon) * .74, w.lat - lat) < .012)).length;   // counted as the map counts them
if (small + ships.length !== 1577 || map.deepest !== 4209 || ships.length !== 24 || drop("Nantucket") !== 11.8 || drop("Georges Bank") !== 72.6) throw Error("The project page quotes other numbers");
const sea = unpack(gunzipSync(read("public/data/seafloor.bin")), map.cols, map.rows, map.step), cols = 150, rows = 96, y = [];
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { let sum = 0; for (const a of [-.33, 0, .33]) for (const b of [-.33, 0, .33]) sum += sample(sea, map.cols, map.rows, (c + a) / (cols - 1) * (map.cols - 1), (r + b) / (rows - 1) * (map.rows - 1)); y.push(toY(sum / 9)); }
const low = Math.min(...y), high = Math.max(...y), at = v => +((v - low) / (high - low)).toFixed(4);
const out = { cols, rows, zero: at(toY(0)), drained: at(toY(-90)), heights: Buffer.from(y.map(v => Math.round((v - low) / (high - low) * 255))).toString("base64"), wrecks: ships.map(s => [+((s.lon - map.west) / (map.east - map.west)).toFixed(3), +((map.north - s.lat) / (map.north - map.south)).toFixed(3)]) };
writeFileSync("src/data/seafloor.json", JSON.stringify(out) + "\n"); console.log({ ...out, heights: out.heights.length, wrecks: out.wrecks.length }, low, high);
