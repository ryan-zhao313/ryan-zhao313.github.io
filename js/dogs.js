import { TAU, clamp, lerp, smooth, store } from './math.js';
import { puffy } from './puffy.js';
import { unlocked } from './unlocks.js';
import { facePicture } from './picker.js';

const INK = '#1b1d24',
  H = Math.PI,
  BLUE = '#7fd0ff',
  BROWN = '#96562a';
/* The dogs that take turns with the herd, drawn from the side, facing right. Each stands with its feet at y = .36 L. `size` is its L in the herding game, and `says` its barks. `head` is the middle of its face, and `hips` are where its back and front legs hang.
   `gait` is how it walks: when each leg swings (near back, far back, near front, far front), how far it reaches and lifts, how quick the steps are, and how much the body hops and rocks.
   `lie` is for rolling over: how far the back is from the middle, how far the head turns to rest on the ground, the lean of the body, and how far the tail turns if it needs its own. `thigh` colours the folded hind legs of a sitting dog; the small ones hide theirs. */
export const DOGS = [
  {
    id: 'collie',
    by: 'herds',
    need: 1,
    thigh: '#343945',
    lie: [0.117, 1.7, -0.08],
    neck: 0.07,
    name: 'Border collie',
    head: [0.31, -0.17],
    lash: '#c3c9d6',
    size: 84,
    says: ['woof', 'arf', 'ruff', 'quick', 'hey'],
    leg: ['#30343f', '#fff'],
    paw: '#fff',
    hips: [-0.2, 0.1],
    gait: { beat: [0, H, H, 0], reach: 0.28, lift: 0.05, quick: 1, hop: 0.035, rock: 0 },
    draw({ tilt, tail, B, P, S, plume, eye, collar, tag, layer, wag, nod }) {
      const coat = '#30343f',
        white = '#fff',
        flap = '#4a4f5e';
      tail(-0.27, 0, () => {
        plume(coat, [-0.27, 0.0], [-0.5, 0.15], [-0.65, -0.06 + wag * 0.5], 0.066, 0.022, white);
      });
      B(-0.07, 0.035, 0.28, 0.15, coat, -0.03);
      for (const i of [0, 1, 2]) B(-0.19 + i * 0.085, 0.165, 0.055, 0.04, coat);
      for (const [px, py, q] of [
        [0.06, -0.07, 0.075],
        [0.02, 0.0, 0.08],
        [0.03, 0.08, 0.08],
        [0.09, 0.15, 0.075],
        [0.17, 0.165, 0.07],
        [0.235, 0.11, 0.07],
        [0.25, 0.03, 0.07],
      ])
        B(px, py, q, q, white);
      B(0.14, 0.04, 0.13, 0.15, white);
      collar('#ff4d4f', 0.05, [0.075, -0.075, 0.15, 0.015, 0.28, -0.005], [0.205, -0.09, 0.165, 0.05, 0.23, 0.17]);
      tag('#ffd034', 0.029, [0.225, 0.05], [0.198, 0.09]);
      layer();
      tilt(0.24, -0.18);
      const x = 0.24,
        y = -0.18 + nod;
      P('#22252e', [x + 0.02, y - 0.1], [x + 0.065, y - 0.225], [x + 0.125, y - 0.08]);
      P(flap, [x + 0.062, y - 0.225], [x + 0.15, y - 0.19], [x + 0.105, y - 0.15]);
      P(coat, [x - 0.13, y - 0.05], [x - 0.095, y - 0.24], [x + 0.01, y - 0.11]);
      B(x, y, 0.172, 0.158, coat);
      B(x + 0.15, y + 0.055, 0.135, 0.072, white, 0.06);
      B(x + 0.065, y + 0.09, 0.095, 0.055, white);
      S(white, 0.052, x + 0.075, y - 0.125, x + 0.12, y - 0.07, x + 0.15, y + 0.03);
      P(flap, [x - 0.1, y - 0.24], [x + 0.015, y - 0.205], [x - 0.035, y - 0.145]);
      eye(x + 0.032, y - 0.012, 0.044, BROWN);
      B(x + 0.272, y + 0.032, 0.035, 0.027, INK);
      S(INK, 0.013, x + 0.245, y + 0.085, x + 0.19, y + 0.145, x + 0.115, y + 0.078);
    },
  },
  /* Border collie and husky mix: black and silver, white socks, one blue eye and one brown. */
  {
    id: 'ruby',
    thigh: '#3c404c',
    lie: [0.127, 1.5, -0.16],
    neck: 0.08,
    name: 'Ruby',
    lash: '#c3c9d6',
    head: [0.225, -0.16],
    size: 88,
    says: ['woof', 'arf', 'ruff', 'awoo', 'rowf'],
    leg: ['#4a4d59', '#4a4d59'],
    paw: '#fff',
    hips: [-0.2, 0.1],
    gait: { beat: [0, H, H, 0], reach: 0.25, lift: 0.085, quick: 1.05, hop: 0.05, rock: 0 },
    draw({ tilt, tail, B, P, S, plume, eye, collar, layer, wag, nod, right, mood }) {
      const coat = '#383c47',
        silver = '#e4e8ef';
      tail(-0.25, 0.02, () => {
        plume(coat, [-0.25, 0.02], [-0.53, 0.03], [-0.39 + wag * 0.4, -0.37], 0.068, 0.02);
      });
      B(-0.05, 0.05, 0.29, 0.17, coat);
      B(0.13, 0.05, 0.13, 0.15, coat);
      P(silver, [0.124, 0.045], [0.236, 0.045], [0.215, 0.12], [0.17, 0.175], [0.135, 0.11]);
      collar('#e0641c', 0.036, [0.025, -0.1, 0.11, 0.1, 0.25, 0.01], [0.185, -0.09, 0.135, 0.03, 0.205, 0.15]);
      layer();
      tilt(0.2, -0.17, 0.82);
      const x = 0.2,
        y = -0.17 + nod;
      for (const k of [-1, 1]) {
        P(coat, [x + k * 0.045, y - 0.14], [x + k * 0.15, y - 0.265], [x + k * 0.185, y - 0.04]);
        P('#a9b0be', [x + k * 0.1, y - 0.15], [x + k * 0.142, y - 0.2], [x + k * 0.155, y - 0.11]);
      }
      B(x, y, 0.215, 0.19, coat);
      B(x + 0.103, y + 0.083, 0.148, 0.084, silver);
      B(x - 0.018, y - 0.113, 0.026, 0.015, silver, -0.25);
      B(x + 0.126, y - 0.115, 0.022, 0.014, silver, 0.25);
      eye(x - 0.016, y - 0.042, 0.046, right ? BLUE : BROWN);
      eye(x + 0.128, y - 0.045, 0.041, right ? BROWN : BLUE);
      B(x + 0.196, y + 0.04, 0.038, 0.028, INK);
      const m = x + 0.026;
      if (mood === 'run') {
        B(m + 0.15, y + 0.137, 0.027, 0.037, '#ff7f8c');
        S(silver, 0.03, m + 0.2, y + 0.087, m + 0.15, y + 0.118, m + 0.1, y + 0.087);
        S(INK, 0.013, m + 0.208, y + 0.097, m + 0.15, y + 0.14, m + 0.092, y + 0.097);
      } else if (mood === 'play') {
        B(m + 0.108, y + 0.132, 0.023, 0.034, '#ff7f8c', 0.3);
        S(silver, 0.03, m + 0.19, y + 0.09, m + 0.125, y + 0.122, m + 0.06, y + 0.066);
        S(INK, 0.013, m + 0.206, y + 0.102, m + 0.13, y + 0.143, m + 0.064, y + 0.088);
      } else {
        S(INK, 0.012, m + 0.16, y + 0.07, m + 0.158, y + 0.1);
        S(INK, 0.013, m + 0.158, y + 0.1, m + 0.128, y + 0.142, m + 0.098, y + 0.105);
        S(INK, 0.013, m + 0.158, y + 0.1, m + 0.184, y + 0.138, m + 0.21, y + 0.102);
      }
    },
  },
  {
    id: 'dachshund',
    by: 'herds',
    need: 6,
    lie: [0.007, 0.9, -0.24],
    neck: 0.03,
    name: 'Dachshund',
    head: [0.36, -0.03],
    size: 66,
    says: ['yap', 'pup', 'yipyip', 'grumble'],
    leg: ['#c47a3f', '#c47a3f'],
    short: 0.11,
    hips: [-0.31, 0.15],
    gait: { beat: [0, H, H / 2, H * 1.5], reach: 0.34, lift: 0.035, quick: 1.6, hop: 0.012, rock: 0.02 },
    draw({ tilt, tail, B, S, eye, collar, tag, layer, wag, nod }) {
      const coat = '#8d4a28',
        tan = '#d18a4c';
      tail(-0.38, 0.12, () => {
        S(coat, 0.055, -0.38, 0.12, -0.5, 0.06 + wag * 0.3, -0.55, -0.05 + wag * 0.4);
      });
      B(-0.05, 0.155, 0.4, 0.135, coat);
      B(0.21, 0.16, 0.13, 0.12, tan);
      S(coat, 0.23, 0.2, 0.12, 0.27, 0.02);
      collar('#2fae7a', 0.05, [0.125, 0.045, 0.19, 0.135, 0.325, 0.14], [0.245, 0, 0.25, 0.11, 0.322, 0.182]);
      tag('#ffd034', 0.028, [0.285, 0.172], [0.292, 0.15]);
      layer();
      tilt(0.31, -0.05);
      const x = 0.31,
        y = -0.05 + nod;
      B(x, y, 0.155, 0.145, coat);
      B(x + 0.14, y + 0.05, 0.125, 0.062, coat, 0.12);
      B(x + 0.13, y + 0.078, 0.115, 0.045, tan, 0.12);
      B(x + 0.045, y - 0.085, 0.025, 0.017, tan, -0.15);
      eye(x + 0.045, y - 0.008, 0.042);
      B(x + 0.255, y + 0.055, 0.034, 0.028, INK);
      S('#5f2f1a', 0.014, x + 0.22, y + 0.088, x + 0.16, y + 0.145, x + 0.075, y + 0.068);
      B(x - 0.08, y + 0.035, 0.064, 0.112, '#5f2f1a', 0.18);
    },
  },
  {
    id: 'golden',
    by: 'herds',
    need: 10,
    thigh: '#efb457',
    lie: [0.15, 1.1, -0.24],
    neck: 0.06,
    joy: true,
    name: 'Golden retriever',
    head: [0.28, -0.15],
    size: 90,
    says: ['woof', 'arf', 'ruff', 'boof', 'boofboof'],
    leg: ['#e0a04a', '#e0a04a'],
    hips: [-0.21, 0.12],
    gait: { beat: [0, 0.8, H, H + 0.8], reach: 0.34, lift: 0.06, quick: 0.8, hop: 0.05, rock: 0.045 },
    draw({ tilt, tail, B, S, eye, cheek, collar, tag, wag, nod }) {
      const coat = '#efb457',
        light = '#fbdc9f';
      tail(-0.3, 0.02, () => {
        S(coat, 0.12, -0.3, 0.02, -0.44, 0.02 + wag * 0.3, -0.54, -0.1 + wag * 0.4);
        S(light, 0.06, -0.36, 0.06, -0.47, 0.05 + wag * 0.3, -0.55, -0.06 + wag * 0.4);
      });
      B(-0.05, 0.035, 0.32, 0.175, coat, -0.05);
      for (const i of [0, 1, 2, 3]) B(-0.24 + i * 0.1, 0.165, 0.06, 0.045, light);
      B(-0.05, 0.06, 0.3, 0.13, coat);
      B(0.17, 0.07, 0.125, 0.16, light);
      S(coat, 0.22, 0.13, 0.02, 0.22, -0.12);
      collar('#ff6b57', 0.05, [0.09, -0.06, 0.17, 0.015, 0.29, 0.02], [0.215, -0.11, 0.2, 0.04, 0.268, 0.128]);
      tag('#fff', 0.03, [0.24, 0.06], [0.236, 0.08]);
      tilt(0.25, -0.18);
      const x = 0.25,
        y = -0.18 + nod;
      B(x, y, 0.185, 0.17, coat);
      B(x + 0.12, y + 0.055, 0.125, 0.085, light);
      eye(x + 0.055, y - 0.027, 0.036);
      cheek(x + 0.025, y + 0.065);
      B(x + 0.225, y + 0.02, 0.036, 0.028, INK);
      S('#8a4f1c', 0.016, x + 0.205, y + 0.075, x + 0.15, y + 0.15, x + 0.075, y + 0.07);
      B(x - 0.115, y + 0.025, 0.068, 0.13, '#cf8431', 0.22);
    },
  },
  {
    id: 'maltese',
    by: 'herds',
    need: 3,
    lie: [0.107, 1.1, -0.24, -1.75],
    name: 'Maltese',
    head: [0.23, -0.15],
    size: 56,
    says: ['tiny', 'happy', 'squeak', 'chatter'],
    leg: ['#e3e7f1', '#e3e7f1'],
    short: 0.17,
    hips: [-0.18, 0.1],
    gait: { beat: [0, H, H, 0], reach: 0.26, lift: 0.05, quick: 1.4, hop: 0.075, rock: 0 },
    draw({ tilt, tail, B, P, S, eye, cheek, layer, wag, nod }) {
      const coat = '#ffffff',
        shade = '#dde2ee';
      tail(-0.24, 0.02, () => {
        S(coat, 0.13, -0.24, 0.02, -0.38, -0.16 + wag * 0.3, -0.26, -0.2 + wag * 0.3);
      });
      B(-0.03, 0.08, 0.29, 0.17, coat);
      for (const i of [-3, -2, -1, 0, 1, 2]) B(-0.01 + i * 0.085, 0.215, 0.05, 0.06, shade);
      for (const i of [-3, -2, -1, 0, 1, 2]) B(-0.01 + i * 0.085, 0.185, 0.055, 0.065, coat);
      B(0.16, 0.08, 0.13, 0.16, coat);
      layer();
      tilt(0.22, -0.13);
      const x = 0.22,
        y = -0.13 + nod;
      B(x + 0.01, y - 0.17, 0.05, 0.075, coat, -0.25);
      B(x, y, 0.185, 0.17, coat);
      B(x + 0.11, y + 0.06, 0.1, 0.075, coat);
      eye(x + 0.05, y - 0.015, 0.038);
      cheek(x + 0.02, y + 0.07);
      B(x + 0.165, y + 0.025, 0.034, 0.027, INK);
      B(x + 0.13, y + 0.088, 0.02, 0.025, '#a8455c');
      B(x - 0.12, y + 0.06, 0.07, 0.15, shade, 0.18);
      P('#ff6fa0', [x + 0.01, y - 0.14], [x - 0.075, y - 0.19], [x - 0.065, y - 0.09]);
      P('#ff6fa0', [x + 0.01, y - 0.14], [x + 0.095, y - 0.19], [x + 0.085, y - 0.09]);
      B(x + 0.01, y - 0.14, 0.022, 0.022, '#e0487f');
    },
  },
];
/** The dog the player chose, or nothing while they take turns. */
export const dogChosen = () => DOGS.find(d => d.id === store.get('localStorage', 'pib-dog', null) && unlocked(d));
export const chooseDog = id => store.set('localStorage', 'pib-dog', id);
/** The dog on duty: the chosen one, or Ruby on a first visit and then the next unlocked one each new day. */
export function dogToday(seed) {
  const mine = dogChosen();
  if (mine) return mine;
  const was = store.get('sessionStorage', 'pib-dog', null);
  if (was?.seed === seed && DOGS[was.i] && unlocked(DOGS[was.i])) return DOGS[was.i];
  let i = was ? was.i : 0;
  do i = (i + 1) % DOGS.length;
  while (!unlocked(DOGS[i]));
  store.set('sessionStorage', 'pib-dog', { seed, i });
  return DOGS[i];
}
/** A round picture of the dog's face, `size` pixels across. */
export const dogFace = (dog, size, dark) =>
  facePicture(size, '#a5dc8f', size * 3.4, dog.head, c => drawDog(c, { ...dog, open: 1, mood: 'run' }, 0.2, size * 3.4, 0), dark);
