import { puffy } from './puffy.js';
import { FISH, drawFish, fitFish, upright } from './fish.js';
import { TAU, clamp } from './math.js';
export { DOGS, TRICKS, drawDog, drawTrick, dogToday, dogChosen, chooseDog, dogFace } from './dogs.js';

const blob = (c, x, y, rx, ry, rot = 0) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.fill();
};
const poly = (c, pts) => {
  c.beginPath();
  pts.forEach(p => c.lineTo(...p));
  c.closePath();
  c.fill();
};

/* ---------- the herd ---------- */

const H = (id, name, note, o) => ({
  id,
  name,
  note,
  place: 'hill',
  kind: 'beast',
  len: 58,
  speed: 1,
  flock: 1,
  nerve: 150,
  neck: 0.24,
  ...o,
});
export const HERD = [
  H('mayor', 'The Mayor', 'Will not be rushed by a dog.', {
    coat: '#a9672f',
    shade: '#7e471c',
    face: '#dba673',
    len: 72,
    neck: 0.32,
    speed: 0.9,
    nerve: 165,
  }),
  H('gerald', 'Gerald', 'A goose. Applied for the position and was accepted.', {
    coat: '#fff',
    shade: '#d3dde2',
    face: '#fff',
    len: 40,
    goose: 1,
    speed: 1.45,
    flock: 0.2,
    nerve: 185,
  }),
  H('nope', 'Nope', 'A goat. Goes left when you mean right.', {
    coat: '#c9ccc6',
    shade: '#94998f',
    face: '#5a5a56',
    len: 50,
    horns: 1,
    contrary: 1,
    flock: 0.3,
    speed: 1.2,
  }),
  H('cloud', 'Lost Cloud', 'A sheep, on closer inspection.', {
    coat: '#f7fafb',
    shade: '#cfd9de',
    face: '#32343c',
    leg: '#4a4d59',
    len: 50,
    neck: 0.06,
  }),
  H('nap', 'Nap', 'Asleep. Try a bark.', { coat: '#b9a3c4', shade: '#927a9f', face: '#dccfe2', sleepy: 1, speed: 0.9 }),
  H('sprint', 'Sprint', "A tortoise. The name was somebody's idea of a joke.", {
    coat: '#7c8f4a',
    shade: '#55672c',
    face: '#b3b87a',
    len: 46,
    shell: 1,
    speed: 0.7,
    nerve: 155,
    flock: 0.6,
  }),
  H('yuzu', 'Bath Time', 'Balances an orange. Will not discuss how.', {
    build: 'capybara',
    coat: '#c08a5c',
    shade: '#9c693f',
    face: '#8d5b38',
    len: 60,
    speed: 0.85,
    nerve: 155,
  }),
  H('fringe', 'Fringe', 'Has not seen where it is going since April.', {
    build: 'cow',
    coat: '#e0813f',
    shade: '#b9602a',
    face: '#f6c79d',
    len: 62,
    speed: 0.9,
  }),
  H('formal', 'Black Tie', 'Dressed for something. Nobody has told it what.', {
    build: 'penguin',
    coat: '#3a4470',
    shade: '#28305a',
    face: '#ffffff',
    len: 50,
    speed: 0.9,
  }),
  H('overtime', 'Overtime', 'A bee. Still on the clock.', {
    build: 'bee',
    coat: '#ffcf33',
    shade: '#e0a11c',
    face: '#ffdb5c',
    len: 50,
    speed: 1.2,
    flock: 0.5,
  }),
  H('majesty', 'His Majesty', 'Found the crown. Kept the crown.', {
    build: 'frog',
    coat: '#66c863',
    shade: '#45a24c',
    face: '#d8f5b0',
    len: 48,
    speed: 1.1,
    flock: 0.4,
  }),
  H('pincushion', 'Pincushion', 'Gives very careful hugs.', {
    build: 'hedgehog',
    coat: '#9a7468',
    shade: '#6f5150',
    face: '#ffe0c0',
    len: 46,
    speed: 0.9,
  }),
  H('truffle', 'Truffle', 'A pig with wings. They are for show.', {
    build: 'pig',
    coat: '#ffb0c3',
    shade: '#ee8aa4',
    face: '#ff8ba7',
    len: 54,
  }),
];
/** Fishes from the boat. Not in the book: it is busy. */
export const ANGLER = { id: 'angler', name: 'Angler', build: 'bear', coat: '#ffffff', shade: '#dfe6f2', face: '#f3f6fb' };

