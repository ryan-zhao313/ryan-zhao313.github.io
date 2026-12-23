import { puffy } from './puffy.js';
import { FISH, drawFish, fitFish, upright } from './fish.js';
import { TAU } from './math.js';

const blob = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const poly = (c, pts) => { c.beginPath(); pts.forEach(p => c.lineTo(...p)); c.closePath(); c.fill(); };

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
function drawHat(c, R) {
  c.fillStyle = '#ecc873'; blob(c, 0, 0, R, R * .97); c.strokeStyle = 'rgba(150,100,30,.35)'; c.lineWidth = R * .03;
  for (const k of [.9, .78, .66]) { c.beginPath(); c.ellipse(0, 0, R * k, R * k * .97, 0, 0, TAU); c.stroke(); }
  c.fillStyle = '#c64b3c'; blob(c, 0, 0, R * .56, R * .53); c.fillStyle = '#f5d88c'; blob(c, 0, 0, R * .47, R * .44); c.strokeStyle = 'rgba(150,100,30,.4)'; c.beginPath(); c.moveTo(-R * .25, 0); c.lineTo(R * .25, 0); c.stroke();
}

/* ---------- the herd ---------- */

const H = (id, name, note, o) => ({ id, name, note, place: 'hill', kind: 'beast', len: 58, speed: 1, flock: 1, nerve: 150, neck: .24, wool: 1, ...o });
export const HERD = [
  H('mayor', 'The Mayor', 'Will not be rushed by a dog.', { coat: '#a9672f', shade: '#7e471c', face: '#dba673', len: 72, neck: .32, speed: .9, nerve: 165 }),
  H('gerald', 'Gerald', 'A goose. Applied for the position and was accepted.', { coat: '#fff', shade: '#d3dde2', face: '#fff', len: 40, goose: 1, speed: 1.45, flock: .2, nerve: 185 }),
  H('nope', 'Nope', 'A goat. Goes left when you mean right.', { coat: '#c9ccc6', shade: '#94998f', face: '#5a5a56', len: 50, horns: 1, wool: .35, contrary: 1, flock: .3, speed: 1.2 }),
  H('cloud', 'Lost Cloud', 'A sheep, on closer inspection.', { coat: '#f7fafb', shade: '#cfd9de', face: '#32343c', leg: '#4a4d59', len: 50, neck: .06, wool: 1.5 }),
  H('nap', 'Nap', 'Asleep. Try a bark.', { coat: '#b9a3c4', shade: '#927a9f', face: '#dccfe2', sleepy: 1, speed: .9 }),
  H('sprint', 'Sprint', 'A tortoise. The name was somebody\'s idea of a joke.', { coat: '#7c8f4a', shade: '#55672c', face: '#b3b87a', len: 46, shell: 1, speed: .7, nerve: 155, flock: .6 }),
  H('yuzu', 'Bath Time', 'Balances an orange. Will not discuss how.', { build: 'capybara', coat: '#c08a5c', shade: '#9c693f', face: '#8d5b38', len: 60, speed: .85, nerve: 155 }),
  H('fringe', 'Fringe', 'Has not seen where it is going since April.', { build: 'cow', coat: '#e0813f', shade: '#b9602a', face: '#f6c79d', len: 62, speed: .9 }),
  H('formal', 'Black Tie', 'Dressed for something. Nobody has told it what.', { build: 'penguin', coat: '#3a4470', shade: '#28305a', face: '#ffffff', len: 50, speed: .9 }),
  H('overtime', 'Overtime', 'A bee. Has decided to walk today.', { build: 'bee', coat: '#ffcf33', shade: '#e0a11c', face: '#ffdb5c', len: 50, speed: 1.2, flock: .5 }),
  H('majesty', 'His Majesty', 'Found the crown. Kept the crown.', { build: 'frog', coat: '#66c863', shade: '#45a24c', face: '#d8f5b0', len: 48, speed: 1.1, flock: .4 }),
  H('pincushion', 'Pincushion', 'Gives very careful hugs.', { build: 'hedgehog', coat: '#9a7468', shade: '#6f5150', face: '#ffe0c0', len: 46, speed: .9 }),
  H('truffle', 'Truffle', 'A pig with wings. They are for show.', { build: 'pig', coat: '#ffb0c3', shade: '#ee8aa4', face: '#ff8ba7', len: 54 }),
];
/** Fishes from the boat. Not in the book: it is busy. */
export const ANGLER = { id: 'angler', name: 'Angler', build: 'bear', coat: '#ffffff', shade: '#dfe6f2', face: '#f3f6fb' };

