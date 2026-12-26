import { stage, Tap, clamp, lerp, angleTo, TAU, sound, book, rng, smooth, calm, newDay, signal } from './core.js';
import {
  HERD,
  drawBeast,
  DOGS,
  TRICKS,
  drawDog,
  drawTrick,
  dogToday,
  dogChosen,
  chooseDog,
  dogFace,
  pace,
  LANDED,
  lift,
  snore,
} from './creatures.js';
import { buildPicker } from './picker.js';
import { contact, dim, drawTuft } from './scenery.js';
import { openCard, showNew } from './card.js';
import { startCount, unlocked, progress, earn } from './unlocks.js';
import { iphone } from './haptics.js';
import { store } from './math.js';

const dog = { x: 0, y: 0, v: 0, t: 0, step: 0, side: 1, face: 1 },
  pen = { x: 0, y: 0, r: 134, gate: 0, half: 0.5 };
let herd = [],
  fences = [],
  rails = [],
  hold = 0,
  rested = { x: 0, y: 0 },
  charge = 0,
  news = [],
  home = 0,
  stones = [],
  flowers = [],
  tufts = [],
  barks = [],
  dusk = 0,
  total = 8,
  rest = 0,
  breed;

const buildWall = w => {
  const r = rng(w.day.seed * 5),
    n = Math.round(pen.r * 0.22);
  stones = Array.from({ length: n + 1 }, (_, i) => {
    const a = pen.gate + pen.half + ((TAU - pen.half * 2) * i) / n;
    return { stone: true, x: pen.x + Math.cos(a) * pen.r, y: pen.y + Math.sin(a) * pen.r, r: r.range(15, 18.5), k: r.int(0, 1) };
  });
  return r;
};
/** Where each one stands once it is in: furthest from the gate first, so nobody blocks the way. */
const slot = i => {
  if (i === 0) return { x: 0, y: 14 };
  const n = total - 1,
    k = Math.ceil((i - 1) / 2) * (i % 2 ? 1 : -1),
    a = pen.gate + Math.PI + (k * TAU) / (n + 0.4),
    r = pen.r - 60;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r + 14 };
};
/** How big an animal is drawn. The small ones gain the most, or the bigger dogs dwarf them. */
const sizeOf = o => 22 + o.sp.len * 1.35;
/** How far from the wall one must stand so its body, drawn upwards from its feet, stays off the stones. */
const clearOf = (o, nx, ny) => Math.abs(nx) * (sizeOf(o) * 0.4 + 17) + (ny > 0 ? ny * (sizeOf(o) * 0.69 + 6) : -ny * 36);
/** Frogs cover the same ground as the others, but in long hops with a rest between. `owe` is how far it has jumped ahead of its walking speed. */
function hop(o, dt) {
  const v = Math.hypot(o.vx, o.vy),
    left = o.home ? Math.hypot(o.gx - o.x, o.gy - o.y) : 999,
    time = 0.57;
  o.owe = Math.min(0, (o.owe ?? 0) + v * dt);
  if (o.leap === undefined) {
    if (o.owe < 0 || v < 8 || left < 14) return;
    o.leap = 0;
    o.reach = Math.min(left, clamp(v * 1.1, 55, 115));
    if (!o.home && nearFence(o.x + (o.vx / v) * 45, o.y + (o.vy / v) * 45)?.d < 45) o.reach = 125;
    o.owe = -o.reach;
    if (Math.random() < 0.2) sound.fx('voice', 'frog');
  }
  o.leap += dt / time;
  if (o.leap < 1) {
    const k = ((o.reach / time) * dt) / Math.max(v, 8);
    o.x += o.vx * k;
    o.y += o.vy * k;
  } else if (o.leap > LANDED) o.leap = undefined;
}
/** Where the fence is nearest to a spot: which way is out, which way runs along it to the closer end, and how far off it is. */
function nearFence(x, y) {
  let best = null;
  for (const h of fences) {
    const ux = Math.cos(h.a),
      uy = Math.sin(h.a),
      along = (x - h.x) * ux + (y - h.y) * uy,
      k = clamp(along, -h.half, h.half),
      dx = x - h.x - ux * k,
      dy = y - h.y - uy * k,
      d = Math.hypot(dx, dy),
      s = along < 0 ? -1 : 1;
    if (!best || d < best.d)
      best = d > 0.01 ? { d, nx: dx / d, ny: dy / d, ex: ux * s, ey: uy * s } : { d, nx: -uy, ny: ux, ex: ux * s, ey: uy * s };
  }
  return best;
}
const THICK = 8;
/** Two rails and a post every so often, low and open so whoever is behind it can still be seen. One going up the screen is drawn a post at a time, so animals can stand between. */
function drawFence(c, { rail, x, y }, shade) {
  const bar = (col, px, py, w, h) => {
      c.fillStyle = col;
      c.beginPath();
      c.roundRect(px, py, w, h, Math.min(w, h) / 2);
      c.fill();
    },
    across = typeof rail === 'number',
    posts = across ? Array.from({ length: rail / 15 + 1 }, (_, i) => x - rail + i * 30) : [x];
  c.fillStyle = shade;
  c.beginPath();
  if (across) c.ellipse(x + 3, y + 1, rail + 7, 5, 0, 0, TAU);
  else c.ellipse(x + 3, y + 1, 8, 5, 0, 0, TAU);
  c.fill();
  if (across)
    for (const h of [20, 10]) {
      bar('#cfa676', x - rail - 5, y - h + 1.5, rail * 2 + 10, 5);
      bar('#f0d0a0', x - rail - 5, y - h, rail * 2 + 10, 4.5);
    }
  else if (rail === 'on') {
    bar('#b98d5c', x - 2, y - 13, 5, 30);
    bar('#dcb380', x - 3, y - 13, 4.5, 30);
  }
  const tall = across ? 27 : 20;
  for (const p of posts) {
    bar('#cfa676', p - 4, y - tall, 9, tall + 2);
    bar('#ffe6bd', p - 4.5, y - tall, 7.5, tall + 1);
  }
}
/** The pieces each fence is drawn in. */
const cutRails = () => {
  rails = fences.flatMap(h =>
    h.a
      ? Array.from({ length: h.half / 15 + 1 }, (_, i) => ({
          rail: i < h.half / 15 ? 'on' : 'end',
          x: h.x,
          y: h.y - h.half + i * 30,
        }))
      : [{ rail: h.half, x: h.x, y: h.y }],
  );
};
/** Open grass, away from the pond, the pen and the fences. */
const onGrass = (w, x, y) => w.landAt(x, y) > 0.17 && Math.hypot(x - pen.x, y - pen.y) > pen.r + 20 && !(nearFence(x, y)?.d < 26);
/** None on some days, up to three on others, always with room to walk round. */
function plantFences(w) {
  const r = rng(w.day.seed * 97),
    many = w.small ? r.int(0, 1) : r.pick([0, 0, 1, 2, 2, 3, 3]);
  fences = [];
  for (let i = 0; i < 400 && fences.length < many; i++) {
    const h = {
        x: r.range(0.16, 0.84) * w.W,
        y: r.range(0.24, 0.82) * w.floor,
        a: r.pick([0, Math.PI / 2]),
        half: w.small ? 30 : r.pick([30, 45]),
      },
      ux = Math.cos(h.a),
      uy = Math.sin(h.a);
    const clear = [-1, 0, 1].every(k => {
      const x = h.x + ux * h.half * k,
        y = h.y + uy * h.half * k,
        px = x - pen.x,
        py = y - pen.y,
        far = Math.hypot(px, py),
        by = nearFence(x, y);
      const side = w.tall ? 105 : 150;
      return (
        x > side &&
        x < w.W - side &&
        y > 190 &&
        y < w.floor - 80 &&
        far > pen.r + (Math.abs(angleTo(Math.atan2(py, px), pen.gate)) < 0.75 ? (w.tall ? 150 : 210) : 115) &&
        Math.hypot(x - w.W / 2, y - w.floor / 2) > (w.tall ? 45 : 80) &&
        (!by || by.d > 170) &&
        [
          [60, 0],
          [-60, 0],
          [0, 60],
          [0, -60],
        ].every(([dx, dy]) => w.landAt(x + dx, y + dy) > 0.16)
      );
    });
    if (clear) fences.push(h);
  }
  cutRails();
}
/** The wall, and the flowers and grass around it. */
function scatter(w) {
  const r = buildWall(w);
  flowers = Array.from({ length: 26 }, () => ({
    x: r() * w.W,
    y: r() * w.H,
    s: r.range(4, 6),
    c: r.pick(['#ffffff', '#ffe066', '#ff9db5']),
  })).filter(f => onGrass(w, f.x, f.y));
  tufts = Array.from({ length: 34 }, () => ({ x: r() * w.W, y: r() * w.H, s: r.range(9, 14) })).filter(f => onGrass(w, f.x, f.y));
}
/** What each one does when a bark reaches it: the pose, how long it lasts, and how much faster it runs meanwhile. No speed means it stays put. */
const ACTS = {
  mayor: ['stomp', 0.9],
  gerald: ['honk', 0.85],
  sprint: ['hide', 1.2],
  nope: ['spring', 0.6, 1.5],
  cloud: ['puff', 0.8, 1],
  nap: ['stretch', 0.8, 1],
  yuzu: ['toss', 0.9, 0.8],
  fringe: ['charge', 1.1, 1.8],
  formal: ['slide', 1.2, 1.4],
  overtime: ['loop', 0.8, 1.2],
  pincushion: ['roll', 1.3, 1.4],
  truffle: ['flutter', 1.1, 1.2],
  clover: ['spring', 0.6, 1.5],
  monday: ['tumble', 2.7],
  ember: ['rise', 2],
  peanut: ['stomp', 1],
  henrietta: ['flutter', 1.1, 1.2],
  snooze: ['doze', 1.6],
  stretch: ['crane', 1.2, 1],
};
const staying = o => o.act && !o.act.speed;
/** How far a bark carries, which is also the size of its circle. */
const reachOf = (w, power) => lerp(105, Math.min(180, w.W * 0.27), power);
/** `power` is 0 for a quick tap, which nudges whoever is close, and up to 1 for a long hold, which sends a whole group running. */
function bark(w, power) {
  const R = reachOf(w, power),
    says = () => sound.fx('bark', breed.says);
  barks.push({ x: dog.x, y: dog.y, t: 0, r: R });
  says();
  if (power > 0.6) setTimeout(says, 190);
  let woke = false,
    heard;
  for (const o of herd) {
    const x = o.x - dog.x,
      y = o.y - dog.y,
      d = Math.hypot(x, y) || 1;
    if (o.home || d > R) continue;
    if (o.asleep) {
      o.asleep = false;
      woke = true;
      w.hint(`${o.sp.name} is up. Reluctantly.`);
    }
    const a = Math.atan2(y, x) - (o.sp.contrary ? 0.8 : 0);
    o.panic = 1;
    o.flee = [Math.cos(a), Math.sin(a)];
    o.rush = Math.max(o.rush ?? 0, (power ? 0.35 + 0.65 * power * Math.sqrt(1 - d / R) : 0.3) * (o.sp.id === 'mayor' ? 0.4 : 1));
    if (o.act || o.t - (o.acted ?? -9) < 2.5) continue;
    o.acted = o.t;
    if (o.sp.id !== 'gerald' && !(heard?.d < d)) heard = { o, d };
    if (o.sp.build === 'frog') {
      const v = lerp(130, 190, power);
      o.vx = o.flee[0] * v;
      o.vy = o.flee[1] * v;
      o.leap = 0;
      o.reach = v * 0.8;
      o.owe = -v * 0.8;
    } else {
      const [kind, time, speed] = ACTS[o.sp.id];
      o.act = { kind, time, speed, t: -d / 1400 };
      if (kind === 'tumble') o.side = Math.sign(o.flee[0]) || 1;
    }
  }
  if (heard) setTimeout(() => sound.fx('voice', heard.o.sp.build ?? heard.o.sp.id), 260);
  if (woke) setTimeout(() => sound.fx('wake'), 340);
}
/** How far round a somersault is, from 0 to 1, with a moment to curl up first and to sit back down after. */
const rolled = k => 0.35 * clamp((k - 0.14) / 0.7) + 0.65 * smooth(0.14, 0.84, k);
/* How each reaction moves the drawing: `x` sideways, `z` up, `turn` round, `wide` and `tall` stretch it. `k` runs from 0 to 1, and `arc` up and back down. */
const POSES = {
  honk: (k, arc, L) => ({ z: Math.abs(Math.sin(k * TAU)) * L * 0.12 }),
  hide: () => ({ tuck: true }),
  stomp: (k, arc, L) => ({ z: Math.abs(Math.sin(k * TAU * 1.5)) * L * 0.1, turn: Math.sin(k * TAU * 1.5) * 0.09 }),
  spring: (k, arc, L, o) => ({ z: arc * L * 0.75, turn: -Math.cos(k * Math.PI) * 0.35 * arc * o.side }),
  puff: (k, arc, L) => ({ z: arc * L * 0.22, wide: 1 + arc * 0.28, tall: 1 + arc * 0.24 }),
  stretch: (k, arc) => ({ wide: 1 + arc * 0.24, tall: 1 - arc * 0.16 }),
  toss: (k, arc) => ({ toss: arc }),
  charge: (k, arc, L, o) => ({ x: k < 0.35 && !calm ? Math.sin(k * 90) * 1.8 : 0, turn: Math.min(1, arc * 2) * 0.13 * o.side }),
  slide: (k, arc, L, o) => ({ z: -Math.min(1, arc * 3) * L * 0.13, turn: Math.min(1, arc * 3) * 1.3 * o.side, still: true }),
  loop: (k, arc, L, o) => ({ x: Math.sin(k * TAU) * L * 0.5 * o.side, z: (1 - Math.cos(k * TAU)) * L * 0.4 }),
  roll: (k, arc, L, o) => ({ turn: k * TAU * 3 * o.side, tuck: true }),
  tumble: (k, arc, L, o) => ({
    turn: rolled(k) * TAU * o.side,
    tuck: smooth(0, 0.24, k) * (1 - smooth(0.76, 0.98, k)),
    still: true,
  }),
  rise: (k, arc, L, o) => {
    const up = smooth(0, 0.28, k) * (1 - smooth(0.7, 0.98, k));
    return { tuck: up, foot: -0.16 * L * up * o.side, still: true };
  },
  doze: () => ({ asleep: true }),
  crane: (k, arc) => ({ wide: 1 - arc * 0.06, tall: 1 + arc * 0.16 }),
  flutter: (k, arc, L, o) => ({ z: arc * L * 0.6 + Math.sin(o.t * 26) * 2 * arc, still: true }),
};
function pose(o, L) {
  const k = o.act ? clamp(o.act.t / o.act.time) : 0;
  return { x: 0, z: 0, turn: 0, foot: 0, wide: 1, tall: 1, ...(k && POSES[o.act.kind](k, Math.sin(k * Math.PI), L, o)) };
}
/** The dog on its own, showing off one trick after another. At night a moon behind it keeps a dark coat visible on the dark card. */
function tricks(w, dog = breed) {
  const order = rng(performance.now()).shuffle(TRICKS);
  return (c, t) => {
    const n = Math.floor(t / 3.1);
    if (w.day.time === 'night') {
      c.fillStyle = '#9db9ea';
      c.beginPath();
      c.arc(0, 4, 142, 0, TAU);
      c.fill();
    }
    c.translate(0, 126);
    drawTrick(c, dog, order[n % order.length], clamp(((t % 3.1) - 0.3) / 2.6), t, 124 + dog.size * 0.66);
  };
}

