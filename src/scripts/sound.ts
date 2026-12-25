// Two quiet sounds, made here instead of downloaded: sand under the rake, and a soft knock when the ring brings the next object around.
// Off until the visitor turns them on. The choice is remembered.
let ctx: AudioContext | null = null, sand: GainNode, wood: AudioBuffer, rest = 0, on = false;
try { on = localStorage.getItem("sound") === "on"; } catch { /* storage is blocked: start silent */ }
export const isOn = () => on;

/** The audio engine, or null while the browser still waits for a click or key before it allows sound. */
function ready() {
  if (!on) return null;
  if (!ctx) {
    ctx = new AudioContext(); const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0); let grain = 0; for (let i = 0; i < d.length; i++) { if (i % 90 === 0) grain = .35 + .65 * Math.random() ** 3; d[i] = (Math.random() * 2 - 1) * grain; }   // uneven, like grains
    // The knock is worked out once and then simply played: timing it live would lose it when a busy page lets the audio clock run ahead.
    const rate = ctx.sampleRate, k = (wood = ctx.createBuffer(1, rate * .15, rate)).getChannelData(0); let phase = 0, tap = 0;
    for (let i = 0; i < k.length; i++) {
      const t = i / rate; phase += 2 * Math.PI * (250 + 125 * Math.exp(-t * 90)) / rate; tap += (Math.random() * 2 - 1 - tap) * .2;
      k[i] = Math.min(1, t / .004) * (.14 * Math.sin(phase) * Math.exp(-t * 42) + .09 * tap * Math.exp(-t * 140)) * Math.min(1, (.15 - t) / .02);
    }
    const loop = ctx.createBufferSource(), band = ctx.createBiquadFilter(), top = ctx.createBiquadFilter(); sand = ctx.createGain();
    loop.buffer = noise; loop.loop = true; band.type = "bandpass"; band.frequency.value = 1500; band.Q.value = .5; top.type = "lowpass"; top.frequency.value = 4200; sand.gain.value = 0;
    loop.connect(band).connect(top).connect(sand).connect(ctx.destination); loop.start();
  }
  if (ctx.state === "running") return ctx;
  ctx.resume(); return null;
}

/** The rake moved this many pixels. Faster is a little louder. */
export function rake(pixels: number) {
  const c = ready(); if (!c) return;
  sand.gain.setTargetAtTime(Math.min(.16, .03 + pixels * .005), c.currentTime, .05);
  clearTimeout(rest); rest = window.setTimeout(() => sand.gain.setTargetAtTime(0, c.currentTime, .09), 70);
}

/** Another object came to the front. */
export function knock() {
  const c = ready(); if (!c) return;
  const s = c.createBufferSource(); s.buffer = wood; s.playbackRate.value = .96 + Math.random() * .08; s.connect(c.destination); s.start();
}

export function toggle() {
  on = !on; try { localStorage.setItem("sound", on ? "on" : "off"); } catch { /* not remembered */ }
  if (!on) { ctx?.suspend(); return on; }
  if (ready()) knock(); else ctx!.resume().then(knock);   // hear it at once
  return on;
}
