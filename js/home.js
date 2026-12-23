import { stage, clamp, lerp, TAU, sound, rng, calm } from './core.js';
import { FISH, BOATS, HERD, drawFish, drawBeast, drawDog, starDot } from './creatures.js';

const COL = ['#ff6b57', '#ffc93c', '#ffffff', '#3f7fd0', '#ff8fb0', '#49b88a', '#ff9d3c', '#ffffff', '#ff6b57'];
let letters = [], isles = [], links = [], hot = -1, grabbed = null;

const scene = {
  shape(w) {
    const R = w.tall ? Math.min(w.W * .205, w.H * .115) : Math.min(w.W * .125, w.H * .19);
    const at = w.tall ? [[.27, .5], [.73, .5], [.27, .76], [.73, .76]] : [[.13, .35], [.37, .72], [.64, .72], [.87, .35]];
    isles = at.map(([x, y], i) => ({ x: x * w.W, y: y * w.H, R, i }));
  },
  land(x, y, w, n) {
    let h = -.72 + (n(x / 200, y / 200) - .5) * .5;
    for (const k of isles) {
      const dx = x - k.x, dy = y - k.y, d = Math.hypot(dx, dy) / k.R + (n(x / 55, y / 55) - .5) * .34; let v = (1 - d) * 1.35;
      if (k.i === 0) v = Math.min(v, (d - .56) * 1.7);
      if (k.i === 1) v = Math.min(v, (Math.abs(dy / k.R + Math.sin(dx / k.R * 3) * .2) - .24) * 2.2);
      if (k.i === 3) v = Math.min(v, (d - .6) * 1.7);
      h = Math.max(h, v);
    }
    return Math.max(h, -.95);
  },
  layout(w) {
    const c = w.ctx, size = w.tall ? Math.min(w.W * .255, 200) : Math.min(w.W * .135, w.H * .25), lines = w.tall ? [['Put it', .155], ['back', .29]] : [['Put it back', .27]]; let i = 0; const out = [];
    c.font = `${size}px Bagel, sans-serif`; const cx = w.W / 2;
    for (const [text, fy] of lines) { const gap = size * .035, wide = [...text].reduce((s, ch) => s + (ch === ' ' ? size * .24 : c.measureText(ch).width + gap), -gap); const k = Math.min(1, (w.W * (w.tall ? .9 : .47)) / wide); let x = cx - wide * k / 2; for (const ch of text) { const cw = ch === ' ' ? size * .24 : c.measureText(ch).width + gap; if (ch !== ' ') { out.push({ ch, hx: x + (cw - gap) * k / 2, hy: fy * w.H, size: size * k, col: COL[i % COL.length], r: size * k * .36, tilt: [-.09, .06, -.04, .1, -.07, .05, -.08, .07, -.05][i % 9] }); i++; } x += cw * k; } }
    letters = out.map((l, j) => ({ ...l, x: letters[j]?.x ?? l.hx + (calm ? 0 : (Math.random() - .5) * Math.min(300, w.W * .3)), y: letters[j]?.y ?? l.hy + (calm ? 0 : (Math.random() - .5) * 200), vx: 0, vy: 0, a: calm ? l.tilt : (Math.random() - .5) * 2, va: 0 }));
    links.forEach((a, j) => { const k = isles[j]; a.style.left = `${k.x * w.scale}px`; a.style.top = `${k.y * w.scale}px`; a.style.width = a.style.height = `${k.R * 2.1 * w.scale}px`; });
  },
  start(w) {
    links = [...document.querySelectorAll('#isles a')]; links.forEach((a, i) => { const on = () => { hot = i; }, off = () => { if (hot === i) hot = -1; }; a.addEventListener('pointerenter', on); a.addEventListener('pointerleave', off); a.addEventListener('focus', on); a.addEventListener('blur', off); });
    const r = rng(w.day.seed); w.cast = { fish: r.shuffle(FISH.filter(f => f.size[1] < 90)).slice(0, 4), boats: r.shuffle(BOATS).slice(0, 2), herd: r.shuffle(HERD).slice(0, 4), roam: Array.from({ length: 7 }, () => ({ sp: r.pick(FISH), x: r() * w.W, y: r() * w.H, a: r() * TAU, t: r() * 9, seed: r.int(0, 999) })) };
    scene.layout(w);
  },
  resized(w) { scene.layout(w); },
  press(w) {
    const P = w.pointer; grabbed = letters.find(l => Math.hypot(l.x - P.x, l.y - P.y) < l.r * 1.25) ?? null; w.splash(P.x, P.y, 30, 1.9); sound.plop(1.3);
    if (grabbed) sound.note(260 + letters.indexOf(grabbed) * 40, .6, .09); else for (const l of letters) { const dx = l.x - P.x, dy = l.y - P.y, d = Math.hypot(dx, dy) || 1; if (d < 300) { l.vx += dx / d * (300 - d) * 1.6; l.vy += dy / d * (300 - d) * 1.6; } }
  },
  release() { grabbed = null; },
  update(w, dt) {
    const P = w.pointer, sp = Math.hypot(P.vx, P.vy); if (P.seen && sp > 3 && !calm) w.splash(P.x, P.y, 13, clamp(sp / 90, .06, .3));
    for (const l of letters) {
      if (l === grabbed) { l.vx = (P.x - l.x) * 14; l.vy = (P.y - l.y) * 14; }
      else { l.vx += (l.hx - l.x) * 9 * dt; l.vy += (l.hy - l.y) * 9 * dt; const dx = l.x - P.x, dy = l.y - P.y, d = Math.hypot(dx, dy) || 1; if (P.seen && !grabbed && d < l.r * 1.5 && sp > .5 && w.t > 1) { l.vx += P.vx * 5; l.vy += P.vy * 5; l.va += (dx * P.vy - dy * P.vx) * .0011; } const [sx, sy] = w.waves.slope(l.x, l.y); l.vx -= sx * 26; l.vy -= sy * 26; }
      const drag = Math.exp(-dt * 2.3); l.vx *= drag; l.vy *= drag; l.va += (l.tilt - l.a) * 5 * dt; l.va *= Math.exp(-dt * 1.9); l.a += l.va * dt; l.x += l.vx * dt; l.y += l.vy * dt;
      for (const q of letters) if (q !== l) { const dx = l.x - q.x, dy = l.y - q.y, d = Math.hypot(dx, dy) || 1, home = Math.hypot(l.hx - q.hx, l.hy - q.hy), m = Math.min((l.r + q.r) * .95, home * .96); if (d < m) { const k = (m - d) * .3; if (l !== grabbed) { l.x += dx / d * k; l.y += dy / d * k; } if (q !== grabbed) { q.x -= dx / d * k; q.y -= dy / d * k; } } }
      if (Math.hypot(l.vx, l.vy) > 50 && Math.random() < dt * 8) w.splash(l.x, l.y, l.r * .7, .16);
    }
  },
  draw(w, dt) {
    const c = w.ctx, pal = w.pal, t = w.t;
    for (const f of w.cast.roam) { f.t += dt; f.a += Math.sin(f.t * .4 + f.seed) * dt * .5; f.x = (f.x + Math.cos(f.a) * 26 * dt + w.W) % w.W; f.y = (f.y + Math.sin(f.a) * 26 * dt + w.H) % w.H; if (w.landAt(f.x, f.y) > -.1) { f.a += dt * 2; continue; } c.save(); c.globalAlpha = .5 * clamp(-w.landAt(f.x, f.y) * 4 - .4); c.translate(f.x, f.y); c.rotate(f.a); drawFish(c, f.sp, f.t, 60, { seed: f.seed }); c.restore(); }
    isles.forEach((k, i) => {
      const s = k.R / 170, go = hot === i ? 1 : 0; k.lift = lerp(k.lift ?? 0, go, Math.min(1, dt * 7)); k.t = (k.t ?? 0) + dt * (1 + k.lift * 1.7);
      if (hot === i && !calm && Math.random() < dt * 5) { const a = Math.random() * TAU; w.splash(k.x + Math.cos(a) * k.R * 1.12, k.y + Math.sin(a) * k.R * 1.12, 18, .8); }
      c.save(); c.translate(k.x, k.y); const sh = (fn, dx = 5, dy = 8) => { c.save(); c.translate(dx, dy); fn(pal.shade); c.restore(); fn(); };
      if (i === 0) w.cast.fish.forEach((sp, j) => { const a = k.t * (.3 + j * .05) * (j % 2 ? 1 : -1) + j * 1.6, r = k.R * (.17 + j * .075); c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(a + (j % 2 ? TAU / 4 : -TAU / 4)); drawFish(c, sp, k.t, 58 * s, { seed: j }); c.restore(); });
      if (i === 1) w.cast.boats.forEach((b, j) => { const u = ((k.t * .07 + j * .5) % 1) * 2 - 1, x = u * k.R * .95, y = -Math.sin(u * 2.85) * k.R * .2; c.save(); c.globalAlpha = clamp((1 - Math.abs(u)) * 7); c.translate(x, y); c.rotate(-Math.cos(u * 2.85) * .5); sh(f => { if (f) { c.fillStyle = f; c.beginPath(); c.ellipse(0, 0, 24 * s, 11 * s, 0, 0, TAU); c.fill(); } else b.paint(c, 54 * s); }); c.restore(); });
      if (i === 2) {
        const crew = w.cast.herd.map((sp, j) => { const a = k.t * .1 + j * 1.55, r = k.R * (.36 + .12 * Math.sin(j * 2.4)); return { sp, x: Math.cos(a) * r, y: Math.sin(a) * r * .85, face: clamp(-Math.sin(a) * 5, -1, 1), L: sp.len * 1.15 * s }; });
        const a = k.t * .5; crew.push({ x: Math.cos(a) * k.R * .68, y: Math.sin(a) * k.R * .6, face: clamp(-Math.sin(a) * 5, -1, 1), L: 58 * s });
        for (const o of crew.sort((p, q) => p.y - q.y)) { c.save(); c.translate(o.x, o.y); c.fillStyle = pal.shade; c.beginPath(); c.ellipse(0, o.L * .35, o.L * .33, o.L * .085, 0, 0, TAU); c.fill(); if (o.sp) drawBeast(c, o.sp, k.t, o.L, { walk: .45, face: o.face }); else drawDog(c, k.t, o.L, .9, o.face); c.restore(); }
      }
      if (i === 3) { const g = c.createRadialGradient(0, 0, k.R * .2, 0, 0, k.R * .66); g.addColorStop(0, 'rgba(10,24,60,.94)'); g.addColorStop(.6, 'rgba(12,30,70,.86)'); g.addColorStop(1, 'rgba(16,50,96,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, k.R * .66, 0, TAU); c.fill(); }
      c.restore();
    });
    for (const l of letters) {
      c.save(); c.translate(l.x + pal.cast[0] * .4, l.y + 14 + pal.cast[1] * .5); c.rotate(l.a); face(c, l, pal.shade); c.restore();
      c.save(); c.translate(l.x, l.y + Math.sin(t * 1.4 + l.hx) * 2); c.rotate(l.a); face(c, l); c.restore();
    }
  },
  glow(w) {
    const c = w.ctx, k = isles[3], s = k.R / 170; [[-.32, .12], [-.12, -.22], [.12, .02], [.34, -.2], [.2, .3], [-.18, .34]].forEach(([x, y], j) => { const X = k.x + x * k.R, Y = k.y + y * k.R + Math.sin(k.t + j) * 3, g = c.createRadialGradient(X, Y, 1, X, Y, 30 * s); g.addColorStop(0, `rgba(255,232,150,${.5 + k.lift * .4})`); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, 30 * s, 0, TAU); c.fill(); starDot(c, X, Y, (8 + (j % 3) * 1.6) * s * (1 + k.lift * .25), k.t * .3 + j, '#fff0b4'); });
  },
};
/* Each letter is a pool float: rim, fill, seam and a wet highlight. */
function face(c, l, flat) {
  c.font = `${l.size}px Bagel, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (flat) { c.fillStyle = c.strokeStyle = flat; c.fillText(l.ch, 0, 0); return; }
  c.lineWidth = l.size * .075; c.strokeStyle = l.col === '#ffffff' ? '#d8e4ea' : 'rgba(255,255,255,.95)'; c.strokeText(l.ch, 0, 0);
  c.fillStyle = l.col; c.fillText(l.ch, 0, 0);
  c.lineWidth = l.size * .018; c.strokeStyle = l.col === '#ffffff' ? 'rgba(80,120,140,.35)' : 'rgba(0,0,0,.13)'; c.save(); c.scale(.93, .93); c.strokeText(l.ch, 0, 0); c.restore();
}
document.fonts.load('80px Bagel', 'Put it back').catch(() => {}).then(() => stage('home', scene));
