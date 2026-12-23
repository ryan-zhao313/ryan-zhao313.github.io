import { stage, clamp, lerp, TAU, sound, book, rng, smooth } from './core.js';
import { SHAPES, starDot } from './creatures.js';

let shape, gaps = [], stars = [], held = null, done = 0, order = [], round = 0, sky = [], sparks = [], drifting = [], flash = 0, SIZE = 300, box = {};

function layout(w) { box = { x: w.W / 2, y: w.H * (w.tall ? .34 : .37), w: Math.min(w.W * .66, 640), h: Math.min(w.H * .42, 390) }; }
const gapAt = ([x, y]) => ({ x: box.x + (x - .5) * box.w, y: box.y + (y - .5) * box.h });
function deal(w) {
  shape = order[round++ % order.length]; done = 0; flash = 0; layout(w);
  gaps = shape.pts.map(p => ({ p, ...gapAt(p), full: false }));
  const n = gaps.length;
  stars = gaps.map((g, i) => ({ x: w.W * (.5 + (i - (n - 1) / 2) * Math.min(.1, .76 / n)), y: w.H * (w.tall ? .76 : .81) + Math.sin(i * 2.1) * 26, vx: 0, vy: 0, r: 15, spin: i, hop: 0, set: null, born: -i * .18 }));
  w.hint(round === 1 ? 'Pull a star back, then let go to fling it into a gap.' : 'A few more have fallen.');
}
const scene = {
  time: 'night', weather: 'clear', words: 'Night, very still', again: 'New sky',
  shape(w, r) { w.edge = r.range(.02, .07); },
  land(x, y, w, n) { const e = Math.min(x, w.W - x, y * 1.1, w.H - y) / Math.min(w.W, w.H); return .2 + w.edge - e * 4.2 + (n(x / 130, y / 130) - .5) * .5 + (n(x / 40, y / 40) - .5) * .16; },
  start(w) {
    const r = rng(w.day.seed * 3); order = r.shuffle(SHAPES); const have = book.all(); order.sort((a, b) => !!have[a.id] - !!have[b.id]);
    sky = Array.from({ length: 230 }, () => ({ x: r(), y: r(), s: r() ** 3 * 1.9 + .5, p: r() * TAU })); drifting = Array.from({ length: 13 }, () => ({ x: r(), y: r(), p: r() * TAU })); deal(w);
  },
  resized(w, kx, ky) { layout(w); gaps.forEach(g => Object.assign(g, gapAt(g.p))); for (const s of stars) if (s.set) { s.x = s.set.x; s.y = s.set.y; } else { s.x *= kx; s.y *= ky; } held = null; },
  press(w) {
    const P = w.pointer; let best = null, bd = 62; for (const s of stars) if (!s.set && s.born >= 0) { const d = Math.hypot(s.x - P.x, s.y - P.y); if (d < bd) { bd = d; best = s; } }
    if (best) { held = best; held.ox = P.x; held.oy = P.y; best.vx = best.vy = 0; sound.note(330, .3, .06); } else { w.splash(P.x, P.y, 20, 1.3); sound.plop(1.2); }
  },
  release(w) {
    if (!held) return; const P = w.pointer, dx = held.ox - P.x, dy = held.oy - P.y, d = Math.hypot(dx, dy);
    if (d > 12) { const v = Math.min(d, 190) * 6.1; held.vx = dx / d * v; held.vy = dy / d * v; held.hop = 0; sound.note(420, .5, .08, 'triangle', 2); w.splash(held.x, held.y, 20, 1.6); } held = null;
  },
  update(w, dt) {
    for (const s of stars) {
      if (s.born < 0) { s.born += dt; if (s.born >= 0) { w.splash(s.x, s.y, 20, 1.9); sound.plop(.8); } continue; }
      if (s.set) { s.x = lerp(s.x, s.set.x, Math.min(1, dt * 9)); s.y = lerp(s.y, s.set.y, Math.min(1, dt * 9)); continue; }
      if (s === held) continue;
      const v = Math.hypot(s.vx, s.vy), drag = Math.exp(-dt * 1.35); s.vx *= drag; s.vy *= drag; s.spin += v * dt * .012;
      for (const g of gaps) if (!g.full) {
        const dx = g.x - s.x, dy = g.y - s.y, d = Math.hypot(dx, dy) || 1;
        if (d < 95) { const f = (1 - d / 95) * 2100; s.vx += dx / d * f * dt; s.vy += dy / d * f * dt; s.vx *= 1 - dt * 3; s.vy *= 1 - dt * 3; }
        if (d < 26 && v < 560) { g.full = true; s.set = g; done++; sound.note(392 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][done - 1] / 12), 2, .11); w.splash(g.x, g.y, 24, 1.9); for (let i = 0; i < 14; i++) sparks.push({ x: g.x, y: g.y, a: Math.random() * TAU, v: 40 + Math.random() * 120, t: 0 }); if (done === gaps.length) finish(w); else if (done === 1) w.hint(`That's one. ${gaps.length - 1} gaps left.`); break; }
      }
      s.x += s.vx * dt; s.y += s.vy * dt; s.hop += v * dt; if (s.hop > 58) { s.hop = 0; if (v > 60) { w.splash(s.x, s.y, 13, clamp(v / 500, .25, 1.1)); if (v > 200) sound.note(500 + v * .4, .12, .03); } }
      if (w.landAt(s.x, s.y) > -.06) { const [gx, gy] = w.uphill(s.x, s.y), into = s.vx * gx + s.vy * gy; if (into > 0) { s.vx -= gx * into * 1.7; s.vy -= gy * into * 1.7; sound.note(160, .15, .06, 'triangle'); } s.x -= gx * 3; s.y -= gy * 3; }
      s.x = clamp(s.x, 24, w.W - 24); s.y = clamp(s.y, 24, w.H - 24);
      for (const q of stars) if (q !== s && !q.set && q !== held && q.born >= 0) { const dx = s.x - q.x, dy = s.y - q.y, d = Math.hypot(dx, dy) || 1; if (d < 32) { const push = (32 - d) / 2; s.x += dx / d * push; s.y += dy / d * push; q.x -= dx / d * push; q.y -= dy / d * push; const imp = (q.vx - s.vx) * dx / d + (q.vy - s.vy) * dy / d; if (imp > 0) { s.vx += dx / d * imp * .9; s.vy += dy / d * imp * .9; q.vx -= dx / d * imp * .9; q.vy -= dy / d * imp * .9; sound.note(880, .2, .04); } } }
    }
    sparks = sparks.filter(p => (p.t += dt * 1.3) < 1); if (done === gaps.length) { flash += dt; if (flash > 6.5) deal(w); }
  },
  draw() {},
  glow(w, dt) {
    const c = w.ctx;
    for (const s of sky) { const x = s.x * w.W, y = s.y * w.H; if (w.landAt(x, y) > -.08) continue; const [sx, sy] = w.waves.slope(x, y); c.globalAlpha = .35 + .4 * Math.sin(w.t * .8 + s.p) ** 2; c.fillStyle = '#dbe9ff'; c.beginPath(); c.arc(x - clamp(sx * 40, -14, 14), y - clamp(sy * 40, -14, 14), s.s, 0, TAU); c.fill(); }
    c.globalAlpha = 1; const all = done === gaps.length, glowUp = all ? smooth(0, 1.6, flash) * (1 - smooth(5.6, 6.5, flash)) : 0;
    shape.lines.forEach(([a, b]) => {
      const A = gaps[a], B = gaps[b], lit = A.full && B.full; c.setLineDash(lit ? [] : [2, 13]); c.lineCap = 'round'; c.lineWidth = lit ? 2.4 + glowUp * 2.4 : 2; c.strokeStyle = lit ? `rgba(214,230,255,${.65 + glowUp * .35})` : 'rgba(190,215,255,.34)';
      const n = 14; c.beginPath(); for (let k = 0; k <= n; k++) { const x = lerp(A.x, B.x, k / n), y = lerp(A.y, B.y, k / n), [sx, sy] = w.waves.slope(x, y); c.lineTo(x - clamp(sx * 30, -10, 10), y - clamp(sy * 30, -10, 10)); } c.stroke();
    });
    c.setLineDash([]); gaps.forEach((g, i) => { if (g.full) return; c.strokeStyle = 'rgba(214,230,255,.85)'; c.lineWidth = 2; c.beginPath(); c.arc(g.x, g.y, 17 + Math.sin(w.t * 2 + i) * 2.2, 0, TAU); c.stroke(); });
    if (held) {
      const P = w.pointer, dx = held.ox - P.x, dy = held.oy - P.y, d = Math.hypot(dx, dy), pull = Math.min(d, 190);
      if (d > 12) { const ux = dx / d, uy = dy / d, reach = pull * 6.1 / 1.35; for (let i = 1; i <= 16; i++) { const k = i / 16; c.globalAlpha = (1 - k) * .9 + .1; c.fillStyle = '#fff6cf'; c.beginPath(); c.arc(held.x + ux * reach * k, held.y + uy * reach * k, 4.4 - k * 2.6, 0, TAU); c.fill(); } c.globalAlpha = .55; c.lineWidth = 3; c.strokeStyle = '#fff6cf'; c.beginPath(); c.moveTo(held.x, held.y); c.lineTo(held.x - ux * pull * .45, held.y - uy * pull * .45); c.stroke(); c.globalAlpha = 1; }
    }
    for (const s of stars) {
      if (s.born < 0) continue; const [sx, sy] = w.waves.slope(s.x, s.y), y = s.y + (s.set ? 0 : Math.sin(w.t * 1.6 + s.spin) * 2.5) - clamp(sy * 14, -7, 7), x = s.x - clamp(sx * 14, -7, 7), R = s.r * (s.set ? .82 + glowUp * .35 : 1), g = c.createRadialGradient(x, y, 2, x, y, R * 4.4);
      g.addColorStop(0, 'rgba(255,232,150,.62)'); g.addColorStop(.35, 'rgba(255,214,120,.2)'); g.addColorStop(1, 'rgba(255,200,100,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, R * 4.4, 0, TAU); c.fill(); starDot(c, x, y, R, s.spin * .3 + w.t * .05, s === held ? '#fff' : '#fff0b4');
      if (!s.set) { c.fillStyle = '#7a5a1c'; for (const k of [-1, 1]) { c.beginPath(); c.arc(x + k * R * .24, y - R * .02, R * .085, 0, TAU); c.fill(); } }
    }
    for (const p of sparks) { const e = 1 - (1 - p.t) ** 2; c.globalAlpha = 1 - p.t; starDot(c, p.x + Math.cos(p.a) * p.v * e, p.y + Math.sin(p.a) * p.v * e, 3.4, p.a); } c.globalAlpha = 1;
    for (const f of drifting) { f.x += Math.sin(w.t * .3 + f.p) * dt * .012; f.y += Math.cos(w.t * .23 + f.p * 2) * dt * .012; const x = f.x * w.W, y = f.y * w.H; if (w.landAt(x, y) < 0) continue; c.globalAlpha = Math.max(0, Math.sin(w.t * 1.1 + f.p)) * .9; const g = c.createRadialGradient(x, y, 0, x, y, 17); g.addColorStop(0, '#f1ff9a'); g.addColorStop(.2, 'rgba(214,255,120,.6)'); g.addColorStop(1, 'rgba(200,255,100,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 17, 0, TAU); c.fill(); } c.globalAlpha = 1;
  },
};
function finish(w) { const fresh = book.add(shape.id); setTimeout(() => sound.chime(523), 350); w.hint(`${shape.name}. ${shape.note}${fresh ? ' It\'s in your book.' : ''}`); }
stage('stars', scene);
window.game.debug = () => ({ done, shape: shape.id, gaps: gaps.map(g => ({ x: g.x, y: g.y, full: g.full })), stars: stars.map(s => ({ x: s.x, y: s.y, set: !!s.set, v: Math.hypot(s.vx, s.vy) })) });
