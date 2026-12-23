import { stage, Tap, clamp, lerp, angleTo, TAU, sound, book, rng, smooth } from './core.js';
import { HERD, drawBeast, drawDog } from './creatures.js';

const dog = { x: 0, y: 0, v: 0, t: 0, side: 1, face: 1 }, pen = { x: 0, y: 0, r: 122, gate: 0, half: .5 };
let herd = [], home = 0, stones = [], flowers = [], barks = [], dusk = 0, total = 8;

const scene = {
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
      return { sp, ...p, vx: 0, vy: 0, t: w.r.range(0, 9), asleep: !!sp.sleepy, home: false, graze: w.r.range(0, 4), panic: 0, way: w.r.range(0, TAU), side: 1, face: 1 };
    });
    dog.x = w.W / 2; dog.y = w.H / 2;
    const r = rng(w.day.seed * 5); stones = []; const n = Math.round(pen.r * .34);
    for (let i = 0; i <= n; i++) { const a = pen.gate + pen.half + (TAU - pen.half * 2) * i / n; for (let k = 0; k < 2; k++) stones.push({ x: Math.cos(a + r.range(-.01, .01)) * (pen.r + (k ? 7 : -5) + r.range(-2, 2)), y: Math.sin(a) * (pen.r + (k ? 7 : -5) + r.range(-2, 2)), rx: r.range(9, 14), ry: r.range(6, 9), a: a + TAU / 4 + r.range(-.4, .4), c: r.pick(['#c9c6bb', '#b4b2ab', '#dcd8cb', '#a5a69f']) }); }
    flowers = Array.from({ length: 64 }, () => ({ x: r() * w.W, y: r() * w.H, s: r.range(2, 4.2), c: r.pick(['#fff', '#ffe066', '#ff9db5', '#c5a3ff']) })).filter(f => w.landAt(f.x, f.y) > .17 && Math.hypot(f.x - pen.x, f.y - pen.y) > pen.r + 20);
    w.hint(`You're the dog. Walk them through the gap in the wall. ${Tap} to bark.`);
  },
  resized(w, kx, ky) {
    for (const o of herd) { if (o.home) { const a = Math.random() * TAU; o.x = pen.x + Math.cos(a) * 40; o.y = pen.y + Math.sin(a) * 40; } else { o.x *= kx; o.y *= ky; } }
    flowers = flowers.map(f => ({ ...f, x: f.x * kx, y: f.y * ky })); 
  },
  press(w) {
    barks.push({ x: dog.x, y: dog.y, t: 0 }); sound.note(300, .11, .16, 'sawtooth', .6); setTimeout(() => sound.note(260, .12, .13, 'sawtooth', .6), 130);
    for (const o of herd) { const d = Math.hypot(o.x - dog.x, o.y - dog.y); if (o.home || d > 270) continue; if (o.asleep) { o.asleep = false; w.hint(`${o.sp.name} is up. Reluctantly.`); } o.panic = 1; const k = (270 - d) * .7 * o.sp.speed; o.vx += (o.x - dog.x) / (d || 1) * k; o.vy += (o.y - dog.y) / (d || 1) * k; }
  },
  update(w, dt) {
    const P = w.pointer, tx = P.seen ? P.x : dog.x, ty = P.seen ? P.y : dog.y, dx = tx - dog.x, dy = ty - dog.y, far = Math.hypot(dx, dy), want = far < 10 ? 0 : Math.min(330, far * 3.4);
    dog.v = lerp(dog.v, want, Math.min(1, dt * 6)); if (far > 4) { if (Math.abs(dx) > 12) dog.side = Math.sign(dx); dog.x += dx / far * Math.min(far, dog.v * dt); dog.y += dy / far * Math.min(far, dog.v * dt); } dog.face = lerp(dog.face, dog.side, Math.min(1, dt * 12)); dog.t += dt * (.3 + dog.v / 260);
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
      for (const q of herd) if (q !== o) { const sx = o.x - q.x, sy = o.y - q.y, sd = Math.hypot(sx, sy) || 1, gap = (o.sp.len + q.sp.len) * .42; if (sd < gap) { ax += sx / sd * (gap - sd) * 22; ay += sy / sd * (gap - sd) * 22; } }
      const drag = Math.exp(-dt * 2.7); o.vx = (o.vx + ax * dt) * drag; o.vy = (o.vy + ay * dt) * drag; const v = Math.hypot(o.vx, o.vy), top = o.home ? 45 : 175 * o.sp.speed; if (v > top) { o.vx *= top / v; o.vy *= top / v; }
      o.x += o.vx * dt; o.y += o.vy * dt;
      const nx = o.x - pen.x, ny = o.y - pen.y, nd = Math.hypot(nx, ny) || 1, gap = Math.abs(angleTo(Math.atan2(ny, nx), pen.gate)) < pen.half - .06, thick = 26;
      if (o.home) { if (nd > pen.r - thick) { o.x = pen.x + nx / nd * (pen.r - thick); o.y = pen.y + ny / nd * (pen.r - thick); } }
      else if (!gap && Math.abs(nd - pen.r) < thick) { const k = cd >= pen.r ? pen.r + thick : pen.r - thick; o.x = pen.x + nx / nd * k; o.y = pen.y + ny / nd * k; }
      if (!o.home && nd < pen.r - 34) { o.home = true; home++; o.graze = 0; const fresh = book.add(o.sp.id); sound.chime(262 + home * 22); const left = herd.length - home; w.hint(left ? `${o.sp.name} is in. ${fresh ? o.sp.note + ' ' : ''}${left} to go.` : 'Everyone\'s in. Good dog. A new day brings a new herd.'); }
      if (Math.abs(o.vx) > 9) o.side = Math.sign(o.vx); o.face = lerp(o.face, o.side, Math.min(1, dt * 10));
      if (Math.random() < dt * .02) sound.note(o.sp.goose ? 340 : 210 + Math.random() * 90, .4, .035, 'sawtooth', .85);
    }
    dusk = lerp(dusk, home / herd.length, dt * .6); barks = barks.filter(b => (b.t += dt * 2) < 1);
  },
  draw(w) {
    const c = w.ctx, pal = w.pal, sh = [pal.cast[0] * .24, pal.cast[1] * .5];
    for (const f of flowers) { const s = Math.sin(w.t * 1.3 + f.x * .02) * 1.2; c.fillStyle = f.c; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(f.x + s + Math.cos(i * 1.57) * f.s * .7, f.y + Math.sin(i * 1.57) * f.s * .7, f.s * .62, 0, TAU); c.fill(); } c.fillStyle = '#f2a93b'; c.beginPath(); c.arc(f.x + s, f.y, f.s * .4, 0, TAU); c.fill(); }
    c.save(); c.translate(pen.x, pen.y);
    c.fillStyle = 'rgba(196,164,96,.5)'; c.beginPath(); c.arc(0, 0, pen.r, 0, TAU); c.fill(); const r = rng(9); c.strokeStyle = 'rgba(246,220,140,.8)'; c.lineWidth = 2; for (let i = 0; i < 90; i++) { const a = r() * TAU, d = Math.sqrt(r()) * pen.r * .85, t = r() * TAU; c.beginPath(); c.moveTo(Math.cos(a) * d, Math.sin(a) * d); c.lineTo(Math.cos(a) * d + Math.cos(t) * 9, Math.sin(a) * d + Math.sin(t) * 9); c.stroke(); }
    c.save(); c.rotate(pen.gate); c.translate(pen.r * .96, 0); c.scale(1.5, 1); const worn = c.createRadialGradient(0, 0, 0, 0, 0, pen.r * .6); worn.addColorStop(0, 'rgba(224,208,140,.85)'); worn.addColorStop(.45, 'rgba(224,208,140,.55)'); worn.addColorStop(1, 'rgba(224,208,140,0)'); c.fillStyle = worn; c.beginPath(); c.arc(0, 0, pen.r * .6, 0, TAU); c.fill(); c.restore();
    for (const under of [1, 0]) for (const s of stones) { c.fillStyle = under ? pal.shade : s.c; c.beginPath(); c.ellipse(s.x + under * sh[0], s.y + under * sh[1], s.rx, s.ry, s.a, 0, TAU); c.fill(); if (!under) { c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(s.x - 1.5, s.y - 2, s.rx * .6, s.ry * .4, s.a, 0, TAU); c.fill(); } }
    c.restore();
    const all = home === herd.length;
    for (const o of [...herd, dog].sort((p, q) => p.y - q.y)) {
      const L = o === dog ? 74 : o.sp.len * 1.45, v = o === dog ? dog.v : Math.hypot(o.vx, o.vy);
      c.save(); c.translate(o.x, o.y - L * .12);
      c.fillStyle = pal.shade; c.beginPath(); c.ellipse(L * .02, L * .35, L * .33, L * .085, 0, 0, TAU); c.fill();
      if (o === dog) drawDog(c, dog.t, L, clamp(v / 160), dog.face); else drawBeast(c, o.sp, o.t, L, { walk: clamp(v / 60), face: o.face, asleep: o.asleep, happy: o.home && all });
      c.restore();
      if (o.asleep) { c.fillStyle = '#fff'; c.font = '700 19px Rethink, sans-serif'; for (let i = 0; i < 3; i++) { const k = (o.t * .35 + i / 3) % 1; c.globalAlpha = Math.sin(k * Math.PI); c.fillText('z', o.x + 30 + k * 18 + Math.sin(k * 6) * 4, o.y - 26 - k * 38); } c.globalAlpha = 1; }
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
