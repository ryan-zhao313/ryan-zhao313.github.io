import { puffy } from './puffy.js';
import { FISH, drawFish, fitFish, upright } from './fish.js';
import { TAU, clamp } from './math.js';
export { DOGS, TRICKS, drawDog, drawTrick, dogToday, dogChosen, chooseDog, dogFace } from './dogs.js';

const blob = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const poly = (c, pts) => { c.beginPath(); pts.forEach(p => c.lineTo(...p)); c.closePath(); c.fill(); };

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
  H('overtime', 'Overtime', 'A bee. Still on the clock.', { build: 'bee', coat: '#ffcf33', shade: '#e0a11c', face: '#ffdb5c', len: 50, speed: 1.2, flock: .5 }),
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
  bear({ c, sp, t, L, B, S, eye, cheek, layer }) {
    const n = Math.sin(t * 1.7) * .006, y = -.2 + n; for (const x of [-.02, .085]) B(x + .02, .272, .055, .036, '#4a7fd4'); S('#e8b02f', .085, .08, .05, .15, .06, .2, -.02); layer();
    c.fillStyle = '#ffc93c'; c.beginPath(); c.moveTo(-L * .08, -L * .06); c.bezierCurveTo(-L * .17, -L * .03, -L * .16, L * .12, -L * .215, L * .235); c.quadraticCurveTo(-L * .22, L * .285, -L * .17, L * .285); c.lineTo(L * .13, L * .285); c.quadraticCurveTo(L * .18, L * .285, L * .172, L * .235); c.bezierCurveTo(L * .13, L * .12, L * .16, -L * .03, L * .08, -L * .06); c.fill();
    S('#f0a92a', .026, -.195, .24, -.02, .262, .155, .24); S('#f0a92a', .014, .075, .02, .095, .23); for (const k of [.1, .175]) B(.055 + k * .1, k, .015, .015, '#fff6e2'); layer();
    for (const [x, d] of [[-.15, -.4], [.18, .4]]) { B(x, y - .13, .068, .066, sp.coat, d); B(x, y - .125, .036, .035, '#ffc4cf', d); } B(.02, y, .235, .19, sp.coat);
    B(.1, y + .075, .078, .055, sp.face); B(.105, y + .046, .03, .021, INK); S(INK, .013, .068, y + .082, .088, y + .104, .105, y + .08); S(INK, .013, .105, y + .08, .122, y + .104, .142, y + .082);
    eye(-.02, y + .03, .032); eye(.195, y + .03, .029); cheek(-.075, y + .085); cheek(.198, y + .088);
    B(.015, y - .165, .115, .085, '#ffc93c'); B(.015, y - .118, .165, .034, '#f0a92a'); layer();
    S('#ffc93c', .1, -.085, .05, -.03, .125, .1, .055); S('#f0a92a', .1, .115, .045, .125, .04); B(.18, .005, .05, .048, sp.coat);
  },
  pig({ sp, t, B, P, eye, cheek, leg, layer }) {
    leg(-.17); leg(.13); layer(); B(-.38, .03, .04, .04, sp.face); B(-.04, .06, .31, .21, sp.coat); const f = Math.sin(t * 3) * .1; B(-.17, -.1, .14, .06, '#fff', .7 + f); B(-.18, -.03, .11, .05, '#fff', .3 + f);
    P(sp.face, [.12, -.13], [.15, -.27], [.27, -.17]); B(.24, -.04, .175, .165, sp.coat); B(.36, -.01, .06, .065, sp.face); B(.35, -.01, .01, .018, '#b8446a'); B(.382, -.01, .01, .018, '#b8446a'); eye(.25, -.07); cheek(.2, .01);
  },
  cow({ sp, B, S, cheek, leg, layer }) {
    leg(-.18); leg(.14); layer(); S(sp.shade, .035, -.32, .02, -.4, .1, -.38, .2); B(-.04, .055, .32, .21, sp.coat); S('#ffeccb', .05, .15, -.17, .06, -.19, .05, -.3); S('#ffeccb', .05, .34, -.17, .43, -.19, .44, -.3);
    B(.25, -.05, .165, .165, sp.coat); B(.28, .05, .11, .075, sp.face); B(.255, .035, .013, .017, '#8a4a3a'); B(.315, .035, .013, .017, '#8a4a3a'); cheek(.16, .03); for (const [x, a] of [[.16, .2], [.25, 0], [.34, -.2]]) B(x, -.1, .065, .1, '#f7a562', a);
  },
  penguin({ sp, stride, swing, B, P, S, eye, cheek, layer }) {
    for (const [x, k] of [[-.05, 1], [.1, -1]]) { S('#ff9a3c', .05, x + stride * k * .02, .24, x + stride * k * .035, .325 - Math.max(0, swing * k) * .04); B(x + .025 + stride * k * .035, .34 - Math.max(0, swing * k) * .04, .075, .032, '#ff9a3c'); } layer(); B(.02, .0, .22, .28, sp.coat); B(.08, .07, .15, .18, '#fff'); B(.1, -.13, .125, .105, '#fff'); B(-.13, .08, .05, .14, sp.shade, .2 + Math.abs(stride) * .4);
    P('#ff9a3c', [.17, -.16], [.27, -.12], [.17, -.08]); eye(.1, -.15, .03); cheek(.07, -.08); P('#ff4d6d', [.09, .01], [.01, -.035], [.01, .055]); P('#ff4d6d', [.09, .01], [.17, -.035], [.17, .055]);
  },
  bee({ c, sp, t, L, speed, B, S, eye, cheek, layer }) {
    const y = -.02, f = Math.sin(t * 34) * .22, back = speed * .05; c.rotate(speed * .14); for (const x of [-.14, -.02, .1]) S(INK, .028, x, y + .18, x - .02 - back, y + .25, x + .01 - back * 1.6, y + .29);
    layer(); B(-.12, y - .23, .09, .16, '#dff0ff', -.4 + f); B(.0, y - .23, .09, .16, '#dff0ff', .1 - f); c.save(); c.beginPath(); c.ellipse(-L * .04, L * (y + .03), L * .3, L * .22, 0, 0, TAU); c.clip(); c.fillStyle = sp.coat; c.fillRect(-L, -L, L * 2, L * 2); for (const x of [-.2, -.04]) S(INK, .075, x, y - .24, x + .035, y + .03, x, y + .3); c.restore();
    S(INK, .02, .17, y - .15, .19, y - .23, .25, y - .25); B(.26, y - .25, .028, .028, INK); eye(.17, y - .01, .034); cheek(.12, y + .07);
  },
  frog({ sp, L, c, air, B, P, S, cheek, asleep, happy }) {
    S(sp.shade, .085, -.15, .22, -.16 - air * .28, .31 - air * .02); B(-.15 - air * .05, .2, .13 + air * .03, .11 - air * .025, sp.shade, -air * .3); B(-.16 - air * .34, .335 - air * .03, .12, .035, sp.shade, air * .5); B(-.01, .09, .23, .2, sp.coat); B(.08, .12, .13, .13, sp.face); for (const x of [-.03, .17]) { S(sp.shade, .06, x, .2, x + .01 + air * .1, .32 - air * .05); B(x + .035 + air * .11, .335 - air * .06, .065, .03, sp.shade, -air * .4); } B(.02, -.15, .08, .08, sp.coat); B(.2, -.15, .08, .08, sp.coat); B(.1, -.03, .22, .15, sp.coat);
    for (const x of [.03, .21]) { if (asleep || happy) { S(INK, .018, x - .03, -.15, x, -.18, x + .03, -.15); continue; } B(x, -.155, .052, .054, '#fff'); B(x + .01, -.15, .034, .038, INK); B(x + .02, -.165, .012, .012, '#fff'); }
    S('#2f7d3a', .018, .02, .01, .12, .075, .22, .01); cheek(-.03, -.01); cheek(.27, -.01); c.save(); c.translate(L * .012, -L * .243); c.rotate(-.16); P('#ffcf33', [-.07, .03], [-.08, -.08], [-.035, -.03], [0, -.09], [.035, -.03], [.08, -.08], [.07, .03]); c.restore();
  },
  hedgehog({ sp, tuck, B, P, leg, eye, cheek, layer }) {
    if (tuck) { P(sp.coat, ...Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU, k = i % 2 ? .3 : .235; return [Math.cos(a) * k, .1 + Math.sin(a) * k]; })); B(.11, .12, .1, .11, sp.face); B(.18, .1, .03, .028, INK); eye(.1, .09, .026); return; }
    leg(-.14); leg(.13); layer(); const pts = []; for (let i = 0; i <= 14; i++) { const a = 2.75 + i / 14 * 3.3, k = .25 + (i % 2 ? .07 : 0); pts.push([-.04 + Math.cos(a) * k * 1.1, .1 + Math.sin(a) * k]); } P(sp.coat, ...pts, [.16, .2], [-.26, .21]);
    B(.0, .16, .23, .09, sp.face); B(.16, .11, .16, .145, sp.face); P(sp.face, [.2, .02], [.4, .12], [.2, .24]); B(.39, .125, .036, .032, INK); B(.08, -.0, .05, .05, sp.face); eye(.23, .075, .032); cheek(.19, .155);
  },
};

