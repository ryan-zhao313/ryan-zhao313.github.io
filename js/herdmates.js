/* Seven of the herd, each drawn from outlines rather than plain ovals. See FLAT in creatures.js for what each is handed. */
const INK = '#2a2430';
/** A smooth closed outline through a few points, `size` big and centred on x, y. */
const round = (x, y, size, pts) =>
  pts.flatMap((p1, i) => {
    const n = pts.length,
      p0 = pts[(i + n - 1) % n],
      p2 = pts[(i + 1) % n],
      p3 = pts[(i + 2) % n];
    return [0, 0.2, 0.4, 0.6, 0.8].map(u =>
      [0, 1].map(
        k =>
          (k ? y : x) +
          (size / 2) *
            (2 * p1[k] +
              (p2[k] - p0[k]) * u +
              (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u +
              (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u ** 3),
      ),
    );
  });
/** The same on both sides: give the right half from top to bottom, with the first and last point on the middle line. */
const both = half => [
  ...half,
  ...half
    .slice(1, -1)
    .reverse()
    .map(([a, b]) => [-a, b]),
];
const mix = (a, b, q) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], q)) : a + (b - a) * q);
const flip = (pts, k) => pts.map(([a, b]) => [a * k, b]);
const PANDA_HEAD = both([
  [0, -0.16],
  [0.075, -0.145],
  [0.14, -0.09],
  [0.172, -0.005],
  [0.166, 0.062],
  [0.112, 0.112],
  [0.055, 0.138],
  [0, 0.144],
]);
const PANDA_BODY = both([
  [0, -0.13],
  [0.12, -0.1],
  [0.2, 0.0],
  [0.245, 0.14],
  [0.225, 0.27],
  [0.12, 0.335],
  [0, 0.345],
]);
const PANDA_BALL = PANDA_BODY.map(([a, b]) => {
  const d = Math.hypot(a, b - 0.1);
  return [(a / d) * 0.26, 0.1 + ((b - 0.1) / d) * 0.26];
});
const RED_HEAD = both([
  [0, -0.152],
  [0.068, -0.14],
  [0.124, -0.102],
  [0.158, -0.035],
  [0.166, 0.03],
  [0.138, 0.082],
  [0.088, 0.122],
  [0.04, 0.146],
  [0, 0.15],
]);
const RED_EAR = [
  [0.05, -0.12],
  [0.07, -0.18],
  [0.12, -0.212],
  [0.166, -0.196],
  [0.176, -0.136],
  [0.146, -0.062],
];
const RED_EAR_IN = [
  [0.088, -0.13],
  [0.1, -0.168],
  [0.127, -0.184],
  [0.15, -0.168],
  [0.15, -0.126],
  [0.13, -0.094],
];
const RED_CHEEK = [
  [0.086, 0.034],
  [0.116, -0.004],
  [0.146, 0.0],
  [0.158, 0.034],
  [0.132, 0.08],
  [0.094, 0.108],
  [0.082, 0.074],
];
const RED_BROW = [
  [0.034, -0.066],
  [0.05, -0.092],
  [0.084, -0.092],
  [0.1, -0.064],
  [0.068, -0.068],
];
const RED_TEAR = [
  [0.048, 0.0],
  [0.084, 0.002],
  [0.09, 0.055],
  [0.084, 0.112],
  [0.058, 0.122],
  [0.058, 0.055],
];
/** Slides a face's features round the head as it turns: most in the middle, not at all at the edge, `w` out. */
const slide = (a, by, w) => a + by * (1 - Math.min(1, (a / w) ** 2));
/* The red panda's body as [across, along its back] from the hips: on all fours, then standing. */
const oval = (across, along, rx, ry) =>
  both([0, 1, 2, 3, 4, 5, 6].map(i => [rx * Math.sin((i * Math.PI) / 6), -ry * Math.cos((i * Math.PI) / 6)])).map(([a, b]) => [
    a + across,
    b + along,
  ]);
const RED_BODY = oval(-0.055, 0.14, 0.125, 0.29),
  RED_CHEST = oval(-0.025, 0.355, 0.085, 0.07);
