import { rng, clamp, store } from './math.js';

const SCALE = [0, 2, 4, 5, 7, 9, 11], PENTA = [0, 2, 4, 7, 9];
const hz = m => 440 * 2 ** ((m - 69) / 12);
const degree = d => SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
const KEYS = { home: 65, lake: 65, hill: 67, stars: 60 }, PACE = { sunny: 96, rain: 80, night: 74 };
export const moodOf = (scene, day) => scene === 'stars' || day.time === 'night' || day.time === 'evening' ? 'night' : day.weather === 'rain' ? 'rain' : 'sunny';
/* Chord roots as scale steps, one bar each. The tune is played A A B A. */
const A = [0, 5, 1, 4, 2, 5, 3, 4], B = [3, 2, 1, 0, 3, 2, 1, 4];
const RHYTHMS = [[0, 1.6], [0, 1, 2.6], [1, 2], [0, 2], [.6, 2], [1, 2.6]];

/** Instruments and score on any audio context, so the same code can be rendered offline to check levels. */
export class Band {
  constructor(ctx, scene, seed, mood = 'sunny') {
    this.c = ctx; this.key = KEYS[scene] ?? KEYS.home; this.mood = mood; this.beat = 60 / PACE[mood]; this.strings = new Map();
    this.master = ctx.createGain(); const soft = ctx.createBiquadFilter(), glue = ctx.createDynamicsCompressor();
    soft.type = 'lowpass'; soft.frequency.value = 5200; soft.Q.value = .3; glue.threshold.value = -18; glue.knee.value = 12; glue.ratio.value = 2; glue.attack.value = .01; glue.release.value = .25;
    this.master.connect(soft).connect(glue).connect(ctx.destination);
    this.music = ctx.createGain(); this.level = { sunny: .2, rain: .18, night: .22 }[mood]; this.music.gain.value = this.level; const pocket = this.pocket = ctx.createBiquadFilter(); pocket.type = 'peaking'; pocket.frequency.value = 2200; pocket.Q.value = .7; this.music.connect(pocket).connect(this.master); this.fx = ctx.createGain(); this.fx.gain.value = .9; this.fx.connect(this.master);
    /* One small wooden room for everything, so the effects sound like they are in the same place as the band. */
    const room = ctx.createConvolver(), early = ctx.createDelay(.1), n = Math.floor(ctx.sampleRate * .6), buf = ctx.createBuffer(2, n, ctx.sampleRate); early.delayTime.value = .014;
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let s = 0; for (let i = 0; i < n; i++) { s += ((Math.random() * 2 - 1) - s) * .3; d[i] = s * Math.min(1, i / 200) * (1 - i / n) ** 4; } }
    room.buffer = buf; this.wet = ctx.createGain(); this.wet.gain.value = .22; this.wet.connect(early).connect(room).connect(this.master);
    pocket.connect(this.wet); const send = ctx.createGain(); send.gain.value = 1.2; this.fx.connect(send).connect(this.wet);
    const len = ctx.sampleRate * 5, d = (this.noise = ctx.createBuffer(1, len, ctx.sampleRate)).getChannelData(0); let s = 0;
    for (let i = 0; i < len; i++) { s = (s + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = s * 3.4 * Math.min(1, i / 9000, (len - i) / 9000); }
    this.compose(rng(seed * 13 + scene.length * 7));
  }
  compose(r) {
    const phrase = roots => { let last = 9; const bars = []; const motif = [r.pick(RHYTHMS), r.pick(RHYTHMS)];
      roots.forEach((root, i) => {
        if (i % 4 === 3) { const to = [root, root + 2, root + 4, root + 7].sort((p, q) => Math.abs(p - last) - Math.abs(q - last))[0]; last = clamp(to, 6, 14); bars.push([[0, last]]); return; }
        bars.push(motif[i % 2].map((b, j) => { if (j === 0) { const near = [root, root + 2, root + 4, root + 7, root + 9].sort((p, q) => Math.abs(p - last) - Math.abs(q - last)); last = near[r() < .65 ? 0 : 1]; } else last += r.pick([-1, 1, 1, -1, 2, -2]); last = clamp(last, 6, 14); return [b, last]; }));
      }); return bars; };
    const a = phrase(A), b = phrase(B); this.song = [[A, a], [A, a], [B, b], [A, a]].flatMap(([roots, tune], s) => roots.map((root, i) => ({ root, tune: (s === 0 && i < 4) || i % 4 === 2 ? [] : tune[i] })));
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
  wood(f, t, vol, out) { this.glide(f * 1.25, f, t, .07, vol, out); this.tone('sine', f * 2.6, t, .03, vol * .2, .003, out); this.hiss(900, t, .03, vol * .5, out); }
  /** An animal's throat: a buzzy note through a soft filter, sliding from one pitch to another, with a wobble for bleats and buzzes. */
  throat(from, to, t, len, vol, out, cut = 900, wobble = 0, rate = 9) {
    const c = this.c, o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; lp.type = 'lowpass'; lp.Q.value = 1.1; lp.frequency.setValueAtTime(cut * .6, t); lp.frequency.linearRampToValueAtTime(cut, t + len * .3); lp.frequency.linearRampToValueAtTime(cut * .5, t + len);
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.04, len * .25)); g.gain.setValueAtTime(vol, t + len * .55); g.gain.linearRampToValueAtTime(0, t + len);
    if (wobble) { const l = c.createOscillator(), d = c.createGain(); l.frequency.value = rate; d.gain.value = wobble; l.connect(d).connect(o.frequency); l.start(t); l.stop(t + len); } o.connect(lp).connect(g).connect(out); o.start(t); o.stop(t + len + .02);
  }
  /** One bark: the voice jumps up and falls away while the mouth snaps open and shut. Its growl comes from a fast wobble and from overdriving the throat. */
  woof(t, top, len, vol, out, mouth = 1) {
    const c = this.c, v = c.createOscillator(), n = c.createBufferSource(), ng = c.createGain(), drive = c.createGain(), bite = c.createWaveShaper(), g = c.createGain(), rough = c.createOscillator(), rg = c.createGain();
    v.type = 'sawtooth'; v.frequency.setValueAtTime(top * .55, t); v.frequency.exponentialRampToValueAtTime(top, t + len * .22); v.frequency.exponentialRampToValueAtTime(top * .8, t + len * .55); v.frequency.exponentialRampToValueAtTime(top * .42, t + len);
    rough.type = 'triangle'; rough.frequency.value = 68 + Math.random() * 18; rg.gain.value = top * .11; rough.connect(rg).connect(v.frequency); n.buffer = this.noise; ng.gain.value = .4; drive.gain.value = 2.2; const curve = new Float32Array(257); for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i / 128 - 1) * 2.4); bite.curve = curve;
    v.connect(drive); n.connect(ng).connect(drive); drive.connect(bite);
    for (const [f, q, k] of [[480, 1.4, .5], [1050, 2, 1.7], [1850, 3, 1.5], [2900, 4, .7]]) { const p = c.createBiquadFilter(), pg = c.createGain(); p.type = 'bandpass'; p.Q.value = q; p.frequency.setValueAtTime(f * mouth * .6, t); p.frequency.exponentialRampToValueAtTime(f * mouth * 1.15, t + len * .3); p.frequency.exponentialRampToValueAtTime(f * mouth * .55, t + len); pg.gain.value = k; bite.connect(p).connect(pg).connect(g); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.setValueAtTime(vol, t + len * .35); g.gain.exponentialRampToValueAtTime(vol * .02, t + len); g.gain.linearRampToValueAtTime(0, t + len + .03); g.connect(out);
    for (const o of [v, rough]) { o.start(t); o.stop(t + len + .04); } n.start(t, Math.random() * 3, len + .04);
  }
  /** Leaves or cloth: a few soft grains rather than one long hiss. */
  rustle(t, vol, out, n = 4, f = 1500) { for (let i = 0; i < n; i++) this.hiss(f * (.75 + Math.random() * .5), t + i * .045 + Math.random() * .015, .07, vol * (.6 + Math.random() * .4), out); }
  /** Water moved by a paw: a soft wash, then a few air bubbles, each a tiny ping that rises as it reaches the top. */
  slosh(t, vol, out, n = 5, len = .16) {
    this.hiss(1500, t, len * .6, vol, out); this.hiss(620, t + len * .2, len, vol * .8, out);
    for (let i = 0; i < n; i++) { const f = 420 + Math.random() ** 2 * 900; this.glide(f, f * 1.25, t + .03 + Math.random() * len, .035 + 14 / f, vol * (.25 + Math.random() * .35), out); }
  }
  /** A mallet note from the tune's own scale, so effects never clash with the music. */
  note(k, t, vol, out) { this.mallet(this.key + PENTA[k % 5] + 12 * Math.floor(k / 5), t, vol, out); }
  glide(from, to, t, len, vol, out, type = 'sine') { const o = this.tone(type, from, t, len, vol, .008, out, type === 'sine' ? 0 : 1300); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len * .6); }
  hiss(freq, t, len, vol, out) {
    const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * .55, t + len); f.Q.value = .6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 2.2, t + .03); g.gain.setTargetAtTime(0, t + .03, len / 3.5); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 3, len * 2);
  }
  bar(i, t) {
    const { root, tune } = this.song[i % this.song.length], b = this.beat, { mood } = this, late = () => Math.random() * .014, soft = () => .8 + Math.random() * .3;
    const near = d => { let m = this.key + degree(d) - 12; while (m < 52) m += 12; while (m > 66) m -= 12; return m; }, ch = [2, 4, 6, 8].map(d => near(root + d)).sort((p, q) => p - q);
    const low = this.key + degree(root) - 24, R = low < 36 ? low + 12 : low > 47 ? low - 12 : low; this.bass(R, t, .3); if (mood !== 'rain') this.bass(R + (root === 6 ? 6 : 7), t + b * 2 + late(), .2);
    if (mood === 'rain') { ch.slice(0, 3).forEach((m, k) => this.felt(m, t + k * .03, .05 * soft())); this.felt(ch[3], t + b * 2.6, .035); }
    else if (mood === 'night') { for (const at of [1, 2.6]) ch.slice(0, 3).forEach((m, k) => this.pluck(m, t + b * at + k * .02 + late(), .07 * soft(), 1, 1100)); }
    else for (const [at, k] of [[0, 0], [1, 2], [1.6, 1], [2.6, 3], [3, 1], [3.6, 2]]) this.pluck(ch[k], t + b * at + late(), .12 * soft());
    if (mood !== 'rain') { this.brush(t + b, .018, .2); this.brush(t + b * 3, .018, .2); this.brush(t + b * 3.6, .009, .07); }
    tune.forEach(([at, d], k) => { const m = this.key + degree(d) - 12, when = t + b * at + late(), v = (k ? .12 : .15) * soft(); if (mood === 'sunny') this.mallet(m, when, v); else this.felt(m, when, v * .75); });
  }
}

