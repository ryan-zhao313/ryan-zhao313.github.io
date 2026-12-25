import { TAU } from './math.js';
import { Battle, BLAST } from './fleet-sim.js';
import { drawBoat, drawLand, drawWater, drawReeds, drawPebble, drawUrchin } from './fleet-art.js';

const INK = '#0d3742', CORAL = '#ff6b57';
function key(c, text, x, y, w = 30) {
  c.fillStyle = INK; c.beginPath(); c.roundRect(x - w / 2, y - 13, w, 31, 8); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - w / 2 + 2, y - 13, w - 4, 26, 6); c.fill();
  c.fillStyle = INK; c.font = '700 15px Rethink, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 1);
}
function arrow(c, x, y, a) {
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(11, 0); c.lineTo(-6, -10); c.lineTo(-6, 10); c.fill(); c.restore();
}
function dots(c, x, y, X, Y) {
  const n = Math.floor(Math.hypot(X - x, Y - y) / 13); c.fillStyle = '#fff';
  for (let i = 1; i < n; i++) { c.beginPath(); c.arc(x + (X - x) * i / n, y + (Y - y) * i / n, 2.8, 0, TAU); c.fill(); }
}
function clicker(c, x, y) {
  c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.roundRect(x - 14, y - 21, 28, 42, 14); c.fill();
  c.fillStyle = CORAL; c.beginPath(); c.roundRect(x - 14, y - 21, 14, 18, [14, 0, 0, 0]); c.fill();
  c.beginPath(); c.roundRect(x - 14, y - 21, 28, 42, 14); c.moveTo(x - 14, y - 3); c.lineTo(x + 14, y - 3); c.moveTo(x, y - 21); c.lineTo(x, y - 3); c.stroke();
}
const flying = (b, x, y, a) => ({ x, y, vx: Math.cos(a), vy: Math.sin(a), by: b.me });

/* Each lesson is a tiny pond, 8 squares by 5. `under` is painted below the boats and `over` on top. `sign` is the mark the counter uses. */
export const LESSONS = [
  { name: 'Steer', text: 'WASD or the arrow keys. Esc pauses.', rows: ['........', '........', '..P.....', '........', '........'],
    over(c, b) { const { x, y } = b.me; for (const a of [0, 1, 2, 3]) arrow(c, x + Math.cos(a * TAU / 4) * 58, y + Math.sin(a * TAU / 4) * 50, a * TAU / 4); key(c, 'W', 244, 84); ['A', 'S', 'D'].forEach((k, i) => key(c, k, 210 + i * 34, 120)); } },
  { name: 'Throw', sign: '●', text: 'Aim with the mouse and click. No mouse? Space shoots, and the boat aims.', rows: ['........', '......d.', '........', '.P......', '........'],
    under(c, b) { dots(c, b.me.x + 26, b.me.y - 10, 236, 70); }, over(c, b) { drawPebble(c, flying(b, 160, 100, b.me.aim), this.pal, 0); clicker(c, 268, 158); key(c, 'Space', 190, 164, 66); } },
  { name: 'Bounce', text: 'Shots bounce once. They can sink you too!', rows: ['########', '........', '........', '.P.##.c.', '...##...'],
    under(c) { dots(c, 78, 122, 160, 47); dots(c, 160, 47, 240, 120); }, over(c, b) { drawPebble(c, flying(b, 210, 93, .74), this.pal, 0); } },
  { name: 'Urchin', sign: '✹', text: 'E drops one. It explodes, breaking crates and clearing lilies.', rows: ['.....l..', '.....x..', '.P...x..', '.....x..', '.....l..'],
    under(c) { c.fillStyle = 'rgba(255,201,60,.35)'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([8, 7]); c.beginPath(); c.arc(176, 100, BLAST, 0, TAU); c.fill(); c.stroke(); c.setLineDash([]); },
    over(c) { drawUrchin(c, { x: 176, y: 100, t: 1, mine: true }, .2); key(c, 'E', 56, 164); } },
];
/** Paints a lesson, or what a pond brings in, 320 by 200. */
export function drawLesson(c, lesson, boat, pal) {
  const b = new Battle(lesson), it = { ...lesson, pal }, aims = { Throw: Math.atan2(-80, 200), Bounce: Math.atan2(-93, 100) }; b.me.boat = boat; b.me.aim = aims[lesson.name] ?? 0; for (const f of b.foes) f.aim = Math.PI;
  c.fillStyle = pal.mid; c.fillRect(0, 0, 320, 200); drawWater(c, b, pal, 0); drawLand(c, b, pal, 0, lesson.reef); it.under?.(c, b);
  for (const o of [b.me, ...b.foes]) drawBoat(c, o, 0, pal, 1); drawReeds(c, b, 0); it.over?.(c, b);
}
