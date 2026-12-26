// The faint sound of a project while it stands in front in the gallery, and on its own page. To give another project one, add its `object` name here.
// A voice builds into `out` and returns how to stop it. All are made in code from sines and the site's own soft noise.
export type Voice = (c: AudioContext, noise: AudioBuffer, out: AudioNode) => () => void;
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Noise through one band, running until stopped. */
function band(c: AudioContext, noise: AudioBuffer, out: AudioNode, hz: number, q: number, level: number) {
  const s = c.createBufferSource(), tone = c.createBiquadFilter(), gain = c.createGain();
  s.buffer = noise; s.loop = true; tone.type = "bandpass"; tone.frequency.value = hz; tone.Q.value = q; gain.gain.value = level;
  s.connect(tone).connect(gain).connect(out); s.start(0, Math.random() * 6); return { s, tone, gain, hz };
}
/** Call `act` again and again, after as many seconds as it returns. Nothing piles up while the tab is hidden. */
function again(c: AudioContext, act: () => number) {
  let timer = 0; const step = () => { timer = window.setTimeout(step, (c.state === "running" ? act() : .5) * 1000); }; step(); return () => clearTimeout(timer);
}

/** Water: a low flow, with a few narrow bands that ripple over it. */
const water: Voice = (c, noise, out) => {
  const flow = band(c, noise, out, 380, .6, .3), ripples = [470, 690, 980].map(hz => band(c, noise, out, hz, 7, 0));
  const stop = again(c, () => { for (const r of ripples) { r.gain.gain.setTargetAtTime(Math.random() ** 2 * 1.1, c.currentTime, .09); r.tone.frequency.setTargetAtTime(r.hz * between(.86, 1.16), c.currentTime, .12); } return between(.1, .24); });
  return () => { stop(); for (const b of [flow, ...ripples]) b.s.stop(); };
};

/** Soft notes, one at a time, stepping up and down a five-note scale, with a quiet echo. */
const notes: Voice = (c, _, out) => {
  const scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784], echo = c.createDelay(1), back = c.createGain(); let at = 4;
  echo.delayTime.value = .42; back.gain.value = .32; echo.connect(back).connect(echo); echo.connect(out);
  return again(c, () => {
    at = Math.max(0, Math.min(scale.length - 1, at + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)])); const t = c.currentTime + .02, loud = between(.6, 1);
    for (const [times, level, long] of [[1, .5, 1.9], [2, .09, .9], [4, .035, .3]]) {
      const o = c.createOscillator(), g = c.createGain(); o.frequency.value = scale[at] * times;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level * loud, t + .014); g.gain.setTargetAtTime(0, t + .014, long / 4);
      o.connect(g); g.connect(out); g.connect(echo); o.start(t); o.stop(t + long * 1.6);
    }
    return [.42, .42, .84, .84, 1.26, 2.1][Math.floor(Math.random() * 6)];
  });
};

/** A gel that has been nudged: a low, soft body whose pitch and strength sway and die away. */
const wobble: Voice = (c, noise, out) => again(c, () => {
  const t = c.currentTime + .02, n = 96, long = 1.7, rate = between(5.2, 6.4), base = between(205, 230), curve = (f: (s: number) => number) => Float32Array.from({ length: n }, (_, i) => f(i / (n - 1) * long));
  const sway = (s: number) => Math.sin(2 * Math.PI * rate * s) * Math.exp(-2.1 * s), swell = (s: number) => Math.min(1, s / .12) * Math.exp(-2.3 * s) * (1 - s / long) * (.62 + .38 * Math.cos(2 * Math.PI * rate * s));
  for (const [times, level] of [[1, .6], [2, .2], [3, .06]]) {
    const o = c.createOscillator(), g = c.createGain(); g.gain.value = 0; o.frequency.setValueCurveAtTime(curve(s => times * base * (1 + .13 * sway(s))), t, long); g.gain.setValueCurveAtTime(curve(s => level * swell(s)), t, long);
    o.connect(g).connect(out); o.start(t); o.stop(t + long + .05);
  }
  const skin = band(c, noise, out, 420, .8, 0); skin.gain.gain.setValueCurveAtTime(curve(s => .5 * swell(s)), t, long); skin.s.stop(t + long + .05);
  return between(3.6, 6);
});

/** Wind over snow: higher and thinner than the wind of the garden, and never still. */
const snow: Voice = (c, noise, out) => {
  const low = band(c, noise, out, 480, 1.4, .4), high = band(c, noise, out, 820, 4, .3);
  const stop = again(c, () => { const strong = Math.random(); for (const [b, sway] of [[low, .25], [high, .3]] as const) { b.tone.frequency.setTargetAtTime(b.hz * (1 - sway + strong * sway * 2), c.currentTime, 1.1); b.gain.gain.setTargetAtTime(.12 + strong * .5, c.currentTime, .9); } return between(1.6, 3.2); });
  return () => { stop(); low.s.stop(); high.s.stop(); };
};

/** Each voice, and how loud it is. */
export const voices: Record<string, [Voice, number]> = { "feed-the-fish": [water, .4], "marble-run-music-box": [notes, .11], "jelly": [wobble, .24], "claus-for-alarm": [snow, .22] };
