// Searches All work the way people type: names, topics, mistakes, initials. Reads the finished page, so build first.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { finder } from "../src/scripts/find.ts";
const list = JSON.parse(readFileSync("dist/work/index.html", "utf8").match(/<script[^>]*data-index[^>]*>(.*?)<\/script>/s)[1]), find = finder(list);
const names = q => find(q).map(h => list[h.i].name);
const first = {
  "jelly": "Poke the Jelly", "carcasonne": "Carcassonne Research Lab", "carcassone": "Carcassonne Research Lab", "fotograph": "Photograph", "SIP": "Photograph to World", "S.I.P.": "Photograph to World",
  "self-driving car": "Reinforcement Learning for Hazard Avoidance", "RL": "Reinforcement Learning for Hazard Avoidance", "tesla": "Reinforcement Learning for Hazard Avoidance", "reinforcment lerning": "Reinforcement Learning for Hazard Avoidance", "wordle": "Word Tectonics", "word-tectonics": "Word Tectonics", "wordtectonics": "Word Tectonics",
  "ascii": "Every Pixel a Letter", "inflation": "What a Dollar Was", "OS": "CPU Scheduler", "opperating systems": "CPU Scheduler", "cpu sheduler": "CPU Scheduler", "aquarium": "Feed the Fish", "fsih": "Feed the Fish", "steam": "Fake Sale Detector",
  "marblerun": "Marble Run Music Box", "the north pole": "Camel Claus: The North Pole", "tower defence": "Claus for Alarm", "evolution": "Wobbly Creatures Learn to Walk", "Seattle": "Seattle Kitchens, Inspected", "seattle history": "Street Names and Who They Honor", "restaurants": "Seattle Kitchens, Inspected", "food saftey": "Seattle Kitchens, Inspected", "how was a dollar": "What a Dollar Was",
  "procedural generation": "Photograph to World", "photography": "Photographs", "settlers of catan": "Catan Settlement Strategy", "wclw": "Wobbly Creatures Learn to Walk", "globalping": "Slow-Motion Internet",
};
const wrong = Object.entries(first).filter(([q, name]) => !(names(q)[0] ?? "").startsWith(name)).map(([q, name]) => `"${q}" should find ${name} first, found ${names(q).slice(0, 4).join(", ") || "nothing"}`);
for (const e of list) if (names(e.name)[0] !== e.name) wrong.push(`${e.name} does not find itself first`);   // holds for every project added later
assert.deepEqual(wrong, []); assert.equal(names("Seattle")[1], "Street Names and Who They Honor"); assert.deepEqual(names("xqzvbn"), []); assert.deepEqual(names("  ?! "), []); assert.ok(!names("game").some(n => /Photographs|Street/.test(n)), "a rightly spelled word is not taken for a mistake"); assert.ok(names("board game").length >= 3); assert.ok(names("simulation").length < list.length * .7);
console.log(`Search: ${Object.keys(first).length + list.length + 6} checks pass.`);
