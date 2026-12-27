// Starts the 3D scene once, then tells it where the visitor is after every page change. The pages work without it.
import { navigate } from "astro:transitions/client";
import type { createScene, Where } from "./scene";
import * as sound from "./sound";

const root = document.documentElement, calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const stage = () => document.getElementById("stage")!;
const where = (): Where => { const b = document.body; return { view: b.classList[0], object: b.dataset.object ?? null, colors: [b.dataset.sand!, b.dataset.accent!] }; };
const paint = (sand: string, accent: string) => { root.style.setProperty("--bg", sand); root.style.setProperty("--ac", accent); };
const home = () => stage().dataset.root!, to = (path: string) => navigate(home() + path);

/** The button under the ring opens whatever stands in front, and its sound begins. */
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
  scene?.go(here); arrived = performance.now();
  document.querySelectorAll<HTMLElement>("[data-turn]").forEach(b => b.onclick = () => scene?.turn(+b.dataset.turn!));
  const quiet = document.getElementById("sound"), say = (on: boolean) => { quiet!.setAttribute("aria-checked", String(on)); document.body.classList.toggle("sounding", sound.isHeard()); };
  sound.arrive(!!quiet, here.view === "gallery" || here.view === "project", here.view === "project");   // sounds play only where the switch for them is in reach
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
  const as = (b?: HTMLElement) => { const { transform, boxShadow, backgroundColor } = getComputedStyle(b ?? all[0]); return { transform, boxShadow, backgroundColor }; }, up = as(all.find((_, i) => i !== now)), down = now < 0 ? null : as(all[now]);
  if (down) { all[now].animate([up, down], 260); all[place]?.animate([down, up], 260); }
}
/** All work is behind two carved doors. They slide shut over the page, and part on the next one: to the sides of All work, where they become its bars, or out of sight. */
let doors: HTMLElement | null = null;
function slide(shut: boolean, rest: boolean, ms: number) {
  const mid = innerWidth / 2, [left, right] = [...doors!.children] as HTMLElement[], wide = left.offsetWidth, stay = rest && parseFloat(getComputedStyle(root).getPropertyValue("--rail")) !== 0 && innerWidth >= 1180;
  const to = shut ? [mid - wide + 20, mid - 20] : stay ? [0, root.clientWidth - wide] : [-wide - 8, innerWidth + 8];   // shut, the fans of one lie on the other's
  return Promise.all([left, right].map((e, i) => {
    const from = getComputedStyle(e).transform; for (const a of e.getAnimations()) a.cancel();
    e.style.transform = `translateX(${to[i]}px)`; return e.animate([{ transform: from }, { transform: e.style.transform }], { duration: ms, easing: shut ? "cubic-bezier(.45,.05,.75,.75)" : "cubic-bezier(.25,.55,.25,1)" }).finished.catch(() => {});
  }));
}
/** Hang the doors, made from the bars of All work, where they stand before they shut. */
function hang(page: Document, open: boolean) {
  const sand = page.documentElement.style.getPropertyValue("--bg"); if (doors?.isConnected) return;
  doors = document.createElement("div"); doors.className = "doors"; doors.inert = true; doors.ariaHidden = "true"; doors.style.setProperty("--bg", sand);
  doors.append(...[...page.querySelectorAll(".rail")].map(r => document.importNode(r, true))); document.body.append(doors);
  if (!open) doors.querySelector("a")?.setAttribute("aria-current", "");
  const [left, right] = [...doors.children] as HTMLElement[], wide = left.offsetWidth, stay = open && innerWidth >= 1180;
  left.style.transform = `translateX(${stay ? 0 : -wide - 8}px)`; right.style.transform = `translateX(${stay ? root.clientWidth - wide : innerWidth + 8}px)`;
}
const isWork = (path: string) => path.replace(/\/?$/, "/") === home() + "work/";
document.addEventListener("astro:before-preparation", e => {
  const next = e as any, load = next.loader, opens = isWork(next.to.pathname); if (calm || opens === isWork(next.from.pathname)) return;
  next.loader = async () => {
    const shut = () => { hang(opens ? next.newDocument : document, !opens); sound.door("shut", opens ? .45 : 1); return slide(true, false, 480); };
    if (opens) { await load(); if (next.newDocument) await shut(); } else await Promise.all([load(), shut()]);   // the next page loads while they shut
  };
});
document.addEventListener("astro:after-swap", () => {
  const mine = doors; if (!mine) return; document.body.append(mine);
  const opens = isWork(location.pathname); sound.door("part", opens ? 1 : .5); slide(false, opens, 700).then(() => { if (!mine.firstElementChild!.getAnimations().length) { mine.remove(); if (doors === mine) doors = null; } });
});
let before = "";   // where Close returns to: the opening page, the gallery or a text page, never the project just read
document.addEventListener("astro:before-swap", e => { const { pathname } = (e as any).from; if (!pathname.startsWith(home() + "work/")) before = pathname; });
document.addEventListener("astro:page-load", () => { if (before) document.getElementById("close")?.setAttribute("href", before); });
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
  if (first) { first = false; from = here.object; begin(); return; }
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
