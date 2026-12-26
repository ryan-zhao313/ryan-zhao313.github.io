import { stage, clamp, lerp, angleTo, smooth, TAU, sound, rng, calm, signal } from './core.js';
import { contact, dim } from './scenery.js';
import { SHIP_KINDS, PAPER, drawShip } from './ships.js';
import { drawWhale, drawWhaleShark } from './whales.js';
import { store } from './math.js';
import { coarse } from './haptics.js';
import { FISH, HERD, drawFish, upright, drawBeast, drawDog, dogToday, pace, starDot, LANDED, lift } from './creatures.js';

const COL = ['#ff6b57', '#ffc93c', '#35b56a', '#2f86ee', '#ff7fae', '#35b56a', '#ff9a2e', '#8f6bea', '#ff6b57'];
let letters = [],
  isles = [],
  links = [],
  hot = -1,
  ships = [],
  sea = null,
  whale = null,
  shark = null,
  quiet = 9,
  paper = null,
  held = false,
  still = null;

const scene = {
  sorts: true,
  trees: 16,
  /* Behind the animals, or clear of the pond, so that no leaves hang over anybody. */
  treeAt: (x, y) =>
    isles.some(k => {
      const d = Math.hypot(x - k.x, y - k.y) / k.R;
      return (
        d < 1 && (k.i === 1 ? y < k.y - k.R * 0.56 : y < k.y + k.R * 0.45 && Math.hypot(x - k.x, y - 50 - k.y) > k.R * 0.56 + 40)
      );
    }),
  shape(w) {
    const R = w.tall ? Math.min(w.W * 0.205, w.H * 0.115) : Math.min(w.W * 0.21 - 122, w.H * 0.2);
    const at = w.tall
      ? [
          [0.26, 0.52],
          [0.74, 0.61],
          [0.44, 0.82],
        ]
      : [
          [0.135, 0.56],
          [0.5, 0.7],
          [0.865, 0.56],
        ];
    isles = at.map(([x, y], i) => ({ x: x * w.W, y: y * w.H, R, i }));
  },
  land(x, y, w, n) {
    let h = -0.72 + (n(x / 200, y / 200) - 0.5) * 0.5;
    for (const k of isles) {
      const dx = x - k.x,
        dy = y - k.y,
        d = Math.hypot(dx, dy) / k.R + (n(x / 90, y / 90) - 0.5) * 0.3;
      let v = (1 - d) * 1.35;
      if (k.i === 0) v = Math.min(v, (d - 0.56) * 1.7);
      if (k.i === 2) v = Math.min(v, (d - 0.6) * 1.7);
      h = Math.max(h, v);
    }
    return Math.max(h, -0.95);
  },
  layout(w) {
    const c = w.ctx,
      size = w.tall ? Math.min(w.W * 0.255, 200, w.H * 0.15) : Math.min(w.W * 0.135, w.H * 0.25),
      /* A short phone's title starts lower, clear of the top bar. */
      first = Math.max(0.155, (64 / w.scale + size * 0.42) / w.H),
      lines = w.tall
        ? [
            ['Put it', first],
            ['back', first + 0.135],
          ]
        : [['Put it back', 0.27]];
    let i = 0;
    const out = [];
    c.font = `${size}px Bagel, sans-serif`;
    const cx = w.W / 2;
    for (const [text, fy] of lines) {
      const gap = size * 0.035,
        wide = [...text].reduce((s, ch) => s + (ch === ' ' ? size * 0.24 : c.measureText(ch).width + gap), -gap);
      const k = Math.min(1, (w.W * (w.tall ? 0.9 : 0.47)) / wide);
      let x = cx - (wide * k) / 2;
      for (const ch of text) {
        const cw = ch === ' ' ? size * 0.24 : c.measureText(ch).width + gap;
        if (ch !== ' ') {
          out.push({
            ch,
            hx: x + ((cw - gap) * k) / 2,
            hy: fy * w.H,
            size: size * k,
            col: COL[i % COL.length],
            r: size * k * 0.36,
            tilt: [-0.09, 0.06, -0.04, 0.1, -0.07, 0.05, -0.08, 0.07, -0.05][i % 9],
          });
          i++;
        }
        x += cw * k;
      }
    }
    isles[2].night = [
      [-0.17, '#2b49b4'],
      [-0.29, '#18246f'],
    ].map(([h, col]) => [rim(w, isles[2], h), col]);
    letters = out.map((l, j) => ({ ...l, age: letters[j]?.age ?? (calm ? 9 : -0.15 - j * 0.07), hop: letters[j] ? 0 : 1 }));
    links.forEach((a, j) => {
      const k = isles[j];
      a.style.left = `${k.x * w.scale}px`;
      a.style.top = `${k.y * w.scale}px`;
      a.style.width = a.style.height = `${k.R * 2.1 * w.scale}px`;
    });
  },
  start(w) {
    links = [...document.querySelectorAll('#isles a')];
    links.forEach((a, i) => {
      const on = () => {
          hot = i;
          sound.fx('hum', i * 2);
        },
        off = () => {
          if (hot === i) hot = -1;
        };
      a.addEventListener('pointerenter', on);
      a.addEventListener('pointerleave', off);
      a.addEventListener('focus', on);
      a.addEventListener('blur', off);
    });
    if (coarse) document.getElementById('note').textContent = 'That paper boat is itching for a fight. Tap it!';
    // A phone held upright has no room for all that, so it gets a short nudge until the first visit.
    if (!store.get('localStorage', 'pib-fleet-met', false)) document.getElementById('weather').textContent = 'Try the paper boat!';
    paper = document.getElementById('paper');
    paper.addEventListener('click', () => {
      store.set('sessionStorage', 'pib-aboard', true);
      sound.fx('aboard');
    });
    for (const type of ['pointerenter', 'focus']) paper.addEventListener(type, () => (held = true));
    for (const type of ['pointerleave', 'blur']) paper.addEventListener(type, () => (held = false));
    const r = rng(w.day.seed);
    w.cast = {
      dog: dogToday(w.day.seed),
      fish: r.shuffle(FISH.filter(f => f.size[1] < 85 && !f.visits && !f.stands)).slice(0, 3),
      herd: r.shuffle(HERD).slice(0, 4),
      roam: Array.from({ length: 5 }, () => ({
        sp: r.pick(FISH),
        x: r() * w.W,
        y: r() * w.H,
        a: r() * TAU,
        t: r() * 9,
        seed: r.int(0, 999),
      })),
    };
    scene.layout(w);
    chart(w);
    ships = [];
    whale = shark = null;
    quiet = 6 + Math.random() * 6;
    const others = r.shuffle(Array.from({ length: SHIP_KINDS }, (_, i) => i).filter(i => i !== PAPER));
    for (const kind of [PAPER, ...others.slice(0, w.small ? 1 : 2)])
      ships.push({ kind, t: r() * 9, v: 0, a: r() < 0.5 ? 0 : Math.PI, face: 1, side: 1, ...berth(w, kind === PAPER) });
  },
  resized(w) {
    scene.layout(w);
    chart(w);
    whale = shark = null;
    for (const o of ships) Object.assign(o, berth(w, o.kind === PAPER), { way: null });
  },
  press(w) {
    const P = w.pointer,
      l = at(P);
    if (l) {
      poke(l, 1.25);
      sound.fx('note', letters.indexOf(l));
    } else {
      w.splash(P.x, P.y, 30);
      sound.fx('splash');
    }
  },
  update(w, dt) {
    for (const q of letters) q.age += dt;
  },
  draw(w, dt) {
    const c = w.ctx,
      pal = w.pal;
    for (const f of w.cast.roam) {
      f.t += dt;
      f.a += (Math.sin(f.t * 0.4 + f.seed) * 0.5 - (f.sp.top ? 0 : Math.sin(f.a * 2) * 0.35)) * dt;
      upright(f, dt);
      f.x = wrap(f.x + Math.cos(f.a) * 26 * dt, w.W);
      f.y = wrap(f.y + Math.sin(f.a) * 26 * dt, w.H);
      const L = clamp(30 + f.sp.size[1] * 0.6, 36, 130),
        land = Math.max(...[-0.5, 0, 0.5].map(k => w.landAt(f.x + Math.cos(f.a) * L * k, f.y + Math.sin(f.a) * L * k)));
      if (w.landAt(f.x, f.y) > -0.1) {
        f.a += dt * 2;
        continue;
      }
      c.save();
      c.globalAlpha =
        0.5 *
        clamp(-land * 4 - 0.4) *
        clamp((letters.reduce((m, l) => Math.min(m, Math.hypot(l.hx - f.x, l.hy - f.y) - l.r), 1e4) - 50) / 60);
      c.translate(f.x, f.y);
      c.rotate(f.a);
      drawFish(c, f.sp, f.t, L, { roll: f.roll });
      c.restore();
    }
    visitors(w, dt);
    if (shark) glide(w, shark, dt);
    for (const o of ships) sail(w, o, dt);
    if (whale) surface(w, whale, dt);
    paper.style.transform = `translate(${ships[0].x * w.scale}px, ${(ships[0].y - hop(ships[0])) * w.scale}px) translate(-50%, -68%)`;
    const crew = [];
    isles.forEach((k, i) => {
      const s = k.R / 170,
        go = hot === i ? 1 : 0;
      k.lift = lerp(k.lift ?? 0, go, Math.min(1, dt * 7));
      k.t = (k.t ?? 0) + dt;
      if (hot === i && !calm && Math.random() < dt * 5) {
        const a = Math.random() * TAU;
        w.splash(k.x + Math.cos(a) * k.R * 1.12, k.y + Math.sin(a) * k.R * 1.12, 18, 0.8);
      }
      c.save();
      c.translate(k.x, k.y);
      if (i === 0)
        w.cast.fish.forEach((sp, j) => {
          const a = k.t * 0.35 + (j * TAU) / 3,
            r = k.R * 0.27;
          c.save();
          c.translate(Math.cos(a) * r, Math.sin(a) * r);
          c.rotate(a + TAU / 4);
          drawFish(c, sp, k.t, 62 * s, { roll: clamp(-Math.sin(a) * 14, -1, 1) });
          c.restore();
        });
      if (i === 1) {
        /* Each one strolls, slows almost to a stop, then strolls on. The frog does it in hops, one every 2.4 seconds. */
        const walk = (j, L, sp) => {
          const beat = k.t / 2.4,
            leap = sp?.build === 'frog' && (beat % 1) * 4.2 < LANDED ? (beat % 1) * 4.2 : undefined,
            time = sp?.build === 'frog' ? (Math.floor(beat) + Math.min(1, leap ?? 1)) * 2.4 : k.t;
          const p = time * 0.4 + j * 2.4,
            a = time * 0.12 + (j * TAU) / 5 + Math.sin(p) * 0.27,
            v = (0.12 + Math.cos(p) * 0.108) * k.R * 0.45,
            o = ((k.crew ??= [])[j] ??= { step: j, face: -Math.sign(Math.sin(a)) || 1 });
          o.step += pace(v, L) * dt;
          o.face = lerp(o.face, -Math.sign(Math.sin(a)) || 1, Math.min(1, dt * 7));
          crew.push(
            Object.assign(o, {
              sp,
              L,
              leap,
              t: k.t + j,
              x: k.x + Math.cos(a) * k.R * 0.47,
              y: k.y + Math.sin(a) * k.R * 0.42,
              walk: clamp((v / L) * 9),
            }),
          );
        };
        w.cast.herd.forEach((sp, j) => walk(j, sp.len * 1.15 * s, sp));
        walk(4, (62 * s * w.cast.dog.size) / 84);
      }
      if (i === 2)
        for (const [rim, col] of k.night) {
          c.fillStyle = col;
          c.beginPath();
          rim.forEach((r, j) => c.lineTo(Math.cos((j / rim.length) * TAU) * r, Math.sin((j / rim.length) * TAU) * r));
          c.fill();
        }
      c.restore();
    });
    for (const o of [...crew, ...w.trees].sort((p, q) => p.y - q.y)) {
      if (o.kind) {
        w.drawTree(o);
        continue;
      }
      c.save();
      c.translate(o.x, o.y);
      const up = lift(o, o.L);
      contact(c, o.L - up * 0.4, pal.shade, 0.27, 0.13);
      c.translate(0, -o.L * 0.36 - up);
      if (o.sp) drawBeast(c, o.sp, o.t, o.L, { walk: o.walk, step: o.step, face: o.face, leap: o.leap });
      else drawDog(c, w.cast.dog, o.t * 0.4, o.L, o.walk * 0.7, o.face, o.step);
      c.restore();
    }
    drawTitle(w);
  },
  glow(w) {
    const c = w.ctx,
      k = isles[2],
      s = k.R / 170;
    [
      [2.8, 0.74],
      [4.2, 0.6],
      [0.2, 0.2],
      [5.7, 0.74],
      [0.95, 0.74],
      [2, 0.74],
    ].forEach(([a, far], j) => {
      const edge = k.night[1][0],
        d = edge[Math.round((a / TAU) * edge.length) % edge.length] * far,
        X = k.x + Math.cos(a) * d,
        Y = k.y + Math.sin(a) * d + Math.sin(k.t + j) * 3,
        g = c.createRadialGradient(X, Y, 1, X, Y, 30 * s);
      g.addColorStop(0, `rgba(255,232,150,${0.5 + k.lift * 0.4})`);
      g.addColorStop(1, 'rgba(255,220,120,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(X, Y, 30 * s, 0, TAU);
      c.fill();
      starDot(c, X, Y, (8 + (j % 3) * 1.6) * s * (1 + k.lift * 0.25), k.t * 0.3 + j, '#fff0b4');
    });
  },
};
/* Far enough past the edge that a fish is out of sight before it comes back round. */
const wrap = (v, size) => ((v + 80 + size + 160) % (size + 160)) - 80;
/** How far a pool reaches from its middle, all the way round, down to a given depth. Smoothed, as the land is measured in coarse steps. */
function rim(w, k, h) {
  const n = 120,
    far = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU;
      let r = 0;
      while (r < k.R && w.landAt(k.x + Math.cos(a) * r, k.y + Math.sin(a) * r) < h) r++;
      return r;
    });
  return far.map((_, i) => {
    let sum = 0;
    for (let j = -5; j <= 5; j++) sum += far[(i + j + n) % n];
    return sum / 11;
  });
}
/* Open water, away from the islands, their buttons and the title. It runs on past both sides of the screen. */
const open = (w, x, y) =>
  y > 100 &&
  y < w.H - 45 &&
  (x < w.W - 90 / w.scale - 60 || y < w.H - 80 / w.scale - 40) &&
  [-40, 0, 40].every(d => w.landAt(x + d, y) < -0.3) &&
  isles.every(k => Math.abs(x - k.x) > 140 || Math.abs(y - k.y - k.R) > 52) &&
  letters.every(l => Math.hypot(l.hx - x, l.hy - y) > l.r + 50);
