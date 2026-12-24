import { puffy } from './puffy.js';
import { TAU } from './math.js';

const blob = (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
/* Side on, bow towards +x, in units of the ship's length with the waterline at y = .2. */
const hull = (c, col, l, r, top, flare = .1) => { c.fillStyle = col; c.beginPath(); c.moveTo(l, top); c.lineTo(r, top - .03); c.quadraticCurveTo(r - flare * .5, .2, r - flare * 2, .2); c.lineTo(l + flare, .2); c.quadraticCurveTo(l + .01, .18, l, top); c.fill(); };
const poly = (c, col, ...p) => { c.fillStyle = c.strokeStyle = col; c.lineWidth = .03; c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.stroke(); };
const SHIPS = [
  c => { poly(c, '#dfe7f5', [-.2, .02], [.02, -.32], [.24, .02]); c.fillStyle = '#fff'; poly(c, '#fff', [-.46, -.06], [-.12, .02], [.16, .02], [.48, -.06], [.28, .19], [-.26, .19]); },
  c => { c.fillStyle = '#2f3a63'; c.fillRect(-.21, -.34, .13, .3); c.fillStyle = '#ff6b57'; c.fillRect(-.21, -.27, .13, .24); c.fillStyle = '#fff6e2'; c.beginPath(); c.roundRect(-.03, -.2, .28, .25, .04); c.fill(); c.fillStyle = '#74dcf7'; c.beginPath(); c.roundRect(.08, -.14, .13, .09, .03); c.fill(); hull(c, '#2f86ee', -.42, .47, -.01); },
  c => { c.fillStyle = '#a9713f'; c.fillRect(-.02, -.5, .035, .5); poly(c, '#ffc93c', [-.05, -.46], [-.05, -.06], [-.36, -.06]); poly(c, '#ff7fae', [.05, -.38], [.05, -.06], [.3, -.06]); hull(c, '#fff6e2', -.42, .46, .02); },
  c => { c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = .1; c.beginPath(); c.moveTo(.24, .06); c.quadraticCurveTo(.44, -.1, .3, -.28); c.stroke(); poly(c, '#ff9d2e', [.4, -.32], [.5, -.27], [.4, -.25]); c.fillStyle = '#fff'; blob(c, .33, -.3, .09, .08); blob(c, -.04, .06, .36, .15); blob(c, -.33, -.02, .1, .09); c.fillStyle = '#dbe6fb'; blob(c, -.1, .03, .2, .09); c.fillStyle = '#2a2430'; blob(c, .36, -.32, .017, .02); },
];
export const SHIP_KINDS = SHIPS.length;
/** `face` runs from -1 (left) to 1 (right). */
export function drawShip(c, kind, t, L, face) {
  c.save(); c.rotate(Math.sin(t * 1.3) * .035);
  puffy(c, L, p => { p.scale(L * (Math.abs(face) < .3 ? .3 * (Math.sign(face) || 1) : face), L); SHIPS[kind](p); }, { box: [-.6, -.58, .6, .3] }); c.restore();
}
