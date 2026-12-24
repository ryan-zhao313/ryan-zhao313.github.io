import { rng, store } from './math.js';
import { turn, opening, playBar } from './music.js';
import { WET, spout, even } from './water.js';
import { buzz, coarse } from './haptics.js';
import { HERD_CALLS, DOG_BARKS, grass } from './calls.js';

const THROUGH = 1.3;
const PENTA = [0, 2, 4, 7, 9];
const MADE = { ...WET, spout, ...HERD_CALLS, ...DOG_BARKS, grass };
const hz = m => 440 * 2 ** ((m - 69) / 12);

/** The instruments on any audio context, so the same code can be rendered offline to check levels. */
export class Band {
  constructor(ctx) {
    this.c = ctx;
    this.key = 65;
    this.strings = new Map();
    this.takes = {};
    this.master = ctx.createGain();
    const soft = ctx.createBiquadFilter(),
      glue = ctx.createDynamicsCompressor();
    soft.type = 'lowpass';
    soft.frequency.value = 5200;
    soft.Q.value = 0.3;
    glue.threshold.value = -18;
    glue.knee.value = 12;
    glue.ratio.value = 2;
    glue.attack.value = 0.01;
    glue.release.value = 0.25;
    this.master.connect(soft).connect(glue).connect(ctx.destination);
    this.music = ctx.createGain();
    this.duck = ctx.createGain();
    const pocket = (this.pocket = ctx.createBiquadFilter());
    pocket.type = 'peaking';
    pocket.frequency.value = 2200;
    pocket.Q.value = 0.7;
    this.music.connect(this.duck).connect(pocket).connect(this.master);
    this.fx = ctx.createGain();
    this.fx.gain.value = 0.9;
    this.fx.connect(this.master);
    /* Skips the fade between pages, for the one effect that plays across it. */
    this.through = ctx.createGain();
    this.through.gain.value = THROUGH;
    this.through.connect(soft);
    /* One small wooden room for everything, so the effects sound like they are in the same place as the band. */
    const room = ctx.createConvolver(),
      early = ctx.createDelay(0.1),
      n = Math.floor(ctx.sampleRate * 0.6),
      buf = ctx.createBuffer(2, n, ctx.sampleRate);
    early.delayTime.value = 0.014;
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let s = 0;
      for (let i = 0; i < n; i++) {
        s += (Math.random() * 2 - 1 - s) * 0.3;
        d[i] = s * Math.min(1, i / 200) * (1 - i / n) ** 4;
      }
    }
    room.buffer = buf;
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.22;
    this.wet.connect(early).connect(room).connect(this.master);
    pocket.connect(this.wet);
    const send = ctx.createGain();
    send.gain.value = 1.2;
    this.fx.connect(send).connect(this.wet);
    const len = ctx.sampleRate * 5,
      d = (this.noise = ctx.createBuffer(1, len, ctx.sampleRate)).getChannelData(0);
    let s = 0;
    for (let i = 0; i < len; i++) {
      s = (s + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = s * 3.4 * Math.min(1, i / 9000, (len - i) / 9000);
    }
  }
  tone(type, f, t, len, vol, attack, out, cut) {
    const o = this.c.createOscillator(),
      g = this.c.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setTargetAtTime(0, t + attack, len / 4.5);
    if (cut) {
      const lp = this.c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 0.4;
      lp.frequency.setValueAtTime(cut, t);
      lp.frequency.setTargetAtTime(cut * 0.35, t, len / 5);
      o.connect(lp).connect(g);
    } else o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + len * 1.5 + attack);
    return o;
  }
  /** A muted marimba bar: a round knock that is gone in under half a second. */
  mallet(m, t, vol, out = this.music) {
    const f = hz(m);
    this.tone('sine', f, t, 0.42, vol, 0.007, out);
    this.tone('triangle', f, t, 0.16, vol * 0.25, 0.007, out, 1200);
    this.tone('sine', f * 3.9, t, 0.05, vol * 0.07, 0.004, out);
  }
  felt(m, t, vol) {
    const f = hz(m);
    this.tone('sine', f, t, 0.95, vol, 0.014, this.music);
    this.tone('triangle', f, t, 0.6, vol * 0.45, 0.014, this.music, 1600);
    this.tone('sine', f * 2, t, 0.35, vol * 0.2, 0.012, this.music);
  }
  /** A plucked string, worked out once for each note: a burst of noise going round a loop that dulls it a little each time. */
  string(m, ring) {
    const id = m + ring;
    if (this.strings.has(id)) return this.strings.get(id);
    const sr = this.c.sampleRate,
      n = Math.floor(sr * ring * 1.1),
      buf = this.c.createBuffer(1, n, sr),
      d = buf.getChannelData(0),
      P = sr / hz(m) - 0.5,
      N = Math.floor(P),
      k = P - N,
      keep = 10 ** ((-3 * P) / (sr * ring)),
      r = rng(m * 31 + 7);
    let s = 0,
      sum = 0;
    for (let i = 0; i < N; i++) {
      s += (r() * 2 - 1 - s) * 0.35;
      d[i] = s;
      sum += s;
    }
    for (let i = 0; i < N; i++) d[i] -= sum / N;
    for (let i = N + 2; i < n; i++) {
      const a = d[i - N],
        b = d[i - N - 1],
        e = d[i - N - 2];
      d[i] = (keep * ((1 - k) * (a + b) + k * (b + e))) / 2;
    }
    let top = 0;
    for (const v of d) top = Math.max(top, Math.abs(v));
    for (let i = 0; i < n; i++) d[i] *= (Math.min(1, i / 90) * Math.min(1, (n - i) / (n * 0.3))) / top;
    this.strings.set(id, buf);
    return buf;
  }
  pluck(m, t, vol, ring = 1.3, cut = 1500) {
    const s = this.c.createBufferSource(),
      f = this.c.createBiquadFilter(),
      g = this.c.createGain();
    s.buffer = this.string(m, ring);
    f.type = 'lowpass';
    f.frequency.value = cut;
    f.Q.value = 0.3;
    g.gain.value = vol;
    s.connect(f).connect(g).connect(this.music);
    s.start(t);
  }
  bass(m, t, vol, ring = 0.9) {
    this.pluck(m, t, vol, ring, 420);
    this.tone('sine', hz(m), t, ring * 0.9, vol * 0.55, 0.018, this.music);
  }
  brush(t, vol, len = 0.16) {
    this.hiss(2600, t, len, vol, this.music);
  }
  /* A small drum kit. Its noise starts at once, where a brush swells. */
  crack(type, freq, t, len, vol) { const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = .5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 2.2, t + .002); g.gain.setTargetAtTime(0, t + .002, len / 4); s.connect(f).connect(g).connect(this.music); s.start(t, Math.random() * 3, len * 2); }
  kick(t, vol) { this.glide(150, 48, t, .2, vol, this.music); this.tone('triangle', 900, t, .012, vol * .15, .001, this.music); }
  snare(t, vol) { this.crack('bandpass', 2400, t, .13, vol * 3); this.glide(250, 170, t, .1, vol * .8, this.music); }
  hat(t, vol, len) { this.crack('highpass', 5000, t, len, vol * 10); }
  /** A knuckle on wood: the body of every click. */
  wood(f, t, vol, out) {
    this.glide(f * 1.25, f, t, 0.07, vol, out);
    this.tone('sine', f * 2.6, t, 0.03, vol * 0.2, 0.003, out);
    this.hiss(900, t, 0.03, vol * 0.5, out);
  }
  /** Leaves or cloth: a few soft grains rather than one long hiss. */
  rustle(t, vol, out, n = 4, f = 1500) {
    for (let i = 0; i < n; i++)
      this.hiss(
        f * (0.75 + Math.random() * 0.5),
        t + i * 0.045 + Math.random() * 0.015,
        0.07,
        vol * (0.6 + Math.random() * 0.4),
        out,
      );
  }
  /** Silences the notes the last tune still had waiting. */
  newTune() {
    const old = this.music,
      t = this.c.currentTime;
    old.gain.cancelScheduledValues(t);
    old.gain.setTargetAtTime(0, t, 0.05);
    setTimeout(() => old.disconnect(), 400);
    this.music = this.c.createGain();
    this.music.connect(this.duck);
  }
  /** Works out one more take of a sound. It takes a few milliseconds, so this is done ahead, one at a time. */
  prepare(id) {
    const sr = DOG_BARKS[id] ? 32000 : 22050,
      d = even(MADE[id](sr), sr),
      buf = this.c.createBuffer(1, d.length, sr);
    buf.copyToChannel(d, 0);
    (this.takes[id] ??= []).push(buf);
  }
  /** Plays any take but the last one, so that no two steps in a row are quite the same. */
  take(id, t, vol, out, vary = 0) {
    if (!this.takes[id]) this.prepare(id);
    const kept = this.takes[id],
      s = this.c.createBufferSource(),
      g = this.c.createGain(),
      [buf] = kept.splice(Math.floor(Math.random() * Math.max(1, kept.length - 1)), 1);
    kept.push(buf);
    s.buffer = buf;
    s.playbackRate.value = 1 + (Math.random() - 0.5) * vary;
    g.gain.value = vol;
    s.connect(g).connect(out);
    s.start(t);
  }
  /** A mallet note from the tune's own scale, so effects never clash with the music. */
  note(k, t, vol, out) {
    this.mallet(this.key + PENTA[k % 5] + 12 * Math.floor(k / 5), t, vol, out);
  }
  glide(from, to, t, len, vol, out, type = 'sine') {
    const o = this.tone(type, from, t, len, vol, 0.008, out, type === 'sine' ? 0 : 1300);
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len * 0.6);
  }
  hiss(freq, t, len, vol, out) {
    const c = this.c,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.noise;
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(freq * 0.55, t + len);
    f.Q.value = 0.6;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol * 2.2, t + 0.03);
    g.gain.setTargetAtTime(0, t + 0.03, len / 3.5);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random() * 3, len * 2);
  }
  /** A held reed: slow to speak, dark, with a little wobble that arrives late. */
  reed(m, t, len, vol, type, cut) {
    const c = this.c,
      o = c.createOscillator(),
      lp = c.createBiquadFilter(),
      g = c.createGain(),
      v = c.createOscillator(),
      d = c.createGain(),
      f = hz(m);
    o.type = type;
    o.frequency.value = f;
    lp.type = 'lowpass';
    lp.frequency.value = cut;
    lp.Q.value = 0.3;
    v.frequency.value = 4.8;
    d.gain.setValueAtTime(0, t);
    d.gain.linearRampToValueAtTime(f * 0.005, t + Math.min(0.5, len));
    v.connect(d).connect(o.frequency);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.05);
    g.gain.setTargetAtTime(vol * 0.7, t + 0.06, 0.3);
    g.gain.setTargetAtTime(0, t + len * 0.86, 0.07);
    o.connect(lp).connect(g).connect(this.music);
    for (const n of [o, v]) {
      n.start(t);
      n.stop(t + len + 0.5);
    }
  }
  lead(kind, m, t, len, vol) {
    if (kind === 'marimba') this.mallet(m, t, vol);
    if (kind === 'piano') this.felt(m, t, vol * 0.8);
    if (kind === 'guitar') {
      this.pluck(m, t, vol * 1.25, 1.6, 1500);
      this.pluck(m - 12, t, vol * 0.3, 1.2, 900);
    }
    if (kind === 'melodica') {
      this.reed(m, t, len, vol * 0.3, 'sawtooth', 1150);
      this.reed(m, t, len, vol * 0.3, 'triangle', 1500);
    }
    if (kind === 'whistle') {
      this.reed(m + 12, t, len, vol * 0.2, 'sine', 3000);
      this.mallet(m, t, vol * 0.6);
    }
    if (kind === 'chip') { this.tone('square', hz(m), t, Math.min(.5, len * 1.3), vol * .34, .006, this.music, 2600); this.mallet(m, t, vol * .7); }
    if (kind === 'twang') { this.pluck(m, t, vol * 1.3, .8, 3400); this.pluck(m + 12, t, vol * .35, .5, 3400); this.mallet(m, t, vol * .5); }
    if (kind === 'horn') { this.reed(m, t, len, vol * .34, 'sawtooth', 1700); this.reed(m - 12, t, len, vol * .16, 'square', 800); this.mallet(m, t, vol * .45); }
    if (kind === 'bell') {
      this.tone('sine', hz(m), t, 1.5, vol * 0.75, 0.03, this.music);
      this.tone('sine', hz(m + 12), t, 0.7, vol * 0.16, 0.02, this.music);
    }
  }
  /** The next bar of a page's music. Returns how long it lasts. */
  bar(scene, at, t) {
    const { tune, n, seconds } = turn(scene, at);
    this.key = tune.key;
    this.music.gain.setValueAtTime(tune.level, t);
    playBar(this, tune, n, t);
    return seconds;
  }
}

