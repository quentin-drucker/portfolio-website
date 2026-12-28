// Starts the 3D scene once, then tells it where the visitor is after every page change. The pages work without it.
import { navigate } from "astro:transitions/client";
import type { createScene, Where } from "./scene";
import * as sound from "./sound";
import { rise } from "./dawn";

const root = document.documentElement, calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const stage = () => document.getElementById("stage")!;
const where = (page = document): Where => { const b = page.body; return { view: b.classList[0], object: b.dataset.object ?? null, colors: [b.dataset.sand!, b.dataset.accent!] }; };
const paint = (sand: string, accent: string) => { root.style.setProperty("--bg", sand); root.style.setProperty("--ac", accent); };
const home = () => stage().dataset.root!, to = (path: string) => navigate(home() + path);

/** The button under the ring opens whatever stands in front. */
function fronted(id: string) {
  sound.face(id);
  const held = document.activeElement as HTMLElement | null; if (held?.matches("#labels a") && held.dataset.object !== id) held.blur();   // a label that is no longer in front does not stay selected
  const a = document.getElementById("open"), name = document.querySelector(`#labels [data-object="${id}"]`)?.firstChild?.textContent; if (!a || !name) return;
  const page = JSON.parse(stage().dataset.pages!)[id]; a.setAttribute("href", page); a.toggleAttribute("target", false); if (/^https?:/.test(page)) a.setAttribute("target", "_blank"); a.setAttribute("aria-label", `Open project: ${name}`);
}

let scene: Awaited<ReturnType<typeof createScene>> | null = null, mode = "", from: string | null = null, first = true, begun = false, arrived = 0, rolled = 0, lastTurn = 0;
const phone = matchMedia("(max-width:760px)");
/** Start the scene, unless this is a phone page whose text covers it completely. */
function begin() { if (begun || where().view === "page" && phone.matches) return; begun = true; start(); }
phone.addEventListener("change", () => first || begin());

function flat() {
  scene = null; mode = "flat"; document.body.classList.remove("live"); document.body.classList.add(mode); stage().innerHTML = `<img alt="" src="${home()}still.webp">`;
  document.querySelectorAll<HTMLElement>("#labels a").forEach(a => a.removeAttribute("style"));
}

async function start() {
  const quiet = (navigator as any).connection?.saveData;
  try {
    if (quiet || new URLSearchParams(location.search).has("no3d")) throw Error("3D switched off");
    const made = await (await import("./scene")).createScene(stage(), { root: home(), order: Object.keys(JSON.parse(stage().dataset.pages!)), about: JSON.parse(stage().dataset.areas!), calm, first: where(), paint, open: id => { const page = JSON.parse(stage().dataset.pages!)[id]; if (/^https?:/.test(page)) window.open(page, "_blank", "noopener"); else navigate(page); }, enter: () => to("gallery/"), lost: flat, raked: sound.rake, moving: sound.move, settled: sound.settle, fronted });
    scene = made; mode = "live"; document.body.classList.add(mode); arrive();
  } catch (e) {
    console.warn("Showing the version without 3D:", (e as Error).message);
    flat();
  }
}

function arrive() {
  const here = where(), wire = document.getElementById("wire");
  if (first || !isWork(location.pathname)) scene?.go(here); else (gate ?? Promise.resolve()).then(() => scene?.go(where()));   // the garden holds still until the gate is open
  arrived = performance.now();
  document.querySelectorAll<HTMLElement>("[data-turn]").forEach(b => b.onclick = () => scene?.turn(+b.dataset.turn!));
  const quiet = document.getElementById("sound"), say = (on: boolean) => { quiet!.setAttribute("aria-checked", String(on)); quiet!.querySelector("b")!.textContent = on ? "on" : "off"; };
  sound.arrive(!!quiet, here.view === "project");   // sounds play only where the switch for them is in reach
  if (quiet) { say(sound.isOn()); quiet.onclick = () => say(sound.toggle()); }
  if (wire) wire.onclick = () => { const on = wire.getAttribute("aria-checked") !== "true"; wire.setAttribute("aria-checked", String(on)); scene?.wire(on); };
}