const OUT = 70,
  STEPS = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
/** A grid of the open water. Its left and right edges join up, so a ship that leaves one side comes back on the other. */
function chart(w) {
  const span = w.W + OUT * 2,
    cols = Math.round(span / 34),
    rows = Math.floor(w.H / 34),
    s = span / cols,
    at = i => ({ x: ((i % cols) + 0.5) * s - OUT, y: (Math.floor(i / cols) + 0.5) * 34 }),
    free = Array.from({ length: cols * rows }, (_, i) => {
      const p = at(i);
      return open(w, p.x, p.y);
    });
  sea = { span, cols, rows, s, at, free };
}
const seen = (w, p) => p.x > 60 && p.x < w.W - 60;
/* The paper boat stays out of the islands' pools, and keeps its flag clear of the top bar and the islands' buttons. */
const roomy = (w, p) => {
  const u = 1 / w.scale;
  return (
    seen(w, p) &&
    p.y > 136 * u &&
    isles.every(
      k =>
        Math.hypot(k.x - p.x, k.y - p.y) > k.R &&
        (Math.abs(k.x - p.x) > 125 * u || Math.abs(k.y + k.R + 40 * u - p.y) > 52 * u),
    )
  );
};
const across = d => d - Math.round(d / sea.span) * sea.span;
const gap = (p, q) => Math.hypot(across(p.x - q.x), p.y - q.y);
/** The largest stretch of open water that can be sailed without leaving the screen. */
function basin(w) {
  const { cols, free, at } = sea,
    left = new Set(free.flatMap((ok, i) => (ok && roomy(w, at(i)) ? [i] : [])));
  let best = [];
  for (const first of left) {
    const pool = [first];
    left.delete(first);
    for (const i of pool) for (const j of [i - 1, i + 1, i - cols, i + cols]) if (left.delete(j)) pool.push(j);
    if (pool.length > best.length) best = pool;
  }
  return best;
}
function berth(w, stays) {
  const spots = (stays ? basin(w) : sea.free.flatMap((ok, i) => (ok ? [i] : []))).map(sea.at).filter(p => seen(w, p)),
    clear = spots.filter(p => afloat().every(q => gap(p, q) > 150)),
    list = clear.length ? clear : spots;
  const nowhere = stays ? { x: w.W / 2, y: w.H - 70 } : { x: -OUT, y: w.H / 2 };
  return { stays, ...(list[Math.floor(Math.random() * list.length)] ?? nowhere) };
}
/** The way to somewhere far off, round the islands and the other ships. */
function route(w, o) {
  const { cols, rows, at, free } = sea,
    others = o.deep ? [] : afloat().filter(q => q !== o),
    start = free.reduce((best, ok, i) => (ok && (best < 0 || gap(at(i), o) < gap(at(best), o)) ? i : best), -1);
  if (start < 0) return [];
  const clear = i =>
      free[i] &&
      (!o.stays || (o.deep ? seen : roomy)(w, at(i))) &&
      others.every(q => {
        const d = gap(at(i), q);
        return d > (q === whale ? 180 : 125) || d > gap(o, q) + 8;
      }),
    from = new Map([[start, -1]]),
    queue = [start];
  for (let n = 0; n < queue.length; n++) {
    const i = queue[n],
      c = i % cols,
      r = Math.floor(i / cols);
    for (const [dx, dy] of STEPS) {
      const j = ((c + dx + cols) % cols) + (r + dy) * cols;
      if (
        r + dy < 0 ||
        r + dy >= rows ||
        from.has(j) ||
        !clear(j) ||
        (dx && dy && !(clear(((c + dx + cols) % cols) + r * cols) && clear(c + (r + dy) * cols)))
      )
        continue;
      from.set(j, i);
      queue.push(j);
    }
  }
  const far = queue.slice(queue.length >> 1).filter(i => seen(w, at(i)));
  let i = far[Math.floor(Math.random() * far.length)] ?? queue.at(-1);
  const way = [];
  for (; i !== -1; i = from.get(i)) way.unshift(at(i));
  return way.slice(1);
}
/** Now and then something big comes by: a whale up for air, or a whale shark passing underneath. */
function visitors(w, dt) {
  if (whale || shark || (quiet -= dt) > 0) return;
  quiet = 18 + Math.random() * 22;
  const L = w.small ? 135 : 190,
    /* Room for all of it, with its spray clear of the title. */
    spots = sea.free
      .flatMap((ok, i) => (ok ? [sea.at(i)] : []))
      .filter(
        p =>
          p.x > L * 0.6 &&
          p.x < w.W - L * 0.6 &&
          p.y > L * 0.75 &&
          [-0.55, -0.3, 0.3, 0.55].every(
            k => w.landAt(p.x + L * k, p.y) < -0.25 && w.landAt(p.x + L * k, p.y - L * 0.25) < -0.1,
          ) &&
          letters.every(
            l => Math.abs(l.hx - p.x) > l.r + L * 0.5 || l.hy + l.size * 0.6 < p.y - L * 0.55 || l.hy - l.size * 0.5 > p.y + 20,
          ) &&
          isles.every(
            k =>
              Math.abs(p.x - k.x) > 80 / w.scale + L * 0.5 ||
              p.y < k.y + k.R - 30 / w.scale ||
              p.y > k.y + k.R + 30 / w.scale + L * 0.55,
          ) &&
          ships.every(q => gap(p, q) > 170),
      );
  if (spots.length && lastSeen !== 'whale') {
    lastSeen = 'whale';
    whale = { ...spots[Math.floor(Math.random() * spots.length)], L, t: 0, face: Math.random() < 0.5 ? 1 : -1 };
    return;
  }
  lastSeen = 'shark';
  const o = { ...berth(w, !w.small), deep: true, L: w.small ? 150 : 250, t: 0, show: 0 };
  o.way = route(w, o);
  if (o.way.length < 6) return;
  const to = o.way[4];
  o.a = Math.atan2(to.y - o.y, across(to.x - o.x));
  shark = o;
}
const afloat = () => (whale ? [...ships, whale] : ships);
let lastSeen = '';
/** Comes up, blows, sinks, then waves its tail on the way down. */
function surface(w, o, dt) {
  const c = w.ctx,
    was = o.t;
  o.t += dt;
  const t = o.t,
    up = smooth(1.2, 2.9, t) - smooth(8.4, 10, t),
    dive = smooth(7.8, 9.6, t),
    tail = smooth(2.2, 3.5, t) * 0.55 + smooth(8.4, 9.8, t) * 0.45 - smooth(11.8, 13.4, t),
    under = smooth(0, 1.4, t) - smooth(13, 14.2, t);
  for (const at of [1.5, 9.4, 12.8]) if (was < at && t >= at) w.splash(o.x, o.y, o.L * 0.3);
  if (was < 3.4 && t >= 3.4) sound.fx('spout');
  c.save();
  c.translate(o.x, o.y);
  c.fillStyle = w.pal.shade;
  c.globalAlpha = under;
  c.beginPath();
  c.ellipse(0, o.L * 0.04, o.L * 0.5 * (0.5 + under * 0.5), o.L * 0.11, 0, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
  c.scale(o.face, 1);
  drawWhale(c, t, o.L, { up, dive, tail, spout: smooth(3.3, 3.9, t) - smooth(6.4, 7.2, t) });
  c.restore();
  if (t > 14.2) whale = null;
}
/** Swims under the ships, up out of the deep and back down into it. */
function glide(w, o, dt) {
  const c = w.ctx;
  o.t += dt;
  while (o.way.length && gap(o, o.way[0]) < 60) o.way.shift();
  if (o.way.length) o.a += clamp(angleTo(o.a, Math.atan2(o.way[0].y - o.y, across(o.way[0].x - o.x))), -1, 1) * dt * 1.1;
  o.x += Math.cos(o.a) * 42 * dt;
  o.y += Math.sin(o.a) * 42 * dt;
  if (o.x < -OUT) o.x += sea.span;
  else if (o.x > w.W + OUT) o.x -= sea.span;
  const land = Math.max(...[-0.4, 0, 0.45].map(k => w.landAt(o.x + Math.cos(o.a) * o.L * k, o.y + Math.sin(o.a) * o.L * k)));
  o.show = lerp(o.show, o.way.length > 2 ? clamp(-land * 4) : 0, Math.min(1, dt * 1.5));
  c.save();
  c.globalAlpha = o.show * 0.62;
  c.translate(o.x, o.y);
  c.rotate(o.a);
  drawWhaleShark(c, o.t, o.L);
  c.restore();
  if (o.way.length < 3 && o.show < 0.02) shark = null;
}
/* Where it's a way in, the paper boat hops now and then to be noticed, and waits when pointed at. */
const HOP = 0.55,
  EVERY = 12;
const hop = o => (o.stays && !calm && o.beat < HOP ? Math.sin((o.beat / HOP) * Math.PI) * 26 : 0);
/** Sails slowly round the page, giving way to any ship ahead. The paper boat is a way in, so it never sails out of sight. */
function sail(w, o, dt) {
  const c = w.ctx,
    L = w.small ? 62 : 78;
  o.t += dt;
  o.wait = (o.wait ?? 0) - dt;
  if (o.stays) {
    const was = o.beat ?? EVERY - 3;
    o.beat = was + dt;
    if (was < HOP && o.beat >= HOP) for (const r of [16, 30]) w.splash(o.x, o.y + 14, r);
    if (o.beat > EVERY && !held) o.beat = 0;
  }
  const ahead = afloat().some(
    q => q !== o && gap(o, q) < (q === whale ? 190 : 135) && across(q.x - o.x) * Math.cos(o.a) + (q.y - o.y) * Math.sin(o.a) > 0,
  );
  if ((!o.way?.length || ahead) && o.wait < 0) {
    o.way = route(w, o);
    o.wait = 2;
  }
  while (o.way?.length && gap(o, o.way[0]) < 44) o.way.shift();
  const to = o.way?.[0];
  o.v = lerp(o.v, to && !(o.stays && held) ? (ahead ? 12 : 24) : 0, Math.min(1, dt * 0.8));
  if (to) {
    const want = Math.atan2(to.y - o.y, across(to.x - o.x));
    o.a += clamp(angleTo(o.a, want), -1, 1) * dt * 1.6;
  }
  o.x += Math.cos(o.a) * o.v * dt;
  o.y += Math.sin(o.a) * o.v * dt;
  if (o.x < -OUT) o.x += sea.span;
  else if (o.x > w.W + OUT) o.x -= sea.span;
  if (o.stays) o.x = clamp(o.x, 50, w.W - 50);
  if (Math.abs(Math.cos(o.a)) > 0.35) o.side = Math.sign(Math.cos(o.a));
  if (Math.random() < dt * o.v * 0.05) w.splash(o.x - o.side * 30, o.y + 14, 10);
  o.face = lerp(o.face, o.side, Math.min(1, dt * 4));
  c.fillStyle = w.pal.shade;
  c.beginPath();
  c.ellipse(o.x + 3, o.y + L * 0.2, L * 0.44, L * 0.07, 0, 0, TAU);
  c.fill();
  c.save();
  c.translate(o.x, o.y + Math.sin(o.t * 1.7) * 1.5 - hop(o));
  drawShip(c, o.kind, o.t, L, o.face, o.stays ? (calm ? 0 : Math.sin(o.t * 3.2)) : undefined);
  c.restore();
}
const at = P => letters.find(l => Math.hypot(l.hx - P.x, l.hy - P.y) < l.r * 1.2) ?? null;
const poke = (l, hop) => {
  if (l.age > 0.45) {
    l.age = 0;
    l.hop = hop;
  }
};
/* Squash, jump, squash, settle: over in under a second, then perfectly still. */
function bounce(l) {
  const t = l.age,
    air = 0.36;
  let up = 0,
    k = 0;
  if (t < 0.08) k = (-t / 0.08) * 0.22;
  else if (t < 0.08 + air) {
    const f = (t - 0.08) / air;
    up = Math.sin(f * Math.PI) * 0.42 * l.hop;
    k = Math.cos(f * Math.PI) ** 2 * 0.16;
  } else if (t < 1) {
    const f = t - 0.08 - air;
    k = -Math.exp(-f * 9) * Math.cos(f * 24) * 0.24;
  }
  return { up, sy: 1 + k * l.hop, sx: 1 - k * l.hop * 0.8 };
}
/* Each letter is a chunky block: a stack of darker copies for the side, then the face. */
function face(c, l, flat) {
  c.font = `${l.size}px Bagel, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = l.size * 0.09;
  if (flat) {
    c.fillStyle = c.strokeStyle = flat;
    c.strokeText(l.ch, 0, 0);
    return;
  }
  const side = dim(l.col, 0.34);
  c.fillStyle = c.strokeStyle = side;
  for (let i = 6; i > 0; i--) c.strokeText(l.ch, 0, i * l.size * 0.02);
  c.strokeStyle = '#fff';
  c.strokeText(l.ch, 0, 0);
  c.fillStyle = l.col;
  c.fillText(l.ch, 0, 0);
}
function drawLetters(c, shade) {
  for (const l of letters) {
    if (l.age < 0) continue;
    const { up, sx, sy } = bounce(l);
    c.save();
    c.translate(l.hx, l.hy + l.size * 0.4);
    c.save();
    c.translate(l.size * 0.05, l.size * 0.1);
    c.rotate(l.tilt);
    c.scale(sx, sy);
    c.translate(0, -l.size * 0.4);
    face(c, l, shade);
    c.restore();
    c.translate(0, -up * l.size);
    c.rotate(l.tilt);
    c.scale(sx, sy);
    c.translate(0, -l.size * 0.4);
    face(c, l);
    c.restore();
  }
}
/** Once every letter has settled, the title is one picture, drawn at the screen's own sharpness and copied from then on. */
function drawTitle(w) {
  if (letters.some(l => l.age < 1)) return drawLetters(w.ctx, w.pal.shade);
  if (still?.letters !== letters || still.px !== w.px) {
    const k = still?.k ?? document.createElement('canvas'),
      c = k.getContext('2d'),
      edge = (far, way) => Math.round(Math[far](...letters.map(l => l[way] + l.size * (far === 'min' ? -0.8 : 0.8))) * w.px),
      x = edge('min', 'hx'),
      y = edge('min', 'hy');
    k.width = edge('max', 'hx') - x;
    k.height = edge('max', 'hy') - y;
    c.setTransform(w.px, 0, 0, w.px, -x, -y);
    drawLetters(c, w.pal.shade);
    still = { letters, px: w.px, k, x, y };
  }
  w.ctx.save();
  w.ctx.setTransform(1, 0, 0, 1, 0, 0);
  w.ctx.drawImage(still.k, still.x, still.y);
  w.ctx.restore();
}
const gone = signal();
gone.addEventListener('abort', () => still && (still.k.width = 0));
document.fonts
  .load('80px Bagel', 'Put it back')
  .catch(() => {})
  .then(() => {
    if (!gone.aborted) stage('home', scene);
  });
