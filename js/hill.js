import { stage, Tap, clamp, lerp, angleTo, TAU, sound, book, rng, smooth, calm } from './core.js';
import { HERD, drawBeast, drawDog } from './creatures.js';
import { contact, dim } from './solid.js';
import { drawTuft } from './scenery.js';

const dog = { x: 0, y: 0, v: 0, t: 0, yaw: .6, look: 0 }, pen = { x: 0, y: 0, r: 122, gate: 0, half: .5 };
let herd = [], home = 0, stones = [], flowers = [], tufts = [], barks = [], dusk = 0, total = 8;

const scene = {
  sorts: true, trees: 18,
  treeAt: (x, y, w) => (Math.min(x, w.W - x) < 62 || y < 96 || y > w.H - 8) && Math.hypot(x - pen.x, y - pen.y) > pen.r + 90,
  shape(w, r) {
    const side = r() < .5 ? .2 : .8, low = r() < .5;
    pen.x = w.tall ? w.W * .5 : w.W * side; pen.y = w.tall ? w.H * (low ? .7 : .28) : w.H * r.range(.4, .6);
    pen.r = w.tall ? 118 : 128; pen.gate = Math.atan2(w.H / 2 - pen.y, w.W / 2 - pen.x) + r.range(-.25, .25);
    const px = w.tall ? r.range(.3, .7) : 1 - side + (side > .5 ? r.range(.05, .2) : -r.range(.05, .2)); w.pond = { x: px * w.W, y: (w.tall ? (low ? .24 : .74) : r.range(.24, .76)) * w.H, r: r.range(70, 125), k: r.range(.7, 1.4) };
  },
  land(x, y, w, n) { const p = w.pond, d = Math.hypot((x - p.x) * p.k, (y - p.y) / p.k) / p.r; return clamp(-.62 + d * .6 + (n(x / 60, y / 60) - .5) * .3, -.8, .55) + (d > 1.8 ? (n(x / 210, y / 210) - .5) * .8 : 0) * smooth(1.8, 2.6, d); },
  start(w) {
    total = w.tall ? 7 : 9;
    herd = rng(w.day.seed * 71).shuffle(HERD).slice(0, total).map(sp => {
      let p; for (let i = 0; i < 300; i++) { p = { x: w.r.range(.1, .9) * w.W, y: w.r.range(.15, .85) * w.H }; if (w.landAt(p.x, p.y) > .16 && Math.hypot(p.x - pen.x, p.y - pen.y) > pen.r + 90) break; }
      return { sp, ...p, vx: 0, vy: 0, t: w.r.range(0, 9), asleep: !!sp.sleepy, home: false, graze: w.r.range(0, 4), panic: 0, way: w.r.range(0, TAU), yaw: w.r() < .5 ? .7 : 2.4, look: 0, cheer: 0 };
    });
    dog.x = w.W / 2; dog.y = w.H / 2;
    const r = rng(w.day.seed * 5); const n = Math.round(pen.r * .22); stones = Array.from({ length: n + 1 }, (_, i) => { const a = pen.gate + pen.half + (TAU - pen.half * 2) * i / n; return { x: Math.cos(a) * pen.r, y: Math.sin(a) * pen.r, r: r.range(15, 18.5), k: r.int(0, 1) }; });
    flowers = Array.from({ length: 26 }, () => ({ x: r() * w.W, y: r() * w.H, s: r.range(4, 6), c: r.pick(['#ffffff', '#ffe066', '#ff9db5']) })).filter(f => w.landAt(f.x, f.y) > .17 && Math.hypot(f.x - pen.x, f.y - pen.y) > pen.r + 20);
    tufts = Array.from({ length: 34 }, () => ({ x: r() * w.W, y: r() * w.H, s: r.range(9, 14) })).filter(f => w.landAt(f.x, f.y) > .17 && Math.hypot(f.x - pen.x, f.y - pen.y) > pen.r + 20);
    w.hint(`You're the dog. Walk them through the gap in the wall. ${Tap} to bark.`);
  },
  resized(w, kx, ky) {
    for (const o of herd) { if (o.home) { const a = Math.random() * TAU; o.x = pen.x + Math.cos(a) * 40; o.y = pen.y + Math.sin(a) * 40; } else { o.x *= kx; o.y *= ky; } }
    flowers = flowers.map(f => ({ ...f, x: f.x * kx, y: f.y * ky })); tufts = tufts.map(f => ({ ...f, x: f.x * kx, y: f.y * ky }));
  },
  press(w) {
    barks.push({ x: dog.x, y: dog.y, t: 0 }); sound.bark();
    for (const o of herd) { const d = Math.hypot(o.x - dog.x, o.y - dog.y); if (o.home || d > 270) continue; if (o.asleep) { o.asleep = false; w.hint(`${o.sp.name} is up. Reluctantly.`); } o.panic = 1; const k = (270 - d) * .7 * o.sp.speed; o.vx += (o.x - dog.x) / (d || 1) * k; o.vy += (o.y - dog.y) / (d || 1) * k; }
  },
  update(w, dt) {
    const P = w.pointer, tx = P.seen ? P.x : dog.x, ty = P.seen ? P.y : dog.y, dx = tx - dog.x, dy = ty - dog.y, far = Math.hypot(dx, dy), want = far < 10 ? 0 : Math.min(330, far * 3.4);
    dog.v = lerp(dog.v, want, Math.min(1, dt * 6)); if (far > 4) { dog.yaw += angleTo(dog.yaw, Math.atan2(dy, dx)) * Math.min(1, dt * 11); dog.x += dx / far * Math.min(far, dog.v * dt); dog.y += dy / far * Math.min(far, dog.v * dt); } if (far <= 14) dog.yaw += angleTo(dog.yaw, Math.cos(dog.yaw) < 0 ? 2.4 : .7) * Math.min(1, dt * 2); dog.t += dt * (.3 + dog.v / 260);
    if (w.landAt(dog.x, dog.y) < 0 && dog.v > 30 && Math.random() < dt * 12) { w.splash(dog.x, dog.y, 16, 1); if (Math.random() < .2) sound.hush(800, .2, .1); }
    const loose = herd.filter(o => !o.home); let mx = 0, my = 0; for (const o of loose) { mx += o.x; my += o.y; } mx /= loose.length || 1; my /= loose.length || 1;
    for (const o of herd) {
      o.t += dt; o.panic = Math.max(0, o.panic - dt * .9); let ax = 0, ay = 0; const ex = o.x - dog.x, ey = o.y - dog.y, d = Math.hypot(ex, ey) || 1, cx = o.x - pen.x, cy = o.y - pen.y, cd = Math.hypot(cx, cy) || 1;
      if (o.home) { o.graze -= dt; if (o.graze < 0) { o.graze = 2 + Math.random() * 5; const a = Math.random() * TAU, r = Math.random() * pen.r * .55; o.gx = pen.x + Math.cos(a) * r; o.gy = pen.y + Math.sin(a) * r; } const hx = (o.gx ?? pen.x) - o.x, hy = (o.gy ?? pen.y) - o.y, hd = Math.hypot(hx, hy); if (hd > 14) { ax = hx / hd * 60; ay = hy / hd * 60; } }
      else if (!o.asleep) {
        if (d < o.sp.nerve) { const f = (1 - d / o.sp.nerve) * 760 * o.sp.speed, turn = o.sp.contrary ? .75 * Math.sin(o.t * .5) : 0; ax += (ex * Math.cos(turn) - ey * Math.sin(turn)) / d * f; ay += (ex * Math.sin(turn) + ey * Math.cos(turn)) / d * f; o.panic = Math.max(o.panic, .3); }
        if (loose.length > 1) { const hx = mx - o.x, hy = my - o.y, hd = Math.hypot(hx, hy) || 1; if (hd > 70) { ax += hx / hd * 26 * o.sp.flock * (1 + o.panic * 2); ay += hy / hd * 26 * o.sp.flock * (1 + o.panic * 2); } }
        o.graze -= dt; if (o.graze < 0) { o.graze = 2 + Math.random() * 5; o.way = Math.random() * TAU; } if (o.graze > 3.4) { ax += Math.cos(o.way) * 34 * o.sp.speed; ay += Math.sin(o.way) * 34 * o.sp.speed; }
        const m = 78; ax += o.x < m ? (m - o.x) * 14 : o.x > w.W - m ? (w.W - m - o.x) * 14 : 0; ay += o.y < m ? (m - o.y) * 14 : o.y > w.H - m ? (w.H - m - o.y) * 14 : 0;
        const lh = w.landAt(o.x, o.y); if (lh < .12) { const [gx, gy] = w.uphill(o.x, o.y); ax += gx * (.12 - lh) * 4200; ay += gy * (.12 - lh) * 4200; }
        const atGate = Math.abs(angleTo(Math.atan2(cy, cx), pen.gate)); if (cd < pen.r + 120 && atGate < .75 && o.panic > .1) { ax -= cx / cd * 150; ay -= cy / cd * 150; const off = angleTo(Math.atan2(cy, cx), pen.gate); ax += -cy / cd * off * 170; ay += cx / cd * off * 170; }
      }
      for (const q of herd) if (q !== o) { const sx = o.x - q.x, sy = o.y - q.y, sd = Math.hypot(sx, sy) || 1, gap = (o.sp.len + q.sp.len) * .5; if (sd < gap) { ax += sx / sd * (gap - sd) * 22; ay += sy / sd * (gap - sd) * 22; } }
      const drag = Math.exp(-dt * 2.7); o.vx = (o.vx + ax * dt) * drag; o.vy = (o.vy + ay * dt) * drag; const v = Math.hypot(o.vx, o.vy), top = o.home ? 45 : 175 * o.sp.speed; if (v > top) { o.vx *= top / v; o.vy *= top / v; }
      o.x += o.vx * dt; o.y += o.vy * dt;
      const nx = o.x - pen.x, ny = o.y - pen.y, nd = Math.hypot(nx, ny) || 1, gap = Math.abs(angleTo(Math.atan2(ny, nx), pen.gate)) < pen.half - .06, thick = 26;
      if (o.home) { if (nd > pen.r - thick) { o.x = pen.x + nx / nd * (pen.r - thick); o.y = pen.y + ny / nd * (pen.r - thick); } }
      else if (!gap && Math.abs(nd - pen.r) < thick) { const k = cd >= pen.r ? pen.r + thick : pen.r - thick; o.x = pen.x + nx / nd * k; o.y = pen.y + ny / nd * k; }
      if (!o.home && nd < pen.r - 34) { o.home = true; home++; o.graze = 0; const fresh = book.add(o.sp.id); o.cheer = 1.6; sound.chime(home); sound.mumble(o.sp.voice); const left = herd.length - home; w.hint(left ? `${o.sp.name} is in. ${fresh ? o.sp.note + ' ' : ''}${left} to go.` : 'Everyone\'s in. Good dog. A new day brings a new herd.'); }
      const going = Math.hypot(o.vx, o.vy) > 14; o.yaw += angleTo(o.yaw, going ? Math.atan2(o.vy, o.vx) : Math.cos(o.yaw) < 0 ? 2.4 : .7) * Math.min(1, dt * (going ? 8 : 2)); o.cheer = Math.max(0, o.cheer - dt); o.look = lerp(o.look, d < 230 && !o.home ? clamp(angleTo(o.yaw, Math.atan2(-ey, -ex)), -.9, .9) : Math.sin(o.t * .5) * .3, Math.min(1, dt * 4));
      if (!o.asleep && Math.random() < dt * .012) sound.mumble(o.sp.voice);
    }
    dusk = lerp(dusk, home / herd.length, dt * .6); barks = barks.filter(b => (b.t += dt * 2) < 1);
  },
  draw(w) {
    const c = w.ctx, pal = w.pal, rock = w.day.time === 'night' ? ['#7c86c9', '#8f98d6'] : ['#e8e2ee', '#d3cde0'];
    for (const f of tufts) drawTuft(c, f.x, f.y, f.s, dim(pal.b, .13), calm ? 0 : Math.sin(w.t + f.x) * .08);
    for (const f of flowers) { c.fillStyle = f.c; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.beginPath(); c.arc(f.x + Math.cos(a) * f.s * .8, f.y + Math.sin(a) * f.s * .6, f.s * .62, 0, TAU); c.fill(); } c.fillStyle = '#ffa52e'; c.beginPath(); c.arc(f.x, f.y, f.s * .5, 0, TAU); c.fill(); }
    c.save(); c.translate(pen.x, pen.y); c.fillStyle = w.day.time === 'night' ? '#4d5aa8' : '#ffe08a'; c.beginPath(); c.arc(0, 0, pen.r, 0, TAU); c.fill();
    c.rotate(pen.gate); c.beginPath(); c.ellipse(pen.r * .95, 0, pen.r * .5, pen.r * .42, 0, 0, TAU); c.fill(); c.restore();
    const all = home === herd.length, wall = stones.map(s => ({ stone: s, x: pen.x + s.x, y: pen.y + s.y }));
    for (const o of [...herd, dog, ...wall, ...w.trees].sort((p, q) => p.y - q.y)) {
      if (o.stone) { const s = o.stone; for (const [z, k, col] of [[-3, 1.1, pal.shade], [3, 1, dim(rock[s.k], .3)], [14, 1, dim(rock[s.k], .3)], [17, .96, rock[s.k]]]) { c.fillStyle = col; c.beginPath(); c.ellipse(o.x, o.y - z, s.r * k, s.r * .74 * k, 0, 0, TAU); c.fill(); } continue; }
      if (o.kind) { w.drawTree(o); continue; }
      const L = o === dog ? 100 : o.sp.len * 1.9, v = o === dog ? dog.v : Math.hypot(o.vx, o.vy); c.save(); c.translate(o.x, o.y); contact(c, L, pal.shade, .27, .13); c.translate(0, -L * .36);
      if (o === dog) drawDog(c, dog.t, L, clamp(v / 160), dog.yaw, 0); else drawBeast(c, o.sp, o.t, L, { walk: clamp(v / 60), yaw: o.yaw, look: o.look, asleep: o.asleep, happy: o.home && all || o.cheer > 0 }); c.restore();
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
