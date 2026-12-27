// The sound of the place: sand under the rake, the ring sliding through sand, a breath as it comes to rest, buttons pressed into sand, and wind in slow gusts.
// All but the doors is made here from soft noise, so there is nothing to download. No single grains: they sound scratchy. Each layer follows the speed of what is seen, instead of playing a clip.
// On unless the visitor has turned it off, which is remembered. Browsers hold all sound back until the first click, tap or key.
import { voices } from "./voices";
import shutFile from "../assets/sounds/shut.mp3";
import partFile from "../assets/sounds/part.mp3";

interface Layer { gain: GainNode; tone: BiquadFilterNode; pan: StereoPannerNode }
let ctx: AudioContext | null = null, on = "AudioContext" in window, here = false, stopping = 0, resting = 0, lifting = 0, hush = 0;
let layers: Record<"rake" | "drag" | "air" | "wind", Layer>, noise: AudioBuffer;
try { on &&= localStorage.getItem("sound") !== "off"; } catch { /* storage is blocked: nothing to remember */ }
export const isOn = () => on;
/** Whether sound can really be heard now, not just switched on. */
export const isHeard = () => on && ctx?.state === "running";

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
  const layer = (hz: number, q: number, speed = 1, top = 3400): Layer => {
    const s = c.createBufferSource(), tone = c.createBiquadFilter(), gain = c.createGain(), pan = c.createStereoPanner();
    s.buffer = noise; s.loop = true; s.playbackRate.value = speed; tone.type = "bandpass"; tone.frequency.value = hz; tone.Q.value = q; gain.gain.value = 0;
    const soft = c.createBiquadFilter(); soft.type = "lowpass"; soft.frequency.value = top; soft.Q.value = .3;   // no harsh top
    s.connect(tone).connect(soft).connect(gain).connect(pan).connect(c.destination); s.start(0, Math.random() * 6); return { gain, tone, pan };
  };
  layers = { rake: layer(1350, .45), drag: layer(380, .5, .7), air: layer(260, .5, .7, 800), wind: layer(200, .5, .5, 600) };
}

/** A film with its sound on, or a toy opened inside the page, has the floor. */
const busy = () => document.activeElement?.tagName === "IFRAME" || [...document.querySelectorAll("video")].some(v => !v.paused && !v.muted && v.volume > 0);
const yieldFloor = () => { if (busy()) ctx?.suspend(); else ready(); };
for (const e of ["play", "pause", "ended", "volumechange"]) document.addEventListener(e, yieldFloor, true);
for (const e of ["blur", "focus"]) addEventListener(e, () => setTimeout(yieldFloor));

/** The audio engine, or null while the browser still waits for a click or key before it allows sound. */
function ready() {
  if (!on || !here || document.hidden || busy() || !("AudioContext" in window)) return null;
  if (!ctx) { build(); fetchDoors(); breathe(); ctx!.onstatechange = () => { if (isHeard()) document.body.classList.add("sounding"); speakSoon(); }; }
  if (ctx!.state === "running") return ctx;
  ctx!.resume(); return null;
}
const ease = (p: AudioParam, to: number, over: number) => p.setTargetAtTime(to, ctx!.currentTime, over);
for (const e of ["pointerdown", "pointerup", "touchend", "keydown"]) addEventListener(e, ready);   // the first of these lets the sound begin; a finger counts only once it lifts
document.addEventListener("visibilitychange", () => { if (document.hidden) ctx?.suspend(); else ready(); });

/** Wind in slow gusts: each one swells for a few seconds, then dies away almost to nothing before the next. */
function breathe(rising = true) {
  const strong = Math.random(); clearTimeout(hush); hush = window.setTimeout(breathe, rising ? 3500 + Math.random() * 1500 : 5000 + Math.random() * 4000, !rising); if (!ctx) return;
  const { gain, tone, pan } = layers.wind;
  if (!on || !here) { ease(gain.gain, 0, .35); return; }
  ease(gain.gain, rising ? .036 + strong * .026 : .006, rising ? 1.5 : 2); ease(tone.frequency, rising ? 200 + strong * 120 : 150, 2); if (rising) ease(pan.pan, Math.random() * .8 - .4, 2);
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
  ease(drag.gain.gain, r ** .7 * .27, .2); ease(drag.tone.frequency, 300 + r * 520, .18); ease(drag.pan.pan, Math.sign(ring) * r * -.35, .15);
  ease(air.gain.gain, a * .11, .4); ease(air.tone.frequency, 200 + a * 220, .4);
  clearTimeout(lifting); lifting = window.setTimeout(() => { lifting = 0; ease(drag.gain.gain, 0, .2); ease(air.gain.gain, 0, .8); }, 90);
}