document.addEventListener("astro:before-preparation", e => sound.heading(Object.entries<string>(JSON.parse(stage().dataset.pages!)).find(([, path]) => path === (e as any).to.pathname)?.[0]));
/** The buttons that pages share, by what they do. */
const BAR = { back: "[data-way=back]", previous: "[data-way=previous],[data-turn='-1']", next: "[data-way=next],[data-turn='1']", open: "#open,#enter", sound: "#sound", wire: "#wire", below: "#below" };
let bar: Partial<Record<keyof typeof BAR, { box: DOMRect; look: HTMLElement }>> = {};
const each = (f: (name: keyof typeof BAR, e: HTMLElement) => void) => (Object.keys(BAR) as (keyof typeof BAR)[]).forEach(name => { const e = document.querySelector<HTMLElement>(`:is(${BAR[name]}):not(.moving)`); if (e?.offsetWidth) f(name, e); });
/** Move the shared buttons from where they were on the last page, growing or shrinking on the way; new ones grow in. A stand-in moves, the real button waits underneath, already usable. */
function glide() {
  if (calm) return;
  const time = { duration: 420, easing: "cubic-bezier(.3,.7,.2,1)" }, px = (b: DOMRect) => ({ left: b.left + "px", top: b.top + "px", width: b.width + "px", height: b.height + "px" });
  const standIn = (e: HTMLElement, into: Element) => { const c = e.cloneNode(true) as HTMLElement; c.removeAttribute("id"); c.classList.add("moving"); c.inert = true; c.ariaHidden = "true"; into.append(c); return c; };
  const had = bar; bar = {};
  each((name, e) => {
    const old = had[name]?.box, now = e.getBoundingClientRect(); delete had[name];
    if (!old) { e.animate([{ opacity: 0, scale: .7, offset: 0 }, { opacity: 0, scale: .7, offset: .3 }], time); return; }
    if (Math.abs(old.left - now.left) + Math.abs(old.top - now.top) + Math.abs(old.width - now.width) + Math.abs(old.height - now.height) < 2) return;
    const c = standIn(e, e.parentElement!); e.animate([{ opacity: 0 }, { opacity: 0 }], time); c.animate([px(old), px(now)], time).finished.finally(() => c.remove());
  });
  if (had.open && document.querySelector(BAR.previous)) { const c = standIn(had.open.look, document.body); Object.assign(c.style, px(had.open.box)); c.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: .7 }], { ...time, duration: 220, fill: "forwards" }).finished.finally(() => c.remove()); }
}
/** In the top bar the button of the page just left rises, and the new one sinks. */
function press() {
  const all = [...document.querySelectorAll<HTMLElement>("header nav .block")], now = all.findIndex(b => b.ariaCurrent); if (calm || now === place) return;
  const as = (b?: HTMLElement) => { const { transform, boxShadow } = getComputedStyle(b ?? all[0]); return { transform, boxShadow }; }, up = as(all.find((_, i) => i !== now)), down = now < 0 ? null : as(all[now]);
  if (down) { all[now].animate([up, down], 260); all[place]?.animate([down, up], 260); }
}
/** All work is seen through a moon gate. The gate opens around the project in front, which shrinks into its tile. Closing, or choosing a project, grows the tile's picture back into the object, where the garden already waits. Text pages, which have no project in front, use the top middle. */
const isWork = (path: string) => path.replace(/\/?$/, "/") === home() + "work/", GATE = 440 / 500;   // the opening's share of the picture of the rim
let gate: Promise<unknown> | undefined, way: "opens" | "closes" | null = null, starts: { id?: string; x: number; y: number; r: number } | null = null, near = false, drawn = false;
const middle = () => ({ x: innerWidth / 2, y: innerHeight * .3, r: 30 });
const tile = (page: ParentNode, id?: string) => id ? page.querySelector<HTMLImageElement>(`.index .tiles a[href="${JSON.parse(stage().dataset.pages!)[id]}"] img`) : null;
async function pass(opens: boolean, at: NonNullable<typeof starts>) {
  const lead = document.querySelector<HTMLElement>(".lead:has(.index)"); if (!lead) return;
  const [sand, accent] = where().colors; lead.style.setProperty("--bg", sand); lead.style.setProperty("--ac", accent);   // the garden changes color, the list does not: redrawing it at every step is slow
  const { x, y, r } = at, img = tile(lead, at.id), far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / GATE, box = lead.getBoundingClientRect(), size = far / GATE;   // the rim ends outside the window
  const time: KeyframeAnimationOptions = { duration: 750, easing: opens ? "cubic-bezier(.45,0,.4,1)" : "cubic-bezier(.6,0,.55,1)", direction: opens ? "normal" : "reverse", fill: "both" };
  const add = (name: string) => { const e = document.createElement("div"); e.className = name; e.ariaHidden = "true"; document.body.append(e); return e; };
  const hole = (r: number) => `circle(${r}px at ${x - box.x}px ${y - box.y}px)`, rim = add("gate"), all = [lead.animate([{ clipPath: hole(0) }, { clipPath: hole(img ? 0 : r), offset: .1 }, { clipPath: hole(r), offset: .1 }, { clipPath: hole(far) }], time)];
  Object.assign(rim.style, { left: x - size + "px", top: y - size + "px", width: size * 2 + "px", height: size * 2 + "px" });
  all.push(rim.animate([{ transform: `scale(${r / far})`, opacity: 0 }, { transform: `scale(${r / far})`, opacity: 1, offset: .1 }, { transform: "none", opacity: 1 }], time));
  const to = img?.parentElement!.getBoundingClientRect(), extra: HTMLElement[] = [rim];
  if (img && to && to.width && to.bottom > 80 && to.top < innerHeight) {
    const round = { left: x - r + "px", top: y - r + "px", width: r * 2 + "px", height: r * 2 + "px", borderRadius: "50%" };   // first the project turns into its picture, in the round of the gate
    const fly = add("fly"), copy = img.cloneNode() as HTMLImageElement; copy.removeAttribute("loading"); fly.append(copy); extra.push(fly); img.parentElement!.style.visibility = "hidden";
    all.push(fly.animate([{ ...round, opacity: 0 }, { ...round, opacity: 1, offset: .1 }, { opacity: 1, left: to.x + "px", top: to.y + "px", width: to.width + "px", height: to.height + "px", borderRadius: "0" }], time));
  }
  root.classList.add("gating");
  if (opens && !drawn) {   // the first drawing of the list and the rim takes a moment: they are drawn half open, unseen, until pictures come steadily
    const unseen = [lead, ...extra].map(e => e.animate({ opacity: [.01, .01] }, { duration: 1, fill: "both" })); for (const a of all) { a.pause(); a.currentTime = 400; }
    const start = performance.now(); let last = start, steady = 0;
    while (last - start < 100 || steady < 4 && last - start < 700) { await new Promise(requestAnimationFrame); const now = performance.now(); steady = now - last < 40 ? steady + 1 : 0; last = now; }
    drawn = true; for (const a of unseen) a.cancel(); for (const a of all) { a.currentTime = 0; a.play(); }
  }
  sound.gate(opens);
  return Promise.allSettled(all.map(a => a.finished)).then(() => { for (const e of extra) e.remove(); if (opens) { if (img) img.parentElement!.style.visibility = ""; all[0].cancel(); root.classList.remove("gating"); } });   // closed, the list stays hidden until the next page is in
}
// Pointing at a project starts loading its object, so choosing it need not wait.
let aimed = 0;
for (const e of ["pointerover", "pointerdown", "focusin"]) document.addEventListener(e, ({ target }) => {
  const href = (target as Element).closest?.(".index .tiles a")?.getAttribute("href"), id = href && Object.entries<string>(JSON.parse(stage().dataset.pages!)).find(([, page]) => page === href)?.[0]; clearTimeout(aimed); if (id) aimed = window.setTimeout(() => scene?.ahead(id), e === "pointerover" ? 120 : 0);
});
document.addEventListener("astro:before-preparation", e => {
  const next = e as any, load = next.loader, opens = isWork(next.to.pathname), project = (view: string) => scene && ["opening", "gallery", "project"].includes(view); way = null; if (calm || opens === isWork(next.from.pathname)) return;
  next.loader = async () => {
    if (opens) {
      near = where().view !== "opening"; starts = project(where().view) ? scene!.spot() : middle();
      await Promise.all([load(), document.getElementById("main")!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: "forwards" }).finished]);
      const img = next.newDocument && tile(next.newDocument, starts.id); if (img) { const ahead = new Image(); ahead.src = img.getAttribute("src")!; await Promise.race([ahead.decode().catch(() => {}), new Promise(r => setTimeout(r, 250))]); }
    } else {
      await load(); if (!next.newDocument || next.signal.aborted) return;
      const goal = where(next.newDocument); await scene?.jump(goal);   // the garden gets ready behind the list
      await pass(false, project(goal.view) ? scene!.spot() : middle());
    }
    way = opens ? "opens" : "closes";
  };
});
document.addEventListener("astro:after-swap", () => {
  const mine = way; way = null; root.classList.remove("gating"); if (!mine) return;
  if (mine === "closes") { if (where().view !== "page") document.getElementById("main")!.animate([{ opacity: 0 }, { opacity: 1 }], 180); return; }
  const img = tile(document, starts!.id), box = img?.getBoundingClientRect(); if (near && box && !scrollY && !location.hash && box.bottom > innerHeight) img!.closest("li")!.scrollIntoView({ block: "center", behavior: "instant" });   // the list opens where the project's tile is; from the opening page, at its top
  gate = pass(true, starts!);
});
/** Résumé, About and the story of the site slide in over the garden, and off again. Each part moves by the edge it is attached to, so no cut side shows: the panel from the right, the wide part below it from the bottom. On a phone both rise from below. Between two of these pages the panel stays and only its text changes. */
function slide(opens: boolean) {
  const lead = document.querySelector<HTMLElement>("article .lead"), study = document.querySelector<HTMLElement>("article .study"); if (!lead) return;
  const up = `0 ${innerHeight + 60}px`, top = study?.getBoundingClientRect().top ?? 0; lead.style.setProperty("--at", scrollY + "px");   // while it moves, its border hangs on the panel, not on the window
  const time: KeyframeAnimationOptions = opens ? { duration: 340, easing: "cubic-bezier(.2,.75,.25,1)", fill: "backwards" } : { duration: 230, easing: "cubic-bezier(.5,0,.9,.5)", fill: "forwards" };
  const move = (e: HTMLElement, away: Keyframe, home: Keyframe) => e.animate(opens ? [away, home] : [home, away], time);
  const all = [move(lead, { translate: phone.matches ? up : `${lead.offsetWidth + 60}px 0` }, { translate: "0 0" })];
  if (study) all.push(top < 0 ? move(study, { opacity: 0 }, { opacity: 1 }) : move(study, { translate: phone.matches ? up : `0 ${Math.max(0, innerHeight - top) + 60}px` }, { translate: "0 0" }));   // deep in the text its top border is out of sight, so it fades
  if (opens) { for (const m of all) m.pause(); requestAnimationFrame(() => requestAnimationFrame(() => all.forEach(m => m.play()))); all[0].finished.then(() => lead.style.removeProperty("--at"), () => {}); }   // the new page's first, heavy frames pass before it moves
  document.getElementById("below")?.animate(opens ? [{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: opens ? 520 : 100, fill: "forwards" });   // the bar comes after its panel and goes before it
  return Promise.allSettled(all.map(m => m.finished));
}
let slid = false;
document.addEventListener("astro:before-preparation", e => {
  const next = e as any, load = next.loader; slid = where().view === "page" && !isWork(next.from.pathname); if (calm || !slid || isWork(next.to.pathname)) return;
  next.loader = async () => {
    await load(); if (!next.newDocument || next.signal.aborted || where(next.newDocument).view === "page") return;
    await slide(false);
  };
});
document.addEventListener("astro:after-swap", () => {
  if (calm || where().view !== "page" || document.querySelector(".index")) return;   // All work has its gate
  if (slid) document.querySelector(".lead")?.animate([{ opacity: .2 }, { opacity: 1 }], 160); else slide(true);
});
let before = "";   // where Close returns to: the opening page, the gallery or a text page, never the project just read
document.addEventListener("astro:before-swap", e => { const { pathname } = (e as any).from; if (!pathname.startsWith(home() + "work/")) before = pathname; });
document.addEventListener("astro:page-load", () => { if (before) document.getElementById("close")?.setAttribute("href", before); });
/** The arrow over "Enter the gallery" is for someone who has not been past the opening page yet. */
document.addEventListener("astro:page-load", () => { try { if (where().view !== "opening") localStorage.setItem("entered", "yes"); else document.body.classList.toggle("new", !localStorage.getItem("entered")); } catch { /* storage is blocked: no arrow */ } });
let place = -1;
// A page from a newer version of the site brings its own scripts. Load it whole, or two galleries would run at once.
document.addEventListener("astro:before-swap", e => {
  const { newDocument, to } = e as any; if (import.meta.env.DEV || [...newDocument.scripts].some((s: HTMLScriptElement) => new URL(s.getAttribute("src") ?? "", location.href).href === import.meta.url)) return;
  (e as any).swap = () => {}; location.replace(to);
});
document.addEventListener("astro:before-swap", () => { place = [...document.querySelectorAll("header nav .block")].findIndex(b => b.ariaCurrent); bar = {}; each((name, e) => bar[name] = { box: (e.parentElement!.querySelector(`.moving:is(${BAR[name]})`) ?? e).getBoundingClientRect(), look: e }); });
document.addEventListener("astro:after-swap", () => { if (mode) document.body.classList.add(mode); scene?.repaint(); glide(); press(); });   // keep the current color; the scene eases to the new one
document.addEventListener("astro:page-load", () => {
  const here = where();
  if (first) { first = false; from = here.object; begin(); let fonts = false; document.fonts.ready.then(() => fonts = true); rise(() => !fonts ? .3 * (1 - Math.exp(-performance.now() / 2500)) : mode === "flat" ? 1 : scene ? .3 + .7 * scene.built() : .3 * (1 - Math.exp(-performance.now() / 2500))); return; }
  begin();
  arrive();
  const front = document.querySelector<HTMLElement>("#labels .front");
  if (!location.hash && !scrollY) (front ?? document.querySelector<HTMLElement>(here.view === "gallery" && from ? `#labels [data-object="${from}"]` : here.view === "opening" ? "#enter" : here.view === "gallery" ? "#labels a" : "h1"))?.focus({ preventScroll: true });
  front?.blur();   // Tab goes on from the project in front, but nothing looks selected
  if (here.object) from = here.object;
});
/** The bar that says a page goes on: shown at the top of any page with more below, and gone after the first scroll. */
function cue() {
  const bar = document.getElementById("below"); if (!bar) return;
  bar.classList.toggle("done", scrollY > 60 || document.documentElement.scrollHeight - innerHeight < 120);
  if (bar.matches("button")) bar.onclick = () => scrollBy({ top: innerHeight * .7, behavior: calm ? "auto" : "smooth" });
}
for (const e of ["scroll", "resize"]) addEventListener(e, cue, { passive: true });
document.addEventListener("astro:page-load", cue);

// Escape steps back: project, gallery, opening. The left and right arrows change project, or choose an object in the gallery.
addEventListener("keydown", e => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.fullscreenElement || document.querySelector("dialog[open]")) return;
  const { view } = where(), on = e.target as Element, step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (e.key === "Escape") { const close = document.getElementById("close"); if (close) close.click(); else if (view !== "opening" && !on.matches("select")) to(view === "gallery" ? "" : "gallery/"); return; }
  if (!step || on.closest("input,select,textarea,media-controller,[role=region]")) return;   // these use the arrows themselves
  if (view === "project") document.querySelector<HTMLElement>(`#ways [data-way=${step < 0 ? "previous" : "next"}]`)?.click();
  if (view === "gallery" && scene) { e.preventDefault(); scene.turn(step)?.focus({ preventScroll: true }); }
  else if (view === "gallery") {
    const all = [...document.querySelectorAll<HTMLElement>("#labels a")], now = all.indexOf(document.activeElement as HTMLElement);
    e.preventDefault(); all[now < 0 ? (step > 0 ? 0 : all.length - 1) : (now + step + all.length) % all.length].focus();
  }
});
addEventListener("wheel", e => { const { view } = where(), now = performance.now(); if (!scene) return;
  if (view === "opening" && e.deltaY > 20) to("gallery/");
  if (view !== "gallery" || now - arrived < 900) return;   // the scroll that led here should not turn the ring as well
  if (now - lastTurn > 400 && Math.sign(rolled) !== Math.sign(e.deltaY + e.deltaX)) rolled = 0;
  rolled += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (Math.abs(rolled) >= 50 && now - lastTurn > 260) { scene.turn(Math.sign(rolled)); rolled = 0; lastTurn = now; }
}, { passive: true });
