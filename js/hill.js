import { stage, Tap, clamp, lerp, angleTo, TAU, sound, book, rng, smooth, calm, newDay } from './core.js';
import { HERD, drawBeast, drawDog, pace } from './creatures.js';
import { contact, dim, drawTuft } from './scenery.js';
import { openCard } from './card.js';

const dog = { x: 0, y: 0, v: 0, t: 0, step: 0, side: 1, face: 1 }, pen = { x: 0, y: 0, r: 134, gate: 0, half: .5 };
let herd = [], home = 0, stones = [], flowers = [], tufts = [], barks = [], dusk = 0, total = 8, rest = 0;

const buildWall = w => { const r = rng(w.day.seed * 5), n = Math.round(pen.r * .22); stones = Array.from({ length: n + 1 }, (_, i) => { const a = pen.gate + pen.half + (TAU - pen.half * 2) * i / n; return { x: Math.cos(a) * pen.r, y: Math.sin(a) * pen.r, r: r.range(15, 18.5), k: r.int(0, 1) }; }); return r; };
/** Where each one stands once it is in: furthest from the gate first, so nobody blocks the way. */
const slot = i => { if (i === 0) return { x: 0, y: 14 }; const n = total - 1, k = Math.ceil((i - 1) / 2) * (i % 2 ? 1 : -1), a = pen.gate + Math.PI + k * TAU / (n + .4), r = pen.r - 60; return { x: Math.cos(a) * r, y: Math.sin(a) * r + 14 }; };
/** How far from the wall one must stand so its body, drawn upwards from its feet, stays off the stones. */
const clearOf = (o, nx, ny) => Math.abs(nx) * (o.sp.len * .58 + 17) + (ny > 0 ? ny * (o.sp.len + 6) : -ny * 36);
/** The dog between two of the herd, each giving a little hop in turn. */
function portrait() {
  const [a, b] = herd.map(o => ({ sp: o.sp, L: o.sp.len * 1.45, wide: o.sp.len * 1.7 })), row = [a, { L: 84, wide: 122 }, b], sum = row.reduce((s, o) => s + o.wide, 0), k = Math.min(2.1, 600 / sum);
  let x = -sum * k / 2; for (const o of row) { o.x = x + o.wide * k / 2; x += o.wide * k; }
  return (c, t) => row.forEach((o, i) => { c.save(); c.translate(o.x, 40 - Math.max(0, Math.sin(t * 2.4 - i * .7)) ** 6 * 14); if (o.sp) drawBeast(c, o.sp, t + i, o.L * k, { face: o.x > 0 ? -1 : 1, happy: true }); else drawDog(c, t, o.L * k, 0); c.restore(); });
}

