import { Solid, contact, dim } from './solid.js';

const LEAVES = { dawn: ['#6cc08a', '#86cf8a', '#f5a9b8'], day: ['#3fb563', '#5cc65a', '#2fa57a'], evening: ['#d9704f', '#e58f4a', '#b9527a'], night: ['#1c5a78', '#23688a', '#2a4f8f'] };
const BARK = { dawn: '#a87866', day: '#a06a45', evening: '#8a4a55', night: '#3b3a78' };

export function drawTree(c, o, time, t, pal) {
  const L = o.L, col = LEAVES[time][o.tone], bark = BARK[time], sway = o.lean + Math.sin(t * .9 + o.t) * .018, s = new Solid(L, .4), leaf = s.group('leaf', col, dim(col, .2), 1), trunk = s.group('trunk', bark);
  contact(c, L, pal.shade, o.kind === 'bush' ? .34 : .28, .13);
  c.save(); c.transform(1, 0, -sway, 1, 0, 0);
  if (o.kind === 'bush') { s.ball(leaf, -.16, 0, .14, .17); s.ball(leaf, .15, .05, .13, .16); s.ball(leaf, 0, -.02, .23, .2); }
  else {
    s.limb(trunk, [0, 0, .02], [0, 0, .5], .055, .04);
    if (o.kind === 'round') { s.ball(leaf, 0, 0, .72, .29); s.ball(leaf, -.17, .06, .6, .2); s.ball(leaf, .18, .04, .62, .19); }
    if (o.kind === 'tall') { s.ball(leaf, 0, 0, .62, .23); s.ball(leaf, 0, 0, .86, .2); s.ball(leaf, 0, 0, 1.04, .13); }
  }
  s.draw(c);
  if (o.kind === 'pine') for (const [z, r] of [[.3, .32], [.56, .26], [.8, .19]]) for (const lit of [0, 1]) {
    c.fillStyle = lit ? col : dim(col, .2); const y = -z * L * .83, w = r * L; c.beginPath(); c.moveTo(0, y - w * 1.35);
    if (lit) { c.quadraticCurveTo(-w * .5, y - w * .3, -w * .96, y); c.quadraticCurveTo(-w * .3, y + w * .3, w * .3, y + w * .22); } else { c.quadraticCurveTo(w * .5, y - w * .3, w, y); c.quadraticCurveTo(0, y + w * .5, -w, y); c.quadraticCurveTo(-w * .5, y - w * .3, 0, y - w * 1.35); }
    c.fill();
  }
  c.restore();
}
/** A few blades, for a lawn that is otherwise one flat colour. */
export function drawTuft(c, x, y, s, col, lean = 0) { c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = s * .3; for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(x + k * s * .32, y); c.quadraticCurveTo(x + k * s * .4, y - s * .5, x + k * s * .75 + lean * s, y - s * (k ? .8 : 1.15)); c.stroke(); } }
