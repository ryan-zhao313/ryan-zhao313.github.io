/* Small toy-like voices: a round, high note with a few soft overtones, bent into a shape. No throat, so nothing sounds like a person. */
const at = (pts, x) => { if (typeof pts === 'number') return pts; let i = 1; while (i < pts.length - 1 && pts[i][0] < x) i++; const [a, p] = pts[i - 1], [b, q] = pts[i], k = Math.min(1, Math.max(0, (x - a) / (b - a))); return p + (q - p) * k * k * (3 - 2 * k); };
export const SOFT = [[0, 0], [.14, 1], [.55, .8], [1, 0]], POP = [[0, 0], [.1, 1], [.4, .6], [1, 0]];
/** `parts` are how strong each overtone is; `wob` is [speed, bend, dip]; `bright` opens the overtones up over the note. */
export function peep(sr, { len, pitch, parts = [1, .22, .07], loud = SOFT, wob, bright = 1, air = 0, up = 1 }) {
  const n = Math.floor(len * sr), d = new Float32Array(n), ph = parts.map(() => 0); let hiss = 0;
  for (let i = 0; i < n; i++) { const x = i / n, w = wob ? Math.sin(2 * Math.PI * wob[0] * i / sr) * Math.min(1, x * 6) : 0, f = at(pitch, x) * up * (1 + (wob ? wob[1] * w : 0)), b = at(bright, x), a = at(loud, x) * (wob ? 1 - wob[2] * (.5 + .5 * w) : 1); let s = 0; for (let k = 0; k < parts.length; k++) { ph[k] += 2 * Math.PI * f * (k + 1) / sr; if (f * (k + 1) < 5000) s += Math.sin(ph[k]) * parts[k] * (k ? b : 1); } if (air) { hiss += (Math.random() * 2 - 1 - hiss) * .35; s += hiss * air; } d[i] = s * a; }
  return d;
}
const sniff = (sr, len, vol, tone = .3) => { const n = Math.floor(len * sr), d = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { a += (Math.random() * 2 - 1 - a) * tone; b += (a - b) * .08; d[i] = (a - b) * vol * Math.sin(Math.PI * i / n) ** 1.5; } return d; };
const row = (sr, ...parts) => { const n = Math.max(...parts.map(([t, d]) => Math.floor(t * sr) + d.length)), o = new Float32Array(n); for (const [t, d] of parts) { const s = Math.floor(t * sr); for (let i = 0; i < d.length; i++) o[s + i] += d[i]; } return o; };
/** A croak: quick clicks, each ringing briefly at two notes like a frog's throat pouch. `rate` is clicks a second. */
function croak(sr, { len, rate, low, high, ring = .006 }) {
  const n = Math.floor(len * sr), d = new Float32Array(n); let next = 0;
  for (let i = 0; i < n; i++) { if (i < next) continue; const x = i / n, f = at(low, x), g = at(high, x), a = Math.sin(Math.PI * Math.min(1, x * .9 + .1)) ** .6; next = i + sr / at(rate, x); for (let j = 0; j < sr * .035 && i + j < n; j++) { const t = j / sr, e = a * Math.min(1, t * 1800) * Math.exp(-t / ring); d[i + j] += (Math.sin(2 * Math.PI * f * t) + .55 * Math.sin(2 * Math.PI * g * t)) * e; } }
  return d;
}
/* What each animal of the herd says. */
export const HERD_CALLS = {
  cloud: sr => peep(sr, { len: .46, pitch: [[0, 470], [.2, 560], [.7, 540], [1, 450]], wob: [11, .035, .45] }),
  nope: sr => row(sr, [0, peep(sr, { len: .15, pitch: [[0, 600], [.4, 690], [1, 640]], wob: [17, .03, .4] })], [.19, peep(sr, { len: .3, pitch: [[0, 660], [.3, 740], [1, 560]], wob: [17, .04, .5] })]),
  cow: sr => peep(sr, { len: .62, pitch: [[0, 290], [.35, 370], [.75, 360], [1, 300]], parts: [1, .4, .14], bright: [[0, 0], [.35, .3], [.65, 1], [1, .3]] }),
  pig: sr => row(sr, [0, sniff(sr, .07, 1.2)], [.05, peep(sr, { len: .11, pitch: [[0, 420], [1, 760]], loud: POP })], [.2, peep(sr, { len: .15, pitch: [[0, 700], [.3, 740], [1, 440]], loud: POP })]),
  gerald: sr => { const honk = (f, len) => peep(sr, { len, pitch: [[0, f * .82], [.2, f], [.75, f], [1, f * .86]], parts: [1, .04, .3, .02, .1] }); return row(sr, [0, honk(500, .13)], [.17, honk(560, .17)]); },
  frog: sr => row(sr, [0, croak(sr, { len: .15, rate: [[0, 62], [1, 74]], low: [[0, 620], [1, 700]], high: [[0, 1500], [1, 1650]] })], [.19, croak(sr, { len: .17, rate: [[0, 82], [1, 96]], low: [[0, 780], [1, 1050]], high: [[0, 1800], [1, 2350]] })]),
  penguin: sr => row(sr, ...[0, .14, .28].map((t, i) => [t, peep(sr, { len: .1, pitch: [[0, 520 + i * 40], [.4, 760 + i * 50], [1, 600]], loud: POP })])),
  bee: sr => peep(sr, { len: .62, pitch: [[0, 300], [.3, 390], [.6, 350], [1, 430]], parts: [1, .4, .15], loud: [[0, 0], [.3, 1], [.7, .8], [1, 0]], wob: [24, .025, .45] }),
  capybara: sr => row(sr, ...[0, .085, .17, .29].map((t, i) => [t, peep(sr, { len: .06, pitch: [[0, 620 + i * 45], [1, 900 + i * 60]], loud: POP })])),
  mayor: sr => peep(sr, { len: .44, pitch: [[0, 400], [.35, 370], [1, 600]], parts: [1, .12] }),
  nap: sr => row(sr, [0, peep(sr, { len: .4, pitch: [[0, 300], [1, 380]], wob: [21, .02, .5], loud: [[0, 0], [.8, .7], [1, 0]] })], [.5, peep(sr, { len: .45, pitch: [[0, 900], [1, 560]], parts: [1, .05], loud: [[0, 0], [.2, .35], [1, 0]] })]),
  hedgehog: sr => row(sr, [0, sniff(sr, .06, 1.3, .5)], [.1, sniff(sr, .06, 1.3, .5)], [.2, sniff(sr, .05, 1, .5)], [.33, peep(sr, { len: .09, pitch: [[0, 950], [1, 1300]], parts: [1, .1], loud: POP })]),
  sprint: sr => row(sr, [0, peep(sr, { len: .15, pitch: [[0, 480], [1, 430]] })], [.24, peep(sr, { len: .28, pitch: [[0, 460], [.4, 470], [1, 620]] })]),
};
const RASP = [62, .02, .4], bark = (sr, len, low, top, end, how) => peep(sr, { len, pitch: [[0, low], [.28, top], [.5, top * .93], [1, end]], parts: [1, .5, .28, .14], loud: POP, air: .25, wob: RASP, ...how }), YIP = { parts: [1, .3, .1], air: .12, wob: undefined };
/* What the dogs say: the first three are shared by the bigger ones, the rest are for the small ones. */
export const DOG_BARKS = {
  woof: sr => bark(sr, .15, 330, 560, 290),
  arf: sr => row(sr, [0, bark(sr, .13, 380, 640, 330)], [.24, bark(sr, .15, 380, 600, 300)]),
  ruff: sr => row(sr, [0, peep(sr, { len: .15, pitch: [[0, 260], [1, 330]], parts: [1, .4, .2], loud: [[0, 0], [.7, .4], [1, .2]], wob: [30, .02, .85] })], [.13, bark(sr, .16, 360, 600, 300)]),
  yap: sr => bark(sr, .12, 460, 730, 410),
  pup: sr => row(sr, [0, bark(sr, .1, 520, 780, 480, YIP)], [.18, bark(sr, .12, 560, 860, 480, YIP)]),
  tiny: sr => bark(sr, .09, 620, 980, 560, YIP),
  happy: sr => row(sr, [0, bark(sr, .09, 580, 840, 520, YIP)], [.14, bark(sr, .09, 620, 920, 560, YIP)], [.28, bark(sr, .13, 660, 1020, 560, YIP)]),
};
/** One paw on grass: only the rustle. */
export const grass = sr => sniff(sr, .07, 1, .2);
