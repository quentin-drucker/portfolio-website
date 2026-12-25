import data from "../../data/swerve.json";
import { outcome } from "./outcome";

type Frame = [number, number, number, number, number];   // car forward, car right, heading, pedestrian forward, right (cm, degrees), ten per second
interface Run { frames: Frame[]; t: [number | null, number | null]; mph: number | null; clear: number }
type Encounter = Record<"short" | "long", { road: [number, number]; drivers: Record<string, Run> }>;
const WALK: Record<string, string> = { right_edge: "stepping out from the right", left_edge: "stepping out from the left", stationary: "standing in the road" };
const PLACE: Record<string, string> = { Town02: "narrow streets", Town05: "a multi-lane road", Town10HD: "downtown" };
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

/** The frame at time t (seconds), between the recorded ones. */
export function between(frames: Frame[], t: number): Frame {
  const k = Math.min(Math.max(t * 10, 0), frames.length - 1), i = Math.floor(k), a = frames[i], b = frames[Math.min(i + 1, frames.length - 1)];
  return a.map((v, j) => v + (b[j] - v) * (k - i)) as Frame;
}

/** When the car and the pedestrian are nearest: the moment that decides the encounter. */
export const nearest = (frames: Frame[]) => frames.reduce((best, f, i) => { const d = Math.hypot(f[0] - f[3], f[1] - f[4]); return d < best[1] ? [i / 10, d] : best; }, [0, Infinity])[0];

export class Encounters extends HTMLElement {
  private n = 28; private seed = "s1"; private ticket = 0; private frame = 0; private near?: IntersectionObserver; private now: Encounter | null = null; private cache = new Map<number, Promise<Encounter>>();
  private q = <E extends Element = HTMLElement>(s: string) => this.querySelector<E>(s)!;
  private get window() { return this.q<HTMLInputElement>("input[name=warning]:checked").value as "short" | "long"; }

  connectedCallback() {
    const range = this.q<HTMLInputElement>("#pick");
    range.oninput = () => this.pick(+range.value, false); range.onchange = () => this.pick(+range.value, true);
    this.q("[data-play]").hidden = calm;   // with reduced motion the deciding moment is already shown
    this.querySelectorAll<HTMLElement>("[data-pick]").forEach(b => b.onclick = () => this.pick(+b.dataset.pick!, true));
    this.querySelectorAll<HTMLElement>(".grid .strips").forEach(s => s.onclick = e => {
      const box = s.getBoundingClientRect(), row = (e.target as Element).closest<SVGElement>("svg")?.dataset.driver;
      if (row?.startsWith("s")) this.setSeed(row);
      this.pick(Math.min(87, Math.floor((e.clientX - box.left) / box.width * 87) + 1), true);
    });
    this.querySelectorAll<HTMLInputElement>("input[name=warning]").forEach(r => r.onchange = () => {
      this.querySelectorAll<HTMLElement>(".grid").forEach(g => g.hidden = g.dataset.window !== this.window);
      this.q(".picks").hidden = this.window === "long";   // the shortcuts name results of the short test
      this.querySelectorAll<HTMLOptionElement>("[data-seed] option").forEach(o => o.disabled = !(o.value in data[this.window].drivers));
      if (!(this.seed in data[this.window].drivers)) this.setSeed("s1");
      this.pick(this.n, true);
    });
    this.q<HTMLSelectElement>("[data-seed]").onchange = e => { this.setSeed((e.target as HTMLSelectElement).value); this.pick(this.n, true); };
    this.q("[data-play]").onclick = () => this.play();
    this.near = new IntersectionObserver((seen, o) => { if (seen.some(s => s.isIntersecting)) { o.disconnect(); this.pick(this.n, false); } }, { rootMargin: "600px" }); this.near.observe(this);
  }
  disconnectedCallback() { this.ticket++; this.near?.disconnect(); cancelAnimationFrame(this.frame); }

  private setSeed(s: string) { this.seed = s; this.q<HTMLSelectElement>("[data-seed]").value = s; }