const INK = '#2a2430';
/* The odd ones out: each drawn from the side, facing right, in the same flat style as the rest. */
const FLAT = {
  capybara({ sp, t, B, S, eye, cheek, leg, layer }) {
    leg(-.18); leg(.14); layer(); const n = Math.sin(t * 1.7) * .006;
    B(-.05, .06, .32, .2, sp.coat); B(.12, -.2 + n, .04, .045, sp.shade); B(.23, -.07 + n, .18, .15, sp.coat); B(.35, -.04 + n, .075, .08, sp.face); B(.385, -.075 + n, .024, .018, INK); eye(.22, -.1 + n, .03); cheek(.21, -.02 + n);
    B(.19, -.27 + n, .075, .07, '#ff9d2e'); S('#46b05c', .026, .19, -.335 + n, .22, -.37 + n, .255, -.36 + n);
  },
  /* A polar bear in a rain hat and coat, sitting: only the boat's angler, so it has no legs. */
  bear({ sp, t, B, S, eye, cheek, layer }) {
    const n = Math.sin(t * 1.7) * .006, y = -.2 + n; B(-.02, .12, .21, .2, '#ffc93c'); B(.0, -.03, .15, .05, '#f0a92a'); layer();
    for (const x of [-.13, .15]) { B(x, y - .1, .06, .06, sp.coat); B(x, y - .1, .032, .032, '#ffc4cf'); } B(.02, y, .195, .165, sp.coat); B(.12, y + .05, .095, .07, sp.face); B(.16, y + .02, .034, .025, INK); S(INK, .014, .1, y + .075, .135, y + .09, .17, y + .072);
    eye(.055, y - .015, .032); eye(.175, y - .03, .028); cheek(.02, y + .06);
    B(.02, y - .15, .145, .095, '#ffc93c'); B(.02, y - .112, .235, .042, '#f0a92a'); layer();
    S('#ffc93c', .1, -.02, .08, .1, .1, .17, .03); B(.2, .01, .05, .048, sp.coat);
  },
  pig({ sp, t, B, P, eye, cheek, leg, layer }) {
    leg(-.17); leg(.13); layer(); B(-.38, .03, .04, .04, sp.face); B(-.04, .06, .31, .21, sp.coat); const f = Math.sin(t * 3) * .1; B(-.17, -.1, .14, .06, '#fff', .7 + f); B(-.18, -.03, .11, .05, '#fff', .3 + f);
    P(sp.face, [.12, -.13], [.15, -.27], [.27, -.17]); B(.24, -.04, .175, .165, sp.coat); B(.36, -.01, .06, .065, sp.face); B(.35, -.01, .01, .018, '#b8446a'); B(.382, -.01, .01, .018, '#b8446a'); eye(.25, -.07); cheek(.2, .01);
  },
  cow({ sp, B, S, cheek, leg, layer }) {
    leg(-.18); leg(.14); layer(); S(sp.shade, .035, -.32, .02, -.4, .1, -.38, .2); B(-.04, .055, .32, .21, sp.coat); S('#ffeccb', .05, .15, -.17, .06, -.19, .05, -.3); S('#ffeccb', .05, .34, -.17, .43, -.19, .44, -.3);
    B(.25, -.05, .165, .165, sp.coat); B(.28, .05, .11, .075, sp.face); B(.255, .035, .013, .017, '#8a4a3a'); B(.315, .035, .013, .017, '#8a4a3a'); cheek(.16, .03); for (const [x, a] of [[.16, .2], [.25, 0], [.34, -.2]]) B(x, -.1, .065, .1, '#f7a562', a);
  },
  penguin({ sp, stride, B, P, S, eye, cheek, layer }) {
    for (const [x, k] of [[-.05, 1], [.1, -1]]) { S('#ff9a3c', .05, x + stride * k * .01, .24, x + stride * k * .015, .325 - Math.max(0, stride * k) * .04); B(x + .025 + stride * k * .015, .34 - Math.max(0, stride * k) * .04, .075, .032, '#ff9a3c'); } layer(); B(.02, .0, .22, .28, sp.coat); B(.08, .07, .15, .18, '#fff'); B(.1, -.13, .125, .105, '#fff'); B(-.13, .08, .05, .14, sp.shade, .2 + Math.abs(stride) * .4);
    P('#ff9a3c', [.17, -.16], [.27, -.12], [.17, -.08]); eye(.1, -.15, .03); cheek(.07, -.08); P('#ff4d6d', [.09, .01], [.01, -.035], [.01, .055]); P('#ff4d6d', [.09, .01], [.17, -.035], [.17, .055]);
  },
  bee({ c, sp, t, L, walk, B, S, eye, cheek, layer }) {
    const y = -.02 + Math.sin(t * 3) * .015, f = Math.sin(t * (walk > .2 ? 34 : 7)) * .15; for (const [x, k] of [[-.12, 1], [.08, -1]]) S(INK, .03, x, y + .18, x + Math.sin(t * 11) * walk * k * .02, .34);
    layer(); B(-.12, y - .23, .09, .16, '#dff0ff', -.4 + f); B(.0, y - .23, .09, .16, '#dff0ff', .1 - f); c.save(); c.beginPath(); c.ellipse(-L * .04, L * (y + .03), L * .3, L * .22, 0, 0, TAU); c.clip(); c.fillStyle = sp.coat; c.fillRect(-L, -L, L * 2, L * 2); for (const x of [-.2, -.04]) S(INK, .075, x, y - .24, x + .035, y + .03, x, y + .3); c.restore();
    S(INK, .02, .17, y - .15, .19, y - .23, .25, y - .25); B(.26, y - .25, .028, .028, INK); eye(.17, y - .01, .034); cheek(.12, y + .07);
  },
  frog({ sp, L, c, stride, B, P, S, cheek, asleep, happy }) {
    B(-.15, .2, .13, .11, sp.shade); B(-.16 - stride * .015, .335, .12, .035, sp.shade); B(-.01, .09, .23, .2, sp.coat); B(.08, .12, .13, .13, sp.face); for (const [x, k] of [[-.03, -1], [.17, 1]]) { S(sp.shade, .06, x, .2, x + .01 + stride * k * .015, .32); B(x + .035 + stride * k * .015, .335, .065, .03, sp.shade); } B(.02, -.15, .08, .08, sp.coat); B(.2, -.15, .08, .08, sp.coat); B(.1, -.03, .22, .15, sp.coat);
    for (const x of [.03, .21]) { if (asleep || happy) { S(INK, .018, x - .03, -.15, x, -.18, x + .03, -.15); continue; } B(x, -.155, .052, .054, '#fff'); B(x + .01, -.15, .034, .038, INK); B(x + .02, -.165, .012, .012, '#fff'); }
    S('#2f7d3a', .018, .02, .01, .12, .075, .22, .01); cheek(-.03, -.01); cheek(.27, -.01); c.save(); c.translate(L * .115, -L * .19); P('#ffcf33', [-.07, .03], [-.08, -.08], [-.035, -.03], [0, -.09], [.035, -.03], [.08, -.08], [.07, .03]); c.restore();
  },
  hedgehog({ sp, B, P, leg, eye, cheek, layer }) {
    leg(-.14); leg(.13); layer(); const pts = []; for (let i = 0; i <= 14; i++) { const a = 2.75 + i / 14 * 3.3, k = .25 + (i % 2 ? .07 : 0); pts.push([-.04 + Math.cos(a) * k * 1.1, .1 + Math.sin(a) * k]); } P(sp.coat, ...pts, [.16, .2], [-.26, .21]);
    B(.0, .16, .23, .09, sp.face); B(.16, .11, .16, .145, sp.face); P(sp.face, [.2, .02], [.4, .12], [.2, .24]); B(.39, .125, .036, .032, INK); B(.08, -.0, .05, .05, sp.face); eye(.23, .075, .032); cheek(.19, .155);
  },
};

