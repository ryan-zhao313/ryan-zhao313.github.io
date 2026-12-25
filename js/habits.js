import { TAU, clamp, smooth, angleTo } from './math.js';

/* What a kind of fish does now and then as it swims. `time` is how long it lasts and `rest` how long between, in seconds.
   `step` gets `k` from 0 to 1, and can give back a speed, a heading to turn to (`want`), a steady `turn`, and a look:
   `tilt` nose down, `size`, `flair` for open fins and `z` for height above the water. */
const ahead = a => (Math.cos(a) < 0 ? Math.PI : 0);
const near = (f, list, far) =>
  list
    .filter(o => o !== f && Math.hypot(o.x - f.x, o.y - f.y) < far)
    .sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
/** Swims up to a neighbour. Once there, `meet` runs. */
const call = (pick, meet) => ({
  time: 5,
  rest: [14, 29],
  ready: (f, lake) =>
    (f.pal = near(
      f,
      lake.fish.filter(o => pick(o) && !o.sp.visits && !o.act && o !== lake.guest),
      300,
    )),
  step(f, k, dt, lake) {
    const o = f.pal,
      d = Math.hypot(o.x - f.x, o.y - f.y) - (f.L + o.L) * 0.5;
    if (!lake.fish.includes(o) || o === lake.guest) return { over: true };
    const want = Math.atan2(o.y - f.y, o.x - f.x);
    if (!f.met && d > 20) return { want, speed: 75 };
    f.met ??= f.act.t;
    return meet(f, o, f.act.t - f.met, want, lake);
  },
});

export const HABITS = {
  /* Runs up, leaves the water, glides on open fins and drops back in. */
  daytrip: {
    time: 1.7,
    rest: [9, 20],
    ready(f, lake) {
      if (Math.abs(Math.cos(f.a)) < 0.6) return false;
      f.leap = lake.w.small ? 130 : 190;
      return [0.3, 0.6, 0.9, 1.15].every(k => lake.open(f.x + Math.cos(f.a) * f.leap * k, f.y + Math.sin(f.a) * f.leap * k, f.L));
    },
    step(f, k, dt, lake) {
      if (k < 0.12) return { speed: 190, look: { flair: 0.2 } };
      const j = (k - 0.12) / 0.88,
        up = Math.sin(j * Math.PI) ** 0.75;
      if (!f.look.z) lake.splash(f, 1);
      return {
        air: true,
        speed: f.leap / (1.7 * 0.88),
        look: {
          z: Math.max(0.1, up * 62),
          tilt: -Math.cos(j * Math.PI) * 0.5,
          flair: smooth(0, 0.2, j) * (1 - smooth(0.85, 1, j)),
        },
      };
    },
    end: (f, lake) => lake.splash(f, 1.2),
  },
  /* One long dash. */
  engarde: {
    time: 1.3,
    rest: [11, 22],
    ready: (f, lake) =>
      [0.6, 1, 1.4].every(k =>
        lake.open(f.x + Math.cos(f.a) * (f.L * 0.4 + 150 * k), f.y + Math.sin(f.a) * (f.L * 0.4 + 150 * k), 20),
      ),
    step(f, k, dt, lake) {
      if (k > 0.2 && k < 0.7 && Math.random() < dt * 22) lake.bubble(f, 1, -0.4);
      return { want: f.a, speed: k < 0.2 ? 6 : k < 0.7 ? 270 : 40 };
    },
  },
  /* Rolls over and plays dead, then hurries off. */
  faint: {
    time: 3.4,
    rest: [14, 29],
    step(f, k) {
      const over = smooth(0, 0.12, k) * (1 - smooth(0.74, 0.84, k));
      return { speed: k > 0.84 ? 130 : 2, look: { tilt: over * (2.75 + Math.sin(f.act.t * 2.2) * 0.12) } };
    },
  },
  /* Creeps up behind somebody, gives a nip, and looks the other way. */
  halo: call(
    o => o.L < 120,
    (f, o, t, want, lake) => {
      if (!f.nipped) {
        f.nipped = true;
        o.fright = 0.8;
        o.flee = want;
        lake.bubble(o, 5);
      }
      return { want: want + Math.PI, speed: 22, over: t > 1.6 };
    },
  ),
  /* Says something in bubbles, then goes. */
  smalltalk: call(
    o => o.L < 150,
    (f, o, t, want, lake) => {
      if (Math.floor(t * 2.2) !== f.said) {
        f.said = Math.floor(t * 2.2);
        lake.bubble(f.said % 2 ? o : f, 2, 0.5);
      }
      return t < 2 ? { want, speed: 0 } : { want: want + Math.PI, speed: 90, over: t > 3 };
    },
  ),
  /* Goes round in a ring, and then does it again. */
  parrot: {
    time: 2.6,
    rest: [14, 27],
    ready: (f, lake) =>
      (f.way = [1, -1].find(s => lake.open(f.x - Math.sin(f.a) * 60 * s, f.y + Math.cos(f.a) * 60 * s, f.L * 1.2))),
    step(f, k, dt, lake) {
      if (Math.random() < dt * 5) lake.bubble(f, 1, -0.4);
      return { turn: (f.way * TAU * 2) / 2.6, speed: 150 };
    },
  },
  /* Goes to the nearest lily pad and waits beside it. */
  question: {
    time: 11,
    rest: [11, 22],
    ready: (f, lake) => (f.pal = near(f, lake.pads, 360)),
    step(f) {
      const d = Math.hypot(f.pal.x - f.x, f.pal.y - f.y) - f.pal.r - f.L * 0.42;
      return d > 6 ? { want: Math.atan2(f.pal.y - f.y, f.pal.x - f.x), speed: 42 } : { want: ahead(f.a), speed: 0 };
    },
  },
  /* Takes a very big breath, and lets it go. */
  puff: {
    time: 3,
    rest: [13, 25],
    step(f, k, dt, lake) {
      if (k > 0.72 && Math.random() < dt * 14) lake.bubble(f, 1, 0.45);
      return { speed: 4, look: { size: 1 + 0.4 * smooth(0, 0.4, k) * (1 - smooth(0.72, 1, k)) } };
    },
  },
  /* Leaves a blot behind and shoots away. */
  inkwell: {
    time: 1.3,
    rest: [14, 27],
    step(f, k, dt, lake) {
      if (!f.inked) lake.ink(f);
      f.inked = true;
      return { speed: k < 0.5 ? 190 : 50, look: { size: 1 - 0.1 * Math.sin(k * Math.PI) } };
    },
  },
  /* Nods off where it is. */
  pyjama: {
    time: 6,
    rest: [13, 25],
    step: (f, k) => ({
      want: ahead(f.a),
      speed: 0,
      asleep: k > 0.12 && k < 0.92,
      look: { tilt: 0.16 * smooth(0, 0.2, k) * (1 - smooth(0.9, 1, k)) },
    }),
  },
};
const REST = { tilt: 0, size: 1, flair: 0, z: 0 },
  wait = h => h.rest[0] + Math.random() * (h.rest[1] - h.rest[0]);