  private async pick(n: number, play: boolean) {
    this.n = n; this.now = null; const mine = ++this.ticket, e = data.encounters[n - 1], w = this.window;
    cancelAnimationFrame(this.frame); this.style.setProperty("--n", String(n - 1)); this.q<HTMLInputElement>("#pick").value = String(n);
    this.q("[data-about]").textContent = `Encounter ${n} of 87: someone ${WALK[e.walker]}, ${data[w].warning[n - 1].toFixed(2)} seconds of warning, ${PLACE[e.town]} (${e.town}).`;
    if (!this.cache.has(n)) this.cache.set(n, fetch(`${this.dataset.src}${n}.json`).then(r => { if (!r.ok) throw Error(String(r.status)); return r.json(); }));
    try { const got = await this.cache.get(n)!; if (mine !== this.ticket) return; this.now = got; }
    catch { this.cache.delete(n); if (mine === this.ticket) this.q("[data-about]").textContent += " The replay did not load. Choose it again to retry."; return; }
    this.lay(); if (play) this.play(); else this.show(null);
  }

  private runs() { const d = this.now![this.window].drivers; return [["brake", d.brake], ["rule", d.rule], ["learned", d[this.seed]]] as [string, Run | undefined][]; }

  /** Draw the road, the paths and the outcome for each driver. */
  private lay() {
    const [left, right] = this.now![this.window].road, runs = this.runs(), ped = runs[0][1]!.frames[0][3] / 100, reach = ped + 17;
    const ys = runs.flatMap(([, r]) => r?.frames.flatMap(f => [f[1] / 100, f[4] / 100]) ?? []), top = Math.min(left, ...ys) - 1.3, bottom = Math.max(right, ...ys) + 1.3;
    for (const [name, run] of runs) {
      const lane = this.q(`[data-lane=${name}]`), svg = lane.querySelector("svg")!, line = (a: number, b: number) => run!.frames.map((f, i) => `${i ? "L" : "M"}${f[a] / 100} ${f[b] / 100}`).join("");
      svg.setAttribute("viewBox", `-5 ${top} ${reach + 5} ${bottom - top}`);
      lane.querySelector("strong")!.textContent = name === "learned" ? `Learned, run ${this.seed[1]}` : name === "rule" ? "Simple rule" : "Brakes only";
      lane.querySelector("[data-result]")!.textContent = run ? outcome(run) : "did not reach this encounter";
      if (!run) { svg.innerHTML = ""; continue; }
      const dashes: number[] = []; for (let y = 1.75; y < right - 1; y += 3.5) dashes.push(y); for (let y = -1.75; y > left + 1; y -= 3.5) dashes.push(y);
      svg.innerHTML = `<rect class="road" x="-9" y="${left}" width="${reach + 20}" height="${right - left}"/><path class="edge" d="M-9 ${left}H${reach + 9}M-9 ${right}H${reach + 9}"/>${dashes.map(y => `<path class="dash" d="M-9 ${y}H${reach + 9}"/>`).join("")}
        <path class="walk" d="${line(3, 4)}"/><path class="trail" d="${line(0, 1)}"/><circle class="hit" r="1.3" visibility="hidden"/>
        <g class="car"><rect x="-2.4" y="-1.08" width="4.8" height="2.16" rx=".55"/><path d="M.9-.85Q1.5 0 .9.85L.1.72V-.72zM-1.9-.75L-1.2-.68V.68L-1.9.75z"/></g><circle class="ped" r=".5"/>`;
    }
  }

  /** Every lane at time t, or at its own deciding moment when t is null. */
  private show(at: number | null) {
    for (const [name, run] of this.runs()) {
      if (!run) continue;
      const svg = this.q<SVGElement>(`[data-lane=${name}] svg`), hit = run.t[0], t = at ?? hit ?? nearest(run.frames), [x, y, a, px, py] = between(run.frames, hit !== null ? Math.min(t, hit) : t);   // a collision ends that replay
      svg.querySelector(".car")!.setAttribute("transform", `translate(${x / 100} ${y / 100}) rotate(${a})`);
      for (const c of [".ped", ".hit"]) { const el = svg.querySelector(c)!; el.setAttribute("cx", String(px / 100)); el.setAttribute("cy", String(py / 100)); }
      svg.querySelector(".hit")!.setAttribute("visibility", hit !== null && t >= hit ? "visible" : "hidden");
    }
  }

  private play() {
    if (!this.now) return;
    cancelAnimationFrame(this.frame); this.q("[data-play]").textContent = "Replay";
    if (calm) { this.show(null); return; }
    const end = Math.max(...this.runs().map(([, r]) => r ? r.frames.length / 10 : 0)); let start = 0;
    const step = (ms: number) => { start ||= ms; const t = (ms - start) / 1000; this.show(t); if (t < end) this.frame = requestAnimationFrame(step); };
    this.frame = requestAnimationFrame(step);
  }
}
