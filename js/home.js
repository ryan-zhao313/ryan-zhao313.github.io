import { stage, clamp, lerp, TAU, sound, rng, calm } from './core.js';
import { contact, dim } from './solid.js';
import { FISH, BOATS, HERD, drawFish, drawBeast, drawDog, drawBoat, starDot } from './creatures.js';

const COL = ['#ff6b57', '#ffc93c', '#35b56a', '#2f86ee', '#ff7fae', '#35b56a', '#ff9a2e', '#8f6bea', '#ff6b57'];
let letters = [], isles = [], links = [], hot = -1, over = null;

const scene = {
  trees: 16,
  treeAt: (x, y, w) => isles.some(k => { const d = Math.hypot(x - k.x, y - k.y) / k.R; return d < 1 && y < k.y + k.R * .45 && (k.i !== 2 || d > .62); }),
  shape(w) {
    const R = w.tall ? Math.min(w.W * .205, w.H * .115) : Math.min(w.W * .125, w.H * .19);
    const at = w.tall ? [[.27, .5], [.73, .5], [.27, .76], [.73, .76]] : [[.13, .35], [.37, .72], [.64, .72], [.87, .35]];
    isles = at.map(([x, y], i) => ({ x: x * w.W, y: y * w.H, R, i }));
  },
  land(x, y, w, n) {
    let h = -.72 + (n(x / 200, y / 200) - .5) * .5;
    for (const k of isles) {
      const dx = x - k.x, dy = y - k.y, d = Math.hypot(dx, dy) / k.R + (n(x / 90, y / 90) - .5) * .3; let v = (1 - d) * 1.35;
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
    letters = out.map((l, j) => ({ ...l, age: letters[j]?.age ?? (calm ? 9 : -.15 - j * .07), hop: letters[j] ? 0 : 1 }));
    links.forEach((a, j) => { const k = isles[j]; a.style.left = `${k.x * w.scale}px`; a.style.top = `${k.y * w.scale}px`; a.style.width = a.style.height = `${k.R * 2.1 * w.scale}px`; });
  },
  start(w) {
    links = [...document.querySelectorAll('#isles a')]; links.forEach((a, i) => { const on = () => { hot = i; }, off = () => { if (hot === i) hot = -1; }; a.addEventListener('pointerenter', on); a.addEventListener('pointerleave', off); a.addEventListener('focus', on); a.addEventListener('blur', off); });
    const r = rng(w.day.seed); w.cast = { fish: r.shuffle(FISH.filter(f => f.size[1] < 90)).slice(0, 4), boats: r.shuffle(BOATS).slice(0, 2), herd: r.shuffle(HERD).slice(0, 4), roam: Array.from({ length: 5 }, () => ({ sp: r.pick(FISH), x: r() * w.W, y: r() * w.H, a: r() * TAU, t: r() * 9, seed: r.int(0, 999) })) };
    scene.layout(w);
  },
  resized(w) { scene.layout(w); },
  press(w) {
    const P = w.pointer, l = at(P); if (l) { poke(l, 1.25); sound.pick(letters.indexOf(l), .14); } else { w.splash(P.x, P.y, 30); sound.plop(1.2); }
  },
  update(w, dt) {
    const l = w.pointer.seen ? at(w.pointer) : null; if (l && l !== over && !w.pointer.down) { poke(l, .7); sound.pick(letters.indexOf(l), .05); } over = l;
    for (const q of letters) { const was = q.age; q.age += dt; if (was < 0 && q.age >= 0) sound.tick(); }
  },
  draw(w, dt) {
    const c = w.ctx, pal = w.pal, t = w.t;
    for (const f of w.cast.roam) { f.t += dt; f.a += Math.sin(f.t * .4 + f.seed) * dt * .5; f.x = (f.x + Math.cos(f.a) * 26 * dt + w.W) % w.W; f.y = (f.y + Math.sin(f.a) * 26 * dt + w.H) % w.H; if (w.landAt(f.x, f.y) > -.1) { f.a += dt * 2; continue; } c.save(); c.globalAlpha = .5 * clamp(-w.landAt(f.x, f.y) * 4 - .4); c.translate(f.x, f.y); c.rotate(f.a); drawFish(c, f.sp, f.t, 60, { seed: f.seed }); c.restore(); }
    isles.forEach((k, i) => {
      const s = k.R / 170, go = hot === i ? 1 : 0; k.lift = lerp(k.lift ?? 0, go, Math.min(1, dt * 7)); k.t = (k.t ?? 0) + dt * (1 + k.lift * 1.7);
      if (hot === i && !calm && Math.random() < dt * 5) { const a = Math.random() * TAU; w.splash(k.x + Math.cos(a) * k.R * 1.12, k.y + Math.sin(a) * k.R * 1.12, 18, .8); }
      c.save(); c.translate(k.x, k.y); const sh = (fn, dx = 5, dy = 8) => { c.save(); c.translate(dx, dy); fn(pal.shade); c.restore(); fn(); };
      if (i === 0) w.cast.fish.forEach((sp, j) => { const a = k.t * (.3 + j * .05) * (j % 2 ? 1 : -1) + j * 1.6, r = k.R * (.17 + j * .075); c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(a + (j % 2 ? TAU / 4 : -TAU / 4)); drawFish(c, sp, k.t, 58 * s, { seed: j }); c.restore(); });
      if (i === 1) w.cast.boats.forEach((b, j) => { const u = ((k.t * .07 + j * .5) % 1) * 2 - 1, x = u * k.R * .95, y = -Math.sin(u * 2.85) * k.R * .2; c.save(); c.globalAlpha = clamp((1 - Math.abs(u)) * 7); c.translate(x, y); sh(f => { if (f) { c.fillStyle = f; c.beginPath(); c.ellipse(0, 0, 24 * s, 11 * s, 0, 0, TAU); c.fill(); } else drawBoat(c, b, 60 * s, -Math.cos(u * 2.85) * .5); }); c.restore(); });
      if (i === 2) {
        const crew = w.cast.herd.map((sp, j) => { const a = k.t * .1 + j * 1.55, r = k.R * (.36 + .12 * Math.sin(j * 2.4)); return { sp, x: Math.cos(a) * r, y: Math.sin(a) * r * .85, yaw: a + TAU / 4, L: sp.len * 1.35 * s }; });
        const a = k.t * .5; crew.push({ x: Math.cos(a) * k.R * .68, y: Math.sin(a) * k.R * .6, yaw: a + TAU / 4, L: 72 * s });
        for (const o of crew.sort((p, q) => p.y - q.y)) { c.save(); c.translate(o.x, o.y); contact(c, o.L, pal.shade, .27, .13); c.translate(0, -o.L * .36); if (o.sp) drawBeast(c, o.sp, k.t, o.L, { walk: .4, yaw: o.yaw }); else drawDog(c, k.t * .7, o.L, .8, o.yaw); c.restore(); }
      }
      if (i === 3) { const g = c.createRadialGradient(0, 0, k.R * .2, 0, 0, k.R * .66); g.addColorStop(0, '#18246f'); g.addColorStop(.6, '#18246f'); g.addColorStop(1, 'rgba(24,36,111,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, k.R * .66, 0, TAU); c.fill(); }
      c.restore();
    });
    for (const l of letters) {
      if (l.age < 0) continue;
      const { up, sx, sy } = bounce(l); c.save(); c.translate(l.hx, l.hy + l.size * .4); c.save(); c.translate(l.size * .05, l.size * .1); c.rotate(l.tilt); c.scale(sx, sy); c.translate(0, -l.size * .4); face(c, l, pal.shade); c.restore();
      c.translate(0, -up * l.size); c.rotate(l.tilt); c.scale(sx, sy); c.translate(0, -l.size * .4); face(c, l); c.restore();
    }
  },
  glow(w) {
    const c = w.ctx, k = isles[3], s = k.R / 170; [[-.32, .12], [-.12, -.22], [.12, .02], [.34, -.2], [.2, .3], [-.18, .34]].forEach(([x, y], j) => { const X = k.x + x * k.R, Y = k.y + y * k.R + Math.sin(k.t + j) * 3, g = c.createRadialGradient(X, Y, 1, X, Y, 30 * s); g.addColorStop(0, `rgba(255,232,150,${.5 + k.lift * .4})`); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, 30 * s, 0, TAU); c.fill(); starDot(c, X, Y, (8 + (j % 3) * 1.6) * s * (1 + k.lift * .25), k.t * .3 + j, '#fff0b4'); });
  },
};
const at = P => letters.find(l => Math.hypot(l.hx - P.x, l.hy - P.y) < l.r * 1.2) ?? null;
const poke = (l, hop) => { if (l.age > .45) { l.age = calm ? 9 : 0; l.hop = hop; } };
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