const INK = '#2a2430';
/* The odd ones out: each drawn from the side, facing right, in the same flat style as the rest. */
const FLAT = {
  capybara({ sp, t, B, S, eye, cheek, leg, layer }) {
    leg(-0.18);
    leg(0.14);
    layer();
    const n = Math.sin(t * 1.7) * 0.006;
    B(-0.05, 0.06, 0.32, 0.2, sp.coat);
    B(0.12, -0.2 + n, 0.04, 0.045, sp.shade);
    B(0.23, -0.07 + n, 0.18, 0.15, sp.coat);
    B(0.35, -0.04 + n, 0.075, 0.08, sp.face);
    B(0.385, -0.075 + n, 0.024, 0.018, INK);
    eye(0.22, -0.1 + n, 0.03);
    cheek(0.21, -0.02 + n);
    B(0.19, -0.27 + n, 0.075, 0.07, '#ff9d2e');
    S('#46b05c', 0.026, 0.19, -0.335 + n, 0.22, -0.37 + n, 0.255, -0.36 + n);
  },
  /* A polar bear in a rain hat and coat, sitting: only the boat's angler, so it has no legs. */
  bear({ c, sp, t, L, B, S, eye, cheek, layer }) {
    const n = Math.sin(t * 1.7) * 0.006,
      y = -0.2 + n;
    for (const x of [-0.02, 0.085]) B(x + 0.02, 0.272, 0.055, 0.036, '#4a7fd4');
    S('#e8b02f', 0.085, 0.08, 0.05, 0.15, 0.06, 0.2, -0.02);
    layer();
    c.fillStyle = '#ffc93c';
    c.beginPath();
    c.moveTo(-L * 0.08, -L * 0.06);
    c.bezierCurveTo(-L * 0.17, -L * 0.03, -L * 0.16, L * 0.12, -L * 0.215, L * 0.235);
    c.quadraticCurveTo(-L * 0.22, L * 0.285, -L * 0.17, L * 0.285);
    c.lineTo(L * 0.13, L * 0.285);
    c.quadraticCurveTo(L * 0.18, L * 0.285, L * 0.172, L * 0.235);
    c.bezierCurveTo(L * 0.13, L * 0.12, L * 0.16, -L * 0.03, L * 0.08, -L * 0.06);
    c.fill();
    S('#f0a92a', 0.026, -0.195, 0.24, -0.02, 0.262, 0.155, 0.24);
    S('#f0a92a', 0.014, 0.075, 0.02, 0.095, 0.23);
    for (const k of [0.1, 0.175]) B(0.055 + k * 0.1, k, 0.015, 0.015, '#fff6e2');
    layer();
    for (const [x, d] of [
      [-0.15, -0.4],
      [0.18, 0.4],
    ]) {
      B(x, y - 0.13, 0.068, 0.066, sp.coat, d);
      B(x, y - 0.125, 0.036, 0.035, '#ffc4cf', d);
    }
    B(0.02, y, 0.235, 0.19, sp.coat);
    B(0.1, y + 0.075, 0.078, 0.055, sp.face);
    B(0.105, y + 0.046, 0.03, 0.021, INK);
    S(INK, 0.013, 0.068, y + 0.082, 0.088, y + 0.104, 0.105, y + 0.08);
    S(INK, 0.013, 0.105, y + 0.08, 0.122, y + 0.104, 0.142, y + 0.082);
    eye(-0.02, y + 0.03, 0.032);
    eye(0.195, y + 0.03, 0.029);
    cheek(-0.075, y + 0.085);
    cheek(0.198, y + 0.088);
    B(0.015, y - 0.165, 0.115, 0.085, '#ffc93c');
    B(0.015, y - 0.118, 0.165, 0.034, '#f0a92a');
    layer();
    S('#ffc93c', 0.1, -0.085, 0.05, -0.03, 0.125, 0.1, 0.055);
    S('#f0a92a', 0.1, 0.115, 0.045, 0.125, 0.04);
    B(0.18, 0.005, 0.05, 0.048, sp.coat);
  },
  pig({ sp, t, B, P, eye, cheek, leg, layer }) {
    leg(-0.17);
    leg(0.13);
    layer();
    B(-0.38, 0.03, 0.04, 0.04, sp.face);
    B(-0.04, 0.06, 0.31, 0.21, sp.coat);
    const f = Math.sin(t * 3) * 0.1;
    B(-0.17, -0.1, 0.14, 0.06, '#fff', 0.7 + f);
    B(-0.18, -0.03, 0.11, 0.05, '#fff', 0.3 + f);
    P(sp.face, [0.12, -0.13], [0.15, -0.27], [0.27, -0.17]);
    B(0.24, -0.04, 0.175, 0.165, sp.coat);
    B(0.36, -0.01, 0.06, 0.065, sp.face);
    B(0.35, -0.01, 0.01, 0.018, '#b8446a');
    B(0.382, -0.01, 0.01, 0.018, '#b8446a');
    eye(0.25, -0.07);
    cheek(0.2, 0.01);
  },
  cow({ sp, B, S, cheek, leg, layer }) {
    leg(-0.18);
    leg(0.14);
    layer();
    S(sp.shade, 0.035, -0.32, 0.02, -0.4, 0.1, -0.38, 0.2);
    B(-0.04, 0.055, 0.32, 0.21, sp.coat);
    S('#ffeccb', 0.05, 0.15, -0.17, 0.06, -0.19, 0.05, -0.3);
    S('#ffeccb', 0.05, 0.34, -0.17, 0.43, -0.19, 0.44, -0.3);
    B(0.25, -0.05, 0.165, 0.165, sp.coat);
    B(0.28, 0.05, 0.11, 0.075, sp.face);
    B(0.255, 0.035, 0.013, 0.017, '#8a4a3a');
    B(0.315, 0.035, 0.013, 0.017, '#8a4a3a');
    cheek(0.16, 0.03);
    for (const [x, a] of [
      [0.16, 0.2],
      [0.25, 0],
      [0.34, -0.2],
    ])
      B(x, -0.1, 0.065, 0.1, '#f7a562', a);
  },
  penguin({ sp, stride, swing, B, P, S, eye, cheek, layer }) {
    for (const [x, k] of [
      [-0.05, 1],
      [0.1, -1],
    ]) {
      S('#ff9a3c', 0.05, x + stride * k * 0.02, 0.24, x + stride * k * 0.035, 0.325 - Math.max(0, swing * k) * 0.04);
      B(x + 0.025 + stride * k * 0.035, 0.34 - Math.max(0, swing * k) * 0.04, 0.075, 0.032, '#ff9a3c');
    }
    layer();
    B(0.02, 0.0, 0.22, 0.28, sp.coat);
    B(0.08, 0.07, 0.15, 0.18, '#fff');
    B(0.1, -0.13, 0.125, 0.105, '#fff');
    B(-0.13, 0.08, 0.05, 0.14, sp.shade, 0.2 + Math.abs(stride) * 0.4);
    P('#ff9a3c', [0.17, -0.16], [0.27, -0.12], [0.17, -0.08]);
    eye(0.1, -0.15, 0.03);
    cheek(0.07, -0.08);
    P('#ff4d6d', [0.09, 0.01], [0.01, -0.035], [0.01, 0.055]);
    P('#ff4d6d', [0.09, 0.01], [0.17, -0.035], [0.17, 0.055]);
  },
  bee({ c, sp, t, L, speed, B, S, eye, cheek, layer }) {
    const y = -0.02,
      f = Math.sin(t * 34) * 0.22,
      back = speed * 0.05;
    c.rotate(speed * 0.14);
    for (const x of [-0.14, -0.02, 0.1]) S(INK, 0.028, x, y + 0.18, x - 0.02 - back, y + 0.25, x + 0.01 - back * 1.6, y + 0.29);
    layer();
    B(-0.12, y - 0.23, 0.09, 0.16, '#dff0ff', -0.4 + f);
    B(0.0, y - 0.23, 0.09, 0.16, '#dff0ff', 0.1 - f);
    c.save();
    c.beginPath();
    c.ellipse(-L * 0.04, L * (y + 0.03), L * 0.3, L * 0.22, 0, 0, TAU);
    c.clip();
    c.fillStyle = sp.coat;
    c.fillRect(-L, -L, L * 2, L * 2);
    for (const x of [-0.2, -0.04]) S(INK, 0.075, x, y - 0.24, x + 0.035, y + 0.03, x, y + 0.3);
    c.restore();
    S(INK, 0.02, 0.17, y - 0.15, 0.19, y - 0.23, 0.25, y - 0.25);
    B(0.26, y - 0.25, 0.028, 0.028, INK);
    eye(0.17, y - 0.01, 0.034);
    cheek(0.12, y + 0.07);
  },
  frog({ sp, L, c, air, B, P, S, cheek, asleep, happy }) {
    S(sp.shade, 0.085, -0.15, 0.22, -0.16 - air * 0.28, 0.31 - air * 0.02);
    B(-0.15 - air * 0.05, 0.2, 0.13 + air * 0.03, 0.11 - air * 0.025, sp.shade, -air * 0.3);
    B(-0.16 - air * 0.34, 0.335 - air * 0.03, 0.12, 0.035, sp.shade, air * 0.5);
    B(-0.01, 0.09, 0.23, 0.2, sp.coat);
    B(0.08, 0.12, 0.13, 0.13, sp.face);
    for (const x of [-0.03, 0.17]) {
      S(sp.shade, 0.06, x, 0.2, x + 0.01 + air * 0.1, 0.32 - air * 0.05);
      B(x + 0.035 + air * 0.11, 0.335 - air * 0.06, 0.065, 0.03, sp.shade, -air * 0.4);
    }
    B(0.02, -0.15, 0.08, 0.08, sp.coat);
    B(0.2, -0.15, 0.08, 0.08, sp.coat);
    B(0.1, -0.03, 0.22, 0.15, sp.coat);
    for (const x of [0.03, 0.21]) {
      if (asleep || happy) {
        S(INK, 0.018, x - 0.03, -0.15, x, -0.18, x + 0.03, -0.15);
        continue;
      }
      B(x, -0.155, 0.052, 0.054, '#fff');
      B(x + 0.01, -0.15, 0.034, 0.038, INK);
      B(x + 0.02, -0.165, 0.012, 0.012, '#fff');
    }
    S('#2f7d3a', 0.018, 0.02, 0.01, 0.12, 0.075, 0.22, 0.01);
    cheek(-0.03, -0.01);
    cheek(0.27, -0.01);
    c.save();
    c.translate(L * 0.012, -L * 0.243);
    c.rotate(-0.16);
    P('#ffcf33', [-0.07, 0.03], [-0.08, -0.08], [-0.035, -0.03], [0, -0.09], [0.035, -0.03], [0.08, -0.08], [0.07, 0.03]);
    c.restore();
  },
  hedgehog({ sp, tuck, B, P, leg, eye, cheek, layer }) {
    if (tuck) {
      P(
        sp.coat,
        ...Array.from({ length: 28 }, (_, i) => {
          const a = (i / 28) * TAU,
            k = i % 2 ? 0.3 : 0.235;
          return [Math.cos(a) * k, 0.1 + Math.sin(a) * k];
        }),
      );
      B(0.11, 0.12, 0.1, 0.11, sp.face);
      B(0.18, 0.1, 0.03, 0.028, INK);
      eye(0.1, 0.09, 0.026);
      return;
    }
    leg(-0.14);
    leg(0.13);
    layer();
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const a = 2.75 + (i / 14) * 3.3,
        k = 0.25 + (i % 2 ? 0.07 : 0);
      pts.push([-0.04 + Math.cos(a) * k * 1.1, 0.1 + Math.sin(a) * k]);
    }
    P(sp.coat, ...pts, [0.16, 0.2], [-0.26, 0.21]);
    B(0.0, 0.16, 0.23, 0.09, sp.face);
    B(0.16, 0.11, 0.16, 0.145, sp.face);
    P(sp.face, [0.2, 0.02], [0.4, 0.12], [0.2, 0.24]);
    B(0.39, 0.125, 0.036, 0.032, INK);
    B(0.08, -0.0, 0.05, 0.05, sp.face);
    eye(0.23, 0.075, 0.032);
    cheek(0.19, 0.155);
  },
};

