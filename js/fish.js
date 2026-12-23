import { puffy } from './puffy.js';
import { TAU, clamp } from './math.js';

const INK = '#2a2140', blob = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };

/* Seen from above, nose towards +x. `shape` picks the body, `girth` is half its width, `span` half of everything including fins. */
const F = (id, name, note, o) => ({ id, name, note, place: 'lake', kind: 'fish', pace: 1, ...o });
export const FISH = [
  F('crumb', 'Crumb', 'The smallest fish in the lake. Has big plans.', { size: [5, 10], shape: 'round', girth: .31, span: .42, eye: .115, mouth: 'o', base: '#ffe27a', back: '#ffb93d', pace: 1.5 }),
  F('blush', 'Blush', 'Turns pinker the longer you look.', { size: [12, 19], shape: 'blob', girth: .36, span: .46, eye: .07, mouth: 'frown', nose: 1, base: '#ffb3c6', back: '#ff86a5', pace: 1.1 }),
  F('confetti', 'Confetti', 'Late to every party. Brings its own.', { size: [13, 21], shape: 'kite', girth: .3, span: .46, eye: .075, mouth: 'lips', base: '#8ff0cf', back: '#42cfa4', mark: '#ff7fa8', pattern: 'spots', pace: 1.3, weather: ['petals'] }),
  F('marmalade', 'Marmalade', 'Sticks to the shallows. Leaves slightly sweeter than it arrived.', { size: [26, 38], shape: 'fan', girth: .27, span: .42, eye: .1, mouth: 'o', base: '#ff9d3c', back: '#ffb866', mark: '#ffd08a', pattern: 'spots' }),
  F('hiccup', 'Hiccup', 'Swims in jerks. Has tried holding its breath.', { size: [24, 34], shape: 'box', girth: .29, span: .4, eye: .08, mouth: 'lips', base: '#ffd94f', back: '#f5ab2e', mark: '#ffb52e', pattern: 'spots', jerk: 1, pace: 1.2 }),
  F('nigiri', 'Nigiri', 'Got away once. Does not like to talk about it.', { size: [34, 46], shape: 'pill', girth: .22, span: .34, eye: .07, mouth: 'teeth', base: '#fffaf0', back: '#ff8a5c', mark: '#ff8a5c', pattern: 'saddle' }),
  F('midnight', 'Midnight Snack', 'Only out after dark. Never admits what it ate.', { size: [34, 48], shape: 'chomp', girth: .3, span: .4, eye: .07, mouth: 'fangs', lure: 1, base: '#7a68e0', back: '#5140b8', when: ['night'] }),
  F('frills', 'Frills', 'An axolotl. Smiling since birth, and not about to stop.', { size: [40, 56], shape: 'axolotl', girth: .19, span: .36, eye: .042, mouth: 'smile', base: '#ffb8d2', back: '#ff7fae', pace: .8 }),
  F('puff', 'Deep Breath', 'Holding it. Has been for some time.', { size: [44, 60], shape: 'puff', girth: .4, span: .5, eye: .085, mouth: 'lips', base: '#ffd84a', back: '#f7a531', pace: .6 }),
  F('inkwell', 'Inkwell', 'Dropped once. Never quite came out.', { size: [44, 62], shape: 'octopus', girth: .27, span: .38, eye: .075, mouth: 'o', base: '#6f7fe8', back: '#5564cf', pace: .7 }),
  F('pyjama', 'Pyjama Carp', 'Stripes all over. Has not been properly awake since spring.', { size: [60, 80], shape: 'pill', girth: .27, span: .4, eye: .07, mouth: 'smile', sleepy: 1, base: '#fff6e6', back: '#6fa3ee', mark: '#6fa3ee', pattern: 'stripes', pace: .6 }),
  F('patches', 'Patches', 'No two are alike, and each one has checked.', { size: [62, 84], shape: 'koi', girth: .22, span: .36, eye: .055, mouth: 'lips', base: '#ffffff', back: '#ff8f6b', mark: '#ff6b4a', pattern: 'patches', pace: .7 }),
  F('noodle', 'Loose Noodle', 'Slipped off somebody\'s fork.', { size: [90, 120], shape: 'long', girth: .066, span: .16, eye: .036, mouth: 'tongue', wave: 2.1, base: '#8fe07a', back: '#52bd5c', pace: .9 }),
  F('toolbox', 'Toolbox', 'A hammerhead. Offers to fix things nobody has broken.', { size: [95, 125], shape: 'hammer', girth: .13, span: .34, eye: .045, mouth: 'teeth', base: '#8fb4d9', back: '#6790bd', pace: .9 }),
  F('grandpa', 'Grandpa Pike', 'Was here before the lake, and will tell you so.', { size: [110, 140], shape: 'pike', girth: .125, span: .24, eye: .042, mouth: 'moustache', sleepy: 1, base: '#b3c566', back: '#8ca043', pace: .7, rare: .6 }),
  F('unicorn', 'Toothpick', 'A narwhal, travel size.', { size: [105, 135], shape: 'whale', girth: .23, span: .36, eye: .045, mouth: 'smile', base: '#a9d0ff', back: '#74a9ee', horn: 1, pace: .7, rare: .6 }),
  F('foghorn', 'Foghorn', 'You hear about it first, and see it a good while later.', { size: [115, 145], shape: 'sun', girth: .33, span: .52, eye: .06, mouth: 'gasp', base: '#eef3fb', back: '#b9c8e6', pace: .45, weather: ['mist'] }),
  F('umbrella', 'Umbrella Ray', 'Opens when it rains.', { size: [125, 160], shape: 'ray', girth: .42, span: .5, eye: .045, mouth: 'smile', base: '#6fa0ea', back: '#4a7bd0', mark: '#cfe2ff', pace: .6, weather: ['rain'] }),
  F('landlord', 'The Landlord', 'Owns the deep end. Lets you stay.', { size: [180, 230], shape: 'whale', girth: .31, span: .42, eye: .036, mouth: 'teeth', base: '#4f8f9c', back: '#37717f', pace: .4, rare: .4 }),
];
/** How long to draw one so that it fits a picture, with small ones still looking small. */
export const fitFish = (sp, W, H) => Math.min(W * (sp.horn ? .8 : .95), H / (sp.span * 2)) * clamp(.62 + sp.size[1] / 260, .62, 1);

