import { puffy } from './puffy.js';
import { TAU, rng, clamp, lerp } from './math.js';

const blob = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const poly = (c, pts) => { c.beginPath(); pts.forEach(p => c.lineTo(...p)); c.closePath(); c.fill(); };

/* ---------- fish, seen from above, nose towards +x ---------- */

const F = (id, name, note, o) => ({ id, name, note, place: 'lake', kind: 'fish', size: [20, 40], girth: .17, tail: 'fork', pace: 1, shy: .5, pull: .5, fins: 1, ...o });
export const FISH = [
  F('marmalade', 'Marmalade', 'Sticks to the shallows. Leaves slightly sweeter than it arrived.', { size: [22, 38], base: '#f08a24', back: '#c95a12', mark: '#ffd27a', pattern: 'spots' }),
  F('pyjama', 'Pyjama Carp', 'Stripes all over. Has not been properly awake since spring.', { size: [40, 66], girth: .22, base: '#fff3e2', back: '#e9d3bd', mark: '#3e6fb0', pattern: 'stripes', tail: 'fan', pace: .55, pull: .6 }),
  F('patches', 'Patches', 'No two are alike, and each one has checked.', { size: [38, 64], girth: .21, base: '#fffaf2', back: '#eadfd2', mark: '#e4502e', pattern: 'patches', tail: 'fan', pace: .7 }),
  F('inkwell', 'Inkwell', 'Dropped once. Never quite came out.', { size: [30, 52], girth: .2, base: '#2b3354', back: '#171c33', mark: '#6474b4', pattern: 'spots', tail: 'fan' }),
  F('hiccup', 'Hiccup', 'Swims in jerks. Has tried holding its breath.', { size: [16, 28], girth: .2, base: '#f7d154', back: '#d9a420', mark: '#a9670f', pattern: 'bands', jerk: 1, pace: 1.3 }),
  F('grandpa', 'Grandpa Pike', 'Was here before the lake, and will tell you so.', { size: [80, 124], girth: .11, base: '#8c9a55', back: '#56642f', mark: '#d2d796', pattern: 'spots', shy: .7, pull: 1, pace: .8, rare: .5 }),
  F('blush', 'Blush', 'Turns pinker the longer you look.', { size: [18, 30], base: '#ffb3c1', back: '#e67d98', mark: '#fff0f3', pattern: 'patches', when: ['dawn', 'evening'] }),
  F('midnight', 'Midnight Snack', 'Only out after dark. Never admits what it ate.', { size: [26, 48], girth: .19, base: '#5647a8', back: '#2e2470', mark: '#ffe27a', pattern: 'spots', when: ['night'], shy: .3 }),
  F('umbrella', 'Umbrella Ray', 'Opens when it rains.', { size: [60, 96], girth: .42, base: '#5f86b8', back: '#33557f', mark: '#cfe2f5', pattern: 'spots', tail: 'whip', weather: ['rain'], pace: .6, pull: .8 }),
  F('foghorn', 'Foghorn', 'You hear about it first, and see it a good while later.', { size: [50, 82], girth: .24, base: '#dfe7e6', back: '#a9b9bd', mark: '#ffffff', pattern: 'patches', tail: 'fan', weather: ['mist'], pace: .5, pull: .7 }),
  F('confetti', 'Confetti', 'Late to every party. Brings its own.', { size: [16, 30], base: '#8fe0c0', back: '#3da98d', mark: '#ff7fa8', pattern: 'spots', weather: ['petals'], pace: 1.2 }),
  F('landlord', 'The Landlord', 'Owns the deep end. Lets you stay.', { size: [140, 190], girth: .23, base: '#3f5a5e', back: '#22383d', mark: '#7fa09c', pattern: 'scales', tail: 'fan', shy: .9, pull: 1.2, pace: .45, rare: .28 }),
  F('frills', 'Frills', 'An axolotl. Smiling since birth, and not about to stop.', { size: [28, 44], girth: .2, base: '#ffb0cd', back: '#ff7fae', mark: '#ffd9e8', pattern: 'spots', tail: 'fan', pace: .8, shy: .2, extra: 'gills' }),
  F('puff', 'Deep Breath', 'Holding it. Has been for some time.', { size: [22, 36], girth: .36, base: '#ffd84a', back: '#f0a52a', mark: '#fff4c2', pattern: 'spots', pace: .7, extra: 'spikes' }),
  F('unicorn', 'Toothpick', 'A narwhal, travel size.', { size: [70, 110], girth: .2, base: '#9fc6f2', back: '#5f8fd6', mark: '#e4f1ff', pattern: 'spots', tail: 'fan', pace: .8, rare: .6, extra: 'horn' }),
  F('nigiri', 'Nigiri', 'Got away once. Does not like to talk about it.', { size: [24, 38], girth: .21, base: '#ff8a5c', back: '#ff6f45', mark: '#ffd2bd', pattern: 'stripes', extra: 'rice' }),
];

