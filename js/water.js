/* Paws in water, worked out sample by sample: a slap of spray, then a crowd of small air bubbles. */
import { lerp } from './math.js';

const any = (a, b) => a + Math.random() * (b - a);
/** Tiny bursts of noise, each through its own narrow filter: spray and wet fur. */
function grains(d, sr, count, when, tone, decay, vol) {
  for (let g = 0; g < count; g++) {
    let i = Math.floor(when(g) * sr);
    const f = tone(),
      r = Math.exp((-Math.PI * f * 0.5) / sr),
      b = 2 * r * Math.cos((2 * Math.PI * f) / sr),
      fall = Math.exp(-1 / (decay() * sr));
    let e = vol(g),
      y1 = 0,
      y2 = 0,
      rise = 0;
    for (let j = 0; j < sr * 0.12 && i < d.length; j++, i++) {
      rise = Math.min(1, rise + 1 / (sr * 0.0015));
      const y = (Math.random() * 2 - 1) * e * (1 - r) + b * y1 - r * r * y2;
      y2 = y1;
      y1 = y;
      e *= fall;
      if (i >= 0) d[i] += y * rise;
    }
  }
}
/** Air bubbles as real ones ring: small ones high and short, big ones low and longer, all rising a little. */
function bubbles(d, sr, count, when, low, high, vol) {
  for (let g = 0; g < count; g++) {
    let i = Math.floor(when(g) * sr),
      ph = 0;
    const f0 = low * (high / low) ** (Math.random() ** 1.5),
      r = 3 / f0,
      fall = 0.13 / r + 0.0072 / r ** 1.5,
      a = vol(g) * (low / f0) ** 0.6 * any(0.4, 1);
    for (let j = 0; j < sr * 0.09 && i < d.length; j++, i++) {
      const t = j / sr;
      ph += (2 * Math.PI * f0 * (1 + fall * t * 0.12)) / sr;
      d[i] += Math.sin(ph) * a * Math.exp(-fall * t) * Math.min(1, t * 1400);
    }
  }
}
const thump = (d, sr, at, f, vol) => {
  let ph = 0;
  for (let j = 0; j < sr * 0.1; j++) {
    const i = Math.floor(at * sr) + j,
      t = j / sr;
    if (i >= d.length) break;
    ph += (2 * Math.PI * f * (1 + Math.exp(-t * 60))) / sr;
    d[i] += Math.sin(ph) * vol * Math.exp(-t * 42) * Math.min(1, t * 300);
  }
};
const late = (from, spread) => () => from - Math.log(1 - Math.random() * 0.95) * spread;
export const WET = {
  paddle: sr => {
    const d = new Float32Array(sr * 0.42);
    thump(d, sr, 0, any(95, 130), 0.22);
    grains(
      d,
      sr,
      34,
      late(0.002, 0.03),
      () => any(500, 2600),
      () => any(0.006, 0.02),
      () => any(0.1, 0.5),
    );
    bubbles(d, sr, 26, late(0.03, 0.07), 380, 2600, () => 0.32);
    return d;
  },
  wade: sr => {
    const n = sr * 1.4,
      d = new Float32Array(n);
    thump(d, sr, 0, any(95, 120), 0.16);
    grains(
      d,
      sr,
      48,
      late(0.002, 0.13),
      () => any(450, 2200),
      () => any(0.008, 0.024),
      () => any(0.1, 0.42),
    );
    bubbles(d, sr, 64, late(0.03, 0.34), 340, 2200, () => 0.3);
    return d.map((v, i) => v * Math.exp((-i / sr) * 1.5) * Math.min(1, (n - i) / (sr * 0.5)));
  },
  shake: sr => {
    const d = new Float32Array(sr * 0.75);
    for (let i = 0; i < 9; i++)
      grains(
        d,
        sr,
        14,
        () => i * 0.062 + Math.random() * 0.026,
        () => any(700, 2600),
        () => any(0.004, 0.012),
        () => any(0.2, 1) * (1 - i * 0.07),
      );
    bubbles(
      d,
      sr,
      14,
      () => any(0.08, 0.65),
      900,
      3000,
      () => 0.12,
    );
    return d;
  },
};
/** A whale blowing: a soft rush of air and spray that thins out into mist. */
export function spout(sr) {
  const n = Math.round(sr * 2.3),
    d = new Float32Array(n);
  let low = 0,
    lower = 0,
    base = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr,
      after = Math.max(0, t - 0.5),
      rush = Math.min(1, t / 0.22) ** 2 * (0.86 * Math.exp(-after * 2.6) + 0.14 * Math.exp(-after * 1.1));
    low += (Math.random() * 2 - 1 - low) * 0.3;
    lower += (low - lower) * lerp(0.42, 0.2, Math.min(1, after));
    base += (lower - base) * 0.06;
    d[i] = (lower - base) * rush * 0.8;
  }
  /* A little spray, gone before the air is. */
  grains(
    d,
    sr,
    36,
    () => 0.3 + Math.random() * 0.6,
    () => any(900, 2400),
    () => any(0.006, 0.016),
    () => any(0.03, 0.12),
  );
  return d.map((v, i) => v * Math.min(1, (n - i) / (sr * 0.9)));
}
/** Scaled so that the loudest twentieth of a second is the same for every sound. */
export function even(d, sr) {
  const w = Math.floor(sr / 20);
  let top = 1e-9;
  for (let i = 0; i + w <= Math.max(d.length, w); i += w >> 2) {
    let s = 0;
    for (let j = 0; j < w; j++) s += (d[i + j] ?? 0) ** 2;
    top = Math.max(top, s / w);
  }
  const k = 1 / Math.sqrt(top);
  return d.map(v => v * k);
}
