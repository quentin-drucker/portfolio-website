// The films' player: Media Chrome draws the controls and handles the keys. This file adds the silent start, the click that brings the sound, and the picture quality.
const calm = matchMedia("(prefers-reduced-motion: reduce)"), net = (navigator as any).connection;

function film(el: HTMLElement) {
  const v = el.querySelector("video")!, level = v.dataset.level, small = v.dataset.small, full = v.querySelector("source")!.src, q = el.querySelector<HTMLElement>(".quality");
  v.controls = false; if (level) v.volume = +level;

  // Quality. Automatic takes the lighter copy when the player is small or the connection slow, and changes to it if the film has to wait.
  let mode = "Auto", slow = false;
  const choose = () => {
    const light = mode === "540p" || mode === "Auto" && (slow || net?.saveData || /2g|3g/.test(net?.effectiveType) || el.clientWidth * devicePixelRatio < 1100), src = light ? small! : full;
    if (!small || (v.currentSrc || v.src || full) === src) return;
    const { currentTime, playbackRate, paused } = v; v.src = src; if (!currentTime && paused) return;
    v.addEventListener("loadedmetadata", () => { v.currentTime = currentTime; v.playbackRate = playbackRate; }, { once: true }); if (!paused) v.play().catch(() => {});
  };
  const name = () => { if (q) { q.textContent = mode; q.ariaLabel = `Picture quality: ${mode}`; } };
  name(); choose(); el.addEventListener("fullscreenchange", choose);
  q?.addEventListener("click", () => { mode = { Auto: "1080p", "1080p": "540p" }[mode] ?? "Auto"; slow = false; name(); choose(); });
  v.addEventListener("waiting", () => { const at = v.currentTime; if (at) setTimeout(() => { if (!v.paused && v.readyState < 3 && v.currentTime === at) { slow = true; choose(); } }, 1500); });

  // A film starts by itself, silently, when most of it is in view, and rests when it leaves. One that the visitor paused stays paused; one with its sound on keeps playing.
  let resting = false, stopped = calm.matches || !!net?.saveData;
  v.addEventListener("pause", () => { if (!resting && !v.ended) stopped = true; resting = false; }); v.addEventListener("play", () => { stopped = resting = false; });
  new IntersectionObserver(([e]) => {
    if (e.intersectionRatio >= .5) { if (v.paused && !stopped && !v.ended) v.play().catch(() => {}); }
    else if (!v.paused && v.muted && !document.fullscreenElement && !document.pictureInPictureElement) { resting = true; v.pause(); }
  }, { threshold: .5 }).observe(v);

  // The first click on a film with sound turns it on; from then on a click plays and pauses.
  if (!level) return;
  el.classList.add("unheard"); v.addEventListener("volumechange", () => { if (!v.muted) el.classList.remove("unheard"); });
  el.addEventListener("click", e => {
    const on = e.composedPath()[0] as Element; if (!el.classList.contains("unheard") || !on.matches("video,media-controller,.hear")) return;
    e.stopPropagation(); v.muted = false; v.play().catch(() => {});
  }, true);
}
document.addEventListener("astro:page-load", async () => { const all = document.querySelectorAll<HTMLElement>("media-controller.film"); if (all.length) { await import("media-chrome"); all.forEach(film); } });
