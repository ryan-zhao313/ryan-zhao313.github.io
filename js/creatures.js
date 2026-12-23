import { TAU, rng, clamp, lerp } from './math.js';
import { Solid, drawStack } from './solid.js';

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

export function drawFish(c, sp, t, L, { flat, effort = 1, seed = 1 } = {}) {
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
    c.strokeStyle = sp.back; c.globalAlpha *= .4; c.lineWidth = w * .5; c.lineCap = 'round'; c.beginPath(); for (let i = 2; i <= 17; i++) c.lineTo(X(i / 20), spine(i / 20)); c.stroke();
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

/* ---------- boats, bow towards +x ---------- */

/* How tall each one is, and whatever stands on its deck: painted slice by slice, f runs from bottom to top. */
const edge = (top, a, b) => top ? a : b;
const SOLID = {
  paper: { high: .1, rise: { h: .26, paint: (c, L, f, top) => { c.fillStyle = edge(top, '#fff', '#d5def2'); const k = 1 - f; poly(c, [[L * .24 * k, 0], [0, -L * .12 * k], [-L * .24 * k, 0], [0, L * .12 * k]]); } } },
  swan: { high: .16, rise: { h: .42, paint: (c, L, f, top) => { c.fillStyle = edge(top || f > .7, '#fff', '#cfd9f2'); blob(c, L * (.26 + Math.sin(f * 3) * .08), 0, L * (f > .72 ? .1 : .06), L * (f > .72 ? .085 : .06)); if (f > .74 && f < .9) { c.fillStyle = '#ff8f3a'; poly(c, [[L * .36, -L * .04], [L * .5, 0], [L * .36, L * .04]]); } if (f > .84 && f < .95) { c.fillStyle = '#2a2140'; for (const k of [-1, 1]) blob(c, L * .33, k * L * .072, L * .018, L * .018); } } } },
  bathtub: { high: .28, rise: { h: .2, paint: (c, L, f, top) => { c.save(); c.translate(L * .2, L * .03); const r = f < .55 ? .15 : .1; c.fillStyle = edge(top || f > .5, '#ffd034', '#e0a11c'); blob(c, f < .55 ? 0 : L * .05, 0, L * r, L * r * .85); if (f > .6 && f < .8) { c.fillStyle = '#ff7a2e'; poly(c, [[L * .12, -L * .04], [L * .21, 0], [L * .12, L * .04]]); } c.restore(); } } },
  tug: { high: .16, rise: { h: .34, paint: (c, L, f, top) => { if (f < .55) { c.fillStyle = f > .18 && f < .42 ? '#7fd3f2' : edge(f > .5, '#fff', '#d5dcf0'); c.beginPath(); c.roundRect(-L * .1, -L * .13, L * .3, L * .26, 4); c.fill(); } c.fillStyle = f > .75 && f < .9 ? '#fff' : edge(top, '#2a2140', '#ff5a5f'); blob(c, -L * .24, 0, L * .085, L * .085); } } },
  ring: { high: .16 },
  ferry: { high: .1, rise: { h: .2, paint: (c, L, f, top) => { c.fillStyle = f > .3 && f < .62 ? '#5fc6ee' : edge(top, '#fff', '#d5dcf0'); c.beginPath(); c.roundRect(-L * .32, -L * .12, L * .54, L * .24, 5); c.fill(); if (top) { c.fillStyle = '#ff5a5f'; c.fillRect(-L * .1, -L * .12, L * .05, L * .24); c.fillStyle = '#ffd034'; c.beginPath(); c.roundRect(L * .06, -L * .08, L * .1, L * .16, 3); c.fill(); } } } },
  banana: { high: .15 },
  cake: { high: .1, rise: { h: .42, paint: (c, L, f, top) => { if (f < .62) { c.fillStyle = f > .56 ? '#fff' : f > .22 && f < .34 ? '#fff3d6' : '#ff8fb0'; blob(c, 0, 0, L * .36, L * .36); if (f > .56) { c.fillStyle = '#ff5a5f'; for (let i = 0; i < 7; i++) blob(c, Math.cos(i * TAU / 7) * L * .27, Math.sin(i * TAU / 7) * L * .27, L * .045, L * .045); } } else for (let i = 0; i < 3; i++) { c.fillStyle = f > .86 ? '#ffd034' : '#4aa8f0'; blob(c, Math.cos(i * TAU / 3) * L * .1, Math.sin(i * TAU / 3) * L * .1, L * (f > .86 ? .034 * (1.4 - f) * 2.4 : .02), L * (f > .86 ? .034 * (1.4 - f) * 2.4 : .02)); } } } },
};
/** One boat, seen from the same angle as everything else. */
export const drawBoat = (c, b, L, a, roll = 0) => drawStack(c, b, L, b.paint, { a, high: b.high, rise: b.rise, roll });


const hull = (c, L, w, col, inner) => {
  const path = k => { c.beginPath(); c.moveTo(L * .5 * k, 0); c.bezierCurveTo(L * .3 * k, -w * k, -L * .2 * k, -w * 1.08 * k, -L * .46 * k, -w * .72 * k); c.quadraticCurveTo(-L * .5 * k, 0, -L * .46 * k, w * .72 * k); c.bezierCurveTo(-L * .2 * k, w * 1.08 * k, L * .3 * k, w * k, L * .5 * k, 0); c.fill(); };
  c.fillStyle = col; path(1); if (inner) { c.fillStyle = inner; path(.84); }
};
const B = (id, name, note, len, heavy, paint, o) => ({ id, name, note, place: 'river', kind: 'boat', len, heavy, paint, ...SOLID[id], ...o });
export const BOATS = [
  B('paper', 'Paper Boat', 'Made from page four of something important.', 46, .5, (c, L) => { hull(c, L, L * .24, '#fbfdff'); c.fillStyle = '#d5e0e8'; poly(c, [[L * .48, 0], [0, -L * .03], [-L * .46, 0], [0, L * .24]]); c.fillStyle = '#eef4f7'; poly(c, [[L * .2, 0], [0, -L * .12], [-L * .2, 0], [0, L * .12]]); c.strokeStyle = '#a7bac7'; c.lineWidth = 1; c.beginPath(); c.moveTo(-L * .46, 0); c.lineTo(L * .48, 0); c.stroke(); }),
  B('swan', 'Swan Pedalo', 'Seats two. Tolerates one.', 74, 1.1, (c, L) => { c.fillStyle = '#fff'; blob(c, -L * .08, 0, L * .4, L * .27); c.fillStyle = '#dfe9ee'; blob(c, -L * .16, -L * .19, L * .27, L * .08, .12); blob(c, -L * .16, L * .19, L * .27, L * .08, -.12); c.fillStyle = '#5fa8c2'; c.beginPath(); c.roundRect(-L * .26, -L * .12, L * .26, L * .24, 4); c.fill(); }),
  B('bathtub', 'Bathtub', 'Occupied, technically.', 60, 1.2, (c, L) => { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-L * .46, -L * .25, L * .92, L * .5, L * .24); c.fill(); c.fillStyle = '#9edbe4'; c.beginPath(); c.roundRect(-L * .38, -L * .18, L * .76, L * .36, L * .18); c.fill(); c.fillStyle = 'rgba(255,255,255,.92)'; for (const [x, y, r] of [[-.2, -.06, .09], [-.08, .06, .1], [.05, -.05, .08], [-.26, .07, .06]]) blob(c, L * x, L * y, L * r, L * r); c.save(); c.translate(L * .2, L * .03); drawDuck(c, L * .24); c.restore(); c.fillStyle = '#c0a24c'; blob(c, L * .43, 0, L * .035, L * .08); }),
  B('tug', 'Little Tug', 'Has pulled bigger things than this.', 72, 1.5, (c, L) => { hull(c, L, L * .24, '#20485e', '#d8a55c'); c.fillStyle = '#f5efe0'; c.beginPath(); c.roundRect(-L * .14, -L * .14, L * .32, L * .28, 5); c.fill(); c.fillStyle = '#7fc0cc'; c.fillRect(L * .1, -L * .11, L * .05, L * .22); c.fillStyle = '#e04f38'; blob(c, -L * .24, 0, L * .09, L * .09); c.fillStyle = '#2a2f36'; blob(c, -L * .24, 0, L * .05, L * .05); }),
  B('ring', 'Pool Ring', 'A long way from the pool.', 52, .4, (c, L) => { for (let i = 0; i < 8; i++) { c.strokeStyle = i % 2 ? '#fff' : '#ff6f7d'; c.lineWidth = L * .2; c.beginPath(); c.arc(0, 0, L * .33, i * TAU / 8, (i + 1.03) * TAU / 8); c.stroke(); } c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = L * .035; c.beginPath(); c.arc(0, 0, L * .37, 3.4, 4.9); c.stroke(); }),
  B('ferry', 'Island Ferry', 'Eleven minutes late since it was built.', 108, 2.2, (c, L) => { hull(c, L, L * .19, '#f4f7f4', '#4e9aa6'); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-L * .32, -L * .13, L * .52, L * .26, 5); c.fill(); for (let i = 0; i < 5; i++) { c.fillStyle = ['#e4604a', '#f2bd43', '#4178a8', '#73a95c', '#d88bb0'][i]; c.beginPath(); c.roundRect(-L * .28 + i * L * .09, -L * .085, L * .065, L * .17, 3); c.fill(); } c.fillStyle = '#24465c'; c.fillRect(L * .22, -L * .09, L * .06, L * .18); }),
  B('banana', 'Banana Boat', 'Not a boat. Not a banana.', 74, .6, (c, L) => { c.strokeStyle = '#f7cd35'; c.lineCap = 'round'; c.lineWidth = L * .19; c.beginPath(); c.moveTo(-L * .38, L * .06); c.quadraticCurveTo(0, -L * .15, L * .38, L * .06); c.stroke(); c.strokeStyle = '#fbe48a'; c.lineWidth = L * .05; c.beginPath(); c.moveTo(-L * .34, L * .02); c.quadraticCurveTo(0, -L * .18, L * .34, L * .02); c.stroke(); c.fillStyle = '#6e5424'; blob(c, L * .46, L * .09, L * .04, L * .05); c.fillStyle = '#3a78a0'; for (const x of [-.2, 0, .2]) blob(c, L * x, -L * .03 + Math.abs(x) * L * .1, L * .035, L * .06); }),
  B('cake', 'Birthday Cake', 'Happy birthday to whoever is downstream.', 56, 1, (c, L) => { c.fillStyle = '#d7e6ee'; blob(c, 0, 0, L * .48, L * .47); c.fillStyle = '#f7a9bd'; blob(c, 0, 0, L * .38, L * .37); c.fillStyle = '#fff'; for (let i = 0; i < 12; i++) blob(c, Math.cos(i * TAU / 12) * L * .33, Math.sin(i * TAU / 12) * L * .32, L * .06, L * .06); for (let i = 0; i < 5; i++) { const x = Math.cos(i * TAU / 5) * L * .17, y = Math.sin(i * TAU / 5) * L * .17; c.fillStyle = '#4d9cc4'; blob(c, x, y, L * .035, L * .035); c.fillStyle = '#ffdf5e'; blob(c, x + 1, y - 1, L * .02, L * .02); } c.fillStyle = '#c8384a'; blob(c, 0, 0, L * .05, L * .05); }),
  B('teacup', 'Teacup', 'Storm sold separately.', 56, .8, (c, L) => { c.fillStyle = '#fff'; blob(c, 0, 0, L * .5, L * .5); c.fillStyle = '#ffd3df'; blob(c, 0, 0, L * .42, L * .42); }, { high: .07, rise: { h: .34, paint: (c, L, f, top) => { if (f > .25 && f < .8) { c.fillStyle = '#e0648a'; blob(c, L * (.38 + .1 * Math.sin((f - .25) / .55 * Math.PI)), 0, L * .05, L * .04); } const r = L * (.24 + f * .1); c.fillStyle = edge(top, '#fff', f > .4 && f < .62 ? '#fff' : '#ff7f9b'); blob(c, 0, 0, r, r); if (top) { c.fillStyle = '#c9763a'; blob(c, 0, 0, r * .84, r * .84); c.fillStyle = '#e39a57'; blob(c, -L * .08, -L * .06, L * .12, L * .07, .5); } } } }),
  B('pizza', 'Last Slice', 'Everyone was too polite.', 66, .5, (c, L) => { c.fillStyle = '#e59a43'; c.beginPath(); c.moveTo(-L * .42, -L * .32); c.quadraticCurveTo(-L * .52, 0, -L * .42, L * .32); c.lineTo(-L * .28, L * .3); c.lineTo(-L * .28, -L * .3); c.fill(); c.fillStyle = '#ffd25e'; poly(c, [[-L * .3, -L * .3], [L * .48, 0], [-L * .3, L * .3]]); c.fillStyle = '#ee4f4a'; for (const [x, y] of [[-.17, -.12], [-.12, .13], [.1, -.01]]) blob(c, L * x, L * y, L * .075, L * .075); c.fillStyle = '#4fae5a'; for (const [x, y] of [[-.02, -.1], [.02, .1], [.25, .02], [-.22, .02]]) blob(c, L * x, L * y, L * .035, L * .018, x * 9); }, { high: .1 }),
];