const drip = (b, t, o, big, vol = .15) => { b.glide(300 / big, 760 / big, t, .16, vol, o); b.glide(480 / big, 1050 / big, t + .07, .1, vol / 3, o); b.hiss(900, t, .22 * big, vol * .7, o); };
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
  [.52, (b, t, o, p) => b.woof(t, 410 * p, .19, .1, o)],
  [.46, (b, t, o, p) => { b.woof(t, 430 * p, .15, .1, o); b.woof(t + .25, 395 * p, .18, .1, o); }],
  [.43, (b, t, o, p) => { b.throat(95 * p, 120 * p, t, .16, .05, o, 420, 14, 27); b.woof(t + .15, 400 * p, .2, .1, o, .95); }],
  [.47, (b, t, o, p) => { b.woof(t, 520 * p, .11, .1, o, 1.15); b.woof(t + .17, 540 * p, .11, .1, o, 1.15); b.woof(t + .36, 450 * p, .16, .1, o, 1.05); }],
  [.49, (b, t, o, p) => b.woof(t, 330 * p, .23, .1, o, .85)],
];
let lastBark = -1;
const say = (b, t, o, [trim, make]) => { const g = b.c.createGain(); g.gain.value = trim; g.connect(o); make(b, t, g, .94 + Math.random() * .12); };