const TURNS =
  '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11a7 7 0 0 1 12.500-3.500M19 13a7 7 0 0 1-12.500 3.500M18 3.500v4.200h-4.200M6 20.500v-4.200h4.200"/></svg>';
/* The browser keeps this script after the page has gone, so let go of the faces. */
signal().addEventListener('abort', () => document.querySelectorAll('#controls canvas').forEach(k => (k.width = 0)));
const buildDogPicker = w =>
  buildPicker(document.getElementById('controls'), signal(), {
    id: 'dogs',
    title: 'Change dog',
    group: 'Dog',
    items: [...[...DOGS].sort((a, b) => (a.need ?? 0) - (b.need ?? 0)).map(d => [d.id, d.name]), ['turns', 'Take turns']],
    chosen: dogChosen()?.id ?? 'turns',
    shown: breed.id,
    picture(id, small) {
      if (id !== 'turns') {
        const dog = DOGS.find(d => d.id === id);
        return dogFace(dog, small ? 38 : 54, !unlocked(dog));
      }
      const i = document.createElement('span');
      i.innerHTML = TURNS;
      return i;
    },
    locked(id) {
      const dog = DOGS.find(d => d.id === id);
      if (!dog || unlocked(dog)) return null;
      return {
        badge: [`${progress(dog)} / ${dog.need}`],
        words: `Bring home ${dog.need === 1 ? 'a herd' : `${dog.need} herds`} to meet this dog. You have ${progress(dog)}.`,
      };
    },
    tell: words => w.hint(words),
    pick(id) {
      if (id === 'turns') {
        chooseDog(null);
        w.hint('They take turns now. A new dog each day.');
        return breed.id;
      }
      chooseDog(id);
      breed = DOGS.find(d => d.id === id);
      sound.fx('bark', breed.says);
      w.hint(
        breed.id === 'ruby' ? 'Ruby is on duty.' : `The ${breed.name.toLowerCase().replace('maltese', 'Maltese')} is on duty.`,
      );
      return breed.id;
    },
  });