/* ---------- the herd ---------- */

const H = (id, name, note, o) => ({ id, name, note, place: 'hill', kind: 'beast', len: 56, speed: 1, flock: 1, nerve: 150, voice: 1, ...o });
export const HERD = [
  H('mayor', 'The Mayor', 'Will not be rushed by a dog.', { build: 'alpaca', coat: '#b87440', face: '#ecc194', len: 68, speed: .75, nerve: 110, voice: .7 }),
  H('gerald', 'Gerald', 'A goose. Applied for the position and was accepted.', { build: 'goose', coat: '#ffffff', shade: '#cfd8f0', len: 50, speed: 1.4, flock: .2, nerve: 180, voice: 1.3 }),
  H('yuzu', 'Bath Time', 'Balances an orange. Will not discuss how.', { build: 'capybara', coat: '#b98053', face: '#9a6440', len: 60, speed: .7, nerve: 110, voice: .6 }),
  H('fringe', 'Fringe', 'Has not seen where it is going since April.', { build: 'cow', coat: '#d9793a', face: '#f0b98a', len: 64, speed: .8, voice: .5 }),
  H('formal', 'Black Tie', 'Dressed for something. Nobody has told it what.', { build: 'penguin', coat: '#2f3a63', face: '#ffffff', len: 50, speed: .9, voice: 1.5 }),
  H('overtime', 'Overtime', 'A bee. Has decided to walk today.', { build: 'bee', coat: '#ffcf33', face: '#ffcf33', len: 50, speed: 1.2, flock: .5, voice: 1.8 }),
  H('majesty', 'His Majesty', 'Found the crown. Kept the crown.', { build: 'frog', coat: '#62c462', face: '#d8f5b0', len: 50, speed: 1.1, flock: .4, voice: .8 }),
  H('pincushion', 'Pincushion', 'Gives very careful hugs.', { build: 'hedgehog', coat: '#7a5a58', face: '#ffdcb8', len: 46, speed: .9, voice: 1.7 }),
  H('truffle', 'Truffle', 'A pig with wings. They are for show.', { build: 'pig', coat: '#ffa8bd', face: '#ff8aa6', len: 54, voice: .9 }),
  H('cloud', 'Lost Cloud', 'A sheep, on closer inspection.', { build: 'sheep', coat: '#ffffff', shade: '#cdd6f2', face: '#3c3a55', len: 54, voice: 1.1 }),
  H('nap', 'Nap', 'Asleep. Try a bark.', { build: 'cat', coat: '#b79be0', face: '#efe2ff', sleepy: 1, len: 52, speed: .9, voice: 1.4 }),
  H('sprint', 'Sprint', 'A tortoise. The name was somebody\'s idea of a joke.', { build: 'tortoise', coat: '#4fa565', face: '#c9dd7f', len: 52, speed: .45, nerve: 125, flock: .2, voice: .6 }),
];

