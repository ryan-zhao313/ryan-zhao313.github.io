import { puffy } from './puffy.js';
import { TAU, clamp, lerp } from './math.js';
import { drawFish } from './fish.js';

/* How wide the whale shark is on each side of its middle, from its flat, squared-off snout back to its tail. */
const WIDE = [0.098, 0.128, 0.134, 0.136, 0.137, 0.136, 0.132, 0.124, 0.112, 0.097, 0.08, 0.063, 0.048, 0.036, 0.027, 0.021];
/* Seen from above, and only ever on the home page, so it is not one of the fish in the book. */
const SHARK = {
  name: 'Whale shark',
  base: '#4d6a9e',
  back: '#3d5788',
  pace: 0.45,
  span: 0.3,
  top: 1,
  draw(d) {
    const last = WIDE.length - 1,
      X = i => 0.47 - (i / last) * 0.87,
      mid = i => Math.sin(d.sway - (i / last) * 2.8) * 0.045 * (i / last) ** 2,
      flap = Math.sin(d.sway * 0.6) * 0.012,
      end = mid(last),
      flick = end + Math.sin(d.sway - 3.4) * 0.04;
    for (const k of [-1, 1]) {
      d.path(
        d.back,
        `M.2 ${k * 0.11} Q.14 ${k * 0.2} ${0.03 + flap} ${k * 0.245} Q${-0.01 + flap} ${k * 0.25} .015 ${k * 0.2} Q.04 ${k * 0.15} .06 ${k * 0.1}Z`,
      );
      d.path(
        d.back,
        `M-.13 ${mid(10) + k * 0.05} Q-.18 ${mid(11) + k * 0.12} -.22 ${mid(11) + k * 0.115} Q-.2 ${mid(11) + k * 0.08} -.2 ${mid(11) + k * 0.04}Z`,
      );
    }
    d.path(
      d.back,
      `M-.37 ${end - 0.02} Q-.43 ${end - 0.03} -.52 ${flick - 0.125} Q-.545 ${flick - 0.13} -.535 ${flick - 0.1} Q-.48 ${flick} -.535 ${flick + 0.1} Q-.545 ${flick + 0.13} -.52 ${flick + 0.125} Q-.43 ${end + 0.03} -.37 ${end + 0.02}Z`,
    );
    const side = k => WIDE.map((w, i) => [X(i), mid(i) + w * k]),
      edge = [...side(-1), ...side(1).reverse()],
      half = i => {
        const [a, b] = [edge[i % edge.length], edge[(i + 1) % edge.length]];
        return `${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}`;
      };
    d.path(d.base, `M${half(0)}${edge.map((_, i) => `Q${edge[(i + 1) % edge.length].join(' ')} ${half(i + 1)}`).join('')}Z`);
    d.clip(() => {
      for (let i = 3; i < last; i++) {
        const w = WIDE[i],
          r = lerp(0.0125, 0.006, i / last);
        for (const y of i % 2 ? [-0.62, 0, 0.62] : [-0.82, -0.3, 0.3, 0.82]) d.oval('#dceaff', X(i), mid(i) + y * w, r, r);
      }
      for (const [x, y] of [
        [0.36, -0.085],
        [0.36, 0.085],
        [0.38, -0.03],
        [0.38, 0.03],
        [0.42, -0.06],
        [0.42, 0.06],
        [0.425, 0],
      ])
        d.oval('#dceaff', x, y, 0.0075, 0.0075);
    });
    d.line(d.back, 0.011, [0.452, -0.075], [0.462, 0], [0.452, 0.075]);
    d.path(d.back, `M.0 ${mid(8)} Q-.05 ${mid(8) - 0.022} -.13 ${mid(10)} Q-.05 ${mid(8) + 0.022} 0 ${mid(8)}Z`);
    for (const k of [-1, 1]) d.eye(0.385, k * 0.115, 0.0145);
  },
};
export const drawWhaleShark = (c, t, L) => drawFish(c, SHARK, t, L);

const INK = '#2a2140',
  BODY = '#4b4f9c',
  DARK = '#3b3e85',
  HULL = new Path2D('M.45 -.02 C.45 -.21 .3 -.28 .12 -.27 C-.1 -.26 -.2 -.06 -.46 .02 C-.4 .26 .45 .3 .45 -.02Z');
