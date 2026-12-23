import { stage, clamp, lerp, angleTo, TAU, sound, book, rng } from './core.js';
import { BOATS } from './creatures.js';

const CELL = 34;
let boats = [], motes = [], gone = 0, total = 7, gulls = [], cols, rows, fx, fy, bumpHush = 0, asked = false;

const scene = {
  shape(w, r) {
    Object.assign(w, { bends: r.range(1.2, 2.3), swing: r.range(.09, .17), phase: r.range(0, TAU), rocks: Array.from({ length: r.int(4, 7) }, (_, i) => ({ u: .16 + i * .105 + r.range(-.03, .03), off: r.range(-.17, .17), r: r.range(24, 62) })) });
    w.mid = u => .5 + Math.sin(u * TAU * w.bends * .5 + w.phase) * w.swing;
    w.uv = (x, y) => w.tall ? [y / w.H, x / w.W, w.W] : [x / w.W, y / w.H, w.H];
    w.xy = (u, v) => w.tall ? [v * w.W, u * w.H] : [u * w.W, v * w.H];
    cols = Math.ceil(w.W / CELL) + 2; rows = Math.ceil(w.H / CELL) + 2; fx = new Float32Array(cols * rows); fy = new Float32Array(cols * rows);
  },
  land(x, y, w, n) {
    const [u, v, span] = w.uv(x, y), open = clamp((u - .72) / .16), half = lerp(.27 + (n(u * 5, 3) - .5) * .1, .8, open * open);
    let h = (Math.abs(v - w.mid(u)) - half) * span / 210 + (n(x / 120, y / 120) - .5) * .42 + (n(x / 45, y / 45) - .5) * .12;
    h = Math.max(h, (.045 - u) * 7 + (n(x / 80, y / 80) - .5) * .3);
    for (const k of w.rocks) { const [rx, ry] = w.xy(k.u, w.mid(k.u) + k.off); h = Math.max(h, .5 - Math.hypot(x - rx, y - ry) / k.r * .52 + (n(x / 30, y / 30) - .5) * .25); }
    return h - open * .5;
  },
  start(w) {
    const picks = rng(w.day.seed * 53).shuffle(BOATS).slice(0, total);
    boats = picks.map((b, i) => {
      let p = { x: w.W * .2, y: w.H / 2 };
      for (let k = 0; k < 300; k++) { const u = .1 + i * .072 + w.r.range(0, .06), [x, y] = w.xy(u, w.mid(u) + w.r.range(-.24, .24)); if (w.landAt(x, y) < -.13 && !boats.some(o => Math.hypot(o.x - x, o.y - y) < 80)) { p = { x, y }; break; } }
      return { b, x: p.x, y: p.y, vx: 0, vy: 0, a: w.r.range(0, TAU), spin: 0, bump: 0, away: 0 };
    });
    motes = Array.from({ length: 170 }, () => ({ x: Math.random() * w.W, y: Math.random() * w.H, life: Math.random() * 3, px: 0, py: 0 }));
    gulls = Array.from({ length: w.r.int(2, 5) }, () => ({ a: w.r.range(0, TAU), r: w.r.range(60, 170), s: w.r.range(.18, .34), k: w.r.range(.8, 1.2) }));
    say(w);
  },
  resized(w, kx, ky) { for (const o of boats) { o.x *= kx; o.y *= ky; for (let i = 0; i < 60 && w.landAt(o.x, o.y) > -.08; i++) { const [gx, gy] = w.uphill(o.x, o.y); o.x -= gx * 8; o.y -= gy * 8; } } },
  press(w) { w.splash(w.pointer.x, w.pointer.y, 22, 1.2); sound.hush(500, .4, .12); },
  update(w, dt) {
    const P = w.pointer, sp = Math.hypot(P.vx, P.vy);
    bumpHush -= dt;
    if (P.down && sp > .4) {
      const gain = Math.min(1, 26 / sp) * 15, R = 120;
      for (let j = Math.max(0, Math.floor((P.y - R) / CELL)); j <= Math.min(rows - 1, (P.y + R) / CELL); j++) for (let i = Math.max(0, Math.floor((P.x - R) / CELL)); i <= Math.min(cols - 1, (P.x + R) / CELL); i++) {
        const d = Math.hypot(i * CELL - P.x, j * CELL - P.y) / R; if (d >= 1) continue;
        const k = j * cols + i, f = (1 - d * d) * gain; fx[k] = clamp(fx[k] + P.vx * f, -330, 330); fy[k] = clamp(fy[k] + P.vy * f, -330, 330);
      }
      if (Math.random() < .5) w.splash(P.x, P.y, 17, .75); if (Math.random() < dt * 5) sound.hush(380 + sp * 12, .35, .07);
    }
    const keep = Math.exp(-dt * .62), mix = Math.min(.24, dt * 2.6);
    for (let j = 1; j < rows - 1; j++) for (let i = 1; i < cols - 1; i++) {
      const k = j * cols + i; fx[k] = keep * lerp(fx[k], (fx[k - 1] + fx[k + 1] + fx[k - cols] + fx[k + cols]) / 4, mix); fy[k] = keep * lerp(fy[k], (fy[k - 1] + fy[k + 1] + fy[k - cols] + fy[k + cols]) / 4, mix);
    }
    for (const o of boats) {
      const [cx, cy] = flow(w, o.x, o.y), [u] = w.uv(o.x, o.y), k = Math.min(1, dt * 1.9 / o.b.heavy ** .7); o.bump -= dt;
      if (!o.away) { o.vx = lerp(o.vx, cx, k); o.vy = lerp(o.vy, cy, k); }
      else { const s = 90 + o.away * 60; o.vx = lerp(o.vx, w.tall ? 0 : s, dt); o.vy = lerp(o.vy, w.tall ? s : 0, dt); o.away += dt; }
      let nx = o.x + o.vx * dt, ny = o.y + o.vy * dt; const pad = -.045 - o.b.len / 1500;
      if (!o.away && w.landAt(nx, ny) > pad) {
        const [gx, gy] = w.uphill(nx, ny), into = o.vx * gx + o.vy * gy;
        if (into > 0) { o.vx -= gx * into * 1.35; o.vy -= gy * into * 1.35; if (into > 40 && o.bump < 0 && bumpHush < 0) { o.bump = .5; bumpHush = .15; sound.note(130 / o.b.heavy ** .4, .25, .12, 'triangle', .7); w.splash(o.x, o.y, o.b.len * .5, .9); o.spin += (Math.random() - .5) * 2; } }
        const out = (w.landAt(nx, ny) - pad) * 260; nx -= gx * Math.min(6, out); ny -= gy * Math.min(6, out);
      }
      o.x = clamp(nx, 26, o.away ? 1e5 : w.W - 26); o.y = clamp(ny, 26, o.away ? 1e5 : w.H - 26);
      for (const q of boats) if (q !== o && !o.away && !q.away) { const dx = o.x - q.x, dy = o.y - q.y, d = Math.hypot(dx, dy) || 1, m = (o.b.len + q.b.len) * .4; if (d < m) { o.x += dx / d * (m - d) * .5; o.y += dy / d * (m - d) * .5; } }
      const v = Math.hypot(o.vx, o.vy); o.spin *= 1 - dt * 1.2; if (v > 9) o.spin += clamp(angleTo(o.a, Math.atan2(o.vy, o.vx)), -1, 1) * dt * Math.min(3.4, v * .045); o.a += o.spin * dt;
      if (v > 26 && Math.random() < dt * v * .11) w.splash(o.x - Math.cos(o.a) * o.b.len * .4, o.y - Math.sin(o.a) * o.b.len * .4, 11 + o.b.heavy * 3, .32);
      if (!o.away && u > .9) { o.away = .01; gone++; const fresh = book.add(o.b.id); sound.note(o.b.heavy > 1.3 ? 110 : 233, 1.3, .1, 'sawtooth'); sound.chime(294 + gone * 22); say(w, o, fresh); }
    }
    boats = boats.filter(o => o.x < w.W + 90 && o.y < w.H + 90);
  },
  draw(w, dt) {
    const c = w.ctx, pal = w.pal; c.lineCap = 'round';
    for (const m of motes) {
      const [vx, vy] = flow(w, m.x, m.y), s = Math.hypot(vx, vy); m.life -= dt; m.x += vx * dt; m.y += vy * dt;
      if (m.life < 0 || m.x < 0 || m.y < 0 || m.x > w.W || m.y > w.H || w.landAt(m.x, m.y) > -.03) { m.x = Math.random() * w.W; m.y = Math.random() * w.H; m.life = 1.5 + Math.random() * 3; continue; }
      if (s < 8) continue; c.strokeStyle = pal.sun; c.globalAlpha = clamp(s / 170) * .75 * clamp(m.life); c.lineWidth = 2; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x - vx * .13, m.y - vy * .13); c.stroke();
    }
    c.globalAlpha = 1;
    for (const o of boats) {
      const [sx, sy] = w.waves.slope(o.x, o.y), x = o.x - clamp(sx * 9, -5, 5), y = o.y - clamp(sy * 9, -5, 5), L = o.b.len;
      c.save(); c.globalAlpha = 1; c.translate(x + pal.cast[0] * .25, y + pal.cast[1] * .45); c.rotate(o.a); c.fillStyle = pal.shade; c.beginPath(); c.ellipse(0, 0, L * .5, L * (o.b.id === 'ring' || o.b.id === 'cake' ? .48 : .23), 0, 0, TAU); c.fill(); c.restore();
      c.save(); c.translate(x, y); c.rotate(o.a + Math.sin(w.t * 1.3 + L) * .04); o.b.paint(c, L); c.restore();
    }
    if (!asked && w.t > .4) { // ghost stroke: shows the gesture and the way out
      const k = (w.t * .33) % 1; c.fillStyle = pal.sun; for (let i = 0; i < 9; i++) { const kk = k - i * .022; if (kk < 0) break; const [x, y] = w.xy(.3 + kk * .3, w.mid(.3 + kk * .3)); c.globalAlpha = (1 - i / 9) * .8 * Math.sin(k * Math.PI); c.beginPath(); c.arc(x, y, 9 - i * .8, 0, TAU); c.fill(); } c.globalAlpha = 1;
      if (w.pointer.down && Math.hypot(w.pointer.vx, w.pointer.vy) > 1) asked = true;
    }
    const [hx, hy] = w.xy(.82, .4);
    for (const g of gulls) { g.a += g.s * dt; const x = hx + Math.cos(g.a) * g.r * 1.5, y = hy + Math.sin(g.a) * g.r, flap = Math.sin(w.t * 5 * g.k + g.r) * (Math.sin(w.t * .6 + g.r) > 0 ? .3 : .05); for (const under of [1, 0]) { c.save(); c.translate(x + under * 46, y + under * 62); c.rotate(g.a + TAU / 4); c.fillStyle = under ? 'rgba(10,40,60,.18)' : '#fff'; c.beginPath(); c.ellipse(0, 0, 12, 4, 0, 0, TAU); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(6, 0); c.quadraticCurveTo(3, s * 16, -9, s * (27 - flap * 30)); c.quadraticCurveTo(-5, s * 11, -4, 0); c.fill(); } if (!under) { c.fillStyle = '#ef9a35'; c.fillRect(11, -1.2, 5, 2.4); } c.restore(); } }
  },
  glow(w) {
    if (w.day.time !== 'night') return; const c = w.ctx;
    for (const o of boats) { const g = c.createRadialGradient(o.x, o.y, 2, o.x, o.y, 78); g.addColorStop(0, 'rgba(255,220,140,.36)'); g.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(o.x, o.y, 78, 0, TAU); c.fill(); }
  },
};
function flow(w, x, y) {
  const gx = clamp(x / CELL, 0, cols - 1.01), gy = clamp(y / CELL, 0, rows - 1.01), i = gx | 0, j = gy | 0, k = j * cols + i, a = gx - i, b = gy - j;
  const s = Math.sin(x * .011 + w.t * .17) * 5, q = Math.cos(y * .012 - w.t * .13) * 5;
  return [lerp(lerp(fx[k], fx[k + 1], a), lerp(fx[k + cols], fx[k + cols + 1], a), b) + q, lerp(lerp(fy[k], fy[k + 1], a), lerp(fy[k + cols], fy[k + cols + 1], a), b) + s];
}
function say(w, o, fresh) {
  const left = total - gone, way = w.tall ? 'down' : 'right';
  if (!o) w.hint(`Hold and drag to stir the water. The sea is ${way === 'down' ? 'at the bottom' : 'on the right'}.`);
  else if (left) w.hint(`${o.b.name} is away. ${fresh ? o.b.note + ' ' : ''}${left} to go.`);
  else w.hint(`${o.b.name} is away, and that's all of them. A new day brings new boats.`);
}
stage('river', scene);
window.game.debug = () => ({ gone, boats: boats.map(o => ({ id: o.b.id, x: o.x, y: o.y, away: o.away })) });
