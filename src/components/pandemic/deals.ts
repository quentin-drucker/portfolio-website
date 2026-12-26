import data from "../../data/pandemic.json";
export type Size = "2" | "3" | "4";
export const TEAMS = ["Independent", "Imagined plan", "One planner"], COLS = 20;
/** The deals a team won (or lost), as dots. The same place is the same deal for every team. */
export const dots = (size: Size, team: number, won: boolean) => [...data[size].deals[team]].map((d, i) => (d === "1") === won ? `M${i % COLS * 10 + 5} ${Math.floor(i / COLS) * 10 + 5}h0` : "").join("");
export const score = (size: Size, team: number) => { const [rate] = data[size].rates[team]; return `${rate}%`; };
export function text(size: Size) {
  const d = data[size].deals, only = (a: number, b: number) => [...d[a]].filter((w, i) => w === "1" && d[b][i] === "0").length;
  return `With ${size} players, one planner won ${only(2, 0)} deals that the independent team lost, and lost ${only(0, 2)} that it won.`;
}
export class Deals extends HTMLElement {
  private size: Size = "4";
  connectedCallback() {
    const note = this.querySelector<HTMLElement>("[data-deal]")!, plain = note.textContent, rings = this.querySelectorAll("circle");
    const rest = () => { rings.forEach(r => r.setAttribute("visibility", "hidden")); note.textContent = plain; };
    this.querySelectorAll<HTMLElement>("[data-size]").forEach(b => b.onclick = () => {
      this.size = b.dataset.size as Size; rest(); this.querySelectorAll("[data-size]").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
      this.querySelectorAll<HTMLElement>("[data-team]").forEach((f, i) => { f.querySelector(".won")!.setAttribute("d", dots(this.size, i, true)); f.querySelector(".lost")!.setAttribute("d", dots(this.size, i, false)); f.querySelector("b")!.textContent = score(this.size, i); });
      this.querySelector("[data-text]")!.textContent = text(this.size);
    });
    this.querySelectorAll<SVGSVGElement>("svg").forEach(svg => {
      svg.onpointermove = svg.onpointerdown = e => {
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse()), x = Math.floor(p.x / 10), y = Math.floor(p.y / 10); if (x < 0 || y < 0 || x >= COLS || y > 9) return rest();
        rings.forEach(r => { r.setAttribute("cx", String(x * 10 + 5)); r.setAttribute("cy", String(y * 10 + 5)); r.setAttribute("visibility", "visible"); });
        const who = TEAMS.filter((_, i) => data[this.size].deals[i][y * COLS + x] === "1"); note.textContent = who.length === 3 ? "This deal: all three teams won." : who.length ? `This deal: won by ${who.join(" and ").toLowerCase()}.` : "This deal: nobody won.";
      };
      svg.onpointerleave = rest;
    });
  }
}
