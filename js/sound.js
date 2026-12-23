import { rng, store } from './math.js';

const PENTA = [0, 2, 4, 7, 9];
const hz = m => 440 * 2 ** ((m - 69) / 12);
const KEYS = { home: 65, lake: 65, hill: 67, stars: 60 }, PACE = { sunny: 96, rain: 80, night: 74 };
export const moodOf = (scene, day) => scene === 'stars' || day.time === 'night' || day.time === 'evening' ? 'night' : day.weather === 'rain' ? 'rain' : 'sunny';
/* Chords in half steps above the key: the bass note, then a guitar shape chosen so that each finger moves as little as possible. */
const I = [0, 4, 7, 11, 14], VI = [-3, 4, 7, 11, 12], II = [2, 5, 9, 12, 16], V = [-5, 5, 9, 12, 14], III = [4, 7, 11, 14, 16], IV = [5, 7, 9, 12, 16], IVm = [5, 7, 8, 12, 14];
/* Each bar of tune is [beat, half steps above the key]. Played verse, verse, middle, verse. */
const DAY = {
  verse: [[I, [0, 4], [1, 7], [1.5, 9], [2.5, 7]], [VI, [0, 4], [1.5, 2], [2, 0]], [II, [0, 2], [1, 5], [1.5, 7], [2.5, 5]], [V, [0, 2]], [I, [0, 4], [1, 7], [1.5, 9], [2.5, 12]], [III, [0, 11], [1.5, 7]], [IV, [0, 9], [1, 7], [2, 4]], [V, [0, 2], [2, 0]]],
  middle: [[IV, [0, 9], [1, 12], [2.5, 9]], [IVm, [0, 8], [1, 12], [2.5, 8]], [III, [0, 7], [1, 11], [2.5, 7]], [VI, [0, 4]], [II, [0, 5], [1, 9], [2.5, 5]], [V, [0, 2], [1, 5], [2.5, 2]], [I, [0, 4], [1.5, 2], [2, 0]], [I]],
};
const QUIET = {
  verse: [[I, [0, 7]], [IV, [1, 4], [2, 2]], [I, [0, 4]], [IV], [VI, [0, 9], [2, 7]], [III, [0, 4]], [IV, [0, 5], [1, 4], [2, 0]], [V, [0, 2]]],
  middle: [[II, [0, 5], [2, 9]], [III, [0, 7]], [IV, [0, 9], [2, 12]], [V, [0, 9], [2, 7]], [II, [0, 5], [2, 9]], [IVm, [0, 8], [2, 5]], [I, [0, 4]], [I]],
};
/* Real recordings, all public domain (CC0) from opengameart.org: "Dog barking mono" by Brandon Morris and "40 CC0 water / splash / slime SFX" by rubberduck. Cut, softened and levelled into one file; each entry is [start, length] in seconds. */
const CLIPS = {
  bark: [[.02, .3], [.36, .3], [.7, .32], [1.06, .36]],
  plop: [[1.46, .3], [1.8, .3], [2.14, .4], [2.58, .45]],
  splash: [[3.07, .6], [3.71, .7], [4.45, .9], [5.39, .95]],
  shake: [[6.38, .46]],
  bubble: [[6.88, .55], [7.47, .32]],
  lap: [[7.83, 1.1], [8.97, 1.4]],
  trickle: [[10.41, .75], [11.2, 1.1]],
};
let clips = null, loading = null;
export const loadClips = () => loading ??= fetch(new URL('../sounds.wav', import.meta.url)).then(r => r.arrayBuffer()).then(d => new Promise((ok, no) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100).decodeAudioData(d, ok, no))).then(b => { clips = b; }).catch(() => { loading = null; });
const lastClip = {};
/** Instruments and score on any audio context, so the same code can be rendered offline to check levels. */
export class Band {
  constructor(ctx, scene, mood = 'sunny') {
    this.c = ctx; this.key = KEYS[scene] ?? KEYS.home; this.mood = mood; this.beat = 60 / PACE[mood]; this.strings = new Map();
    this.master = ctx.createGain(); const soft = ctx.createBiquadFilter(), glue = ctx.createDynamicsCompressor();
    soft.type = 'lowpass'; soft.frequency.value = 5200; soft.Q.value = .3; glue.threshold.value = -18; glue.knee.value = 12; glue.ratio.value = 2; glue.attack.value = .01; glue.release.value = .25;
    this.master.connect(soft).connect(glue).connect(ctx.destination);
    this.music = ctx.createGain(); this.level = { sunny: .14, rain: .11, night: .135 }[mood]; this.music.gain.value = this.level; const pocket = this.pocket = ctx.createBiquadFilter(); pocket.type = 'peaking'; pocket.frequency.value = 2200; pocket.Q.value = .7; this.music.connect(pocket).connect(this.master); this.fx = ctx.createGain(); this.fx.gain.value = .9; this.fx.connect(this.master);
    /* One small wooden room for everything, so the effects sound like they are in the same place as the band. */
    const room = ctx.createConvolver(), early = ctx.createDelay(.1), n = Math.floor(ctx.sampleRate * .6), buf = ctx.createBuffer(2, n, ctx.sampleRate); early.delayTime.value = .014;
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let s = 0; for (let i = 0; i < n; i++) { s += ((Math.random() * 2 - 1) - s) * .3; d[i] = s * Math.min(1, i / 200) * (1 - i / n) ** 4; } }
    room.buffer = buf; this.wet = ctx.createGain(); this.wet.gain.value = .22; this.wet.connect(early).connect(room).connect(this.master);
    pocket.connect(this.wet); const send = ctx.createGain(); send.gain.value = 1.2; this.fx.connect(send).connect(this.wet);
    const len = ctx.sampleRate * 5, d = (this.noise = ctx.createBuffer(1, len, ctx.sampleRate)).getChannelData(0); let s = 0;
    for (let i = 0; i < len; i++) { s = (s + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = s * 3.4 * Math.min(1, i / 9000, (len - i) / 9000); }
    const { verse, middle } = mood === 'sunny' ? DAY : QUIET; this.song = [verse, verse, middle, verse].flat();
  }
  tone(type, f, t, len, vol, attack, out, cut) {
    const o = this.c.createOscillator(), g = this.c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setTargetAtTime(0, t + attack, len / 4.5);
    if (cut) { const lp = this.c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .4; lp.frequency.setValueAtTime(cut, t); lp.frequency.setTargetAtTime(cut * .35, t, len / 5); o.connect(lp).connect(g); } else o.connect(g);
    g.connect(out); o.start(t); o.stop(t + len * 1.5 + attack); return o;
  }
  /** A muted marimba bar: a round knock that is gone in under half a second. */
  mallet(m, t, vol, out = this.music) { const f = hz(m); this.tone('sine', f, t, .42, vol, .007, out); this.tone('triangle', f, t, .16, vol * .25, .007, out, 1200); this.tone('sine', f * 3.9, t, .05, vol * .07, .004, out); }
  felt(m, t, vol) { const f = hz(m); this.tone('sine', f, t, .95, vol, .014, this.music); this.tone('triangle', f, t, .6, vol * .45, .014, this.music, 1600); this.tone('sine', f * 2, t, .35, vol * .2, .012, this.music); }
  /** A plucked string, worked out once for each note: a burst of noise going round a loop that dulls it a little each time. */
  string(m, ring) {
    const id = m + ring; if (this.strings.has(id)) return this.strings.get(id);
    const sr = this.c.sampleRate, n = Math.floor(sr * ring * 1.1), buf = this.c.createBuffer(1, n, sr), d = buf.getChannelData(0), P = sr / hz(m) - .5, N = Math.floor(P), k = P - N, keep = 10 ** (-3 * P / (sr * ring)), r = rng(m * 31 + 7);
    let s = 0, sum = 0; for (let i = 0; i < N; i++) { s += (r() * 2 - 1 - s) * .35; d[i] = s; sum += s; } for (let i = 0; i < N; i++) d[i] -= sum / N;
    for (let i = N + 2; i < n; i++) { const a = d[i - N], b = d[i - N - 1], e = d[i - N - 2]; d[i] = keep * ((1 - k) * (a + b) + k * (b + e)) / 2; }
    let top = 0; for (const v of d) top = Math.max(top, Math.abs(v)); for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / 90) * Math.min(1, (n - i) / (n * .3)) / top;
    this.strings.set(id, buf); return buf;
  }
  pluck(m, t, vol, ring = 1.3, cut = 1500) { const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.string(m, ring); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = .3; g.gain.value = vol; s.connect(f).connect(g).connect(this.music); s.start(t); }
  bass(m, t, vol) { this.pluck(m, t, vol, .9, 420); this.tone('sine', hz(m), t, .8, vol * .55, .018, this.music); }
  brush(t, vol, len = .16) { this.hiss(2600, t, len, vol, this.music); }
  /** A knuckle on wood: the body of every click. */
  wood(f, t, vol, out) { f = this.tuned(f); this.glide(f * 1.25, f, t, .07, vol, out); this.tone('sine', f * 2.6, t, .03, vol * .2, .003, out); this.hiss(900, t, .03, vol * .5, out); }
  /** An animal's throat: a buzzy note through a soft filter, sliding from one pitch to another, with a wobble for bleats and buzzes. */
  throat(from, to, t, len, vol, out, cut = 900, wobble = 0, rate = 9) {
    const c = this.c, o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; lp.type = 'lowpass'; lp.Q.value = 1.1; lp.frequency.setValueAtTime(cut * .6, t); lp.frequency.linearRampToValueAtTime(cut, t + len * .3); lp.frequency.linearRampToValueAtTime(cut * .5, t + len);
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.04, len * .25)); g.gain.setValueAtTime(vol, t + len * .55); g.gain.linearRampToValueAtTime(0, t + len);
    if (wobble) { const l = c.createOscillator(), d = c.createGain(); l.frequency.value = rate; d.gain.value = wobble; l.connect(d).connect(o.frequency); l.start(t); l.stop(t + len); } o.connect(lp).connect(g).connect(out); o.start(t); o.stop(t + len + .02);
  }
  /** One bubble: a tiny sine that rises as it shrinks. Every water sound is made of these. */
  bubble(f, t, vol, out, len = .06) { f = this.tuned(f); const o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + len * 1.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.setTargetAtTime(0, t + .004, len / 2.6); o.connect(g).connect(out); o.start(t); o.stop(t + len * 2.4); }
  /** Moving water: a soft wash with a scatter of bubbles in it, big ones first. */
  slosh(t, len, vol, out, n = 6, f = 420) { this.hiss(f * 1.7, t, len, vol * .55, out); for (let i = 0; i < n; i++) { const k = i / n; this.bubble(f * (.7 + k * 1.5 + Math.random() * .6), t + .015 + k * len * .9 + Math.random() * .03, vol * (.75 - k * .5), out, .075 - k * .035); } }
  /** One recording from a group, never the same one twice in a row, a touch higher or lower each time. */
  clip(group, t, vol, out, rate = 1) {
    if (!clips) return; const list = CLIPS[group]; let i; do i = Math.floor(Math.random() * list.length); while (list.length > 1 && i === lastClip[group]); lastClip[group] = i;
    const s = this.c.createBufferSource(), g = this.c.createGain(), [at, len] = list[i]; s.buffer = clips; s.playbackRate.value = rate * (.96 + Math.random() * .08); g.gain.value = vol; s.connect(g).connect(out); s.start(t, at, len);
  }
  /** The nearest note of the tune's scale, so knocks and bubbles hum along with the band. */
  tuned(f) { const m = 69 + 12 * Math.log2(f / 440) - this.key, o = Math.floor(m / 12) * 12; return hz(this.key + o + [...PENTA, 12].reduce((a, b) => Math.abs(b + o - m) < Math.abs(a + o - m) ? b : a)); }
  /** Leaves or cloth: a few soft grains rather than one long hiss. */
  rustle(t, vol, out, n = 4, f = 1500) { for (let i = 0; i < n; i++) this.hiss(f * (.75 + Math.random() * .5), t + i * .045 + Math.random() * .015, .07, vol * (.6 + Math.random() * .4), out); }
  /** A mallet note from the tune's own scale, so effects never clash with the music. */
  note(k, t, vol, out) { this.mallet(this.key + PENTA[k % 5] + 12 * Math.floor(k / 5), t, vol, out); }
  glide(from, to, t, len, vol, out, type = 'sine') { const o = this.tone(type, from, t, len, vol, .008, out, type === 'sine' ? 0 : 1300); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len * .6); }
  hiss(freq, t, len, vol, out) {
    const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * .55, t + len); f.Q.value = .6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 2.2, t + .03); g.gain.setTargetAtTime(0, t + .03, len / 3.5); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 3, len * 2);
  }
  /** A breath of warm air under the guitar: fades in and out, so it never rings. */
  pad(notes, t, len, vol) {
    const c = this.c, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = .3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .35); g.gain.setValueAtTime(vol, t + len * .7); g.gain.linearRampToValueAtTime(0, t + len * 1.15); f.connect(g).connect(this.music);
    for (const m of notes) for (const off of [-4, 4]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = off; o.connect(f); o.start(t); o.stop(t + len * 1.2); }
  }
  bar(i, t) {
    const [chord, ...tune] = this.song[i % 32], b = this.beat, { mood, key } = this, late = () => Math.random() * .012, soft = () => .85 + Math.random() * .25, [root, ...shape] = chord, ch = shape.map(k => key - 12 + k), low = key - 24 + root, solo = i % 64 >= 48, swing = x => x + (x % 1 === .5 ? .08 : 0);
    this.bass(low < 38 ? low + 12 : low, t, .28); this.pad(ch.slice(0, 3), t, b * 4, mood === 'sunny' ? .028 : .04);
    if (mood === 'sunny') {
      for (const [at, k] of [[0, 0], [.5, 1], [1, 2], [1.5, 3], [2.5, 1], [3, 2], [3.5, 1]]) this.pluck(ch[k], t + b * swing(at) + late(), (at % 1 ? .085 : .11) * soft());
      this.bass(low + (root > 3 ? -5 : 7), t + b * 2 + late(), .17); this.brush(t + b, .016, .2); this.brush(t + b * 3, .016, .2); this.brush(t + b * 3.58, .007, .07);
    } else for (const [at, k] of mood === 'rain' ? [[0, 0], [1, 1], [2, 2], [3, 1]] : [[0, 0], [.5, 1], [1, 2], [2, 3], [3, 1]]) mood === 'rain' ? this.felt(ch[k], t + b * at + late(), .04 * soft()) : this.pluck(ch[k], t + b * at + late(), .085 * soft(), 1.3, 1100);
    if (i % 32 < 4) return;
    for (const [at, k] of tune) { const when = t + b * swing(at) + late(), v = (at ? .1 : .12) * soft(); if (solo && mood === 'sunny') this.pluck(key + k, when, v * 1.5, 1.2, 1900); else { this.felt(key + k, when, v * (mood === 'sunny' ? .45 : .8)); if (mood === 'sunny') this.mallet(key + k, when, v * .8); } }
  }
}