/** How fast the legs turn over, in radians a second, so the feet keep up with the ground instead of scuttling. */
export const pace = (v, L, most = 12) => Math.min(most, (v / L) * 19);
/** The three z's of somebody asleep, rising from a spot. `beat` counts how far along they are. */
export function snore(c, x, y, beat, size = 1) {
  c.fillStyle = '#fff';
  c.font = '800 24px Rethink, sans-serif';
  for (let i = 0; i < 3; i++) {
    const k = (beat + i / 3) % 1;
    c.globalAlpha = Math.sin(k * Math.PI);
    c.fillText('z', x + k * 34 * size, y - k * 60 * size);
  }
  c.globalAlpha = 1;
}
/** One frog hop: `k` runs from 0 to 1 in the air, then on to `LANDED` while it squashes and settles. */
export const LANDED = 1.25;
/** How far off the ground an animal is: a frog in mid hop, or a bee, which hovers. */
export const lift = (o, L) =>
  o.sp?.build === 'bee' ? L * (0.36 + Math.sin(o.t * 2.6) * 0.06) : Math.sin(clamp(o.leap ?? 0) * Math.PI) * L * 0.5;
/** Stands upright with its feet at y = .36 L. `face` runs from -1 (left) to 1 (right). */
export function drawBeast(c, sp, t, L, o) {
  puffy(c, L, (p, layer) => beastShape(p, sp, t, L, o, layer), { box: [-0.6, -0.76, 0.6, 0.52] });
}
function beastShape(
  c,
  sp,
  t,
  L,
  { walk = 0, step = 0, face = 1, leap, asleep = false, happy = false, tuck = false } = {},
  layer,
) {
  const speed = walk;
  if (sp.build === 'frog' || sp.build === 'bee') walk = 0;
  const fly = clamp(leap ?? 0),
    air = Math.sin(fly * Math.PI) ** 0.6;
  const stride = Math.sin(step) * walk,
    swing = Math.cos(step) * walk,
    hop = asleep ? 0 : Math.abs(swing) * 0.03 * L,
    breathe = 1 + Math.sin(t * (asleep ? 1.5 : 2.3)) * (asleep ? 0.03 : 0.012);
  const flip = Math.abs(face) < 0.3 ? 0.3 * (Math.sign(face) || 1) : face;
  const leg = (x, k = x < 0 ? 1 : -1) => {
    c.fillStyle = sp.leg ?? sp.shade;
    c.save();
    c.translate(L * x, L * 0.1);
    c.rotate(-stride * k * 0.2);
    c.beginPath();
    c.roundRect(-L * 0.058, 0, L * 0.116, L * 0.26 - Math.max(0, swing * k) * L * 0.05, L * 0.055);
    c.fill();
    c.restore();
  };
  const eye = (x, y, r = 0.032) => {
    if (asleep || happy) {
      c.strokeStyle = '#2a2430';
      c.lineWidth = L * 0.017;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(
        L * x,
        L * (y + (asleep ? -0.008 : 0.012)),
        L * r,
        asleep ? 0.25 : Math.PI + 0.25,
        asleep ? Math.PI - 0.25 : TAU - 0.25,
      );
      c.stroke();
      return;
    }
    const shut = (t * 0.37 + sp.name.length * 0.13) % 1 > 0.965 ? 0.15 : 1;
    c.fillStyle = '#2a2430';
    blob(c, L * x, L * y, L * r, L * r * 1.15 * shut);
    c.fillStyle = '#fff';
    if (shut === 1) blob(c, L * (x + 0.009), L * (y - 0.012), L * r * 0.36, L * r * 0.36);
  };
  const cheek = (x, y) => {
    c.fillStyle = 'rgba(255,120,130,.42)';
    blob(c, L * x, L * y, L * 0.036, L * 0.025);
  };
  const fluff = (x, y, rx, ry, n, bump, col) => {
    c.fillStyle = col;
    blob(c, L * x, L * y, L * rx, L * ry);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.2;
      blob(c, L * (x + Math.cos(a) * rx * 0.86), L * (y + Math.sin(a) * ry * 0.84), L * bump, L * bump);
    }
  };
  const give = asleep
    ? 0
    : leap > 1
      ? -0.2 * Math.sin(((leap - 1) / (LANDED - 1)) * Math.PI)
      : (Math.abs(swing) - 0.45 * walk) * 0.05 + air * 0.06;
  c.save();
  c.translate(0, L * 0.36);
  c.scale(flip * (1 - give * 0.7), 1 + give);
  c.translate(0, -L * 0.36 - hop);
  if (fly && fly < 1) c.rotate(-0.42 * Math.cos(fly * Math.PI) * air);
  if (sp.build) {
    FLAT[sp.build]({
      c,
      sp,
      t,
      L,
      air,
      speed,
      walk,
      stride,
      swing,
      asleep,
      happy,
      tuck,
      eye,
      cheek,
      leg,
      layer,
      B: (x, y, rx, ry, col, rot = 0) => {
        c.fillStyle = col;
        blob(c, L * x, L * y, L * rx, L * ry, rot);
      },
      P: (col, ...pts) => {
        c.fillStyle = col;
        poly(
          c,
          pts.map(([x, y]) => [L * x, L * y]),
        );
      },
      S: (col, w, ...p) => {
        c.strokeStyle = col;
        c.lineWidth = L * w;
        c.lineCap = c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(L * p[0], L * p[1]);
        if (p.length === 6) c.quadraticCurveTo(L * p[2], L * p[3], L * p[4], L * p[5]);
        else for (let i = 2; i < p.length; i += 2) c.lineTo(L * p[i], L * p[i + 1]);
        c.stroke();
      },
    });
    return c.restore();
  }
  if (sp.goose) {
    c.strokeStyle = '#f08a35';
    c.lineWidth = L * 0.05;
    c.lineCap = 'round';
    for (const k of [-1, 1]) {
      const x = -0.05 + k * 0.075 + stride * k * 0.045,
        up = Math.max(0, swing * k) * 0.05;
      c.beginPath();
      c.moveTo(L * (-0.05 + k * 0.075), L * 0.16);
      c.lineTo(L * x, L * (0.34 - up));
      c.lineTo(L * (x + 0.07), L * (0.35 - up));
      c.stroke();
    }
    layer();
    c.fillStyle = sp.coat;
    blob(c, -L * 0.06, L * 0.05, L * 0.31, L * 0.2, -0.08);
    poly(c, [
      [-L * 0.3, -L * 0.06],
      [-L * 0.47, -L * 0.1],
      [-L * 0.3, L * 0.12],
    ]);
    c.strokeStyle = sp.coat;
    c.lineWidth = L * 0.135;
    c.beginPath();
    c.moveTo(L * 0.15, L * 0.02);
    c.quadraticCurveTo(L * 0.29, -L * 0.12, L * 0.21, -L * 0.36);
    c.stroke();
    c.fillStyle = sp.coat;
    blob(c, L * 0.23, -L * 0.39, L * 0.125, L * 0.115);
    c.fillStyle = '#f08a35';
    c.beginPath();
    c.moveTo(L * 0.33, -L * 0.44);
    c.quadraticCurveTo(L * 0.5, -L * 0.4, L * 0.49, -L * 0.355);
    c.quadraticCurveTo(L * 0.4, -L * 0.33, L * 0.32, -L * 0.345);
    c.fill();
    c.fillStyle = sp.shade;
    c.beginPath();
    c.moveTo(L * 0.09, -L * 0.02);
    c.quadraticCurveTo(-L * 0.02, L * 0.2, -L * 0.32, L * 0.06);
    c.quadraticCurveTo(-L * 0.12, -L * 0.1, L * 0.09, -L * 0.02);
    c.fill();
    c.fillStyle = '#4a86c5';
    c.beginPath();
    c.roundRect(L * 0.165, -L * 0.25, L * 0.135, L * 0.06, L * 0.025);
    c.fill();
    eye(0.265, -0.415);
    cheek(0.24, -0.36);
    return c.restore();
  }
  if (sp.shell && tuck) {
    c.translate(0, L * 0.13);
    c.fillStyle = sp.face;
    blob(c, L * 0.29, L * 0.13, L * 0.085, L * 0.08);
    eye(0.315, 0.115, 0.026);
    layer();
    c.fillStyle = sp.shade;
    c.beginPath();
    c.ellipse(-L * 0.04, L * 0.15, L * 0.36, L * 0.36, 0, Math.PI, TAU);
    c.quadraticCurveTo(L * 0.3, L * 0.22, -L * 0.04, L * 0.22);
    c.quadraticCurveTo(-L * 0.38, L * 0.22, -L * 0.4, L * 0.15);
    c.fill();
    c.fillStyle = sp.coat;
    for (const [x, y, r] of [
      [-0.04, -0.07, 0.1],
      [-0.21, 0.06, 0.07],
      [0.13, 0.06, 0.07],
    ])
      blob(c, L * x, L * y, L * r, L * r * 0.8);
    return c.restore();
  }
  if (sp.shell) {
    c.fillStyle = sp.face;
    for (const [x, k] of [
      [-0.2, 1],
      [0.15, -1],
    ]) {
      c.beginPath();
      c.roundRect(
        L * (x - 0.07) + stride * k * L * 0.035,
        L * 0.14,
        L * 0.14,
        L * 0.22 - Math.max(0, swing * k) * L * 0.045,
        L * 0.06,
      );
      c.fill();
    }
    layer();
    c.strokeStyle = sp.face;
    c.lineCap = 'round';
    c.lineWidth = L * 0.15;
    c.beginPath();
    c.moveTo(L * 0.2, L * 0.16);
    c.lineTo(L * 0.36, L * 0.02);
    c.stroke();
    blob(c, L * 0.38, -L * 0.02, L * 0.145, L * 0.135);
    c.fillStyle = sp.shade;
    c.beginPath();
    c.ellipse(-L * 0.04, L * 0.15, L * 0.36, L * 0.36, 0, Math.PI, TAU);
    c.quadraticCurveTo(L * 0.3, L * 0.22, -L * 0.04, L * 0.22);
    c.quadraticCurveTo(-L * 0.38, L * 0.22, -L * 0.4, L * 0.15);
    c.fill();
    c.fillStyle = sp.coat;
    for (const [x, y, r] of [
      [-0.04, -0.07, 0.1],
      [-0.21, 0.06, 0.07],
      [0.13, 0.06, 0.07],
    ])
      blob(c, L * x, L * y, L * r, L * r * 0.8);
    eye(0.42, -0.04);
    cheek(0.38, 0.035);
    return c.restore();
  }
  const sheep = sp.id === 'cloud',
    goat = sp.horns,
    low = asleep ? 0.12 : 0,
    dark = goat || sheep;
  if (!asleep) {
    leg(-0.17);
    leg(0.13);
    layer();
  }
  c.save();
  c.translate(0, L * low);
  c.scale(1, breathe);
  if (goat) {
    c.fillStyle = sp.coat;
    blob(c, -L * 0.33, -L * 0.02, L * 0.06, L * 0.05, 0.6);
    blob(c, -L * 0.02, L * 0.05, L * 0.3, L * 0.19);
  } else fluff(-0.03, asleep ? 0.045 : -0.005, sheep ? 0.32 : 0.29, sheep ? 0.19 : 0.16, 9, 0.1, sp.coat);
  if (asleep) {
    c.fillStyle = sp.shade;
    blob(c, -L * 0.17, L * 0.22, L * 0.075, L * 0.04);
    blob(c, L * 0.09, L * 0.23, L * 0.075, L * 0.04);
  }
  if (sp.id === 'mayor') {
    c.fillStyle = '#e0485a';
    c.beginPath();
    c.roundRect(-L * 0.17, -L * 0.2, L * 0.24, L * 0.27, L * 0.04);
    c.fill();
  }
  c.restore();
  const hx = sheep ? 0.26 : 0.24,
    hy = asleep ? 0.08 : goat ? -0.17 : sheep ? -0.06 : -0.27 - sp.neck * 0.4,
    nod = Math.sin(t * (asleep ? 1.5 : 1.9)) * 0.008;
  if (!sheep) {
    c.strokeStyle = sp.coat;
    c.lineCap = 'round';
    c.lineWidth = L * 0.2;
    c.beginPath();
    c.moveTo(L * 0.16, L * (0.04 + low));
    c.quadraticCurveTo(L * 0.24, L * (hy + 0.2), L * hx, L * (hy + 0.05));
    c.stroke();
  }
  c.save();
  c.translate(L * hx, L * (hy + nod));
  if (goat) {
    c.strokeStyle = '#e8d3a8';
    c.lineWidth = L * 0.05;
    for (const x of [-0.06, 0.03]) {
      c.beginPath();
      c.moveTo(L * x, -L * 0.1);
      c.quadraticCurveTo(L * x, -L * 0.21, L * (x - 0.08), -L * 0.23);
      c.stroke();
    }
  }
  c.fillStyle = dark ? sp.face : sp.coat;
  if (dark) blob(c, -L * 0.14, L * 0.0, L * 0.075, L * 0.038, -0.35);
  else for (const x of [-0.075, 0.05]) blob(c, L * x, -L * 0.16, L * 0.038, L * 0.085, x);
  blob(c, 0, 0, L * 0.165, L * 0.155);
  if (!dark) {
    c.fillStyle = sp.face;
    blob(c, L * 0.08, L * 0.045, L * 0.1, L * 0.08);
  }
  if (goat) {
    c.fillStyle = sp.face;
    poly(c, [
      [L * 0.06, L * 0.1],
      [L * 0.13, L * 0.1],
      [L * 0.09, L * 0.2],
    ]);
  } else fluff(-0.03, -0.13, 0.07, 0.035, 5, 0.05, sp.coat);
  if (dark && !asleep && !happy) {
    c.fillStyle = '#fff';
    blob(c, L * 0.05, -L * 0.015, L * 0.047, L * 0.049);
  }
  eye(0.055, -0.015);
  cheek(0.02, 0.065);
  c.fillStyle = dark ? '#f0a0a8' : '#5a3a3a';
  blob(c, L * 0.15, L * 0.03, L * 0.022, L * 0.016);
  c.restore();
  c.restore();
}
/* ---------- star shapes: points in a unit box, then the lines between them ---------- */

