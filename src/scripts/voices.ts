// The faint sound of a project while it stands in front in the gallery, and on its own page. To give another project one, add its `object` name here.
// A voice builds into `out` and returns how to stop it. Before each act it asks `more` whether to go on. Most are made in code from sines and the site's own soft noise; two are short recordings.
export type Voice = (c: AudioContext, noise: AudioBuffer, out: AudioNode, more: () => boolean) => () => void;
import shutterFile from "../assets/sounds/shutter.wav?url";
import tickFile from "../assets/sounds/tick.wav?url";
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Noise through one band, running until stopped. */
function band(c: AudioContext, noise: AudioBuffer, out: AudioNode, hz: number, q: number, level: number) {
  const s = c.createBufferSource(), tone = c.createBiquadFilter(), gain = c.createGain();
  s.buffer = noise; s.loop = true; tone.type = "bandpass"; tone.frequency.value = hz; tone.Q.value = q; gain.gain.value = level;
  s.connect(tone).connect(gain).connect(out); s.start(0, Math.random() * 6); return { s, tone, gain, hz };
}
/** Call `act` again and again, after as many seconds as it returns, until there should be no more. Nothing piles up while the tab is hidden. */
function again(c: AudioContext, more: () => boolean, act: () => number) {
  let timer = 0; const step = () => { const awake = c.state === "running"; if (awake && !more()) return; timer = window.setTimeout(step, (awake ? act() : .5) * 1000); }; step(); return () => clearTimeout(timer);
}

/** A short recording, fetched when its project first sounds. Plays it `wait` seconds from now and says whether it could: not until it has loaded. */
function clip(c: AudioContext, url: string) {
  let b: AudioBuffer | null = null; fetch(url).then(r => r.arrayBuffer()).then(d => c.decodeAudioData(d)).then(d => { b = d; }, () => { /* offline: this project stays silent */ });
  return (out: AudioNode, wait: number, speed = 1) => { if (!b) return false; const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = speed; s.connect(out); s.start(c.currentTime + wait); return true; };
}

/** Water: a low flow, with a few narrow bands that ripple over it. */
const water: Voice = (c, noise, out, more) => {
  const flow = band(c, noise, out, 380, .6, .3), ripples = [470, 690, 980].map(hz => band(c, noise, out, hz, 7, 0));
  const stop = again(c, more, () => { for (const r of ripples) { r.gain.gain.setTargetAtTime(Math.random() ** 2 * 1.1, c.currentTime, .09); r.tone.frequency.setTargetAtTime(r.hz * between(.86, 1.16), c.currentTime, .12); } return between(.1, .24); });
  return () => { stop(); for (const b of [flow, ...ripples]) b.s.stop(); };
};

