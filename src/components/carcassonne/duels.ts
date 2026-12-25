export type Game = [number, number, number];   // points of the full player, points of its opponent, 1 if the full player moved first
export const LO = 20, HI = 185;                // the range of scores drawn

const mean = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;
export function summary(games: Game[]) {
  const share = (100 * mean(games.map(([a, b]) => a > b ? 1 : a === b ? .5 : 0))).toFixed(1);   // a tie counts as half a win
  return { share, text: `${games.length} games. The full player won ${share}% and averaged ${mean(games.map(g => g[0])).toFixed(0)} points to ${mean(games.map(g => g[1])).toFixed(0)}.` };
}
/** Dots above the even line (won) or on and below it, as one path. */
export const dots = (games: Game[], won: boolean) => games.filter(([a, b]) => (a > b) === won).map(([a, b]) => `M${b} ${-a}h0`).join("");

export class Duels extends HTMLElement {
  private q = <E extends Element = HTMLElement>(s: string) => this.querySelector<E>(s)!;
  async connectedCallback() {
    const duels = (await import("../../data/carcassonne.json")).default.duels as unknown as Record<string, Game[]>;
    const svg = this.q<SVGSVGElement>("svg"), ring = this.q(".ring"), note = this.q("[data-game]"), plain = note.textContent;
    let now = duels[this.q("[aria-pressed=true]").dataset.duel!];
    const rest = () => { ring.setAttribute("visibility", "hidden"); note.textContent = plain; };
    this.querySelectorAll<HTMLElement>("[data-duel]").forEach(b => b.onclick = () => {
      this.querySelectorAll("[data-duel]").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
      now = duels[b.dataset.duel!]; rest(); this.q("[data-text]").textContent = summary(now).text;
      this.q(".won").setAttribute("d", dots(now, true)); this.q(".lost").setAttribute("d", dots(now, false));
    });
    svg.onpointermove = svg.onpointerdown = e => {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse()), far = (g: Game) => Math.hypot(g[1] - p.x, -g[0] - p.y);
      const g = now.reduce((a, b) => far(b) < far(a) ? b : a); if (far(g) > 8) return rest();
      ring.setAttribute("cx", String(g[1])); ring.setAttribute("cy", String(-g[0])); ring.setAttribute("visibility", "visible");
      note.textContent = `This game: ${g[0]} to ${g[1]}, ${g[2] ? "with the full player" : "with the opponent"} moving first.`;
    };
    svg.onpointerleave = rest;
  }
}
