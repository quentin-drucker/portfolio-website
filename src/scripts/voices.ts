// The faint sound of a project, played once when its page opens. To give another project one, add its `object` name here.
// A voice builds into `out`, comes to its own end, and returns how to stop it sooner. Most are short recordings, mixed from real ones; the rest are made in code from sines and the site's own soft noise.
export type Voice = (c: AudioContext, noise: AudioBuffer, out: AudioNode) => () => void;
import diceFile from "../assets/sounds/dice.mp3?url";
import tilesFile from "../assets/sounds/tiles.mp3?url";
import cardsFile from "../assets/sounds/cards.mp3?url";
import blocksFile from "../assets/sounds/blocks.mp3?url";
import feetFile from "../assets/sounds/feet.mp3?url";
import stepsFile from "../assets/sounds/steps.mp3?url";
import coinFile from "../assets/sounds/coin.mp3?url";
import clothFile from "../assets/sounds/cloth.mp3?url";
import rocksFile from "../assets/sounds/rocks.mp3?url";
import bubblesFile from "../assets/sounds/bubbles.mp3?url";
import jellyFile from "../assets/sounds/jelly.mp3?url";
import streetFile from "../assets/sounds/street.mp3?url";
import leavesFile from "../assets/sounds/leaves.mp3?url";
import snowFile from "../assets/sounds/snow.mp3?url";
import heartFile from "../assets/sounds/heart.mp3?url";
import shutterFile from "../assets/sounds/shutter.wav?url";
import enamelFile from "../assets/sounds/enamel.mp3?url";
import tickFile from "../assets/sounds/tick.wav?url";
import dropsFile from "../assets/sounds/drops.mp3?url";
import typewriterFile from "../assets/sounds/typewriter.mp3?url";
import keysFile from "../assets/sounds/keys.mp3?url";
import bowlsFile from "../assets/sounds/bowls.mp3?url";
import marketFile from "../assets/sounds/market.mp3?url";
import fallFile from "../assets/sounds/fall.mp3?url";
import spreadFile from "../assets/sounds/spread.mp3?url";
import turntableFile from "../assets/sounds/turntable.mp3?url";
import pagesFile from "../assets/sounds/pages.mp3?url";
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Noise through one band, running until stopped. */
function band(c: AudioContext, noise: AudioBuffer, out: AudioNode, hz: number, q: number, level: number) {
  const s = c.createBufferSource(), tone = c.createBiquadFilter(), gain = c.createGain();
  s.buffer = noise; s.loop = true; tone.type = "bandpass"; tone.frequency.value = hz; tone.Q.value = q; gain.gain.value = level;
  s.connect(tone).connect(gain).connect(out); s.start(0, Math.random() * 6); return { s, tone, gain, hz };
}
/** Call `act` this many times, each after as many seconds as the last one returned, then `end`. An act that returns 0 was not ready and is tried again. Nothing piles up while the tab is hidden. */
function again(c: AudioContext, times: number, act: () => number, end = () => {}) {
  let timer = 0; const step = () => { let wait = .5; if (c.state === "running") { if (!times) return end(); const took = act(); if (took) times--; wait = took || .1; } timer = window.setTimeout(step, wait * 1000); }; step(); return () => clearTimeout(timer);
}

/** A short recording, fetched when its project first sounds. Plays it `wait` seconds from now and says whether it could: not until it has loaded. */
function clip(c: AudioContext, url: string) {
  let b: AudioBuffer | null = null; fetch(url).then(r => r.arrayBuffer()).then(d => c.decodeAudioData(d)).then(d => { b = d; }, () => { /* offline: this project stays silent */ });
  return (out: AudioNode, wait: number, speed = 1) => { if (!b) return false; const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = speed; s.connect(out); s.start(c.currentTime + wait); return true; };
}

/** A finished recording of a few seconds, played once. */
const take = (url: string): Voice => (c, _, out) => { const play = clip(c, url); return again(c, 1, () => play(out, .05) ? 1 : 0); };
/** The recordings share one loudness already, so they share one level. */
const LEVEL = .88;

/** Soft notes, one at a time, stepping up and down a five-note scale, with a quiet echo. */
const notes: Voice = (c, _, out) => {
  const scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784], echo = c.createDelay(1), back = c.createGain(); let at = 4;
  echo.delayTime.value = .42; back.gain.value = .32; echo.connect(back).connect(echo); echo.connect(out);
  return again(c, 7, () => {
    at = Math.max(0, Math.min(scale.length - 1, at + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)])); const t = c.currentTime + .02, loud = between(.6, 1);
    for (const [times, level, long] of [[1, .5, 1.9], [2, .09, .9], [4, .035, .3]]) {
      const o = c.createOscillator(), g = c.createGain(); o.frequency.value = scale[at] * times;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level * loud, t + .014); g.gain.setTargetAtTime(0, t + .014, long / 4);
      o.connect(g); g.connect(out); g.connect(echo); o.start(t); o.stop(t + long * 1.6);
    }
    return [.42, .42, .84, .84, 1.26, 2.1][Math.floor(Math.random() * 6)];
  });
};