const RED_PEAR = both([
  [0, -0.14],
  [0.095, -0.115],
  [0.148, -0.02],
  [0.132, 0.09],
  [0.102, 0.19],
  [0.082, 0.29],
  [0, 0.35],
]);
const RED_FRONT = both([
  [0, -0.13],
  [0.07, -0.108],
  [0.108, -0.02],
  [0.1, 0.09],
  [0.086, 0.19],
  [0.08, 0.29],
  [0, 0.34],
]).map(([a, b]) => [a + 0.008, b]);
export const SHAPED = {
  rabbit({ sp, t, B, S, eye, cheek, leg, layer }) {
    const n = Math.sin(t * 1.9) * 0.006,
      e = Math.sin(t * 1.3) * 0.012;
    leg(-0.16);
    leg(0.12);
    layer();
    B(-0.32, 0.06, 0.075, 0.072, '#ffffff');
    B(-0.05, 0.08, 0.275, 0.195, sp.coat);
    layer();
    S(sp.coat, 0.105, 0.14, -0.2 + n, 0.08, -0.36, 0.09 + e, -0.52);
    S(sp.face, 0.046, 0.137, -0.25 + n, 0.09, -0.37, 0.095 + e, -0.5);
    S(sp.coat, 0.105, 0.27, -0.2 + n, 0.32, -0.35, 0.29 + e, -0.5);
    S(sp.face, 0.046, 0.275, -0.25 + n, 0.31, -0.36, 0.288 + e, -0.48);
    B(0.21, -0.08 + n, 0.18, 0.16, sp.coat);
    S('#5bb357', 0.022, 0.3, 0.0 + n, 0.37, 0.02 + n, 0.42, -0.02 + n);
    for (const [x, y] of [
      [0.42, -0.055],
      [0.455, -0.012],
      [0.41, 0.012],
    ])
      B(x, y + n, 0.033, 0.03, '#6cc766');
    B(0.29, -0.02 + n, 0.066, 0.052, '#ffffff');
    B(0.268, -0.018 + n, 0.034, 0.026, '#ffffff');
    B(0.32, -0.018 + n, 0.034, 0.026, '#ffffff');

    B(0.295, -0.052 + n, 0.024, 0.017, '#f0718a');
    eye(0.185, -0.09 + n, 0.032);
    eye(0.335, -0.09 + n, 0.028);
    cheek(0.14, -0.02 + n);
  },
  panda(o) {
    const { c, L, sp, t, walk, asleep, happy, tuck, B, P, S, eye, leg, layer } = o;
    const face = (x, y, size = 1, turn = 0) => {
      const at = (a, b) => [x + a * size, y + b * size],
        by = turn * 0.036;
      for (const k of [-1, 1]) B(...at(k * 0.128 - by * 0.3, -0.128), 0.054 * size, 0.054 * size, sp.shade);
      P(sp.coat, ...round(x, y, size, PANDA_HEAD));
      for (const k of [-1, 1]) {
        const [a, b] = at(slide(k * 0.073, by, 0.172), 0.004),
          thin = 1 - Math.max(0, k * turn) * 0.2;
        B(a + k * 0.007 * size, b + 0.01 * size, 0.036 * size * thin, 0.051 * size, sp.shade, -0.6 * k);
        if (asleep || happy || tuck > 0.35) {
          const d = asleep ? 0.012 : -0.012;
          S('#ffffff', 0.011, a - 0.018 * size, b, a, b + d * size, a + 0.018 * size, b);
          continue;
        }
        eye(a + turn * 0.005 * size, b, 0.024 * size * (0.5 + thin / 2));
        B(a + (0.007 + turn * 0.004) * size, b - 0.011 * size, 0.011 * size, 0.012 * size, '#ffffff');
      }
      const m = by * 1.25;
      B(...at(m, 0.055), 0.024 * size, 0.016 * size, INK);
      for (const k of [-1, 1]) S(INK, 0.01, ...at(m, 0.078), ...at(m + k * 0.012, 0.091), ...at(m + k * 0.025, 0.08));
    };
    const q = Number(tuck);
    // A small dip hides the change between sitting and walking.
    const dip = q ? 0 : 0.16 * Math.max(0, 1 - Math.abs(walk - 0.12) / 0.12);
    c.translate(0, L * 0.36);
    c.scale(1 + dip * 0.5, 1 - dip);
    c.translate(0, -L * 0.36);
    if (walk > 0.12 && !q) {
      const n = Math.sin(t * 1.6) * 0.006;
      leg(-0.22);
      leg(-0.1, -1);
      leg(0.06, 1);
      leg(0.16, -1);
      layer();
      B(-0.36, 0.05, 0.045, 0.045, sp.coat);
      B(-0.06, 0.06, 0.3, 0.205, sp.coat);
      S(sp.shade, 0.13, 0.08, -0.08, 0.105, 0.05, 0.1, 0.18);
      layer();
      face(0.235, -0.07 + n, 0.96, 1);
      return;
    }
    // Sitting with its feet out in front (q = 0), curling up side-on for a somersault (q = 1).
    const n = Math.sin(t * 1.6) * 0.007 * (1 - q),
      look = asleep ? 0 : Math.max(-1, Math.min(1, Math.sin(t * 0.5) * 2));
    const foot = (from, to) => {
      const [x, y, rx, ry, a] = mix(from, to, q);
      B(x, y, rx, ry, sp.shade, a);
      B(x + 0.007, y + 0.007, rx * 0.49, ry * 0.46, '#8d7f8e', a);
    };
    if (q) B(...mix([-0.15, 0.2], [-0.24, 0.17], q), 0.045, 0.045, sp.coat);
    P(sp.coat, ...round(0, 0, 1, mix(PANDA_BODY, PANDA_BALL, q)));
    S(sp.shade, 0.13, ...mix([-0.13, -0.02, 0, 0, 0.13, -0.02], [-0.1, -0.06, -0.02, 0.0, 0.05, 0.03], q));
    layer();
    foot([-0.165, 0.285, 0.092, 0.08, -0.25], [0.08, 0.275, 0.075, 0.066, -0.2]);
    foot([0.165, 0.285, 0.092, 0.08, 0.25], [0.195, 0.205, 0.066, 0.08, -0.5]);
    layer();
    S(sp.shade, 0.105, ...mix([0.165, -0.015 + n, 0.235, 0.09, 0.12, 0.155], [0.05, 0.05, 0.1, 0.11, 0.13, 0.155], q));
    S(sp.shade, 0.105, ...mix([-0.165, -0.015 + n, -0.235, 0.09, -0.12, 0.155], [-0.11, -0.05, -0.09, 0.08, 0.05, 0.15], q));
    layer();
    face(...mix([0, -0.175 + n, 1, look], [0.08, -0.015, 0.88, 1], q));
  },
  redpanda({ sp, t, walk, tuck, B, P, S, eye, leg, layer }) {
    const n = Math.sin(t * 2) * 0.006,
      w = Math.sin(t * 1.5) * 0.03;
    const brush = (x0, y0, up, out) => {
      const at = k => [
          x0 - Math.sin(k * 1.9) * out,
          y0 - k * k * up + w * k,
          0.052 + 0.056 * Math.sin(Math.PI * Math.min(1, 0.1 + k * 0.82)),
        ],
        col = k => {
          const b = Math.floor(k * 7.99);
          return b === 7 ? sp.shade : b % 2 ? '#ffcf9c' : sp.coat;
        };
      for (let i = 0; i <= 40; i++) {
        const k = i / 40,
          [x, y, r] = at(k),
          [u, v] = at(Math.max(0, k - 0.03)),
          a = Math.atan2(y - v, x - u);
        B(x, y, r * 0.6, r, col(k), a);
        if (i % 3 === 1 && i > 3)
          for (const q of [-1, 1])
            B(x - Math.sin(a) * r * 0.9 * q, y + Math.cos(a) * r * 0.9 * q, 0.036, 0.021, col(k), a + 0.45 * q);
      }
    };
    const head = (x, y, by = 0, open = 0) => {
      const f = (a, b) => [x + a, y + b],
        m = by * 1.2,
        put = (col, pts, move = by) =>
          P(
            col,
            ...round(
              x,
              y,
              1,
              pts.map(([a, b]) => [slide(a, move, 0.168), b]),
            ),
          );
      for (const k of [-1, 1]) {
        put(
          sp.face,
          flip(RED_EAR, k).map(([a, b]) => [a - by * 0.3, b]),
          0,
        );
        put(
          sp.shade,
          flip(RED_EAR_IN, k).map(([a, b]) => [a - by * 0.15, b]),
          0,
        );
      }
      put(sp.coat, RED_HEAD, 0);
      for (const k of [-1, 1]) {
        put(sp.face, flip(RED_CHEEK, k));
        put('#b5461f', flip(RED_TEAR, k));
        put(sp.face, flip(RED_BROW, k));
      }
      B(...f(m, 0.088), 0.06, 0.05, sp.face);
      B(...f(m, 0.044), 0.034, 0.046, sp.face);
      if (open) {
        B(...f(m, 0.106), 0.021 * open, 0.024 * open, '#7a2f35');
        B(...f(m, 0.116), 0.013 * open, 0.011 * open, '#ff8fa3');
      }
      B(...f(m, 0.06), 0.024, 0.018, INK);
      eye(x + slide(-0.066, by, 0.166), y - 0.008, 0.027);
      eye(x + slide(0.066, by, 0.166), y - 0.008, 0.026);
    };
    // On all fours (q = 0), rising over its back feet, which stay where they are, to stand with its paws up (q = 1).
    const q = Number(tuck),
      up = -1.52 * q,
      hx = -0.19,
      hy = 0.12,
      c = Math.cos(up),
      d = Math.sin(up);
    const on = (a, b) => [hx + a * c - b * d, hy + a * d + b * c];
    const far = mix(0.48, 0.4, q),
      lift = mix(-0.452, -1.53, q),
      head0 = [hx + far * Math.cos(lift), hy + far * Math.sin(lift) + n];
    brush(...mix([-0.27, 0.06, 0.32, 0.18], [-0.25, 0.23, 0.22, 0.2], q));
    layer();
    leg(-0.26, 1);
    leg(mix(-0.15, -0.1, q), -1);
    const arm = (x, k) => {
      const a = on(mix(x - hx, 0.235, q), mix(-0.06, k * 0.06, q)),
        b = mix([x, 0.302], [head0[0] + k * 0.225, head0[1] + 0.035], q);
      S(sp.shade, 0.116 - 0.022 * q, ...a, ...mix([x, 0.2], [a[0] + k * 0.15, a[1] + 0.03], q), ...b);
      if (q > 0.6) B(b[0], b[1] - 0.01, 0.028, 0.026, '#c98a83');
    };
    if (!q) {
      leg(0.07, 1);
      leg(0.17, -1);
    } else {
      arm(0.07, -1);
      arm(0.17, 1);
    }
    layer();
    // Orange down its back and hips, and dark all the way down the front once it is up.
    const body = (from, to, col) =>
      P(
        col,
        ...round(
          0,
          0,
          1,
          mix(from, to, q).map(([b, a]) => on(a, b)),
        ),
      );
    body(RED_BODY, RED_PEAR, sp.coat);
    layer();
    body(RED_CHEST, RED_FRONT, sp.shade);
    layer();
    head(...head0, 0.016 * (1 - q), Math.max(0, q * 2 - 1));
  },
  elephant({ sp, t, B, S, eye, leg, layer }) {
    const n = Math.sin(t * 1.5) * 0.006,
      f = Math.sin(t * 1.5) * 0.06,
      u = Math.sin(t * 1.2) * 0.012;
    S(sp.shade, 0.03, -0.36, 0.0, -0.43, 0.06, -0.42, 0.15);
    for (const x of [-0.24, -0.1, 0.02, 0.17]) leg(x, x === -0.1 || x === 0.02 ? -1 : 1);
    layer();
    B(-0.07, 0.03, 0.325, 0.235, sp.coat);
    layer();
    S('#5bb357', 0.02, 0.5, 0.05 + u, 0.52, -0.08 + u);
    for (let i = 0; i < 5; i++)
      B(0.52 + Math.cos(i * 1.257) * 0.036, -0.11 + u + Math.sin(i * 1.257) * 0.036, 0.027, 0.027, '#ff8fb0');
    B(0.52, -0.11 + u, 0.021, 0.021, '#ffe066');
    S(sp.coat, 0.092, 0.33, -0.04 + n, 0.38, 0.1, 0.43, 0.14 + u * 0.5, 0.49, 0.12 + u, 0.505, 0.055 + u);
    B(0.23, -0.1 + n, 0.185, 0.175, sp.coat);
    eye(0.285, -0.11 + n, 0.035);
    layer();
    B(0.07, -0.08 + n, 0.135, 0.165, sp.shade, 0.1 + f);
    B(0.075, -0.07 + n, 0.088, 0.115, sp.face, 0.1 + f);
  },
  hen({ sp, t, stride, swing, B, P, S, eye, layer }) {
    const n = Math.sin(t * 2.2) * 0.008;
    for (const [x, k] of [
      [-0.08, 1],
      [0.07, -1],
    ]) {
      const up = Math.max(0, swing * k) * 0.05;
      S('#ff9a3c', 0.042, x, 0.2, x + stride * k * 0.045, 0.335 - up, x + 0.06 + stride * k * 0.045, 0.345 - up);
    }
    layer();
    for (const [x, y, a] of [
      [-0.31, -0.1, -0.5],
      [-0.35, -0.02, -0.95],
    ])
      B(x, y, 0.07, 0.13, sp.shade, a);
    B(-0.05, 0.07, 0.28, 0.215, sp.coat);
    S(sp.coat, 0.21, 0.12, 0.04, 0.2, -0.06, 0.2, -0.18 + n);
    layer();
    for (const [x, y] of [
      [0.14, -0.315],
      [0.205, -0.335],
      [0.265, -0.31],
    ])
      B(x, y + n, 0.04, 0.05, sp.face);
    B(0.2, -0.2 + n, 0.13, 0.125, sp.coat);
    P('#ffa53a', [0.31, -0.225 + n], [0.41, -0.18 + n], [0.31, -0.145 + n]);
    B(0.3, -0.1 + n, 0.028, 0.042, sp.face);
    eye(0.235, -0.215 + n, 0.033);
    layer();
    B(-0.07, 0.08, 0.15, 0.1, sp.shade, 0.25 + Math.abs(stride) * 0.12);
    layer();
    const p = Math.sin(t * 2.2 + 1) * 0.01;
    B(-0.13, -0.17 + p, 0.088, 0.078, '#ffd94f');
    B(-0.1, -0.25 + p, 0.066, 0.062, '#ffd94f');
    P('#ff9a3c', [-0.045, -0.262 + p], [0.0, -0.243 + p], [-0.045, -0.225 + p]);
    eye(-0.085, -0.258 + p, 0.017);
  },
  koala({ sp, t, asleep, happy, B, S, eye, leg, layer }) {
    const n = Math.sin(t * 1.4) * 0.007;
    leg(-0.17);
    leg(0.12);
    layer();
    B(-0.05, 0.07, 0.28, 0.2, sp.coat);
    layer();
    for (const [x, d] of [
      [0.03, 1],
      [0.41, -1],
    ]) {
      B(x, -0.19 + n, 0.108, 0.1, sp.coat);
      B(x + d * 0.012, -0.18 + n, 0.066, 0.06, sp.face);
    }
    B(0.22, -0.08 + n, 0.2, 0.17, sp.coat);
    B(0.235, -0.055 + n, 0.042, 0.062, '#3a3744');
    B(0.225, -0.085 + n, 0.012, 0.014, '#8d8996');
    // One eye has already gone to sleep.
    if (asleep || happy) eye(0.14, -0.075 + n, 0.029);
    else S(INK, 0.016, 0.11, -0.077 + n, 0.124, -0.063 + n, 0.14, -0.059 + n, 0.156, -0.063 + n, 0.17, -0.077 + n);
    eye(0.33, -0.075 + n, 0.03);
    S('#4f9d5b', 0.02, 0.2, -0.235 + n, 0.22, -0.3 + n);
    B(0.17, -0.31 + n, 0.066, 0.026, '#74c47c', 0.45);
    B(0.275, -0.32 + n, 0.066, 0.026, '#74c47c', -0.45);
  },
  giraffe({ sp, t, B, S, eye, cheek, leg, layer }) {
    const n = Math.sin(t * 1.6) * 0.007;
    S(sp.shade, 0.026, -0.33, -0.02, -0.4, 0.06, -0.38, 0.15);
    B(-0.38, 0.17, 0.03, 0.04, '#8a5426');
    for (const x of [-0.2, 0.1]) leg(x);
    layer();
    B(-0.06, 0.04, 0.29, 0.175, sp.coat);
    S(sp.coat, 0.165, 0.13, 0.03, 0.21, -0.14, 0.215, -0.4 + n);
    for (const [x, y, r] of [
      [-0.21, 0.02, 0.05],
      [-0.1, -0.05, 0.042],
      [-0.07, 0.09, 0.052],
      [0.05, 0.02, 0.046],
      [0.16, -0.05, 0.036],
      [0.235, -0.29, 0.03],
    ])
      B(x, y, r, r * 0.85, sp.shade, x * 3);
    layer();
    for (const x of [0.195, 0.285]) {
      S(sp.shade, 0.032, x, -0.5 + n, x - 0.012, -0.61 + n);
      B(x - 0.012, -0.625 + n, 0.032, 0.03, '#8a5426');
    }
    B(0.095, -0.5 + n, 0.068, 0.034, sp.coat, 0.4);
    B(0.098, -0.497 + n, 0.04, 0.018, '#ffb9a8', 0.4);
    B(0.24, -0.45 + n, 0.145, 0.118, sp.coat);
    B(0.33, -0.415 + n, 0.095, 0.075, sp.face);
    B(0.345, -0.435 + n, 0.011, 0.014, '#a5673a');
    B(0.39, -0.435 + n, 0.01, 0.013, '#a5673a');
    S('#a5673a', 0.012, 0.342, -0.386 + n, 0.366, -0.372 + n, 0.394, -0.388 + n);
    eye(0.235, -0.475 + n, 0.032);
    cheek(0.215, -0.405 + n);
    layer();
    S('#ff6276', 0.088, 0.12, -0.17, 0.2, -0.13, 0.285, -0.175);
    S('#ff6276', 0.075, 0.135, -0.14, 0.105, 0.0);
    S('#ffd9de', 0.018, 0.078, -0.03, 0.14, -0.02);
  },
};
