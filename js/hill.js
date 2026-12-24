import { stage, Tap, clamp, lerp, angleTo, TAU, sound, book, rng, smooth, calm, newDay, signal } from './core.js';
import { HERD, drawBeast, DOGS, TRICKS, drawDog, drawTrick, dogToday, dogChosen, chooseDog, dogFace, pace, LANDED, lift } from './creatures.js';
import { buildPicker } from './picker.js';
import { contact, dim, drawTuft } from './scenery.js';
import { openCard } from './card.js';

const dog = { x: 0, y: 0, v: 0, t: 0, step: 0, side: 1, face: 1 }, pen = { x: 0, y: 0, r: 134, gate: 0, half: .5 };
let herd = [], fences = [], hold = 0, charge = 0, home = 0, stones = [], flowers = [], tufts = [], barks = [], dusk = 0, total = 8, rest = 0, breed;

const buildWall = w => { const r = rng(w.day.seed * 5), n = Math.round(pen.r * .22); stones = Array.from({ length: n + 1 }, (_, i) => { const a = pen.gate + pen.half + (TAU - pen.half * 2) * i / n; return { x: Math.cos(a) * pen.r, y: Math.sin(a) * pen.r, r: r.range(15, 18.5), k: r.int(0, 1) }; }); return r; };
/** Where each one stands once it is in: furthest from the gate first, so nobody blocks the way. */
const slot = i => { if (i === 0) return { x: 0, y: 14 }; const n = total - 1, k = Math.ceil((i - 1) / 2) * (i % 2 ? 1 : -1), a = pen.gate + Math.PI + k * TAU / (n + .4), r = pen.r - 60; return { x: Math.cos(a) * r, y: Math.sin(a) * r + 14 }; };
/** How far from the wall one must stand so its body, drawn upwards from its feet, stays off the stones. */
const clearOf = (o, nx, ny) => Math.abs(nx) * (o.sp.len * .58 + 17) + (ny > 0 ? ny * (o.sp.len + 6) : -ny * 36);
/** Frogs cover the same ground as the others, but in long hops with a rest between. `owe` is how far it has jumped ahead of its walking speed. */
function hop(o, dt) {
  const v = Math.hypot(o.vx, o.vy), left = o.home ? Math.hypot(o.gx - o.x, o.gy - o.y) : 999, time = .57; o.owe = Math.min(0, (o.owe ?? 0) + v * dt);
  if (o.leap === undefined) { if (o.owe < 0 || v < 8 || left < 14) return; o.leap = 0; o.reach = Math.min(left, clamp(v * 1.1, 55, 115)); if (!o.home && nearFence(o.x + o.vx / v * 45, o.y + o.vy / v * 45)?.d < 45) o.reach = 125; o.owe = -o.reach; if (Math.random() < .2) sound.fx('voice', 'frog'); }
  o.leap += dt / time; if (o.leap < 1) { const k = o.reach / time * dt / Math.max(v, 8); o.x += o.vx * k; o.y += o.vy * k; } else if (o.leap > LANDED) o.leap = undefined;
}
/** Where the fence is nearest to a spot: which way is out, which way runs along it to the closer end, and how far off it is. */
function nearFence(x, y) {
  let best = null;
  for (const h of fences) {
    const ux = Math.cos(h.a), uy = Math.sin(h.a), along = (x - h.x) * ux + (y - h.y) * uy, k = clamp(along, -h.half, h.half), dx = x - h.x - ux * k, dy = y - h.y - uy * k, d = Math.hypot(dx, dy), s = along < 0 ? -1 : 1;
    if (!best || d < best.d) best = d > .01 ? { d, nx: dx / d, ny: dy / d, ex: ux * s, ey: uy * s } : { d, nx: -uy, ny: ux, ex: ux * s, ey: uy * s };
  }
  return best;
}
const THICK = 8;
/** Two rails and a post every so often, low and open so whoever is behind it can still be seen. One going up the screen is drawn a post at a time, so animals can stand between. */
function drawFence(c, { rail, x, y }, shade) {
  const bar = (col, px, py, w, h) => { c.fillStyle = col; c.beginPath(); c.roundRect(px, py, w, h, Math.min(w, h) / 2); c.fill(); }, across = typeof rail === 'number', posts = across ? Array.from({ length: rail / 15 + 1 }, (_, i) => x - rail + i * 30) : [x];
  c.fillStyle = shade; c.beginPath(); if (across) c.ellipse(x + 3, y + 1, rail + 7, 5, 0, 0, TAU); else c.ellipse(x + 3, y + 1, 8, 5, 0, 0, TAU); c.fill();
  if (across) for (const h of [20, 10]) { bar('#cfa676', x - rail - 5, y - h + 1.5, rail * 2 + 10, 5); bar('#f0d0a0', x - rail - 5, y - h, rail * 2 + 10, 4.5); } else if (rail === 'on') { bar('#b98d5c', x - 2, y - 13, 5, 30); bar('#dcb380', x - 3, y - 13, 4.5, 30); }
  const tall = across ? 27 : 20; for (const p of posts) { bar('#cfa676', p - 4, y - tall, 9, tall + 2); bar('#ffe6bd', p - 4.5, y - tall, 7.5, tall + 1); }
}
/** None on some days, up to three on others, always with room to walk round. */
function plantFences(w) {
  const r = rng(w.day.seed * 97), many = w.tall ? r.int(0, 1) : r.pick([0, 0, 1, 2, 2, 3, 3]); fences = [];
  for (let i = 0; i < 400 && fences.length < many; i++) {
    const h = { x: r.range(.16, .84) * w.W, y: r.range(.24, .82) * w.floor, a: r.pick([0, Math.PI / 2]), half: w.tall ? 30 : r.pick([30, 45]) }, ux = Math.cos(h.a), uy = Math.sin(h.a);
    const clear = [-1, 0, 1].every(k => {
      const x = h.x + ux * h.half * k, y = h.y + uy * h.half * k, px = x - pen.x, py = y - pen.y, far = Math.hypot(px, py), by = nearFence(x, y);
      const side = w.tall ? 105 : 150; return x > side && x < w.W - side && y > 190 && y < w.floor - 80 && far > pen.r + (Math.abs(angleTo(Math.atan2(py, px), pen.gate)) < .75 ? w.tall ? 150 : 210 : 115) && Math.hypot(x - w.W / 2, y - w.floor / 2) > (w.tall ? 45 : 80) && (!by || by.d > 170) && [[60, 0], [-60, 0], [0, 60], [0, -60]].every(([dx, dy]) => w.landAt(x + dx, y + dy) > .16);
    });
    if (clear) fences.push(h);
  }
}
/** What each one does when a big bark goes off, and for how long. The first two stay put for it. */
const ACTS = { gerald: ['honk', .85], sprint: ['hide', 1.2], pincushion: ['roll', 1.3], formal: ['slide', 1.2], truffle: ['flutter', 1.1], overtime: ['loop', .8] };
const staying = o => o.act && (o.act.kind === 'honk' || o.act.kind === 'hide');
/** `power` is 0 for a quick tap, which nudges whoever is close, and up to 1 for a long hold, which sends a whole group running. */
function bark(w, power) {
  const R = lerp(210, 560, power), says = () => sound.fx('bark', breed.says); barks.push({ x: dog.x, y: dog.y, t: 0, r: R }); says(); if (power > .6) setTimeout(says, 190);
  let woke = false;
  for (const o of herd) {
    const x = o.x - dog.x, y = o.y - dog.y, d = Math.hypot(x, y) || 1; if (o.home || d > R) continue;
    if (o.asleep) { o.asleep = false; woke = true; w.hint(`${o.sp.name} is up. Reluctantly.`); }
    const a = Math.atan2(y, x) - (o.sp.contrary ? .8 : 0); o.panic = 1; o.flee = [Math.cos(a), Math.sin(a)]; o.rush = Math.max(o.rush ?? 0, (power ? .35 + .65 * power * Math.sqrt(1 - d / R) : .3) * (o.sp.id === 'mayor' ? .4 : 1));
    if (power > .25 && !o.act) { if (o.sp.build === 'frog') { o.vx = o.flee[0] * 190; o.vy = o.flee[1] * 190; o.owe = 0; o.leap = 0; o.reach = 150; o.owe = -150; } else { const [kind, time] = ACTS[o.sp.id] ?? ['jump', .42]; o.act = { kind, time, t: -d / 1400 }; } }
  }
  if (woke) setTimeout(() => sound.fx('wake'), 340);
}
/** How a reaction moves the drawing: sideways, up, and round. */
function pose(o, L) {
  const k = o.act ? clamp(o.act.t / o.act.time) : 0, arc = Math.sin(k * Math.PI), kind = k && o.act.kind;
  return { x: kind === 'loop' ? Math.sin(k * TAU) * L * .5 * o.side : 0, z: kind === 'jump' ? arc * L * .34 : kind === 'flutter' ? arc * L * .6 + Math.sin(o.t * 26) * 2 * arc : kind === 'loop' ? (1 - Math.cos(k * TAU)) * L * .4 : kind === 'honk' ? Math.abs(Math.sin(k * TAU)) * L * .12 : kind === 'slide' ? -Math.min(1, arc * 3) * L * .13 : 0, turn: kind === 'roll' ? k * TAU * 3 * o.side : kind === 'slide' ? Math.min(1, arc * 3) * 1.3 * o.side : 0, tuck: kind === 'roll' || kind === 'hide', still: kind === 'slide' || kind === 'flutter' };
}
/** The dog on its own, showing off one trick after another. At night a moon behind it keeps a dark coat visible on the dark card. */
function tricks(w) {
  const order = rng(performance.now()).shuffle(TRICKS);
  return (c, t) => { const n = Math.floor(t / 3.1); if (w.day.time === 'night') { c.fillStyle = '#9db9ea'; c.beginPath(); c.arc(0, 4, 142, 0, TAU); c.fill(); } c.translate(0, 126); drawTrick(c, breed, order[n % order.length], clamp((t % 3.1 - .3) / 2.6), t, 124 + breed.size * .66); };
}

