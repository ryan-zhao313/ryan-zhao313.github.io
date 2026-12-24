import { stage, clamp, lerp, angleTo, TAU, sound, rng, calm } from './core.js';
import { contact, dim } from './scenery.js';
import { SHIP_KINDS, drawShip } from './ships.js';
import { FISH, HERD, drawFish, upright, drawBeast, drawDog, dogToday, pace, starDot, LANDED, lift } from './creatures.js';

const COL = ['#ff6b57', '#ffc93c', '#35b56a', '#2f86ee', '#ff7fae', '#35b56a', '#ff9a2e', '#8f6bea', '#ff6b57'];
let letters = [], isles = [], links = [], hot = -1, ships = [], sea = null;

const scene = {
  sorts: true, trees: 16,
  /* Behind the animals, or clear of the pond, so that no leaves hang over anybody. */
  treeAt: (x, y) => isles.some(k => { const d = Math.hypot(x - k.x, y - k.y) / k.R; return d < 1 && (k.i === 1 ? y < k.y - k.R * .56 : y < k.y + k.R * .45 && Math.hypot(x - k.x, y - 50 - k.y) > k.R * .56 + 40); }),
  shape(w) {
    const R = w.tall ? Math.min(w.W * .205, w.H * .115) : Math.min(w.W * .125, w.H * .2);
    const at = w.tall ? [[.28, .5], [.72, .62], [.3, .77]] : [[.135, .56], [.5, .7], [.865, .56]];
    isles = at.map(([x, y], i) => ({ x: x * w.W, y: y * w.H, R, i }));
  },
  land(x, y, w, n) {
    let h = -.72 + (n(x / 200, y / 200) - .5) * .5;
    for (const k of isles) {
      const dx = x - k.x, dy = y - k.y, d = Math.hypot(dx, dy) / k.R + (n(x / 90, y / 90) - .5) * .3; let v = (1 - d) * 1.35;
      if (k.i === 0) v = Math.min(v, (d - .56) * 1.7);
      if (k.i === 2) v = Math.min(v, (d - .6) * 1.7);
      h = Math.max(h, v);
    }
    return Math.max(h, -.95);
  },
  layout(w) {
    const c = w.ctx, size = w.tall ? Math.min(w.W * .255, 200) : Math.min(w.W * .135, w.H * .25), lines = w.tall ? [['Put it', .155], ['back', .29]] : [['Put it back', .27]]; let i = 0; const out = [];
    c.font = `${size}px Bagel, sans-serif`; const cx = w.W / 2;
    for (const [text, fy] of lines) { const gap = size * .035, wide = [...text].reduce((s, ch) => s + (ch === ' ' ? size * .24 : c.measureText(ch).width + gap), -gap); const k = Math.min(1, (w.W * (w.tall ? .9 : .47)) / wide); let x = cx - wide * k / 2; for (const ch of text) { const cw = ch === ' ' ? size * .24 : c.measureText(ch).width + gap; if (ch !== ' ') { out.push({ ch, hx: x + (cw - gap) * k / 2, hy: fy * w.H, size: size * k, col: COL[i % COL.length], r: size * k * .36, tilt: [-.09, .06, -.04, .1, -.07, .05, -.08, .07, -.05][i % 9] }); i++; } x += cw * k; } }
    isles[2].night = [[-.17, '#2b49b4'], [-.29, '#18246f']].map(([h, col]) => [rim(w, isles[2], h), col]);
    letters = out.map((l, j) => ({ ...l, age: letters[j]?.age ?? (calm ? 9 : -.15 - j * .07), hop: letters[j] ? 0 : 1 }));
    links.forEach((a, j) => { const k = isles[j]; a.style.left = `${k.x * w.scale}px`; a.style.top = `${k.y * w.scale}px`; a.style.width = a.style.height = `${k.R * 2.1 * w.scale}px`; });
  },
  start(w) {
    links = [...document.querySelectorAll('#isles a')]; links.forEach((a, i) => { const on = () => { hot = i; sound.fx('hum', i * 2); }, off = () => { if (hot === i) hot = -1; }; a.addEventListener('pointerenter', on); a.addEventListener('pointerleave', off); a.addEventListener('focus', on); a.addEventListener('blur', off); });
    const r = rng(w.day.seed); w.cast = { dog: dogToday(w.day.seed), fish: r.shuffle(FISH.filter(f => f.size[1] < 85 && !f.golden)).slice(0, 3), herd: r.shuffle(HERD).slice(0, 4), roam: Array.from({ length: 5 }, () => ({ sp: r.pick(FISH), x: r() * w.W, y: r() * w.H, a: r() * TAU, t: r() * 9, seed: r.int(0, 999) })) };
    scene.layout(w); chart(w); ships = []; for (const kind of r.shuffle(Array.from({ length: SHIP_KINDS }, (_, i) => i)).slice(0, w.tall ? 2 : 3)) ships.push({ kind, t: r() * 9, v: 0, a: r() < .5 ? 0 : Math.PI, face: 1, side: 1, ...berth(w) });
  },
  resized(w) { scene.layout(w); chart(w); for (const o of ships) Object.assign(o, berth(w), { way: null }); },
  press(w) {
    const P = w.pointer, l = at(P); if (l) { poke(l, 1.25); sound.fx('note', letters.indexOf(l)); } else { w.splash(P.x, P.y, 30); sound.fx('splash'); }
  },
  update(w, dt) {
    for (const q of letters) q.age += dt;
  },
  draw(w, dt) {
    const c = w.ctx, pal = w.pal, t = w.t;
    for (const f of w.cast.roam) { f.t += dt; f.a += (Math.sin(f.t * .4 + f.seed) * .5 - (f.sp.top ? 0 : Math.sin(f.a * 2) * .35)) * dt; upright(f, dt); f.x = wrap(f.x + Math.cos(f.a) * 26 * dt, w.W); f.y = wrap(f.y + Math.sin(f.a) * 26 * dt, w.H); const L = clamp(30 + f.sp.size[1] * .6, 36, 130), land = Math.max(...[-.5, 0, .5].map(k => w.landAt(f.x + Math.cos(f.a) * L * k, f.y + Math.sin(f.a) * L * k))); if (w.landAt(f.x, f.y) > -.1) { f.a += dt * 2; continue; } c.save(); c.globalAlpha = .5 * clamp(-land * 4 - .4) * clamp((letters.reduce((m, l) => Math.min(m, Math.hypot(l.hx - f.x, l.hy - f.y) - l.r), 1e4) - 50) / 60); c.translate(f.x, f.y); c.rotate(f.a); drawFish(c, f.sp, f.t, L, { roll: f.roll }); c.restore(); }
    for (const o of ships) sail(w, o, dt);
    const crew = [];
    isles.forEach((k, i) => {
      const s = k.R / 170, go = hot === i ? 1 : 0; k.lift = lerp(k.lift ?? 0, go, Math.min(1, dt * 7)); k.t = (k.t ?? 0) + dt;
      if (hot === i && !calm && Math.random() < dt * 5) { const a = Math.random() * TAU; w.splash(k.x + Math.cos(a) * k.R * 1.12, k.y + Math.sin(a) * k.R * 1.12, 18, .8); }
      c.save(); c.translate(k.x, k.y);
      if (i === 0) w.cast.fish.forEach((sp, j) => { const a = k.t * .35 + j * TAU / 3, r = k.R * .27; c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(a + TAU / 4); drawFish(c, sp, k.t, 62 * s, { roll: clamp(-Math.sin(a) * 14, -1, 1) }); c.restore(); });
      if (i === 1) {
        /* Each one strolls, slows almost to a stop, then strolls on. The frog does it in hops, one every 2.4 seconds. */
        const walk = (j, L, sp) => {
          const beat = k.t / 2.4, leap = sp?.build === 'frog' && beat % 1 * 4.2 < LANDED ? beat % 1 * 4.2 : undefined, time = sp?.build === 'frog' ? (Math.floor(beat) + Math.min(1, leap ?? 1)) * 2.4 : k.t;
          const p = time * .4 + j * 2.4, a = time * .12 + j * TAU / 5 + Math.sin(p) * .27, v = (.12 + Math.cos(p) * .108) * k.R * .45, o = (k.crew ??= [])[j] ??= { step: j, face: -Math.sign(Math.sin(a)) || 1 };
          o.step += pace(v, L) * dt; o.face = lerp(o.face, -Math.sign(Math.sin(a)) || 1, Math.min(1, dt * 7));
          crew.push(Object.assign(o, { sp, L, leap, t: k.t + j, x: k.x + Math.cos(a) * k.R * .47, y: k.y + Math.sin(a) * k.R * .42, walk: clamp(v / L * 9) }));
        };
        w.cast.herd.forEach((sp, j) => walk(j, sp.len * 1.15 * s, sp)); walk(4, 62 * s * w.cast.dog.size / 84);
      }
      if (i === 2) for (const [rim, col] of k.night) { c.fillStyle = col; c.beginPath(); rim.forEach((r, j) => c.lineTo(Math.cos(j / rim.length * TAU) * r, Math.sin(j / rim.length * TAU) * r)); c.fill(); }
      c.restore();
    });
    for (const o of [...crew, ...w.trees].sort((p, q) => p.y - q.y)) {
      if (o.kind) { w.drawTree(o); continue; }
      c.save(); c.translate(o.x, o.y); const up = lift(o, o.L); contact(c, o.L - up * .4, pal.shade, .27, .13); c.translate(0, -o.L * .36 - up); if (o.sp) drawBeast(c, o.sp, o.t, o.L, { walk: o.walk, step: o.step, face: o.face, leap: o.leap }); else drawDog(c, w.cast.dog, o.t * .4, o.L, o.walk * .7, o.face, o.step); c.restore();
    }
    for (const l of letters) {
      if (l.age < 0) continue;
      const { up, sx, sy } = bounce(l); c.save(); c.translate(l.hx, l.hy + l.size * .4); c.save(); c.translate(l.size * .05, l.size * .1); c.rotate(l.tilt); c.scale(sx, sy); c.translate(0, -l.size * .4); face(c, l, pal.shade); c.restore();
      c.translate(0, -up * l.size); c.rotate(l.tilt); c.scale(sx, sy); c.translate(0, -l.size * .4); face(c, l); c.restore();
    }
  },
  glow(w) {
    const c = w.ctx, k = isles[2], s = k.R / 170; [[2.8, .74], [4.2, .6], [.2, .2], [5.7, .74], [.95, .74], [2, .74]].forEach(([a, far], j) => { const edge = k.night[1][0], d = edge[Math.round(a / TAU * edge.length) % edge.length] * far, X = k.x + Math.cos(a) * d, Y = k.y + Math.sin(a) * d + Math.sin(k.t + j) * 3, g = c.createRadialGradient(X, Y, 1, X, Y, 30 * s); g.addColorStop(0, `rgba(255,232,150,${.5 + k.lift * .4})`); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, 30 * s, 0, TAU); c.fill(); starDot(c, X, Y, (8 + (j % 3) * 1.6) * s * (1 + k.lift * .25), k.t * .3 + j, '#fff0b4'); });
  },
};
/* Far enough past the edge that a fish is out of sight before it comes back round. */
const wrap = (v, size) => (v + 80 + size + 160) % (size + 160) - 80;
/** How far a pool reaches from its middle, all the way round, down to a given depth. Smoothed, as the land is measured in coarse steps. */
function rim(w, k, h) {
  const n = 120, far = Array.from({ length: n }, (_, i) => { const a = i / n * TAU; let r = 0; while (r < k.R && w.landAt(k.x + Math.cos(a) * r, k.y + Math.sin(a) * r) < h) r++; return r; });
  return far.map((_, i) => { let sum = 0; for (let j = -5; j <= 5; j++) sum += far[(i + j + n) % n]; return sum / 11; });
}
/* Open water, away from the islands, their buttons and the title. It runs on past both sides of the screen. */
const open = (w, x, y) => y > 100 && y < w.H - 45 && (x < w.W - 90 / w.scale - 60 || y < w.H - 80 / w.scale - 40) && [-40, 0, 40].every(d => w.landAt(x + d, y) < -.3) && isles.every(k => Math.abs(x - k.x) > 140 || Math.abs(y - k.y - k.R) > 52) && letters.every(l => Math.hypot(l.hx - x, l.hy - y) > l.r + 50);
const OUT = 70, STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** A grid of the open water. Its left and right edges join up, so a ship that leaves one side comes back on the other. */
function chart(w) {
  const span = w.W + OUT * 2, cols = Math.round(span / 34), rows = Math.floor(w.H / 34), s = span / cols, at = i => ({ x: (i % cols + .5) * s - OUT, y: (Math.floor(i / cols) + .5) * 34 }), free = Array.from({ length: cols * rows }, (_, i) => { const p = at(i); return open(w, p.x, p.y); });
  sea = { span, cols, rows, s, at, free };
}
const seen = (w, p) => p.x > 60 && p.x < w.W - 60;
const across = d => d - Math.round(d / sea.span) * sea.span;
const gap = (p, q) => Math.hypot(across(p.x - q.x), p.y - q.y);
function berth(w) { const spots = sea.free.flatMap((ok, i) => ok ? [sea.at(i)] : []).filter(p => seen(w, p)), clear = spots.filter(p => ships.every(q => gap(p, q) > 150)), list = clear.length ? clear : spots; return list[Math.floor(Math.random() * list.length)] ?? { x: -OUT, y: w.H / 2 }; }
/** The way to somewhere far off, round the islands and the other ships. */
function route(w, o) {
  const { cols, rows, at, free } = sea, others = ships.filter(q => q !== o), start = free.reduce((best, ok, i) => ok && (best < 0 || gap(at(i), o) < gap(at(best), o)) ? i : best, -1); if (start < 0) return [];
  const clear = i => free[i] && others.every(q => { const d = gap(at(i), q); return d > 125 || d > gap(o, q) + 8; }), from = new Map([[start, -1]]), queue = [start];
  for (let n = 0; n < queue.length; n++) { const i = queue[n], c = i % cols, r = Math.floor(i / cols); for (const [dx, dy] of STEPS) { const j = (c + dx + cols) % cols + (r + dy) * cols; if (r + dy < 0 || r + dy >= rows || from.has(j) || !clear(j) || (dx && dy && !(clear((c + dx + cols) % cols + r * cols) && clear(c + (r + dy) * cols)))) continue; from.set(j, i); queue.push(j); } }
  const far = queue.slice(queue.length >> 1).filter(i => seen(w, at(i))); let i = far[Math.floor(Math.random() * far.length)] ?? queue.at(-1); const way = []; for (; i !== -1; i = from.get(i)) way.unshift(at(i)); return way.slice(1);
}
/** Sails slowly round the page, giving way to any ship ahead. */
function sail(w, o, dt) {
  const c = w.ctx, L = w.tall ? 62 : 78; o.t += dt; o.wait = (o.wait ?? 0) - dt;
  const ahead = ships.some(q => q !== o && gap(o, q) < 135 && across(q.x - o.x) * Math.cos(o.a) + (q.y - o.y) * Math.sin(o.a) > 0);
  if ((!o.way?.length || ahead) && o.wait < 0) { o.way = route(w, o); o.wait = 2; }
  while (o.way?.length && gap(o, o.way[0]) < 44) o.way.shift();
  const to = o.way?.[0]; o.v = lerp(o.v, to ? ahead ? 12 : 24 : 0, Math.min(1, dt * .8));
  if (to) { const want = Math.atan2(to.y - o.y, across(to.x - o.x)); o.a += clamp(angleTo(o.a, want), -1, 1) * dt * 1.6; }
  o.x += Math.cos(o.a) * o.v * dt; o.y += Math.sin(o.a) * o.v * dt; if (o.x < -OUT) o.x += sea.span; else if (o.x > w.W + OUT) o.x -= sea.span;
  if (Math.abs(Math.cos(o.a)) > .35) o.side = Math.sign(Math.cos(o.a)); if (Math.random() < dt * o.v * .05) w.splash(o.x - o.side * 30, o.y + 14, 10);
  o.face = lerp(o.face, o.side, Math.min(1, dt * 4));
  c.fillStyle = w.pal.shade; c.beginPath(); c.ellipse(o.x + 3, o.y + L * .2, L * .44, L * .07, 0, 0, TAU); c.fill(); c.save(); c.translate(o.x, o.y + Math.sin(o.t * 1.7) * 1.5); drawShip(c, o.kind, o.t, L, o.face); c.restore();
}
const at = P => letters.find(l => Math.hypot(l.hx - P.x, l.hy - P.y) < l.r * 1.2) ?? null;
const poke = (l, hop) => { if (l.age > .45) { l.age = 0; l.hop = hop; } };
/* Squash, jump, squash, settle: over in under a second, then perfectly still. */
function bounce(l) {
  const t = l.age, air = .36; let up = 0, k = 0;
  if (t < .08) k = -t / .08 * .22; else if (t < .08 + air) { const f = (t - .08) / air; up = Math.sin(f * Math.PI) * .42 * l.hop; k = Math.cos(f * Math.PI) ** 2 * .16; } else if (t < 1) { const f = t - .08 - air; k = -Math.exp(-f * 9) * Math.cos(f * 24) * .24; }
  return { up, sy: 1 + k * l.hop, sx: 1 - k * l.hop * .8 };
}
/* Each letter is a chunky block: a stack of darker copies for the side, then the face. */
function face(c, l, flat) {
  c.font = `${l.size}px Bagel, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = l.size * .09;
  if (flat) { c.fillStyle = c.strokeStyle = flat; c.strokeText(l.ch, 0, 0); return; }
  const side = dim(l.col, .34); c.fillStyle = c.strokeStyle = side; for (let i = 6; i > 0; i--) c.strokeText(l.ch, 0, i * l.size * .02); c.strokeStyle = '#fff'; c.strokeText(l.ch, 0, 0); c.fillStyle = l.col; c.fillText(l.ch, 0, 0);
}
document.fonts.load('80px Bagel', 'Put it back').catch(() => {}).then(() => stage('home', scene));