const drip = (b, t, o, big, vol = 0.15) => {
  b.glide(300 / big, 760 / big, t, 0.16, vol, o);
  b.glide(480 / big, 1050 / big, t + 0.07, 0.1, vol / 3, o);
  b.hiss(900, t, 0.22 * big, vol * 0.7, o);
};
/* How loud effects are on a phone, next to a computer. Grass steps are raised on their own, as a small speaker nearly loses them. */
const PHONE = 0.75;
let lastBark;
/** The frog has two calls, a quick ribbit and a slow croak. */
const call = who => (who === 'frog' && Math.random() < 0.5 ? 'croak' : who);

/* Every effect: how much it matters, how long it lasts, a trim measured so that nothing jumps out above the rest, then what it plays. */
const FX = {
  bird: [
    0,
    0.7,
    0.43,
    (b, t, o) => {
      const f = 1350 + Math.random() * 350,
        n = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) b.glide(f * (1 + i * 0.05), f * 1.18, t + i * 0.16, 0.09, 0.1, o);
    },
  ],
  owl: [
    0,
    0.9,
    0.3,
    (b, t, o) => {
      b.glide(330, 300, t, 0.2, 0.1, o);
      b.glide(330, 285, t + 0.32, 0.4, 0.1, o);
    },
  ],
  voice: [1, 0.45, 1, (b, t, o, who) => b.take(call(who), t, 0.0148, o, 0.1)],
  step: [0, 0.1, 1, (b, t, o) => b.take('grass', t, coarse ? 0.0115 : 0.006, o, 0.3)],
  tap: [1, 0.08, 0.96, (b, t, o) => b.wood(430, t, 0.1, o)],
  hum: [1, 0.2, 0.44, (b, t, o, k = 0) => b.note(k, t, 0.1, o)],
  payout: [
    1,
    0.14,
    0.5,
    (b, t, o, k = 0) => {
      b.wood(520, t, 0.05, o);
      b.note(k, t, 0.07, o);
    },
  ],
  nibble: [
    1,
    0.16,
    1,
    (b, t, o) => {
      b.glide(420, 640, t, 0.07, 0.1, o);
      b.glide(560, 820, t + 0.07, 0.06, 0.06, o);
    },
  ],
  reel: [
    1,
    0.14,
    0.52,
    (b, t, o, k = 0) => {
      b.wood(400, t, 0.07, o);
      b.note(k, t, 0.06, o);
    },
  ],
  hop: [
    1,
    0.26,
    0.62,
    (b, t, o) => {
      b.glide(210, 400, t, 0.2, 0.1, o);
      b.rustle(t, 0.05, o, 3);
    },
  ],
  paddle: [0, 0.3, 1, (b, t, o) => b.take('paddle', t, 0.0125, o)],
  spout: [0, 2.1, 1, (b, t, o) => b.take('spout', t, 0.0085, o, 0.12)],
  wade: [1, 0.2, 1, (b, t, o) => b.take('wade', t, 0.008, o)],
  shake: [1, 0.7, 1, (b, t, o) => b.take('shake', t, 0.013, o)],
  skip: [1, 0.1, 1, (b, t, o) => b.glide(520, 760, t, 0.07, 0.1, o)],
  knock: [1, 0.16, 0.98, (b, t, o) => b.wood(210, t, 0.1, o)],
  bump: [1, 0.2, 0.97, (b, t, o) => b.wood(620, t, 0.1, o)],
  grab: [1, 0.2, 0.54, (b, t, o) => b.note(3, t, 0.1, o)],
  twinkle: [
    1,
    0.22,
    0.46,
    (b, t, o) => {
      b.note(5, t, 0.1, o);
      b.note(7, t + 0.08, 0.07, o);
    },
  ],
  note: [2, 0.3, 0.64, (b, t, o, k = 0) => b.note(k, t, 0.1, o)],
  splash: [2, 0.3, 0.61, (b, t, o, big = 1.2) => drip(b, t, o, big)],
  swing: [
    2,
    0.32,
    1.33,
    (b, t, o) => {
      b.rustle(t, 0.1, o, 5, 1300);
      b.glide(240, 460, t, 0.24, 0.06, o);
    },
  ],
  strike: [
    3,
    0.3,
    0.63,
    (b, t, o) => {
      b.glide(300, 900, t, 0.12, 0.1, o, 'triangle');
      b.hiss(1300, t, 0.18, 0.08, o);
      b.note(4, t + 0.05, 0.1, o);
    },
  ],
  leap: [
    2,
    0.5,
    0.68,
    (b, t, o) => {
      b.hiss(800, t, 0.35, 0.12, o);
      b.glide(220, 620, t, 0.4, 0.1, o);
    },
  ],
  spook: [
    2,
    0.34,
    0.8,
    (b, t, o) => {
      for (let i = 0; i < 3; i++) {
        b.glide(560 - i * 90, 340 - i * 50, t + i * 0.09, 0.09, 0.1, o);
        b.hiss(900, t + i * 0.09, 0.07, 0.05, o);
      }
    },
  ],
  miss: [
    2,
    0.5,
    0.47,
    (b, t, o) => {
      b.note(3, t, 0.1, o);
      b.note(1, t + 0.2, 0.1, o);
    },
  ],
  arrive: [
    2,
    0.4,
    0.78,
    (b, t, o) => {
      for (let i = 0; i < 3; i++) b.glide(300 + i * 110, 520 + i * 160, t + i * 0.1, 0.1, 0.1, o);
    },
  ],
  bark: [
    2,
    0.6,
    1,
    (b, t, o, says = ['woof', 'arf', 'ruff']) => {
      const left = says.filter(k => k !== lastBark);
      lastBark = left[Math.floor(Math.random() * left.length)];
      b.take(lastBark, t, 0.026, o, 0.08);
    },
  ],
  wake: [2, 0.9, 1, (b, t, o) => b.take('nap', t, 0.023, o)],
  fling: [
    2,
    0.34,
    0.79,
    (b, t, o) => {
      b.glide(280, 560, t, 0.28, 0.1, o);
      b.rustle(t, 0.03, o, 3);
    },
  ],
  bite: [
    3,
    0.45,
    0.57,
    (b, t, o) => {
      drip(b, t, o, 1.1, 0.06);
      b.note(5, t + 0.04, 0.1, o);
      b.note(7, t + 0.16, 0.1, o);
    },
  ],
  catch: [
    3,
    0.8,
    0.53,
    (b, t, o, fresh) => (fresh ? [0, 2, 4, 5, 7] : [0, 2, 5]).forEach((k, i) => b.note(k, t + i * 0.1, 0.1, o)),
  ],
  /* A quick run up the scale, a warm chord to land on, then a few high sparkles falling away. */
  golden: [
    4,
    2.2,
    0.58,
    (b, t, o) => {
      [0, 2, 4, 5, 7, 9].forEach((k, i) => b.note(k, t + i * 0.075, 0.07 + i * 0.006, o));
      [0, 5, 7, 9].forEach(k => b.note(k, t + 0.56, 0.045, o));
      [14, 12, 13, 10, 12].forEach((k, i) => b.note(k, t + 0.86 + i * 0.13, 0.045 - i * 0.006, o));
    },
  ],
  home: [
    3,
    1.1,
    1,
    (b, t, o, [step, who] = [0, 'cloud']) => {
      [0, 2, 3].forEach((k, i) => b.note((step % 4) + k, t + i * 0.1, 0.054, o));
      b.take(call(who), t + 0.4, 0.0148, o, 0.1);
    },
  ],
  /* A ship's bell, rung twice. */
  aboard: [
    4,
    1.3,
    0.3,
    (b, t, o) => {
      for (const [at, v] of [
        [t, 0.16],
        [t + 0.24, 0.2],
      ])
        for (const [f, k, len] of [
          [660, 1, 1.1],
          [1322, 0.45, 0.8],
          [1980, 0.22, 0.5],
          [2790, 0.12, 0.3],
        ])
          b.tone('sine', f, at, len, v * k, 0.003, o);
    },
  ],
  finale: [
    4,
    1.5,
    0.58,
    (b, t, o) => {
      [0, 2, 4, 5, 7].forEach((k, i) => b.note(k, t + i * 0.13, 0.1, o));
      [5, 7, 9].forEach(k => b.note(k, t + 0.8, 0.06, o));
    },
  ],
};