/** The dog runs to the pointer, keeps off the fences and hops over whatever it must cross. */
function moveDog(w, dt) {
  const P = w.pointer;
  let tx = P.seen ? P.x : dog.x,
    ty = P.seen ? (w.tall ? clamp(P.y, 110, w.floor - 8) : P.y) : dog.y;
  const on = nearFence(tx, ty);
  if (on?.d < 48) {
    tx += on.nx * (48 - on.d);
    ty += on.ny * (48 - on.d);
  }
  const dx = tx - dog.x,
    dy = ty - dog.y,
    far = Math.hypot(dx, dy),
    want = far < 10 ? 0 : Math.min(330, far * 3.4);
  dog.v = lerp(dog.v, want, Math.min(1, dt * 6));
  if (far > 4) {
    if (Math.abs(dx) > 12) dog.side = Math.sign(dx);
    dog.x += (dx / far) * Math.min(far, dog.v * dt);
    dog.y += (dy / far) * Math.min(far, dog.v * dt);
  }
  dog.face = lerp(dog.face, dog.side, Math.min(1, dt * 14));
  dog.t += dt * (0.3 + dog.v / 260);
  dog.step += pace(dog.v, breed.size, 15) * dt;
  const wall = Math.hypot(dog.x - pen.x, dog.y - pen.y),
    side = Math.atan2(dog.y - pen.y, dog.x - pen.x);
  const up = dog.z;
  dog.z = Math.max(
    46 * smooth(46, 10, nearFence(dog.x, dog.y)?.d ?? 99),
    Math.abs(angleTo(side, pen.gate)) < pen.half ? 0 : 46 * smooth(52, 8, Math.abs(wall - pen.r)),
  );
  if (!up && dog.z) sound.fx('hop');
  for (const o of herd) {
    const x = dog.x - o.x,
      y = dog.y - o.y,
      d = Math.hypot(x, y) || 1,
      gap = 34 + sizeOf(o) * 0.41;
    if (d < gap && !dog.z) {
      dog.x += (x / d) * (gap - d) * Math.min(1, dt * 12);
      dog.y += (y / d) * (gap - d) * Math.min(1, dt * 12);
    }
  }
}
/** Paws on grass and in the pond, and a shake on the way out. */
function dogSteps(w, dt) {
  if (dog.v > 60 && !dog.z && (dog.pace = (dog.pace ?? 0) + dt * dog.v) > 85) {
    dog.pace = 0;
    sound.fx(w.landAt(dog.x, dog.y) > 0 ? 'step' : 'paddle');
  }
  if (w.landAt(dog.x, dog.y) < 0 && dog.v > 30 && Math.random() < dt * 12) w.splash(dog.x, dog.y, 16, 1);
  const wet = !dog.z && w.landAt(dog.x, dog.y) < -0.03;
  if (wet !== !!dog.wet && Math.abs(w.landAt(dog.x, dog.y)) > 0.03) {
    dog.wet = wet;
    if (wet) {
      dog.pace = 0;
      sound.fx('wade');
    } else if (w.t - (dog.shook ?? -9) > 3) {
      dog.shook = w.t;
      sound.fx('shake');
    }
    if (wet) w.splash(dog.x, dog.y, 34, 1.4);
  }
}
function windUp(w, dt) {
  const P = w.pointer,
    was = charge;
  // A finger steers by staying down, so only keeping it still winds up a big bark. No finger is perfectly still, least of all on a long hold. A mouse or a key can hold while the dog runs.
  if (P.touch && Math.hypot(P.x - rested.x, P.y - rested.y) > (charge ? 45 : 22) / w.scale) {
    rested = { x: P.x, y: P.y };
    hold = 0;
  }
  hold = P.down && home < herd.length ? hold + dt : 0;
  charge = hold > 0.3 ? Math.min(1, charge + dt / 1.1) : Math.max(0, charge - dt * 3);
  if (Math.floor(was * 5) < Math.floor(charge * 5)) sound.fx('payout', Math.floor(charge * 5));
}
/** The middle of everyone still out. */
function middle() {
  const loose = herd.filter(o => !o.home),
    n = loose.length || 1;
  let x = 0,
    y = 0;
  for (const o of loose) {
    x += o.x;
    y += o.y;
  }
  return { x: x / n, y: y / n, many: loose.length };
}
/** Runs whatever a bark set off, until it is over. */
function act(o, dt) {
  const a = o.act,
    was = a.t;
  a.t += dt;
  if (a.kind === 'honk' && was < 0.1 && a.t >= 0.1) sound.fx('voice', 'gerald');
  if (a.t > a.time) o.act = null;
}
/** Once in, each one stands at its own place, and shuffles a little now and then. */
function settle(o, dt) {
  o.graze -= dt;
  if (o.graze < 0) {
    o.graze = 2 + Math.random() * 5;
    const s = slot(o.place);
    o.gx = pen.x + s.x;
    o.gy = pen.y + s.y;
  }
  const hx = (o.gx ?? pen.x) - o.x,
    hy = (o.gy ?? pen.y) - o.y,
    hd = Math.hypot(hx, hy);
  return hd > 3 ? [hx * 9, hy * 9] : [0, 0];
}
/** Which way one of the herd is pulled: away from the dog and the edges, towards the others and, when close, the gate. */
function wander(w, o, dt, group) {
  let ax = 0,
    ay = 0;
  const ex = o.x - dog.x,
    ey = o.y - dog.y,
    d = Math.hypot(ex, ey) || 1,
    cx = o.x - pen.x,
    cy = o.y - pen.y,
    cd = Math.hypot(cx, cy) || 1;
  if (o.rush) {
    const push = o.rush * 1100 * o.sp.speed * (o.act?.speed ?? 1);
    ax += o.flee[0] * push;
    ay += o.flee[1] * push;
  }
  const by = o.sp.build !== 'bee' && o.sp.build !== 'frog' && nearFence(o.x, o.y);
  if (by?.d < THICK + o.sp.len * 0.6 + 30 && o.vx * by.nx + o.vy * by.ny < 0) {
    const k = 90 + o.panic * 240;
    ax += by.ex * k;
    ay += by.ey * k;
  }
  if (d < o.sp.nerve) {
    const f = (1 - d / o.sp.nerve) * 760 * o.sp.speed,
      turn = o.sp.contrary ? 0.75 * Math.sin(o.t * 0.5) : 0;
    ax += ((ex * Math.cos(turn) - ey * Math.sin(turn)) / d) * f;
    ay += ((ex * Math.sin(turn) + ey * Math.cos(turn)) / d) * f;
    o.panic = Math.max(o.panic, 0.3);
  }
  if (group.many > 1) {
    const hx = group.x - o.x,
      hy = group.y - o.y,
      hd = Math.hypot(hx, hy) || 1;
    if (hd > 70) {
      ax += (hx / hd) * 26 * o.sp.flock * (1 + o.panic * 2);
      ay += (hy / hd) * 26 * o.sp.flock * (1 + o.panic * 2);
    }
  }
  o.graze -= dt;
  if (o.graze < 0) {
    o.graze = 2 + Math.random() * 5;
    o.way = Math.random() * TAU;
  }
  if (o.graze > 3.4) {
    ax += Math.cos(o.way) * 34 * o.sp.speed;
    ay += Math.sin(o.way) * 34 * o.sp.speed;
  }
  const m = w.tall ? 66 : 92,
    low = w.floor - (w.tall ? 26 : m);
  ax += o.x < m ? (m - o.x) * 14 : o.x > w.W - m ? (w.W - m - o.x) * 14 : 0;
  ay += o.y < 125 ? (125 - o.y) * 14 : o.y > low ? (low - o.y) * 14 : 0;
  const lh = w.landAt(o.x, o.y);
  if (lh < 0.12) {
    const [gx, gy] = w.uphill(o.x, o.y);
    ax += gx * (0.12 - lh) * 4200;
    ay += gy * (0.12 - lh) * 4200;
  }
  const atGate = Math.abs(angleTo(Math.atan2(cy, cx), pen.gate));
  if (cd < pen.r + 160 && atGate < 0.85 && o.panic > 0.1) {
    ax -= (cx / cd) * 150;
    ay -= (cy / cd) * 150;
    const off = angleTo(Math.atan2(cy, cx), pen.gate);
    ax += (-cy / cd) * off * 170;
    ay += (cx / cd) * off * 170;
  }
  return [ax, ay];
}
function keepApart(o, dt) {
  for (const q of herd)
    if (q !== o) {
      const sx = o.x - q.x,
        sy = o.y - q.y,
        sd = Math.hypot(sx, sy) || 1,
        gap = (sizeOf(o) + sizeOf(q)) * 0.41;
      if (sd < gap) {
        const push = (gap - sd) * (q.home || o.asleep ? 0 : q.asleep ? 1 : 0.5) * Math.min(1, dt * 14);
        o.x += (sx / sd) * push;
        o.y += (sy / sd) * push;
      }
    }
}
function step(o, dt, ax, ay) {
  const drag = Math.exp(-dt * 2.7);
  o.vx = (o.vx + ax * dt) * drag;
  o.vy = (o.vy + ay * dt) * drag;
  const v = Math.hypot(o.vx, o.vy),
    top = o.home ? 45 : 175 * o.sp.speed * (1 + o.rush) * (o.act?.speed ?? 1);
  if (v > top) {
    o.vx *= top / v;
    o.vy *= top / v;
  }
  if (o.sp.build === 'frog') hop(o, dt);
  else {
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.step += pace(Math.min(v, top), sizeOf(o)) * dt;
  }
}
function offFence(o, dt) {
  const by = !o.home && o.sp.build !== 'bee' && !(o.leap < 1) && nearFence(o.x, o.y),
    room = THICK + o.sp.len * (o.sp.build === 'frog' ? 0.2 : 0.42);
  if (by?.d < room) {
    const k = Math.min(room - by.d, 420 * dt);
    o.x += by.nx * k;
    o.y += by.ny * k;
    if (o.sp.build !== 'frog') {
      const into = Math.min(0, o.vx * by.nx + o.vy * by.ny);
      o.vx -= by.nx * into;
      o.vy -= by.ny * into;
    }
  }
}
/** Nobody walks through the wall. `was` is how far from the middle of the pen it stood before moving. */
function offWall(o, dt, was) {
  const nx = o.x - pen.x,
    ny = o.y - pen.y,
    nd = Math.hypot(nx, ny) || 1,
    gap = Math.abs(angleTo(Math.atan2(ny, nx), pen.gate)) < pen.half - 0.06,
    thick = 26;
  if (o.home) {
    if (nd > pen.r - thick) {
      o.x = pen.x + (nx / nd) * (pen.r - thick);
      o.y = pen.y + (ny / nd) * (pen.r - thick);
    }
  } else if (!gap && was >= pen.r + thick && nd < pen.r + clearOf(o, nx / nd, ny / nd)) {
    const k = Math.min(pen.r + clearOf(o, nx / nd, ny / nd) - nd, 200 * dt);
    o.x += (nx / nd) * k;
    o.y += (ny / nd) * k;
  } else if (!gap && Math.abs(nd - pen.r) < thick) {
    const k = was >= pen.r ? pen.r + thick : pen.r - thick;
    o.x = pen.x + (nx / nd) * k;
    o.y = pen.y + (ny / nd) * k;
  }
  return nd;
}
function comeIn(w, o) {
  o.home = true;
  o.place = home++;
  o.graze = 0;
  const fresh = book.add(o.sp.id);
  o.cheer = 1.6;
  const left = herd.length - home;
  if (left) sound.fx('home', [home, o.sp.build ?? o.sp.id]);
  else {
    sound.fx('finale');
    news = earn('herds', DOGS);
  }
  const nap = herd.every(q => q.home || q.asleep) && herd.find(q => q.asleep && !q.home);
  w.hint(
    nap
      ? `${nap.sp.name} is asleep. Go close and ${Tap.toLowerCase()} to bark.`
      : left
        ? `${o.sp.name} is in. ${fresh ? o.sp.note + ' ' : ''}${left} to go.`
        : "Everyone's in.",
  );
}
function moveAnimal(w, o, dt, group) {
  o.t += dt;
  o.panic = Math.max(0, o.panic - dt * 0.9);
  if (o.act) act(o, dt);
  const put = staying(o),
    was = Math.hypot(o.x - pen.x, o.y - pen.y) || 1;
  if (!put) o.rush = Math.max(0, (o.rush ?? 0) - dt * 0.75);
  let ax = 0,
    ay = 0;
  if (o.home) [ax, ay] = settle(o, dt);
  else if (put) {
    o.vx *= Math.exp(-dt * 9);
    o.vy *= Math.exp(-dt * 9);
    if (o.act.kind === 'honk') o.side = Math.sign(dog.x - o.x) || 1;
    if (o.act.kind === 'tumble') {
      const { t, time } = o.act,
        v = ((rolled(t / time) - rolled((t - dt) / time)) * TAU * 0.26 * sizeOf(o)) / dt;
      o.vx = o.flee[0] * v;
      o.vy = o.flee[1] * v;
    }
  } else if (!o.asleep) [ax, ay] = wander(w, o, dt, group);
  if (!o.home) keepApart(o, dt);
  step(o, dt, ax, ay);
  offFence(o, dt);
  if (offWall(o, dt, was) < pen.r - 34 && !o.home) comeIn(w, o);
  if (Math.abs(o.vx) > 9 && !put) o.side = Math.sign(o.vx);
  o.face = lerp(o.face, o.side, Math.min(1, dt * 12));
  o.cheer = Math.max(0, o.cheer - dt);
  if (!o.asleep && Math.random() < dt * 0.018) sound.fx('voice', o.sp.build ?? o.sp.id);
}

