import { TAU, clamp } from './math.js';
import { puffy } from './puffy.js';
import { drawTuft, dim } from './scenery.js';
import { CELL, BLAST, FUSE, LETTER } from './fleet-sim.js';

const blob = (c, col, x, y, rx, ry = rx, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const eye = (c, x, y, r = .035) => { blob(c, '#2a2430', x, y, r); blob(c, '#fff', x + r * .3, y - r * .35, r * .35); };
const hull = (c, col, l, r, top, deep = .2) => { c.fillStyle = col; c.beginPath(); c.moveTo(l, top); c.lineTo(r, top - .04); c.quadraticCurveTo(r - .06, deep, r - .22, deep); c.lineTo(l + .1, deep); c.quadraticCurveTo(l, deep - .03, l, top); c.fill(); };
const poly = (c, col, ...p) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
const curve = (c, col, w, x, y, cx, cy, X, Y) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(cx, cy, X, Y); c.stroke(); };
const flower = (c, x, y, spread, petal, col, heart, mid) => { for (let k = 0; k < 5; k++) blob(c, col, x + Math.cos(k * TAU / 5) * spread, y + Math.sin(k * TAU / 5) * spread, petal); blob(c, mid, x, y, heart); };
/* Where the part that shoots is, this far out towards the aim, pulled back a little by a shot. */
const reach = (a, far, k) => [Math.cos(a) * (far - k * .09), -.06 + Math.sin(a) * (far - k * .09)];
const MIDDLE = [0, -.06];
const turned = (c, [x, y], a, paint) => { c.save(); c.translate(x, y); c.rotate(a); paint(); c.restore(); };

/* Everybody faces +x, in units of their length, with the waterline at y = .2. `back` and `front` keep still and `aim` turns: it is
   part of the body, so it is painted between the two, or over both when it points down at us. `a` is the angle and `k` the kick of a shot. */
