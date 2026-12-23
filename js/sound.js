import { rng, clamp } from './math.js';

const SCALE = [0, 2, 4, 5, 7, 9, 11], PENTA = [0, 2, 4, 7, 9];
const hz = m => 440 * 2 ** ((m - 69) / 12);
const degree = d => SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
const TUNES = { home: [65, 74], lake: [65, 70], river: [62, 76], hill: [67, 82], stars: [60, 60] };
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
    this.music = ctx.createGain(); this.music.gain.value = .62; this.music.connect(this.master); this.fx = ctx.createGain(); this.fx.gain.value = .9; this.fx.connect(this.master);
    const room = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 2.2), buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let s = 0; for (let i = 0; i < n; i++) { s += ((Math.random() * 2 - 1) - s) * .32; d[i] = s * Math.min(1, i / 500) * (1 - i / n) ** 3.2; } }
    room.buffer = buf; this.wet = ctx.createGain(); this.wet.gain.value = .3; this.wet.connect(room).connect(this.master);
    this.music.connect(this.wet); const send = ctx.createGain(); send.gain.value = .5; this.fx.connect(send).connect(this.wet);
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
  bar(i, t) {
    const { root, tune } = this.song[i % this.song.length], b = this.beat, near = d => { let m = this.key + degree(d) - 12; while (m < 55) m += 12; while (m > 66) m -= 12; return m; };
    const low = this.key + degree(root) - 24; const R = low < 38 ? low + 12 : low > 50 ? low - 12 : low; this.bass(R, t, .17); this.bass(R + (root === 6 ? 6 : 7), t + b * 2.5, .1);
    [2, 4, 6].forEach((d, k) => { this.keys(near(root + d), t + k * .018, .048, 3.2); });
    for (const at of [1, 2.5, 3.5]) [2, 4, 6].forEach((d, k) => { if (at !== 3.5 || k === 1) this.pluck(near(root + d), t + b * at + k * .012, at === 1 ? .05 : .036); });
    tune.forEach(([at, d], k) => this.mallet(this.key + degree(d), t + b * at + (Math.random() * .012), k ? .115 : .14));
  }
}

const saved = { get(a, k, f) { try { return JSON.parse(a.getItem(k)) ?? f; } catch { return f; } }, set(a, k, v) { try { a.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };

export const sound = {
  on: saved.get(localStorage, 'pib-sound', true), ctx: null, band: null, scene: 'home', day: { seed: 1, time: 'day', weather: 'clear' },
  setup(scene, day) {
    this.scene = scene; this.day = day;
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
    const len = c.sampleRate * 5, buf = this.noise = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); let s = 0;
    for (let i = 0; i < len; i++) { s = (s + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = s * 3.4 * Math.min(1, i / 9000, (len - i) / 9000); }
    this.bed(this.scene === 'hill' ? 260 : 420, this.scene === 'hill' ? .05 : .1, .11); if (this.day.weather === 'rain') this.bed(2400, .22, .05, 'bandpass');
    this.at = (saved.get(sessionStorage, 'pib-bar', 0) + 1) % 32; this.next = c.currentTime + .25;
    setInterval(() => this.play(), 120); this.play();
    const night = this.day.time === 'night'; const bird = () => { if (this.on && !document.hidden && this.day.weather !== 'rain') night ? this.cricket() : this.chirp(); setTimeout(bird, 7000 + Math.random() * 11000); }; setTimeout(bird, 4000);
  },
  play() { const c = this.ctx; if (!this.on || c.state !== 'running') return; if (this.next < c.currentTime) this.next = c.currentTime + .1; while (this.next < c.currentTime + .9) { this.band.bar(this.at, this.next); this.next += this.band.beat * 4; this.at = (this.at + 1) % 32; } },
  bed(freq, vol, rate, type = 'lowpass') {
    const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    n.buffer = this.noise; n.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = .4; g.gain.value = vol; l.frequency.value = rate; lg.gain.value = vol * .45; l.connect(lg).connect(g.gain); l.start(); n.connect(f).connect(g).connect(this.band.master); n.start();
  },
  toggle() { this.on = !this.on; saved.set(localStorage, 'pib-sound', this.on); if (!this.ctx) return this.start(); if (this.on) this.ctx.resume(); this.band.master.gain.setTargetAtTime(this.on ? 1.45 : 0, this.ctx.currentTime, .12); },
  get ready() { return this.ctx && this.on; },
  /** One soft mallet note from the tune's own scale, so effects never clash with the music. */
  pick(i, vol = .12, wait = 0) { if (!this.ready) return; const k = Math.max(0, Math.round(i)); this.band.mallet(this.band.key + 12 + PENTA[k % 5] + 12 * Math.floor(k / 5), this.ctx.currentTime + wait, vol, this.band.fx); },
  chime(step = 0) { [0, 2, 3, 5].forEach((s, i) => this.pick(step % 4 + s, .1, i * .1)); },
  tick() { if (this.ready) { this.band.tone('sine', 1250, this.ctx.currentTime, .05, .05, .003, this.band.fx); } },
  glide(from, to, len, vol, type = 'sine', wait = 0) { if (!this.ready) return; const t = this.ctx.currentTime + wait, o = this.band.tone(type, from, t, len, vol, .008, this.band.fx, type === 'sine' ? 0 : 1300); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len * .6); },
  hush(freq = 900, len = .3, vol = .2) {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * .55, t + len); f.Q.value = .6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 2.2, t + .03); g.gain.setTargetAtTime(0, t + .03, len / 3.5); s.connect(f).connect(g).connect(this.band.fx); s.start(t, Math.random() * 3, len * 2);
  },
  plop(big = 1) { this.glide(300 / big, 760 / big, .16, .15); this.glide(480 / big, 1050 / big, .1, .05, 'sine', .07); this.hush(900, .22 * big, .1); },
  knock(heavy = 1) { this.glide(210 / heavy ** .3, 130 / heavy ** .3, .16, .13, 'triangle'); },
  bark() { for (const w of [0, .17]) { this.glide(430, 210, .13, .2, 'triangle', w); this.glide(860, 380, .07, .05, 'triangle', w); } this.hush(700, .1, .09); },
  /** A few round syllables, pitched by who is talking. */
  mumble(pitch = 1) { const n = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) { const f = 330 * pitch * (1 + (Math.random() - .4) * .3); this.glide(f, f * (Math.random() < .5 ? 1.18 : .86), .13, .06, 'triangle', i * .115); } },
  chirp() { const f = 2100 + Math.random() * 700, n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) this.glide(f * (1 + i * .05), f * 1.22, .1, .011, 'sine', i * .15); },
  cricket() { for (let i = 0; i < 6; i++) this.glide(3300, 3350, .045, .006, 'sine', (i % 3) * .07 + (i > 2 ? .6 : 0)); },
};
