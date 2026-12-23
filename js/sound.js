import { rng, clamp } from './math.js';

const SCALE = [0, 2, 4, 5, 7, 9, 11], PENTA = [0, 2, 4, 7, 9];
const hz = m => 440 * 2 ** ((m - 69) / 12);
const degree = d => SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
const TUNES = { home: [65, 74], lake: [65, 70], hill: [67, 82], stars: [60, 60] };
/* Chord roots as scale steps, one bar each. The tune is played A A B A. */
const A = [0, 5, 1, 4, 2, 5, 3, 4], B = [3, 2, 1, 0, 3, 2, 1, 4];
const RHYTHMS = [[0, 1.5, 2], [0, 1, 2.5], [.5, 1.5, 3], [0, 2], [0, .5, 1.5, 3], [1, 2, 2.5]];

/** Instruments and score on any audio context, so the same code can be rendered offline to check levels. */
export class Band {
  constructor(ctx, scene, seed) {
    this.c = ctx; const [key, bpm] = TUNES[scene] ?? TUNES.home; this.key = key; this.beat = 60 / bpm;
    this.master = ctx.createGain(); const soft = ctx.createBiquadFilter(), glue = ctx.createDynamicsCompressor();
    soft.type = 'lowpass'; soft.frequency.value = 6500; soft.Q.value = .3; glue.threshold.value = -16; glue.ratio.value = 4; glue.attack.value = .012; glue.release.value = .3;
    this.master.connect(soft).connect(glue).connect(ctx.destination);
    this.music = ctx.createGain(); this.level = .62; this.music.gain.value = this.level; this.music.connect(this.master); this.fx = ctx.createGain(); this.fx.gain.value = .9; this.fx.connect(this.master);
    const room = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 2.2), buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let s = 0; for (let i = 0; i < n; i++) { s += ((Math.random() * 2 - 1) - s) * .32; d[i] = s * Math.min(1, i / 500) * (1 - i / n) ** 3.2; } }
    room.buffer = buf; this.wet = ctx.createGain(); this.wet.gain.value = .3; this.wet.connect(room).connect(this.master);
    this.music.connect(this.wet); const send = ctx.createGain(); send.gain.value = .3; this.fx.connect(send).connect(this.wet);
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
    const a = phrase(A), b = phrase(B); this.song = [[A, a], [A, a], [B, b], [A, a]].flatMap(([roots, tune], s) => roots.map((root, i) => ({ root, tune: s === 0 && i < 4 ? [] : tune[i] })));
  }
  tone(type, f, t, len, vol, attack, out, cut) {
    const o = this.c.createOscillator(), g = this.c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setTargetAtTime(0, t + attack, len / 4.5);
    if (cut) { const lp = this.c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .4; lp.frequency.setValueAtTime(cut, t); lp.frequency.setTargetAtTime(cut * .35, t, len / 5); o.connect(lp).connect(g); } else o.connect(g);
    g.connect(out); o.start(t); o.stop(t + len * 1.5 + attack); return o;
  }
  mallet(m, t, vol, out = this.music) { const f = hz(m); this.tone('sine', f, t, 1.5, vol, .006, out); this.tone('sine', f * 2, t, .7, vol * .16, .006, out); this.tone('sine', f * 3.98, t, .16, vol * .13, .004, out); }
  pluck(m, t, vol) { this.tone('triangle', hz(m), t, 1.1, vol, .008, this.music, 1500); }
  keys(m, t, vol, len) { this.tone('sine', hz(m), t, len, vol, .05, this.music); this.tone('triangle', hz(m), t, len * .8, vol * .22, .05, this.music, 900); }
  bass(m, t, vol) { this.tone('sine', hz(m), t, 1.3, vol, .02, this.music); this.tone('triangle', hz(m), t, .8, vol * .3, .02, this.music, 420); }
  /** A mallet note from the tune's own scale, so effects never clash with the music. */
  note(k, t, vol, out) { this.mallet(this.key + 12 + PENTA[k % 5] + 12 * Math.floor(k / 5), t, vol, out); }
  glide(from, to, t, len, vol, out, type = 'sine') { const o = this.tone(type, from, t, len, vol, .008, out, type === 'sine' ? 0 : 1300); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len * .6); }
  hiss(freq, t, len, vol, out) {
    const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * .55, t + len); f.Q.value = .6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 2.2, t + .03); g.gain.setTargetAtTime(0, t + .03, len / 3.5); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 3, len * 2);
  }
  bar(i, t) {
    const { root, tune } = this.song[i % this.song.length], b = this.beat, near = d => { let m = this.key + degree(d) - 12; while (m < 55) m += 12; while (m > 66) m -= 12; return m; };
    const low = this.key + degree(root) - 24; const R = low < 38 ? low + 12 : low > 50 ? low - 12 : low; this.bass(R, t, .17); this.bass(R + (root === 6 ? 6 : 7), t + b * 2.5, .1);
    [2, 4, 6].forEach((d, k) => { this.keys(near(root + d), t + k * .018, .048, 3.2); });
    for (const at of [1, 2.5, 3.5]) [2, 4, 6].forEach((d, k) => { if (at !== 3.5 || k === 1) this.pluck(near(root + d), t + b * at + k * .012, at === 1 ? .05 : .036); });
    tune.forEach(([at, d], k) => this.mallet(this.key + degree(d), t + b * at + (Math.random() * .012), k ? .115 : .14));
  }
}

