import { puffy } from './puffy.js';
import { TAU } from './math.js';

const blob = (c, x, y, rx, ry) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
};
/* Side on, bow towards +x, in units of the ship's length with the waterline at y = .2. */
const hull = (c, col, l, r, top, flare = 0.1) => {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(l, top);
  c.lineTo(r, top - 0.03);
  c.quadraticCurveTo(r - flare * 0.5, 0.2, r - flare * 2, 0.2);
  c.lineTo(l + flare, 0.2);
  c.quadraticCurveTo(l + 0.01, 0.18, l, top);
  c.fill();
};
const poly = (c, col, ...p) => {
  c.fillStyle = c.strokeStyle = col;
  c.lineWidth = 0.03;
  c.lineJoin = 'round';
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
  c.stroke();
};
const SHIPS = [
  c => {
    poly(c, '#dfe7f5', [-0.2, 0.02], [0.02, -0.32], [0.24, 0.02]);
    c.fillStyle = '#fff';
    poly(c, '#fff', [-0.46, -0.06], [-0.12, 0.02], [0.16, 0.02], [0.48, -0.06], [0.28, 0.19], [-0.26, 0.19]);
  },
  c => {
    c.fillStyle = '#2f3a63';
    c.fillRect(-0.21, -0.34, 0.13, 0.3);
    c.fillStyle = '#ffc93c';
    c.fillRect(-0.21, -0.27, 0.13, 0.24);
    c.fillStyle = '#fff6e2';
    c.beginPath();
    c.roundRect(-0.03, -0.2, 0.28, 0.25, 0.04);
    c.fill();
    c.fillStyle = '#74dcf7';
    c.beginPath();
    c.roundRect(0.08, -0.14, 0.13, 0.09, 0.03);
    c.fill();
    hull(c, '#e8483f', -0.42, 0.47, -0.01);
    c.fillStyle = '#fff6e2';
    c.fillRect(-0.4, 0.035, 0.85, 0.035);
  },
  c => {
    c.fillStyle = '#a9713f';
    c.fillRect(-0.02, -0.5, 0.035, 0.5);
    poly(c, '#ffc93c', [-0.05, -0.46], [-0.05, -0.06], [-0.36, -0.06]);
    poly(c, '#ff7fae', [0.05, -0.38], [0.05, -0.06], [0.3, -0.06]);
    hull(c, '#fff6e2', -0.42, 0.46, 0.02);
  },
  c => {
    c.strokeStyle = '#fff';
    c.lineCap = 'round';
    c.lineWidth = 0.1;
    c.beginPath();
    c.moveTo(0.24, 0.06);
    c.quadraticCurveTo(0.44, -0.1, 0.3, -0.28);
    c.stroke();
    poly(c, '#ff9d2e', [0.4, -0.32], [0.5, -0.27], [0.4, -0.25]);
    c.fillStyle = '#fff';
    blob(c, 0.33, -0.3, 0.09, 0.08);
    blob(c, -0.04, 0.06, 0.36, 0.15);
    blob(c, -0.33, -0.02, 0.1, 0.09);
    c.fillStyle = '#dbe6fb';
    blob(c, -0.1, 0.03, 0.2, 0.09);
    c.fillStyle = '#2a2430';
    blob(c, 0.36, -0.32, 0.017, 0.02);
  },
];
export const SHIP_KINDS = SHIPS.length,
  PAPER = 0;
/* On a mast behind the sail, streaming out towards the stern. `wave` runs from -1 to 1. */
const flag = (c, wave) => {
  c.fillStyle = '#a9713f';
  c.fillRect(0.003, -0.54, 0.034, 0.3);
  poly(c, '#ff6b57', [0.005, -0.54], [-0.3 + Math.abs(wave) * 0.03, -0.45 + wave * 0.035], [0.005, -0.35]);
};
/** `face` runs from -1 (left) to 1 (right). With a `wave`, the ship flies a flag. */
export function drawShip(c, kind, t, L, face, wave) {
  c.save();
  c.rotate(Math.sin(t * 1.3) * 0.035);
  puffy(
    c,
    L,
    p => {
      p.scale(L * (Math.abs(face) < 0.3 ? 0.3 * (Math.sign(face) || 1) : face), L);
      if (wave !== undefined) flag(p, wave);
      SHIPS[kind](p);
    },
    { box: [-0.6, -0.58, 0.6, 0.3] },
  );
  c.restore();
}