const ANIMALS = {
  // Turns its whole head and spits.
  duck: {
    back(c) { blob(c, '#ffc93c', -.36, -.06, .11, .08, .6); },
    front(c) { blob(c, '#ffc93c', -.06, .05, .34, .17); blob(c, '#f2ae1c', -.12, .04, .18, .095, .15); },
    aim(c, a, k) { const h = reach(a, .24, k); line(c, '#ffc93c', .21, [.08, .02], h); turned(c, h, a, () => { const open = .05 + k * .07; blob(c, '#a8431c', .17, 0, .09, open); blob(c, '#ff8a2e', .19, -open, .1, .036, -.1); blob(c, '#ff7a1e', .17, open, .085, .032, .1); blob(c, '#ffc93c', 0, 0, .18, .165); blob(c, '#ffad8f', .06, .07, .04, .028); eye(c, .06, -.06); }); },
  },
  // One small claw, and one great one that does the flinging.
  crab: {
    back(c) { line(c, '#d9483a', .07, [-.24, -.02], [-.4, -.15]); blob(c, '#ff6b57', -.42, -.22, .1, .09); blob(c, '#d9483a', -.41, -.29, .03, .055); for (const s of [-1, 1]) line(c, '#ff6b57', .05, [s * .09, -.12], [s * .1, -.29]); },
    front(c) { blob(c, '#d9483a', 0, .13, .33, .08); blob(c, '#ff6b57', 0, .01, .3, .19); blob(c, '#ff8f7d', -.06, -.07, .16, .06, -.1); line(c, '#8f2a20', .022, [-.05, .07], [0, .09], [.05, .07]); for (const s of [-1, 1]) { blob(c, '#fff', s * .1, -.31, .07); eye(c, s * .1 + .02, -.31); } },
    aim(c, a, k) { const h = reach(a, .33, k); curve(c, '#d9483a', .1, .16, .0, .26, -.04, ...h); turned(c, h, a, () => { const gape = .05 + k * .05; blob(c, '#ff6b57', -.01, 0, .13, .125); for (const s of [-1, 1]) { c.fillStyle = s < 0 ? '#ff7d6b' : '#e9543f'; c.beginPath(); c.moveTo(-.03, s * .13); c.quadraticCurveTo(.16, s * (.2 + gape), .27, s * gape); c.quadraticCurveTo(.15, s * (.05 + gape * .5), .07, 0); c.lineTo(-.03, 0); c.fill(); } }); },
  },
  // All jaw. It snaps open with each shot.
  croc: {
    back(c) { poly(c, '#2f9a55', [-.28, .0], [-.6, -.14], [-.5, .06], [-.3, .16]); for (const [x, y] of [[-.46, -.1], [-.36, -.06]]) poly(c, '#24803f', [x - .04, y + .03], [x - .02, y - .06], [x + .05, y + .04]); },
    front(c) { for (const x of [-.27, -.16, -.05, .06]) poly(c, '#24803f', [x - .06, -.05], [x - .01, -.17], [x + .06, -.05]); blob(c, '#43b565', -.08, .06, .36, .16); blob(c, '#d6efa6', .0, .13, .25, .065); for (const [x, y] of [[-.24, .02], [-.12, .05], [-.3, .09]]) blob(c, '#2f9a55', x, y, .035, .025); },
    aim(c, a, k) { const h = reach(a, .16, k); line(c, '#43b565', .22, [.04, .0], h); turned(c, h, a, () => { const g = .02 + k * .1; blob(c, '#8a2f3a', .16, .01, .19, .05 + g * .7);
      blob(c, '#d6efa6', .17, .06 + g, .2, .04); blob(c, '#35a158', .17, .075 + g, .2, .035); for (const x of [.1, .19, .28]) poly(c, '#fff', [x - .025, .045 + g], [x, -.01 + g], [x + .025, .045 + g]);
      blob(c, '#43b565', .17, -.05 - g, .23, .06, -.02); blob(c, '#43b565', .34, -.075 - g, .07, .055); blob(c, '#24803f', .37, -.1 - g, .017); for (const x of [.13, .22, .31]) poly(c, '#fff', [x - .025, -.01 - g], [x, .045 - g], [x + .025, -.01 - g]);
      blob(c, '#43b565', -.02, -.03, .14, .13); blob(c, '#43b565', .02, -.15, .08); blob(c, '#ffe58a', .03, -.155, .056); eye(c, .045, -.155, .034); }); },
  },
  // The neck uncoils towards you.
  swan: {
    back(c) { blob(c, '#fff', -.36, -.05, .13, .09, .7); },
    front(c) { blob(c, '#fff', -.06, .06, .36, .15); blob(c, '#dbe6fb', -.14, .02, .24, .11, .14); blob(c, '#fff', -.18, -.02, .18, .07, .2); },
    aim(c, a, k) { const h = reach(a, .36, k); curve(c, '#fff', .105, .14, .05, .06 + Math.cos(a) * .1, -.2 + Math.sin(a) * .1, h[0] - Math.cos(a) * .05, h[1] - Math.sin(a) * .05); turned(c, h, a, () => { const open = .025 + k * .05; blob(c, '#2a2430', .1, 0, .05, open + .015); blob(c, '#ff9d2e', .14, -open, .1, .03, -.06); blob(c, '#f58a1a', .13, open, .085, .026, .06); blob(c, '#fff', 0, 0, .115, .09); eye(c, .045, -.02, .03); poly(c, '#8f6bea', [-.1, -.05], [-.06, -.13], [-.02, -.08], [.03, -.14], [.05, -.07]); }); },
  },
  // Lies back and flings from a scallop held in both paws.
  otter: {
    back(c) { blob(c, '#8a5a3c', -.4, .08, .18, .065, .3); },
    front(c) { blob(c, '#a9713f', -.08, .07, .35, .15); blob(c, '#e8c9a0', -.02, .03, .2, .09); blob(c, '#8a5a3c', -.03, -.3, .05); blob(c, '#8a5a3c', .17, -.3, .05); blob(c, '#a9713f', .07, -.18, .18, .16); blob(c, '#e8c9a0', .13, -.12, .1, .075); blob(c, '#2a2430', .17, -.16, .036, .028); eye(c, .06, -.22); eye(c, .17, -.23, .03); },
    aim(c, a, k) { const h = reach(a, .36, k); for (const s of [-1, 1]) curve(c, s < 0 ? '#8a5a3c' : '#a9713f', .085, .04 + s * .04, .02 + s * .03, .16, .02 + s * .06, h[0] - Math.sin(a) * s * .05, h[1] + Math.cos(a) * s * .05); turned(c, h, a, () => { c.fillStyle = '#ff9fb8'; c.beginPath(); c.moveTo(-.07, 0); for (let i = 0; i <= 5; i++) { const b = -.95 + i * .38; c.lineTo(-.07 + Math.cos(b) * .2, Math.sin(b) * .2); if (i < 5) c.lineTo(-.07 + Math.cos(b + .19) * .235, Math.sin(b + .19) * .235); } c.fill(); for (const b of [-.6, -.2, .2, .6]) line(c, '#d8607f', .016, [-.05, 0], [-.07 + Math.cos(b) * .19, Math.sin(b) * .19]); blob(c, '#ffd0dc', -.06, 0, .045); }); },
  },
  // A turtle whose neck shoots out of the shell, goggles first.
  diver: {
    back(c) { blob(c, '#7cc4b4', -.32, .1, .15, .055, -.3); },
    front(c) { blob(c, '#7cc4b4', .14, .13, .14, .05, .35); blob(c, '#d9c27a', -.06, .1, .33, .08); c.fillStyle = '#2f7d74'; c.beginPath(); c.ellipse(-.06, .08, .31, .25, 0, Math.PI, TAU); c.fill(); for (const [x, y, r] of [[-.06, -.06, .075], [-.23, .0, .055], [.11, .0, .055]]) blob(c, '#4fa598', x, y, r, r * .8); },
    aim(c, a, k) { const h = reach(a, .31, k); curve(c, '#7cc4b4', .13, .1, .05, .18, .0, ...h); turned(c, h, a, () => { line(c, '#ff6b57', .035, [-.07, -.08], [-.1, -.22], [-.04, -.27]); const open = .02 + k * .05; blob(c, '#7cc4b4', .02, 0, .15, .125); blob(c, '#24544e', .15, .03, .045, open + .02); c.strokeStyle = '#2a2430'; c.lineWidth = .03; c.beginPath(); c.moveTo(-.12, -.04); c.lineTo(.02, -.04); c.stroke(); blob(c, '#ffc93c', .06, -.04, .1, .085); blob(c, '#d6f6ff', .065, -.04, .075, .062); eye(c, .085, -.035, .034); }); },
  },
  // Puffs out his cheeks and blows.
  walrus: {
    back(c) { blob(c, '#7d5a6e', -.44, .06, .14, .07, -.4); },
    front(c) { blob(c, '#9a7086', -.1, .04, .38, .19); blob(c, '#ad8599', -.16, -.05, .24, .08, -.08); blob(c, '#7d5a6e', .06, .15, .13, .05, .3); },
    aim(c, a, k) { const h = reach(a, .2, k); line(c, '#9a7086', .36, [-.02, 0], [h[0] * .6, h[1] * .6]); turned(c, h, a, () => { c.fillStyle = '#2f3a63'; c.beginPath(); c.roundRect(-.13, -.35, .21, .15, .03); c.fill(); c.beginPath(); c.roundRect(-.18, -.23, .33, .07, .03); c.fill(); blob(c, '#ffc93c', .02, -.25, .032); blob(c, '#9a7086', 0, 0, .22, .2); line(c, '#fff6e2', .05, [.13, .08], [.15, .25]); line(c, '#fff6e2', .05, [.21, .07], [.23, .22]); blob(c, '#4a2f3e', .26, .02, .035 + k * .02, .04 + k * .03); blob(c, '#d3aebe', .16, .04, .11 + k * .025, .09 + k * .025); for (const [x, y] of [[.14, .03], [.19, .06], [.14, .08]]) blob(c, '#7d5a6e', x, y, .01); blob(c, '#2a2430', .2, -.05, .042, .032); eye(c, .06, -.07, .036); }); },
  },
  // Sits low on folded legs, and flings with its tongue.
  frog: {
    back(c) { blob(c, '#3f9a3a', -.3, .1, .19, .09, -.4); blob(c, '#3f9a3a', .22, .15, .14, .05); },
    front(c) { blob(c, '#5fc24e', -.08, .03, .32, .18); blob(c, '#c9f0a0', .06, .1, .2, .09); blob(c, '#5fc24e', .1, -.08, .25, .15); line(c, '#4bab3f', .085, [-.2, .05], [-.36, .16], [-.2, .18]); for (const [x, y, r] of [[-.24, -.05, .045], [-.14, -.1, .035]]) blob(c, '#3f9a3a', x, y, r); for (const x of [-.01, .22]) { blob(c, '#5fc24e', x, -.22, .1); blob(c, '#fff', x + .01, -.23, .072); eye(c, x + .03, -.23, .042); } curve(c, '#2f7d2c', .022, -.04, -.04, .12, .03, .29, -.05); for (const x of [-.06, .27]) blob(c, '#ffad8f', x, -.06, .032, .02); },
    // The tongue comes out of its mouth, whichever way it aims, and flicks further out with a shot.
    ahead: true,
    aim(c, a, k) { blob(c, '#7d2438', .125, 0, .085, .055); turned(c, [.125, 0], a, () => { const n = .27 + k * .16; c.fillStyle = '#ff7f96'; c.beginPath(); c.moveTo(0, -.035); c.quadraticCurveTo(n * .6, -.03, n - .03, -.062); c.arc(n, 0, .069, -2, 2); c.quadraticCurveTo(n * .6, .03, 0, .035); c.fill(); line(c, '#e2607c', .018, [.05, 0], [n - .02, 0]); }); },
  },
  // Round, and covered in spikes. Everything about it says keep away.
  puffer: {
    back(c) { poly(c, '#ff9a2e', [-.3, -.02], [-.52, -.16], [-.46, .0], [-.52, .14]); for (let i = 0; i < 13; i++) { const b = i * TAU / 13, x = Math.cos(b), y = Math.sin(b) * .86; poly(c, '#fff6e2', [x * .3 - y * .05, y * .3 + x * .05 - .04], [x * .47, y * .47 - .04], [x * .3 + y * .05, y * .3 - x * .05 - .04]); } },
    front(c) { blob(c, '#ffc93c', 0, -.04, .34, .3); blob(c, '#fff6e2', .04, .11, .25, .13); for (const [x, y, r] of [[-.18, -.2, .05], [-.05, -.27, .04], [-.25, -.08, .035]]) blob(c, '#e58a1a', x, y, r); blob(c, '#ff9a2e', -.15, .03, .09, .05, .5); for (const x of [.04, .23]) { blob(c, '#fff', x, -.11, .075, .085); eye(c, x + .02, -.1, .045); } for (const [x, X] of [[-.03, .07], [.29, .2]]) line(c, '#a8601a', .03, [x, -.24], [X, -.19]); blob(c, '#ff7a5c', .15, .04, .06, .045); blob(c, '#8a2f3a', .15, .04, .034, .022); },
    aim() {},
  },
  // Peers over a round shield. The shield is always on the side it looks.
  hermit: {
    back(c) { blob(c, '#c98a5a', -.14, -.1, .29, .25); blob(c, '#e6b184', -.17, -.13, .21, .18); blob(c, '#c98a5a', -.19, -.14, .13, .11); blob(c, '#f3d2b0', -.2, -.15, .065, .055); },
    front(c) { for (const x of [-.18, 0, .16]) line(c, '#d9483a', .05, [x, .08], [x + .05, .19]); blob(c, '#ff6b57', .06, .06, .22, .11); },
    aim(c, a, k, open) { turned(c, MIDDLE, a, () => { const b = .37 - k * .07; line(c, '#d9483a', .07, [.05, 0], [b + (.16 - b) * open, .2 * open]); for (const y of [-.07, .07]) { line(c, '#ff6b57', .04, [.08, y * .6], [.2, y * 1.5]); blob(c, '#fff', .21, y * 1.5, .055); blob(c, '#2a2430', .23, y * 1.5, .03); } c.translate(b + (.02 - b) * open, .3 * open); c.rotate(TAU / 4 * open); c.translate(-b, 0); blob(c, '#0b6b6e', b - .02, 0, .1, .33); blob(c, '#19b5a8', b + .02, 0, .095, .31); blob(c, '#d6fff5', b + .035, 0, .068, .24); blob(c, '#19b5a8', b + .045, 0, .05, .18); blob(c, '#ffc93c', b + .055, 0, .032, .075); }); },
  },
  // All neck and beak, up on thin legs.
  heron: {
    back(c) { line(c, '#e0a52a', .035, [-.08, .05], [-.1, .2]); line(c, '#e0a52a', .035, [.06, .05], [.06, .2]); poly(c, '#8fa4d6', [-.2, -.12], [-.54, .02], [-.2, .06]); },
    front(c) { blob(c, '#dbe6fb', -.06, -.06, .27, .145, .12); blob(c, '#a9bbe4', -.14, -.07, .2, .09, .2); line(c, '#8fa4d6', .03, [-.26, -.02], [-.08, .01]); },
    aim(c, a, k) { const h = reach(a, .24, k); curve(c, '#dfe8ff', .085, .1, -.05, .1 + Math.cos(a) * .06, -.26 + Math.sin(a) * .12, ...h); turned(c, h, a, () => { const open = .012 + k * .04; poly(c, '#ffb02e', [.05, -.05 - open], [.36, -open * .6], [.05, 0]); poly(c, '#e8901a', [.05, .05 + open], [.34, open * .6], [.05, 0]); blob(c, '#dfe8ff', 0, 0, .1, .085); poly(c, '#2f3a63', [.04, -.07], [-.24, -.1], [-.05, -.01]); eye(c, .04, -.02, .028); }); },
  },
  // Two big teeth, and an acorn held up ready.
  beaver: {
    back(c) { blob(c, '#5b3a28', -.42, .03, .17, .1, -.35); for (const x of [-.48, -.4]) line(c, '#7a5138', .018, [x, -.04], [x + .05, .09]); },
    front(c) { blob(c, '#9a5f38', -.07, .03, .31, .18); blob(c, '#c99260', .0, .08, .18, .09); blob(c, '#7d4a2a', -.17, -.03, .16, .1, .2); },
    aim(c, a, k) { const h = reach(a, .22, k); line(c, '#9a5f38', .24, [.02, .0], h); turned(c, h, a, () => { for (const y of [-.12, .12]) blob(c, '#7d4a2a', -.07, y, .05); blob(c, '#9a5f38', 0, 0, .17, .145); blob(c, '#c99260', .11, .01, .085, .09); blob(c, '#2a2430', .17, -.02, .04, .035); c.fillStyle = '#fff'; c.fillRect(.15 + k * .02, .02, .07, .034); c.fillRect(.15 + k * .02, .06, .07, .034); eye(c, .05, -.07, .034); eye(c, .05, .07, .034); }); },
  },
  // Eight arms round one big dome, and a funnel that spits.
  kraken: {
    back(c) { for (const [x, X, Y, w] of [[-.2, -.52, -.1, .1], [-.1, -.42, .16, .1], [.2, .52, -.12, .1], [.12, .44, .15, .1]]) curve(c, '#6b3fb0', w, x, .08, (x + X) / 2, .24, X, Y); },
    front(c) { blob(c, '#8f5be0', 0, -.16, .29, .3); blob(c, '#a97bf0', -.08, -.26, .14, .12); for (const [x, X] of [[-.16, -.3], [-.05, -.12], [.06, .12], [.17, .3]]) curve(c, '#8f5be0', .11, x, .04, x, .18, X, .17); for (const x of [-.27, -.11, .11, .27]) blob(c, '#ffb3d9', x, .16, .025); for (const s of [-1, 1]) { blob(c, '#fff', s * .12, -.13, .075); eye(c, s * .12 + .02, -.12, .042); line(c, '#5a2f9c', .032, [s * .2, -.25], [s * .06, -.2]); } },
    aim(c, a, k) { const h = reach(a, .36, k); curve(c, '#8f5be0', .12, 0, .02, h[0] * .5, h[1] * .5 + .08, ...h); turned(c, h, a, () => { poly(c, '#a97bf0', [-.05, -.06], [.1, -.11 - k * .02], [.1, .11 + k * .02], [-.05, .06]); blob(c, '#ffb3d9', .1, 0, .035, .11 + k * .02); blob(c, '#4a2378', .108, 0, .02, .075 + k * .02); }); },
  },
};
/* The boats to choose from. They only differ in looks. `wins` is how many ponds it takes to earn one. */
export const BOATS = [
  // The sail is a folded paper funnel.
  { id: 'paper', wins: 0, name: 'Paper boat',
    back(c) { poly(c, '#bccbe8', [-.46, -.09], [0, -.14], [.48, -.09], [.12, 0], [-.1, 0]); },
    front(c) { poly(c, '#ffffff', [-.5, -.1], [-.1, -.03], [.12, -.03], [.52, -.1], [.3, .22], [-.28, .22]); poly(c, '#d5dff3', [-.1, -.03], [.12, -.03], [.3, .22], [.01, .22]); },
    aim(c, a, k) { turned(c, MIDDLE, a, () => { const b = .47 - k * .08; poly(c, '#ffffff', [-.12, 0], [b, -.15], [b - .06, 0]); poly(c, '#d3def3', [-.12, 0], [b - .06, 0], [b, .15]); line(c, '#ff6b57', .03, [b, -.15], [b - .06, 0], [b, .15]); }); } },
  // The engine swings round, and the pipe is the barrel.
  { id: 'racer', wins: 2, name: 'Racer',
    back(c) { poly(c, '#22304f', [-.48, -.2], [-.34, -.2], [-.28, 0], [-.44, 0]); c.fillStyle = '#ffc93c'; c.fillRect(-.54, -.25, .27, .06); },
    front(c) { c.fillStyle = '#e2304a'; c.beginPath(); c.moveTo(-.48, -.02); c.quadraticCurveTo(.1, -.12, .56, -.08); c.quadraticCurveTo(.4, .2, .16, .2); c.lineTo(-.4, .2); c.quadraticCurveTo(-.48, .16, -.48, -.02); c.fill(); poly(c, '#fff', [-.47, .05], [.45, -.01], [.39, .065], [-.46, .11]); },
    aim(c, a, k) { turned(c, MIDDLE, a, () => { const b = .47 - k * .09; for (const s of [-1, 1]) line(c, '#9aa6c4', .05, [0, s * .07], [b - .16, s * .055]); poly(c, '#e8edf8', [.04, -.05], [b, -.045], [b, .045], [.04, .05]); blob(c, '#22304f', b, 0, .02, .04); blob(c, '#e2304a', 0, 0, .17, .15); blob(c, '#ffffff', -.02, 0, .12, .055); blob(c, '#22304f', .08, 0, .07, .085); blob(c, '#9fe8ff', .095, -.02, .045, .045); }); } },
  // The figurehead is a fish with its mouth open.
  { id: 'pirate', wins: 5, name: 'Fishbone',
    back(c) { c.fillStyle = '#6b4028'; c.fillRect(-.2, -.56, .045, .56); c.fillStyle = '#2c2940'; c.beginPath(); c.moveTo(-.44, -.52); c.quadraticCurveTo(-.18, -.57, .08, -.52); c.quadraticCurveTo(.16, -.34, .08, -.16); c.quadraticCurveTo(-.18, -.22, -.44, -.16); c.quadraticCurveTo(-.36, -.34, -.44, -.52); c.fill(); line(c, '#fff', .026, [-.26, -.36], [-.07, -.36]); for (const x of [-.21, -.15, -.1]) line(c, '#fff', .02, [x, -.41], [x, -.31]); blob(c, '#fff', -.03, -.36, .05, .046); poly(c, '#fff', [-.25, -.36], [-.32, -.42], [-.32, -.3]); },
    front(c) { hull(c, '#8a5530', -.48, .46, -.03); poly(c, '#a86e3c', [-.48, -.03], [.46, -.07], [.44, .01], [-.48, .05]); poly(c, '#6b4028', [-.5, -.13], [-.3, -.11], [-.3, -.02], [-.48, -.02]); for (const x of [-.26, -.06, .14]) { blob(c, '#ffc93c', x, .11, .045); blob(c, '#2c2940', x, .11, .028); } },
    aim(c, a, k) { const h = reach(a, .24, k); line(c, '#6b4028', .13, [.02, -.0], h); turned(c, h, a, () => { const g = .055 + k * .05; blob(c, '#c78a1f', -.03, -.13, .07, .06, -.5); blob(c, '#ffc93c', 0, 0, .19, .14); blob(c, '#5b2c1c', .16, 0, .07, g); line(c, '#ffe08a', .045, [.08, -.1], [.2, -g]); line(c, '#e0a52a', .045, [.08, .1], [.2, g]); blob(c, '#fff', .04, -.05, .05); blob(c, '#2c2940', .055, -.05, .028); for (const x of [-.12, -.06]) line(c, '#c78a1f', .018, [x, -.06], [x + .03, 0], [x, .06]); }); } },
  // The tower turns and looks where it shoots.
  { id: 'sub', wins: 8, name: 'Deep Mint',
    back(c) { poly(c, '#ff8fb1', [-.38, .04], [-.56, -.12], [-.56, .2]); },
    front(c) { blob(c, '#56d8b6', -.02, .07, .45, .15); blob(c, '#b7f5e4', -.04, .0, .3, .035); for (const x of [-.24, -.02, .2]) { blob(c, '#ff8fb1', x, .09, .065); blob(c, '#22304f', x, .09, .044); blob(c, '#9fe8ff', x - .012, .077, .018); } },
    aim(c, a, k) { turned(c, MIDDLE, a, () => { const b = .47 - k * .08; c.fillStyle = '#3fbf9f'; c.beginPath(); c.roundRect(0, -.085, b - .02, .17, .05); c.fill(); for (const x of [.2, .28]) { c.fillStyle = '#2a9a80'; c.fillRect(x, -.085, .03, .17); } blob(c, '#ff8fb1', b, 0, .045, .115); blob(c, '#22304f', b + .012, 0, .027, .078); blob(c, '#3fbf9f', 0, 0, .18, .17); blob(c, '#ff8fb1', .02, -.01, .1); blob(c, '#22304f', .03, -.01, .072); blob(c, '#9fe8ff', .01, -.035, .03); }); } },
  // It breathes fire, naturally.
  { id: 'dragon', wins: 12, name: 'Dragon',
    back(c) { curve(c, '#7a3fc4', .1, -.34, .08, -.5, .02, -.45, -.2); poly(c, '#ffc93c', [-.53, -.17], [-.46, -.4], [-.36, -.18]); for (const x of [-.26, -.12, .02]) poly(c, '#ffc93c', [x - .07, .02], [x - .02, -.13], [x + .07, .02]); },
    front(c) { hull(c, '#7a3fc4', -.42, .36, .0); for (let i = 0; i < 5; i++) blob(c, '#a56be6', -.28 + i * .13, .1, .055, .045); },
    aim(c, a, k) { const h = reach(a, .28, k); curve(c, '#7a3fc4', .16, .12, .06, .1, -.1, ...h); turned(c, h, a, () => { const g = .03 + k * .06; poly(c, '#ffc93c', [-.08, -.08], [-.24, -.2], [.02, -.13]); poly(c, '#ffc93c', [-.12, .0], [-.26, -.05], [-.1, -.09]); blob(c, '#ff7a3a', .16, .02, .09, g + .02); blob(c, '#8d52d6', .15, .03 + g, .11, .035, .1); blob(c, '#7a3fc4', 0, 0, .16, .125); blob(c, '#a56be6', .15, -.02 - g, .12, .055, -.06); blob(c, '#22304f', .22, -.05 - g, .014); poly(c, '#fff', [.17, .02 - g], [.2, .06 - g], [.225, .015 - g]); blob(c, '#fff', .03, -.05, .048); blob(c, '#22304f', .045, -.05, .027); }); } },
  // The pilot steers a dish round the rim.
  { id: 'saucer', wins: 18, name: 'Saucer',
    back(c) { blob(c, '#c8f7ff', -.02, -.13, .25, .25); blob(c, '#6bd66f', -.02, -.11, .13, .14); blob(c, '#22304f', -.03, -.14, .03, .045, -.3); blob(c, '#22304f', .06, -.14, .03, .045, .3); line(c, '#8d9bc4', .028, [-.02, -.37], [-.02, -.49]); blob(c, '#6dff9e', -.02, -.51, .042); },
    front(c) { blob(c, '#6b78a3', -.02, .1, .38, .11); blob(c, '#aebbe0', -.02, .05, .5, .095); blob(c, '#d5def7', -.02, .02, .4, .045); for (const [x, col] of [[-.38, '#ff6b57'], [-.2, '#ffc93c'], [-.02, '#6dff9e'], [.16, '#ffc93c'], [.34, '#ff6b57']]) blob(c, col, x, .08 - Math.abs(x) * .06, .032); },
    aim(c, a, k) { const h = reach(a, .36, k); line(c, '#6b78a3', .06, [.0, .02], h); turned(c, h, a, () => { c.fillStyle = '#aebbe0'; c.beginPath(); c.moveTo(.1, -.17); c.quadraticCurveTo(-.13, 0, .1, .17); c.closePath(); c.fill(); blob(c, '#6b78a3', .1, 0, .04, .17); blob(c, '#6dff9e', .1, 0, .022, .125); line(c, '#d5def7', .028, [.05, 0], [.15, 0]); blob(c, '#6dff9e', .16, 0, .034 + k * .02); }); } },
];
/** Any figure, side on and looking along `aim`. The part that shoots goes behind the front of the body, or over it when it points down at us. */
export function drawFigure(c, fig, L, face, aim, k = 0, open = 0) {
  const a = face < 0 ? Math.PI - aim : aim;
  puffy(c, L, (p, layer) => {
    p.scale(L * (Math.abs(face) < .3 ? .3 * (Math.sign(face) || 1) : face), L); fig.back(p); const over = fig.ahead || Math.sin(a) > .3;
    if (over) { fig.front(p); layer(); fig.aim(p, a, k, open); } else { fig.aim(p, a, k, open); layer(); fig.front(p); }
  }, { box: [-.66, -.66, .66, .62] });
}

