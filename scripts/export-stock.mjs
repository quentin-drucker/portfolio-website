// The price line on the market game's gallery object, from the game's own data: node scripts/export-stock.mjs <could-you-have-beaten-the-market project>
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const home = pathToFileURL(process.argv[2] + "/"), { datesOf } = await import(new URL("src/market.js", home));
const file = JSON.parse(readFileSync(new URL("public/prices/NFLX.json", home))), days = datesOf(file), from = days.findIndex(d => d >= new Date("2010-09-01")), to = from + 504;
const line = Array.from({ length: 127 }, (_, i) => Math.log(file.p[from + i * 4])), low = Math.min(...line), high = Math.max(...line);
if (days[from].getUTCFullYear() !== 2010 || days[to].getUTCFullYear() !== 2012) throw new Error("not the years printed on the object");
writeFileSync("src/data/stock.json", JSON.stringify(line.map(v => +((v - low) / (high - low)).toFixed(3))) + "\n"); console.log(days[from], days[to]);