const scene = {
  sorts: true, trees: 18, near: .72,
  treeAt: (x, y, w) => (Math.min(x, w.W - x) < 62 || y < 96 || y > w.H - 8) && Math.hypot(x - pen.x, y - pen.y) > pen.r + 90,
  shape(w, r) {
    const side = r() < .5 ? .2 : .8, low = r() < .5;
    pen.r = w.tall ? 110 : clamp(w.H * .22, 142, 168); pen.x = w.tall ? w.W * .5 : w.W * side; pen.y = w.tall ? low ? w.floor - pen.r - 30 : pen.r + 116 : w.H * r.range(.4, .6);
    pen.gate = Math.atan2(w.H / 2 - pen.y, w.W / 2 - pen.x) + r.range(-.25, .25);
    const px = w.tall ? r.range(.3, .7) : 1 - side + (side > .5 ? r.range(.05, .2) : -r.range(.05, .2)); w.pond = { x: px * w.W, y: (w.tall ? (low ? .26 : .8) : r.range(.24, .76)) * w.floor, r: w.tall ? r.range(60, 90) : r.range(70, 125), k: r.range(.7, 1.4) };
  },
  land(x, y, w, n) { const p = w.pond, d = Math.hypot((x - p.x) * p.k, (y - p.y) / p.k) / p.r; return clamp(-.62 + d * .6 + (n(x / 60, y / 60) - .5) * .3, -.8, .55) + (d > 1.8 ? (n(x / 210, y / 210) - .5) * .8 : 0) * smooth(1.8, 2.6, d); },
  start(w) {
    total = w.tall ? 5 : 8;
    const put = [{ x: w.W / 2, y: w.H / 2 }];
    herd = rng(w.day.seed * 71).shuffle(HERD).slice(0, total).map(sp => {
      let p; for (let i = 0; i < 300; i++) { p = { x: w.r.range(.1, .9) * w.W, y: w.r.range(.15, w.tall ? .95 : .85) * w.floor }; if (w.landAt(p.x, p.y) > .16 && Math.hypot(p.x - pen.x, p.y - pen.y) > pen.r + 90 && put.every(o => Math.hypot(o.x - p.x, o.y - p.y) > 120)) break; } put.push(p);
      return { sp, ...p, vx: 0, vy: 0, step: 0, t: w.r.range(0, 9), asleep: !!sp.sleepy, home: false, graze: w.r.range(0, 4), panic: 0, way: w.r.range(0, TAU), side: w.r() < .5 ? 1 : -1, face: 1, cheer: 0 };
    });
    dog.x = w.W / 2; dog.y = w.floor / 2;
    const r = buildWall(w);
    flowers = Array.from({ length: 26 }, () => ({ x: r() * w.W, y: r() * w.H, s: r.range(4, 6), c: r.pick(['#ffffff', '#ffe066', '#ff9db5']) })).filter(f => w.landAt(f.x, f.y) > .17 && Math.hypot(f.x - pen.x, f.y - pen.y) > pen.r + 20);
    tufts = Array.from({ length: 34 }, () => ({ x: r() * w.W, y: r() * w.H, s: r.range(9, 14) })).filter(f => w.landAt(f.x, f.y) > .17 && Math.hypot(f.x - pen.x, f.y - pen.y) > pen.r + 20);
    w.hint(`You're the dog. Walk them through the gap in the wall. ${Tap} to bark.`);
  },
  resized(w, kx, ky) {
    buildWall(w);
    for (const o of herd) { if (o.home) { const s = slot(o.place); o.x = pen.x + s.x; o.y = pen.y + s.y; o.graze = 0; } else { o.x *= kx; o.y *= ky; } }
    flowers = flowers.map(f => ({ ...f, x: f.x * kx, y: f.y * ky })); tufts = tufts.map(f => ({ ...f, x: f.x * kx, y: f.y * ky }));
  },
  press(w) {
    barks.push({ x: dog.x, y: dog.y, t: 0 }); const nap = herd.find(o => o.asleep && !o.home && Math.hypot(o.x - dog.x, o.y - dog.y) <= 270); sound.fx('bark'); if (nap) setTimeout(() => sound.fx('wake'), 340);
    for (const o of herd) { const d = Math.hypot(o.x - dog.x, o.y - dog.y); if (o.home || d > 270) continue; if (o.asleep) { o.asleep = false; w.hint(`${o.sp.name} is up. Reluctantly.`); } o.panic = 1; const k = (270 - d) * .7 * o.sp.speed; o.vx += (o.x - dog.x) / (d || 1) * k; o.vy += (o.y - dog.y) / (d || 1) * k; }
  },
  update(w, dt) {
    const P = w.pointer, tx = P.seen ? P.x : dog.x, ty = P.seen ? w.tall ? clamp(P.y, 110, w.floor - 8) : P.y : dog.y, dx = tx - dog.x, dy = ty - dog.y, far = Math.hypot(dx, dy), want = far < 10 ? 0 : Math.min(330, far * 3.4);
    dog.v = lerp(dog.v, want, Math.min(1, dt * 6)); if (far > 4) { if (Math.abs(dx) > 12) dog.side = Math.sign(dx); dog.x += dx / far * Math.min(far, dog.v * dt); dog.y += dy / far * Math.min(far, dog.v * dt); } dog.face = lerp(dog.face, dog.side, Math.min(1, dt * 14)); dog.t += dt * (.3 + dog.v / 260); dog.step += pace(dog.v, 84, 15) * dt;
    const wall = Math.hypot(dog.x - pen.x, dog.y - pen.y), side = Math.atan2(dog.y - pen.y, dog.x - pen.x); const up = dog.z; dog.z = Math.abs(angleTo(side, pen.gate)) < pen.half ? 0 : 46 * smooth(52, 8, Math.abs(wall - pen.r)); if (!up && dog.z) sound.fx('hop');
    for (const o of herd) { const x = dog.x - o.x, y = dog.y - o.y, d = Math.hypot(x, y) || 1, gap = 34 + o.sp.len * .6; if (d < gap && !dog.z) { dog.x += x / d * (gap - d) * Math.min(1, dt * 12); dog.y += y / d * (gap - d) * Math.min(1, dt * 12); } }
    if (dog.v > 60 && !dog.z && (dog.pace = (dog.pace ?? 0) + dt * dog.v) > 85) { dog.pace = 0; sound.fx(w.landAt(dog.x, dog.y) > 0 ? 'step' : 'paddle'); }
    if (w.landAt(dog.x, dog.y) < 0 && dog.v > 30 && Math.random() < dt * 12) w.splash(dog.x, dog.y, 16, 1);
    const wet = !dog.z && w.landAt(dog.x, dog.y) < -.03; if (wet !== !!dog.wet && Math.abs(w.landAt(dog.x, dog.y)) > .03) { dog.wet = wet; if (wet) sound.fx('wade'); else if (w.t - (dog.shook ?? -9) > 3) { dog.shook = w.t; sound.fx('shake'); } if (wet) w.splash(dog.x, dog.y, 34, 1.4); }
    const loose = herd.filter(o => !o.home); let mx = 0, my = 0; for (const o of loose) { mx += o.x; my += o.y; } mx /= loose.length || 1; my /= loose.length || 1;
    for (const o of herd) {
      o.t += dt; o.panic = Math.max(0, o.panic - dt * .9); let ax = 0, ay = 0; const ex = o.x - dog.x, ey = o.y - dog.y, d = Math.hypot(ex, ey) || 1, cx = o.x - pen.x, cy = o.y - pen.y, cd = Math.hypot(cx, cy) || 1;
      if (o.home) { o.graze -= dt; if (o.graze < 0) { o.graze = 2 + Math.random() * 5; const s = slot(o.place); o.gx = pen.x + s.x; o.gy = pen.y + s.y; } const hx = (o.gx ?? pen.x) - o.x, hy = (o.gy ?? pen.y) - o.y, hd = Math.hypot(hx, hy); if (hd > 3) { ax = hx * 9; ay = hy * 9; } }
      else if (!o.asleep) {
        if (d < o.sp.nerve) { const f = (1 - d / o.sp.nerve) * 760 * o.sp.speed, turn = o.sp.contrary ? .75 * Math.sin(o.t * .5) : 0; ax += (ex * Math.cos(turn) - ey * Math.sin(turn)) / d * f; ay += (ex * Math.sin(turn) + ey * Math.cos(turn)) / d * f; o.panic = Math.max(o.panic, .3); }
        if (loose.length > 1) { const hx = mx - o.x, hy = my - o.y, hd = Math.hypot(hx, hy) || 1; if (hd > 70) { ax += hx / hd * 26 * o.sp.flock * (1 + o.panic * 2); ay += hy / hd * 26 * o.sp.flock * (1 + o.panic * 2); } }
        o.graze -= dt; if (o.graze < 0) { o.graze = 2 + Math.random() * 5; o.way = Math.random() * TAU; } if (o.graze > 3.4) { ax += Math.cos(o.way) * 34 * o.sp.speed; ay += Math.sin(o.way) * 34 * o.sp.speed; }
        const m = w.tall ? 66 : 92, low = w.floor - (w.tall ? 26 : m); ax += o.x < m ? (m - o.x) * 14 : o.x > w.W - m ? (w.W - m - o.x) * 14 : 0; ay += o.y < 125 ? (125 - o.y) * 14 : o.y > low ? (low - o.y) * 14 : 0;
        const lh = w.landAt(o.x, o.y); if (lh < .12) { const [gx, gy] = w.uphill(o.x, o.y); ax += gx * (.12 - lh) * 4200; ay += gy * (.12 - lh) * 4200; }
        const atGate = Math.abs(angleTo(Math.atan2(cy, cx), pen.gate)); if (cd < pen.r + 160 && atGate < .85 && o.panic > .1) { ax -= cx / cd * 150; ay -= cy / cd * 150; const off = angleTo(Math.atan2(cy, cx), pen.gate); ax += -cy / cd * off * 170; ay += cx / cd * off * 170; }
      }
      if (!o.home) for (const q of herd) if (q !== o) { const sx = o.x - q.x, sy = o.y - q.y, sd = Math.hypot(sx, sy) || 1, gap = (o.sp.len + q.sp.len) * .62; if (sd < gap) { const push = (gap - sd) * (q.home || o.asleep ? 0 : q.asleep ? 1 : .5) * Math.min(1, dt * 14); o.x += sx / sd * push; o.y += sy / sd * push; } }
      const drag = Math.exp(-dt * 2.7); o.vx = (o.vx + ax * dt) * drag; o.vy = (o.vy + ay * dt) * drag; const v = Math.hypot(o.vx, o.vy), top = o.home ? 45 : 175 * o.sp.speed; if (v > top) { o.vx *= top / v; o.vy *= top / v; }
      o.x += o.vx * dt; o.y += o.vy * dt; o.step += pace(Math.min(v, top), o.sp.len * 1.45) * dt;
      const nx = o.x - pen.x, ny = o.y - pen.y, nd = Math.hypot(nx, ny) || 1, gap = Math.abs(angleTo(Math.atan2(ny, nx), pen.gate)) < pen.half - .06, thick = 26;
      if (o.home) { if (nd > pen.r - thick) { o.x = pen.x + nx / nd * (pen.r - thick); o.y = pen.y + ny / nd * (pen.r - thick); } }
      else if (!gap && cd >= pen.r + thick && nd < pen.r + clearOf(o, nx / nd, ny / nd)) { const k = Math.min(pen.r + clearOf(o, nx / nd, ny / nd) - nd, 200 * dt); o.x += nx / nd * k; o.y += ny / nd * k; }
      else if (!gap && Math.abs(nd - pen.r) < thick) { const k = cd >= pen.r ? pen.r + thick : pen.r - thick; o.x = pen.x + nx / nd * k; o.y = pen.y + ny / nd * k; }
      if (!o.home && nd < pen.r - 34) { o.home = true; o.place = home++; o.graze = 0; const fresh = book.add(o.sp.id); o.cheer = 1.6; const left = herd.length - home; if (left) sound.fx('home', [home, o.sp.build ?? o.sp.id]); else sound.fx('finale'); const nap = herd.every(q => q.home || q.asleep) && herd.find(q => q.asleep && !q.home); w.hint(nap ? `${nap.sp.name} is asleep. Go close and ${Tap.toLowerCase()} to bark.` : left ? `${o.sp.name} is in. ${fresh ? o.sp.note + ' ' : ''}${left} to go.` : 'Everyone\'s in.'); }
      if (Math.abs(o.vx) > 9) o.side = Math.sign(o.vx); o.face = lerp(o.face, o.side, Math.min(1, dt * 12)); o.cheer = Math.max(0, o.cheer - dt);
      if (!o.asleep && Math.random() < dt * .018) sound.fx('voice', o.sp.build ?? o.sp.id);
    }
    if (home === herd.length) { const was = rest; rest += dt; if (was < 2.4 && rest >= 2.4) { w.hint(''); openCard({ title: 'Everyone\'s in', note: 'Good dog.', action: 'New herd', done: () => newDay(), paint: portrait() }); } }
    dusk = lerp(dusk, home / herd.length, dt * .6); barks = barks.filter(b => (b.t += dt * 2) < 1);
  },
  draw(w) {
    const c = w.ctx, pal = w.pal, rock = w.day.time === 'night' ? ['#7c86c9', '#8f98d6'] : ['#e8e2ee', '#d3cde0'];
    for (const f of tufts) drawTuft(c, f.x, f.y, f.s, dim(pal.b, .13), calm ? 0 : Math.sin(w.t + f.x) * .08);
    for (const f of flowers) { c.fillStyle = f.c; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.beginPath(); c.arc(f.x + Math.cos(a) * f.s * .8, f.y + Math.sin(a) * f.s * .6, f.s * .62, 0, TAU); c.fill(); } c.fillStyle = '#ffa52e'; c.beginPath(); c.arc(f.x, f.y, f.s * .5, 0, TAU); c.fill(); }
    c.save(); c.translate(pen.x, pen.y); c.fillStyle = w.day.time === 'night' ? '#4d5aa8' : '#ffe08a'; c.beginPath(); c.arc(0, 0, pen.r, 0, TAU); c.fill();
    c.rotate(pen.gate); c.beginPath(); c.ellipse(pen.r * .9, 0, pen.r * .2, pen.r * .42, 0, 0, TAU); c.fill(); c.restore();
    const all = home === herd.length, wall = stones.map(s => ({ stone: s, x: pen.x + s.x, y: pen.y + s.y }));
    for (const o of [...herd, dog, ...wall, ...w.trees].sort((p, q) => p.y + (p.z ?? 0) * 2 - q.y - (q.z ?? 0) * 2)) {
      if (o.stone) { const s = o.stone; for (const [z, k, col] of [[-3, 1.1, pal.shade], [3, 1, dim(rock[s.k], .3)], [14, 1, dim(rock[s.k], .3)], [17, .96, rock[s.k]]]) { c.fillStyle = col; c.beginPath(); c.ellipse(o.x, o.y - z, s.r * k, s.r * .74 * k, 0, 0, TAU); c.fill(); } continue; }
      if (o.kind) { w.drawTree(o); continue; }
      const L = o === dog ? 84 : o.sp.len * 1.45, v = o === dog ? dog.v : Math.hypot(o.vx, o.vy); c.save(); c.translate(o.x, o.y); contact(c, L, pal.shade, .27, .13); c.translate(0, -L * .36 - (o.z ?? 0));
      if (o === dog) drawDog(c, dog.t, L, clamp(v / 160), dog.face, dog.step); else drawBeast(c, o.sp, o.t, L, { walk: clamp((v - 3) / 25), step: o.step, face: o.face, asleep: o.asleep, happy: o.home && all || o.cheer > 0 }); c.restore();
      if (o.asleep) { c.fillStyle = '#fff'; c.font = '800 24px Rethink, sans-serif'; for (let i = 0; i < 3; i++) { const k = (o.t * .35 + i / 3) % 1; c.globalAlpha = Math.sin(k * Math.PI); c.fillText('z', o.x + 28 + k * 34, o.y - 50 - k * 60); } c.globalAlpha = 1; }
    }
    for (const b of barks) { c.globalAlpha = 1 - b.t; c.strokeStyle = '#fff'; c.lineWidth = 4 * (1 - b.t) + 1; c.beginPath(); c.arc(b.x, b.y, 26 + b.t * 230, 0, TAU); c.stroke(); } c.globalAlpha = 1;
    if (dusk > .01) { c.fillStyle = `rgba(92,44,92,${dusk * .2})`; c.fillRect(0, 0, w.W, w.H); }
  },
  glow(w) {
    const k = w.day.time === 'night' ? 1 : dusk; if (k < .02) return; const c = w.ctx, a = pen.gate + pen.half, x = pen.x + Math.cos(a) * pen.r, y = pen.y + Math.sin(a) * pen.r, R = 270, g = c.createRadialGradient(x, y, 3, x, y, R);
    g.addColorStop(0, `rgba(255,216,130,${.42 * k})`); g.addColorStop(1, 'rgba(255,180,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.fillStyle = '#fff1b8'; c.globalAlpha = k; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); c.globalAlpha = 1;
  },
};
stage('hill', scene);
window.game.debug = () => ({ home, total: herd.length, dog: { ...dog }, pen: { ...pen }, herd: herd.map(o => ({ id: o.sp.id, x: o.x, y: o.y, home: o.home, asleep: o.asleep })) });