const INK = '#2a2140';
function eyes(s, o, t, { asleep, happy, seed = 0, wide = .5, up = .16, size = .034, white } = {}) {
  const shut = !asleep && !happy && (t * .31 + seed) % 1 > .965;
  for (const k of [-1, 1]) {
    const n = [.84, k * wide, up];
    if (asleep || happy || shut) { const d = asleep || shut ? -1 : 1; s.line(o, [-1, -.5, 0, .5, 1].map(q => [.84, k * wide + q * .19, up + d * (1 - q * q) * .13]), .02, white ? '#fff' : INK); continue; }
    if (white) s.mark(o, n, size * 1.55, size * 1.7, '#fff');
    s.mark(o, n, size, size * 1.25, INK); s.mark(o, [.84, k * wide + .06, up + .13], size * .36, size * .36, '#fff');
  }
}
const cheeks = (s, o, y = .72, z = -.12) => { for (const k of [-1, 1]) s.mark(o, [.68, k * y, z], .034, .022, '#ff8fa3'); };
const smile = (s, o, z = -.42, w = .2, col = INK) => s.line(o, [-1, -.5, 0, .5, 1].map(q => [.9, q * w, z + q * q * .12]), .016, col);

/** Feet stand at y = .36 L. `yaw` is the way it walks (0 is right, a quarter turn is towards us); `look` turns the head. */
export function drawBeast(c, sp, t, L, { walk = 0, yaw = .7, look = 0, asleep = false, happy = false, flat } = {}) {
  const s = new Solid(L, yaw), g = Math.sin(t * 11), hop = asleep ? 0 : Math.abs(g) * walk * .05 + (happy ? Math.abs(Math.sin(t * 6 + sp.name.length)) * .12 : 0), puff = 1 + Math.sin(t * (asleep ? 1.6 : 2.4)) * (asleep ? .03 : .012);
  const coat = s.group('body', sp.coat, sp.shade), col = (n, c1, lift = 0, sh) => s.group(n, c1, sh, lift), o = { asleep, happy, seed: sp.name.length * .13 }, nod = asleep ? .3 : Math.sin(t * 1.7 + sp.name.length) * .05, low = asleep ? -.1 : 0;
  const legs = (x, y, z, r, c1, foot) => { if (asleep) return; [[x, y, 1], [x, -y, -1], [-x, y, -1], [-x, -y, 1]].forEach(([a, b, k], i) => { const q = g * k * walk, n = col('leg' + i, c1); s.limb(n, [a, b, z], [a + q * .09, b, r + Math.max(0, q) * .07], r); if (foot) { const f = col('foot' + i, foot, .02); s.ball(f, a + q * .09 + .01, b, r * .7 + Math.max(0, q) * .07, r * 1.05, .7); } }); };
  const head = (x, z, r, nm = 'head', c1 = sp.coat, sh = sp.shade) => { s.joint(x, 0, z + low, look, nod); return s.ball(col(nm, c1, .12, sh), 0, 0, 0, r); };
  const squash = (1 - Math.abs(g)) * walk * .07 + (happy ? (1 - Math.abs(Math.sin(t * 6 + sp.name.length))) * .09 : 0);
  c.save(); c.translate(0, L * (.36 - hop)); c.scale(1 + squash, 1 - squash);
  ({
    alpaca() {
      legs(.13, .08, .22, .047, sp.coat, '#7a4a28');
      for (const [x, y, z, r] of [[-.13, 0, .36, .17], [.04, 0, .37, .18], [-.05, .08, .32, .16], [-.05, -.08, .32, .16], [.13, 0, .36, .13], [-.27, 0, .43, .07]]) s.ball(coat, x, y, z + low, r * puff);
      const rug = col('rug', '#e8435a', .06), hem = col('hem', '#ffd34f', .07); for (let i = -4; i <= 4; i++) { const a = i / 4 * 1.25; s.ball(Math.abs(i) === 4 ? hem : rug, -.06, Math.sin(a) * .215, .36 + low + Math.cos(a) * .185, .062); }
      s.limb(col('neck', sp.coat, .05), [.15, 0, .42 + low], [.22, 0, .74 + low], .092, .078); s.band('chain', [.19, 0, .57 + low], [.2, 0, 1], .098, .028, '#ffd34f', .16);
      const h = head(.24, .82, .115); s.ball(h.g, -.02, .05, .1, .06); s.ball(h.g, -.02, -.05, .1, .06); s.ball(h.g, .03, 0, .12, .06);
      for (const k of [-1, 1]) s.limb(col('ear' + k, sp.coat, .1), [-.04, k * .07, .1], [-.05, k * .1, .22], .03, .018);
      const m = s.ball(col('snout', sp.face, .17), .085, 0, -.03, .07); eyes(s, h, t, { ...o, up: .2, wide: .62 }); s.mark(m, [.9, 0, .35], .022, .015, INK); smile(s, m, -.3, .4); cheeks(s, h, .85);
    },
    sheep() {
      legs(.12, .09, .2, .042, sp.face);
      for (let i = 0; i < 11; i++) { const a = i * 2.4, z = (i / 10) * 1.5 - .6, r = Math.sqrt(Math.max(0, 1 - z * z * .6)); s.ball(coat, -.04 + Math.cos(a) * r * .14, Math.sin(a) * r * .12, .34 + low + z * .12, .125 * puff); } s.ball(coat, -.04, 0, .34 + low, .2);
      const h = head(.2, .44, .115, 'head', sp.face, null); const wig = col('wig', sp.coat, .15, sp.shade); for (const [x, y] of [[-.02, 0], [0, .06], [0, -.06], [.04, 0]]) s.ball(wig, x, y, .1, .058);
      for (const k of [-1, 1]) s.limb(col('ear' + k, sp.face, .1), [-.01, k * .09, .02], [-.03, k * .18, -.02], .034, .024); eyes(s, h, t, { ...o, white: 1 }); smile(s, h, -.4, .2, '#fff'); cheeks(s, h);
    },
    cow() {
      legs(.15, .1, .2, .052, sp.coat, '#7c3f22');
      s.ball(coat, -.13, 0, .35 + low, .19 * puff); s.ball(coat, .06, 0, .36 + low, .2 * puff); s.limb(col('tail', sp.coat), [-.3, 0, .42 + low], [-.37, Math.sin(t * 2) * .06, .2 + low], .018); s.ball(col('tuft', '#a94f1f'), -.37, Math.sin(t * 2) * .06, .17 + low, .04);
      const h = head(.23, .53, .14), m = s.ball(col('snout', sp.face, .14), .1, 0, -.055, .092, .8); for (const k of [-1, 1]) { s.mark(m, [.9, k * .35, .25], .013, .018, '#8a4a3a'); const n = col('horn' + k, '#fff0cf', .1); s.limb(n, [0, k * .1, .09], [0, k * .22, .12], .03, .026); s.limb(n, [0, k * .22, .12], [.02, k * .27, .24], .026, .012); s.limb(col('ear' + k, sp.coat, .08), [-.02, k * .12, .03], [-.03, k * .21, -.01], .035, .022); }
      const hair = col('hair', '#ee9450', .22); for (const y of [-.085, -.03, .03, .085]) s.limb(hair, [.03, y * .7, .13], [.14 - Math.abs(y) * .4, y * 1.15 + Math.sin(t * 2 + y * 9) * .006, -.01 - Math.abs(y) * .3], .036, .022); smile(s, m, -.35, .3); cheeks(s, h, .95, -.3);
    },
    capybara() {
      legs(.15, .09, .16, .05, sp.coat, sp.face); s.ball(coat, -.14, 0, .29 + low, .19 * puff); s.ball(coat, .04, 0, .29 + low, .19 * puff); s.limb(coat, [.05, 0, .32 + low], [.17, 0, .42 + low], .15, .12);
      const h = head(.22, .47, .125); s.limb(h.g, [0, 0, -.01], [.12, 0, -.03], .115, .095); const m = s.ball(col('nose', sp.face, .15), .17, 0, -.02, .078, .95); for (const k of [-1, 1]) { s.ball(col('ear' + k, sp.face, .1), -.05, k * .085, .1, .034); s.mark(m, [.95, k * .3, .3], .013, .017, INK); }
      const lid = !asleep && !happy; for (const k of [-1, 1]) { const n = q => [.62, k * .78 + q * .16, .36]; if (lid) { s.mark(h, n(0), .03, .03, INK); s.line(h, [n(-1.3), n(0), n(1.3)].map(v => [v[0], v[1], .52]), .026, sp.face); } else s.line(h, [-1, 0, 1].map(q => [.62, k * .78 + q * .16, .36 + (q ? 0 : happy ? .12 : -.12)]), .018, INK); } smile(s, m, -.35, .35); cheeks(s, h, 1, -.1);
      const f = s.ball(col('fruit', '#ff9d2e', .3), -.01, 0, .185 + Math.sin(t * 2) * .003, .072); s.limb(col('leaf', '#46b05c', .32), [-.01, 0, .25], [.04, .04, .275], .018, .01); s.mark(f, [.3, -.6, .9], .015, .015, '#ffd08a');
    },
    pig() {
      legs(.13, .09, .16, .045, sp.coat, '#d9607f'); s.ball(coat, -.07, 0, .31 + low, .21 * puff); s.ball(coat, .06, 0, .31 + low, .19 * puff);
      const curl = col('tail', sp.face); for (let i = 0; i < 8; i++) s.ball(curl, -.28 - i * .008, Math.sin(i * 1.1) * .03, .36 + low + Math.cos(i * 1.1) * .03, .015);
      const flap = Math.sin(t * (walk > .3 ? 18 : 3)) * .12; for (const k of [-1, 1]) { const w = col('wing' + k, '#ffffff', .05, '#d3dcf7'); for (let i = 0; i < 3; i++) s.limb(w, [-.02, k * .16, .42 + low], [-.12 - i * .035, k * (.27 - i * .02), .56 - i * .065 + flap + low], .034, .03); }
      const h = head(.2, .43, .14); const m = s.ball(col('snout', sp.face, .15), .125, 0, -.015, .06, .85); for (const k of [-1, 1]) { s.mark(m, [.95, k * .36, .05], .012, .018, '#b8446a'); s.limb(col('ear' + k, sp.face, .1), [-.02, k * .08, .1], [.03, k * .12, .19], .042, .014); } eyes(s, h, t, { ...o, up: .28, wide: .55 }); smile(s, h, -.42, .22); cheeks(s, h, .8, -.15);
    },
    cat() {
      legs(.13, .07, .18, .042, sp.coat, sp.face); s.ball(coat, -.1, 0, .28 + low, .16 * puff); s.ball(coat, .05, 0, .29 + low, .16 * puff); const w = Math.sin(t * 1.8) * .08; const tail = col('tail', sp.coat); if (asleep) for (let i = 0; i < 9; i++) { const a = 2.7 - i * .24; s.ball(tail, -.02 + Math.cos(a) * .27, Math.sin(a) * .23, .07, .045); } else { s.limb(tail, [-.23, 0, .3], [-.36, w * .5, .42], .04); s.limb(tail, [-.36, w * .5, .42], [-.33, w, .6], .04, .035); }
      const h = head(.19, asleep ? .36 : .46, .15); for (const k of [-1, 1]) { s.limb(col('ear' + k, sp.coat, .1), [0, k * .085, .09], [.01, k * .115, .2], .052, .012); s.line(h, [[.75, k * .7, -.12], [.6, k * 1.1, -.08]], .008, INK); } const m = s.ball(col('snout', sp.face, .14), .105, 0, -.04, .062, .75); s.mark(m, [.9, 0, .55], .017, .012, '#ff7f9b'); eyes(s, h, t, { ...o, up: .18, wide: .55, size: .036 }); smile(s, m, -.25, .45); cheeks(s, h, .85, -.18);
    },
    hedgehog() {
      legs(.09, .08, .1, .035, sp.face); const spike = col('spike', '#a9807a', -.02); for (let i = 0; i < 34; i++) { const a = i * 2.4, z = i / 34, r = Math.sqrt(1 - z * z), n = [Math.cos(a) * r - .22, Math.sin(a) * r, z]; if (n[0] > .5) continue; s.limb(i % 3 ? spike : coat, [n[0] * .17 - .03, n[1] * .17, .2 + z * .17], [n[0] * .25 - .05, n[1] * .25, .21 + z * .25], .03, .006); } s.ball(coat, -.04, 0, .22 + low * .5, .205 * puff);
      const h = head(.13, .21, .125, 'head', sp.face, null); s.limb(h.g, [.05, 0, -.02], [.15, 0, -.03], .07, .035); s.ball(col('nose', INK, .2), .185, 0, -.02, .028); for (const k of [-1, 1]) s.ball(col('ear' + k, '#e8a98a', .08), -.02, k * .1, .09, .037); eyes(s, h, t, { ...o, up: .25, wide: .55 }); cheeks(s, h, .85, -.1);
    },
    frog() {
      const j = Math.abs(g) * walk; if (!asleep) for (const k of [-1, 1]) { const n = col('leg' + k, sp.coat, -.01); s.ball(n, -.1, k * .17, .12, .1, .9); s.limb(n, [-.08, k * .22, .035], [.08 - j * .16, k * .25, .03], .04); s.limb(col('arm' + k, sp.coat, .05), [.1, k * .12, .18], [.17, k * .14, .035], .036); }
      s.ball(coat, -.02, 0, .2, .2 * puff, .95); const b = s.ball(col('bib', sp.face, .05), .065, 0, .16, .145, .95); s.joint(.02, 0, .33, look, nod); const h = s.ball(col('head', sp.coat, .12), 0, 0, 0, .185, .78);
      for (const k of [-1, 1]) { const e = s.ball(col('eye' + k, sp.coat, .2), .05, k * .1, .125, .066); if (asleep || happy) s.line(e, [[.9, -.5, .1], [.9, 0, happy ? .5 : -.2], [.9, .5, .1]], .018, INK); else { s.mark(e, [.95, k * .1, .15], .05, .05, '#fff'); s.mark(e, [.97, 0, .15], .029, .034, INK); s.mark(e, [.95, .15, .4], .011, .011, '#fff'); } } smile(s, h, -.12, .6); cheeks(s, h, .8, -.05);
      const cr = col('crown', '#ffd034', .24); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; s.ball(cr, -.03 + Math.cos(a) * .07, Math.sin(a) * .07, .165, .022); if (i % 2 === 0) s.limb(cr, [-.03 + Math.cos(a) * .07, Math.sin(a) * .07, .17], [-.03 + Math.cos(a) * .085, Math.sin(a) * .085, .245], .018, .01); } void b;
    },
    penguin() {
      const wad = g * walk * .06; for (const k of [-1, 1]) s.limb(col('foot' + k, '#ff9a3c'), [.02 + g * k * walk * .06, k * .08, .03], [.13 + g * k * walk * .06, k * .1, .025], .04);
      s.ball(coat, -.02, wad * .3, .24, .19 * puff, 1.1); s.ball(coat, -.02, wad * .6, .4, .16); s.ball(col('bib', sp.face, .05), .06, wad * .4, .25, .15, 1.15); for (const k of [-1, 1]) s.limb(col('wing' + k, sp.coat, .06), [0, k * .17, .4], [-.03, k * (.25 + Math.abs(g) * walk * .08), .2 + Math.abs(g) * walk * .06], .05, .03);
      const h = head(.0, .57, .155); s.ball(col('mask', sp.face, .15), .055, .05, -.02, .105); s.ball(col('mask', sp.face, .15), .055, -.05, -.02, .105); s.limb(col('beak', '#ff9a3c', .22), [.14, 0, -.03], [.21, 0, -.045], .036, .012); const f = { x: .045, y: 0, z: -.01, r: .125, flat: 1, g: col('mask', sp.face, .15) }; eyes(s, f, t, { ...o, up: .2, wide: .5 }); cheeks(s, f, .75, -.12); void h; s.root();
      const tie = col('tie', '#ff4d6d', .14), y = wad * .5; s.ball(tie, .18, y, .425, .022); for (const k of [-1, 1]) s.limb(tie, [.18, y, .425], [.17, y + k * .07, .43], .014, .034);
    },
    bee() {
      const hov = .06 + Math.sin(t * 3) * .015; for (const k of [-1, 1]) for (const x of [-.1, .02, .13]) s.limb(col('leg' + k + x, INK), [x, k * .1, .16], [x + g * k * walk * .04, k * .14, .03], .018);
      s.ball(coat, -.02, 0, .26 + hov * .4, .2 * puff); s.ball(coat, -.12, 0, .26 + hov * .4, .17); const st = [.2, .18]; [-.04, -.17].forEach((x, i) => s.band('stripe' + i, [x, 0, .26 + hov * .4], [1, 0, 0], st[i], .062, INK, .03)); s.limb(col('sting', INK), [-.28, 0, .26 + hov * .4], [-.34, 0, .27 + hov * .4], .022, .006);
      const b = Math.sin(t * (walk > .2 ? 40 : 9)) * .07; for (const k of [-1, 1]) { const w = col('wing' + k, '#dff4ff', .3, '#b4d2ff'); s.limb(w, [-.02, k * .05, .44 + hov * .4], [-.08, k * .22, .58 + b], .04, .085); }
      const h = head(.17, .3, .14, 'head', '#ffdb5c', null); for (const k of [-1, 1]) { const n = col('horn' + k, INK, .1); s.limb(n, [.03, k * .05, .12], [.08, k * .08 + Math.sin(t * 3 + k) * .01, .22], .012); s.ball(n, .085, k * .08 + Math.sin(t * 3 + k) * .01, .23, .026); } eyes(s, h, t, { ...o, size: .038 }); smile(s, h, -.35, .22); cheeks(s, h, .8, -.12);
    },
    goose() {
      for (const k of [-1, 1]) { const q = g * k * walk * .1, n = col('leg' + k, '#ff9a3c'); s.limb(n, [-.03, k * .07, .16], [-.02 + q, k * .07, .025], .022); s.limb(n, [-.02 + q, k * .07, .025], [.07 + q, k * .08, .02], .034, .042); }
      s.ball(coat, -.02, 0, .27, .17 * puff); s.ball(coat, -.14, 0, .28, .14); s.limb(coat, [-.2, 0, .3], [-.34, 0, .4], .09, .02); for (const k of [-1, 1]) s.limb(col('wing' + k, '#eef2ff', .03, '#c4cef0'), [.03, k * .15, .31], [-.21, k * .13, .33], .075, .03);
      s.limb(col('neck', sp.coat, .06, sp.shade), [.09, 0, .3], [.15, 0, .6], .078, .062); s.band('scarf', [.137, 0, .5], [.2, 0, 1], .075, .058, '#3f8df0', .1); const h = head(.17, .67, .105); s.limb(col('beak', '#ff9a3c', .16), [.08, 0, -.015], [.19, 0, -.035], .046, .03); eyes(s, h, t, { ...o, up: .3, wide: .62, size: .03 }); cheeks(s, h, .9, -.15);
      const brow = happy || asleep ? 0 : 1; if (brow) for (const k of [-1, 1]) s.line(h, [[.75, k * .85, .75], [.88, k * .4, .58]], .018, INK);
    },
    tortoise() {
      if (!asleep) [[.17, 1], [.17, -1], [-.17, 1], [-.17, -1]].forEach(([x, k], i) => { const q = Math.sin(t * 6 + i * 2) * walk; s.limb(col('leg' + i, sp.face), [x, k * .15, .12], [x + q * .05, k * .19, .045], .056); });
      s.ball(col('rim', '#e0b060', 0), -.02, 0, .15, .265, .35); const d = s.ball(col('shell', sp.coat, .05), -.02, 0, .17, .235, .95); for (const n of [[0, 0, 1], [.75, 0, .6], [-.75, 0, .6], [.1, .85, .5], [.1, -.85, .5], [-.55, .7, .25], [-.55, -.7, .25], [.65, .7, .22], [.65, -.7, .22]]) s.mark(d, n, .062, .062, '#83cf7a');
      s.limb(col('neck', sp.face, .02), [.2, 0, .17], [.28, 0, .27], .06); const h = head(.32, .33, .115, 'head', sp.face, null); eyes(s, h, t, { ...o, up: .2, wide: .58 }); smile(s, h, -.35, .28); cheeks(s, h, .85, -.12); const b = col('band', '#ff5a5f', .2); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; s.ball(b, Math.cos(a) * .1, Math.sin(a) * .1, .062, .017); }
    },
  })[sp.build]();
  if (flat) for (const q of s.groups.values()) { q.col = q.shade = flat; q.marks.length = 0; }
  s.draw(c); c.restore();
}