export const sound = {
  on: store.get('localStorage', 'pib-sound', true),
  ctx: null,
  band: null,
  scene: 'home',
  day: { seed: 1, time: 'day', weather: 'clear' },
  /** Called by every page. The first one sets the sound up, and later ones only change the tune. */
  setup(scene, day) {
    const first = !this.setUp,
      was = this.scene;
    this.setUp = true;
    this.keep();
    this.scene = scene;
    this.day = day;
    if (!first) {
      if (this.ctx) this.tune(scene !== was);
      return;
    }
    document.addEventListener('click', e => {
      if (e.target.closest('button')) this.fx('tap');
    });
    for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
      addEventListener(e, o => this.start(o), { capture: true });
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      this.away = true;
      this.seen = null;
      document.hidden ? this.ctx.suspend() : this.on && this.ctx.resume();
    });
    // A phone that opens sound before the first touch can be left with it stuck, so there it always waits for one.
    if (!coarse && store.get('sessionStorage', 'pib-bars', null)) this.start();
    addEventListener('pageshow', e => {
      if (e.persisted && this.band) {
        this.away = true;
        this.seen = null;
        this.ctx.resume();
        this.band.master.gain.setTargetAtTime(this.loudness, this.ctx.currentTime, 0.3);
      }
    });
    addEventListener('pagehide', () => this.keep());
  },
  /** Remembers how far this page's tune has got. */
  keep() {
    if (this.ctx)
      store.set('sessionStorage', 'pib-bars', { ...store.get('sessionStorage', 'pib-bars', {}), [this.scene]: this.at });
  },
  /** An iPhone on silent mutes web audio unless the page says it is playing media, the way a video or music site does. */
  session() {
    try {
      const to = this.on ? 'playback' : 'auto';
      if (navigator.audioSession && navigator.audioSession.type !== to) navigator.audioSession.type = to;
    } catch {
      /* older Safari */
    }
  },
  /** True once the sound's own clock has stood still for a second and a half between touches: an iPhone can stop it for good, even while calling it running. */
  stuck() {
    const { currentTime: time } = this.ctx,
      at = performance.now();
    if (this.seen?.time !== time) {
      this.seen = { time, at };
      return false;
    }
    return at - this.seen.at > 1500;
  },
  /** Starts the sound, wakes it, or replaces it if it is stuck. A finger going down does not count as permission on an iPhone, only one lifting. */
  start(e) {
    if (!this.on || document.hidden) return;
    const allowed = e?.type !== 'pointerdown' || e.pointerType === 'mouse',
      old = this.ctx;
    this.session();
    if (old && !(allowed && this.stuck())) {
      if (old.state !== 'running') old.resume().catch(() => {});
      // Back from another app it can say it is running and be silent. Stopping and starting it brings it back.
      else if (allowed && this.away)
        old
          .suspend()
          .then(() => old.resume())
          .catch(() => {});
      if (allowed) this.away = false;
      return;
    }
    if (!allowed) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const kept = this.band;
    if (old) {
      this.keep();
      old.close().catch(() => {});
    }
    const c = (this.ctx = new Ctx()),
      band = (this.band = new Band(c));
    this.now = this.seen = null;
    this.away = false;
    if (kept) {
      band.takes = kept.takes;
      if (kept.c.sampleRate === c.sampleRate) band.strings = kept.strings;
    }
    // One silent sample, played during the touch itself, is what opens the speaker on an iPhone.
    const hush = c.createBufferSource();
    hush.buffer = c.createBuffer(1, 1, c.sampleRate);
    hush.connect(c.destination);
    hush.start();
    if (c.state !== 'running') c.resume().catch(() => {});
    // A phone's small speaker loses the bass of the tune but none of the effects, so they need to be softer there.
    if (coarse) band.fx.gain.value *= PHONE;
    band.master.gain.value = 0;
    this.tune(true);
    this.play();
    if (kept) return;
    setInterval(() => this.play(), 120);
    const bird = () => {
      if (this.on && !document.hidden && this.day.weather !== 'rain') this.fx(this.day.time === 'night' ? 'owl' : 'bird');
      setTimeout(bird, 7000 + Math.random() * 11000);
    };
    setTimeout(bird, 4000);
  },
  /** Fades the sound in, with this page's tune if it is not the one already playing. */
  tune(fresh) {
    const c = this.ctx,
      band = this.band;
    band.master.gain.cancelScheduledValues(c.currentTime);
    band.master.gain.setTargetAtTime(this.loudness, c.currentTime, 0.5);
    if (!fresh) return;
    band.newTune();
    this.at = store.get('sessionStorage', 'pib-bars', {})?.[this.scene] ?? opening(this.scene, this.day.seed);
    this.next = c.currentTime + 0.25;
    if (this.scene === 'home' && !band.takes.spout) setTimeout(() => band.prepare('spout'), 900);
    if (this.scene === 'hill' && !band.takes.grass)
      ['grass', ...Object.keys(WET)]
        .flatMap(id => [id, id, id, id])
        .concat(Object.keys(DOG_BARKS), Object.keys(HERD_CALLS))
        .forEach((id, i) => setTimeout(() => band.prepare(id), 300 + i * 60));
  },
  /** Switches to another tune, from its start, while the page stays. */
  change(scene) { if (scene === this.scene) return; this.keep(); this.scene = scene; if (!this.ctx) return; this.tune(true); this.at = 0; },
  play() {
    const c = this.ctx;
    if (!this.on || c.state !== 'running') return;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.1;
    while (this.next < c.currentTime + 0.9) this.next += this.band.bar(this.scene, this.at++, this.next);
  },
  toggle() {
    this.on = !this.on;
    store.set('localStorage', 'pib-sound', this.on);
    this.session();
    this.start();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.band.master.gain.setTargetAtTime(this.loudness, t, 0.12);
    this.band.through.gain.setTargetAtTime(this.on ? THROUGH : 0, t, 0.03);
  },
  leave() {
    if (this.ctx) this.band.master.gain.setTargetAtTime(0, this.ctx.currentTime + 0.1, 0.12);
  },
  get loudness() {
    return this.on ? 1.45 : 0;
  },
  get ready() {
    return this.ctx && this.on;
  },
  /** Plays one effect. Only one sounds at a time: a more important one fades out whatever is playing, a less important one waits for another day. */
  fx(name, arg) {
    buzz(name);
    if (!this.ready) return;
    const [rank, len, trim, make] = FX[name],
      c = this.ctx,
      b = this.band,
      now = this.now,
      t = c.currentTime;
    const busy = now && t < now.end;
    if (busy && (rank < now.rank || (name === now.name && t - now.at < 0.06))) return;
    if (now) {
      now.out.gain.cancelScheduledValues(t);
      now.out.gain.setTargetAtTime(0, t, busy ? 0.03 : 0.06);
    }
    const out = c.createGain(),
      at = t + (busy ? 0.03 : 0);
    out.gain.value = trim;
    out.connect(name === 'aboard' ? b.through : b.fx);
    make(b, at, out, arg);
    this.now = { name, rank, at, end: at + len, out };
    // Small, frequent effects leave the music alone, or it would pump up and down.
    if (rank > 1)
      for (const [p, down, back] of [
        [b.duck.gain, 0.78, 1],
        [b.pocket.gain, -4, 0],
      ]) {
        p.cancelScheduledValues(t);
        p.setTargetAtTime(down, t, 0.07);
        p.setTargetAtTime(back, at + len, 0.5);
      }
  },
};
