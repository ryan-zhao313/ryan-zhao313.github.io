import { puffy } from './puffy.js';
import { TAU, clamp } from './math.js';

const INK = '#2a2140', blob = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };

/* Seen from the side, nose towards +x. `shape` picks the body, `girth` is half its height, `span` half of everything including fins, `eye` the near eye's radius. */
const F = (id, name, note, o) => ({ id, name, note, place: 'lake', kind: 'fish', pace: 1, ...o });
export const FISH = [
  F('crumb', 'Crumb', 'The smallest fish in the lake. Has big plans.', { size: [5, 10], shape: 'round', girth: .35, span: .48, eye: .15, mouth: 'o', base: '#ffe27a', back: '#ffb93d', pace: 1.5 }),
  F('blush', 'Blush', 'Turns pinker the longer you look.', { size: [12, 19], shape: 'blob', girth: .37, span: .5, eye: .13, base: '#ffb3c6', back: '#ff86a5', pace: 1.1 }),
  F('confetti', 'Confetti', 'Late to every party. Brings its own.', { size: [13, 21], shape: 'kite', girth: .32, span: .54, eye: .12, base: '#8ff0cf', back: '#42cfa4', mark: '#ff7fa8', pattern: 'spots', pace: 1.3, weather: ['petals'] }),
  F('marmalade', 'Marmalade', 'Sticks to the shallows. Leaves slightly sweeter than it arrived.', { size: [26, 38], shape: 'fan', girth: .31, span: .46, eye: .135, mouth: 'o', base: '#ff9d3c', back: '#ffb866', mark: '#ffd08a', pattern: 'spots' }),
  F('hiccup', 'Hiccup', 'Swims in jerks. Has tried holding its breath.', { size: [24, 34], shape: 'box', girth: .31, span: .45, eye: .13, base: '#ffd94f', back: '#f5ab2e', mark: '#ffb52e', pattern: 'spots', jerk: 1, pace: 1.2 }),
  F('nigiri', 'Nigiri', 'Got away once. Does not like to talk about it.', { size: [34, 46], shape: 'pill', girth: .27, span: .4, eye: .105, base: '#fffaf0', back: '#ff8a5c', mark: '#ff8a5c', pattern: 'saddle' }),
  F('midnight', 'Midnight Snack', 'Only out after dark. Never admits what it ate.', { size: [34, 48], shape: 'chomp', girth: .34, span: .52, eye: .13, lure: 1, base: '#7a68e0', back: '#5140b8', when: ['night'] }),
  F('frills', 'Frills', 'An axolotl. Smiling since birth, and not about to stop.', { size: [40, 56], shape: 'axolotl', girth: .23, span: .38, eye: .085, base: '#ffb8d2', back: '#ff7fae', pace: .8 }),
  F('puff', 'Deep Breath', 'Holding it. Has been for some time.', { size: [44, 60], shape: 'puff', girth: .39, span: .52, eye: .13, base: '#ffd84a', back: '#f7a531', pace: .6 }),
  F('inkwell', 'Inkwell', 'Dropped once. Never quite came out.', { size: [44, 62], shape: 'octopus', girth: .29, span: .42, eye: .11, mouth: 'o', base: '#6f7fe8', back: '#5564cf', pace: .7 }),
  F('pyjama', 'Pyjama Carp', 'Stripes all over. Has not been properly awake since spring.', { size: [60, 80], shape: 'pill', girth: .3, span: .44, eye: .11, base: '#fff6e6', back: '#6fa3ee', mark: '#6fa3ee', pattern: 'stripes', pace: .6 }),
  F('patches', 'Patches', 'No two are alike, and each one has checked.', { size: [62, 84], shape: 'koi', girth: .27, span: .41, eye: .095, base: '#ffffff', back: '#ff8f6b', mark: '#ff6b4a', pattern: 'patches', pace: .7 }),
  F('noodle', 'Loose Noodle', 'Slipped off somebody\'s fork.', { size: [90, 120], shape: 'long', girth: .085, span: .2, eye: .05, wave: 2.1, base: '#8fe07a', back: '#52bd5c', pace: .9 }),
  F('toolbox', 'Toolbox', 'A hammerhead. Offers to fix things nobody has broken.', { size: [95, 125], shape: 'hammer', girth: .16, span: .34, eye: .07, base: '#8fb4d9', back: '#6790bd', pace: .9 }),
  F('grandpa', 'Grandpa Pike', 'Was here before the lake, and will tell you so.', { size: [110, 140], shape: 'pike', girth: .16, span: .3, eye: .07, mouth: 'moustache', base: '#b3c566', back: '#8ca043', pace: .7, rare: .6 }),
  F('unicorn', 'Toothpick', 'A narwhal, travel size.', { size: [105, 135], shape: 'whale', girth: .27, span: .42, eye: .08, base: '#a9d0ff', back: '#74a9ee', horn: 1, pace: .7, rare: .6 }),
  F('foghorn', 'Foghorn', 'You hear about it first, and see it a good while later.', { size: [115, 145], shape: 'sun', girth: .35, span: .56, eye: .1, mouth: 'o', base: '#eef3fb', back: '#b9c8e6', pace: .45, weather: ['mist'] }),
  F('umbrella', 'Umbrella Ray', 'Opens when it rains.', { size: [125, 160], shape: 'ray', girth: .2, span: .44, eye: .08, base: '#6fa0ea', back: '#4a7bd0', mark: '#cfe2ff', pace: .6, weather: ['rain'] }),
  F('landlord', 'The Landlord', 'Owns the deep end. Lets you stay.', { size: [180, 230], shape: 'whale', girth: .32, span: .46, eye: .07, base: '#4f8f9c', back: '#37717f', pace: .4, rare: .4 }),
];
/** How long to draw one so that it fits a picture, with small ones still looking small. */
export const fitFish = (sp, W, H) => Math.min(W * (sp.horn ? .8 : .95), H / (sp.span * 2)) * clamp(.62 + sp.size[1] / 260, .62, 1);

