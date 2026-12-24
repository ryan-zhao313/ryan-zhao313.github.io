import { puffy } from './puffy.js';
import { TAU, clamp } from './math.js';

const INK = '#2a2140';
/* Side on, nose towards +x and back towards -y, in units of the fish's length. `top` marks the one seen from above. `span` is half its height, fins included. */
const F = (id, name, note, base, back, o, draw) => ({ id, name, note, base, back, place: 'lake', kind: 'fish', pace: 1, draw, ...o });
export const FISH = [
  F('crumb', 'Crumb', 'The smallest fish in the lake. Has big plans.', '#ffdd6e', '#ffb53d', { size: [7, 12], span: .3, pace: 1.5 }, d => {
    d.tail(-.2, .13); d.oval(d.base, .06, 0, .28, .25); d.pec(.0, .08, .07); d.face(.18, -.04, .042);
  }),
  F('blush', 'Blush', 'Turns pinker the longer you look.', '#ffb3c8', '#ff8bab', { size: [13, 20], span: .36, pace: 1.1 }, d => {
    d.tail(-.28, .12); d.fin(.0, -.22, .11, .07, -2.5); d.oval(d.base, .05, 0, .34, .27); d.pec(-.03, .08, .08); d.face(.23, -.05, .036, 1.5);
  }),
  F('smalltalk', 'Small Talk', 'Mentions the weather, then goes.', '#8edcd6', '#4fb3b0', { size: [9, 15], span: .37, pace: 1.4 }, d => {
    d.tail(-.27, .12); d.path(d.base, 'M-.16 .12 Q-.13 .28 -.24 .35 Q-.05 .34 .05 .2Z'); d.oval(d.base, .05, 0, .33, .25); for (const x of [-.18, -.08, .02]) d.oval('#fff', x, .0, .03, .03); d.face(.22, -.05, .038);
  }),
  F('confetti', 'Confetti', 'Late to every party. Brings its own.', '#7fe3c4', '#3fc4a0', { size: [15, 23], span: .42, pace: 1.3, weather: ['petals'] }, d => {
    d.tail(-.26, .11); d.fin(.0, -.22, .15, .06, -2.25); d.fin(.0, .22, .13, .05, 2.25); d.oval(d.base, .06, 0, .3, .28); d.clip(() => { for (const [x, y, col] of [[-.12, -.1, '#ff9cbb'], [-.1, .12, '#ffe07a'], [.03, -.17, '#ffe07a']]) d.oval(col, x, y, .04, .04); }); d.face(.2, -.04, .036);
  }),
  F('badpenny', 'Bad Penny', 'Put it back all you like.', '#eba566', '#c97b3c', { size: [15, 24], span: .34, pace: 1.1 }, d => {
    d.tail(-.27, .12); d.oval(d.back, .05, 0, .31, .31); d.oval(d.base, .05, 0, .25, .25); d.line('#ffd3a3', .028, [-.12, -.05], [-.09, -.14], [-.0, -.18]); d.pec(-.02, .08, .07); d.face(.17, -.04, .038);
  }),
  F('trafficcone', 'Traffic Cone', 'Everyone swims around it without knowing why.', '#ff7a3d', '#e2571f', { size: [22, 32], span: .34, pace: .9 }, d => {
    d.tail(-.32, .1); d.path(d.base, 'M.36 -.12 Q.47 -.09 .47 0 Q.47 .09 .36 .12 L-.24 .27 L-.24 -.27Z'); d.clip(() => { d.line('#fff', .1, [-.07, -.3], [-.04, 0], [-.07, .3]); }); d.box(d.back, -.31, -.31, .1, .62, .045); d.face(.24, -.035, .032);
  }),
  F('hiccup', 'Hiccup', 'Swims in jerks. Has tried holding its breath.', '#b4dd6c', '#86bd45', { size: [24, 34], span: .3, jerk: 1, pace: 1.2, hooked: 'hiccup' }, d => {
    d.tail(-.32, .11); d.fin(.0, -.16, .1, .06, -2.5); d.oval(d.base, .05, 0, .38, .2); d.belly('#e0f3b4', .08, .17, .3, .11); d.pec(-.02, .05, .07); d.face(.27, -.04, .032);
  }),
  F('butterknife', 'Butter Knife', 'Thin, polite, and always the last one left in the drawer.', '#dfeaf0', '#e9b46c', { size: [26, 38], span: .19, pace: 1.5 }, d => {
    d.line(d.back, .115, [-.08, 0], [-.26, d.wag * .4], [-.44, d.wag]); for (const x of [-.2, -.34]) d.oval('#fff3dc', x, d.wag * (x < -.3 ? .72 : .32), .018, .018); d.path(d.base, 'M-.12 -.075 L.24 -.12 Q.47 -.12 .47 .0 Q.46 .1 .3 .105 L-.12 .08 Q-.16 0 -.12 -.075Z'); d.clip(() => d.line('#b9ccd6', .02, [-.1, .058], [.2, .078], [.44, .06])); d.face(.31, -.035, .026);
  }),
  F('marmalade', 'Marmalade', 'Sticks to the shallows. Leaves slightly sweeter than it arrived.', '#ff9f43', '#ffc078', { size: [30, 42], span: .34 }, d => {
    d.tail(-.08, .2, .5); d.fin(.12, -.18, .12, .07, -2.5); d.oval(d.base, .16, 0, .28, .22); d.pec(.08, .07, .08); d.face(.3, -.04, .032);
  }),
  F('nigiri', 'Nigiri', 'Got away once. Does not like to talk about it.', '#f8ecd8', '#ff8f66', { size: [34, 46], span: .3, pace: .9 }, d => {
    d.tail(-.33, .12); d.oval(d.base, .05, .05, .37, .19); d.oval(d.back, .03, -.09, .36, .125); d.clip(() => { for (const x of [-.2, .08, .2]) d.line('#ffd0b8', .026, [x, -.24], [x + .05, -.1], [x + .02, .05]); }); d.box('#35544a', -.12, -.215, .11, .452, .03); d.face(.27, .06, .032);
  }),
  F('midnight', 'Midnight Snack', 'Only out after dark. Never admits what it ate.', '#6f63d2', '#5146ad', { size: [34, 48], span: .4, when: ['night'] }, d => {
    d.tail(-.3, .12); d.line(d.back, .026, [.12, -.2], [.2, -.37], [.36, -.3 + d.wag]); d.oval('#ffe98a', .37, -.29 + d.wag, .045, .045); d.oval(d.base, .05, .0, .36, .25); d.pec(-.02, .08, .08); d.face(.25, -.05, .034); d.path('#fff', 'M.288 .04 L.322 .044 L.306 .088Z');
  }),
  F('frills', 'Frills', 'An axolotl. Smiling since birth, and not about to stop.', '#ffc2d8', '#fb86ae', { size: [42, 58], span: .3, pace: .8 }, d => {
    for (const a of [-1.75, -2.25, -2.75]) d.line(d.back, .05, [.22, -.05], [.22 + Math.cos(a) * .24, -.03 + Math.sin(a) * .24 + d.wag * .3]); for (const x of [.05, -.15]) d.oval(d.base, x, .12, .032, .065, .35 + d.wag * 2); d.body(.5, .7, .84, .11, .4); d.oval(d.base, .28, 0, .18, .155); d.face(.33, -.02, .03);
  }),
  F('puff', 'Deep Breath', 'Holding it. Has been for some time.', '#ffd257', '#eda63a', { size: [44, 60], span: .42, pace: .6, hooked: 'swell' }, d => {
    d.tail(-.36, .09); for (let i = 0; i < 9; i++) { const a = 3.5 + i * .3; d.oval(d.back, .02 + Math.cos(a) * .37, Math.sin(a) * .36, .045, .022, a); } d.oval(d.base, .02, 0, .37, .36); d.belly('#fff3cd', .06, .26, .36, .2); d.pec(-.06, .06, .08); d.face(.22, -.06, .034, 1.3);
  }),
  F('inkwell', 'Inkwell', 'Dropped once. Never quite came out.', '#a58be8', '#8267cb', { size: [44, 62], span: .34, pace: .7 }, d => {
    for (let i = 0; i < 4; i++) { const k = i - 1.5, w = Math.sin(d.sway * .8 + i) * .04; d.line(i % 2 ? d.base : d.back, .1, [.05, k * .1], [-.14, k * .13 + w], [-.3 + Math.abs(k) * .03, k * .165 - w]); } d.oval(d.base, .16, 0, .27, .24); d.face(.27, -.02, .034);
  }),
  F('librarian', 'The Librarian', 'Shushes the ducks. Knows exactly where everything is.', '#b9a7d6', '#8f7bb5', { size: [46, 68], span: .34, pace: .6 }, d => {
    d.tail(-.34, .12); d.oval(d.back, .12, -.25, .085, .075); d.oval(d.base, .05, 0, .37, .23); d.belly('#e8def5', .08, .19, .3, .12); d.pec(-.03, .07, .08); d.line('#f5c451', .018, [.03, -.06], [.17, -.05]); d.oval('#f5c451', .25, -.04, .08, .083); d.oval('#fff', .25, -.04, .063, .066); d.face(.245, -.04, .032);
  }),
  F('pyjama', 'Pyjama Carp', 'Stripes all over. Has not been properly awake since spring.', '#fff8ea', '#7fb0ee', { size: [62, 82], span: .32, pace: .6, hooked: 'doze' }, d => {
    d.tail(-.34, .13); d.fin(.0, -.17, .11, .065, -2.5); d.oval(d.base, .04, 0, .4, .21); d.clip(() => { for (const x of [-.22, -.07, .08]) d.line(d.back, .06, [x, -.3], [x + .035, 0], [x, .3]); }); d.face(.28, -.02, .032, 1, 1);
  }),
  F('patches', 'Patches', 'No two are alike, and each one has checked.', '#ffffff', '#ffab86', { size: [64, 86], span: .3, pace: .7 }, d => {
    d.tail(-.35, .14); d.fin(.0, -.14, .11, .06, -2.5); d.oval(d.base, .04, 0, .41, .18); d.clip(() => { d.oval('#ff8552', .29, -.09, .13, .13); d.oval('#ff8552', -.12, -.07, .14, .12); }); d.pec(.0, .07, .075); d.face(.29, -.02, .03);
  }),
  F('noodle', 'Loose Noodle', 'Slipped off somebody\'s fork.', '#8fd98a', '#62b968', { size: [95, 125], span: .2, pace: .9 }, d => {
    const p = []; for (let i = 0; i <= 16; i++) { const s = i / 16; p.push([.4 - s * .86, Math.sin(s * 8 - d.sway * .8) * .09 * Math.min(1, s * 2.4)]); } d.line(d.base, .1, ...p); d.oval(d.base, .41, 0, .085, .072); d.face(.43, -.015, .019);
  }),
  F('toolbox', 'Toolbox', 'A hammerhead. Offers to fix things nobody has broken.', '#8fb8dd', '#6793bf', { size: [95, 125], span: .31, pace: .9 }, d => {
    d.tail(-.36, .14, .65); d.path(d.back, 'M.1 -.1 Q-.02 -.2 -.09 -.31 Q-.15 -.2 -.13 -.08Z'); d.oval(d.base, .0, .02, .38, .145); d.belly('#dcebf8', .04, .15, .32, .08); d.box(d.base, .27, -.22, .17, .42, .08); d.pec(.0, .08, .08); d.face(.355, -.09, .026);
  }),
  F('grandpa', 'Grandpa Pike', 'Was here before the lake, and will tell you so.', '#a9b86a', '#83934a', { size: [112, 142], span: .24, pace: .7, rare: .6 }, d => {
    d.tail(-.4, .11); d.fin(-.2, -.1, .09, .05, -2.5); d.oval(d.base, .02, 0, .44, .13); d.belly('#dbe3ae', .04, .115, .36, .07); d.pec(.02, .04, .06); d.face(.29, -.03, .025, 1, 0, 1); d.oval('#fff', .4, .045, .065, .03, .5);
  }),
  F('unicorn', 'Toothpick', 'A narwhal, travel size.', '#a5cdf7', '#79abe6', { size: [108, 138], span: .27, horn: 1, pace: .7, rare: .6 }, d => {
    d.tail(-.36, .12, .75); d.path('#fff1cf', 'M.36-.1 L.66-.16 L.4-.03Z'); d.oval(d.base, .04, 0, .4, .2); d.belly('#e2f0ff', .08, .16, .34, .11); d.pec(.0, .08, .08); d.face(.28, -.02, .028);
  }),
  F('foghorn', 'Foghorn', 'You hear about it first, and see it a good while later.', '#dbe6f8', '#a3b7e0', { size: [115, 145], span: .5, pace: .45, weather: ['mist'] }, d => {
    for (const y of [-.17, -.06, .06, .17]) d.oval(d.back, -.29 + Math.abs(y) * .35, y, .07, .065); d.fin(-.1, -.23, .17, .075, -1.85); d.fin(-.1, .23, .17, .075, 1.85); d.oval(d.base, .05, 0, .35, .31); d.pec(-.03, .05, .08); d.face(.25, -.07, .028, 1, 0, 1); d.oval('#7d5f86', .355, .035, .024, .032);
  }),
  F('umbrella', 'Umbrella Ray', 'Opens when it rains.', '#79a8ee', '#5583d3', { size: [128, 162], span: .42, pace: .6, weather: ['rain'], top: 1 }, d => {
    const f = .4 * (1 + d.wag); d.line(d.back, .035, [-.15, 0], [-.35, d.wag], [-.55, -d.wag]); d.path(d.base, `M.33 0 C.33 ${-f * .5} .14 ${-f * .7} .02 ${-f} Q-.06 ${-f * 1.12} -.1 ${-f * .85} C-.12 ${-f * .4} -.2 ${-f * .2} -.24 0 C-.2 ${f * .2} -.12 ${f * .4} -.1 ${f * .85} Q-.06 ${f * 1.12} .02 ${f} C.14 ${f * .7} .33 ${f * .5} .33 0Z`);
    for (const k of [-1, 1]) { d.oval('#b5d0fa', -.02, k * .2, .035, .035); d.eye(.21, k * .09, .026); d.cheek(.16, k * .145, .034); }
  }),
  F('golden', 'Golden Hour', 'Everybody has a story about nearly catching it.', '#ffd84d', '#ffab2e', { size: [46, 60], span: .4, pace: 1.3, golden: 1 }, d => {
    for (const [a, len] of [[-.62, .2], [.62, .2], [0, .17]]) { const r = a + Math.sin(d.sway - 3) * .22; d.oval(d.back, -.24 - Math.cos(r) * len * .85, -Math.sin(r) * len * .85, len, len * .36, r); } d.fin(.06, -.17, .16, .075, -2.4); d.fin(.04, .17, .12, .05, 2.4);
    d.oval(d.base, .08, 0, .34, .22); d.belly('#fff4c2', .12, .18, .3, .12); d.clip(() => { for (const [x, y] of [[-.16, -.06], [-.07, -.12], [-.06, .02], [.02, -.05]]) d.oval('#ffc02e', x, y, .038, .032); }); d.pec(.0, .08, .09); d.face(.28, -.04, .034);
  }),
  F('landlord', 'The Landlord', 'Owns the deep end. Lets you stay.', '#5b98ad', '#427a90', { size: [180, 230], span: .32, pace: .4, rare: .4, hooked: 'tow' }, d => {
    d.tail(-.36, .14, .75); d.oval(d.base, .04, 0, .4, .27); d.belly('#cfe6ea', .08, .2, .36, .16); d.pec(-.02, .09, .1); d.face(.27, -.02, .024);
  }),
];
/** How long to draw one so that it fits a picture, with small ones still looking small. */
export const fitFish = (sp, W, H) => Math.min(W * (sp.horn ? .8 : .95), H / (sp.span * 2)) * clamp(.62 + sp.size[1] / 260, .62, 1);