const oval = (c, col, x, y, rx, ry, a = 0) => {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, TAU);
  c.fill();
};
/** Side on, nose towards +x, resting in the water at y = 0. `up` is how far its back is out, `dive` how far its nose has tipped down, `spout` how hard it blows and `tail` how high its flukes stand, all 0 to 1. */
export function drawWhale(c, t, L, { up = 0, dive = 0, spout = 0, tail = 0 } = {}) {
  const breath = Math.sin(t * 1.5),
    deep = (0.3 * (1 - up) - 0.03 + breath * 0.012) * L;
  if (tail > 0)
    out(c, t, L, -0.43 * L, L * 0.075, tail, () => {
      c.translate(-0.43 * L, (0.36 - tail * 0.36) * L);
      c.rotate(-0.16 * (1 - dive) + Math.sin(t * 2.1) * 0.1);
      puffy(c, L, p => flukes(p, L, Math.sin(t * 2.1 - 0.9)), { box: [-0.26, -0.4, 0.26, 0.14] });
    });
  if (up <= 0) return;
  if (spout > 0) blow(c, t, L, spout, deep - 0.255 * L);
  out(c, t, L, 0.01 * L, L * (0.28 + 0.16 * Math.min(1, up * 1.8)), up, () => {
    c.translate(0, deep);
    c.rotate(dive * 0.38 - (1 - up) * (1 - dive) * 0.3 + Math.sin(t * 1.1) * 0.025);
    c.scale(1 - breath * 0.008, 1 + breath * 0.016 + spout * 0.02);
    puffy(c, L, p => body(p, t, L, spout), { box: [-0.52, -0.36, 0.52, 0.32] });
  });
}
function body(p, t, L, spout) {
  p.scale(L, L);
  p.lineCap = 'round';
  p.fillStyle = BODY;
  p.fill(HULL);
  p.save();
  p.clip(HULL);
  oval(p, '#e8eeff', 0.29, 0.13, 0.33, 0.17, -0.1);
  p.restore();
  p.strokeStyle = INK;
  p.lineWidth = 0.011;
  p.beginPath();
  p.arc(0.315, -0.05, 0.035, 0.35, 1.9);
  p.stroke();
  oval(p, DARK, 0.03 - Math.sin(t * 2.4) * 0.02, 0.0, 0.1, 0.038, 2.5 + Math.sin(t * 2.4) * 0.28);
  if (spout > 0.3) {
    p.lineWidth = 0.013;
    p.beginPath();
    p.arc(0.232, -0.072, 0.024, Math.PI + 0.25, TAU - 0.25);
    p.stroke();
    return;
  }
  const shut = (t * 0.31) % 1 > 0.95 ? 0.12 : 1;
  oval(p, '#fff', 0.225, -0.085, 0.03, 0.032 * shut);
  oval(p, INK, 0.233, -0.085, 0.019, 0.022 * shut);
}
function flukes(p, L, bend) {
  p.scale(L, L);
  p.fillStyle = BODY;
  p.fill(new Path2D('M-.07 .1 Q-.05 -.12 -.022 -.22 L.022 -.22 Q.05 -.12 .07 .1Z'));
  p.fillStyle = DARK;
  const y = bend * 0.03;
  p.fill(
    new Path2D(
      `M0 -.19 C-.06 -.21 -.15 -.21 -.2 ${-0.32 - y} C-.12 ${-0.35 - y} -.04 -.33 0 -.27 C.04 -.33 .12 ${-0.35 + y} .2 ${-0.32 + y} C.15 -.21 .06 -.21 0 -.19Z`,
    ),
  );
}
/** Paints the part of something that is out of the water, and the white water round it. */
function out(c, t, L, x, wide, k, paint) {
  c.save();
  c.beginPath();
  c.rect(-L, -L, L * 2, L);
  c.ellipse(x, 0, wide, wide * 0.13, 0, 0, Math.PI);
  c.clip();
  paint();
  c.restore();
  c.save();
  c.globalAlpha *= clamp(k * 3) * 0.9;
  c.strokeStyle = '#fff';
  c.lineWidth = L * 0.02;
  c.lineCap = 'round';
  c.beginPath();
  c.ellipse(x, 0, wide, wide * 0.13, 0, -0.1, Math.PI + 0.1);
  c.stroke();
  const ripple = (t * 0.45) % 1;
  c.globalAlpha *= 0.6 * (1 - ripple);
  c.beginPath();
  c.ellipse(x, L * 0.012, wide * (1.03 + ripple * 0.25), wide * (0.15 + ripple * 0.1), 0, 0.1, Math.PI - 0.1);
  c.stroke();
  c.restore();
}
/** Two curling jets, and the drops that fall from them. */
function blow(c, t, L, k, y) {
  c.save();
  c.translate(0.1 * L, y);
  c.scale(L, L);
  c.lineCap = 'round';
  c.strokeStyle = '#fff';
  const h = 0.23 * k * (1 + Math.sin(t * 9) * 0.05);
  c.lineWidth = 0.034;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(0, 0.02);
    c.bezierCurveTo(0, -h * 0.9, s * 0.03, -h * 1.2, s * 0.09 * k, -h * 1.15);
    c.quadraticCurveTo(s * 0.145 * k, -h * 1.05, s * 0.14 * k, -h * (0.72 + Math.sin(t * 7 + s) * 0.06));
    c.stroke();
  }
  for (let i = 0; i < 10; i++) {
    const f = (t * 0.8 + i / 10) % 1,
      s = i % 2 ? 1 : -1;
    c.globalAlpha = (1 - f) * k;
    oval(c, '#fff', s * (0.05 + f * (0.13 + (i % 3) * 0.03)), -h * (1.25 + Math.sin(f * 2.6) * 0.35) + f * f * 0.2, 0.012, 0.014);
  }
  c.restore();
}