/** How fast the legs turn over, in radians a second, so the feet keep up with the ground instead of scuttling. */
export const pace = (v, L, most = 12) => Math.min(most, v / L * 19);
/** One frog hop: `k` runs from 0 to 1 in the air, then on to `LANDED` while it squashes and settles. */
export const LANDED = 1.25;
/** How far off the ground an animal is: a frog in mid hop, or a bee, which hovers. */
export const lift = (o, L) => o.sp?.build === 'bee' ? L * (.36 + Math.sin(o.t * 2.6) * .06) : Math.sin(clamp(o.leap ?? 0) * Math.PI) * L * .5;
/** Stands upright with its feet at y = .36 L. `face` runs from -1 (left) to 1 (right). */
export function drawBeast(c, sp, t, L, o) { puffy(c, L, (p, layer) => beastShape(p, sp, t, L, o, layer), { box: [-.6, -.76, .6, .52] }); }
function beastShape(c, sp, t, L, { walk = 0, step = 0, face = 1, leap, asleep = false, happy = false, tuck = false } = {}, layer) {
  const speed = walk; if (sp.build === 'frog' || sp.build === 'bee') walk = 0; const fly = clamp(leap ?? 0), air = Math.sin(fly * Math.PI) ** .6;
  const stride = Math.sin(step) * walk, swing = Math.cos(step) * walk, hop = asleep ? 0 : Math.abs(swing) * .03 * L, breathe = 1 + Math.sin(t * (asleep ? 1.5 : 2.3)) * (asleep ? .03 : .012);
  const flip = Math.abs(face) < .3 ? .3 * (Math.sign(face) || 1) : face;
  const leg = (x, k = x < 0 ? 1 : -1) => { c.fillStyle = sp.leg ?? sp.shade; c.save(); c.translate(L * x, L * .1); c.rotate(-stride * k * .2); c.beginPath(); c.roundRect(-L * .058, 0, L * .116, L * .26 - Math.max(0, swing * k) * L * .05, L * .055); c.fill(); c.restore(); };
  const eye = (x, y, r = .032) => {
    if (asleep || happy) { c.strokeStyle = '#2a2430'; c.lineWidth = L * .017; c.lineCap = 'round'; c.beginPath(); c.arc(L * x, L * (y + (asleep ? -.008 : .012)), L * r, asleep ? .25 : Math.PI + .25, asleep ? Math.PI - .25 : TAU - .25); c.stroke(); return; }
    const shut = (t * .37 + sp.name.length * .13) % 1 > .965 ? .15 : 1; c.fillStyle = '#2a2430'; blob(c, L * x, L * y, L * r, L * r * 1.15 * shut); c.fillStyle = '#fff'; if (shut === 1) blob(c, L * (x + .009), L * (y - .012), L * r * .36, L * r * .36);
  };
  const cheek = (x, y) => { c.fillStyle = 'rgba(255,120,130,.42)'; blob(c, L * x, L * y, L * .036, L * .025); };
  const fluff = (x, y, rx, ry, n, bump, col) => { c.fillStyle = col; blob(c, L * x, L * y, L * rx, L * ry); for (let i = 0; i < n; i++) { const a = i / n * TAU + .2; blob(c, L * (x + Math.cos(a) * rx * .86), L * (y + Math.sin(a) * ry * .84), L * bump, L * bump); } };
  const give = asleep ? 0 : leap > 1 ? -.2 * Math.sin((leap - 1) / (LANDED - 1) * Math.PI) : (Math.abs(swing) - .45 * walk) * .05 + air * .06;
  c.save(); c.translate(0, L * .36); c.scale(flip * (1 - give * .7), 1 + give); c.translate(0, -L * .36 - hop); if (fly && fly < 1) c.rotate(-.42 * Math.cos(fly * Math.PI) * air);
  if (sp.build) { FLAT[sp.build]({ c, sp, t, L, air, speed, walk, stride, swing, asleep, happy, tuck, eye, cheek, leg, layer, B: (x, y, rx, ry, col, rot = 0) => { c.fillStyle = col; blob(c, L * x, L * y, L * rx, L * ry, rot); }, P: (col, ...pts) => { c.fillStyle = col; poly(c, pts.map(([x, y]) => [L * x, L * y])); }, S: (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = L * w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(L * p[0], L * p[1]); if (p.length === 6) c.quadraticCurveTo(L * p[2], L * p[3], L * p[4], L * p[5]); else for (let i = 2; i < p.length; i += 2) c.lineTo(L * p[i], L * p[i + 1]); c.stroke(); } }); return c.restore(); }
  if (sp.goose) {
    c.strokeStyle = '#f08a35'; c.lineWidth = L * .05; c.lineCap = 'round'; for (const k of [-1, 1]) { const x = -.05 + k * .075 + stride * k * .045, up = Math.max(0, swing * k) * .05; c.beginPath(); c.moveTo(L * (-.05 + k * .075), L * .16); c.lineTo(L * x, L * (.34 - up)); c.lineTo(L * (x + .07), L * (.35 - up)); c.stroke(); } layer();
    c.fillStyle = sp.coat; blob(c, -L * .06, L * .05, L * .31, L * .2, -.08); poly(c, [[-L * .3, -L * .06], [-L * .47, -L * .1], [-L * .3, L * .12]]);
    c.strokeStyle = sp.coat; c.lineWidth = L * .135; c.beginPath(); c.moveTo(L * .15, L * .02); c.quadraticCurveTo(L * .29, -L * .12, L * .21, -L * .36); c.stroke(); c.fillStyle = sp.coat; blob(c, L * .23, -L * .39, L * .125, L * .115);
    c.fillStyle = '#f08a35'; c.beginPath(); c.moveTo(L * .33, -L * .44); c.quadraticCurveTo(L * .5, -L * .4, L * .49, -L * .355); c.quadraticCurveTo(L * .4, -L * .33, L * .32, -L * .345); c.fill();
    c.fillStyle = sp.shade; c.beginPath(); c.moveTo(L * .09, -L * .02); c.quadraticCurveTo(-L * .02, L * .2, -L * .32, L * .06); c.quadraticCurveTo(-L * .12, -L * .1, L * .09, -L * .02); c.fill();
    c.fillStyle = '#4a86c5'; c.beginPath(); c.roundRect(L * .165, -L * .25, L * .135, L * .06, L * .025); c.fill(); eye(.265, -.415); cheek(.24, -.36); return c.restore();
  }
  if (sp.shell && tuck) {
    c.translate(0, L * .13); c.fillStyle = sp.face; blob(c, L * .29, L * .13, L * .085, L * .08); eye(.315, .115, .026); layer();
    c.fillStyle = sp.shade; c.beginPath(); c.ellipse(-L * .04, L * .15, L * .36, L * .36, 0, Math.PI, TAU); c.quadraticCurveTo(L * .3, L * .22, -L * .04, L * .22); c.quadraticCurveTo(-L * .38, L * .22, -L * .4, L * .15); c.fill();
    c.fillStyle = sp.coat; for (const [x, y, r] of [[-.04, -.07, .1], [-.21, .06, .07], [.13, .06, .07]]) blob(c, L * x, L * y, L * r, L * r * .8); return c.restore();
  }
  if (sp.shell) {
    c.fillStyle = sp.face; for (const [x, k] of [[-.2, 1], [.15, -1]]) { c.beginPath(); c.roundRect(L * (x - .07) + stride * k * L * .035, L * .14, L * .14, L * .22 - Math.max(0, swing * k) * L * .045, L * .06); c.fill(); } layer();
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
export const ALL = [...FISH, ...HERD, ...SHAPES];

/** Draws any entry centred on the origin, about L units long. */
export function drawItem(c, it, t, L) {
  if (it.kind === 'fish') drawFish(c, it, t, L, { effort: .7 });
  else if (it.kind === 'beast') drawBeast(c, it, t, L, { asleep: it.sleepy });
  else drawShape(c, it, L * .8);
}
export const cm = L => L < 100 ? `${Math.round(L)} cm` : `${(L / 100).toFixed(2)} m`;