export function drawFish(c, sp, t, L, o = {}) { if (o.flat) fishShape(c, sp, t, L, o); else puffy(c, L * 1.05, p => fishShape(p, sp, t, L, o), .85); }
function fishShape(c, sp, t, L, { flat, effort = 1, seed = 1 } = {}) {
  const w = L * sp.girth, ray = sp.tail === 'whip', wave = L * (ray ? .015 : .055) * effort, sway = t * (5 + 90 / (L + 14)) * sp.pace;
  const spine = s => Math.sin(sway - s * 3.6) * wave * s * s * 1.6;
  const wide = s => { const snout = Math.sqrt(1 - (1 - Math.min(1, s / .34)) ** 2), k = clamp((s - .3) / .6); return ray ? w * Math.sin(Math.PI * Math.min(1, s * 1.1)) ** .8 : w * snout * lerp(1, .15, k * k * (3 - 2 * k)); };
  const X = s => L * (.5 - s), N = 26, S = i => (i / N) ** 1.7 * .9;
  const outline = () => {
    c.beginPath();
    for (let i = 0; i <= N; i++) c.lineTo(X(S(i)), spine(S(i)) - wide(S(i)));
    for (let i = N; i >= 0; i--) c.lineTo(X(S(i)), spine(S(i)) + wide(S(i)));
    c.closePath();
  };
  const back = flat ?? sp.back, base = flat ?? sp.base;
  c.save();
  const tx = X(.86), ty = spine(.86), swing = Math.cos(sway - 3.3) * .5 * effort;
  c.save(); c.translate(tx, ty); c.rotate(-swing); c.fillStyle = back;
  if (ray) { c.lineWidth = L * .02; c.strokeStyle = back; c.beginPath(); c.moveTo(L * .1, 0); c.quadraticCurveTo(-L * .2, L * .06 * Math.sin(sway), -L * .5, L * .05 * Math.cos(sway)); c.stroke(); }
  else {
    const f = sp.tail === 'fan' ? 1.25 : .85;
    if (!flat) c.globalAlpha *= .9;
    c.beginPath(); c.moveTo(L * .07, 0); c.quadraticCurveTo(-L * .08, -L * .03, -L * .23 * f, -L * .11 * f);
    c.quadraticCurveTo(-L * (sp.tail === 'fan' ? .2 : .1), 0, -L * .21 * f, L * .09 * f); c.quadraticCurveTo(-L * .08, L * .03, L * .07, 0); c.fill();
  }
  c.restore();
  if (!ray) for (const side of [-1, 1]) for (const [s, k] of [[.3, 1], [.62, .55]]) {
    c.save(); c.translate(X(s), spine(s) + side * wide(s) * .8); c.rotate(side * (2.35 + Math.sin(sway * .6 + s * 5) * .22)); c.scale(1, -side);
    c.fillStyle = back; if (!flat) c.globalAlpha *= .82;
    const l = L * .17 * k; c.beginPath(); c.moveTo(0, -l * .1); c.quadraticCurveTo(l * .7, -l * .5, l, 0); c.quadraticCurveTo(l * .5, l * .35, 0, l * .22); c.fill(); c.restore();
  }
  if (sp.extra === 'rice') { c.fillStyle = flat ?? '#fffdf6'; for (let i = 0; i < 7; i++) for (const k of [-1, 1]) { const s = .16 + i * .085; blob(c, X(s), spine(s) + k * wide(s) * .92, L * .05, L * .05); } }
  if (sp.extra === 'spikes') { c.fillStyle = back; for (let i = 1; i < 11; i++) for (const k of [-1, 1]) { const s = i * .072, x = X(s), y = spine(s) + k * wide(s); poly(c, [[x + L * .028, y - k * 2], [x - L * .012, y + k * L * .07], [x - L * .03, y - k * 2]]); } }
  if (sp.extra === 'gills') { c.strokeStyle = back; c.lineCap = 'round'; c.lineWidth = L * .034; for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const a = k * (1.15 + i * .5 + Math.sin(sway * .5 + i) * .1), x = X(.2 + i * .035), y = k * wide(.2) * .8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L * .13, y + Math.sin(a) * L * .13); c.stroke(); } }
  if (sp.extra === 'horn') { c.fillStyle = flat ?? '#fff3cf'; poly(c, [[X(.03), -L * .02], [X(-.3), 0], [X(.03), L * .02]]); }
  outline(); c.fillStyle = base; c.fill();
  if (!flat) {
    c.save(); outline(); c.clip();
    const r = rng(seed * 101 + sp.name.length), m = sp.mark; c.fillStyle = m;
    if (sp.pattern === 'spots') for (let i = 0; i < 26; i++) { const s = r.range(.12, .86); blob(c, X(s), spine(s) + r.range(-1, 1) * wide(s), L * r.range(.008, .024), L * r.range(.008, .02)); }
    if (sp.pattern === 'stripes') for (let i = 0; i < 9; i++) { const s = .16 + i * .085; c.save(); c.translate(X(s), spine(s)); c.rotate(r.range(-.12, .12)); c.fillRect(-L * .016, -w * 1.2, L * r.range(.025, .035), w * 2.4); c.restore(); }
    if (sp.pattern === 'bands') for (const s of [.36, .62]) c.fillRect(X(s) - L * .045, spine(s) - w * 1.3, L * .09, w * 2.6);
    if (sp.pattern === 'patches') for (let i = 0; i < 6; i++) { const s = r.range(.1, .84), y = r.range(-.8, .8) * w; for (let k = 0; k < 3; k++) blob(c, X(s) + r.range(-1, 1) * L * .04, spine(s) + y + r.range(-1, 1) * w * .3, L * r.range(.03, .075), w * r.range(.25, .55), r.range(-.4, .4)); }
    if (sp.pattern === 'line') { c.strokeStyle = m; c.lineWidth = Math.max(1, w * .3); c.beginPath(); for (let i = 1; i <= 16; i++) c.lineTo(X(i / 18), spine(i / 18)); c.stroke(); }
    if (sp.pattern === 'scales') { c.strokeStyle = m; c.globalAlpha *= .55; c.lineWidth = L * .007; for (let i = 0; i < 12; i++) for (let k = -3; k <= 3; k++) { const s = .24 + i * .054; c.beginPath(); c.arc(X(s), spine(s) + (k + (i % 2) * .5) * w * .34, w * .2, -1.2, 1.2); c.stroke(); } }
    c.restore();
    c.save(); outline(); c.clip();
    c.strokeStyle = sp.back; c.globalAlpha *= .5; c.lineWidth = w * .5; c.lineCap = 'round'; c.beginPath(); for (let i = 2; i <= 17; i++) c.lineTo(X(i / 20), spine(i / 20)); c.stroke();
    c.strokeStyle = '#fff'; c.globalAlpha *= .75; c.lineWidth = w * .16; c.beginPath(); for (let i = 3; i <= 13; i++) c.lineTo(X(i / 20), spine(i / 20) - wide(i / 20) * .46); c.stroke();
    c.restore();
    const ex = X(ray ? .16 : .1), ey = wide(ray ? .16 : .1) * (ray ? .3 : .74), er = clamp(L * .02, 1.1, 7);
    for (const side of [-1, 1]) { c.fillStyle = '#fff'; blob(c, ex, side * ey, er * 1.35, er * 1.2); c.fillStyle = '#17202a'; blob(c, ex + er * .25, side * ey * 1.04, er * .8, er * .8); }
  }
  c.restore();
}

/* ---------- things people dropped in the lake ---------- */

