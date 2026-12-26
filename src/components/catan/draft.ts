import data from "../../data/catan.json";
export type Order = "snake" | "standard";
export const SEATS = "ABCD", TAKES = { snake: "ABCDDCBA", standard: "ABCDABCD" } as const, BOARDS = data.games.length;
const X = 8.66, Y = 5, DOTS: Record<number, number> = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };

/** The board after `step` picks, as SVG. */
export function board(game: number, order: Order, step: number) {
  const { numbers, spots } = data.games[game];
  const tiles = data.hexes.map(([x, y], i) => {
    const n = numbers[i], cx = x * X, cy = y * Y;
    return `<path class="tile${n ? "" : " desert"}" d="M${cx} ${cy - 9.6}l8.31 4.8v9.6l-8.31 4.8l-8.31-4.8v-9.6z"/>` + (n ? `<text class="num${DOTS[n] === 5 ? " hot" : ""}" x="${cx}" y="${cy + 1.4}">${n}</text><path class="pips" d="${Array.from({ length: DOTS[n] }, (_, k) => `M${cx + (k - (DOTS[n] - 1) / 2) * 1.7} ${cy + 3.9}h0`).join("")}"/>` : "");
  }).join("");
  return tiles + spots.slice(0, step).map((v, i) => {
    const [x, y] = data.vertices[v], who = TAKES[order][i];
    return `<g class="home ${who}" transform="translate(${x * X} ${y * Y})"><path d="M-3.5 3.3v-5L0-5l3.5 3.3v5z"/><text y="2.2">${who}</text></g>`;
  }).join("");
}
export function points(game: number, order: Order, step: number) {
  return [...SEATS].map(who => ({ who, picks: data.games[game].values.filter((_, i) => i < step && TAKES[order][i] === who) }));
}
export const table = (game: number, order: Order, step: number) => points(game, order, step).map(({ who, picks }) =>
  `<li><b class="tag ${who}">${who}</b><span class="bar">${picks.map((v, i) => `<i class="${i ? "second" : ""}" style="width:${v / 27 * 100}%">${v}</i>`).join("")}</span><strong>${picks.reduce((a, b) => a + b, 0)}</strong></li>`).join("");
export function verdict(game: number, order: Order, step: number) {
  if (step < 8) return `Pick ${step + 1} of 8: seat ${TAKES[order][step]} takes the best open spot.`;
  const all = points(game, order, 8).map(p => ({ who: p.who, sum: p.picks[0] + p.picks[1] })), top = Math.max(...all.map(p => p.sum)), low = Math.min(...all.map(p => p.sum)), first = all.filter(p => p.sum === top).map(p => p.who);
  return `${first.length > 1 ? `Seats ${first.slice(0, -1).join(", ")} and ${first.at(-1)} tie for first` : `Seat ${first[0]} comes first`}. The best and worst seats are ${top - low} ${top - low === 1 ? "point" : "points"} apart.`;
}

export class Draft extends HTMLElement {
  private game = 0; private order: Order = "snake"; private step = 8; private timer = 0;
  private q = (s: string) => this.querySelector<HTMLElement>(s)!;
  private draw() {
    this.q("svg").innerHTML = board(this.game, this.order, this.step); this.q("ol").innerHTML = table(this.game, this.order, this.step);
    this.q("[data-text]").textContent = verdict(this.game, this.order, this.step);
    this.querySelectorAll<HTMLElement>("[data-order]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.order === this.order)));
  }
  private stop() { clearInterval(this.timer); this.step = 8; }
  connectedCallback() {
    this.querySelectorAll<HTMLElement>("[data-order]").forEach(b => b.onclick = () => { this.stop(); this.order = b.dataset.order as Order; this.draw(); });
    this.q("[data-next]").onclick = () => { this.stop(); this.game = (this.game + 1) % BOARDS; this.draw(); };
    this.q("[data-play]").onclick = () => { this.stop(); this.step = 0; this.draw(); this.timer = window.setInterval(() => { if (++this.step === 8) clearInterval(this.timer); this.draw(); }, 900); };
  }
  disconnectedCallback() { clearInterval(this.timer); }
}