/** Today's herd. If the book already has all of them, somebody new takes the last place. Who that is gets kept for the day, or meeting them would change the herd on the next visit. */
function gather(w) {
  const all = rng(w.day.seed * 71).shuffle(HERD),
    out = all.slice(0, total),
    met = book.all();
  let kept = store.get('sessionStorage', 'pib-herd', {});
  if (kept.day !== w.day.seed) {
    kept = { day: w.day.seed, extra: out.every(sp => met[sp.id]) ? all.find(sp => !met[sp.id])?.id : null };
    store.set('sessionStorage', 'pib-herd', kept);
  }
  const extra = all.find(sp => sp.id === kept.extra);
  if (extra && !out.includes(extra)) out[total - 1] = extra;
  return out;
}
/** How far the middle of the gate is from the water, near enough. */
const gateToPond = p => {
  const x = pen.x + Math.cos(pen.gate) * pen.r,
    y = pen.y + Math.sin(pen.gate) * pen.r;
  if (Math.hypot((x - p.x) * p.k, (y - p.y) / p.k) < p.r) return 0;
  return Math.min(
    ...Array.from({ length: 32 }, (_, i) => {
      const a = (i / 32) * TAU;
      return Math.hypot(p.x + (Math.cos(a) * p.r) / p.k - x, p.y + Math.sin(a) * p.r * p.k - y);
    }),
  );
};
const scene = {
  sorts: true,
  trees: 18,
  near: 0.72,
  treeAt: (x, y, w) => (Math.min(x, w.W - x) < 62 || y < 96 || y > w.H - 8) && Math.hypot(x - pen.x, y - pen.y) > pen.r + 90,
  shape(w, r) {
    const side = r() < 0.5 ? 0.2 : 0.8,
      low = r() < 0.5,
      mid = r.range(0.4, 0.6);
    pen.r = w.small ? 110 : w.tall ? clamp(w.W * 0.2, 110, 168) : clamp(w.H * 0.22, 142, 168);
    pen.half = w.small ? 0.7 : 0.5;
    pen.x = w.tall ? w.W * 0.5 : w.W * side;
    pen.y = w.tall ? (low ? w.floor - pen.r - 30 : pen.r + 116) : w.H * mid;
    pen.gate = Math.atan2(w.H / 2 - pen.y, w.W / 2 - pen.x) + r.range(-0.25, 0.25);
    const px = w.tall ? r.range(0.3, 0.7) : 1 - side + (side > 0.5 ? r.range(0.05, 0.2) : -r.range(0.05, 0.2));
    w.pond = r() < 0.6 && {
      x: px * w.W,
      y: (w.tall ? (low ? 0.26 : 0.8) : r.range(0.24, 0.76)) * w.floor,
      r: w.tall ? r.range(60, w.small ? 90 : 105) : r.range(70, 125),
      k: r.range(0.7, 1.4),
    };
    /* On a short phone it can come right up to the gate, so it backs off and shrinks until there is room to walk in. */
    while (w.pond && gateToPond(w.pond) < 66) {
      w.pond.r *= 0.96;
      w.pond.y += Math.sign(w.pond.y - pen.y) * 2;
    }
  },
  land(x, y, w, n) {
    const p = w.pond,
      d = p ? Math.hypot((x - p.x) * p.k, (y - p.y) / p.k) / p.r : 9;
    return (
      clamp(-0.62 + d * 0.6 + (n(x / 60, y / 60) - 0.5) * 0.3, -0.8, 0.55) +
      (d > 1.8 ? (n(x / 210, y / 210) - 0.5) * 0.8 : 0) * smooth(1.8, 2.6, d)
    );
  },
  start(w) {
    startCount();
    total = w.small ? 5 : 8;
    breed = dogToday(w.day.seed);
    buildDogPicker(w);
    plantFences(w);
    hold = charge = 0;
    news = [];
    const put = [{ x: w.W / 2, y: w.H / 2 }];
    herd = gather(w).map(sp => {
        let p;
        for (let i = 0; i < 300; i++) {
          p = { x: w.r.range(0.1, 0.9) * w.W, y: w.r.range(0.15, w.tall ? 0.95 : 0.85) * w.floor };
          if (
            w.landAt(p.x, p.y) > 0.16 &&
            Math.hypot(p.x - pen.x, p.y - pen.y) > pen.r + 90 &&
            !(nearFence(p.x, p.y)?.d < 75) &&
            put.every(o => Math.hypot(o.x - p.x, o.y - p.y) > 120)
          )
            break;
        }
        put.push(p);
        return {
          sp,
          ...p,
          vx: 0,
          vy: 0,
          step: 0,
          t: w.r.range(0, 9),
          asleep: !!sp.sleepy,
          home: false,
          graze: w.r.range(0, 4),
          panic: 0,
          way: w.r.range(0, TAU),
          side: w.r() < 0.5 ? 1 : -1,
          face: 1,
          cheer: 0,
        };
      });
    dog.x = w.W / 2;
    dog.y = w.floor / 2;
    scatter(w);
    w.hint(
      `You're the dog. Walk them through the gap in the wall. ${Tap} to bark${iphone ? '' : `, hold${Tap === 'Tap' ? ' still' : ''} for a big one`}.`,
    );
  },
  resized(w, kx, ky) {
    plantFences(w);
    scatter(w);
    dog.x *= kx;
    dog.y *= ky;
    for (const o of herd) {
      if (o.home) {
        const s = slot(o.place);
        o.x = pen.x + s.x;
        o.y = pen.y + s.y;
        o.graze = 0;
      } else {
        o.x *= kx;
        o.y *= ky;
      }
    }
    /* The pen, the pond and the fences have moved, and may be right where somebody stands. */
    const fits = (x, y, o) =>
      onGrass(w, x, y) &&
      !(nearFence(x, y)?.d < 50) &&
      Math.hypot(x - pen.x, y - pen.y) > pen.r + 70 &&
      x > 60 &&
      x < w.W - 60 &&
      y > 120 &&
      y < w.floor - 30 &&
      herd.every(q => q === o || Math.hypot(q.x - x, q.y - y) > 60);
    for (const o of herd)
      if (!o.home && !fits(o.x, o.y, o))
        Object.assign(
          o,
          w.spot(0.17, 1, (x, y) => fits(x, y, o)),
          { vx: 0, vy: 0 },
        );
  },
  press(w) {
    bark(w, 0);
  },
  release(w) {
    if (charge > 0.15) bark(w, charge);
    hold = charge = 0;
  },
  update(w, dt) {
    moveDog(w, dt);
    dogSteps(w, dt);
    if (!iphone) windUp(w, dt);
    const group = middle();
    for (const o of herd) moveAnimal(w, o, dt, group);
    if (home === herd.length) {
      const was = rest;
      rest += dt;
      if (was < 2.4 && rest >= 2.4) {
        w.hint('');
        openCard({
          title: "Everyone's in",
          note: 'Good dog.',
          action: 'New herd',
          done() {
            const [dog] = news;
            if (!dog) return newDay();
            sound.fx('bark', dog.says);
            showNew(dog, {
              why: `bringing home ${dog.need === 1 ? 'a herd' : `${dog.need} herds`}`,
              paint: tricks(w, dog),
              play: chooseDog,
              done: () => newDay(),
            });
          },
          paint: tricks(w),
          soft: true,
        });
      }
    }
    dusk = lerp(dusk, home / herd.length, dt * 0.6);
    barks = barks.filter(b => (b.t += (dt * 480) / b.r) < 1);
  },
  draw(w) {
    const c = w.ctx,
      pal = w.pal,
      rock = w.day.time === 'night' ? ['#7c86c9', '#8f98d6'] : ['#e8e2ee', '#d3cde0'];
    const blade = dim(pal.b, 0.13);
    for (const f of tufts) drawTuft(c, f.x, f.y, f.s, blade, calm ? 0 : Math.sin(w.t + f.x) * 0.08);
    for (const f of flowers) {
      c.fillStyle = f.c;
      for (let i = 0; i < 5; i++) {
        const a = (i * TAU) / 5;
        c.beginPath();
        c.arc(f.x + Math.cos(a) * f.s * 0.8, f.y + Math.sin(a) * f.s * 0.6, f.s * 0.62, 0, TAU);
        c.fill();
      }
      c.fillStyle = '#ffa52e';
      c.beginPath();
      c.arc(f.x, f.y, f.s * 0.5, 0, TAU);
      c.fill();
    }
    c.save();
    c.translate(pen.x, pen.y);
    c.fillStyle = w.day.time === 'night' ? '#4d5aa8' : '#ffe08a';
    c.beginPath();
    c.arc(0, 0, pen.r, 0, TAU);
    c.fill();
    c.rotate(pen.gate);
    c.beginPath();
    c.ellipse(pen.r * 0.9, 0, pen.r * 0.2, pen.r * 0.88 * Math.sin(pen.half), 0, 0, TAU);
    c.fill();
    c.restore();
    const all = home === herd.length,
      dark = rock.map(col => dim(col, 0.3));
    if (charge) {
      const R = reachOf(w, charge);
      c.globalAlpha = Math.min(1, charge * 5);
      c.fillStyle = 'rgba(255,255,255,.13)';
      c.strokeStyle = 'rgba(255,255,255,.75)';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(dog.x, dog.y, R, 0, TAU);
      c.fill();
      c.stroke();
      c.globalAlpha = 1;
    }
    for (const o of [...herd, dog, ...stones, ...rails, ...w.trees].sort((p, q) => p.y + (p.z ?? 0) * 2 - q.y - (q.z ?? 0) * 2)) {
      if (o.stone) {
        for (const [z, k, col] of [
          [-3, 1.1, pal.shade],
          [3, 1, dark[o.k]],
          [14, 1, dark[o.k]],
          [17, 0.96, rock[o.k]],
        ]) {
          c.fillStyle = col;
          c.beginPath();
          c.ellipse(o.x, o.y - z, o.r * k, o.r * 0.74 * k, 0, 0, TAU);
          c.fill();
        }
        continue;
      }
      if (o.rail) {
        drawFence(c, o, pal.shade);
        continue;
      }
      if (o.kind) {
        w.drawTree(o);
        continue;
      }
      const L = o === dog ? breed.size : sizeOf(o),
        v = o === dog ? dog.v : Math.hypot(o.vx, o.vy);
      c.save();
      c.translate(o.x, o.y);
      const act = pose(o, L),
        up = lift(o, L) + act.z;
      c.translate(act.foot, 0);
      contact(c, L - Math.max(0, up) * 0.4, pal.shade, 0.27, 0.13);
      c.translate(act.x - act.foot, -L * 0.36 - (o.z ?? 0) - up);
      if (act.turn) {
        c.translate(0, L * 0.1);
        c.rotate(act.turn);
        c.translate(0, -L * 0.1);
      }
      if (act.wide !== 1) {
        c.translate(0, L * 0.36);
        c.scale(act.wide, act.tall);
        c.translate(0, -L * 0.36);
      }
      if (o === dog && charge) {
        c.translate(charge === 1 && !calm ? Math.sin(w.t * 50) * 1.2 : 0, L * 0.36);
        c.scale(1 + charge * 0.07, 1 - charge * 0.1);
        c.translate(0, -L * 0.36);
      }
      if (o === dog) drawDog(c, barks.length ? { ...breed, mood: 'run' } : breed, dog.t, L, clamp(v / 160), dog.face, dog.step);
      else
        drawBeast(c, o.sp, o.t, L, {
          walk: act.still ? 0 : clamp((v - 3) / 25),
          tuck: act.tuck,
          toss: act.toss,
          step: o.step,
          face: o.face,
          leap: o.leap,
          asleep: o.asleep || act.asleep,
          happy: (o.home && all) || o.cheer > 0,
        });
      c.restore();
      if (o.asleep) snore(c, o.x + 28, o.y - 50, o.t * 0.35);
    }
    for (const b of barks) {
      c.globalAlpha = 1 - b.t;
      c.strokeStyle = '#fff';
      c.lineWidth = (4 + b.r / 90) * (1 - b.t) + 1;
      c.beginPath();
      c.arc(b.x, b.y, 26 + b.t * (b.r - 26), 0, TAU);
      c.stroke();
    }
    c.globalAlpha = 1;
    if (dusk > 0.01) {
      c.fillStyle = `rgba(92,44,92,${dusk * 0.2})`;
      c.fillRect(0, 0, w.W, w.H);
    }
  },
  glow(w) {
    const k = w.day.time === 'night' ? 1 : dusk;
    if (k < 0.02) return;
    const c = w.ctx,
      a = pen.gate + pen.half,
      x = pen.x + Math.cos(a) * pen.r,
      y = pen.y + Math.sin(a) * pen.r,
      R = 270,
      g = c.createRadialGradient(x, y, 3, x, y, R);
    g.addColorStop(0, `rgba(255,216,130,${0.42 * k})`);
    g.addColorStop(1, 'rgba(255,180,80,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, R, 0, TAU);
    c.fill();
    c.fillStyle = '#fff1b8';
    c.globalAlpha = k;
    c.beginPath();
    c.arc(x, y, 6, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
  },
};
stage('hill', scene);
window.game.debug = () => ({
  home,
  total: herd.length,
  dog: { ...dog, breed: breed.id },
  pen: { ...pen },
  herd: herd.map(o => ({ id: o.sp.id, x: o.x, y: o.y, home: o.home, asleep: o.asleep })),
  fences: fences.length,
  charge,
});