const T = (id, name, note, paint) => ({ id, name, note, place: 'lake', kind: 'thing', paint });
export const THINGS = [
  T('boot', 'Left Boot', 'The right one is having a lovely time somewhere.', (c, L) => {
    c.fillStyle = '#2f5f4f'; c.beginPath(); c.moveTo(-L * .42, -L * .16); c.lineTo(-L * .05, -L * .17); c.quadraticCurveTo(L * .3, -L * .2, L * .44, -L * .05); c.quadraticCurveTo(L * .48, L * .12, L * .3, L * .15); c.lineTo(-L * .42, L * .16); c.closePath(); c.fill();
    c.fillStyle = '#17362d'; blob(c, -L * .36, 0, L * .08, L * .135); c.fillStyle = '#e8c04a'; c.fillRect(-L * .2, -L * .165, L * .06, L * .325); c.fillStyle = 'rgba(255,255,255,.3)'; blob(c, L * .25, -L * .06, L * .12, L * .03, .1);
  }),
  T('teapot', 'Teapot', 'Still warm, somehow.', (c, L) => {
    c.strokeStyle = '#c9553d'; c.lineWidth = L * .07; c.beginPath(); c.arc(-L * .3, 0, L * .13, 1, 5.3); c.stroke();
    c.fillStyle = '#c9553d'; poly(c, [[L * .2, -L * .08], [L * .47, -L * .035], [L * .47, L * .035], [L * .2, L * .08]]); c.fillStyle = '#e2694c'; blob(c, 0, 0, L * .28, L * .27);
    c.fillStyle = '#fbe9d8'; for (let i = 0; i < 8; i++) blob(c, Math.cos(i * .785) * L * .215, Math.sin(i * .785) * L * .205, L * .025, L * .025);
    c.fillStyle = '#c9553d'; blob(c, 0, 0, L * .14, L * .14); c.fillStyle = '#fbe9d8'; blob(c, 0, 0, L * .045, L * .045);
  }),
  T('duck', 'Bath Duck', 'Insists it was never lost.', (c, L) => drawDuck(c, L)),
  T('hat', 'Straw Hat', 'Blew off in a year with better hats.', (c, L) => drawHat(c, L * .42)),
  T('letter', 'Letter in a Bottle', 'It says: "Sorry about the bottle."', (c, L) => {
    c.fillStyle = 'rgba(126,196,150,.8)'; c.beginPath(); c.roundRect(-L * .42, -L * .13, L * .56, L * .26, L * .08); c.fill(); poly(c, [[L * .1, -L * .13], [L * .26, -L * .05], [L * .4, -L * .05], [L * .4, L * .05], [L * .26, L * .05], [L * .1, L * .13]]);
    c.fillStyle = '#fff6dc'; c.save(); c.rotate(.08); c.fillRect(-L * .32, -L * .065, L * .36, L * .13); c.fillStyle = '#c94f4f'; c.fillRect(-L * .16, -L * .065, L * .03, L * .13); c.restore();
    c.fillStyle = '#a9713f'; c.fillRect(L * .37, -L * .045, L * .08, L * .09); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-L * .34, -L * .1, L * .4, L * .025);
  }),
  T('robot', 'Wind-up Robot', 'Three turns left in the key. Saving them.', (c, L) => {
    c.fillStyle = '#6e8ea6'; for (const s of [-1, 1]) { c.beginPath(); c.roundRect(-L * .16, s * L * .3 - L * .06, L * .3, L * .12, L * .04); c.fill(); }
    c.fillStyle = '#9dbccf'; c.beginPath(); c.roundRect(-L * .22, -L * .24, L * .36, L * .48, L * .05); c.fill(); c.fillStyle = '#e25b4b'; c.beginPath(); c.roundRect(-L * .02, -L * .15, L * .28, L * .3, L * .05); c.fill();
    c.fillStyle = '#fff3a8'; blob(c, L * .19, -L * .07, L * .04, L * .04); blob(c, L * .19, L * .07, L * .04, L * .04); c.strokeStyle = '#d9a93a'; c.lineWidth = L * .04; c.beginPath(); c.moveTo(-L * .22, 0); c.lineTo(-L * .34, 0); c.stroke(); c.beginPath(); c.ellipse(-L * .4, 0, L * .05, L * .12, 0, 0, TAU); c.stroke();
  }),
];
function drawDuck(c, L) {
  c.fillStyle = '#f6c22f'; blob(c, -L * .06, 0, L * .32, L * .24); poly(c, [[-L * .3, -L * .1], [-L * .46, 0], [-L * .3, L * .1]]);
  c.fillStyle = '#e2a518'; blob(c, -L * .1, -L * .16, L * .17, L * .06, .15); blob(c, -L * .1, L * .16, L * .17, L * .06, -.15);
  c.fillStyle = '#f0762c'; poly(c, [[L * .32, -L * .07], [L * .47, 0], [L * .32, L * .07]]); c.fillStyle = '#ffd552'; blob(c, L * .2, 0, L * .16, L * .155);
  c.fillStyle = '#1b2530'; blob(c, L * .27, -L * .09, L * .022, L * .022); blob(c, L * .27, L * .09, L * .022, L * .022);
}
export function drawHat(c, R) {
  c.fillStyle = '#ecc873'; blob(c, 0, 0, R, R * .97); c.strokeStyle = 'rgba(150,100,30,.35)'; c.lineWidth = R * .03;
  for (const k of [.9, .78, .66]) { c.beginPath(); c.ellipse(0, 0, R * k, R * k * .97, 0, 0, TAU); c.stroke(); }
  c.fillStyle = '#c64b3c'; blob(c, 0, 0, R * .56, R * .53); c.fillStyle = '#f5d88c'; blob(c, 0, 0, R * .47, R * .44); c.strokeStyle = 'rgba(150,100,30,.4)'; c.beginPath(); c.moveTo(-R * .25, 0); c.lineTo(R * .25, 0); c.stroke();
}

/* ---------- the herd ---------- */