const S = (id, name, note, pts, lines) => ({ id, name, note, place: 'stars', kind: 'shape', pts, lines });
export const SHAPES = [
  S(
    'kettle',
    'The Kettle',
    'Low in the west whenever someone says "shall we?"',
    [
      [0.2, 0.85],
      [0.75, 0.85],
      [0.82, 0.45],
      [0.65, 0.2],
      [0.3, 0.2],
      [0.15, 0.45],
      [1, 0.3],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
      [2, 6],
    ],
  ),
  S(
    'whale',
    'The Whale',
    'Takes most of August to swim past.',
    [
      [0, 0.55],
      [0.2, 0.3],
      [0.5, 0.25],
      [0.78, 0.5],
      [0.92, 0.28],
      [1, 0.5],
      [0.55, 0.75],
      [0.2, 0.75],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 3],
      [3, 6],
      [6, 7],
      [7, 0],
    ],
  ),
  S(
    'snail',
    'The Snail',
    'The slowest thing in the sky, by some distance.',
    [
      [0, 0.85],
      [0.75, 0.85],
      [1, 0.55],
      [0.95, 0.25],
      [0.65, 0.5],
      [0.4, 0.25],
      [0.15, 0.5],
      [0.4, 0.62],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [1, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [6, 0],
    ],
  ),
  S(
    'chair',
    'The Good Chair',
    'Taken.',
    [
      [0.25, 0],
      [0.25, 0.5],
      [0.75, 0.5],
      [0.25, 1],
      [0.75, 1],
    ],
    [
      [0, 1],
      [1, 2],
      [1, 3],
      [2, 4],
    ],
  ),
  S(
    'kite',
    'The Kite',
    'The string goes down to someone, presumably.',
    [
      [0.5, 0],
      [0.85, 0.3],
      [0.5, 0.65],
      [0.2, 0.3],
      [0.6, 0.82],
      [0.42, 1],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [2, 4],
      [4, 5],
    ],
  ),
  S(
    'fishbone',
    'What the Cat Left',
    'Best seen from a kitchen window.',
    [
      [0, 0.5],
      [0.2, 0.25],
      [0.2, 0.75],
      [0.45, 0.5],
      [0.7, 0.5],
      [1, 0.25],
      [1, 0.75],
    ],
    [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
      [3, 4],
      [4, 5],
      [4, 6],
    ],
  ),
  S(
    'umbrellas',
    'The Umbrella',
    'Appears the night after you needed it.',
    [
      [0, 0.5],
      [0.2, 0.15],
      [0.5, 0],
      [0.8, 0.15],
      [1, 0.5],
      [0.5, 0.5],
      [0.5, 0.9],
      [0.33, 1],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
      [5, 6],
      [6, 7],
    ],
  ),
  S(
    'sock',
    'The Other Sock',
    'So that is where it went.',
    [
      [0.35, 0],
      [0.7, 0],
      [0.7, 0.55],
      [1, 0.8],
      [0.85, 1],
      [0.4, 0.85],
      [0.35, 0.5],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 0],
    ],
  ),
  S(
    'goose',
    'The Goose',
    'Gerald says it is a cousin.',
    [
      [1, 0.1],
      [0.8, 0.05],
      [0.72, 0.35],
      [0.8, 0.65],
      [0.5, 0.85],
      [0.15, 0.7],
      [0, 0.45],
      [0.45, 0.5],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 2],
    ],
  ),
  S(
    'house',
    'The Neighbours',
    'Lights on late again.',
    [
      [0.1, 1],
      [0.1, 0.45],
      [0.5, 0.05],
      [0.9, 0.45],
      [0.9, 1],
      [0.72, 0.1],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [5, 3],
    ],
  ),
];
export const starDot = (c, x, y, R, spin = 0, col = '#fff6cf') => {
  c.save();
  c.translate(x, y);
  c.rotate(spin);
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10 - TAU / 4,
      k = i % 2 ? 0.5 : 1;
    c.lineTo(Math.cos(a) * R * k, Math.sin(a) * R * k);
  }
  c.closePath();
  c.lineJoin = 'round';
  c.lineWidth = R * 0.35;
  c.strokeStyle = col;
  c.stroke();
  c.fill();
  c.restore();
};
function drawShape(c, sp, L, alpha = 1) {
  const at = ([x, y]) => [(x - 0.5) * L, (y - 0.5) * L * 0.72];
  c.strokeStyle = `rgba(200,220,255,${0.6 * alpha})`;
  c.lineWidth = Math.max(1.5, L * 0.012);
  for (const [a, b] of sp.lines) {
    c.beginPath();
    c.moveTo(...at(sp.pts[a]));
    c.lineTo(...at(sp.pts[b]));
    c.stroke();
  }
  sp.pts.forEach((p, i) => starDot(c, ...at(p), L * 0.042, i));
}

export { FISH, drawFish, fitFish, upright };
export const ALL = [...FISH, ...HERD, ...SHAPES];

/** Draws any entry centred on the origin, about L units long. */
export function drawItem(c, it, t, L) {
  if (it.kind === 'fish') drawFish(c, it, t, L, { effort: 0.7 });
  else if (it.kind === 'beast') drawBeast(c, it, t, L, { asleep: it.sleepy });
  else drawShape(c, it, L * 0.8);
}
export const cm = L => (L < 100 ? `${Math.round(L)} cm` : `${(L / 100).toFixed(2)} m`);