/* A recorded splash over one tuned bubble, which ties it to the music. */
const plunge = (b, t, o, big) => { b.bubble(250 / big, t, .07, o, .12); b.clip(big > 1.1 ? 'splash' : 'plop', t, .6, o, 1.15 / big); };
/* What each animal says, with a measured trim. `p` nudges the pitch so no two calls are quite the same. */
export const CALLS = {
  mayor: [0.29, (b, t, o, p) => { b.throat(215 * p, 265 * p, t, .28, .1, o, 600); b.throat(265 * p, 225 * p, t + .27, .3, .1, o, 600); }],
  gerald: [0.31, (b, t, o, p) => { b.throat(350 * p, 300 * p, t, .15, .1, o, 1300); b.throat(370 * p, 290 * p, t + .21, .2, .1, o, 1300); }],
  nope: [0.28, (b, t, o, p) => b.throat(345 * p, 305 * p, t, .5, .1, o, 1200, 22, 11)],
  cloud: [0.28, (b, t, o, p) => b.throat(275 * p, 240 * p, t, .6, .1, o, 1000, 15, 7.5)],
  nap: [0.29, (b, t, o, p) => { b.throat(230 * p, 300 * p, t, .25, .1, o, 600); b.throat(300 * p, 180 * p, t + .25, .4, .1, o, 500); }],
  sprint: [0.67, (b, t, o, p) => { for (const w of [0, .13, .34]) b.wood(300 * p, t + w, .1, o); }],
  capybara: [0.57, (b, t, o, p) => { for (let i = 0; i < 4; i++) b.glide(420 * p, 520 * p, t + i * .085, .06, .1, o, 'triangle'); }],
  cow: [0.28, (b, t, o, p) => { b.throat(135 * p, 175 * p, t, .3, .1, o, 520); b.throat(175 * p, 125 * p, t + .29, .5, .1, o, 460); }],
  penguin: [0.35, (b, t, o, p) => { b.throat(300 * p, 410 * p, t, .11, .1, o, 1200); b.throat(330 * p, 450 * p, t + .15, .15, .1, o, 1200); }],
  bee: [0.29, (b, t, o, p) => { b.throat(185 * p, 220 * p, t, .28, .1, o, 700, 12, 27); b.throat(220 * p, 175 * p, t + .27, .32, .1, o, 700, 12, 27); }],
  frog: [0.40, (b, t, o, p) => { for (const [w, n, f] of [[0, 3, 165], [.17, 5, 215]]) for (let i = 0; i < n; i++) b.throat(f * p, f * 1.12 * p, t + w + i * .03, .028, .1, o, 1000); }],
  hedgehog: [1.16, (b, t, o, p) => { for (const w of [0, .11, .2, .42]) b.hiss(1300 * p, t + w, .05, .1, o); b.glide(620 * p, 760 * p, t + .52, .08, .05, o); }],
  pig: [0.32, (b, t, o, p) => { b.throat(190 * p, 300 * p, t, .12, .1, o, 900, 14, 32); b.throat(230 * p, 150 * p, t + .15, .18, .1, o, 800, 14, 32); }],
};
export const BARKS = [
  [0.71, (b, t, o, p) => b.clip('bark', t, .5, o, p)],
  [0.63, (b, t, o, p) => { b.clip('bark', t, .5, o, p); b.clip('bark', t + .33, .45, o, p * .97); }],
  [0.58, (b, t, o, p) => { b.clip('bark', t, .4, o, p * 1.1); b.clip('bark', t + .25, .42, o, p * 1.12); b.clip('bark', t + .56, .5, o, p * 1.04); }],
  [0.65, (b, t, o, p) => b.clip('bark', t, .5, o, p * .87)],
];
let lastBark = -1;
const say = (b, t, o, [trim, make]) => { const g = b.c.createGain(); g.gain.value = trim; g.connect(o); make(b, t, g, .94 + Math.random() * .12); };