const H = (id, name, note, o) => ({ id, name, note, place: 'hill', kind: 'beast', len: 58, speed: 1, flock: 1, nerve: 150, neck: .24, wool: 1, voice: 1, ...o });
export const HERD = [
  H('mayor', 'The Mayor', 'Will not be rushed by a dog.', { coat: '#a9672f', shade: '#7e471c', face: '#dba673', len: 72, neck: .32, speed: .72, nerve: 100 }),
  H('gerald', 'Gerald', 'A goose. Applied for the position and was accepted.', { coat: '#fff', shade: '#d3dde2', face: '#fff', len: 40, goose: 1, speed: 1.45, flock: .2, nerve: 185 }),
  H('nope', 'Nope', 'A goat. Goes left when you mean right.', { coat: '#c9ccc6', shade: '#94998f', face: '#5a5a56', len: 50, horns: 1, wool: .35, contrary: 1, flock: .3, speed: 1.2 }),
  H('cloud', 'Lost Cloud', 'A sheep, on closer inspection.', { coat: '#f7fafb', shade: '#cfd9de', face: '#32343c', len: 50, neck: .06, wool: 1.5 }),
  H('nap', 'Nap', 'Asleep. Try a bark.', { coat: '#b9a3c4', shade: '#927a9f', face: '#dccfe2', sleepy: 1, speed: .9 }),
  H('sprint', 'Sprint', 'A tortoise. The name was somebody\'s idea of a joke.', { coat: '#7c8f4a', shade: '#55672c', face: '#b3b87a', len: 42, shell: 1, speed: .42, nerve: 120, flock: .2 }),
  H('yuzu', 'Bath Time', 'Balances an orange. Will not discuss how.', { build: 'capybara', coat: '#c08a5c', shade: '#9c693f', face: '#8d5b38', len: 60, speed: .7, nerve: 110, voice: .6 }),
  H('fringe', 'Fringe', 'Has not seen where it is going since April.', { build: 'cow', coat: '#e0813f', shade: '#b9602a', face: '#f6c79d', len: 62, speed: .8, voice: .5 }),
  H('formal', 'Black Tie', 'Dressed for something. Nobody has told it what.', { build: 'penguin', coat: '#3a4470', shade: '#28305a', face: '#ffffff', len: 50, speed: .9, voice: 1.5 }),
  H('overtime', 'Overtime', 'A bee. Has decided to walk today.', { build: 'bee', coat: '#ffcf33', shade: '#e0a11c', face: '#ffdb5c', len: 50, speed: 1.2, flock: .5, voice: 1.8 }),
  H('majesty', 'His Majesty', 'Found the crown. Kept the crown.', { build: 'frog', coat: '#66c863', shade: '#45a24c', face: '#d8f5b0', len: 48, speed: 1.1, flock: .4, voice: .8 }),
  H('pincushion', 'Pincushion', 'Gives very careful hugs.', { build: 'hedgehog', coat: '#9a7468', shade: '#6f5150', face: '#ffe0c0', len: 46, speed: .9, voice: 1.7 }),
  H('truffle', 'Truffle', 'A pig with wings. They are for show.', { build: 'pig', coat: '#ffb0c3', shade: '#ee8aa4', face: '#ff8ba7', len: 54, voice: .9 }),
];
/** Fishes from the dock. Not in the book: it is busy. */
export const ANGLER = { id: 'angler', name: 'Angler', build: 'capybara', hat: 1, coat: '#c08a5c', shade: '#9c693f', face: '#8d5b38' };