const drip = (b, t, o, big, vol = .15) => { b.glide(300 / big, 760 / big, t, .16, vol, o); b.glide(480 / big, 1050 / big, t + .07, .1, vol / 3, o); b.hiss(900, t, .22 * big, vol * .7, o); };
const talk = (b, t, o, pitch, n = 2 + Math.floor(Math.random() * 2)) => { for (let i = 0; i < n; i++) { const f = 330 * pitch * (1 + (Math.random() - .4) * .3); b.glide(f, f * (Math.random() < .5 ? 1.18 : .86), t + i * .115, .13, .1, o, 'triangle'); } };
/* Every effect: how much it matters, how long it lasts, a trim measured so that all of one rank sound equally loud, then what it plays. */
export const FX = {
  bird: [0, .7, 0.51, (b, t, o) => { const f = 2100 + Math.random() * 700, n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) b.glide(f * (1 + i * .05), f * 1.22, t + i * .15, .1, .1, o); }],
  cricket: [0, .9, 0.46, (b, t, o) => { for (let i = 0; i < 6; i++) b.glide(3300, 3350, t + (i % 3) * .07 + (i > 2 ? .6 : 0), .045, .1, o); }],
  voice: [0, .4, 0.81, (b, t, o, pitch = 1) => talk(b, t, o, pitch)],
  tap: [1, .08, 2.72, (b, t, o) => b.glide(620, 880, t, .07, .1, o)],
  hum: [1, .2, 0.66, (b, t, o, k = 0) => b.note(k, t, .1, o)],
  payout: [1, .14, 0.66, (b, t, o, k = 0) => { b.glide(900, 620, t, .04, .05, o, 'triangle'); b.note(k, t, .1, o); }],
  nibble: [1, .16, 2.24, (b, t, o) => { b.glide(420, 640, t, .07, .1, o); b.glide(560, 820, t + .07, .06, .06, o); }],
  reel: [1, .14, 0.65, (b, t, o, k = 0) => { b.glide(760, 480, t, .05, .07, o, 'triangle'); b.note(k, t, .1, o); }],
  hop: [1, .26, 1.80, (b, t, o) => b.glide(230, 520, t, .24, .1, o, 'triangle')],
  paddle: [1, .2, 3.85, (b, t, o) => b.hiss(800, t, .2, .1, o)],
  skip: [1, .1, 2.54, (b, t, o) => b.glide(980, 1250, t, .07, .1, o)],
  knock: [1, .16, 2.24, (b, t, o) => b.glide(210, 130, t, .16, .1, o, 'triangle')],
  bump: [1, .2, 0.57, (b, t, o) => b.note(7, t, .1, o)],
  grab: [1, .2, 0.70, (b, t, o) => b.note(3, t, .1, o)],
  twinkle: [1, .22, 0.41, (b, t, o) => { b.note(8, t, .1, o); b.note(10, t + .07, .07, o); }],
  note: [2, .3, 1.30, (b, t, o, k = 0) => b.note(k, t, .1, o)],
  splash: [2, .3, 2.32, (b, t, o, big = 1.2) => drip(b, t, o, big)],
  swing: [2, .32, 4.90, (b, t, o) => { b.hiss(1500, t, .3, .1, o); b.glide(300, 620, t, .26, .05, o); }],
  strike: [3, .3, 1.24, (b, t, o) => { b.glide(300, 900, t, .12, .1, o, 'triangle'); b.hiss(1300, t, .18, .08, o); b.note(4, t + .05, .1, o); }],
  leap: [2, .5, 2.07, (b, t, o) => { b.hiss(1100, t, .4, .14, o); b.glide(240, 820, t, .45, .1, o); }],
  spook: [2, .34, 2.75, (b, t, o) => { for (let i = 0; i < 3; i++) { b.glide(720 - i * 130, 420 - i * 70, t + i * .09, .09, .1, o); b.hiss(1200, t + i * .09, .07, .05, o); } }],
  miss: [2, .5, 1.10, (b, t, o) => { b.note(3, t, .1, o); b.note(1, t + .2, .1, o); }],
  arrive: [2, .4, 2.51, (b, t, o) => { for (let i = 0; i < 3; i++) b.glide(300 + i * 110, 520 + i * 160, t + i * .1, .1, .1, o); }],
  bark: [2, .3, 1.66, (b, t, o) => { for (const w of [0, .17]) { b.glide(430, 210, t + w, .13, .2, o, 'triangle'); b.glide(860, 380, t + w, .07, .05, o, 'triangle'); } b.hiss(700, t, .1, .09, o); }],
  wake: [2, .7, 2.00, (b, t, o, pitch = 1) => { b.glide(250 * pitch, 420 * pitch, t, .3, .1, o, 'triangle'); b.glide(420 * pitch, 200 * pitch, t + .24, .45, .1, o, 'triangle'); }],
  fling: [2, .34, 2.75, (b, t, o) => { b.glide(360, 760, t, .3, .1, o); b.hiss(1800, t, .2, .04, o); }],
  bite: [3, .45, 0.79, (b, t, o) => { drip(b, t, o, 1.1, .06); b.note(5, t + .04, .1, o); b.note(7, t + .16, .1, o); }],
  catch: [3, .8, 0.77, (b, t, o, fresh) => (fresh ? [0, 2, 4, 5, 7] : [0, 2, 5]).forEach((k, i) => b.note(k, t + i * .1, .1, o))],
  junk: [3, .7, 2.21, (b, t, o) => { b.glide(330, 294, t, .22, .1, o, 'triangle'); b.glide(247, 165, t + .24, .4, .1, o, 'triangle'); }],
  home: [3, .85, 0.80, (b, t, o, [step, pitch] = [0, 1]) => { [0, 2, 3].forEach((k, i) => b.note(step % 4 + k, t + i * .1, .1, o)); talk(b, t + .42, o, pitch, 3); }],
  finale: [4, 1.5, 0.75, (b, t, o) => { [0, 2, 4, 5, 7].forEach((k, i) => b.note(k, t + i * .13, .1, o)); [5, 7, 9].forEach(k => b.note(k, t + .8, .06, o)); }],
};