const BODY = { blob: [.72, .52, .8], kite: [1.15, 1.1, .74], fan: [.72, .5, .58], pill: [.84, .5, .8], chomp: [.62, .52, .78], pike: [.75, .42, .86], round: [.92, .5, .82], box: [.92, .38, .8], koi: [.66, .55, .8], long: [.8, .3, .92], whale: [.6, .54, .82], axolotl: [.56, .6, .8], puff: [.95, .5, .86], hammer: [.6, .55, .84], sun: [.95, .5, .78], ray: [.7, .7, .74] };

/** Fish are drawn side on, so one heading left has to turn over to stay the right way up. Eases there, and holds still while it swims straight up or down. */
export function upright(f, dt) {
  const k = Math.cos(f.a); if (Math.abs(k) > .3 || !f.roll) f.rollTo = Math.sign(k) || 1;
  f.roll = f.roll ? f.roll + clamp(f.rollTo - f.roll, -dt * 7, dt * 7) : f.rollTo; return f.roll;
}
export function drawFish(c, sp, t, L, { flat, effort = 1, roll = 1 } = {}) {
  if (flat) { c.fillStyle = flat; blob(c, -L * .02, 0, L * .42, L * sp.girth * .95); return; }
  c.save(); c.scale(1, Math.abs(roll) < .3 ? .3 * (Math.sign(roll) || 1) : roll); puffy(c, L * 1.05, p => paint(p, sp, t, L, effort), .7); c.restore();
}
const oval = (p, x, y, rx, ry, rot = 0) => { p.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; };
function paint(c, sp, t, L, effort) {
  const u = v => v * L, g = sp.girth, r = sp.eye, sway = t * (4 + 70 / (L + 14)) * sp.pace, lw = Math.min(u(.028), 1.2 + u(.011)), shape = sp.shape;
  const ink = (p, col) => { c.lineJoin = c.lineCap = 'round'; c.lineWidth = lw * 2; c.strokeStyle = INK; c.stroke(p); c.fillStyle = col; c.fill(p); };
  const line = (w, col, f) => { c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.lineWidth = w; c.beginPath(); f(); c.stroke(); };
  const eyes = (x, y) => {
    const shut = (t * .21 + sp.name.length * .17) % 1 > .975, look = .2 + Math.sin(t * .6 + sp.name.length) * .12;
    for (const [ex, ey, R] of [[x + r * 1.72, y - r * .5, r * .86], [x, y, r]]) {
      ink(oval(new Path2D(), u(ex), u(ey), u(R), u(R)), shut ? sp.base : '#fff');
      if (shut) { line(lw, INK, () => c.arc(u(ex), u(ey - R * .15), u(R * .55), .4, Math.PI - .4)); continue; }
      const px = u(ex + R * look), py = u(ey + R * .1); c.fillStyle = INK; blob(c, px, py, u(R * .56), u(R * .6)); c.fillStyle = '#fff'; blob(c, px - u(R * .17), py - u(R * .22), u(R * .2), u(R * .2)); blob(c, px + u(R * .2), py + u(R * .2), u(R * .09), u(R * .09));
    }
  };
  const face = (x, y, mx, my) => {
    c.fillStyle = '#ff7f9d'; c.globalAlpha = .5; blob(c, u(mx - r * 1.05), u(my - r * .12), u(r * .42), u(r * .28)); c.globalAlpha = 1;
    if (sp.mouth === 'o') { c.fillStyle = '#7a2f4a'; blob(c, u(mx), u(my), u(r * .2), u(r * .26)); } else line(Math.max(lw * .9, u(r * .13)), INK, () => c.arc(u(mx), u(my - r * .22), u(r * .4), .35, 2.5));
    if (sp.mouth === 'moustache') { const p = new Path2D(); oval(p, u(mx - .035), u(my - .02), u(.05), u(.024), -.35); oval(p, u(mx + .035), u(my - .02), u(.05), u(.024), .35); ink(p, '#fff'); }
    eyes(x, y);
  };
  const flap = Math.sin(sway * .7) * .16;
  const hand = (x, y, s) => { const p = new Path2D(); for (const [a, k] of [[-.55, .8], [0, 1], [.55, .8]]) { const A = 2.75 + a + flap; oval(p, u(x + Math.cos(A) * s * .6 * k), u(y + Math.sin(A) * s * .6 * k), u(s * .6 * k), u(s * .25), A); } ink(p, sp.back); };

  if (shape === 'octopus') {
    const p = new Path2D(), arms = []; for (let i = 0; i < 4; i++) { const w = Math.sin(sway * 1.1 + i * 1.3) * .05, y = -.17 + i * .125; arms.push([y, w, -.42 + Math.abs(i - 1.5) * .05]); }
    for (const [wide, col] of [[u(.1) + lw * 2, INK], [u(.1), sp.back]]) for (const [y, w, end] of arms) line(wide, col, () => { c.moveTo(0, u(y * .8)); c.quadraticCurveTo(u(-.2), u(y + w), u(end), u(y * 1.15 - w)); });
    ink(oval(p, u(.16), u(-.01), u(.33), u(g)), sp.base); c.fillStyle = sp.back; c.globalAlpha = .6; for (const [x, y, s] of [[.02, -.17, .035], [-.05, -.08, .025], [.1, -.22, .022]]) blob(c, u(x), u(y), u(s), u(s)); c.globalAlpha = 1;
    return face(.17, -.05, .36, .13);
  }
  const [p, q, len] = BODY[shape], bend = u(.035) * effort * (sp.wave ?? 1), spine = s => Math.sin(sway - s * (sp.wave ? 6 : 3)) * bend * s * s * (sp.wave ? 1.5 : 1), X = s => u(.5 - s * len), wide = s => u(g) * Math.sin(Math.PI * clamp(s, 0, 1) ** p) ** q;
  const body = new Path2D(), pts = [], N = 20, at = i => (1 - Math.cos(i / N * Math.PI)) / 2;
  for (let i = 0; i <= N; i++) pts.push([X(at(i)), spine(at(i)) - (i % N ? wide(at(i)) : 0)]); for (let i = N - 1; i > 0; i--) pts.push([X(at(i)), spine(at(i)) + wide(at(i)) * 1.04]);
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (i) body.quadraticCurveTo(a[0], a[1], m[0], m[1]); else body.moveTo(m[0], m[1]); }); { const a = pts[0], b = pts[1]; body.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); body.closePath(); }

  const lobes = (s, h, side = -1, n = 3) => { const f = new Path2D(); for (let i = 0; i < n; i++) { const k = s + (i - (n - 1) / 2) * h * .62 / len, tall = h * (1 - i * .16); oval(f, X(k) - u(h * .1), spine(k) + side * (wide(k) + u(tall * .28)), u(h * .36), u(tall * .62), side * (.22 + flap * .5)); } ink(f, sp.back); };
  const spike = (s, h, side = -1, w = .8) => { const f = new Path2D(), y = spine(s) + side * wide(s) * .8; f.moveTo(X(s) + u(h * w * .7), y); f.quadraticCurveTo(X(s) + u(h * .1), y + side * u(h * .7), X(s) - u(h * .55), y + side * u(h * 1.15)); f.quadraticCurveTo(X(s) - u(h * .3), y + side * u(h * .4), X(s) - u(h * w * .6), y); f.closePath(); ink(f, sp.back); };
  if (shape === 'puff') { const f = new Path2D(); for (let i = 0; i < 13; i++) { const a = -2.75 + i * .46; oval(f, X(.5) + Math.cos(a) * u(len * .5 + .01), Math.sin(a) * u(g + .015), u(.05), u(.026), a); } ink(f, sp.back); }
  else if (shape === 'hammer') { spike(.5, .17); } else if (shape === 'sun') { spike(.62, .24, -1, .7); spike(.62, .24, 1, .7); } else if (shape === 'kite') { spike(.5, .24, -1, .6); spike(.5, .24, 1, .6); }
  else if (shape === 'ray') { spike(.5, .24 + flap * .25, -1, 1.2); } else if (shape === 'axolotl') { const f = new Path2D(); for (let i = 0; i < 3; i++) { const a = -1.72 - i * .4 + flap * .3; oval(f, X(.2) + Math.cos(a) * u(.27), Math.sin(a) * u(.27), u(.13), u(.042), a); } ink(f, sp.back); }
  else if (shape === 'long') { for (const s of [.3, .45, .6]) lobes(s, .06, -1, 2); } else if (shape !== 'whale') lobes(.5, shape === 'pike' ? .12 : shape === 'fan' ? .22 : .17);
  if (sp.lure) { line(lw * 2.6, INK, () => { c.moveTo(u(.02), u(-g * .8)); c.quadraticCurveTo(u(.2), u(-.62), u(.46), u(-.42)); }); line(lw * 1.1, sp.back, () => { c.moveTo(u(.02), u(-g * .8)); c.quadraticCurveTo(u(.2), u(-.62), u(.46), u(-.42)); }); ink(oval(new Path2D(), u(.48), u(-.4), u(.055), u(.055)), '#ffe36e'); }
  if (sp.horn) { const f = new Path2D(); f.moveTo(X(.07), u(-.1)); f.lineTo(u(.68), u(-.2)); f.lineTo(X(.04), u(-.03)); f.closePath(); ink(f, '#fff3cf'); }

  /* Tail and body share one outline, so nothing shows where they meet. */
  const whole = new Path2D(), T = { whale: .15, long: .06, fan: .2, ray: .1, puff: .1, sun: .1, pike: .12, hammer: .15 }[shape] ?? .135, tx = X(.93), ty = spine(.95), beat = .82 + Math.sin(sway - 2.6) * .16 * effort, tilt = shape === 'whale' ? -.35 : 0;
  if (shape === 'ray') { line(u(.03) + lw * 2, INK, () => { c.moveTo(tx, ty); c.quadraticCurveTo(u(-.5), u(.04), u(-.72), u(flap * .3)); }); line(u(.03), sp.back, () => { c.moveTo(tx, ty); c.quadraticCurveTo(u(-.5), u(.04), u(-.72), u(flap * .3)); }); }
  else for (const k of [-1, 1]) { const a = Math.PI - k * .62 + tilt; oval(whole, tx + Math.cos(a) * u(T * .85) * beat, ty + Math.sin(a) * u(T * .85), u(T), u(T * .46), a); }
  if (shape === 'hammer') whole.roundRect(u(.31), u(-.2), u(.18), u(.35), u(.075));
  const joined = new Path2D(whole); joined.addPath(body); ink(joined, sp.base); c.fill(whole); c.fill(body);

  c.save(); c.clip(body); c.fillStyle = c.strokeStyle = sp.mark ?? sp.back; const w = u(g);
  if (sp.pattern === 'spots') for (const [s, y, k] of [[.62, -.5, .2], [.8, .1, .17], [.6, .62, .16]]) blob(c, X(s), y * w, k * w, k * w);
  if (sp.pattern === 'stripes') for (const s of [.5, .67, .84]) line(u(.055), sp.mark, () => { c.moveTo(X(s), -w * 1.2); c.quadraticCurveTo(X(s) - u(.05), 0, X(s), w * 1.2); });
  if (sp.pattern === 'patches') { blob(c, X(.55), -w * .85, u(.17), w * .5); blob(c, X(.86), w * .1, u(.09), w * .55); blob(c, X(.42), w * 1, u(.1), w * .3); }
  if (sp.pattern === 'saddle') { blob(c, X(.6), -w * .75, u(.36), w * .72); for (const s of [.52, .68, .84]) line(u(.026), '#ffd6c2', () => { c.moveTo(X(s), -w * .95); c.lineTo(X(s) - u(.035), -w * .25); }); }
  if (shape === 'whale' || shape === 'hammer' || shape === 'pike') { c.globalAlpha = .55; c.fillStyle = '#fff'; blob(c, X(.4), w * 1.05, u(len * .5), w * .62); c.globalAlpha = 1; }
  else if (!sp.pattern && shape !== 'long' && shape !== 'ray') { c.globalAlpha = .75; for (const [s, y] of [[.6, -.55], [.76, -.15], [.66, .3], [.5, .68], [.84, .3]]) line(lw * .7, sp.back, () => { const x = X(s), k = u(.024); c.arc(x - k, y * w, k, .2, Math.PI - .2); c.moveTo(x + k * 1.98, y * w + k * .2); c.arc(x + k, y * w, k, .2, Math.PI - .2); }); c.globalAlpha = 1; }
  c.restore();

  if (shape === 'hammer') { hand(-.02, .08, .13); line(Math.max(lw * .9, u(.01)), INK, () => c.arc(u(.42), u(.075), u(.03), .35, 2.7)); c.fillStyle = '#ff7f9d'; c.globalAlpha = .5; blob(c, u(.36), u(.09), u(.026), u(.018)); c.globalAlpha = 1; return eyes(.34, -.14); }
  const big = shape === 'whale'; if (shape === 'axolotl') { const f = new Path2D(); for (const s of [.45, .72]) oval(f, X(s), wide(s) * .9 + u(.02), u(.032), u(.055), .3 + flap); ink(f, sp.base); } else if (shape === 'ray') hand(.02, .06, .2); else if (shape !== 'long') hand(X(big ? .5 : .62) / L, g * (big ? .55 : .42), big ? .17 : shape === 'pike' ? .1 : .14);
  const low = Math.min(.3, r * 2.5 / g * .2); face(.5 - r * (g < .1 ? 2.3 : 2.35), g < .1 ? -.045 : -g * .22 - (g < .22 ? r * .35 : 0), .5 - (big ? .075 : shape === 'kite' ? .19 : r * .95), g < .1 ? .03 : g * (.24 + low));
}