const BODY = { blob: [.72, .34, .8], kite: [1.15, 1.1, .74], fan: [.72, .5, .58], pill: [.92, .34, .8], chomp: [.6, .34, .78], pike: [.75, .42, .86], round: [.92, .5, .82], box: [.98, .24, .8], koi: [.66, .46, .8], long: [.8, .3, .92], whale: [.6, .42, .82], axolotl: [.56, .6, .8], puff: [.95, .5, .86], hammer: [.6, .55, .84], sun: [.95, .5, .78] };

export function drawFish(c, sp, t, L, { flat, effort = 1 } = {}) {
  if (flat) { c.fillStyle = flat; blob(c, L * .06, 0, L * (sp.shape === 'ray' ? .3 : .4), L * sp.girth * .95); return; }
  puffy(c, L * 1.05, p => paint(p, sp, t, L, effort));
}
function paint(c, sp, t, L, effort) {
  const sway = t * (4 + 70 / (L + 14)) * sp.pace, u = v => v * L, face = (x, y, tip) => {
    const r = sp.eye, m = sp.mouth, line = (w, f) => { c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = u(w); c.beginPath(); f(); c.stroke(); };
    c.fillStyle = '#ff7f9d'; c.globalAlpha = .45; c.globalCompositeOperation = 'source-atop'; for (const k of [-1, 1]) blob(c, u(x - r * .5), k * u(Math.max(y - r * 1.5, r * .5)), u(r * .7), u(r * .5)); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (m === 'lips') { c.fillStyle = '#ff7d8f'; for (const k of [-1, 1]) blob(c, u(tip + .012), k * u(r * .42), u(r * .5), u(r * .55)); line(r * .16, () => { c.moveTo(u(tip - r * .2), 0); c.lineTo(u(tip + r * .45), 0); }); }
    if (m === 'o' || m === 'gasp') { const s = r * (m === 'o' ? .42 : .8); c.fillStyle = sp.back; blob(c, u(tip - s * .3), 0, u(s * 1.45), u(s * 1.5)); c.fillStyle = '#7a2f4a'; blob(c, u(tip), 0, u(s * .8), u(s * .9)); }
    if (m === 'teeth') { c.fillStyle = '#fff'; for (const k of [-1, 0]) { c.beginPath(); c.roundRect(u(tip - .02), u(k * r * .72 + r * .04), u(r * .95 + .02), u(r * .64), u(r * .2)); c.fill(); } line(r * .24, () => c.arc(u(tip - .02 - r * .9), 0, u(r * 1.35), -.85, .85)); }
    if (m === 'fangs') { line(r * .24, () => c.arc(u(tip - .23), 0, u(.21), -.8, .8)); c.fillStyle = '#fff'; for (const a of [-.62, -.22, .3, .66]) { c.save(); c.translate(u(tip - .23), 0); c.rotate(a); c.beginPath(); c.moveTo(u(.2), u(-.026)); c.lineTo(u(.2 + (a < 0 ? .06 : .075)), 0); c.lineTo(u(.2), u(.026)); c.fill(); c.restore(); } }
    if (m === 'tongue') { c.fillStyle = '#ff6f8f'; blob(c, u(tip + r * .5), u(r * .35), u(r * .85), u(r * .4), .3); }
    if (m === 'smile' || m === 'tongue') line(r * .24, () => c.arc(u(tip - r * 1.5), 0, u(r * 1), -.95, .95));
    if (m === 'frown') line(r * .26, () => c.arc(u(tip + .01), 0, u(r * .75), Math.PI - 1, Math.PI + 1));
    if (m === 'moustache') { c.fillStyle = '#fff'; for (const k of [-1, 1]) blob(c, u(tip - .015), k * u(r * 1.15), u(r * .62), u(r * 1.35), k * .45); }
    if (sp.nose) { c.fillStyle = sp.back; blob(c, u(tip - r * 2.1), 0, u(r * .85), u(r * 1.05)); }
    for (const k of [-1, 1]) {
      const R = r * (k < 0 ? 1 : 1.14), ex = u(x), ey = k * u(y), a = (k < 0 ? .5 : 2.3) + Math.sin(t * .8 + k) * .35;
      c.fillStyle = sp.base; blob(c, ex, ey, u(R * 1.24), u(R * 1.24)); c.fillStyle = '#fff'; blob(c, ex, ey, u(R), u(R));
      const px = ex + Math.cos(a) * u(R * .3), py = ey + k * Math.sin(a) * u(R * .3); c.fillStyle = INK; blob(c, px, py, u(R * .6), u(R * .6)); c.fillStyle = '#fff'; blob(c, px + u(R * .2), py - u(R * .2), u(R * .17), u(R * .17));
      if (sp.sleepy) { c.fillStyle = sp.back; c.beginPath(); c.arc(ex, ey, u(R * 1.06), Math.PI * .62, Math.PI * 1.38); c.fill(); }
    }
  };
  if (sp.shape === 'octopus') {
    c.strokeStyle = sp.back; c.lineCap = 'round'; c.lineWidth = u(.1);
    for (let i = -2; i <= 2; i++) { const w = Math.sin(sway * 1.2 + i) * .05; c.beginPath(); c.moveTo(u(.05), u(i * .09)); c.quadraticCurveTo(u(-.16), u(i * .13 + w), u(-.4 + Math.abs(i) * .05), u(i * .135 - w)); c.stroke(); }
    c.fillStyle = sp.base; blob(c, u(.14), 0, u(.3), u(.27)); return face(.24, .235, .44);
  }
  if (sp.shape === 'ray') {
    const flap = 1 + Math.sin(sway * .8) * .07 * effort; c.strokeStyle = sp.back; c.lineCap = 'round'; c.lineWidth = u(.035); c.beginPath(); c.moveTo(u(-.2), 0); c.quadraticCurveTo(u(-.42), u(Math.sin(sway) * .05), u(-.68), u(Math.cos(sway) * .05)); c.stroke();
    c.fillStyle = sp.base; c.beginPath(); c.moveTo(u(.4), 0); for (const k of [1, -1]) { const y = k * flap; if (k > 0) { c.bezierCurveTo(u(.36), u(.2 * y), u(.14), u(.3 * y), u(.02), u(.46 * y)); c.bezierCurveTo(u(-.03), u(.53 * y), u(-.11), u(.5 * y), u(-.1), u(.42 * y)); c.bezierCurveTo(u(-.1), u(.24 * y), u(-.2), u(.1 * y), u(-.27), 0); } else { c.bezierCurveTo(u(-.2), u(.1 * y), u(-.1), u(.24 * y), u(-.1), u(.42 * y)); c.bezierCurveTo(u(-.11), u(.5 * y), u(-.03), u(.53 * y), u(.02), u(.46 * y)); c.bezierCurveTo(u(.14), u(.3 * y), u(.36), u(.2 * y), u(.4), 0); } } c.fill();
    c.fillStyle = sp.mark; for (const k of [-1, 1]) blob(c, u(-.02), k * u(.24), u(.045), u(.045)); return face(.24, .17, .385);
  }
  const [p, q, len] = BODY[sp.shape], bend = u(.05) * effort * (sp.wave ?? 1), spine = s => Math.sin(sway - s * (sp.wave ? 6 : 3.2)) * bend * s * s * 1.5, X = s => u(.5 - s * len), wide = s => u(sp.girth) * Math.sin(Math.PI * clamp(s, 0, 1) ** p) ** q;
  const outline = () => {
    const pts = [], N = 20; for (let i = 0; i <= N; i++) { const s = (1 - Math.cos(i / N * Math.PI)) / 2; pts.push([X(s), spine(s) - (i % N ? wide(s) : 0)]); } for (let i = N - 1; i > 0; i--) { const s = (1 - Math.cos(i / N * Math.PI)) / 2; pts.push([X(s), spine(s) + wide(s)]); }
    c.beginPath(); pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (i) c.quadraticCurveTo(a[0], a[1], m[0], m[1]); else c.moveTo(m[0], m[1]); }); const a = pts[0], b = pts[1]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  };
  const fin = (s, l, r, a) => { for (const k of [-1, 1]) { c.save(); c.translate(X(s), spine(s) + k * wide(s) * .82); c.rotate(k * (a + Math.sin(sway * .6) * .14)); blob(c, u(l * .7), 0, u(l), u(r)); c.restore(); } };
  c.fillStyle = sp.back; const big = sp.shape === 'whale', tail = big ? .15 : sp.shape === 'long' ? .07 : sp.shape === 'fan' ? .21 : sp.shape === 'round' || sp.shape === 'box' ? .1 : .125;
  c.save(); c.translate(X(.95), spine(.95)); c.rotate(-Math.cos(sway - 3) * .35 * effort); for (const k of [-1, 1]) { c.save(); c.rotate(k * (big ? .85 : .5)); blob(c, u(-tail * .75), 0, u(tail), u(tail * .5)); c.restore(); } c.restore();
  if (sp.shape === 'fan') blob(c, X(1.2), spine(1), u(.2), u(.075));
  if (sp.shape === 'sun') fin(.6, .17, .075, 1.75); else if (sp.shape === 'kite') fin(.55, .15, .05, 2.35); else if (sp.shape === 'axolotl') { fin(.3, .055, .03, 1.75); fin(.72, .055, .03, 1.95); } else if (sp.shape !== 'long' || sp.span > .15) fin(.42, sp.shape === 'round' || sp.shape === 'box' ? .075 : .1, .045, 2.2);
  if (sp.shape === 'axolotl') for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { c.save(); c.translate(X(.24), k * wide(.2) * .8); c.rotate(k * (1.05 + i * .55 + Math.sin(sway * .5 + i) * .08)); blob(c, u(.085), 0, u(.095), u(.032)); c.restore(); }
  if (sp.shape === 'puff') for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const s = .1 + i * .15; c.save(); c.translate(X(s), spine(s) + k * wide(s) * .95); c.rotate(k * (.35 + i * .46)); blob(c, u(.03), 0, u(.055), u(.028)); c.restore(); }
  if (sp.horn) { c.fillStyle = '#fff3cf'; c.beginPath(); c.moveTo(X(.03), u(-.026)); c.quadraticCurveTo(u(.7), 0, X(.03), u(.026)); c.fill(); c.fillStyle = sp.back; }
  c.fillStyle = sp.base; outline(); c.fill();
  if (sp.pattern) {
    c.save(); outline(); c.clip(); c.fillStyle = c.strokeStyle = sp.mark; c.lineCap = 'butt'; const w = u(sp.girth);
    if (sp.pattern === 'spots') for (const [s, y, r] of [[.5, -.38, .3], [.62, .36, .24], [.76, -.12, .2]]) blob(c, X(s), spine(s) + y * w, r * w, r * w);
    if (sp.pattern === 'stripes') for (const s of [.48, .64, .8]) { c.lineWidth = u(.055); c.beginPath(); c.moveTo(X(s) - u(.02), spine(s) - w * 1.2); c.quadraticCurveTo(X(s) + u(.04), spine(s), X(s) - u(.02), spine(s) + w * 1.2); c.stroke(); }
    if (sp.pattern === 'patches') for (const [s, y, a, b] of [[.45, -.75, .13, .8], [.72, .5, .1, .75]]) blob(c, X(s), spine(s) + y * w, u(a), b * w);
    if (sp.pattern === 'saddle') { blob(c, X(.63), spine(.6), u(.24), w * .78); c.strokeStyle = '#ffd6c2'; c.lineCap = 'round'; c.lineWidth = u(.028); for (const s of [.54, .7]) { c.beginPath(); c.moveTo(X(s), spine(s) - w * .4); c.lineTo(X(s) - u(.03), spine(s) + w * .4); c.stroke(); } }
    c.restore();
  }
  if (sp.shape === 'hammer') { c.fillStyle = sp.base; c.beginPath(); c.roundRect(u(.33), u(-.25), u(.15), u(.5), u(.075)); c.fill(); return face(.43, .25, .48); }
  if (sp.lure) { c.strokeStyle = sp.back; c.lineCap = 'round'; c.lineWidth = u(.026); c.beginPath(); c.moveTo(u(.1), 0); c.quadraticCurveTo(u(.4), u(-.3), u(.6), u(-.1)); c.stroke(); c.fillStyle = '#fff3b0'; blob(c, u(.6), u(-.08), u(.062), u(.062)); c.fillStyle = '#ffd34a'; blob(c, u(.6), u(-.08), u(.042), u(.042)); }
  const at = { long: .07, pike: .22, whale: .2, axolotl: .17, kite: .3, fan: .24, chomp: .3, puff: .22, pill: .16 }[sp.shape] ?? .2; face(.5 - at * len, wide(at) / L * .92, .5);
}