const saved = { get(a, k, f) { try { return JSON.parse(a.getItem(k)) ?? f; } catch { return f; } }, set(a, k, v) { try { a.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };

export const sound = {
  on: saved.get(localStorage, 'pib-sound', true), ctx: null, band: null, scene: 'home', day: { seed: 1, time: 'day', weather: 'clear' },
  setup(scene, day) {
    this.scene = scene; this.day = day;
    document.addEventListener('click', e => { if (e.target.closest('button')) this.fx('tap'); });
    for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => this.start(), { capture: true });
    document.addEventListener('visibilitychange', () => { if (this.ctx) document.hidden ? this.ctx.suspend() : this.on && this.ctx.resume(); });
    addEventListener('pagehide', () => { if (this.ctx) saved.set(sessionStorage, 'pib-bar', this.at ?? 0); });
  },
  start() {
    if (!this.on) return;
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    const c = this.ctx = new Ctx(), band = this.band = new Band(c, this.scene, this.day.seed);
    band.master.gain.value = 0; band.master.gain.setTargetAtTime(1.45, c.currentTime, .5);
    this.bed(this.scene === 'hill' ? 260 : 420, this.scene === 'hill' ? .05 : .1, .11); if (this.day.weather === 'rain') this.bed(2400, .22, .05, 'bandpass');
    this.at = (saved.get(sessionStorage, 'pib-bar', 0) + 1) % 32; this.next = c.currentTime + .25;
    setInterval(() => this.play(), 120); this.play();
    const night = this.day.time === 'night'; const bird = () => { if (this.on && !document.hidden && this.day.weather !== 'rain') this.fx(night ? 'cricket' : 'bird'); setTimeout(bird, 7000 + Math.random() * 11000); }; setTimeout(bird, 4000);
  },
  play() { const c = this.ctx; if (!this.on || c.state !== 'running') return; if (this.next < c.currentTime) this.next = c.currentTime + .1; while (this.next < c.currentTime + .9) { this.band.bar(this.at, this.next); this.next += this.band.beat * 4; this.at = (this.at + 1) % 32; } },
  bed(freq, vol, rate, type = 'lowpass') {
    const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    n.buffer = this.band.noise; n.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = .4; g.gain.value = vol; l.frequency.value = rate; lg.gain.value = vol * .45; l.connect(lg).connect(g.gain); l.start(); n.connect(f).connect(g).connect(this.band.master); n.start();
  },
  toggle() { this.on = !this.on; saved.set(localStorage, 'pib-sound', this.on); if (!this.ctx) return this.start(); if (this.on) this.ctx.resume(); this.band.master.gain.setTargetAtTime(this.on ? 1.45 : 0, this.ctx.currentTime, .12); },
  get ready() { return this.ctx && this.on; },
  /** Plays one effect. Only one sounds at a time: a more important one fades out whatever is playing, a less important one waits for another day. */
  fx(name, arg) {
    if (!this.ready) return;
    const [rank, len, trim, make] = FX[name], c = this.ctx, b = this.band, now = this.now, t = c.currentTime;
    const busy = now && t < now.end; if (busy && (rank < now.rank || (name === now.name && t - now.at < .06))) return;
    if (now) { now.out.gain.cancelScheduledValues(t); now.out.gain.setTargetAtTime(0, t, busy ? .012 : .05); }
    const out = c.createGain(), at = t + (busy ? .03 : 0); out.gain.value = trim; out.connect(b.fx); make(b, at, out, arg);
    this.now = { name, rank, at, end: at + len, out };
    if (rank > 1) { const m = b.music.gain; m.cancelScheduledValues(t); m.setTargetAtTime(b.level * .5, t, .04); m.setTargetAtTime(b.level, at + len, .25); }
  },
};