const INK = '#2a2430';
/* The odd ones out: each drawn from the side, facing right, in the same flat style as the rest. */
const FLAT = {
  capybara({ sp, t, B, S, eye, cheek, leg, happy, asleep }) {
    leg(-.24, -1, 1); leg(.08, 1, 1); leg(-.16, 1); leg(.15, -1);
    B(-.05, .08, .33, .2, sp.shade); B(-.05, .055, .32, .19, sp.coat); B(.15, -.02, .16, .15, sp.coat);
    const n = Math.sin(t * 1.7) * .006; B(.13, -.21 + n, .038, .045, sp.shade); B(.23, -.1 + n, .16, .125, sp.coat); B(.33, -.075 + n, .095, .1, sp.coat); B(.38, -.065 + n, .06, .085, sp.face);
    B(.405, -.1 + n, .013, .018, INK); S(INK, .012, .35, -.02 + n, .385, .005 + n, .42, -.025 + n); eye(.25, -.125 + n, .024); if (!happy && !asleep) S(sp.shade, .02, .215, -.15 + n, .285, -.145 + n); cheek(.22, -.05 + n);
    if (sp.hat) { B(.19, -.2 + n, .24, .05, '#e9bd62'); B(.19, -.215 + n, .24, .046, '#ffd98a'); B(.18, -.265 + n, .125, .085, '#ffd98a'); S('#ff5a5f', .035, .065, -.235 + n, .18, -.2 + n, .295, -.235 + n); }
    else { B(.19, -.285 + n, .08, .075, '#ff9d2e'); B(.165, -.31 + n, .024, .018, '#ffc070'); S('#46b05c', .024, .19, -.355 + n, .23, -.4 + n, .265, -.37 + n); }
  },
  pig({ sp, t, walk, B, P, S, eye, cheek, leg }) {
    leg(-.2, -1, 1); leg(.1, 1, 1); leg(-.12, 1); leg(.17, -1); S(sp.face, .025, -.33, .02, -.42, -.05, -.39, .04); S(sp.face, .025, -.39, .04, -.36, .09, -.43, .06);
    B(-.04, .075, .315, .21, sp.shade); B(-.04, .05, .305, .2, sp.coat); const f = Math.sin(t * (walk > .3 ? 16 : 3)) * .16; for (const [x, y, r, a] of [[-.14, -.13, .13, .75], [-.17, -.07, .12, .45], [-.16, -.01, .1, .15]]) B(x, y - f * .12, r, .045, '#fff', a + f);
    P(sp.face, [.14, -.15], [.17, -.29], [.27, -.17]); B(.24, -.05, .165, .155, sp.coat); P(sp.face, [.2, -.17], [.27, -.28], [.32, -.14]); B(.375, -.02, .055, .068, sp.face); B(.365, -.03, .01, .017, '#b8446a'); B(.395, -.03, .01, .017, '#b8446a'); eye(.27, -.075); cheek(.22, .01); S('#b8446a', .013, .27, .055, .305, .08, .335, .055);
  },
  cow({ sp, t, B, S, cheek, fluff, leg }) {
    S(sp.shade, .03, -.32, 0, -.41, .08, -.38, .2); B(-.38, .22, .035, .05, '#8a4a22'); leg(-.22, -1, 1); leg(.1, 1, 1); leg(-.13, 1); leg(.18, -1);
    fluff(-.03, .075, .31, .19, 13, .06, sp.shade); fluff(-.03, .045, .3, .18, 13, .055, sp.coat); S('#ffeccb', .045, .14, -.18, .05, -.2, .03, -.33); S('#ffeccb', .045, .34, -.18, .43, -.2, .45, -.33);
    B(.1, -.1, .07, .035, sp.shade, .3); B(.25, -.08, .15, .155, sp.coat); B(.29, .03, .105, .075, sp.face); B(.27, .015, .012, .016, '#8a4a3a'); B(.33, .015, .012, .016, '#8a4a3a'); S('#8a4a3a', .013, .27, .06, .3, .08, .335, .06); cheek(.17, .01);
    for (const [x, a] of [[.13, .25], [.19, .1], [.25, 0], [.31, -.12], [.36, -.28]]) B(x, -.12 + Math.abs(x - .25) * .1, .042, .105, x === .19 || x === .31 ? '#ee9450' : '#f7a562', a + Math.sin(t * 1.8 + x * 9) * .04);
  },
  penguin({ sp, t, walk, stride, B, P, eye, cheek }) {
    const w = stride * .03; B(-.02 + stride * .06, .345, .075, .028, '#ff9a3c'); B(.1 - stride * .06, .345, .075, .028, '#ff9a3c'); B(0, .06, .215, .285, sp.shade); B(0, .045, .205, .28, sp.coat); B(.06, .09, .145, .215, '#fff');
    B(-.1, .06, .05, .16, sp.shade, .22 + Math.abs(stride) * .5 + Math.sin(t * 2) * .03); B(.02 + w, -.25, .165, .155, sp.coat); B(.085 + w, -.235, .1, .095, '#fff'); P('#ff9a3c', [.15 + w, -.27], [.265 + w, -.235], [.15 + w, -.2]); eye(.1 + w, -.265); cheek(.075 + w, -.195);
    P('#ff4d6d', [.075, -.095], [-.005, -.135], [-.005, -.05]); P('#ff4d6d', [.075, -.095], [.155, -.135], [.155, -.05]); B(.075, -.095, .022, .022, '#d92f52'); void walk;
  },
  bee({ c, sp, t, L, walk, B, S, eye, cheek }) {
    const y = -.03 + Math.sin(t * 3) * .015, f = Math.sin(t * (walk > .2 ? 34 : 7)) * .2; for (const [x, k] of [[-.14, 1], [-.02, -1], [.1, 1]]) S(INK, .024, x, y + .18, x + Math.sin(t * 11) * walk * k * .05, .345);
    B(-.12, y - .24, .085, .17, '#cfe9ff', -.45 + f); S(INK, .03, -.29, y + .04, -.37, y + .05); c.save(); c.beginPath(); c.ellipse(-L * .05, L * (y + .04), L * .265, L * .2, 0, 0, TAU); c.clip(); c.fillStyle = sp.coat; c.fillRect(-L, -L, L * 2, L * 2); B(-.05, y + .24, .3, .1, 'rgba(230,140,20,.35)'); for (const x of [-.24, -.1]) S(INK, .065, x, y - .2, x + .035, y + .04, x, y + .28); c.restore();
    B(-.02, y - .25, .085, .18, '#e6f5ff', -.1 - f); S(INK, .016, .2, y - .1, .2, y - .2, .27, y - .24); S(INK, .016, .27, y - .09, .29, y - .17, .35, y - .19); B(.28, y - .245, .024, .024, INK); B(.36, y - .195, .024, .024, INK); B(.21, y + .015, .14, .135, '#ffdb5c'); eye(.25, y - .005, .03); cheek(.2, y + .06); S(INK, .013, .26, y + .07, .29, y + .095, .32, y + .065);
  },
  frog({ c, sp, L, stride, B, P, S, cheek, asleep, happy }) {
    B(-.17, .2, .13, .12, sp.shade); S(sp.shade, .06, -.2, .33, -.05, .335); B(-.03, .13, .235, .2, sp.shade); B(-.03, .11, .225, .19, sp.coat); B(.07, .17, .13, .13, sp.face); S(sp.coat, .06, .12, .16, .16 + stride * .05, .33, .22 + stride * .05, .335);
    B(.03, -.19, .068, .068, sp.coat); B(.2, -.19, .068, .068, sp.coat); B(.1, -.065, .21, .15, sp.coat); for (const x of [.04, .21]) { if (asleep || happy) { S(INK, .016, x - .03, -.19, x, -.22, x + .03, -.19); continue; } B(x, -.195, .047, .049, '#fff'); B(x + .012, -.19, .027, .031, INK); B(x + .02, -.2, .009, .009, '#fff'); }
    S('#2f7d3a', .016, .0, -.035, .13, .045, .27, -.045); cheek(-.01, -.07); cheek(.26, -.085); c.save(); c.translate(L * .11, -L * .235); c.rotate(-.1); P('#ffcf33', [-.075, .03], [-.09, -.08], [-.04, -.03], [0, -.1], [.04, -.03], [.09, -.08], [.075, .03]); for (const x of [-.09, 0, .09]) B(x, x ? -.085 : -.105, .015, .015, '#ff5a5f'); c.restore();
  },
  hedgehog({ sp, t, B, P, leg, eye, cheek }) {
    leg(-.14, -1, 1); leg(.08, 1, 1); leg(-.06, 1); leg(.14, -1); const ring = (r, col, o) => { const p = []; for (let i = 0; i <= 26; i++) { const a = 2.75 + i / 26 * 3.3, k = r + (i % 2 ? .065 : 0) + Math.sin(t * 2 + i) * .002; p.push([-.04 + o + Math.cos(a) * k * 1.08, .13 + Math.sin(a) * k]); } P(col, ...p, [.16, .24], [-.26, .25]); };
    ring(.29, sp.shade, 0); ring(.235, sp.coat, .01); B(.0, .2, .22, .085, sp.face); B(.17, .12, .15, .135, sp.face); P(sp.face, [.2, .02], [.41, .13], [.2, .24]); B(.405, .13, .032, .029, INK); B(.1, .01, .05, .052, sp.face); B(.1, .01, .028, .03, '#f2a58a'); eye(.235, .085, .027); cheek(.2, .16);
  },
};

