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

/** A soft struck sound: sines that ring and die away together. Each partial is [pitch, strength, seconds]. */
function strike(c: AudioContext, out: AudioNode, t: number, partials: number[][], attack = .006) {
  for (const [hz, level, long] of partials) {
    const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + attack); g.gain.setTargetAtTime(0, t + attack, long / 4);
    o.connect(g).connect(out); o.start(t); o.stop(t + long * 1.8);
  }
}
/** A swell of noise that rises and falls once, its pitch gliding between two values. */
function swell(c: AudioContext, noise: AudioBuffer, out: AudioNode, t: number, long: number, from: number, to: number, q: number, level: number, peak = .5) {
  const b = band(c, noise, out, from, q, 0), n = 64, shape = Float32Array.from({ length: n }, (_, i) => { const s = i / (n - 1), k = s < peak ? s / peak : (1 - s) / (1 - peak); return level * Math.sin(k * Math.PI / 2) ** 2; });
  b.gain.gain.setValueCurveAtTime(shape, t, long); b.tone.frequency.setValueAtTime(from, t); b.tone.frequency.setValueAtTime(from, t + long * peak * .8); b.tone.frequency.linearRampToValueAtTime(to, t + long * Math.min(1, peak * 1.3)); b.s.stop(t + long + .05);
}

/** A car going by: tires on the road, crossing from one side to the other and dropping in pitch as it passes. */
const car: Voice = (c, noise, out) => { let side = 1; return again(c, () => {
  const t = c.currentTime + .05, long = between(3.2, 4), pan = c.createStereoPanner(); side = -side; pan.connect(out); pan.pan.setValueAtTime(-.7 * side, t); pan.pan.linearRampToValueAtTime(.7 * side, t + long);
  swell(c, noise, pan, t, long, 620, 430, .6, 1); swell(c, noise, pan, t, long, 210, 150, 1, .8); return long + between(2.5, 5);
}); };

/** A camera: the shutter opens and closes, felt more than clicked. */
const shutter: Voice = (c, noise, out) => again(c, () => {
  for (const [at, hz, level] of [[.18, 1500, 1], [.27, 1050, .75]]) { const t = c.currentTime + at; swell(c, noise, out, t, .055, hz, hz, 1.1, 2.4 * level, .15); strike(c, out, t, [[190, .22 * level, .12]], .004); }
  return between(3.2, 6);
});

/** Stars: a high, slow chord whose notes swell and fade by themselves. */
const stars: Voice = (c, _, out) => {
  const all = [220, 329.6, 440, 554.4, 659.3, 830.6].flatMap(hz => [-.7, .7].map(off => { const o = c.createOscillator(), g = c.createGain(), pan = c.createStereoPanner(); o.frequency.value = hz + off; g.gain.value = 0; pan.pan.value = off * .7; o.connect(g).connect(pan).connect(out); o.start(); return { o, g, hz }; }));
  const stop = again(c, () => { for (const { g, hz } of all) if (Math.random() < .5) g.gain.setTargetAtTime(Math.random() ** 1.5 * .32 * (220 / hz) ** .5, c.currentTime, between(.5, 1.4)); return .8; });
  return () => { stop(); for (const { o } of all) o.stop(); };
};

/** The North Pole: the wind over snow, with sleigh bells passing far off. */
const sleigh: Voice = (c, noise, out) => {
  const low = c.createGain(), stopSnow = snow(c, noise, low); low.gain.value = .55; low.connect(out);
  const stop = again(c, () => { const t = c.currentTime + .3, many = 5 + Math.floor(Math.random() * 4), beat = between(.27, .31); for (let i = 0; i < many; i++) { const k = Math.sin(Math.PI * (i + .7) / (many + .4)); for (let j = 0; j < 3; j++) strike(c, out, t + i * beat + between(0, .035), [[between(1750, 2150), .055 * k, .4], [between(2550, 3000), .03 * k, .28]]); } return many * beat + between(3, 5.5); });
  return () => { stop(); stopSnow(); };
};

/** Rock layers shifting: a long, low rumble. */
const stone: Voice = (c, noise, out) => again(c, () => { const t = c.currentTime + .05, long = between(2.6, 3.6); swell(c, noise, out, t, long, 130, 100, .8, 1.5, .35); swell(c, noise, out, t + .1, long * .85, 260, 190, 1.2, 1.1, .4); return long + between(1.6, 3.4); });

/** A silver coin set ringing. */
const coin: Voice = (c, _, out) => again(c, () => { const k = between(.98, 1.02); strike(c, out, c.currentTime + .15, [[1180 * k, .34, 1.7], [1187 * k, .2, 1.5], [2010 * k, .16, 1.1], [3130 * k, .05, .6]], .005); return between(3.8, 6.5); });

/** Each voice, how loud it is, and what the gallery calls it. */
export const voices: Record<string, [Voice, number, string]> = {
  "swerve": [car, .17, "a car passing"], "claus-for-alarm": [snow, .22, "wind over snow"], "photographs": [shutter, .22, "a camera shutter"], "jelly": [wobble, .24, "a wobble"], "word-tectonics": [stone, .2, "shifting rock"], "feed-the-fish": [water, .4, "running water"],
  "stir-the-stars": [stars, .07, "a slow chord"], "north-pole": [sleigh, .3, "distant sleigh bells"], "marble-run-music-box": [notes, .11, "soft notes"], "what-a-dollar-was": [coin, .1, "a ringing coin"],
};
