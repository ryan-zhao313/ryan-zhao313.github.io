import { puffy } from './puffy.js';
import { TAU, store } from './math.js';

const oval = (p, col, x, y, rx, ry, rot = 0) => {
  p.fillStyle = col;
  p.beginPath();
  p.ellipse(x, y, rx, ry, rot, 0, TAU);
  p.fill();
};
const line = (p, col, w, ...q) => {
  p.strokeStyle = col;
  p.lineWidth = w;
  p.lineCap = 'round';
  p.beginPath();
  p.moveTo(q[0], q[1]);
  p.quadraticCurveTo(...q.slice(2));
  p.stroke();
};
/* Every boat is the same size, so the bear, the line and the fish need not know which one is out. `rim`, `wall` and `floor` are the opening,
   `base` the outside, `side` whatever is painted on the outside, and `extra` whatever sticks out. */
const BOATS = [
  {
    rim: '#fff6e2',
    wall: '#8a5236',
    floor: '#a9713f',
    base: '#fff6e2',
    foot: 44,
    deep: 34,
    side(p, band) {
      band(8, '#f2504b');
      band(20, '#fff6e2');
    },
  },
  {
    rim: '#e6f7c8',
    wall: '#e8455f',
    floor: '#ff6f81',
    base: '#4fb25a',
    foot: 40,
    deep: 36,
    side(p) {
      for (const x of [-78, -47, -16, 16, 47, 78]) line(p, '#2f8a45', 11, x, -2, x * 0.9 + 5, 16, x * 0.62, 38);
    },
    inside(p) {
      for (const [x, y] of [
        [-58, -14],
        [-36, -4],
        [52, -12],
        [36, -2],
        [66, -4],
      ])
        oval(p, '#4a2030', x, y, 2.6, 3.8, 0.3);
    },
  },
  {
    rim: '#ffffff',
    wall: '#a8602f',
    floor: '#cf8b4b',
    base: '#ffffff',
    foot: 36,
    deep: 40,
    behind(p) {
      p.strokeStyle = '#f1e6ef';
      p.lineWidth = 9;
      p.beginPath();
      p.ellipse(-94, 6, 17, 14, 0.35, 0, TAU);
      p.stroke();
    },
    side(p, band) {
      band(31, '#ff9db8');
      for (const x of [-54, -18, 18, 54]) {
        for (let i = 0; i < 5; i++)
          oval(p, '#ff9db8', x + Math.cos((i * TAU) / 5) * 4.6, 21 - Math.abs(x) * 0.1 + Math.sin((i * TAU) / 5) * 4.6, 3.6, 3.6);
        oval(p, '#ffd24a', x, 21 - Math.abs(x) * 0.1, 2.8, 2.8);
      }
    },
  },
  {
    rim: '#ffffff',
    wall: '#9fd3ef',
    floor: '#bfe6f8',
    base: '#eef7ff',
    foot: 52,
    deep: 34,
    behind(p) {
      for (const x of [-46, 46]) oval(p, '#f0b83c', x, 35, 10, 6.5);
    },
    side(p, band) {
      band(22, '#cfe4f7');
    },
    extra(p) {
      for (const [x, y, r] of [
        [-74, 2, 9],
        [-62, 6, 11],
        [-47, 9, 9],
        [58, 6, 10],
        [71, 2, 8],
        [-55, 16, 6],
      ]) {
        oval(p, '#ffffff', x, y, r, r);
        oval(p, '#d9efff', x + r * 0.25, y + r * 0.3, r * 0.5, r * 0.45);
      }
    },
  },
  {
    rim: '#e2b27a',
    wall: '#7b4c30',
    floor: '#96613d',
    base: '#9c6742',
    foot: 62,
    deep: 31,
    side(p) {
      line(p, '#7d4d30', 4, -70, 10, -30, 18, 14, 15);
      line(p, '#7d4d30', 4, -24, 25, 16, 29, 48, 22);
      line(p, '#7d4d30', 4, 34, 11, 56, 12, 74, 5);
    },
    extra(p) {
      line(p, '#5fa84f', 4, 86, -6, 94, -18, 92, -28);
      oval(p, '#79c760', 99, -30, 11, 6, -0.5);
      oval(p, '#5fb552', 86, -33, 10, 5.5, 0.6);
    },
  },
  {
    rim: '#fff0a8',
    wall: '#d9962c',
    floor: '#eeb244',
    base: '#ffd23f',
    foot: 46,
    deep: 35,
    side(p) {
      oval(p, '#f5b52c', 14, 12, 34, 13, -0.1);
    },
    extra(p) {
      p.fillStyle = '#ff8f3a';
      p.beginPath();
      p.moveTo(-117, -53);
      p.quadraticCurveTo(-137, -49, -134, -43);
      p.quadraticCurveTo(-124, -38, -112, -41);
      p.fill();
      line(p, '#ffd23f', 26, -84, 4, -99, -14, -96, -40);
      oval(p, '#ffd23f', -99, -50, 23, 21);
      oval(p, '#2a2140', -107, -54, 3.6, 4.4);
      oval(p, 'rgba(255,120,120,.5)', -98, -44, 5, 3.4);
    },
  },
];
/** A random boat for this visit, but never the one from last time. Paper Fleet keeps the boat picked there under `pib-boat`. */
export function nextBoat() {
  const was = store.get('localStorage', 'pib-lake-boat', -1),
    others = BOATS.map((_, i) => i).filter(i => i !== was),
    kind = others[Math.floor(Math.random() * others.length)];
  store.set('localStorage', 'pib-lake-boat', kind);
  return kind;
}
const FRONT = [-1.3, -0.72, 1.05, 0.45];

/** The far side and the inside, for whoever sits in it to be drawn over. */
export function drawInside(c, kind) {
  const b = BOATS[kind];
  puffy(
    c,
    110,
    p => {
      b.behind?.(p);
      oval(p, b.rim, 0, -12, 96, 25);
      oval(p, b.wall, 0, -11, 87, 19);
      oval(p, b.floor, 0, -7, 82, 15);
      b.inside?.(p);
    },
    { k: 0.6, box: [-1.15, -0.4, 1.05, 0.45] },
  );
}
/** The near side, over their feet. */
export function drawFront(c, kind) {
  const b = BOATS[kind];
  puffy(
    c,
    110,
    p => {
      const hull = (top, col) => {
        p.fillStyle = col;
        p.beginPath();
        p.ellipse(0, -12 + top, 96, 23, 0, Math.PI, 0, true);
        p.quadraticCurveTo(84, b.deep - 2, b.foot, b.deep);
        p.lineTo(-b.foot, b.deep);
        p.quadraticCurveTo(-84, b.deep - 2, -96, -12 + top);
        p.fill();
      };
      p.save();
      hull(0, b.base);
      p.clip();
      b.side(p, (top, col) => {
        p.save();
        p.translate(0, top);
        hull(0, col);
        p.restore();
      });
      p.strokeStyle = b.rim;
      p.lineWidth = 9;
      p.beginPath();
      p.ellipse(0, -12, 95, 22, 0, 0, Math.PI);
      p.stroke();
      p.restore();
      b.extra?.(p);
    },
    { box: FRONT },
  );
}
