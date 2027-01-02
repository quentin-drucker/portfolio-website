// Every project has its own sound: the Sound button on its page says what is heard. Reads the finished pages, so build first. A new project gets its sound in src/scripts/voices.ts.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
const pages = readdirSync("src/content/projects").filter(f => f.endsWith(".mdx")).map(f => f.slice(0, -4));
const silent = pages.filter(id => !/<button[^>]*id="sound"[^>]*title="You hear [^"]+"|<button[^>]*title="You hear [^"]+"[^>]*id="sound"/.test(readFileSync(`dist/work/${id}/index.html`, "utf8")));
assert.ok(pages.length, "no projects found"); assert.deepEqual(silent, [], `no sound: ${silent.join(", ")}`);
console.log(`Sounds: all ${pages.length} projects have one.`);