/** Stands upright with its feet at y = .36 L. `face` runs from -1 (left) to 1 (right). */
export function drawBeast(c, sp, t, L, o) { puffy(c, L, p => beastShape(p, sp, t, L, o)); }
function beastShape(c, sp, t, L, { walk = 0, face = 1, asleep = false, happy = false } = {}) {
  const stride = Math.sin(t * 11) * walk, hop = asleep ? 0 : Math.abs(Math.sin(t * 11)) * walk * .045 * L, breathe = 1 + Math.sin(t * (asleep ? 1.5 : 2.3)) * (asleep ? .03 : .012);
  const legCol = sp.leg ?? sp.shade, flip = Math.abs(face) < .16 ? .16 * (Math.sign(face) || 1) : face;
  const leg = (x, k, far) => { c.fillStyle = far ? sp.shade : legCol; c.beginPath(); c.roundRect(L * x + stride * k * L * .06 - L * .042, L * .14, L * .084, L * .22 - Math.max(0, stride * k) * L * .06, L * .04); c.fill(); };
  const eye = (x, y, r = .026) => {
    if (asleep || happy) { c.strokeStyle = '#2a2430'; c.lineWidth = L * .017; c.lineCap = 'round'; c.beginPath(); c.arc(L * x, L * (y + (asleep ? -.008 : .012)), L * r, asleep ? .25 : Math.PI + .25, asleep ? Math.PI - .25 : TAU - .25); c.stroke(); return; }
    const shut = (t * .37 + sp.name.length * .13) % 1 > .965 ? .15 : 1; c.fillStyle = '#2a2430'; blob(c, L * x, L * y, L * r, L * r * 1.15 * shut); c.fillStyle = '#fff'; if (shut === 1) blob(c, L * (x + .009), L * (y - .012), L * r * .36, L * r * .36);
  };
  const cheek = (x, y) => { c.fillStyle = 'rgba(255,120,130,.42)'; blob(c, L * x, L * y, L * .032, L * .021); };
  const fluff = (x, y, rx, ry, n, bump, col) => { c.fillStyle = col; blob(c, L * x, L * y, L * rx, L * ry); for (let i = 0; i < n; i++) { const a = i / n * TAU + .2; blob(c, L * (x + Math.cos(a) * rx * .86), L * (y + Math.sin(a) * ry * .84), L * bump, L * bump); } };
  const give = asleep ? 0 : (Math.abs(Math.sin(t * 11)) - .45) * walk * .11;
  c.save(); c.translate(0, L * .36); c.scale(flip * (1 - give * .7), 1 + give); c.translate(0, -L * .36 - hop);
  if (sp.build) { FLAT[sp.build]({ c, sp, t, L, walk, stride, asleep, happy, eye, cheek, fluff, leg, B: (x, y, rx, ry, col, rot = 0) => { c.fillStyle = col; blob(c, L * x, L * y, L * rx, L * ry, rot); }, P: (col, ...pts) => { c.fillStyle = col; poly(c, pts.map(([x, y]) => [L * x, L * y])); }, S: (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = L * w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(L * p[0], L * p[1]); if (p.length === 6) c.quadraticCurveTo(L * p[2], L * p[3], L * p[4], L * p[5]); else for (let i = 2; i < p.length; i += 2) c.lineTo(L * p[i], L * p[i + 1]); c.stroke(); } }); return c.restore(); }
  if (sp.goose) {
    c.strokeStyle = '#f08a35'; c.lineWidth = L * .05; c.lineCap = 'round'; for (const k of [-1, 1]) { const x = -.05 + k * .06 + stride * k * .09; c.beginPath(); c.moveTo(L * (-.05 + k * .05), L * .16); c.lineTo(L * x, L * .34); c.lineTo(L * (x + .07), L * .35); c.stroke(); }
    c.fillStyle = sp.coat; blob(c, -L * .06, L * .05, L * .31, L * .2, -.08); poly(c, [[-L * .3, -L * .06], [-L * .47, -L * .1], [-L * .3, L * .12]]);
    c.strokeStyle = sp.coat; c.lineWidth = L * .135; c.beginPath(); c.moveTo(L * .15, L * .02); c.quadraticCurveTo(L * .29, -L * .12, L * .21, -L * .36); c.stroke(); c.fillStyle = sp.coat; blob(c, L * .23, -L * .39, L * .125, L * .115);
    c.fillStyle = '#f08a35'; c.beginPath(); c.moveTo(L * .33, -L * .44); c.quadraticCurveTo(L * .5, -L * .4, L * .49, -L * .355); c.quadraticCurveTo(L * .4, -L * .33, L * .32, -L * .345); c.fill();
    c.fillStyle = sp.shade; c.beginPath(); c.moveTo(L * .09, -L * .02); c.quadraticCurveTo(-L * .02, L * .2, -L * .32, L * .06); c.quadraticCurveTo(-L * .12, -L * .1, L * .09, -L * .02); c.fill();
    c.fillStyle = '#4a86c5'; c.beginPath(); c.roundRect(L * .165, -L * .25, L * .135, L * .06, L * .025); c.fill(); eye(.265, -.415); cheek(.24, -.36); return c.restore();
  }
  if (sp.shell) {
    c.fillStyle = sp.face; for (const [x, k] of [[-.22, 1], [.17, -1]]) { c.beginPath(); c.roundRect(L * (x - .065) + stride * k * L * .05, L * .16, L * .13, L * .2, L * .06); c.fill(); }
    poly(c, [[-L * .34, L * .17], [-L * .47, L * .25], [-L * .32, L * .26]]); c.strokeStyle = sp.face; c.lineCap = 'round'; c.lineWidth = L * .14; c.beginPath(); c.moveTo(L * .24, L * .16); c.lineTo(L * .37, L * .03); c.stroke(); blob(c, L * .4, -L * .01, L * .135, L * .125);
    c.fillStyle = sp.shade; c.beginPath(); c.ellipse(-L * .03, L * .2, L * .37, L * .39, 0, Math.PI, TAU); c.quadraticCurveTo(L * .32, L * .27, -L * .03, L * .27); c.quadraticCurveTo(-L * .38, L * .27, -L * .4, L * .2); c.fill();
    c.fillStyle = sp.coat; for (const [x, y, rx, ry] of [[-.03, -.05, .115, .085], [-.22, .06, .085, .075], [.16, .06, .085, .075], [-.03, .125, .1, .06]]) blob(c, L * x, L * y, L * rx, L * ry);
    eye(.44, -.03, .028); cheek(.4, .035); c.strokeStyle = '#6a6a38'; c.lineWidth = L * .014; c.beginPath(); c.arc(L * .475, L * .02, L * .03, .3, 1.7); c.stroke(); return c.restore();
  }
  const low = asleep ? .13 : 0, sheep = sp.id === 'cloud', goat = sp.horns, tall = goat || sheep ? 0 : sp.neck * .9;
  if (!asleep) { leg(-.2, -1, 1); leg(.11, 1, 1); leg(-.12, 1); leg(.18, -1); }
  c.save(); c.translate(0, L * low); c.scale(1, breathe);
  fluff(-.36, .0, .06, .06, 5, .035, sp.shade); c.translate(0, L * .012); fluff(-.02, .05, sheep ? .33 : .3, sheep ? .235 : .19, 13, goat ? .045 : .085, sp.shade); c.translate(0, -L * .03); fluff(-.02, .035, sheep ? .31 : .28, sheep ? .215 : .17, 13, goat ? .045 : .08, sp.coat);
  if (sp.spots) { c.fillStyle = sp.spots; for (const [x, y, rx, ry] of [[-.2, -.03, .085, .065], [.01, .1, .07, .05], [-.03, -.1, .05, .035], [-.27, .12, .045, .04]]) blob(c, L * x, L * y, L * rx, L * ry, .3); }
  if (sp.id === 'mayor') { c.fillStyle = '#cf3f4a'; c.beginPath(); c.moveTo(-L * .16, -L * .19); c.lineTo(L * .06, -L * .19); c.lineTo(L * .08, L * .1); c.lineTo(-L * .18, L * .1); c.fill(); c.fillStyle = '#ffd35a'; c.fillRect(-L * .18, L * .065, L * .26, L * .035); }
  c.restore();
  const hx = sheep ? .27 : .24, hy = asleep ? .1 : (goat ? -.2 : sheep ? -.1 : -.25) - tall * .55, nod = asleep ? Math.sin(t * 1.5) * .008 : Math.sin(t * 1.9 + sp.name.length) * .008 + stride * .012;
  if (!sheep) { c.strokeStyle = sp.coat; c.lineCap = 'round'; c.lineWidth = L * (goat ? .15 : .19); c.beginPath(); c.moveTo(L * .17, L * (.02 + low)); c.quadraticCurveTo(L * .25, L * (hy + .2), L * (hx - .02), L * (hy + .05)); c.stroke(); }
  if (sp.id === 'mayor') { c.strokeStyle = '#ffd35a'; c.lineWidth = L * .025; c.beginPath(); c.arc(L * .225, -L * .13, L * .1, .2, 2.7); c.stroke(); blob(c, L * .25, -L * .03, 0, 0); c.fillStyle = '#ffd35a'; blob(c, L * .25, -L * .025, L * .034, L * .034); }
  c.save(); c.translate(L * hx, L * (hy + nod));
  if (goat) { c.strokeStyle = '#d7c19a'; c.lineWidth = L * .045; for (const x of [-.055, .02]) { c.beginPath(); c.moveTo(L * x, -L * .1); c.quadraticCurveTo(L * (x - .01), -L * .22, L * (x - .09), -L * .24); c.stroke(); } }
  const ear = (x, rot, col) => { c.save(); c.translate(L * x, -L * .1); c.rotate(rot + Math.sin(t * 2.6 + x * 20) * .06); c.fillStyle = col; blob(c, 0, -L * .06, L * .036, L * .082); c.fillStyle = 'rgba(255,150,150,.5)'; blob(c, 0, -L * .055, L * .016, L * .05); c.restore(); };
  if (goat || sheep) { c.save(); c.translate(-L * .1, L * .08); ear(0, -1.9, sp.face); c.restore(); } else { ear(-.075, -.28, sp.shade); ear(.045, .16, sp.coat); }
  c.fillStyle = goat || sheep ? sp.face : sp.coat; blob(c, 0, 0, L * .15, L * .145); c.fillStyle = sp.face; blob(c, L * .075, L * .035, L * .1, L * .08);
  if (goat) { c.fillStyle = sp.coat; poly(c, [[L * .05, L * .09], [L * .13, L * .09], [L * .075, L * .21]]); }
  if (!goat) fluff(sheep ? -.05 : -.02, -.125, .075, .045, 7, .04, sp.coat);
  const dark = sp.id === 'cloud' || goat; if (dark && !asleep && !happy) { c.fillStyle = '#fff'; blob(c, L * .045, -L * .022, L * .043, L * .045); } eye(.05, -.02, .028); if (goat && !happy) { c.fillStyle = sp.face; c.fillRect(L * .0, -L * .072, L * .095, L * .034); }
  cheek(.02, .045); c.fillStyle = dark ? '#f0a0a8' : '#5a3a3a'; blob(c, L * .145, L * .018, L * .02, L * .014); c.strokeStyle = dark ? 'rgba(255,255,255,.55)' : 'rgba(70,40,40,.6)'; c.lineWidth = L * .013; c.beginPath(); c.arc(L * .125, L * .045, L * .024, .3, 2.5); c.stroke();
  c.restore(); c.restore();
}
/** A border collie, drawn the same way as the herd. */
export function drawDog(c, t, L, run, face = 1) { puffy(c, L, p => dogShape(p, t, L, run, face)); }
function dogShape(c, t, L, run, face) {
  const s = Math.sin(t * 15) * run, hop = Math.abs(s) * L * .06, dark = '#30343f', flip = Math.abs(face) < .16 ? .16 * (Math.sign(face) || 1) : face;
  c.save(); c.scale(flip, 1); c.translate(0, -hop);
  const leg = (x, k, col) => { c.save(); c.translate(L * x, L * .1); c.rotate(-s * k * .7); c.fillStyle = col; c.beginPath(); c.roundRect(-L * .045, 0, L * .09, L * .26, L * .045); c.fill(); c.restore(); };
  leg(-.23, -1, '#1f222a'); leg(.13, 1, '#d5dade');
  c.save(); c.translate(-L * .3, -L * .02); c.rotate(-.5 + Math.sin(t * 10) * .28); c.fillStyle = dark; blob(c, -L * .15, 0, L * .18, L * .068); c.fillStyle = '#fff'; blob(c, -L * .27, 0, L * .065, L * .048); c.restore();
  c.fillStyle = dark; blob(c, -L * .06, L * .03, L * .31, L * .16, -.05); c.fillStyle = '#fff'; blob(c, L * .15, L * .055, L * .12, L * .145); leg(-.16, 1, dark); leg(.19, -1, '#fff');
  c.strokeStyle = '#fff'; c.lineCap = 'butt'; c.lineWidth = L * .2; c.beginPath(); c.moveTo(L * .14, L * .04); c.lineTo(L * .235, -L * .13); c.stroke();
  c.save(); c.translate(L * .183, -L * .028); c.rotate(.5); c.fillStyle = '#ff4d4f'; c.beginPath(); c.roundRect(-L * .118, -L * .026, L * .236, L * .052, L * .026); c.fill(); c.fillStyle = '#ffd034'; blob(c, L * .085, L * .042, L * .03, L * .03); c.restore();
  c.save(); c.translate(L * .25, -L * .17 + s * L * .015); c.fillStyle = '#1f222a'; blob(c, -L * .11, -L * .1, L * .055, L * .1, -.5); c.fillStyle = dark; blob(c, 0, 0, L * .175, L * .165); c.fillStyle = '#fff'; blob(c, L * .06, -L * .075, L * .034, L * .1, .1); blob(c, L * .11, L * .05, L * .12, L * .085);
  c.fillStyle = dark; blob(c, L * .03, -L * .155, L * .05, L * .085, .45); c.fillStyle = '#fff'; blob(c, L * .035, -L * .012, L * .036, L * .038); c.fillStyle = '#1b1d24'; blob(c, L * .042, -L * .01, L * .027, L * .031); c.fillStyle = '#fff'; blob(c, L * .051, -L * .021, L * .01, L * .01);
  c.fillStyle = '#1b1d24'; blob(c, L * .215, L * .015, L * .032, L * .025); c.fillStyle = 'rgba(255,120,130,.45)'; blob(c, L * .035, L * .065, L * .032, L * .02); c.fillStyle = '#ff7f8c'; blob(c, L * .15, L * .125, L * .03, L * .042); c.restore();
  c.restore();
}