/** A border collie. */
export function drawDog(c, t, L, run, yaw = 0, look = 0) {
  const s = new Solid(L, yaw), g = Math.sin(t * 15) * run, dark = '#343a5c', col = (n, k, lift = 0, sh) => s.group(n, k, sh, lift), bob = Math.abs(g) * .05, white = '#ffffff', ws = '#cdd6f2';
  c.save(); c.translate(0, L * .36);
  [[.13, .08, 1, white], [.13, -.08, -1, white], [-.17, .08, -1, dark], [-.17, -.08, 1, dark]].forEach(([x, y, k, q], i) => { const m = g * k; s.limb(col('leg' + i, q, 0, q === white ? ws : undefined), [x, y, .22 + bob], [x + m * .13, y, .04 + Math.max(0, m) * .06], .046); s.ball(col('paw' + i, white, .02, ws), x + m * .13 + .012, y, .04 + Math.max(0, m) * .06, .05, .75); });
  const body = col('body', dark); s.ball(body, -.15, 0, .3 + bob, .15); s.ball(body, 0, 0, .32 + bob, .16); s.ball(col('chest', white, .02, ws), .12, 0, .3 + bob, .145);
  const w = Math.sin(t * 9) * (.1 + run * .05); s.limb(col('tail', dark), [-.27, 0, .34 + bob], [-.42, w, .48 + bob], .045, .06); s.ball(col('tip', white, .02, ws), -.47, w * 1.25, .53 + bob, .055);
  s.limb(col('neck', white, .04, ws), [.12, 0, .36 + bob], [.2, 0, .5 + bob], .1, .09); s.band('collar', [.165, 0, .44 + bob], [.45, 0, 1], .102, .042, '#ff5a5f', .1); s.ball(col('tag', '#ffd034', .16), .27, 0, .385 + bob, .028);
  s.joint(.23, 0, .6 + bob, look, Math.sin(t * 2) * .03); const h = s.ball(col('head', dark, .14), 0, 0, 0, .165); const m = s.ball(col('snout', white, .18, ws), .135, 0, -.045, .082, .85); s.ball(m.g, .075, 0, -.06, .085); s.ball(col('nose', INK, .24), .215, 0, -.02, .03);
  s.limb(col('blaze', white, .16, ws), [.13, 0, .09], [.05, 0, .15], .026, .02); for (const k of [-1, 1]) { const e = col('ear' + k, '#272b48', .13); s.limb(e, [-.02, k * .1, .12], [-.03, k * .15, .22 - g * .02], .05, .032); s.limb(e, [-.03, k * .15, .22 - g * .02], [.05, k * .175, .19 - g * .03], .03, .018); }
  const f = { ...h, r: .168 }; eyes(s, f, t, { wide: .62, up: .36, size: .034, white: 1, seed: .4 }); cheeks(s, f, .9, -.16); s.limb(col('tongue', '#ff7f9b', .2), [.17, 0, -.1], [.19, .01, -.155 - Math.abs(Math.sin(t * 7)) * .012], .026); s.draw(c); c.restore();
}