/** A side-on fish heading left has to turn over to stay the right way up. Eases there, and holds still while it swims straight up or down. */
export function upright(f, dt) {
  const k = Math.cos(f.a); if (Math.abs(k) > .3 || !f.roll) f.rollTo = Math.sign(k) || 1;
  f.roll = f.roll ? f.roll + clamp(f.rollTo - f.roll, -dt * 7, dt * 7) : f.rollTo;
}
export function drawFish(c, sp, t, L, { effort = 1, roll = 1, shadow } = {}) {
  const tall = sp.span + .12, wide = sp.horn ? .72 : .66;
  c.save(); if (!sp.top) c.scale(1, Math.abs(roll) < .3 ? .3 * (Math.sign(roll) || 1) : roll);
  puffy(c, L, p => { p.save(); p.scale(L, L); p.lineCap = p.lineJoin = 'round'; sp.draw(tools(p, sp, t, L, effort)); p.restore(); }, { box: [-.7, -tall, wide, tall], shadow }); c.restore();
}
function tools(c, sp, t, L, effort) {
  const sway = t * (4 + 70 / (L + 14)) * sp.pace, wag = Math.sin(sway - 2.4) * .07 * effort; let last;
  const fill = (col, p) => { c.fillStyle = col; c.fill(p); last = p; }, oval = (col, x, y, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); fill(col, p); };
  const line = (col, w, ...pts) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...pts[0]); if (pts.length === 2) c.lineTo(...pts[1]); else { for (let i = 1; i < pts.length - 2; i++) c.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); c.quadraticCurveTo(...pts.at(-2), ...pts.at(-1)); } c.stroke(); };
  const fin = (x, y, len, w, a) => { const r = a + Math.sign(a) * Math.sin(sway * .6) * .14; oval(sp.back, x + Math.cos(r) * len * .7, y + Math.sin(r) * len * .7, len, w, r); };
  return {
    base: sp.base, back: sp.back, sway, wag, oval, line, fin, path: (col, p) => fill(col, new Path2D(p)), box: (col, x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); fill(col, p); },
    /** The near side fin, lying on the body. */
    pec: (x, y, len) => fin(x, y, len, len * .55, 2.75),
    /** Paints only inside the shape drawn last. */
    clip(paint) { const p = last; c.save(); c.clip(p); paint(); c.restore(); },
    /** A plain fish body from `nose` backwards that bends as it swims. */
    body(p, q, len, g, nose, blunt = 0) {
      const X = s => nose - s * len, mid = s => Math.sin(sway - s * 3.2) * .07 * effort * s * s, wide = s => g * Math.max(Math.sin(Math.PI * clamp(s) ** p) ** q, blunt * (1 - s) * Math.min(1, s * 9)), at = i => (1 - Math.cos(i / 20 * Math.PI)) / 2, pts = [];
      for (let i = 0; i <= 20; i++) pts.push([X(at(i)), mid(at(i)) - (i % 20 ? wide(at(i)) : 0)]); for (let i = 19; i > 0; i--) pts.push([X(at(i)), mid(at(i)) + wide(at(i))]);
      const o = new Path2D(), m = i => { const a = pts[i % pts.length], b = pts[(i + 1) % pts.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; o.moveTo(...m(0)); for (let i = 1; i <= pts.length; i++) o.quadraticCurveTo(...pts[i % pts.length], ...m(i)); fill(sp.base, o);
    },
    tail(x, size, spread = .5) { const a = Math.sin(sway - 3) * .3 * effort; for (const k of [-1, 1]) { const r = a + k * spread; oval(sp.back, x - Math.cos(r) * size * .75, -Math.sin(r) * size * .75, size, size * .5, r); } },
    /** A paler underside, kept inside the body just drawn. */
    belly(col, x, y, rx, ry) { this.clip(() => oval(col, x, y, rx, ry)); },
    eye(x, y, r, asleep) {
      if (asleep) return line(INK, r * .5, [x - r, y - r * .2], [x, y + r], [x + r, y - r * .2]);
      const open = (t * .37 + sp.name.length * .13) % 1 > .965 ? .12 : 1; oval('#fff', x, y, r * 1.6, r * 1.7 * open); oval(INK, x + r * .42, y, r * .95, r * 1.08 * open);
    },
    cheek: (x, y, r) => oval('rgba(255,110,130,.42)', x, y, r * 1.15, r * .8),
    /** The same face as the animals on the hill: one eye, a pink cheek and a small smile. */
    face(x, y, r, rosy = 1, asleep = 0, plain = 0) {
      this.eye(x, y, r, asleep); this.cheek(x - r * 1.5, y + r * 3, r * rosy); if (!plain) line(INK, r * .36, [x + r * .8, y + r * 2.7], [x + r * 1.5, y + r * 3.4], [x + r * 2.2, y + r * 2.5]);
    },
  };
}
