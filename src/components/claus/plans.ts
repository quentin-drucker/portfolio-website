import bots from "../../data/claus.json";

/** Eight defenses, best first. "round" is the round in the picture. */
export const PLANS = [
  { id: "hero", name: "A bit of everything, plus the camel", round: 25, text: "Camel Claus, six rookies and one of each other defender. Nothing got through." },
  { id: "mixed", name: "A bit of everything, no camel", round: 25, text: "Mostly rookies, with one of each other defender. One camouflaged snowball slipped past in round 24." },
  { id: "rookie", name: "Only rookies", round: 25, text: "The cheapest defender, bought 29 times. It lost to the same camouflaged snowball and nothing else." },
  { id: "ranger", name: "Only rangers", round: 25, text: "Seventeen marksmen who can hit any part of the course. Only the camouflaged snowball got by." },
  { id: "booth", name: "Ticket booth first", round: 25, text: "It bought the money-maker early and leaked a few snowballs while it saved up. By the end, 52 rookies lined the course." },
  { id: "sorcerer", name: "Only sorcerers", round: 25, text: "Nearly perfect until the last round. Aurora snowballs ignore magic, and all ten rolled through." },
  { id: "cannon", name: "Only cannons", round: 23, text: "Black snowballs ignore explosions. Thirteen of them came in rounds 20 and 23, and every one reached the finish." },
  { id: "wax", name: "Only wax sprayers", round: 4, text: "Wax slows snowballs down and never breaks them. The match was over in round 4." },
] as const;
export const livesOf = (id: string) => bots[id as keyof typeof bots].lives;
export const picture = (p: typeof PLANS[number]) => `The course in round ${p.round}. ${p.name}: ${p.text}`;
/** The words for one round of one match. */
export function round(id: string, i: number) {
  const lives = livesOf(id), left = lives[i], lost = (i ? lives[i - 1] : 150) - left;
  return `Round ${i + 1}: ${lost ? `${lost} lost, ` : "none lost, "}${left} left.`;
}

export class Plans extends HTMLElement {
  connectedCallback() {
    const q = <E extends HTMLElement>(s: string) => this.querySelector<E>(s)!, all = (s: string) => this.querySelectorAll<HTMLElement>(s);
    const img = q<HTMLImageElement>("img"), note = q("[data-round]"), plain = note.textContent;
    let id: string = PLANS[0].id;
    const rest = () => { note.textContent = plain; all("[data-i]").forEach(c => c.classList.remove("on")); };
    all("[data-plan]").forEach(b => b.onclick = () => {
      const p = PLANS.find(p => p.id === b.dataset.plan)!; id = p.id; rest();
      all("[data-plan]").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
      img.src = `${this.dataset.base}${id}.webp`; img.alt = picture(p); q("[data-text]").textContent = p.text; q("[data-when]").textContent = `Round ${p.round}`;
      all("[data-i]").forEach((c, i) => { const n = livesOf(id)[i]; c.classList.toggle("over", n === undefined || n === 0); c.style.setProperty("--left", `${(n ?? 0) / 1.5}%`); });
    });
    const strip = q(".strip");
    strip.onpointermove = strip.onpointerdown = e => {
      const box = strip.getBoundingClientRect(), i = Math.min(24, Math.max(0, Math.floor((e.clientX - box.left) / box.width * 25)));
      all("[data-i]").forEach((c, k) => c.classList.toggle("on", k === i));
      note.textContent = livesOf(id)[i] === undefined ? `Round ${i + 1}: never reached.` : round(id, i);
    };
    strip.onpointerleave = rest;
  }
}
