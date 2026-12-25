// The sound of the place: sand under the rake, the ring sliding through sand, a breath as it comes to rest, and wind.
// Everything is made here from soft noise, so there is nothing to download. No single grains: they sound scratchy. Each layer follows the speed of what is seen, instead of playing a clip.
// Off until the visitor turns it on. The choice is remembered.
interface Layer { gain: GainNode; tone: BiquadFilterNode; pan: StereoPannerNode }
let ctx: AudioContext | null = null, on = false, here = false, stopping = 0, resting = 0, lifting = 0, hush = 0;
let layers: Record<"rake" | "drag" | "air" | "wind", Layer>, noise: AudioBuffer;
try { on = localStorage.getItem("sound") === "on"; } catch { /* storage is blocked: start silent */ }
export const isOn = () => on;

/** A stereo loop without a seam: the end is faded into what comes before the start. */
function loop(c: AudioContext, seconds: number, fill: (out: Float32Array, side: number) => void) {
  const n = Math.floor(seconds * c.sampleRate), x = Math.floor(c.sampleRate * .25), b = c.createBuffer(2, n, c.sampleRate);
  for (const side of [0, 1]) {
    const long = new Float32Array(n + x); fill(long, side); let sum = 0; for (const v of long) sum += v * v; const level = .2 / Math.sqrt(sum / long.length), out = b.getChannelData(side);
    for (let i = 0; i < n; i++) { const k = i < x ? i / x : 1; out[i] = level * (long[i] * Math.sqrt(k) + (k < 1 ? long[n + i] * Math.sqrt(1 - k) : 0)); }
  }
  return b;
}

function build() {
  const c = ctx = new AudioContext(), rate = c.sampleRate;
  // Pink noise (Paul Kellet's filter): the even hiss of air.
  noise = loop(c, 7, o => { let a = 0, b = 0, d = 0; for (let i = 0; i < o.length; i++) { const w = Math.random() * 2 - 1; a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; d = .57 * d + w * 1.0526913; o[i] = a + b + d + w * .1848; } });
  const layer = (hz: number, q: number, speed = 1): Layer => {
    const s = c.createBufferSource(), tone = c.createBiquadFilter(), gain = c.createGain(), pan = c.createStereoPanner();
    s.buffer = noise; s.loop = true; s.playbackRate.value = speed; tone.type = "bandpass"; tone.frequency.value = hz; tone.Q.value = q; gain.gain.value = 0;
    const soft = c.createBiquadFilter(); soft.type = "lowpass"; soft.frequency.value = 3400; soft.Q.value = .3;   // no harsh top
    s.connect(tone).connect(soft).connect(gain).connect(pan).connect(c.destination); s.start(0, Math.random() * 6); return { gain, tone, pan };
  };
layers = { rake: layer(1350, .45), drag: layer(380, .5, .7), air: layer(320, .7, .85), wind: layer(240, .9, .6) };
}

/** The audio engine, or null while the browser still waits for a click or key before it allows sound. */
function ready() {
  if (!on || !here || document.hidden) return null;
  if (!ctx) { build(); breathe(); }
  if (ctx!.state === "running") return ctx;
  ctx!.resume(); return null;
}
const ease = (p: AudioParam, to: number, over: number) => p.setTargetAtTime(to, ctx!.currentTime, over);
for (const e of ["pointerdown", "keydown"]) addEventListener(e, ready);   // someone who left the sound on hears the wind again from the first touch
document.addEventListener("visibilitychange", () => { if (document.hidden) ctx?.suspend(); else ready(); });

/** Wind that never holds still: every few seconds it drifts to another strength and pitch. */
function breathe() {
  const strong = Math.random(); clearTimeout(hush); hush = window.setTimeout(breathe, 1800 + Math.random() * 2600); if (!ctx) return;
  ease(layers.wind.gain.gain, on && here ? .11 + strong * .15 : 0, here ? 1.3 : .35); ease(layers.wind.tone.frequency, 190 + strong * 260, 1.6); ease(layers.wind.pan.pan, Math.random() - .5, 2);
}

/** The rake moved this many pixels, at x from -1 (left) to 1 (right). Faster is louder and brighter. */
export function rake(pixels: number, x: number) {
  if (!ready()) return;
  const v = Math.min(1, pixels / 26), { rake: hiss } = layers;
  ease(hiss.gain.gain, .16 + v * .3, .08); ease(hiss.tone.frequency, 1150 + v * 450, .14); ease(hiss.pan.pan, x * .5, .12);
  clearTimeout(resting); resting = window.setTimeout(() => ease(hiss.gain.gain, 0, .16), 80);
}

/** Called for every picture while the scene moves. `ring`: how fast the ring turns, with its direction. `view`: how fast the visitor travels. */
export function move(ring: number, view: number) {
  const r = Math.min(1, Math.abs(ring) / 11), a = Math.min(1, r * .75 + view / 16); if (a < .004 && !lifting || !ready()) return;
  const { drag, air } = layers;
  ease(drag.gain.gain, r ** .7 * .55, .13); ease(drag.tone.frequency, 300 + r * 520, .18); ease(drag.pan.pan, Math.sign(ring) * r * -.35, .15);
  ease(air.gain.gain, a * .55, .16); ease(air.tone.frequency, 240 + a * 480, .24);
  clearTimeout(lifting); lifting = window.setTimeout(() => { lifting = 0; ease(drag.gain.gain, 0, .2); ease(air.gain.gain, 0, .4); }, 90);
}

/** An object came to rest in front: the sand lets out a breath. */
export function settle() {
  const c = ready(); if (!c) return;
  const s = c.createBufferSource(), tone = c.createBiquadFilter(), g = c.createGain(), n = 48, fall = Float32Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return .3 * Math.sin(Math.PI * Math.min(1, t / .35) / 2) ** 2 * (1 - t) ** 2; });
  s.buffer = noise; s.playbackRate.value = .85 + Math.random() * .2; tone.type = "bandpass"; tone.frequency.value = 900; tone.Q.value = .6;
  g.gain.value = 0; g.gain.setValueCurveAtTime(fall, c.currentTime + .02, 1.6); s.connect(tone).connect(g).connect(c.destination); s.start(0, Math.random() * 4); s.stop(c.currentTime + 1.7);
}

/** Whether this page has the switch. Without it nothing may sound, so the wind dies down. */
export function arrive(hasSwitch: boolean) { here = hasSwitch; if (here) ready(); if (ctx) breathe(); }

export function toggle() {
  on = !on; try { localStorage.setItem("sound", on ? "on" : "off"); } catch { /* not remembered */ }
  clearTimeout(stopping);
  if (on) { ready(); breathe(); }
  else if (ctx) { for (const l of Object.values(layers)) ease(l.gain.gain, 0, .08); stopping = window.setTimeout(() => ctx?.suspend(), 500); }
  return on;
}