/** Starts, runs and ends a fish's habit, and eases its look along. Gives back how it moves meanwhile, if it is busy. */
export function habit(f, dt, lake) {
  const h = HABITS[f.sp.id];
  f.look ??= { ...REST };
  let move;
  if (h && f !== lake.guest) {
    f.idle ??= wait(h) * Math.random();
    if (!f.act && (f.idle -= dt) < 0) {
      if (f.fade === 1 && !(f.gaze > 0) && !(f.fright > 0) && f.wary <= 0 && (!h.ready || h.ready(f, lake))) f.act = { t: 0 };
      else f.idle = 0.5;
    }
    if (f.act) {
      f.act.t += dt;
      move = h.step(f, clamp(f.act.t / h.time), dt, lake);
      if (f.act.t >= h.time || move.over) {
        h.end?.(f, lake);
        stop(f);
        f.idle = wait(h);
        move = undefined;
      }
    }
  } else if (f.act) stop(f);
  const to = { ...REST, ...move?.look };
  for (const n in REST) f.look[n] += (to[n] - f.look[n]) * (n === 'z' ? 1 : Math.min(1, dt * 12));
  return move;
}
export function stop(f) {
  f.dozing = false;
  f.act = f.met = f.nipped = f.said = f.inked = f.pal = undefined;
  if (f.look) f.look.z = 0;
}

/* The friends a sardine brings: where each one likes to swim, in lengths behind it and to its side. */
const PLACES = [
  [-0.75, -0.55],
  [-0.95, 0.5],
  [-1.65, -0.15],
  [-1.8, 0.75],
];
export function follow(f, dt, lake) {
  const c = Math.cos(f.a),
    s = Math.sin(f.a);
  f.pals ??= PLACES.map(([x, y]) => ({
    x: f.x + (c * x - s * y) * f.L,
    y: f.y + (s * x + c * y) * f.L,
    a: f.a,
    t: Math.random() * 9,
  }));
  f.pals.forEach((p, i) => {
    const [x, y] = PLACES[i],
      sway = Math.sin(f.t * 1.3 + i * 2) * 0.12;
    let tx = f.x + (c * x - s * (y + sway)) * f.L,
      ty = f.y + (s * x + c * (y + sway)) * f.L;
    if (!lake.open(tx, ty, 0)) {
      tx = f.x + c * x * f.L * 0.8;
      ty = f.y + s * x * f.L * 0.8;
    }
    const k = Math.min(1, dt * 2.6),
      vx = (tx - p.x) * k,
      vy = (ty - p.y) * k;
    p.x += vx;
    p.y += vy;
    p.t += dt;
    p.sp = f.sp;
    p.a += angleTo(p.a, Math.hypot(vx, vy) > dt * 8 ? Math.atan2(vy, vx) : f.a) * Math.min(1, dt * 5);
    lake.upright(p, dt);
  });
}