/* What each one shoots, all 24 by 16 or 20 across if it spins, flying along +x: its outline, its colour, then a few finer strokes. The ones that spin have no front. */
const star = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 5.5 : 10.5, a = i * TAU / 10; return `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join('') + 'Z';
/* Gold, for a hit off a bounce. Its first point faces +x. */
export const STAR = new Path2D(star);
const shot = (path, col, fine = '', ink = 'rgba(13,55,66,.45)', spin = 0) => ({ path: new Path2D(path), col, fine: new Path2D(fine), ink, spin });
const SHOTS = {
  paper: shot('M12 0L-12 -8L-7 0L-12 8Z', '#ffffff', 'M11 0L-7 0', '#ff6b57'),
  racer: shot('M12 0L2 -8V-3.5H-12L-8 0L-12 3.5H2V8Z', '#ffc93c'),
  pirate: shot('M-6 -2.5H6C5 -8 12 -8 12 -3C12 -1.5 11 -.5 10.5 0C11 .5 12 1.5 12 3C12 8 5 8 6 2.5H-6C-5 8 -12 8 -12 3C-12 1.5 -11 .5 -10.5 0C-11 -.5 -12 -1.5 -12 -3C-12 -8 -5 -8 -6 -2.5Z', '#ffffff'),
  sub: shot('M12 0C11 -6 7 -7 2 -7H-6L-12 -8V8L-6 7H2C7 7 11 6 12 0Z', '#ff8fb1', 'M3 -7V7M-5 -7V7', '#c94b76'),
  dragon: shot('M12 0C10 8 1 9 -4 6L-12 8L-8 3L-12 0L-8 -3L-12 -8L-4 -6C1 -9 10 -8 12 0Z', '#ff7a2e', 'M8 0C6 3 1 3 -2 0C1 -3 6 -3 8 0Z', '#ffe08a'),
  saucer: shot('M1 -8C15 -8 15 8 1 8C6 4 6 -4 1 -8ZM-12 -8C1 -8 1 8 -12 8C-7 4 -7 -4 -12 -8Z', '#6dff9e'),
  duck: shot('M12 0C12 7 5 9 1 8C-4 6 -7 1 -12 0C-7 -1 -4 -6 1 -8C5 -9 12 -7 12 0Z', '#eafcff', 'M8 -2C7 -4 5 -5 3 -5', '#7fd3ee'),
  crab: shot(star, '#ffab3d', 'M0 0L7 0M0 0L2 6.5M0 0L-5.5 4M0 0L-5.5 -4M0 0L2 -6.5', '#d9702a', 7),
  croc: shot('M12 0C5 -8 -5 -9 -12 -6L-8 0L-12 6C-5 9 5 8 12 0Z', '#fff6e2', 'M8 -1C2 -4 -3 -5 -7 -4', '#c9a877'),
  swan: shot('M12 0C7 -8 -4 -9 -9 -4L-12 0L-9 4C-4 9 7 8 12 0Z', '#e6dcff', 'M10 0H-11M4 0L0 -5M4 0L0 5M-2 0L-5 -4M-2 0L-5 4', '#8f6bea'),
  otter: shot('M-10 0L0 -9.5L5.5 -8L9 -4L10 0L9 4L5.5 8L0 9.5Z', '#ff9fb8', 'M-9 0L3 -8M-9 0L8 -3M-9 0L8 3M-9 0L3 8', '#c94b76', 5),
  diver: shot('M12 0C7 -9 -2 -8 -6 -2L-12 -8V8L-6 2C-2 8 7 9 12 0Z', '#ffd45e', 'M7 -2.5V-1.5M2 -4C4 -1 4 1 2 4', '#a8601a'),
  walrus: shot('M12 0L3 -7L-12 -6L-8 0L-12 6L3 7Z', '#d9f6ff', 'M12 0L-8 0M3 -7L0 0L3 7', '#5fb5d8'),
  frog: shot('M12 0C6 -10 -6 -10 -12 0C-6 10 6 10 12 0Z', '#a5e65a', 'M9 0H-11M3 0L0 -5M3 0L0 5M-3 0L-6 -4M-3 0L-6 4', '#4d9a2c'),
  puffer: shot('M12 0L-3 -8L-12 0L-3 8Z', '#ff9a2e', 'M10 0H-10', '#b85a10'),
  hermit: shot('M12 0L-2 -8L-8 -7L-12 -2V2L-8 7L-2 8Z', '#ffc9a3', 'M-2 -8L1 0L-2 8M-8 -7L-5 0L-8 7', '#c0764a'),
  heron: shot('M12 0L4 -4H-5L-12 -8L-9 0L-12 8L-5 4H4Z', '#ff5fa2', 'M9 0H-8', '#a81e5e'),
  beaver: shot('M12 0C9 -6 3 -7 -2 -7V-8H-8C-13 -5 -13 5 -8 8H-2V7C3 7 9 6 12 0Z', '#d98f4a', 'M-2 -7V7M-6 -7L-9 0L-6 7', '#7a4420'),
  kraken: shot('M10.5 0L3.5 -3.5L0 -10.5L-3.5 -3.5L-10.5 0L-3.5 3.5L0 10.5L3.5 3.5Z', '#d3b0ff', 'M0 -5V5M-5 0H5', '#6b3fb0', 5),
};
/** Any boat or animal, looking where it aims. */
export function drawBoat(c, o, t, pal, dt) {
  const ease = (v, to, rate) => v + (to - v) * Math.min(1, dt * rate); o.puff = ease(o.puff ?? 1, o.swell > 0 ? 1.35 : 1, 9); o.shut = ease(o.shut ?? 0, o.open > 0 ? 1 : 0, 12);
  const up = o.leap ? Math.sin(Math.PI * o.leap.t) : 0, L = o.r * (o.me ? 3.75 : 3.8) * o.puff, under = o.k?.sinks ? Math.min(1, up * 3) : o.under ?? 0, lift = o.k?.sinks ? 0 : up * 44, bob = Math.sin(t * 2.2 + o.x * .02) * 1.2, turn = Math.cos(o.aim);
  if (Math.abs(turn) > .15) o.side = Math.sign(turn);
  o.face = ease(o.face ?? 1, o.side ?? 1, 12); o.kick = Math.max(0, (o.kick ?? 0) - dt * 5);
  if (under > .05) {
    c.globalAlpha = under * .8; c.strokeStyle = pal.foam; c.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) { const k = (t * .9 + i / 4) % 1; c.beginPath(); c.arc(o.x + Math.sin(i * 2.4) * 9, o.y - k * 12, 1.5 + k * 3.5, 0, TAU); c.stroke(); }
    c.globalAlpha = 1;
  }
  if (under > .97) return;
  c.save(); c.globalAlpha = (1 - under) * (o.me && o.hidden ? .6 : 1); blob(c, pal.shade, o.x + 3, o.y + L * .17, o.r * 1.3, o.r * .5);
  if (o.me) { c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(o.x, o.y + L * .14, o.r * 1.5, o.r * .67, 0, 0, TAU); c.stroke(); }
  c.translate(o.x, o.y + bob - lift); drawFigure(c, o.boat ?? ANIMALS[o.kind], L, o.face, o.aim, o.kick, o.shut); c.restore();
  if (o.k?.hp > 1) for (const [col, w] of [['rgba(13,55,66,.35)', 54], ['#ff6b57', 54 * o.hp / o.k.hp]]) { c.fillStyle = col; c.beginPath(); c.roundRect(o.x - 27, o.y - 60, w, 8, 4); c.fill(); }
}

/* The second dozen's land is reef instead of grass. */
export const REEF = { soil: '#c66f7e', sand: '#ffe6da', a: '#f9b4b4', b: '#f5a8ab' };
/** What grows on one square of reef, whose middle is at x, y. `w` is its sway. */
function drawReef(c, x, y, n, w) {
  if (n < 3) {
    const col = n === 1 ? '#ff8a3d' : '#9a62d8'; blob(c, 'rgba(120,50,70,.22)', x + 2, y + 10, 12, 4);
    for (const p of [[[0, 9], [0, -11]], [[0, 3], [-8, -3], [-9, -9]], [[0, 0], [8, -5], [8, -11]]]) line(c, col, 4.5, ...p.map(([X, Y]) => [x + X, y + Y]));
  } else if (n < 5) {
    for (const dx of [-6, 1, 8]) curve(c, dx === 1 ? '#3fae7a' : '#2f9068', 4, x + dx, y + 10, x + dx - 6 + w * 30, y, x + dx + w * 60, y - 9 - (dx === 1 ? 4 : 0));
  } else if (n < 7) {
    c.save(); c.translate(x, y + 1); c.rotate(n); c.fillStyle = c.strokeStyle = '#ffc93c'; c.lineJoin = 'round'; c.lineWidth = 3; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 4 : 9.5, q = k * TAU / 10; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.closePath(); c.fill(); c.stroke(); c.restore(); blob(c, '#e58a1a', x, y + 1, 1.8);
  } else if (n < 9) {
    c.fillStyle = '#fff6f0'; c.beginPath(); c.moveTo(x, y + 9); c.arc(x, y + 2, 10, Math.PI * .95, TAU * 1.025); c.closePath(); c.fill(); for (const dx of [-6, 0, 6]) line(c, '#e58a9a', 1.6, [x, y + 7], [x + dx, y - 5]);
  } else { blob(c, 'rgba(120,50,70,.22)', x + 2, y + 8, 12, 4); blob(c, '#8a6fc0', x - 3, y + 2, 9, 7); blob(c, '#b39be0', x - 5, y, 5, 3.5); blob(c, '#8a6fc0', x + 8, y + 5, 5, 4); }
}
/** Islands and crates, joined up where they touch. */
export function drawLand(c, b, pal, t, reef) {
  const paint = (ch, col, inset, dy, round) => {
    c.fillStyle = col; c.beginPath();
    b.cells.forEach((q, i) => {
      if (q !== ch) return; const x = (i % b.cols) * CELL, y = Math.floor(i / b.cols) * CELL; c.roundRect(x + inset, y + inset + dy, CELL - inset * 2, CELL - inset * 2, round);
      if (ch !== '#') return; const right = i % b.cols < b.cols - 1 && b.cells[i + 1] === ch, down = b.cells[i + b.cols] === ch;
      if (right) c.rect(x + CELL / 2, y + inset + dy, CELL, CELL - inset * 2); if (down) c.rect(x + inset, y + CELL / 2 + dy, CELL - inset * 2, CELL);
      if (right && down && b.cells[i + b.cols + 1] === ch) c.rect(x + CELL / 2, y + CELL / 2 + dy, CELL, CELL);
    }); c.fill();
  };
  const land = reef ? REEF : pal; paint('#', land.soil, 0, 0, 9); paint('#', land.sand, 0, -9, 9); paint('#', land.a, 5, -9, 6);
  /* Every square of island keeps the same small thing growing on it, picked from its place in the pond. */
  b.cells.forEach((q, i) => {
    if (q !== '#') return; const { x, y } = b.mid(i), leaf = dim(pal.a, .34), blade = dim(pal.a, .22), n = (i * 7919 + b.cols * 31) % 11, Y = y - 5, w = Math.sin(t * 1.3 + i) * .06; if (reef) { drawReef(c, x, Y, n, w); return; }
    if (n < 3) { drawTuft(c, x - 7, Y + 7, 9, blade, w); drawTuft(c, x + 9, Y + 1, 7, blade, w); }
    else if (n < 5) for (const [dx, dy, col] of [[-8, 5, '#fff'], [6, -4, '#ffd1e0'], [9, 8, '#ffe38a']]) flower(c, x + dx, Y + dy, 2.9, 2.2, col, 1.7, '#ff9a2e');
    else if (n < 7) { blob(c, pal.shade, x + 2, Y + 8, 12, 5); blob(c, '#8f98ad', x - 3, Y + 1, 9, 7); blob(c, '#b9c1d3', x - 5, Y - 1, 5.5, 3.8); blob(c, '#8f98ad', x + 8, Y + 5, 5, 4); }
    else if (n < 9) {
      blob(c, pal.shade, x + 2, Y + 9, 13, 5); for (const [dx, dy, r] of [[-7, 2, 7.5], [7, 2, 7], [0, -4, 9]]) blob(c, leaf, x + dx, Y + dy, r);
      blob(c, dim(pal.a, .18), x - 3, Y - 6, 5); for (const [dx, dy] of [[-6, 1], [5, -1], [1, 4]]) blob(c, '#ff6b57', x + dx, Y + dy, 1.9);
    }
    else { drawTuft(c, x - 4, Y + 6, 8, blade, w); blob(c, '#fff6e2', x + 8, Y + 5, 2.4, 4); blob(c, '#ff6b57', x + 8, Y + 1, 6, 4.2); blob(c, '#fff', x + 6, Y, 1.2); }
  });
  paint('x', '#8a5530', 1, 0, 5); paint('x', '#d9a05e', 1, -7, 5);
  b.crates.forEach((hp, i) => {
    const { x, y } = b.mid(i), Y = y - 7; line(c, '#a86e3c', 3, [x - 13, Y - 13], [x + 13, Y - 13], [x + 13, Y + 13], [x - 13, Y + 13], [x - 13, Y - 13], [x + 13, Y + 13]);
    if (hp < 2) line(c, '#5b3418', 3, [x - 9, Y - 17], [x - 2, Y - 5], [x - 8, Y + 3], [x + 3, Y + 16]);
  });
}
/** Fish passing underneath, glints on top and foam round the islands. None of it touches the game. */
export function drawDepths(c, b, pal, t) {
  c.fillStyle = pal.shade;
  for (let i = 0; i < 6; i++) {
    const back = i % 2 ? -1 : 1, far = (t * (14 + i * 3) + i * 211) % (b.W + 120) - 60, x = back > 0 ? far : b.W - far, y = b.H * ((i * .37 + .12) % 1) + Math.sin(t * .5 + i) * 16, L = 13 + i % 3 * 5; if (x < L || x > b.W - L) continue;
    const tail = x - back * L * 1.55, w = Math.sin(t * 6 + i) * L * .22; blob(c, pal.shade, x, y, L, L * .38);
    c.beginPath(); c.moveTo(x - back * L * .8, y); c.lineTo(tail, y - L * .4 + w); c.lineTo(tail, y + L * .4 + w); c.fill();
  }
  b.cells.forEach((q, i) => {
    const { x, y } = b.mid(i); if (q === '#') { c.globalAlpha = .28 + Math.sin(t * 1.4 + i * .7) * .08; c.fillStyle = pal.foam; c.beginPath(); c.roundRect(x - CELL / 2 - 5, y - CELL / 2 - 12, CELL + 10, CELL + 18, 13); c.fill(); }
    else if (q === '.' && i * 37 % 13 === 0) { c.globalAlpha = Math.max(0, Math.sin(t * .9 + i)) * .5; line(c, pal.foam, 2.4, [x - 9, y], [x - 3, y - 2.5], [x + 3, y], [x + 9, y - 2.5]); }
  }); c.globalAlpha = 1;
}
export function drawWater(c, b, pal, t) {
  b.cells.forEach((q, i) => {
    if (q === '.' || q === '#' || q === 'x' || q === 'r') return; const { x, y } = b.mid(i);
    if (q === '@') {
      c.lineCap = 'round';
      for (let k = 0; k < 3; k++) { c.strokeStyle = k ? pal.foam : pal.deep; c.lineWidth = 4 - k; c.beginPath(); for (let s = 0; s <= 16; s++) { const r = 3 + s * 1.05, a = -t * 2.6 + k * TAU / 3 + s * .24; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke(); }
    } else if (q === 'l') {
      const Y = y + Math.sin(t + i) * .8; blob(c, pal.shade, x + 3, y + 5, 17, 14); c.fillStyle = '#35a060'; c.beginPath(); c.moveTo(x, Y); c.arc(x, Y, 17, i % 6 + .3, i % 6 + TAU - .3); c.fill();
      if (i % 5 === 0) flower(c, x, Y, 5, 4.5, '#ffb3cc', 3, '#ffc93c');
    } else {
      const a = { '>': 0, v: TAU / 4, '<': TAU / 2, '^': -TAU / 4 }[q], k = (t * .8 + i % 3 / 3) % 1;
      c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = Math.sin(k * Math.PI) * .75; line(c, pal.foam, 3, [k * 30 - 20, -8], [k * 30 - 12, 0], [k * 30 - 20, 8]); c.restore();
    }
  });
}
export function drawReeds(c, b, t) {
  const moving = [b.me, ...b.foes].filter(o => Math.hypot(o.vx, o.vy) > 25);
  b.cells.forEach((q, i) => {
    if (q !== 'r') return; const { x, y } = b.mid(i), stir = moving.some(o => Math.hypot(o.x - x, o.y - y) < 30);
    for (let k = 0; k < 7; k++) {
      const X = x - 17 + (k * 37 + i * 13) % 35, Y = y - 6 + (k * 23 + i * 7) % 26, w = Math.sin(t * (stir ? 11 : 1.5) + k + i) * (stir ? 4 : 1.6);
      line(c, k % 2 ? '#2f9a58' : '#45b56a', 4, [X, Y], [X + w, Y - 27]); if (k % 3 === 0) line(c, '#8a5530', 5, [X + w, Y - 27], [X + w * 1.2, Y - 35]);
    }
  });
}
export function drawPebble(c, p, pal, t) {
  const a = Math.atan2(p.vy, p.vx), q = SHOTS[p.by.boat?.id ?? p.by.kind]; blob(c, pal.shade, p.x + 2, p.y + 7, 5.5, 2.4);
  c.globalAlpha = .4; line(c, pal.foam, 2, [p.x - Math.cos(a) * 18, p.y - Math.sin(a) * 18], [p.x - Math.cos(a) * 11, p.y - Math.sin(a) * 11]); c.globalAlpha = 1;
  c.save(); c.translate(p.x, p.y); c.rotate(q.spin ? t * q.spin : a); c.scale(.6, .6); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#0d3742'; c.lineWidth = 4; c.stroke(q.path); c.fillStyle = q.col; c.fill(q.path); c.strokeStyle = q.ink; c.lineWidth = 1.5; c.stroke(q.fine); c.restore();
}
export function drawUrchin(c, u, t) {
  const soon = clamp((u.t - FUSE + 2.5) / 2.5), throb = 1 + Math.sin(t * (4 + soon * 22)) * (.05 + soon * .12), col = u.mine ? '#4b3b8f' : '#a32f52';
  if (soon > 0) { c.globalAlpha = soon * .35; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(u.x, u.y, BLAST, 0, TAU); c.stroke(); c.globalAlpha = 1; }
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + u.x; line(c, col, 3, [u.x, u.y], [u.x + Math.cos(a) * 15 * throb, u.y + Math.sin(a) * 15 * throb]); }
  blob(c, col, u.x, u.y, 9.5 * throb); if (u.t > .7) blob(c, Math.sin(t * (6 + soon * 24)) > 0 ? '#ffc93c' : '#fff', u.x - 2, u.y - 2, 3);
}
/** A small picture of a pond for its button. */
export function drawMini(c, map, W, H) {
  const cols = map.rows[0].length, s = W / cols; c.fillStyle = '#2fb0f0'; c.fillRect(0, 0, W, H);
  map.rows.forEach((row, r) => [...row].forEach((q, i) => {
    const x = (i + .5) * s, y = (r + .5) * s, col = { '#': map.reef ? REEF.a : '#81d366', x: '#d9a05e', l: '#35a060', r: '#2f9a58', '@': '#18549f', P: '#fff' }[q] ?? ('<>^v'.includes(q) ? '#74dcf7' : LETTER[q] ? '#ff6b57' : null), big = q === 'w' || q === 'k'; if (!col) return;
    if ('#x<>^v'.includes(q)) { c.fillStyle = col; c.fillRect(i * s, r * s, s + .5, s + .5); } else { if (q === 'P' || LETTER[q]) blob(c, '#0d3742', x, y, s * (big ? .95 : .68)); blob(c, col, x, y, s * (big ? .72 : .46)); }
  }));
}