/** One soft puff of sand: how loud, how bright, how long, and which part of it is the rise. */
function puff(loud: number, hz: number, seconds: number, rise: number) {
  const c = ready(); if (!c) return;
  const s = c.createBufferSource(), tone = c.createBiquadFilter(), g = c.createGain(), n = 48, shape = Float32Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return loud * Math.sin(Math.PI * Math.min(1, t / rise) / 2) ** 2 * (1 - t) ** 2; });
  s.buffer = noise; s.playbackRate.value = .85 + Math.random() * .2; tone.type = "lowpass"; tone.frequency.value = hz; tone.Q.value = .3;
  g.gain.value = 0; g.gain.setValueCurveAtTime(shape, c.currentTime + .01, seconds); s.connect(tone).connect(g).connect(c.destination); s.start(0, Math.random() * 4); s.stop(c.currentTime + seconds + .1);
}
/** The doors of All work, from recordings of real sliding doors: they shut with a soft thud, and glide apart. */
const files = { shut: shutFile, part: partFile }, door_: Partial<Record<keyof typeof files, AudioBuffer>> = {};
const fetchDoors = () => { for (const k of ["shut", "part"] as const) fetch(files[k]).then(r => r.arrayBuffer()).then(b => ctx!.decodeAudioData(b)).then(b => { door_[k] = b; }).catch(() => {}); };
export function door(which: keyof typeof files, loud: number) {
  here ||= !!document.getElementById("sound"); const c = ready(), b = door_[which]; if (!c || !b) return;
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = loud; s.connect(g).connect(c.destination); s.start();
}

/** An object came to rest in front: the sand lets out a breath. */
export const settle = () => puff(.07, 600, 1.8, .35);
// Every block sinks into sand when it is pressed, by mouse, finger or key.
document.addEventListener("click", e => { if ((e.target as Element).closest?.(".block, .go")) puff(.24, 480, .3, .15); }, true);

/** Every project sound plays for this many seconds, then fades away, in the gallery and on its own page. */
const PLAYS = 5;
let facing = "", close = false, waiting = 0, voice: { id: string; out: GainNode; since: number; stop(): void } | null = null;
/** This project now stands in front. */
export function face(id: string) { facing = id; if (voice && voice.id !== id) hushVoice(); speakSoon(); }
/** The visitor is on the way to another page: only the project they chose, if any, may still be heard. */
export function heading(id?: string) { clearTimeout(waiting); if (voice && voice.id !== id) hushVoice(); }
/** A wait until the ring has come to rest, so that projects passing by stay silent. */
function speakSoon() { clearTimeout(waiting); waiting = window.setTimeout(speak, 550); }
function speak() {
  if (!close || voice || !voices[facing]) return; const c = ready(); if (!c) return;
  const [make, level] = voices[facing], out = c.createGain(); out.gain.value = 0; out.connect(c.destination); ease(out.gain, level, .12);
  const since = c.currentTime; out.gain.setTargetAtTime(0, since + PLAYS, .6);
  voice = { id: facing, out, since, stop: make(c, noise, out, () => c.currentTime < since + PLAYS - 1) };   // nothing new starts in the last second. It stays the voice, silent, until another project faces the visitor
}
function hushVoice() { if (!voice) return; const { out, stop } = voice; voice = null; ease(out.gain, 0, .13); window.setTimeout(() => { stop(); out.disconnect(); }, 2000); }

/** Whether this page has the switch, and whether a project is close enough to hear: in the gallery, or on its own page. Without the switch nothing may sound, so the wind dies down. `opened`: on its own page, not in the gallery. */
export function arrive(hasSwitch: boolean, near: boolean, opened: boolean) {
  here = hasSwitch; close = near; if (opened && voice && ctx!.currentTime > voice.since + PLAYS) hushVoice();   // opening a project that has gone quiet plays it once more
  if (here) ready(); if (ctx) breathe(); if (near) speakSoon(); else hushVoice(); }

export function toggle() {
  on = !on; try { localStorage.setItem("sound", on ? "on" : "off"); } catch { /* not remembered */ }
  clearTimeout(stopping);
  if (on) { ready(); breathe(); speakSoon(); }
  else if (ctx) { hushVoice(); for (const l of Object.values(layers)) ease(l.gain.gain, 0, .08); stopping = window.setTimeout(() => ctx?.suspend(), 500); }
  return on;
}