const TURNS = '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11a7 7 0 0 1 12.500-3.500M19 13a7 7 0 0 1-12.500 3.500M18 3.500v4.200h-4.200M6 20.500v-4.200h4.200"/></svg>';
const buildDogPicker = w => buildPicker(document.getElementById('controls'), signal(), {
  id: 'dogs', title: 'Change dog', group: 'Dog', items: [...DOGS.map(d => [d.id, d.name]), ['turns', 'Take turns']], chosen: dogChosen()?.id ?? 'turns', shown: breed.id,
  picture(id, small) { if (id !== 'turns') return dogFace(DOGS.find(d => d.id === id), small ? 38 : 54); const i = document.createElement('span'); i.innerHTML = TURNS; return i; },
  pick(id) {
    if (id === 'turns') { chooseDog(null); w.hint('They take turns now. A new dog each day.'); return breed.id; }
    chooseDog(id); breed = dogChosen() ?? breed; sound.fx('bark', breed.says); w.hint(breed.id === 'ruby' ? 'Ruby is on duty.' : `The ${breed.name.toLowerCase().replace('maltese', 'Maltese')} is on duty.`); return breed.id;
  },
});

const scene = {
  sorts: true, trees: 18, near: .72,
  treeAt: (x, y, w) => (Math.min(x, w.W - x) < 62 || y < 96 || y > w.H - 8) && Math.hypot(x - pen.x, y - pen.y) > pen.r + 90,
  shape(w, r) {
    const side = r() < .5 ? .2 : .8, low = r() < .5;
    pen.r = w.tall ? 110 : clamp(w.H * .22, 142, 168); pen.x = w.tall ? w.W * .5 : w.W * side; pen.y = w.tall ? low ? w.floor - pen.r - 30 : pen.r + 116 : w.H * r.range(.4, .6);
    pen.gate = Math.atan2(w.H / 2 - pen.y, w.W / 2 - pen.x) + r.range(-.25, .25);
    const px = w.tall ? r.range(.3, .7) : 1 - side + (side > .5 ? r.range(.05, .2) : -r.range(.05, .2)); w.pond = r() < .6 && { x: px * w.W, y: (w.tall ? (low ? .26 : .8) : r.range(.24, .76)) * w.floor, r: w.tall ? r.range(60, 90) : r.range(70, 125), k: r.range(.7, 1.4) };
  },
  land(x, y, w, n) { const p = w.pond, d = p ? Math.hypot((x - p.x) * p.k, (y - p.y) / p.k) / p.r : 9; return clamp(-.62 + d * .6 + (n(x / 60, y / 60) - .5) * .3, -.8, .55) + (d > 1.8 ? (n(x / 210, y / 210) - .5) * .8 : 0) * smooth(1.8, 2.6, d); },
  start(w) {
    total = w.tall ? 5 : 8; breed = dogToday(w.day.seed); buildDogPicker(w); plantFences(w); hold = charge = 0;
    const put = [{ x: w.W / 2, y: w.H / 2 }];
    herd = rng(w.day.seed * 71).shuffle(HERD).slice(0, total).map(sp => {
      let p; for (let i = 0; i < 300; i++) { p = { x: w.r.range(.1, .9) * w.W, y: w.r.range(.15, w.tall ? .95 : .85) * w.floor }; if (w.landAt(p.x, p.y) > .16 && Math.hypot(p.x - pen.x, p.y - pen.y) > pen.r + 90 && !(nearFence(p.x, p.y)?.d < 75) && put.every(o => Math.hypot(o.x - p.x, o.y - p.y) > 120)) break; } put.push(p);
      return { sp, ...p, vx: 0, vy: 0, step: 0, t: w.r.range(0, 9), asleep: !!sp.sleepy, home: false, graze: w.r.range(0, 4), panic: 0, way: w.r.range(0, TAU), side: w.r() < .5 ? 1 : -1, face: 1, cheer: 0 };
    });
    dog.x = w.W / 2; dog.y = w.floor / 2;
    const r = buildWall(w);
    flowers = Array.from({ length: 26 }, () => ({ x: r() * w.W, y: r() * w.H, s: r.range(4, 6), c: r.pick(['#ffffff', '#ffe066', '#ff9db5']) })).filter(f => w.landAt(f.x, f.y) > .17 && Math.hypot(f.x - pen.x, f.y - pen.y) > pen.r + 20 && !(nearFence(f.x, f.y)?.d < 26));
    tufts = Array.from({ length: 34 }, () => ({ x: r() * w.W, y: r() * w.H, s: r.range(9, 14) })).filter(f => w.landAt(f.x, f.y) > .17 && Math.hypot(f.x - pen.x, f.y - pen.y) > pen.r + 20 && !(nearFence(f.x, f.y)?.d < 26));
    w.hint(`You're the dog. Walk them through the gap in the wall. ${Tap} to bark, hold still for a big one.`);
  },
  resized(w, kx, ky) {
    buildWall(w); for (const h of fences) { h.x *= kx; h.y *= ky; }
    for (const o of herd) { if (o.home) { const s = slot(o.place); o.x = pen.x + s.x; o.y = pen.y + s.y; o.graze = 0; } else { o.x *= kx; o.y *= ky; } }
    flowers = flowers.map(f => ({ ...f, x: f.x * kx, y: f.y * ky })); tufts = tufts.map(f => ({ ...f, x: f.x * kx, y: f.y * ky }));
  },
  press(w) { bark(w, 0); },
  release(w) { if (charge > .15) bark(w, charge); hold = charge = 0; },
  update(w, dt) {
    const P = w.pointer; let tx = P.seen ? P.x : dog.x, ty = P.seen ? w.tall ? clamp(P.y, 110, w.floor - 8) : P.y : dog.y;
    const on = nearFence(tx, ty); if (on?.d < 48) { tx += on.nx * (48 - on.d); ty += on.ny * (48 - on.d); }
    const dx = tx - dog.x, dy = ty - dog.y, far = Math.hypot(dx, dy), want = far < 10 ? 0 : Math.min(330, far * 3.4);
    dog.v = lerp(dog.v, want, Math.min(1, dt * 6)); if (far > 4) { if (Math.abs(dx) > 12) dog.side = Math.sign(dx); dog.x += dx / far * Math.min(far, dog.v * dt); dog.y += dy / far * Math.min(far, dog.v * dt); } dog.face = lerp(dog.face, dog.side, Math.min(1, dt * 14)); dog.t += dt * (.3 + dog.v / 260); dog.step += pace(dog.v, breed.size, 15) * dt;
    const wall = Math.hypot(dog.x - pen.x, dog.y - pen.y), side = Math.atan2(dog.y - pen.y, dog.x - pen.x); const up = dog.z; dog.z = Math.max(46 * smooth(46, 10, nearFence(dog.x, dog.y)?.d ?? 99), Math.abs(angleTo(side, pen.gate)) < pen.half ? 0 : 46 * smooth(52, 8, Math.abs(wall - pen.r))); if (!up && dog.z) sound.fx('hop');
    for (const o of herd) { const x = dog.x - o.x, y = dog.y - o.y, d = Math.hypot(x, y) || 1, gap = 34 + o.sp.len * .6; if (d < gap && !dog.z) { dog.x += x / d * (gap - d) * Math.min(1, dt * 12); dog.y += y / d * (gap - d) * Math.min(1, dt * 12); } }
    if (dog.v > 60 && !dog.z && (dog.pace = (dog.pace ?? 0) + dt * dog.v) > 85) { dog.pace = 0; sound.fx(w.landAt(dog.x, dog.y) > 0 ? 'step' : 'paddle'); }
    if (w.landAt(dog.x, dog.y) < 0 && dog.v > 30 && Math.random() < dt * 12) w.splash(dog.x, dog.y, 16, 1);
    const wet = !dog.z && w.landAt(dog.x, dog.y) < -.03; if (wet !== !!dog.wet && Math.abs(w.landAt(dog.x, dog.y)) > .03) { dog.wet = wet; if (wet) { dog.pace = 0; sound.fx('wade'); } else if (w.t - (dog.shook ?? -9) > 3) { dog.shook = w.t; sound.fx('shake'); } if (wet) w.splash(dog.x, dog.y, 34, 1.4); }
    // A finger steers by staying down, so only standing still winds up a big bark.
    const was = charge; hold = P.down && far < 60 && home < herd.length ? hold + dt : 0; charge = hold > .3 ? Math.min(1, charge + dt / 1.1) : Math.max(0, charge - dt * 3); if (Math.floor(was * 5) < Math.floor(charge * 5)) sound.fx('payout', Math.floor(charge * 5));
    const loose = herd.filter(o => !o.home); let mx = 0, my = 0; for (const o of loose) { mx += o.x; my += o.y; } mx /= loose.length || 1; my /= loose.length || 1;
    for (const o of herd) {
      o.t += dt; o.panic = Math.max(0, o.panic - dt * .9); if (o.act) { const a = o.act, was = a.t; a.t += dt; if (a.kind === 'honk' && was < .1 && a.t >= .1) sound.fx('voice', 'gerald'); if (a.t > a.time) o.act = null; } const put = staying(o); if (!put) o.rush = Math.max(0, (o.rush ?? 0) - dt * .75); let ax = 0, ay = 0; const ex = o.x - dog.x, ey = o.y - dog.y, d = Math.hypot(ex, ey) || 1, cx = o.x - pen.x, cy = o.y - pen.y, cd = Math.hypot(cx, cy) || 1;
      if (o.home) { o.graze -= dt; if (o.graze < 0) { o.graze = 2 + Math.random() * 5; const s = slot(o.place); o.gx = pen.x + s.x; o.gy = pen.y + s.y; } const hx = (o.gx ?? pen.x) - o.x, hy = (o.gy ?? pen.y) - o.y, hd = Math.hypot(hx, hy); if (hd > 3) { ax = hx * 9; ay = hy * 9; } }
      else if (put) { o.vx *= Math.exp(-dt * 9); o.vy *= Math.exp(-dt * 9); if (o.act.kind === 'honk') o.side = Math.sign(dog.x - o.x) || 1; }
      else if (!o.asleep) {
        if (o.rush) { ax += o.flee[0] * o.rush * 1100 * o.sp.speed; ay += o.flee[1] * o.rush * 1100 * o.sp.speed; }
        const by = o.sp.build !== 'bee' && o.sp.build !== 'frog' && nearFence(o.x, o.y); if (by?.d < THICK + o.sp.len * .6 + 30 && o.vx * by.nx + o.vy * by.ny < 0) { const k = 90 + o.panic * 240; ax += by.ex * k; ay += by.ey * k; }
        if (d < o.sp.nerve) { const f = (1 - d / o.sp.nerve) * 760 * o.sp.speed, turn = o.sp.contrary ? .75 * Math.sin(o.t * .5) : 0; ax += (ex * Math.cos(turn) - ey * Math.sin(turn)) / d * f; ay += (ex * Math.sin(turn) + ey * Math.cos(turn)) / d * f; o.panic = Math.max(o.panic, .3); }
        if (loose.length > 1) { const hx = mx - o.x, hy = my - o.y, hd = Math.hypot(hx, hy) || 1; if (hd > 70) { ax += hx / hd * 26 * o.sp.flock * (1 + o.panic * 2); ay += hy / hd * 26 * o.sp.flock * (1 + o.panic * 2); } }
        o.graze -= dt; if (o.graze < 0) { o.graze = 2 + Math.random() * 5; o.way = Math.random() * TAU; } if (o.graze > 3.4) { ax += Math.cos(o.way) * 34 * o.sp.speed; ay += Math.sin(o.way) * 34 * o.sp.speed; }
        const m = w.tall ? 66 : 92, low = w.floor - (w.tall ? 26 : m); ax += o.x < m ? (m - o.x) * 14 : o.x > w.W - m ? (w.W - m - o.x) * 14 : 0; ay += o.y < 125 ? (125 - o.y) * 14 : o.y > low ? (low - o.y) * 14 : 0;
        const lh = w.landAt(o.x, o.y); if (lh < .12) { const [gx, gy] = w.uphill(o.x, o.y); ax += gx * (.12 - lh) * 4200; ay += gy * (.12 - lh) * 4200; }
        const atGate = Math.abs(angleTo(Math.atan2(cy, cx), pen.gate)); if (cd < pen.r + 160 && atGate < .85 && o.panic > .1) { ax -= cx / cd * 150; ay -= cy / cd * 150; const off = angleTo(Math.atan2(cy, cx), pen.gate); ax += -cy / cd * off * 170; ay += cx / cd * off * 170; }
      }
      if (!o.home) for (const q of herd) if (q !== o) { const sx = o.x - q.x, sy = o.y - q.y, sd = Math.hypot(sx, sy) || 1, gap = (o.sp.len + q.sp.len) * .62; if (sd < gap) { const push = (gap - sd) * (q.home || o.asleep ? 0 : q.asleep ? 1 : .5) * Math.min(1, dt * 14); o.x += sx / sd * push; o.y += sy / sd * push; } }
      const drag = Math.exp(-dt * 2.7); o.vx = (o.vx + ax * dt) * drag; o.vy = (o.vy + ay * dt) * drag; const v = Math.hypot(o.vx, o.vy), top = o.home ? 45 : 175 * o.sp.speed * (1 + o.rush); if (v > top) { o.vx *= top / v; o.vy *= top / v; }
      if (o.sp.build === 'frog') hop(o, dt); else { o.x += o.vx * dt; o.y += o.vy * dt; o.step += pace(Math.min(v, top), o.sp.len * 1.45) * dt; }
      const by = !o.home && o.sp.build !== 'bee' && !(o.leap < 1) && nearFence(o.x, o.y), room = THICK + o.sp.len * (o.sp.build === 'frog' ? .2 : .42);
      if (by?.d < room) { const k = Math.min(room - by.d, 420 * dt); o.x += by.nx * k; o.y += by.ny * k; if (o.sp.build !== 'frog') { const into = Math.min(0, o.vx * by.nx + o.vy * by.ny); o.vx -= by.nx * into; o.vy -= by.ny * into; } }
      const nx = o.x - pen.x, ny = o.y - pen.y, nd = Math.hypot(nx, ny) || 1, gap = Math.abs(angleTo(Math.atan2(ny, nx), pen.gate)) < pen.half - .06, thick = 26;
      if (o.home) { if (nd > pen.r - thick) { o.x = pen.x + nx / nd * (pen.r - thick); o.y = pen.y + ny / nd * (pen.r - thick); } }
      else if (!gap && cd >= pen.r + thick && nd < pen.r + clearOf(o, nx / nd, ny / nd)) { const k = Math.min(pen.r + clearOf(o, nx / nd, ny / nd) - nd, 200 * dt); o.x += nx / nd * k; o.y += ny / nd * k; }
      else if (!gap && Math.abs(nd - pen.r) < thick) { const k = cd >= pen.r ? pen.r + thick : pen.r - thick; o.x = pen.x + nx / nd * k; o.y = pen.y + ny / nd * k; }
      if (!o.home && nd < pen.r - 34) { o.home = true; o.place = home++; o.graze = 0; const fresh = book.add(o.sp.id); o.cheer = 1.6; const left = herd.length - home; if (left) sound.fx('home', [home, o.sp.build ?? o.sp.id]); else sound.fx('finale'); const nap = herd.every(q => q.home || q.asleep) && herd.find(q => q.asleep && !q.home); w.hint(nap ? `${nap.sp.name} is asleep. Go close and ${Tap.toLowerCase()} to bark.` : left ? `${o.sp.name} is in. ${fresh ? o.sp.note + ' ' : ''}${left} to go.` : 'Everyone\'s in.'); }
      if (Math.abs(o.vx) > 9 && !put) o.side = Math.sign(o.vx); o.face = lerp(o.face, o.side, Math.min(1, dt * 12)); o.cheer = Math.max(0, o.cheer - dt);
      if (!o.asleep && Math.random() < dt * .018) sound.fx('voice', o.sp.build ?? o.sp.id);
    }
    if (home === herd.length) { const was = rest; rest += dt; if (was < 2.4 && rest >= 2.4) { w.hint(''); openCard({ title: 'Everyone\'s in', note: 'Good dog.', action: 'New herd', done: () => newDay(), paint: tricks(w), soft: true }); } }
    dusk = lerp(dusk, home / herd.length, dt * .6); barks = barks.filter(b => (b.t += dt * 480 / b.r) < 1);
  },
  draw(w) {
    const c = w.ctx, pal = w.pal, rock = w.day.time === 'night' ? ['#7c86c9', '#8f98d6'] : ['#e8e2ee', '#d3cde0'];
    for (const f of tufts) drawTuft(c, f.x, f.y, f.s, dim(pal.b, .13), calm ? 0 : Math.sin(w.t + f.x) * .08);
    for (const f of flowers) { c.fillStyle = f.c; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.beginPath(); c.arc(f.x + Math.cos(a) * f.s * .8, f.y + Math.sin(a) * f.s * .6, f.s * .62, 0, TAU); c.fill(); } c.fillStyle = '#ffa52e'; c.beginPath(); c.arc(f.x, f.y, f.s * .5, 0, TAU); c.fill(); }
    c.save(); c.translate(pen.x, pen.y); c.fillStyle = w.day.time === 'night' ? '#4d5aa8' : '#ffe08a'; c.beginPath(); c.arc(0, 0, pen.r, 0, TAU); c.fill();
    c.rotate(pen.gate); c.beginPath(); c.ellipse(pen.r * .9, 0, pen.r * .2, pen.r * .42, 0, 0, TAU); c.fill(); c.restore();
    const all = home === herd.length, wall = stones.map(s => ({ stone: s, x: pen.x + s.x, y: pen.y + s.y })), rails = fences.flatMap(h => h.a ? Array.from({ length: h.half / 15 + 1 }, (_, i) => ({ rail: i < h.half / 15 ? 'on' : 'end', x: h.x, y: h.y - h.half + i * 30 })) : [{ rail: h.half, x: h.x, y: h.y }]);
    if (charge) { const R = lerp(210, 560, charge); c.globalAlpha = Math.min(1, charge * 5); c.fillStyle = 'rgba(255,255,255,.13)'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath(); c.arc(dog.x, dog.y, R, 0, TAU); c.fill(); c.stroke(); c.globalAlpha = 1; }
    for (const o of [...herd, dog, ...wall, ...rails, ...w.trees].sort((p, q) => p.y + (p.z ?? 0) * 2 - q.y - (q.z ?? 0) * 2)) {
      if (o.stone) { const s = o.stone; for (const [z, k, col] of [[-3, 1.1, pal.shade], [3, 1, dim(rock[s.k], .3)], [14, 1, dim(rock[s.k], .3)], [17, .96, rock[s.k]]]) { c.fillStyle = col; c.beginPath(); c.ellipse(o.x, o.y - z, s.r * k, s.r * .74 * k, 0, 0, TAU); c.fill(); } continue; }
      if (o.rail) { drawFence(c, o, pal.shade); continue; }
      if (o.kind) { w.drawTree(o); continue; }
      const L = o === dog ? breed.size : o.sp.len * 1.45, v = o === dog ? dog.v : Math.hypot(o.vx, o.vy); c.save(); c.translate(o.x, o.y); const act = pose(o, L), up = lift(o, L) + act.z; contact(c, L - Math.max(0, up) * .4, pal.shade, .27, .13); c.translate(act.x, -L * .36 - (o.z ?? 0) - up); if (act.turn) { c.translate(0, L * .1); c.rotate(act.turn); c.translate(0, -L * .1); }
      if (o === dog && charge) { c.translate(charge === 1 && !calm ? Math.sin(w.t * 50) * 1.2 : 0, L * .36); c.scale(1 + charge * .07, 1 - charge * .1); c.translate(0, -L * .36); }
      if (o === dog) drawDog(c, barks.length ? { ...breed, mood: 'run' } : breed, dog.t, L, clamp(v / 160), dog.face, dog.step); else drawBeast(c, o.sp, o.t, L, { walk: act.still ? 0 : clamp((v - 3) / 25), tuck: act.tuck, step: o.step, face: o.face, leap: o.leap, asleep: o.asleep, happy: o.home && all || o.cheer > 0 }); c.restore();
      if (o.asleep) { c.fillStyle = '#fff'; c.font = '800 24px Rethink, sans-serif'; for (let i = 0; i < 3; i++) { const k = (o.t * .35 + i / 3) % 1; c.globalAlpha = Math.sin(k * Math.PI); c.fillText('z', o.x + 28 + k * 34, o.y - 50 - k * 60); } c.globalAlpha = 1; }
    }
    for (const b of barks) { c.globalAlpha = 1 - b.t; c.strokeStyle = '#fff'; c.lineWidth = (4 + b.r / 90) * (1 - b.t) + 1; c.beginPath(); c.arc(b.x, b.y, 26 + b.t * (b.r - 26), 0, TAU); c.stroke(); } c.globalAlpha = 1;
    if (dusk > .01) { c.fillStyle = `rgba(92,44,92,${dusk * .2})`; c.fillRect(0, 0, w.W, w.H); }
  },
  glow(w) {
    const k = w.day.time === 'night' ? 1 : dusk; if (k < .02) return; const c = w.ctx, a = pen.gate + pen.half, x = pen.x + Math.cos(a) * pen.r, y = pen.y + Math.sin(a) * pen.r, R = 270, g = c.createRadialGradient(x, y, 3, x, y, R);
    g.addColorStop(0, `rgba(255,216,130,${.42 * k})`); g.addColorStop(1, 'rgba(255,180,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.fillStyle = '#fff1b8'; c.globalAlpha = k; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); c.globalAlpha = 1;
  },
};
stage('hill', scene);
window.game.debug = () => ({ home, total: herd.length, dog: { ...dog, breed: breed.id }, pen: { ...pen }, herd: herd.map(o => ({ id: o.sp.id, x: o.x, y: o.y, home: o.home, asleep: o.asleep })), fences: fences.length, charge });