/** The angler: a capybara in a straw hat, sitting at the end of a dock and facing up the lake. */
export function drawAngler(c, t, L, yaw, look, pull) {
  const s = new Solid(L, yaw), col = (n, k, lift = 0) => s.group(n, k, undefined, lift), lean = -pull * .07; s.ball(col('body', '#b98053'), 0, 0, .2, .2); s.ball(col('body', '#b98053'), .01 + lean * .5, 0, .33, .165); s.ball(col('vest', '#ff6b57', .02), .0 + lean * .4, 0, .27, .19);
  for (const k of [-1, 1]) { s.limb(col('leg' + k, '#9a6440'), [.1, k * .12, .08], [.25, k * .13, .05], .062); s.limb(col('arm' + k, '#b98053', .08), [.05 + lean, k * .15, .34], [.24 + lean * 1.5, k * .03, .32], .048); }
  s.joint(.04 + lean, 0, .53, look, 0); const h = s.ball(col('head', '#b98053', .12), 0, 0, 0, .135); s.limb(h.g, [0, 0, 0], [.12, 0, -.02], .12, .095); const m = s.ball(col('nose', '#9a6440', .16), .17, 0, 0, .075); for (const k of [-1, 1]) { s.mark(h, [.62, k * .78, .3], .028, .034, INK); s.mark(m, [.95, k * .3, .3], .012, .016, INK); s.ball(col('ear' + k, '#9a6440', .1), -.06, k * .11, .07, .034); } smile(s, m, -.35, .35);
  s.ball(col('brim', '#ffd98a', .3), -.02, 0, .1, .23, .16); s.ball(col('ribbon', '#ff5a5f', .33), -.02, 0, .135, .13, .5); s.ball(col('crown', '#ffd98a', .36), -.02, 0, .175, .122, .7); s.draw(c);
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

export const ALL = [...FISH, ...THINGS, ...BOATS, ...HERD, ...SHAPES];

/** Draws any entry centred on the origin, about L units long. Solid things turn slowly on the spot. */
export function drawItem(c, it, t, L, turn = true) {
  if (it.kind === 'fish') drawFish(c, it, t, L, { effort: .7 });
  else if (it.kind === 'beast') drawBeast(c, it, t, L, { asleep: it.sleepy, yaw: turn ? .75 + Math.sin(t * .7) * .75 : .75 });
  else if (it.kind === 'shape') drawShape(c, it, L * .8);
  else { const a = turn ? Math.sin(t * .6) * .7 - .35 : -.35; c.save(); c.translate(0, L * (it.rise ? .14 : .06)); if (it.kind === 'boat') drawBoat(c, it, L, a); else drawStack(c, it, L, it.paint, { a, high: it.high ?? .12, tilt: .8 }); c.restore(); }
}
export const cm = L => L < 100 ? `${Math.round(L)} cm` : `${(L / 100).toFixed(2)} m`;
export { lerp };