/** The light wind behind the sleigh bells. */
const snow: Voice = (c, noise, out) => {
  const low = band(c, noise, out, 480, 1.4, .4), high = band(c, noise, out, 820, 4, .3);
  const stop = again(c, Infinity, () => { const strong = Math.random(); for (const [b, sway] of [[low, .25], [high, .3]] as const) { b.tone.frequency.setTargetAtTime(b.hz * (1 - sway + strong * sway * 2), c.currentTime, 1.1); b.gain.gain.setTargetAtTime(.12 + strong * .5, c.currentTime, .9); } return between(1.6, 3.2); });
  return () => { stop(); low.s.stop(); high.s.stop(); };
};

/** A soft struck sound: sines that ring and die away together. Each partial is [pitch, strength, seconds]. */
function strike(c: AudioContext, out: AudioNode, t: number, partials: number[][], attack = .006) {
  for (const [hz, level, long] of partials) {
    const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + attack); g.gain.setTargetAtTime(0, t + attack, long / 4);
    o.connect(g).connect(out); o.start(t); o.stop(t + long * 1.8);
  }
}

/** A camera taking a picture: one shot of a real SLR. */
const shutter: Voice = (c, _, out) => { const shot = clip(c, shutterFile); return again(c, 1, () => shot(out, .15) ? 1 : 0); };

/** Stars: a high, slow chord whose notes swell and fade by themselves. */
const stars: Voice = (c, _, out) => {
  const all = [220, 329.6, 440, 554.4, 659.3, 830.6].flatMap(hz => [-.7, .7].map(off => { const o = c.createOscillator(), g = c.createGain(), pan = c.createStereoPanner(); o.frequency.value = hz + off; g.gain.value = 0; pan.pan.value = off * .7; o.connect(g).connect(pan).connect(out); o.start(); return { o, g, hz }; }));
  const stop = again(c, 6, () => { for (const { g, hz } of all) if (Math.random() < .5) g.gain.setTargetAtTime(Math.random() ** 1.5 * .32 * (220 / hz) ** .5, c.currentTime, between(.5, 1.4)); return .8; }, () => { for (const { o, g } of all) { g.gain.setTargetAtTime(0, c.currentTime, .7); o.stop(c.currentTime + 5); } });
  return () => { stop(); for (const { o } of all) o.stop(); };
};

/** The North Pole: a strap of sleigh bells at a steady trot, coming near and passing on, over a little wind. The bells are always the same six, so each shake rings as one. */
const sleigh: Voice = (c, noise, out) => {
  const rate = c.sampleRate, b = c.createBuffer(1, Math.ceil(rate * .9), rate), d = b.getChannelData(0);
  [2093, 2349, 2637, 3136, 3520, 4186].forEach((hz, k) => { for (const [times, level, long] of [[1, 1, .13], [1.004, .6, .11], [2.41, .16, .045]]) for (let i = 0, from = Math.round(k * .0016 * rate); from + i < d.length; i++) d[from + i] += .09 * level * (2093 / hz) ** .8 * Math.min(1, i / rate / .0015) * Math.exp(-i / rate / long) * Math.sin(2 * Math.PI * hz * times * i / rate); });
  const low = c.createGain(), stopSnow = snow(c, noise, low); low.gain.value = .4; low.connect(out);
  const stop = again(c, 1, () => { const t = c.currentTime + .25, many = 14, beat = .29; low.gain.setTargetAtTime(0, t + many * beat - .8, .6); for (let i = 0; i < many; i++) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = (i % 2 ? .5 : 1) * (.35 + .65 * Math.sin(Math.PI * (i + 1) / (many + 1))); s.connect(g).connect(out); s.start(t + i * beat); } return many * beat + 4; }, stopSnow);
  return () => { stop(); stopSnow(); };
};

/** Birds a little way off, over a light breeze. */
const birds: Voice = (c, noise, out) => {
  const air = band(c, noise, out, 420, .6, .16), far = c.createDelay(1), back = c.createGain(); far.delayTime.value = .19; back.gain.value = .3; far.connect(back).connect(far); back.connect(out);
  const stop = again(c, 3, () => {
    let t = c.currentTime + .1; const many = 2 + Math.floor(Math.random() * 3), top = between(1900, 2700), pan = c.createStereoPanner(); pan.pan.value = between(-.7, .7); pan.connect(out); pan.connect(far);
    for (let i = 0; i < many; i++) { const long = between(.11, .2), o = c.createOscillator(), g = c.createGain(), hz = top * between(.9, 1.08); o.frequency.setValueAtTime(hz, t); o.frequency.linearRampToValueAtTime(hz * between(1.08, 1.2), t + long * .4); o.frequency.linearRampToValueAtTime(hz * between(.84, .95), t + long);
      g.gain.value = 0; g.gain.setValueCurveAtTime(Float32Array.from({ length: 24 }, (_, k) => .4 * Math.sin(Math.PI * k / 23) ** 2), t, long); o.connect(g).connect(pan); o.start(t); o.stop(t + long + .02); t += long + between(.05, .14); }
    return between(1.4, 2.2);
  }, () => { air.gain.gain.setTargetAtTime(0, c.currentTime, .6); air.s.stop(c.currentTime + 4); });
  return () => { stop(); air.s.stop(); };
};

