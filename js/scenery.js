import { TAU } from './math.js';

const LEAVES = { dawn: ['#6cc08a', '#86cf8a', '#f5a9b8'], day: ['#3fb563', '#5cc65a', '#2fa57a'], evening: ['#d9704f', '#e58f4a', '#b9527a'], night: ['#1c5a78', '#23688a', '#2a4f8f'] };
const BARK = { dawn: '#a87866', day: '#a06a45', evening: '#8a4a55', night: '#3b3a78' };

const tones = new Map();
export function dim(col, k = .24) {
  const key = col + k; if (tones.has(key)) return tones.get(key);
  const n = parseInt(col.slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16), f = (v, to) => Math.round(v + (to - v) * k);
  const out = `rgb(${f(n >> 16, 44)},${f(n >> 8 & 255, 24)},${f(n & 255, 92)})`; tones.set(key, out); return out;
}

export function contact(c, L, shade, rx = .3, ry = .15) { c.fillStyle = shade; c.beginPath(); c.ellipse(L * .03, L * .02, L * rx, L * ry, 0, 0, TAU); c.fill(); }

/* Each crown is a few circles, drawn once dark and once light. */
const CROWNS = { round: [[0, -.62, .29], [-.17, -.51, .2], [.18, -.53, .19]], tall: [[0, -.5, .23], [0, -.71, .2], [0, -.86, .13]], bush: [[-.16, -.12, .17], [.15, -.12, .16], [0, -.2, .2]], pine: [[.25, .32], [.47, .26], [.67, .19]] };
export function drawTree(c, o, time, t, pal) {
  const L = o.L, col = LEAVES[time][o.tone], dark = dim(col, .2), bark = BARK[time], sway = o.lean + Math.sin(t * .9 + o.t) * .018, crown = CROWNS[o.kind];
  contact(c, L, pal.shade, o.kind === 'bush' ? .34 : .26, .12); c.save(); c.transform(1, 0, -sway, 1, 0, 0);
  if (o.kind !== 'bush') { c.strokeStyle = bark; c.lineCap = 'round'; c.lineWidth = L * .095; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L * .42); c.stroke(); }
  if (o.kind === 'pine') for (const [z, r] of crown) { const y = -z * L, w = r * L; for (const lit of [0, 1]) { c.fillStyle = lit ? col : dark; c.beginPath(); c.moveTo(0, y - w * 1.35); if (!lit) c.quadraticCurveTo(w * .5, y - w * .3, w, y); c.quadraticCurveTo(lit ? w * .25 : 0, y + w * (lit ? .2 : .4), lit ? w * .3 : -w, lit ? y + w * .2 : y); if (lit) c.quadraticCurveTo(-w * .3, y + w * .28, -w, y); c.quadraticCurveTo(-w * .5, y - w * .3, 0, y - w * 1.35); c.fill(); } }
  else for (const lit of [0, 1]) { c.fillStyle = lit ? col : dark; c.beginPath(); for (const [x, y, r] of crown) { const R = r * L * (lit ? .87 : 1), X = x * L - lit * r * L * .09, Y = y * L - lit * r * L * .1; c.moveTo(X + R, Y); c.arc(X, Y, R, 0, TAU); } c.fill(); }
  c.restore();
}
/** A few blades, for a lawn that is otherwise one flat colour. */
export function drawTuft(c, x, y, s, col, lean = 0) { c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = s * .3; for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(x + k * s * .32, y); c.quadraticCurveTo(x + k * s * .4, y - s * .5, x + k * s * .75 + lean * s, y - s * (k ? .8 : 1.15)); c.stroke(); } }