/* Every effect: how much it matters, how long it lasts, a trim measured so that all of one rank sound equally loud, then what it plays. */
export const FX = {
  bird: [0, .7, 0.43, (b, t, o) => { const f = 1350 + Math.random() * 350, n = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) b.glide(f * (1 + i * .05), f * 1.18, t + i * .16, .09, .1, o); }],
  owl: [0, .9, 0.30, (b, t, o) => { b.glide(330, 300, t, .2, .1, o); b.glide(330, 285, t + .32, .4, .1, o); }],
  voice: [0, 0.8, 1, (b, t, o, who = 'cloud') => say(b, t, o, CALLS[who])],
  step: [0, .1, .24, (b, t, o) => { const f = 185 + Math.random() * 45; b.glide(f * 1.3, f, t, .09, .1, o); b.hiss(480, t, .07, .05, o); }],
  tap: [1, .08, 1.36, (b, t, o) => b.wood(430, t, .1, o)],
  hum: [1, .2, 0.56, (b, t, o, k = 0) => b.note(k, t, .1, o)],
  payout: [1, .14, 0.82, (b, t, o, k = 0) => { b.wood(520, t, .05, o); b.note(k, t, .07, o); }],
  nibble: [1, .16, 1.12, (b, t, o) => { b.glide(420, 640, t, .07, .1, o); b.glide(560, 820, t + .07, .06, .06, o); }],
  reel: [1, .14, 0.85, (b, t, o, k = 0) => { b.wood(400, t, .07, o); b.note(k, t, .06, o); }],
  hop: [1, .26, 0.85, (b, t, o) => { b.glide(210, 400, t, .2, .1, o); b.rustle(t, .05, o, 3); }],
  paddle: [0, .24, .42, (b, t, o) => b.slosh(t, .1, o)],
  wade: [2, .5, .85, (b, t, o) => { b.glide(210, 120, t, .12, .06, o); b.slosh(t, .1, o, 6, .22); b.slosh(t + .16, .06, o, 5, .24); }],
  shake: [1, .5, 1.3, (b, t, o) => { for (let i = 0; i < 6; i++) b.hiss(1500, t + i * .062, .05, .1 - i * .013, o); for (let i = 0; i < 5; i++) { const f = 800 + Math.random() * 600; b.glide(f, f * 1.2, t + .1 + i * .07, .04, .03, o); } }],
  skip: [1, .1, 1.40, (b, t, o) => b.glide(520, 760, t, .07, .1, o)],
  knock: [1, .16, 1.43, (b, t, o) => b.wood(210, t, .1, o)],
  bump: [1, .2, 1.32, (b, t, o) => b.wood(620, t, .1, o)],
  grab: [1, .2, 0.54, (b, t, o) => b.note(3, t, .1, o)],
  twinkle: [1, .22, 0.46, (b, t, o) => { b.note(5, t, .1, o); b.note(7, t + .08, .07, o); }],
  note: [2, .3, 1.11, (b, t, o, k = 0) => b.note(k, t, .1, o)],
  splash: [2, .3, 1.17, (b, t, o, big = 1.2) => drip(b, t, o, big)],
  swing: [2, .32, 2.14, (b, t, o) => { b.rustle(t, .1, o, 5, 1300); b.glide(240, 460, t, .24, .06, o); }],
  strike: [3, .3, 0.95, (b, t, o) => { b.glide(300, 900, t, .12, .1, o, 'triangle'); b.hiss(1300, t, .18, .08, o); b.note(4, t + .05, .1, o); }],
  leap: [2, .5, 1.10, (b, t, o) => { b.hiss(800, t, .35, .12, o); b.glide(220, 620, t, .4, .1, o); }],
  spook: [2, .34, 1.41, (b, t, o) => { for (let i = 0; i < 3; i++) { b.glide(560 - i * 90, 340 - i * 50, t + i * .09, .09, .1, o); b.hiss(900, t + i * .09, .07, .05, o); } }],
  miss: [2, .5, 0.82, (b, t, o) => { b.note(3, t, .1, o); b.note(1, t + .2, .1, o); }],
  arrive: [2, .4, 1.29, (b, t, o) => { for (let i = 0; i < 3; i++) b.glide(300 + i * 110, 520 + i * 160, t + i * .1, .1, .1, o); }],
  bark: [2, .6, 1, (b, t, o, which) => { if (which === undefined) do which = Math.floor(Math.random() * BARKS.length); while (which === lastBark); lastBark = which; say(b, t, o, BARKS[which]); }],
  wake: [2, .7, 0.45, (b, t, o) => CALLS.nap[1](b, t, o, 1)],
  fling: [2, .34, 1.43, (b, t, o) => { b.glide(280, 560, t, .28, .1, o); b.rustle(t, .03, o, 3); }],
  bite: [3, .45, 0.86, (b, t, o) => { drip(b, t, o, 1.1, .06); b.note(5, t + .04, .1, o); b.note(7, t + .16, .1, o); }],
  catch: [3, .8, 0.71, (b, t, o, fresh) => (fresh ? [0, 2, 4, 5, 7] : [0, 2, 5]).forEach((k, i) => b.note(k, t + i * .1, .1, o))],
  home: [3, 1.1, 1, (b, t, o, [step, who] = [0, 'cloud']) => { [0, 2, 3].forEach((k, i) => b.note(step % 4 + k, t + i * .1, .08, o)); say(b, t + .4, o, CALLS[who]); }],
  finale: [4, 1.5, 0.82, (b, t, o) => { [0, 2, 4, 5, 7].forEach((k, i) => b.note(k, t + i * .13, .1, o)); [5, 7, 9].forEach(k => b.note(k, t + .8, .06, o)); }],
};