/* Every effect: how much it matters, how long it lasts, a trim measured so that all of one rank sound equally loud, then what it plays. */
export const FX = {
  bird: [0, .7, 0.43, (b, t, o) => { const f = 1350 + Math.random() * 350, n = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) b.glide(f * (1 + i * .05), f * 1.18, t + i * .16, .09, .1, o); }],
  owl: [0, .9, 0.30, (b, t, o) => { b.glide(330, 300, t, .2, .1, o); b.glide(330, 285, t + .32, .4, .1, o); }],
  voice: [0, 0.8, 1, (b, t, o, who = 'cloud') => say(b, t, o, CALLS[who])],
  step: [0, .09, 1.74, (b, t, o) => b.hiss(650, t, .06, .1, o)],
  lap: [0, 1.3, 0.38, (b, t, o) => b.clip('lap', t, .3, o)],
  plip: [0, 0.5, 0.45, (b, t, o) => b.clip(Math.random() < .5 ? 'bubble' : 'plop', t, .3, o, .9 + Math.random() * .2)],
  bubbles: [0, 1, 0.43, (b, t, o) => b.clip('trickle', t, .3, o)],
  wade: [2, 0.8, 0.62, (b, t, o) => plunge(b, t, o, 1.3)],
  shake: [1, 0.45, 0.41, (b, t, o) => b.clip('shake', t, .4, o)],
  tap: [1, .08, 1.36, (b, t, o) => b.wood(430, t, .1, o)],
  hum: [1, .2, 0.56, (b, t, o, k = 0) => b.note(k, t, .1, o)],
  payout: [1, .14, 0.82, (b, t, o, k = 0) => { b.wood(520, t, .05, o); b.note(k, t, .07, o); }],
  nibble: [1, 0.35, 0.51, (b, t, o) => b.clip('bubble', t, .4, o, 1.2)],
  reel: [1, 0.2, 0.79, (b, t, o, k = 0) => { b.wood(400, t, .05, o); b.clip('plop', t, .2, o, 1.1); b.note(k, t, .045, o); }],
  hop: [1, .26, 0.85, (b, t, o) => { b.glide(210, 400, t, .2, .1, o); b.rustle(t, .05, o, 3); }],
  paddle: [0, 0.25, 0.69, (b, t, o) => b.clip('plop', t, .3, o, .95 + Math.random() * .2)],
  skip: [1, 0.2, 0.65, (b, t, o) => b.clip('plop', t, .4, o, 1.25)],
  knock: [1, .16, 1.43, (b, t, o) => b.wood(210, t, .1, o)],
  bump: [1, .2, 1.32, (b, t, o) => b.wood(620, t, .1, o)],
  grab: [1, .2, 0.54, (b, t, o) => b.note(3, t, .1, o)],
  twinkle: [1, .22, 0.46, (b, t, o) => { b.note(5, t, .1, o); b.note(7, t + .08, .07, o); }],
  note: [2, .3, 1.11, (b, t, o, k = 0) => b.note(k, t, .1, o)],
  splash: [2, 0.6, 0.65, (b, t, o, big = 1.2) => plunge(b, t, o, big)],
  swing: [2, .32, 2.14, (b, t, o) => { b.rustle(t, .1, o, 5, 1300); b.glide(240, 460, t, .24, .06, o); }],
  strike: [3, 0.5, 0.74, (b, t, o) => { b.clip('splash', t, .5, o, 1.15); b.note(4, t + .05, .08, o); }],
  leap: [2, 0.7, 0.65, (b, t, o) => { b.clip('splash', t, .6, o, .85); b.glide(220, 520, t, .35, .04, o); }],
  spook: [2, 0.45, 0.88, (b, t, o) => { b.clip('plop', t, .4, o, 1.2); b.clip('plop', t + .11, .35, o, 1.3); b.clip('splash', t + .2, .3, o, 1.3); }],
  miss: [2, .5, 0.82, (b, t, o) => { b.note(3, t, .1, o); b.note(1, t + .2, .1, o); }],
  arrive: [2, .4, 1.29, (b, t, o) => { for (let i = 0; i < 3; i++) b.glide(300 + i * 110, 520 + i * 160, t + i * .1, .1, .1, o); }],
  bark: [2, 0.6, 1, (b, t, o, which) => { if (which === undefined) do which = Math.floor(Math.random() * BARKS.length); while (which === lastBark); lastBark = which; say(b, t, o, BARKS[which]); }],
  wake: [2, .7, 0.45, (b, t, o) => CALLS.nap[1](b, t, o, 1)],
  fling: [2, .34, 1.43, (b, t, o) => { b.glide(280, 560, t, .28, .1, o); b.rustle(t, .03, o, 3); }],
  bite: [3, .45, 0.78, (b, t, o) => { b.clip('plop', t, .35, o); b.note(5, t + .04, .1, o); b.note(7, t + .16, .1, o); }],
  catch: [3, .8, 0.71, (b, t, o, fresh) => (fresh ? [0, 2, 4, 5, 7] : [0, 2, 5]).forEach((k, i) => b.note(k, t + i * .1, .1, o))],
  home: [3, 1.1, 1, (b, t, o, [step, who] = [0, 'cloud']) => { [0, 2, 3].forEach((k, i) => b.note(step % 4 + k, t + i * .1, .08, o)); say(b, t + .4, o, CALLS[who]); }],
  finale: [4, 1.5, 0.82, (b, t, o) => { [0, 2, 4, 5, 7].forEach((k, i) => b.note(k, t + i * .13, .1, o)); [5, 7, 9].forEach(k => b.note(k, t + .8, .06, o)); }],
};