export const TRICKS = ['jump', 'stand', 'spin', 'roll', 'sit'];
/** A trick from start (`k` = 0) to end (1), with the ground at y = 0. */
export function drawTrick(c, dog, trick, k, t, L) {
  const e = smooth(0, 0.2, k) * smooth(1, 0.8, k),
    tall = dog.short ?? 0.26,
    [back, front] = dog.hips,
    hip = 0.32 - tall,
    pose = { hind: 0, front: 0, tuck: 1, apart: 0, head: 0, tail: 0 };
  const about = (x, a) => {
    c.translate(L * x, L * hip);
    c.rotate(a);
    c.translate(-L * x, -L * hip);
  };
  let up = 0,
    face = 1;
  if (trick === 'jump') up = Math.abs(Math.sin(k * TAU)) * 0.5;
  if (trick === 'spin') {
    up = Math.abs(Math.sin(smooth(0, 1, k) * TAU * 2)) * 0.1;
    face = Math.cos(smooth(0, 1, k) * TAU * 2);
  }
  c.fillStyle = `rgba(13,55,66,${0.16 - up * 0.16})`;
  oval(c, 0, 0, L * (0.36 - up * 0.25), L * (0.05 - up * 0.03));
  c.save();
  c.translate(0, -L * up);
  if (trick === 'jump') {
    const land = k > 0 && k < 1 ? smooth(0.14, 0, up) * 0.13 : 0;
    c.scale(1 + land * 0.7, 1 - land);
    pose.hind = up * 1.5;
    pose.front = -up * 1.7;
    pose.head = -up * 0.3;
  }
  c.translate(0, -L * 0.36);
  if (trick === 'stand') {
    const a = e * 0.95;
    about(back, -a);
    pose.hind = a;
    pose.front = e * -0.55;
    pose.apart = e * 0.2;
    pose.head = a * 0.75;
    pose.tail = a * 0.8;
  }
  if (trick === 'sit') {
    const span = front - back,
      drop = Math.min(0.55, (tall * (dog.thigh ? 0.62 : 0.7)) / span),
      a = e * Math.asin(drop);
    about(front, -a);
    pose.hind = pose.front = a;
    pose.tuck = 1 - (span * Math.sin(a)) / (tall + 0.04);
    pose.sat = e;
    pose.head = a * 0.7 + Math.sin(t * 2.4) * 0.07 * e;
    pose.tail = a;
  }
  if (trick === 'roll') {
    const over = Math.cos(Math.PI * e);
    c.translate(0, L * (0.36 - dog.lie[0]) * e);
    c.rotate((dog.lie[2] + Math.sin(t * 7) * 0.025) * e);
    c.scale(1, turned(over));
    pose.hind = e * (0.2 + Math.sin(t * 9) * 0.4);
    pose.front = e * (-0.2 - Math.sin(t * 9 + 1) * 0.4);
    pose.apart = -e * Math.sin(t * 9) * 0.5;
    pose.tuck = 1 - e * 0.15;
    pose.over = e;
    pose.head = e * dog.lie[1];
    pose.tail = e * (dog.lie[3] ?? -1.1);
  }
  puffy(c, L, (p, layer) => shape(p, { ...dog, pose, mood: 'run' }, t, L, 0, face, 0, layer), { box: [-0.8, -0.7, 0.8, 0.6] });
  c.restore();
}
/** `face` runs from -1 (left) to 1 (right), and `run` from standing to flat out. */
export function drawDog(c, dog, t, L, run, face = 1, step = 0) {
  puffy(c, L, (p, layer) => shape(p, dog, t, L, run, face, step, layer), { box: [-0.7, -0.58, 0.7, 0.45] });
}
const oval = (c, x, y, rx, ry, rot = 0) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.fill();
};
const turned = face => (Math.abs(face) < 0.16 ? 0.16 * (Math.sign(face) || 1) : face);
/* Four legs, with the far pair a little higher up and in shade. Returns how far the head nods. */
function walk(c, dog, L, run, step, layer) {
  const { beat, reach, lift, quick, hop, rock } = dog.gait,
    pose = dog.pose,
    at = step * quick,
    tall = dog.short ?? 0.26,
    wide = 0.1;
  c.translate(0, -Math.abs(Math.cos(at)) * run * L * hop);
  c.rotate(Math.sin(at) * run * rock);
  for (const far of [1, 0]) {
    for (const front of [0, 1]) {
      const a = at + beat[front * 2 + far],
        down = (tall + 0.04 - far * 0.022 - Math.max(0, Math.cos(a)) * run * lift) * ((!front && pose?.tuck) || 1),
        bar = (y, h, col) => {
          c.fillStyle = col;
          c.beginPath();
          c.roundRect((-L * wide) / 2, L * y, L * wide, L * h, L * Math.min(wide, h) * 0.45);
          c.fill();
        };
      c.save();
      c.translate(L * (dog.hips[front] + far * 0.085), L * (0.32 - tall));
      c.rotate(-Math.sin(a) * run * reach + (pose ? (front ? pose.front : pose.hind) + (far ? pose.apart : 0) : 0));
      bar(0, down, dog.leg[front]);
      if (far) bar(0, down, 'rgba(40,30,72,.34)');
      if (dog.paw) bar(down - 0.075, 0.075, far ? '#b4afc2' : dog.paw);
      c.restore();
    }
    layer();
  }
  return Math.sin(at) * run * 0.015;
}
/* A sitting dog's folded hind legs: a round thigh with the paw flat on the ground in front of it. */
function haunch(c, dog, L) {
  const { sat, hind, tuck } = dog.pose,
    tall = dog.short ?? 0.26,
    down = (tall + 0.04) * tuck,
    k = Math.max(0.72, tall / 0.26);
  c.save();
  c.globalAlpha = smooth(0.35, 0.9, sat);
  c.translate(L * dog.hips[0], L * (0.32 - tall));
  c.rotate(hind);
  const foot = (x, y, shade) => {
    for (const col of [dog.paw ?? dog.leg[0], shade]) {
      c.fillStyle = col;
      c.beginPath();
      c.roundRect(L * x, L * (y - 0.068 * k), L * 0.23 * k, L * 0.068 * k, L * 0.034 * k);
      c.fill();
    }
  };
  foot(0.05 * k, down - 0.018, 'rgba(40,30,72,.3)');
  foot(-0.02 * k, down, 'transparent');
  const thigh = (x, col) => {
    c.fillStyle = col;
    oval(c, L * (x + 0.015) * k, L * (down - 0.115 * k), L * 0.135 * k, L * 0.098 * k, -0.55);
  };
  thigh(0.009, 'rgba(30,22,60,.13)');
  thigh(0, dog.thigh);
  c.restore();
}
/** How open the eyes are, from 0 to 1: a quick blink every few seconds. */
function lids(dog) {
  const at = (performance.now() / 1000 + dog.size) % 3.8,
    long = dog.joy ? 1.3 : 0.3,
    edge = 0.11;
  return at > long ? 1 : clamp(Math.max(edge - at, at - long + edge) / edge);
}
function shape(c, dog, t, L, run, face, step, layer) {
  const open = dog.open ?? lids(dog);
  const B = (x, y, rx, ry, col, rot = 0) => {
    c.fillStyle = col;
    oval(c, L * x, L * y, L * rx, L * ry, rot);
  };
  c.save();
  c.scale(turned(face), 1);
  const nod = walk(c, dog, L, run, step, layer);
  const mood = dog.mood ?? (run > 0.3 ? 'run' : (performance.now() / 1000) % 9 > 6 ? 'play' : 'rest');
  const over = dog.pose?.over ?? 0,
    ease = (stand, lie) => stand.map((v, i) => lerp(v, lie[i], over));
  const pen = {
    B,
    layer,
    wag: Math.sin(t * 10) * 0.16,
    nod,
    mood,
    right: face > 0,
    tail(x, y, paint) {
      c.save();
      c.translate(L * x, L * y);
      c.rotate(dog.pose?.tail ?? 0);
      c.translate(-L * x, -L * y);
      paint();
      c.restore();
    },
    /* Turns everything drawn after it, which is the head, about the neck; `k` makes it smaller. */
    tilt(x, y, k = 1) {
      c.translate(L * (x - 0.05 + over * (dog.neck ?? 0)), L * (y + 0.12));
      c.rotate(dog.pose?.head ?? 0);
      c.scale(k, k);
      c.translate(-L * (x - 0.05), -L * (y + 0.12));
    },
    P: (col, ...pts) => {
      c.fillStyle = c.strokeStyle = col;
      c.lineWidth = L * 0.03;
      c.lineJoin = 'round';
      c.beginPath();
      for (const [x, y] of pts) c.lineTo(L * x, L * y);
      c.closePath();
      c.fill();
      c.stroke();
    },
    S: (col, w, ...p) => {
      c.strokeStyle = col;
      c.lineWidth = L * w;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(L * p[0], L * p[1]);
      if (p.length > 4) c.quadraticCurveTo(L * p[2], L * p[3], L * p[4], L * p[5]);
      else c.lineTo(L * p[2], L * p[3]);
      c.stroke();
    },
    /* Collars and their tags have a second place, for a dog on its back: there the head no longer hangs over the front of the neck. */
    collar: (col, w, stand, lie) => pen.S(col, w, ...ease(stand, lie)),
    tag: (col, r, stand, lie) => B(...ease(stand, lie), r, r, col),
    /* A tail like a brush: it follows the curve a, b, c to a point, with tufts along its lower edge. */
    plume(col, [ax, ay], [bx, by], [cx, cy], size, tuft, end) {
      const part = (from, col) => {
        const low = [],
          high = [];
        for (let i = Math.round(from * 40); i <= 40; i++) {
          const k = i / 40,
            u = 1 - k,
            dx = 2 * u * (bx - ax) + 2 * k * (cx - bx),
            dy = 2 * u * (by - ay) + 2 * k * (cy - by),
            d = Math.hypot(dx, dy),
            x = u * u * ax + 2 * u * k * bx + k * k * cx,
            y = u * u * ay + 2 * u * k * by + k * k * cy;
          const wide = size * Math.sin(H * (0.22 + 0.78 * k)),
            out = wide + (k > 0.3 && k < 0.96 ? ((k * 4.5) % 1) * tuft : 0);
          low.push([x + (dy / d) * out, y - (dx / d) * out]);
          high.unshift([x - (dy / d) * wide, y + (dx / d) * wide]);
        }
        this.P(col, ...low, ...high);
      };
      part(0, col);
      if (end) part(0.7, end);
    },
    eye(x, y, r, iris) {
      if (open < 0.2) {
        const up = dog.joy ? -1 : 0.7;
        this.S(dog.lash ?? INK, 0.018, x - r, y - up * r * 0.2, x, y + up * r * 1.3, x + r, y - up * r * 0.2);
        return;
      }
      const tall = r * 1.12 * open;
      if (iris) {
        B(x, y, r, tall, iris);
        B(x, y, r * 0.63, tall * 0.67, INK);
      } else B(x, y, r, tall, INK);
      B(x + r * 0.3, y - tall * 0.34, r * 0.3, r * 0.3 * open, '#fff');
    },
    cheek: (x, y) => B(x, y, 0.034, 0.022, 'rgba(255,120,130,.5)'),
  };
  pen.eye = pen.eye.bind(pen);
  pen.plume = pen.plume.bind(pen);
  c.save();
  dog.draw(pen);
  c.restore();
  if (dog.pose?.sat && dog.thigh) haunch(c, dog, L);
  c.restore();
}
