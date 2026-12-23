import { TAU, rng, clamp, lerp } from './core.js';

const blob = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const poly = (c, pts) => { c.beginPath(); pts.forEach(p => c.lineTo(...p)); c.closePath(); c.fill(); };

/* ---------- fish, seen from above, nose towards +x ---------- */

const F = (id, name, note, o) => ({ id, name, note, place: 'lake', kind: 'fish', size: [20, 40], girth: .17, tail: 'fork', pace: 1, shy: .5, pull: .5, fins: 1, ...o });
export const FISH = [
  F('marmalade', 'Marmalade', 'Sticks to the shallows. Leaves slightly sweeter than it arrived.', { size: [22, 38], base: '#f08a24', back: '#c95a12', mark: '#ffd27a', pattern: 'spots' }),
  F('butterknife', 'Butter Knife', 'Thin, polite, and always the last one left in the drawer.', { size: [18, 34], girth: .09, base: '#d9e6ec', back: '#8fa8b8', mark: '#ffffff', pattern: 'line', pace: 1.5 }),
  F('pyjama', 'Pyjama Carp', 'Stripes all over. Has not been properly awake since spring.', { size: [40, 66], girth: .22, base: '#fff3e2', back: '#e9d3bd', mark: '#3e6fb0', pattern: 'stripes', tail: 'fan', pace: .55, pull: .6 }),
  F('trafficcone', 'Traffic Cone', 'Everyone swims around it without knowing why.', { size: [20, 32], girth: .2, base: '#ff6a2b', back: '#e04d14', mark: '#ffffff', pattern: 'bands' }),
  F('librarian', 'The Librarian', 'Shushes the ducks. Knows exactly where everything is.', { size: [44, 70], girth: .15, base: '#7e8b8c', back: '#4f5c62', mark: '#b9c6c4', pattern: 'scales', shy: .8, pull: .5 }),
  F('smalltalk', 'Small Talk', 'Mentions the weather, then goes.', { size: [8, 14], base: '#8fd0c8', back: '#4a9a98', mark: '#e6fff8', pattern: 'line', pace: 1.4, shy: .2, pull: .15 }),
  F('patches', 'Patches', 'No two are alike, and each one has checked.', { size: [38, 64], girth: .21, base: '#fffaf2', back: '#eadfd2', mark: '#e4502e', pattern: 'patches', tail: 'fan', pace: .7 }),
  F('inkwell', 'Inkwell', 'Dropped once. Never quite came out.', { size: [30, 52], girth: .2, base: '#2b3354', back: '#171c33', mark: '#6474b4', pattern: 'spots', tail: 'fan' }),
  F('hiccup', 'Hiccup', 'Swims in jerks. Has tried holding its breath.', { size: [16, 28], girth: .2, base: '#f7d154', back: '#d9a420', mark: '#a9670f', pattern: 'bands', jerk: 1, pace: 1.3 }),
  F('badpenny', 'Bad Penny', 'Put it back all you like.', { size: [14, 24], girth: .26, base: '#c9793f', back: '#8a4a22', mark: '#f0b27c', pattern: 'scales', shy: .1 }),
  F('grandpa', 'Grandpa Pike', 'Was here before the lake, and will tell you so.', { size: [80, 124], girth: .11, base: '#8c9a55', back: '#56642f', mark: '#d2d796', pattern: 'spots', shy: .7, pull: 1, pace: .8, rare: .5 }),
  F('blush', 'Blush', 'Turns pinker the longer you look.', { size: [18, 30], base: '#ffb3c1', back: '#e67d98', mark: '#fff0f3', pattern: 'patches', when: ['dawn', 'evening'] }),
  F('midnight', 'Midnight Snack', 'Only out after dark. Never admits what it ate.', { size: [26, 48], girth: .19, base: '#5647a8', back: '#2e2470', mark: '#ffe27a', pattern: 'spots', when: ['night'], shy: .3 }),
  F('umbrella', 'Umbrella Ray', 'Opens when it rains.', { size: [60, 96], girth: .42, base: '#5f86b8', back: '#33557f', mark: '#cfe2f5', pattern: 'spots', tail: 'whip', weather: ['rain'], pace: .6, pull: .8 }),
  F('foghorn', 'Foghorn', 'You hear about it first, and see it a good while later.', { size: [50, 82], girth: .24, base: '#dfe7e6', back: '#a9b9bd', mark: '#ffffff', pattern: 'patches', tail: 'fan', weather: ['mist'], pace: .5, pull: .7 }),
  F('confetti', 'Confetti', 'Late to every party. Brings its own.', { size: [16, 30], base: '#8fe0c0', back: '#3da98d', mark: '#ff7fa8', pattern: 'spots', weather: ['petals'], pace: 1.2 }),
  F('landlord', 'The Landlord', 'Owns the deep end. Lets you stay.', { size: [140, 190], girth: .23, base: '#3f5a5e', back: '#22383d', mark: '#7fa09c', pattern: 'scales', tail: 'fan', shy: .9, pull: 1.2, pace: .45, rare: .28 }),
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

/* ---------- boats, bow towards +x ---------- */

const hull = (c, L, w, col, inner) => {
  const path = k => { c.beginPath(); c.moveTo(L * .5 * k, 0); c.bezierCurveTo(L * .3 * k, -w * k, -L * .2 * k, -w * 1.08 * k, -L * .46 * k, -w * .72 * k); c.quadraticCurveTo(-L * .5 * k, 0, -L * .46 * k, w * .72 * k); c.bezierCurveTo(-L * .2 * k, w * 1.08 * k, L * .3 * k, w * k, L * .5 * k, 0); c.fill(); };
  c.fillStyle = col; path(1); if (inner) { c.fillStyle = inner; path(.84); }
};
const B = (id, name, note, len, heavy, paint) => ({ id, name, note, place: 'river', kind: 'boat', len, heavy, paint });
export const BOATS = [
  B('paper', 'Paper Boat', 'Made from page four of something important.', 46, .5, (c, L) => { hull(c, L, L * .24, '#fbfdff'); c.fillStyle = '#d5e0e8'; poly(c, [[L * .48, 0], [0, -L * .03], [-L * .46, 0], [0, L * .24]]); c.fillStyle = '#eef4f7'; poly(c, [[L * .2, 0], [0, -L * .12], [-L * .2, 0], [0, L * .12]]); c.strokeStyle = '#a7bac7'; c.lineWidth = 1; c.beginPath(); c.moveTo(-L * .46, 0); c.lineTo(L * .48, 0); c.stroke(); }),
  B('rowboat', 'Rowing Boat', 'Slipped its knot. Regrets nothing.', 62, .8, (c, L) => { hull(c, L, L * .2, '#b34a36', '#e8c08e'); c.fillStyle = '#9c6a3e'; for (const x of [-.25, .02, .24]) c.fillRect(L * x, -L * .15, L * .06, L * .3); c.strokeStyle = '#f2dfbd'; c.lineWidth = L * .035; c.beginPath(); c.moveTo(-L * .2, -L * .12); c.lineTo(L * .22, -L * .05); c.moveTo(-L * .2, L * .12); c.lineTo(L * .22, L * .06); c.stroke(); }),
  B('swan', 'Swan Pedalo', 'Seats two. Tolerates one.', 74, 1.1, (c, L) => { c.fillStyle = '#fff'; blob(c, -L * .08, 0, L * .4, L * .27); c.fillStyle = '#dfe9ee'; blob(c, -L * .16, -L * .19, L * .27, L * .08, .12); blob(c, -L * .16, L * .19, L * .27, L * .08, -.12); c.fillStyle = '#5fa8c2'; c.beginPath(); c.roundRect(-L * .26, -L * .12, L * .26, L * .24, 4); c.fill(); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = L * .1; c.beginPath(); c.moveTo(L * .16, 0); c.lineTo(L * .36, 0); c.stroke(); c.fillStyle = '#fff'; blob(c, L * .38, 0, L * .09, L * .075); c.fillStyle = '#ef7d2d'; poly(c, [[L * .44, -L * .035], [L * .55, 0], [L * .44, L * .035]]); }),
  B('bathtub', 'Bathtub', 'Occupied, technically.', 60, 1.2, (c, L) => { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-L * .46, -L * .25, L * .92, L * .5, L * .24); c.fill(); c.fillStyle = '#9edbe4'; c.beginPath(); c.roundRect(-L * .38, -L * .18, L * .76, L * .36, L * .18); c.fill(); c.fillStyle = 'rgba(255,255,255,.92)'; for (const [x, y, r] of [[-.2, -.06, .09], [-.08, .06, .1], [.05, -.05, .08], [-.26, .07, .06]]) blob(c, L * x, L * y, L * r, L * r); c.save(); c.translate(L * .2, L * .03); drawDuck(c, L * .24); c.restore(); c.fillStyle = '#c0a24c'; blob(c, L * .43, 0, L * .035, L * .08); }),
  B('tug', 'Little Tug', 'Has pulled bigger things than this.', 72, 1.5, (c, L) => { hull(c, L, L * .24, '#20485e', '#d8a55c'); c.fillStyle = '#f5efe0'; c.beginPath(); c.roundRect(-L * .14, -L * .14, L * .32, L * .28, 5); c.fill(); c.fillStyle = '#7fc0cc'; c.fillRect(L * .1, -L * .11, L * .05, L * .22); c.fillStyle = '#e04f38'; blob(c, -L * .24, 0, L * .09, L * .09); c.fillStyle = '#2a2f36'; blob(c, -L * .24, 0, L * .05, L * .05); }),
  B('canoe', 'Canoe', 'Goes equally well in either direction, and does.', 78, .7, (c, L) => { c.fillStyle = '#3f8a62'; c.beginPath(); c.moveTo(L * .5, 0); c.quadraticCurveTo(0, -L * .24, -L * .5, 0); c.quadraticCurveTo(0, L * .24, L * .5, 0); c.fill(); c.fillStyle = '#e6cf9c'; c.beginPath(); c.moveTo(L * .4, 0); c.quadraticCurveTo(0, -L * .165, -L * .4, 0); c.quadraticCurveTo(0, L * .165, L * .4, 0); c.fill(); c.fillStyle = '#8a5d35'; for (const x of [-.2, 0, .18]) c.fillRect(L * x, -L * .075, L * .03, L * .15); }),
  B('ring', 'Pool Ring', 'A long way from the pool.', 52, .4, (c, L) => { for (let i = 0; i < 8; i++) { c.strokeStyle = i % 2 ? '#fff' : '#ff6f7d'; c.lineWidth = L * .2; c.beginPath(); c.arc(0, 0, L * .33, i * TAU / 8, (i + 1.03) * TAU / 8); c.stroke(); } c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = L * .035; c.beginPath(); c.arc(0, 0, L * .37, 3.4, 4.9); c.stroke(); }),
  B('sail', 'Small Yacht', 'Named after somebody\'s aunt.', 80, .9, (c, L) => { hull(c, L, L * .16, '#fdfdf8', '#dcb47c'); c.fillStyle = '#ffd34f'; c.beginPath(); c.moveTo(L * .1, 0); c.quadraticCurveTo(-L * .15, -L * .3, -L * .42, -L * .24); c.lineTo(L * .1, 0); c.fill(); c.fillStyle = '#f36b4f'; c.beginPath(); c.moveTo(L * .44, 0); c.quadraticCurveTo(L * .24, -L * .2, L * .1, -L * .16); c.lineTo(L * .1, 0); c.fill(); c.fillStyle = '#6a4a2f'; blob(c, L * .1, 0, L * .022, L * .022); }),
  B('ferry', 'Island Ferry', 'Eleven minutes late since it was built.', 108, 2.2, (c, L) => { hull(c, L, L * .19, '#f4f7f4', '#4e9aa6'); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-L * .32, -L * .13, L * .52, L * .26, 5); c.fill(); for (let i = 0; i < 5; i++) { c.fillStyle = ['#e4604a', '#f2bd43', '#4178a8', '#73a95c', '#d88bb0'][i]; c.beginPath(); c.roundRect(-L * .28 + i * L * .09, -L * .085, L * .065, L * .17, 3); c.fill(); } c.fillStyle = '#24465c'; c.fillRect(L * .22, -L * .09, L * .06, L * .18); }),
  B('banana', 'Banana Boat', 'Not a boat. Not a banana.', 74, .6, (c, L) => { c.strokeStyle = '#f7cd35'; c.lineCap = 'round'; c.lineWidth = L * .19; c.beginPath(); c.moveTo(-L * .38, L * .06); c.quadraticCurveTo(0, -L * .15, L * .38, L * .06); c.stroke(); c.strokeStyle = '#fbe48a'; c.lineWidth = L * .05; c.beginPath(); c.moveTo(-L * .34, L * .02); c.quadraticCurveTo(0, -L * .18, L * .34, L * .02); c.stroke(); c.fillStyle = '#6e5424'; blob(c, L * .46, L * .09, L * .04, L * .05); c.fillStyle = '#3a78a0'; for (const x of [-.2, 0, .2]) blob(c, L * x, -L * .03 + Math.abs(x) * L * .1, L * .035, L * .06); }),
  B('raft', 'Raft', 'Four barrels and an opinion.', 64, 1, (c, L) => { for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#b98a55' : '#a87643'; c.beginPath(); c.roundRect(-L * .44 + (i % 3) * 2, -L * .33 + i * L * .11, L * .86, L * .1, L * .04); c.fill(); } c.fillStyle = '#6e4b2a'; c.fillRect(-L * .28, -L * .33, L * .05, L * .65); c.fillRect(L * .2, -L * .33, L * .05, L * .65); c.fillStyle = '#fff'; c.save(); c.rotate(.2); c.fillRect(-L * .12, -L * .13, L * .24, L * .22); c.fillStyle = '#d9574a'; blob(c, 0, -L * .02, L * .06, L * .06); c.restore(); }),
  B('cake', 'Birthday Cake', 'Happy birthday to whoever is downstream.', 56, 1, (c, L) => { c.fillStyle = '#d7e6ee'; blob(c, 0, 0, L * .48, L * .47); c.fillStyle = '#f7a9bd'; blob(c, 0, 0, L * .38, L * .37); c.fillStyle = '#fff'; for (let i = 0; i < 12; i++) blob(c, Math.cos(i * TAU / 12) * L * .33, Math.sin(i * TAU / 12) * L * .32, L * .06, L * .06); for (let i = 0; i < 5; i++) { const x = Math.cos(i * TAU / 5) * L * .17, y = Math.sin(i * TAU / 5) * L * .17; c.fillStyle = '#4d9cc4'; blob(c, x, y, L * .035, L * .035); c.fillStyle = '#ffdf5e'; blob(c, x + 1, y - 1, L * .02, L * .02); } c.fillStyle = '#c8384a'; blob(c, 0, 0, L * .05, L * .05); }),
];

/* ---------- the herd ---------- */

const H = (id, name, note, o) => ({ id, name, note, place: 'hill', kind: 'beast', len: 58, speed: 1, flock: 1, nerve: 150, neck: .24, wool: 1, ...o });
export const HERD = [
  H('biscuit', 'Biscuit', 'Follows whoever is in front, including the dog.', { coat: '#d9a066', shade: '#b97e45', face: '#e9c396' }),
  H('oatmilk', 'Oat Milk', 'Has never once been in a hurry.', { coat: '#fbf3e3', shade: '#ddcdb2', face: '#e8d5b8', speed: .8 }),
  H('burnttoast', 'Burnt Toast', 'Forgotten about for a minute, and it shows.', { coat: '#4b3a35', shade: '#2e2320', face: '#7b6358' }),
  H('domino', 'Domino', 'If this one goes, they all go.', { coat: '#fff', shade: '#d6dcdf', face: '#fff', spots: '#2c2f38', flock: 1.7 }),
  H('mayor', 'The Mayor', 'Will not be rushed by a dog.', { coat: '#a9672f', shade: '#7e471c', face: '#dba673', len: 72, neck: .32, speed: .72, nerve: 100 }),
  H('gerald', 'Gerald', 'A goose. Applied for the position and was accepted.', { coat: '#fff', shade: '#d3dde2', face: '#fff', len: 40, goose: 1, speed: 1.45, flock: .2, nerve: 185 }),
  H('nope', 'Nope', 'A goat. Goes left when you mean right.', { coat: '#c9ccc6', shade: '#94998f', face: '#5a5a56', len: 50, horns: 1, wool: .35, contrary: 1, flock: .3, speed: 1.2 }),
  H('cloud', 'Lost Cloud', 'A sheep, on closer inspection.', { coat: '#f7fafb', shade: '#cfd9de', face: '#32343c', len: 50, neck: .06, wool: 1.5 }),
  H('nap', 'Nap', 'Asleep. Try a bark.', { coat: '#b9a3c4', shade: '#927a9f', face: '#dccfe2', sleepy: 1, speed: .9 }),
  H('sprint', 'Sprint', 'A tortoise. The name was somebody\'s idea of a joke.', { coat: '#7c8f4a', shade: '#55672c', face: '#b3b87a', len: 42, shell: 1, speed: .42, nerve: 120, flock: .2 }),
];
/** Stands upright with its feet at y = .36 L. `face` runs from -1 (left) to 1 (right). */
export function drawBeast(c, sp, t, L, { walk = 0, face = 1, asleep = false, happy = false } = {}) {
  const stride = Math.sin(t * 11) * walk, hop = asleep ? 0 : Math.abs(Math.sin(t * 11)) * walk * .045 * L, breathe = 1 + Math.sin(t * (asleep ? 1.5 : 2.3)) * (asleep ? .03 : .012);
  const legCol = sp.leg ?? sp.shade, flip = Math.abs(face) < .16 ? .16 * (Math.sign(face) || 1) : face;
  const leg = (x, k, far) => { c.fillStyle = far ? sp.shade : legCol; c.beginPath(); c.roundRect(L * x + stride * k * L * .06 - L * .042, L * .14, L * .084, L * .22 - Math.max(0, stride * k) * L * .06, L * .04); c.fill(); };
  const eye = (x, y, r = .026) => {
    if (asleep || happy) { c.strokeStyle = '#2a2430'; c.lineWidth = L * .017; c.lineCap = 'round'; c.beginPath(); c.arc(L * x, L * (y + (asleep ? -.008 : .012)), L * r, asleep ? .25 : Math.PI + .25, asleep ? Math.PI - .25 : TAU - .25); c.stroke(); return; }
    const shut = (t * .37 + sp.name.length * .13) % 1 > .965 ? .15 : 1; c.fillStyle = '#2a2430'; blob(c, L * x, L * y, L * r, L * r * 1.15 * shut); c.fillStyle = '#fff'; if (shut === 1) blob(c, L * (x + .009), L * (y - .012), L * r * .36, L * r * .36);
  };
  const cheek = (x, y) => { c.fillStyle = 'rgba(255,120,130,.42)'; blob(c, L * x, L * y, L * .032, L * .021); };
  const fluff = (x, y, rx, ry, n, bump, col) => { c.fillStyle = col; blob(c, L * x, L * y, L * rx, L * ry); for (let i = 0; i < n; i++) { const a = i / n * TAU + .2; blob(c, L * (x + Math.cos(a) * rx * .86), L * (y + Math.sin(a) * ry * .84), L * bump, L * bump); } };
  c.save(); c.scale(flip, 1); c.translate(0, -hop);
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
export function drawDog(c, t, L, run, face = 1) {
  const s = Math.sin(t * 15) * run, hop = Math.abs(s) * L * .06, dark = '#30343f', flip = Math.abs(face) < .16 ? .16 * (Math.sign(face) || 1) : face;
  c.save(); c.scale(flip, 1); c.translate(0, -hop);
  const leg = (x, k, col) => { c.save(); c.translate(L * x, L * .1); c.rotate(-s * k * .7); c.fillStyle = col; c.beginPath(); c.roundRect(-L * .045, 0, L * .09, L * .26, L * .045); c.fill(); c.restore(); };
  leg(-.23, -1, '#1f222a'); leg(.13, 1, '#d5dade');
  c.save(); c.translate(-L * .3, -L * .02); c.rotate(-.5 + Math.sin(t * 10) * .28); c.fillStyle = dark; blob(c, -L * .15, 0, L * .18, L * .068); c.fillStyle = '#fff'; blob(c, -L * .27, 0, L * .065, L * .048); c.restore();
  c.fillStyle = dark; blob(c, -L * .06, L * .03, L * .31, L * .16, -.05); c.fillStyle = '#fff'; blob(c, L * .15, L * .055, L * .12, L * .145); leg(-.16, 1, dark); leg(.19, -1, '#fff');
  c.save(); c.translate(L * .25, -L * .17 + s * L * .015); c.fillStyle = '#1f222a'; blob(c, -L * .11, -L * .1, L * .055, L * .1, -.5); c.fillStyle = dark; blob(c, 0, 0, L * .175, L * .165); c.fillStyle = '#fff'; blob(c, L * .06, -L * .075, L * .034, L * .1, .1); blob(c, L * .11, L * .05, L * .12, L * .085);
  c.fillStyle = dark; blob(c, L * .03, -L * .155, L * .05, L * .085, .45); c.fillStyle = '#fff'; blob(c, L * .035, -L * .012, L * .036, L * .038); c.fillStyle = '#1b1d24'; blob(c, L * .042, -L * .01, L * .027, L * .031); c.fillStyle = '#fff'; blob(c, L * .051, -L * .021, L * .01, L * .01);
  c.fillStyle = '#1b1d24'; blob(c, L * .215, L * .015, L * .032, L * .025); c.fillStyle = 'rgba(255,120,130,.45)'; blob(c, L * .035, L * .065, L * .032, L * .02); c.fillStyle = '#ff7f8c'; blob(c, L * .15, L * .125, L * .03, L * .042); c.restore();
  c.strokeStyle = '#ef5a45'; c.lineWidth = L * .05; c.lineCap = 'round'; c.beginPath(); c.arc(L * .19, -L * .1, L * .15, .75, 2.0); c.stroke(); c.fillStyle = '#ffd35a'; blob(c, L * .225, L * .06, L * .028, L * .028); c.restore();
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

/** Draws any entry centred on the origin, L units long. */
export function drawItem(c, it, t, L, flat) {
  if (it.kind === 'fish') drawFish(c, it, t, L, { flat, effort: .7 });
  else if (it.kind === 'beast') drawBeast(c, it, t, L, { asleep: it.sleepy });
  else if (it.kind === 'shape') drawShape(c, it, L * .8);
  else it.paint(c, L);
}
export const cm = L => L < 100 ? `${Math.round(L)} cm` : `${(L / 100).toFixed(2)} m`;
export { lerp };
