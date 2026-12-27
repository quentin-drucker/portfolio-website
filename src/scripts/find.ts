// The search on All work. It forgives typing mistakes, punctuation and missing spaces, and knows initials such as "SIP".
export interface Entry { name: string; note: string; find: string; text: string; made: string; body: string }
export interface Hit { i: number; score: number; word: string | null }   // `word`: what matched, when it is not on the tile itself

const words = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f'’]|(?<=\b\w)\.(?=\w\b)/g, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const SMALL = new Set("a an and any for from how i in is it made my of on or project projects that the this to was with you".split(" "));
const WEIGHT = { name: 10, note: 7, find: 8, text: 5, made: 3, body: 1 }, FIELDS = Object.keys(WEIGHT) as (keyof typeof WEIGHT)[];

/** How many letters differ; two swapped neighbors count as one. Stops counting past `max`. */
function apart(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let two: number[] = [], one = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(one[j] + 1, row[j - 1] + 1, one[j - 1] + +(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1);
    }
    [two, one] = [one, row];
  }
  return one[b.length];
}
/** How well one typed word fits one written word, from 0 to 1. */
function fit(typed: string, word: string, loose: boolean) {
  if (typed === word) return 1;
  if (typed.length > 1 && word.startsWith(typed)) return .8;
  if (word.length > 3 && typed.startsWith(word) && typed.length - word.length < 4) return .7;   // "simulations" finds "simulation"
  if (!loose || typed.length < 4) return 0;
  const max = typed.length > 7 ? 2 : 1;
  return apart(typed, word, max) <= max || word.length > typed.length && apart(typed, word.slice(0, typed.length), 1) <= 1 ? .45 : 0;
}

export function finder(entries: Entry[]) {
  const ready = entries.map(e => FIELDS.map(field => { const list = words(e[field]); return { field, list: field === "name" ? [...list, list.join("")] : list, runs: [list, list.filter(w => !SMALL.has(w))].map(run => ({ run, initials: run.map(w => w[0]).join("") })) }; }));
  return (query: string): Hit[] => {
    const all = words(query), big = all.filter(w => !SMALL.has(w)), typed = big.length ? big : all; if (!typed.length) return [];
    const joined = typed.length > 1 ? all.join("") : "";
    const scored = ready.map((fields, i) => {
      let score = 0, met = 0, guess = false, word: string | null = null;
      const seek = (t: string, only?: string) => {
        let best = 0, by = null as string | null, near = false;
        for (const { field, list, runs } of fields) {
          if (only && field !== only) continue;
          for (const w of list) { const f = fit(t, w, field !== "body"), s = f * WEIGHT[field]; if (s > best) { best = s; near = f < .5; by = field === "name" || field === "note" ? null : w; } }
          if (t.length > 2 && t.length < 7 && field !== "body" && field !== "text") for (const { run, initials } of runs) { const s = .6 * WEIGHT[field], at = initials.indexOf(t); if (at >= 0 && s > best) { best = s; near = false; by = field === "name" || field === "note" ? null : run.slice(at, at + t.length).join(" "); } }
        }
        return { best, by, near };
      };
      for (const t of typed) { const { best, by, near } = seek(t); if (best) { met++; guess ||= near; score += best; word ??= by; } }
      if (joined) { const { best, near } = seek(joined, "name"); if (best) { met = typed.length; guess = near; score += best * 2; word = null; } }   // "marble-run", "pixela letter"
      return { i, score, met, guess, word };
    }).filter(h => h.met);
    const whole = scored.filter(h => h.met === typed.length);   // everything typed; failing that, any of it
    const best = whole.length ? whole : scored, sure = best.filter(h => !h.guess);   // guesses at a mistake show only when nothing is spelled that way
    return (sure.length ? sure : best).sort((a, b) => b.met - a.met || b.score - a.score || a.i - b.i);
  };
}