/* ---------- star shapes: points in a unit box, then the lines between them ---------- */

const S = (id, name, note, pts, lines) => ({ id, name, note, place: 'stars', kind: 'shape', pts, lines });
export const SHAPES = [
  S('kettle', 'The Kettle', 'Low in the west whenever someone says "shall we?"', [[.2, .85], [.75, .85], [.82, .45], [.65, .2], [.3, .2], [.15, .45], [1, .3]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [2, 6]]),
  S('whale', 'The Whale', 'Takes most of August to swim past.', [[0, .55], [.2, .3], [.5, .25], [.78, .5], [.92, .28], [1, .5], [.55, .75], [.2, .75]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 3], [3, 6], [6, 7], [7, 0]]),
  S('snail', 'The Snail', 'The slowest thing in the sky, by some distance.', [[0, .85], [.75, .85], [1, .55], [.95, .25], [.65, .5], [.4, .25], [.15, .5], [.4, .62]], [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [5, 6], [6, 7], [6, 0]]),
  S('chair', 'The Good Chair', 'Taken.', [[.25, 0], [.25, .5], [.75, .5], [.25, 1], [.75, 1]], [[0, 1], [1, 2], [1, 3], [2, 4]]),
  S('kite', 'The Kite', 'The string goes down to someone, presumably.', [[.5, 0], [.85, .3], [.5, .65], [.2, .3], [.6, .82], [.42, 1]], [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5]]),
  S('fishbone', 'What the Cat Left', 'Best seen from a kitchen window.', [[0, .5], [.2, .25], [.2, .75], [.45, .5], [.7, .5], [1, .25], [1, .75]], [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [4, 5], [4, 6]]),
  S('umbrellas', 'The Umbrella', 'Appears the night after you needed it.', [[0, .5], [.2, .15], [.5, 0], [.8, .15], [1, .5], [.5, .5], [.5, .9], [.33, 1]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [5, 6], [6, 7]]),
  S('sock', 'The Other Sock', 'So that is where it went.', [[.35, 0], [.7, 0], [.7, .55], [1, .8], [.85, 1], [.4, .85], [.35, .5]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]]),
  S('goose', 'The Goose', 'Gerald says it is a cousin.', [[1, .1], [.8, .05], [.72, .35], [.8, .65], [.5, .85], [.15, .7], [0, .45], [.45, .5]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 2]]),
  S('house', 'The Neighbours', 'Lights on late again.', [[.1, 1], [.1, .45], [.5, .05], [.9, .45], [.9, 1], [.72, .1]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [5, 3]]),
];
export const starDot = (c, x, y, R, spin = 0, col = '#fff6cf') => {
  c.save(); c.translate(x, y); c.rotate(spin); c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - TAU / 4, k = i % 2 ? .5 : 1; c.lineTo(Math.cos(a) * R * k, Math.sin(a) * R * k); }
  c.closePath(); c.lineJoin = 'round'; c.lineWidth = R * .35; c.strokeStyle = col; c.stroke(); c.fill(); c.restore();
};
export function drawShape(c, sp, L, alpha = 1) {
  const at = ([x, y]) => [(x - .5) * L, (y - .5) * L * .72];
  c.strokeStyle = `rgba(200,220,255,${.6 * alpha})`; c.lineWidth = Math.max(1.5, L * .012);
  for (const [a, b] of sp.lines) { c.beginPath(); c.moveTo(...at(sp.pts[a])); c.lineTo(...at(sp.pts[b])); c.stroke(); }
  sp.pts.forEach((p, i) => starDot(c, ...at(p), L * .042, i));
}

export const ALL = [...FISH, ...THINGS, ...HERD, ...SHAPES];

/** Draws any entry centred on the origin, about L units long. */
export function drawItem(c, it, t, L) {
  if (it.kind === 'fish') drawFish(c, it, t, L, { effort: .7 });
  else if (it.kind === 'beast') drawBeast(c, it, t, L, { asleep: it.sleepy });
  else if (it.kind === 'shape') drawShape(c, it, L * .8);
  else puffy(c, L, p => it.paint(p, L));
}
export const cm = L => L < 100 ? `${Math.round(L)} cm` : `${(L / 100).toFixed(2)} m`;
export { lerp };