export const sound = {
  on: store.get('localStorage', 'pib-sound', true), ctx: null, band: null, scene: 'home', day: { seed: 1, time: 'day', weather: 'clear' },
  setup(scene, day) {
    this.scene = scene; this.day = day; if (this.on) loadClips();
    document.addEventListener('click', e => { if (e.target.closest('button')) this.fx('tap'); });
    for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, () => this.start(), { capture: true });
    document.addEventListener('visibilitychange', () => { if (this.ctx) document.hidden ? this.ctx.suspend() : this.on && this.ctx.resume(); });
    if (store.get('sessionStorage', 'pib-bar', null) !== null) this.start();
    addEventListener('pageshow', e => { if (e.persisted && this.band) { this.ctx.resume(); this.band.master.gain.setTargetAtTime(this.on ? 1.45 : 0, this.ctx.currentTime, .3); } });
    addEventListener('pagehide', () => { if (this.ctx) store.set('sessionStorage', 'pib-bar', this.at ?? 0); });
  },
  start() {
    if (!this.on) return; loadClips();
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    const c = this.ctx = new Ctx(), band = this.band = new Band(c, this.scene, moodOf(this.scene, this.day));
    band.master.gain.value = 0; band.master.gain.setTargetAtTime(1.45, c.currentTime, .5);
    this.bed(this.scene === 'hill' ? 260 : 380, this.scene === 'hill' ? .03 : .045, .11); if (this.day.weather === 'rain') this.bed(1500, .1, .05, 'bandpass');
    this.at = (store.get('sessionStorage', 'pib-bar', -1) + 1) % 64; this.next = c.currentTime + .25;
    setInterval(() => this.play(), 120); this.play();
    const night = this.day.time === 'night'; const bird = () => { if (this.on && !document.hidden && this.day.weather !== 'rain') this.fx(night ? 'owl' : 'bird'); setTimeout(bird, 7000 + Math.random() * 11000); }; setTimeout(bird, 4000);
    const water = () => { if (this.on && !document.hidden) this.fx(['lap', 'plip', 'bubbles', 'lap', 'plip'][Math.floor(Math.random() * 5)]); setTimeout(water, 2500 + Math.random() * 5000); }; if (this.scene !== 'hill') setTimeout(water, 2000);
  },
  play() { const c = this.ctx; if (!this.on || c.state !== 'running') return; if (this.next < c.currentTime) this.next = c.currentTime + .1; while (this.next < c.currentTime + .9) { this.band.bar(this.at, this.next); this.next += this.band.beat * 4; this.at = (this.at + 1) % 64; } },
  bed(freq, vol, rate, type = 'lowpass') {
    const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    n.buffer = this.band.noise; n.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = .4; g.gain.value = vol; l.frequency.value = rate; lg.gain.value = vol * .45; l.connect(lg).connect(g.gain); l.start(); n.connect(f).connect(g).connect(this.band.master); n.start();
  },
  toggle() { this.on = !this.on; store.set('localStorage', 'pib-sound', this.on); if (!this.ctx) return this.start(); if (this.on) this.ctx.resume(); this.band.master.gain.setTargetAtTime(this.on ? 1.45 : 0, this.ctx.currentTime, .12); },
  leave() { if (this.ctx) this.band.master.gain.setTargetAtTime(0, this.ctx.currentTime + .1, .12); },
  get ready() { return this.ctx && this.on; },
  /** Plays one effect. Only one sounds at a time: a more important one fades out whatever is playing, a less important one waits for another day. */
  fx(name, arg) {
    if (!this.ready) return;
    const [rank, len, trim, make] = FX[name], c = this.ctx, b = this.band, now = this.now, t = c.currentTime;
    const busy = now && t < now.end; if (busy && (rank < now.rank || (name === now.name && t - now.at < .06))) return;
    if (now) { now.out.gain.cancelScheduledValues(t); now.out.gain.setTargetAtTime(0, t, busy ? .012 : .05); }
    const out = c.createGain(), at = t + (busy ? .03 : 0); out.gain.value = trim; out.connect(b.fx); make(b, at, out, arg);
    this.now = { name, rank, at, end: at + len, out };
    if (rank) { const dip = rank > 1 ? .55 : .8; for (const [p, down, back] of [[b.music.gain, b.level * dip, b.level], [b.pocket.gain, rank > 1 ? -6 : -3, 0]]) { p.cancelScheduledValues(t); p.setTargetAtTime(down, t, .03); p.setTargetAtTime(back, at + len, .3); } }
  },
};
