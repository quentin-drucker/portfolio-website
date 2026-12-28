// The opening screen of the first page of a visit: it covers the garden until everything in view stands, then the gate opens onto it.
const dawn = document.getElementById("dawn"), calm = matchMedia("(prefers-reduced-motion:reduce)").matches, STONES = 25;
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
let skip = () => {}; const skipped = new Promise<void>(r => skip = r);
const under = () => [...document.body.children].filter(e => e !== dawn) as HTMLElement[];

const keys = (e: KeyboardEvent) => { if (e.key === "Escape") skip(); if (!["Tab", "Enter", " "].includes(e.key)) e.stopPropagation(); };   // nothing behind the screen answers yet
if (dawn) {
  dawn.classList.add("led");
  for (const e of under()) e.inert = true;
  document.getElementById("skip-dawn")!.onclick = skip; document.addEventListener("keydown", keys, true); dawn.addEventListener("wheel", e => e.stopPropagation(), { passive: true });
}
/** Show how far loading is. It never goes back. */
let shown = 0; const show = (part: number) => { shown = Math.max(shown, part); dawn!.style.setProperty("--p", String(Math.floor(shown * STONES) / STONES)); };

/** Raise the sun with `part`, which says how much is ready from 0 to 1, and open the gate when all of it is. A slow or broken download never holds a visitor longer than 20 seconds. */
export async function rise(part: () => number) {
  if (!dawn?.isConnected) return;
  let seen = false; try { seen = !!sessionStorage.getItem("dawn"); sessionStorage.setItem("dawn", "yes"); } catch { /* storage is blocked: the full opening each time */ }
  const least = calm || seen ? 300 : 1900, start = performance.now(); let done = false, held = 0; skipped.then(() => done = true);
  while (!done) {   // the sun takes at least `least` to rise, and waits just under the top for the garden
    const time = performance.now(), now = part(); show(Math.min(now, (time - start) / least)); if (shown >= 1 || held > 20000) break; await wait(80); if (!document.hidden) held += performance.now() - time;   // in a background tab nothing is drawn, so that time does not count
  }
  if (!done) { show(1); await Promise.race([skipped, wait(calm ? 0 : 620)]); }
  document.removeEventListener("keydown", keys, true); for (const e of under()) e.inert = false;
  const focused = dawn.contains(document.activeElement); dawn.classList.add("lit"); await wait(calm ? 0 : 230); dawn.classList.add("open"); if (focused) document.querySelector<HTMLElement>("#enter,#open")?.focus({ preventScroll: true });
  await Promise.allSettled(dawn.getAnimations({ subtree: true }).filter(a => ["through", "leave"].includes((a as CSSAnimation).animationName)).map(a => a.finished)); dawn.remove();
}
// Later pages of the same visit do without it.
document.addEventListener("astro:before-swap", e => (e as any).newDocument.getElementById("dawn")?.remove());