/** A clock that gives each job its turn: a real tick, and the same one a little lower for the tock. */
const clock: Voice = (c, _, out) => { const tick = clip(c, tickFile); let n = 0; return again(c, 6, () => tick(out, .1, n % 2 ? .84 : 1) ? (n++, 1) : 0); };

/** The bell over a shop door. */
const doorbell: Voice = (c, _, out) => again(c, 1, () => { const t = c.currentTime + .15; for (const [at, hz, k] of [[0, 880, 1], [.34, 698.5, .85]]) strike(c, out, t + at, [[hz, .5 * k, 1.7], [hz * 2, .12 * k, .9], [hz * 3.01, .05 * k, .4]], .008); return 1; });

/** A ship's bell struck twice, twice over: the bell that rings in the shipwreck map when a wreck surfaces. */
const shipBell: Voice = (c, _, out) => again(c, 1, () => { const t = c.currentTime + .15; for (const at of [0, .42, 1.5, 1.92]) strike(c, out, t + at, [[.5, .5, 3.2], [1, 1, 2.9], [1.19, .55, 2.2], [1.56, .3, 1.6], [2, .5, 1.4], [2.74, .28, 1], [4.1, .12, .5]].map(([times, level, long]) => [640 * times, level, long]), .004); return 1; });

/** Each voice, how loud it is, and what the sound button calls it. The levels were evened out by measurement, weighted to human hearing. */
export const voices: Record<string, [Voice, number, string]> = {
  "photograph-to-world": [take(leavesFile), LEVEL, "wind in the trees"],
  "swerve": [take(streetFile), LEVEL, "cars on a city street"],
  "carcassonne": [take(tilesFile), LEVEL, "tiles laid on a table"],
  "love-letter": [take(cardsFile), LEVEL, "cards shuffled and dealt"],
  "claus-for-alarm": [take(snowFile), LEVEL, "winter wind"],
  "photographs": [shutter, .68, "a camera shutter"],
  "jelly": [take(jellyFile), LEVEL, "a wobble"],
  "museum-of-one-color": [take(stepsFile), LEVEL, "footsteps in a quiet hall"],
  "every-pixel-a-letter": [take(typewriterFile), LEVEL, "a typewriter and its bell"],
  "beat-the-market": [take(marketFile), LEVEL, "two soft keys, then a chord as the shutter opens"],
  "word-tectonics": [take(rocksFile), LEVEL, "rocks shifting"],
  "feed-the-fish": [take(bubblesFile), LEVEL, "bubbles"],
  "pandemic": [take(heartFile), LEVEL, "a slow heartbeat"],
  "wobbly-creatures": [take(feetFile), LEVEL, "small wooden feet"],
  "walk-the-planet": [birds, .2, "birds and a breeze"],
  "catan": [take(diceFile), LEVEL, "dice rolling"],
  "slow-motion-internet": [take(dropsFile), LEVEL, "drops falling into milk"],
  "window-through-the-earth": [take(fallFile), LEVEL, "a stone dropping, then a long fall into open air"],
  "stir-the-stars": [stars, .16, "a slow chord"],
  "north-pole": [sleigh, .42, "distant sleigh bells"],
  "stitch-the-sky": [take(clothFile), LEVEL, "thread drawn through cloth"],
  "cpu-scheduler": [clock, .36, "a steady clock"],
  "pixel-office-for-ai-agents": [take(keysFile), LEVEL, "someone typing"],
  "marble-run-music-box": [notes, .16, "soft notes"],
  "fake-sale-detector": [doorbell, .11, "a shop bell"],
  "rattle-the-desk": [take(blocksFile), LEVEL, "wooden blocks tumbling"],
  "street-names": [take(enamelFile), LEVEL, "glass notes"],
  "dollhouse": [take(turntableFile), LEVEL, "a wooden turntable clicking home"],
  "shipwrecks": [shipBell, .04, "a ship's bell"],
  "how-far-can-i-get": [take(spreadFile), LEVEL, "one soft note branching into many"],
  "kitchens": [take(bowlsFile), LEVEL, "tuned bowls"],
  "what-a-dollar-was": [take(coinFile), LEVEL, "a dropped coin"],
  "two-translations": [take(pagesFile), LEVEL, "pages turning"]
};