/** Soft notes, one at a time, stepping up and down a five-note scale, with a quiet echo. */
const notes: Voice = (c, _, out, more) => {
  const scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784], echo = c.createDelay(1), back = c.createGain(); let at = 4;
  echo.delayTime.value = .42; back.gain.value = .32; echo.connect(back).connect(echo); echo.connect(out);
  return again(c, more, () => {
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
const wobble: Voice = (c, noise, out, more) => again(c, more, () => {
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
const snow: Voice = (c, noise, out, more) => {
  const low = band(c, noise, out, 480, 1.4, .4), high = band(c, noise, out, 820, 4, .3);
  const stop = again(c, more, () => { const strong = Math.random(); for (const [b, sway] of [[low, .25], [high, .3]] as const) { b.tone.frequency.setTargetAtTime(b.hz * (1 - sway + strong * sway * 2), c.currentTime, 1.1); b.gain.gain.setTargetAtTime(.12 + strong * .5, c.currentTime, .9); } return between(1.6, 3.2); });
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
const car: Voice = (c, noise, out, more) => { let side = 1; return again(c, more, () => {
  const t = c.currentTime + .05, long = between(3.2, 4), pan = c.createStereoPanner(); side = -side; pan.connect(out); pan.pan.setValueAtTime(-.7 * side, t); pan.pan.linearRampToValueAtTime(.7 * side, t + long);
  swell(c, noise, pan, t, long, 620, 430, .6, 1); swell(c, noise, pan, t, long, 210, 150, 1, .8); return long + between(2.5, 5);
}); };

/** A camera taking a picture: one shot of a real SLR. */
const shutter: Voice = (c, _, out, more) => { const shot = clip(c, shutterFile); return again(c, more, () => shot(out, .15) ? 2.2 : .1); };

/** Stars: a high, slow chord whose notes swell and fade by themselves. */
const stars: Voice = (c, _, out, more) => {
  const all = [220, 329.6, 440, 554.4, 659.3, 830.6].flatMap(hz => [-.7, .7].map(off => { const o = c.createOscillator(), g = c.createGain(), pan = c.createStereoPanner(); o.frequency.value = hz + off; g.gain.value = 0; pan.pan.value = off * .7; o.connect(g).connect(pan).connect(out); o.start(); return { o, g, hz }; }));
  const stop = again(c, more, () => { for (const { g, hz } of all) if (Math.random() < .5) g.gain.setTargetAtTime(Math.random() ** 1.5 * .32 * (220 / hz) ** .5, c.currentTime, between(.5, 1.4)); return .8; });
  return () => { stop(); for (const { o } of all) o.stop(); };
};

/** The North Pole: a strap of sleigh bells at a steady trot, coming near and passing on, over a little wind. The bells are always the same six, so each shake rings as one. */
const sleigh: Voice = (c, noise, out, more) => {
  const rate = c.sampleRate, b = c.createBuffer(1, Math.ceil(rate * .9), rate), d = b.getChannelData(0);
  [2093, 2349, 2637, 3136, 3520, 4186].forEach((hz, k) => { for (const [times, level, long] of [[1, 1, .13], [1.004, .6, .11], [2.41, .16, .045]]) for (let i = 0, from = Math.round(k * .0016 * rate); from + i < d.length; i++) d[from + i] += .09 * level * (2093 / hz) ** .8 * Math.min(1, i / rate / .0015) * Math.exp(-i / rate / long) * Math.sin(2 * Math.PI * hz * times * i / rate); });
  const low = c.createGain(), stopSnow = snow(c, noise, low, () => true); low.gain.value = .4; low.connect(out);
  const stop = again(c, more, () => { const t = c.currentTime + .25, many = 14, beat = .29; for (let i = 0; i < many; i++) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = (i % 2 ? .5 : 1) * (.35 + .65 * Math.sin(Math.PI * (i + 1) / (many + 1))); s.connect(g).connect(out); s.start(t + i * beat); } return many * beat + 2; });
  return () => { stop(); stopSnow(); };
};

/** Rock layers shifting: a long, low rumble. */
const stone: Voice = (c, noise, out, more) => again(c, more, () => { const t = c.currentTime + .05, long = between(2.6, 3.6); swell(c, noise, out, t, long, 130, 100, .8, 1.5, .35); swell(c, noise, out, t + .1, long * .85, 340, 240, 1, 2, .4); return long + between(1.6, 3.4); });

/** A silver coin set ringing. */
const coin: Voice = (c, _, out, more) => again(c, more, () => { const k = between(.98, 1.02); strike(c, out, c.currentTime + .15, [[1180 * k, .34, 1.7], [1187 * k, .2, 1.5], [2010 * k, .16, 1.1], [3130 * k, .05, .6]], .005); return between(3.8, 6.5); });

/** A piece of wood touched down: a short, warm knock with a little of the table in it. */
const wood = (c: AudioContext, out: AudioNode, t: number, hz: number, level: number) => strike(c, out, t, [[hz, level, .16], [hz * 2.7, level * .28, .07], [hz * .5, level * .4, .12]], .004);

/** Leaves: a breeze that rises and falls through them. */
const leaves: Voice = (c, noise, out, more) => {
  const air = band(c, noise, out, 520, .5, .2), leaf = band(c, noise, out, 1500, .6, .1);
  const stop = again(c, more, () => { const strong = Math.random(); air.gain.gain.setTargetAtTime(.3 + strong * .3, c.currentTime, .8); leaf.gain.gain.setTargetAtTime(.16 + strong ** 1.6 * .4, c.currentTime, .6); leaf.tone.frequency.setTargetAtTime(1250 + strong * 500, c.currentTime, .9); return between(1.3, 2.8); });
  return () => { stop(); air.s.stop(); leaf.s.stop(); };
};

/** Tiles laid on a table, one and then its neighbor. */
const tiles: Voice = (c, _, out, more) => again(c, more, () => { const t = c.currentTime + .15, hz = between(330, 380); wood(c, out, t, hz, 1); wood(c, out, t + between(.5, .8), hz * 1.12, .75); return between(2.6, 4.4); });

/** Someone walking slowly through a quiet hall. */
const steps: Voice = (c, noise, out, more) => {
  const hall = c.createDelay(1), back = c.createGain(), dull = c.createBiquadFilter(); hall.delayTime.value = .13; back.gain.value = .55; dull.type = "lowpass"; dull.frequency.value = 1100; hall.connect(dull).connect(back).connect(hall); dull.connect(out); let foot = 0;
  return again(c, more, () => { const t = c.currentTime + .1, k = foot++ % 2 ? .8 : 1; for (const to of [out, hall]) { strike(c, to, t, [[178 * k, .7, .14], [356 * k, .3, .08]], .008); swell(c, noise, to, t, .11, 640, 480, .7, 1.1, .2); } return foot % 7 ? between(.78, .9) : between(2, 3); });
};

/** A slow heartbeat. */
const heart: Voice = (c, _, out, more) => again(c, more, () => { const t = c.currentTime + .1; strike(c, out, t, [[92, .6, .3], [184, .8, .2], [276, .5, .13]], .025); strike(c, out, t + .31, [[108, .42, .26], [216, .56, .17], [324, .35, .11]], .025); return 1.25; });

/** Small wooden feet, not quite in step. */
const patter: Voice = (c, _, out, more) => again(c, more, () => { let t = c.currentTime + .1; const many = 6 + Math.floor(Math.random() * 5); for (let i = 0; i < many; i++) { wood(c, out, t, i % 2 ? between(690, 740) : between(590, 630), between(.45, .8)); t += i % 2 ? between(.2, .3) : between(.11, .16); } return t - c.currentTime + between(1.6, 2.6); });

/** Birds a little way off, over a light breeze. */
const birds: Voice = (c, noise, out, more) => {
  const air = band(c, noise, out, 420, .6, .16), far = c.createDelay(1), back = c.createGain(); far.delayTime.value = .19; back.gain.value = .3; far.connect(back).connect(far); back.connect(out);
  const stop = again(c, more, () => {
    let t = c.currentTime + .1; const many = 2 + Math.floor(Math.random() * 3), top = between(1900, 2700), pan = c.createStereoPanner(); pan.pan.value = between(-.7, .7); pan.connect(out); pan.connect(far);
    for (let i = 0; i < many; i++) { const long = between(.11, .2), o = c.createOscillator(), g = c.createGain(), hz = top * between(.9, 1.08); o.frequency.setValueAtTime(hz, t); o.frequency.linearRampToValueAtTime(hz * between(1.08, 1.2), t + long * .4); o.frequency.linearRampToValueAtTime(hz * between(.84, .95), t + long);
      g.gain.value = 0; g.gain.setValueCurveAtTime(Float32Array.from({ length: 24 }, (_, k) => .4 * Math.sin(Math.PI * k / 23) ** 2), t, long); o.connect(g).connect(pan); o.start(t); o.stop(t + long + .02); t += long + between(.05, .14); }
    return between(1.4, 3.2);
  });
  return () => { stop(); air.s.stop(); };
};

/** Two dice rolled across a board: quick at first, then settling. */
const dice: Voice = (c, _, out, more) => again(c, more, () => { let t = c.currentTime + .15; for (let i = 0; i < 11; i++) { wood(c, out, t, between(820, 1080), (1 - i / 14) * between(.6, 1)); t += (.045 + i * .013) * between(.7, 1.3); } return between(3.2, 5.2); });

/** Thread drawn through cloth: in, and out again. */
const thread: Voice = (c, noise, out, more) => again(c, more, () => { const t = c.currentTime + .1; swell(c, noise, out, t, .75, 620, 1050, .9, 1.4, .6); swell(c, noise, out, t + 1.05, .95, 980, 560, .9, 1.2, .4); return between(3, 4.4); });

/** A clock that gives each job its turn: a real tick, and the same one a little lower for the tock. */
const clock: Voice = (c, _, out, more) => { const tick = clip(c, tickFile); let n = 0; return again(c, more, () => tick(out, .1, n % 2 ? .84 : 1) ? (n++, 1) : .1); };

/** The bell over a shop door. */
const doorbell: Voice = (c, _, out, more) => again(c, more, () => { const t = c.currentTime + .15; for (const [at, hz, k] of [[0, 880, 1], [.34, 698.5, .85]]) strike(c, out, t + at, [[hz, .5 * k, 1.7], [hz * 2, .12 * k, .9], [hz * 3.01, .05 * k, .4]], .008); return between(4.5, 7); });

/** Toy blocks toppling: one leans, the others follow. */
const blocks: Voice = (c, _, out, more) => again(c, more, () => { let t = c.currentTime + .15; const many = 6 + Math.floor(Math.random() * 3); for (let i = 0; i < many; i++) { wood(c, out, t, between(250, 520), between(.55, 1) * (i ? .85 : .6)); t += i ? between(.05, .19) : .38; } return between(3.4, 5.6); });

/** Each voice, how loud it is, and what the gallery calls it. How long it plays is the same for all (`PLAYS` in sound.ts). The levels were evened out by measurement, weighted to human hearing. */
export const voices: Record<string, [Voice, number, string]> = {
  "photograph-to-world": [leaves, .5, "wind in the leaves"],
  "swerve": [car, .34, "a car passing"],
  "carcassonne": [tiles, .27, "tiles laid on a table"],
  "claus-for-alarm": [snow, 1.1, "wind over snow"],
  "photographs": [shutter, .68, "a camera shutter"],
  "jelly": [wobble, .5, "a wobble"],
  "museum-of-one-color": [steps, .39, "footsteps in a quiet hall"],
  "word-tectonics": [stone, .4, "shifting rock"],
  "feed-the-fish": [water, .75, "running water"],
  "pandemic": [heart, .34, "a slow heartbeat"],
  "wobbly-creatures": [patter, .16, "small wooden feet"],
  "walk-the-planet": [birds, .2, "birds and a breeze"],
  "catan": [dice, .1, "dice rolling"],
  "stir-the-stars": [stars, .16, "a slow chord"],
  "north-pole": [sleigh, .42, "distant sleigh bells"],
  "stitch-the-sky": [thread, .32, "thread drawn through cloth"],
  "cpu-scheduler": [clock, .36, "a steady clock"],
  "marble-run-music-box": [notes, .16, "soft notes"],
  "fake-sale-detector": [doorbell, .11, "a shop bell"],
  "rattle-the-desk": [blocks, .2, "toy blocks toppling"],
  "what-a-dollar-was": [coin, .13, "a ringing coin"],
};