export const sound = {
  on: store.get('localStorage', 'pib-sound', true), ctx: null, band: null, scene: 'home', day: { seed: 1, time: 'day', weather: 'clear' },
  setup(scene, day) {
    this.scene = scene; this.day = day;
    document.addEventListener('click', e => { if (e.target.closest('button')) this.fx('tap'); });
    for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, () => this.start(), { capture: true });
    document.addEventListener('visibilitychange', () => { if (this.ctx) document.hidden ? this.ctx.suspend() : this.on && this.ctx.resume(); });
    if (store.get('sessionStorage', 'pib-bar', null) !== null) this.start();
    addEventListener('pageshow', e => { if (e.persisted && this.band) { this.ctx.resume(); this.band.master.gain.setTargetAtTime(this.on ? 1.45 : 0, this.ctx.currentTime, .3); } });
    addEventListener('pagehide', () => { if (this.ctx) store.set('sessionStorage', 'pib-bar', this.at ?? 0); });
  },
  start() {
    if (!this.on) return;
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    const c = this.ctx = new Ctx(), band = this.band = new Band(c, this.scene, this.day.seed, moodOf(this.scene, this.day));
    band.master.gain.value = 0; band.master.gain.setTargetAtTime(1.45, c.currentTime, .5);
    this.at = (store.get('sessionStorage', 'pib-bar', -1) + 1) % 32; this.next = c.currentTime + .25;
    setInterval(() => this.play(), 120); this.play();
    const night = this.day.time === 'night'; const bird = () => { if (this.on && !document.hidden && this.day.weather !== 'rain') this.fx(night ? 'owl' : 'bird'); setTimeout(bird, 7000 + Math.random() * 11000); }; setTimeout(bird, 4000);
  },
  play() { const c = this.ctx; if (!this.on || c.state !== 'running') return; if (this.next < c.currentTime) this.next = c.currentTime + .1; while (this.next < c.currentTime + .9) { this.band.bar(this.at, this.next); this.next += this.band.beat * 4; this.at = (this.at + 1) % 32; } },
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