/** Stands upright with its feet at y = .36 L. `face` runs from -1 (left) to 1 (right). */
export function drawBeast(c, sp, t, L, o) { puffy(c, L, (p, layer) => beastShape(p, sp, t, L, o, layer)); }
function beastShape(c, sp, t, L, { walk = 0, face = 1, asleep = false, happy = false } = {}, layer) {
  const stride = Math.sin(t * 11) * walk, hop = asleep ? 0 : Math.abs(Math.sin(t * 11)) * walk * .045 * L, breathe = 1 + Math.sin(t * (asleep ? 1.5 : 2.3)) * (asleep ? .03 : .012);
  const flip = Math.abs(face) < .3 ? .3 * (Math.sign(face) || 1) : face;
  const leg = (x, k = x < 0 ? 1 : -1) => { c.fillStyle = sp.leg ?? sp.shade; c.beginPath(); c.roundRect(L * x + stride * k * L * .018 - L * .058, L * .1, L * .116, L * .26 - Math.max(0, stride * k) * L * .055, L * .055); c.fill(); };
  const eye = (x, y, r = .032) => {
    if (asleep || happy) { c.strokeStyle = '#2a2430'; c.lineWidth = L * .017; c.lineCap = 'round'; c.beginPath(); c.arc(L * x, L * (y + (asleep ? -.008 : .012)), L * r, asleep ? .25 : Math.PI + .25, asleep ? Math.PI - .25 : TAU - .25); c.stroke(); return; }
    const shut = (t * .37 + sp.name.length * .13) % 1 > .965 ? .15 : 1; c.fillStyle = '#2a2430'; blob(c, L * x, L * y, L * r, L * r * 1.15 * shut); c.fillStyle = '#fff'; if (shut === 1) blob(c, L * (x + .009), L * (y - .012), L * r * .36, L * r * .36);
  };
  const cheek = (x, y) => { c.fillStyle = 'rgba(255,120,130,.42)'; blob(c, L * x, L * y, L * .036, L * .025); };
  const fluff = (x, y, rx, ry, n, bump, col) => { c.fillStyle = col; blob(c, L * x, L * y, L * rx, L * ry); for (let i = 0; i < n; i++) { const a = i / n * TAU + .2; blob(c, L * (x + Math.cos(a) * rx * .86), L * (y + Math.sin(a) * ry * .84), L * bump, L * bump); } };
  const give = asleep ? 0 : (Math.abs(Math.sin(t * 11)) - .45) * walk * .11;
  c.save(); c.translate(0, L * .36); c.scale(flip * (1 - give * .7), 1 + give); c.translate(0, -L * .36 - hop);
  if (sp.build) { FLAT[sp.build]({ c, sp, t, L, walk, stride, asleep, happy, eye, cheek, leg, layer, B: (x, y, rx, ry, col, rot = 0) => { c.fillStyle = col; blob(c, L * x, L * y, L * rx, L * ry, rot); }, P: (col, ...pts) => { c.fillStyle = col; poly(c, pts.map(([x, y]) => [L * x, L * y])); }, S: (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = L * w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(L * p[0], L * p[1]); if (p.length === 6) c.quadraticCurveTo(L * p[2], L * p[3], L * p[4], L * p[5]); else for (let i = 2; i < p.length; i += 2) c.lineTo(L * p[i], L * p[i + 1]); c.stroke(); } }); return c.restore(); }
  if (sp.goose) {
    c.strokeStyle = '#f08a35'; c.lineWidth = L * .05; c.lineCap = 'round'; for (const k of [-1, 1]) { const x = -.05 + k * .075 + stride * k * .02, up = Math.max(0, stride * k) * .05; c.beginPath(); c.moveTo(L * (-.05 + k * .075), L * .16); c.lineTo(L * x, L * (.34 - up)); c.lineTo(L * (x + .07), L * (.35 - up)); c.stroke(); } layer();
    c.fillStyle = sp.coat; blob(c, -L * .06, L * .05, L * .31, L * .2, -.08); poly(c, [[-L * .3, -L * .06], [-L * .47, -L * .1], [-L * .3, L * .12]]);
    c.strokeStyle = sp.coat; c.lineWidth = L * .135; c.beginPath(); c.moveTo(L * .15, L * .02); c.quadraticCurveTo(L * .29, -L * .12, L * .21, -L * .36); c.stroke(); c.fillStyle = sp.coat; blob(c, L * .23, -L * .39, L * .125, L * .115);
    c.fillStyle = '#f08a35'; c.beginPath(); c.moveTo(L * .33, -L * .44); c.quadraticCurveTo(L * .5, -L * .4, L * .49, -L * .355); c.quadraticCurveTo(L * .4, -L * .33, L * .32, -L * .345); c.fill();
    c.fillStyle = sp.shade; c.beginPath(); c.moveTo(L * .09, -L * .02); c.quadraticCurveTo(-L * .02, L * .2, -L * .32, L * .06); c.quadraticCurveTo(-L * .12, -L * .1, L * .09, -L * .02); c.fill();
    c.fillStyle = '#4a86c5'; c.beginPath(); c.roundRect(L * .165, -L * .25, L * .135, L * .06, L * .025); c.fill(); eye(.265, -.415); cheek(.24, -.36); return c.restore();
  }
  if (sp.shell) {
    c.fillStyle = sp.face; for (const [x, k] of [[-.2, 1], [.15, -1]]) { c.beginPath(); c.roundRect(L * (x - .07) + stride * k * L * .015, L * .14, L * .14, L * .22 - Math.max(0, stride * k) * L * .045, L * .06); c.fill(); } layer();
    c.strokeStyle = sp.face; c.lineCap = 'round'; c.lineWidth = L * .15; c.beginPath(); c.moveTo(L * .2, L * .16); c.lineTo(L * .36, L * .02); c.stroke(); blob(c, L * .38, -L * .02, L * .145, L * .135);
    c.fillStyle = sp.shade; c.beginPath(); c.ellipse(-L * .04, L * .15, L * .36, L * .36, 0, Math.PI, TAU); c.quadraticCurveTo(L * .3, L * .22, -L * .04, L * .22); c.quadraticCurveTo(-L * .38, L * .22, -L * .4, L * .15); c.fill();
    c.fillStyle = sp.coat; for (const [x, y, r] of [[-.04, -.07, .1], [-.21, .06, .07], [.13, .06, .07]]) blob(c, L * x, L * y, L * r, L * r * .8); eye(.42, -.04); cheek(.38, .035); return c.restore();
  }
  const sheep = sp.id === 'cloud', goat = sp.horns, low = asleep ? .12 : 0, dark = goat || sheep;
  if (!asleep) { leg(-.17); leg(.13); layer(); }
  c.save(); c.translate(0, L * low); c.scale(1, breathe); if (goat) { c.fillStyle = sp.coat; blob(c, -L * .33, -L * .02, L * .06, L * .05, .6); blob(c, -L * .02, L * .05, L * .3, L * .19); } else fluff(-.03, asleep ? .045 : -.005, sheep ? .32 : .29, sheep ? .19 : .16, 9, .1, sp.coat);
  if (asleep) { c.fillStyle = sp.shade; blob(c, -L * .17, L * .22, L * .075, L * .04); blob(c, L * .09, L * .23, L * .075, L * .04); }
  if (sp.id === 'mayor') { c.fillStyle = '#e0485a'; c.beginPath(); c.roundRect(-L * .17, -L * .2, L * .24, L * .27, L * .04); c.fill(); }
  c.restore();
  const hx = sheep ? .26 : .24, hy = asleep ? .08 : goat ? -.17 : sheep ? -.06 : -.27 - sp.neck * .4, nod = Math.sin(t * (asleep ? 1.5 : 1.9)) * .008;
  if (!sheep) { c.strokeStyle = sp.coat; c.lineCap = 'round'; c.lineWidth = L * .2; c.beginPath(); c.moveTo(L * .16, L * (.04 + low)); c.quadraticCurveTo(L * .24, L * (hy + .2), L * hx, L * (hy + .05)); c.stroke(); }
  c.save(); c.translate(L * hx, L * (hy + nod));
  if (goat) { c.strokeStyle = '#e8d3a8'; c.lineWidth = L * .05; for (const x of [-.06, .03]) { c.beginPath(); c.moveTo(L * x, -L * .1); c.quadraticCurveTo(L * x, -L * .21, L * (x - .08), -L * .23); c.stroke(); } }
  c.fillStyle = dark ? sp.face : sp.coat; if (dark) blob(c, -L * .14, L * .0, L * .075, L * .038, -.35); else for (const x of [-.075, .05]) blob(c, L * x, -L * .16, L * .038, L * .085, x);
  blob(c, 0, 0, L * .165, L * .155); if (!dark) { c.fillStyle = sp.face; blob(c, L * .08, L * .045, L * .1, L * .08); }
  if (goat) { c.fillStyle = sp.face; poly(c, [[L * .06, L * .1], [L * .13, L * .1], [L * .09, L * .2]]); } else fluff(-.03, -.13, .07, .035, 5, .05, sp.coat);
  if (dark && !asleep && !happy) { c.fillStyle = '#fff'; blob(c, L * .05, -L * .015, L * .047, L * .049); } eye(.055, -.015); cheek(.02, .065); c.fillStyle = dark ? '#f0a0a8' : '#5a3a3a'; blob(c, L * .15, L * .03, L * .022, L * .016);
  c.restore(); c.restore();
}
/** A border collie, drawn the same way as the herd. */
export function drawDog(c, t, L, run, face = 1) { puffy(c, L, (p, layer) => dogShape(p, t, L, run, face, layer)); }
function dogShape(c, t, L, run, face, layer) {
  const s = Math.sin(t * 15) * run, hop = Math.abs(s) * L * .06, dark = '#30343f', flip = Math.abs(face) < .16 ? .16 * (Math.sign(face) || 1) : face;
  c.save(); c.scale(flip, 1); c.translate(0, -hop);
  const leg = (x, k, col) => { c.save(); c.translate(L * x, L * .1); c.rotate(-s * k * .26); c.fillStyle = col; c.beginPath(); c.roundRect(-L * .045, 0, L * .09, L * .26, L * .045); c.fill(); c.restore(); };
  leg(-.16, 1, dark); leg(.19, -1, '#fff'); layer();
  c.save(); c.translate(-L * .3, -L * .02); c.rotate(-.5 + Math.sin(t * 10) * .28); c.fillStyle = dark; blob(c, -L * .15, 0, L * .18, L * .068); c.fillStyle = '#fff'; blob(c, -L * .27, 0, L * .065, L * .048); c.restore();
  c.fillStyle = dark; blob(c, -L * .06, L * .03, L * .31, L * .16, -.05); c.fillStyle = '#fff'; blob(c, L * .15, L * .055, L * .12, L * .145);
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
function drawShape(c, sp, L, alpha = 1) {
  const at = ([x, y]) => [(x - .5) * L, (y - .5) * L * .72];
  c.strokeStyle = `rgba(200,220,255,${.6 * alpha})`; c.lineWidth = Math.max(1.5, L * .012);
  for (const [a, b] of sp.lines) { c.beginPath(); c.moveTo(...at(sp.pts[a])); c.lineTo(...at(sp.pts[b])); c.stroke(); }
  sp.pts.forEach((p, i) => starDot(c, ...at(p), L * .042, i));
}

export { FISH, drawFish, fitFish, upright };
export const ALL = [...FISH, ...THINGS, ...HERD, ...SHAPES];

/** Draws any entry centred on the origin, about L units long. */
export function drawItem(c, it, t, L) {
  if (it.kind === 'fish') drawFish(c, it, t, L, { effort: .7 });
  else if (it.kind === 'beast') drawBeast(c, it, t, L, { asleep: it.sleepy });
  else if (it.kind === 'shape') drawShape(c, it, L * .8);
  else puffy(c, L, p => it.paint(p, L));
}
export const cm = L => L < 100 ? `${Math.round(L)} cm` : `${(L / 100).toFixed(2)} m`;
