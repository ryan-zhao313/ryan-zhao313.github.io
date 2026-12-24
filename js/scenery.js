import { TAU } from './math.js';

const LEAVES = {
  dawn: ['#6cc08a', '#86cf8a', '#f5a9b8'],
  day: ['#3fb563', '#5cc65a', '#2fa57a'],
  evening: ['#d9704f', '#e58f4a', '#b9527a'],
  night: ['#1c5a78', '#23688a', '#2a4f8f'],
};
const BARK = { dawn: '#a87866', day: '#a06a45', evening: '#8a4a55', night: '#3b3a78' };

const tones = new Map();
export function dim(col, k = 0.24) {
  const key = col + k;
  if (tones.has(key)) return tones.get(key);
  const n = parseInt(col.slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16),
    f = (v, to) => Math.round(v + (to - v) * k);
  const out = `rgb(${f(n >> 16, 44)},${f((n >> 8) & 255, 24)},${f(n & 255, 92)})`;
  tones.set(key, out);
  return out;
}

export function contact(c, L, shade, rx = 0.3, ry = 0.15) {
  c.fillStyle = shade;
  c.beginPath();
  c.ellipse(L * 0.03, L * 0.02, L * rx, L * ry, 0, 0, TAU);
  c.fill();
}

/* Each crown is a few circles, drawn once dark and once light. */
const CROWNS = {
  round: [
    [0, -0.62, 0.29],
    [-0.17, -0.51, 0.2],
    [0.18, -0.53, 0.19],
  ],
  tall: [
    [0, -0.5, 0.23],
    [0, -0.71, 0.2],
    [0, -0.86, 0.13],
  ],
  bush: [
    [-0.16, -0.12, 0.17],
    [0.15, -0.12, 0.16],
    [0, -0.2, 0.2],
  ],
  pine: [
    [0.25, 0.32],
    [0.47, 0.26],
    [0.67, 0.19],
  ],
};
export function drawTree(c, o, time, t, pal) {
  const L = o.L,
    col = LEAVES[time][o.tone],
    dark = dim(col, 0.2),
    bark = BARK[time],
    sway = o.lean + Math.sin(t * 0.9 + o.t) * 0.018,
    crown = CROWNS[o.kind];
  contact(c, L, pal.shade, o.kind === 'bush' ? 0.34 : 0.26, 0.12);
  c.save();
  c.transform(1, 0, -sway, 1, 0, 0);
  if (o.kind !== 'bush') {
    c.strokeStyle = bark;
    c.lineCap = 'round';
    c.lineWidth = L * 0.095;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -L * 0.42);
    c.stroke();
  }
  if (o.kind === 'pine')
    for (const [z, r] of crown) {
      const y = -z * L,
        w = r * L;
      for (const lit of [0, 1]) {
        c.fillStyle = lit ? col : dark;
        c.beginPath();
        c.moveTo(0, y - w * 1.35);
        if (!lit) c.quadraticCurveTo(w * 0.5, y - w * 0.3, w, y);
        c.quadraticCurveTo(lit ? w * 0.25 : 0, y + w * (lit ? 0.2 : 0.4), lit ? w * 0.3 : -w, lit ? y + w * 0.2 : y);
        if (lit) c.quadraticCurveTo(-w * 0.3, y + w * 0.28, -w, y);
        c.quadraticCurveTo(-w * 0.5, y - w * 0.3, 0, y - w * 1.35);
        c.fill();
      }
    }
  else
    for (const lit of [0, 1]) {
      c.fillStyle = lit ? col : dark;
      c.beginPath();
      for (const [x, y, r] of crown) {
        const R = r * L * (lit ? 0.87 : 1),
          X = x * L - lit * r * L * 0.09,
          Y = y * L - lit * r * L * 0.1;
        c.moveTo(X + R, Y);
        c.arc(X, Y, R, 0, TAU);
      }
      c.fill();
    }
  c.restore();
}
/** A few blades, for a lawn that is otherwise one flat colour. */
export function drawTuft(c, x, y, s, col, lean = 0) {
  c.strokeStyle = col;
  c.lineCap = 'round';
  c.lineWidth = s * 0.3;
  for (const k of [-1, 0, 1]) {
    c.beginPath();
    c.moveTo(x + k * s * 0.32, y);
    c.quadraticCurveTo(x + k * s * 0.4, y - s * 0.5, x + k * s * 0.75 + lean * s, y - s * (k ? 0.8 : 1.15));
    c.stroke();
  }
}
