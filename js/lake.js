import { stage, clamp, lerp, angleTo, smooth, TAU, sound, book, calm } from './core.js';
import { FISH, THINGS, drawFish, drawAngler, drawItem, cm } from './creatures.js';
import { showCard, hideCard } from './card.js';

const dock = { x: 0, y: 0 }, float = { x: 0, y: 0, tx: 0, ty: 0, still: 0, bob: 0 };
let fish = [], pads = [], mode = 'look', guest = null, pulled = 0, bite = 0, leap = null, caught = null, junkIn = 3, met = 0, yaw = -Math.PI / 2, tug = 0, wait = 0;

const inLake = (w, x, y) => w.landAt(x, y) < -.09 && y < dock.y - 40;
function pickSpecies(w) {
  const out = FISH.filter(f => (!f.when || f.when.includes(w.day.time)) && (!f.weather || f.weather.includes(w.day.weather)) && Math.random() < (f.rare ?? 1));
  const special = out.filter(f => f.when || f.weather); if (special.length && Math.random() < .25) return special[Math.floor(Math.random() * special.length)];
  const fresh = out.filter(f => !fish.some(o => o.sp === f)), list = fresh.length ? fresh : out; return list[Math.floor(Math.random() * list.length)];
}
function newFish(w) {
  const sp = pickSpecies(w), size = lerp(...sp.size, Math.random() ** 1.6), at = w.spot(-1, -.25, (x, y) => y < dock.y - 90);
  return { sp, size, L: clamp(34 + size * .8, 46, 165), seed: Math.floor(Math.random() * 1e6), x: at.x, y: at.y, a: Math.random() * TAU, v: 20, turn: 0, wary: 0, t: Math.random() * 20, fade: 0 };
}
const drop = () => { if (guest?.sp) { guest.wary = 4; guest.v = 90; } guest = null; pulled = 0; mode = 'look'; float.still = 0; };
function putBack(w) {
  const c = caught; caught = null; hideCard(); mode = 'look'; float.still = 0; met++; sound.hush(1400, .25, .06);
  const to = w.spot(-1, -.2, (x, y) => Math.abs(x - dock.x) < 230 && y < dock.y - 110 && y > dock.y - 260); leap = { what: c, t: 0, from: { x: dock.x, y: dock.y - 30 }, to };
  w.hint(met === 1 ? 'Off it goes. There are more out there.' : 'Off it goes.'); document.getElementById('play').focus({ preventScroll: true });
}

const scene = {
  trees: 22,
  treeAt: (x, y, w) => Math.abs(x - dock.x) > 130 || y < dock.y - 60,
  shape(w, r) { dock.x = w.W / 2; dock.y = w.H * (w.tall ? .765 : .84); w.isles = Array.from({ length: w.tall ? 0 : r.int(0, 1) }, () => ({ x: r() < .5 ? r.range(.22, .32) : r.range(.68, .78), y: r.range(.3, .5), r: r.range(60, 95) })); },
  land(x, y, w, n) {
    const e = Math.min(x, w.W - x, (y + 10) * 1.1, (w.H - y + 20) * 1.1) / Math.min(w.W, w.H);
    let h = .46 - e * 3.3 + (n(x / 210, y / 210) - .5) * .8;
    for (const i of w.isles) h = Math.max(h, .5 - Math.hypot(x - i.x * w.W, y - i.y * w.H) / i.r * .6);
    return Math.min(h, -.7 + Math.hypot((x - dock.x) * .8, y - dock.y + 110) / 270);
  },
  start(w) {
    fish = []; for (let i = 0; i < (w.tall ? 8 : 11); i++) { const f = newFish(w); f.fade = 1; fish.push(f); }
    pads = Array.from({ length: 5 }, () => w.spot(-.3, -.12)).flatMap(p => Array.from({ length: w.r.int(1, 3) }, () => ({ x: p.x + w.r.range(-50, 50), y: p.y + w.r.range(-36, 36), r: w.r.range(14, 26), a: w.r.range(0, TAU), bloom: w.r() < .4 }))).filter(p => w.landAt(p.x, p.y) < -.08 && p.y < dock.y - 60);
    float.x = float.tx = dock.x + 60; float.y = float.ty = dock.y - 170; w.hint('Rest the float near a fish. It will come to you.');
  },
  resized(w, kx, ky) { for (const o of [...fish, ...pads, float]) { o.x *= kx; o.y *= ky; } float.tx = float.x = dock.x + 60; float.ty = float.y = dock.y - 170; leap = null; if (mode !== 'show') drop(); },
  press(w) {
    if (mode === 'bite') { mode = 'reel'; pulled = 0; sound.plop(1.3); sound.pick(4, .1); w.splash(float.x, float.y, 34); w.hint('Keep holding.'); return; }
    if (mode === 'look' && inLake(w, w.pointer.x, w.pointer.y)) { w.splash(w.pointer.x, w.pointer.y, 22); sound.plop(); }
  },
  update(w, dt) {
    const P = w.pointer; wait += dt; float.bob = Math.max(0, float.bob - dt * 3);
    if (mode === 'look') {
      if (P.seen && inLake(w, P.x, P.y)) { if (Math.hypot(P.x - float.tx, P.y - float.ty) > 5) { float.still = 0; if (guest && Math.hypot(P.x - guest.x, P.y - guest.y) > 330) guest = null; } float.tx = P.x; float.ty = P.y; }
      const k = Math.min(1, dt * 9); float.x = lerp(float.x, float.tx, k); float.y = lerp(float.y, float.ty, k); float.still += dt;
      if (!guest && float.still > .35 && !leap) {
        if (junkIn <= 0 && float.still > 1) { guest = { junk: THINGS[Math.floor(Math.random() * THINGS.length)], x: float.x, y: float.y, size: 20, L: 60 }; junkIn = 3 + Math.floor(Math.random() * 4); }
        else guest = fish.filter(f => f.wary <= 0 && Math.hypot(f.x - float.x, f.y - float.y) < (float.still > 2.5 ? 1e4 : 280)).sort((a, b) => Math.hypot(a.x - float.x, a.y - float.y) - Math.hypot(b.x - float.x, b.y - float.y))[0] ?? null;
      }
      if (guest && float.still > .3 && Math.hypot(guest.x - float.x, guest.y - float.y) < (guest.sp ? guest.L * .5 + 9 : 9)) { mode = 'bite'; bite = 6; float.bob = 1; sound.plop(1.1); sound.pick(5, .11, .06); sound.pick(7, .11, .16); w.splash(float.x, float.y, 28); w.hint(P.keys ? 'A bite! Hold space.' : 'A bite! Press and hold.'); if (P.down) scene.press(w); }
    } else if (mode === 'bite') { bite -= dt; if (bite < 0) { drop(); w.hint('It wandered off. When you see the !, press and hold.'); } }
    else if (mode === 'reel') {
      const before = pulled; pulled = P.down ? pulled + dt / clamp(.9 + guest.size / 80, 1, 2.6) : Math.max(0, pulled - dt * .1); tug = lerp(tug, P.down ? 1 : 0, dt * 8);
      if (Math.floor(before * 8) < Math.floor(pulled * 8)) { sound.pick(Math.floor(pulled * 8), .055); w.splash(guest.x, guest.y, 22); }
      if (guest.hx === undefined) { guest.hx = guest.x; guest.hy = guest.y; }
      const k = smooth(0, 1, pulled) * .9, wig = Math.sin(w.t * 9) * 12 * (1 - pulled); guest.x = lerp(guest.hx, dock.x, k) + wig; guest.y = lerp(guest.hy, dock.y - 34, k);
      if (guest.sp) { guest.a += angleTo(guest.a, Math.atan2(guest.hy - dock.y, guest.hx - dock.x) + Math.PI + Math.sin(w.t * 9) * .3) * Math.min(1, dt * 9); guest.v = 120; } float.x = guest.x; float.y = guest.y;
      if (!P.down && pulled > .02) w.hint('Hold to keep pulling. It won\'t get away.');
      if (pulled >= 1) {
        const g = guest, item = g.sp ?? g.junk; guest = null; mode = 'show'; pulled = 0; delete g.hx; w.splash(dock.x, dock.y - 40, 50); sound.plop(1.7); sound.chime(); if (g.sp) { fish.splice(fish.indexOf(g), 1); junkIn--; }
        caught = g; const fresh = book.add(item.id, g.sp ? Math.round(g.size) : 0); showCard(item, { fresh, size: g.sp && cm(g.size), seed: g.seed, action: 'Put it back', done: () => putBack(w) }); w.hint('');
      }
    }
    if (mode !== 'reel') tug = lerp(tug, 0, dt * 8);
    if (leap) { leap.t += dt / .85; if (leap.t >= 1) { const f = leap.what; w.splash(leap.to.x, leap.to.y, 46); w.splash(leap.to.x, leap.to.y, 26); sound.plop(1.6); if (f.sp) { Object.assign(f, leap.to, { a: -Math.PI / 2, v: 150, wary: 12, fade: 1 }); fish.push(f); if (fish.length > 12) fish.splice(fish.findIndex(o => o !== f && o !== guest), 1); } leap = null; } }
    yaw += angleTo(yaw, Math.atan2(float.y - dock.y, float.x - dock.x)) * Math.min(1, dt * 5);

    for (const f of fish) {
      f.t += dt; f.wary -= dt; f.fade = Math.min(1, f.fade + dt * .7); if (f === guest && mode !== 'look') continue;
      let want = f.a, speed = 24 * f.sp.pace + 8;
      if (f === guest) { const dx = float.x - f.x, dy = float.y - f.y, d = Math.hypot(dx, dy) - f.L * .5; want = Math.atan2(dy, dx); speed = clamp(d * 2, 25, 170); }
      else {
        f.turn = (f.turn + (Math.random() - .5) * dt * 3) * (1 - dt * .9); want = f.a + f.turn; if (f.sp.jerk) speed *= Math.sin(f.t * 5) > .3 ? 2.4 : .3;
        const ax = f.x + Math.cos(f.a) * (60 + f.L * .5), ay = f.y + Math.sin(f.a) * (60 + f.L * .5);
        if (w.landAt(ax, ay) > -.14 || ax < 0 || ay < 0 || ax > w.W || ay > dock.y - 30) want = Math.atan2(w.H * .42 - f.y, w.W / 2 - f.x);
      }
      f.a += clamp(angleTo(f.a, want), -1, 1) * dt * (f === guest ? 6 : 2.2); f.v = lerp(f.v, speed, Math.min(1, dt * 2.4));
      const nx = f.x + Math.cos(f.a) * f.v * dt, ny = f.y + Math.sin(f.a) * f.v * dt; if (w.landAt(nx, ny) < -.05 || f === guest) { f.x = clamp(nx, 4, w.W - 4); f.y = clamp(ny, 4, w.H - 4); } else { const [gx, gy] = w.uphill(f.x, f.y); f.x -= gx * 30 * dt; f.y -= gy * 30 * dt; }
    }
    if (fish.length < 8 && Math.random() < dt * .3) fish.push(newFish(w));
  },
  draw(w) {
    const c = w.ctx, pal = w.pal;
    for (const f of fish) { c.save(); c.globalAlpha = f.fade * .16; c.translate(f.x + 5, f.y + 13); c.rotate(f.a); drawFish(c, f.sp, f.t, f.L, { flat: '#10206e', seed: f.seed }); c.restore(); c.save(); c.globalAlpha = f.fade * .94; c.translate(f.x, f.y); c.rotate(f.a); drawFish(c, f.sp, f.t, f.L, { effort: .7 + f.v / 130, seed: f.seed }); c.restore(); }
    if (guest?.junk && mode !== 'look') { c.save(); c.translate(guest.x, guest.y); drawItem(c, guest.junk, w.t, 62); c.restore(); }
    for (const p of pads) {
      const leaf = (dy, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, dy / .72); c.arc(0, dy / .72, p.r, p.a + .25, p.a + TAU - .25); c.fill(); }; c.save(); c.translate(p.x, p.y); c.scale(1, .72); leaf(4, '#1f8a5b'); leaf(0, '#3fc073'); c.restore();
      if (p.bloom) { for (const [n, r, col] of [[6, 7.5, '#ff9cc0'], [5, 4.5, '#ffd3e3']]) for (let i = 0; i < n; i++) { const a = i / n * TAU + n; c.fillStyle = col; c.beginPath(); c.ellipse(p.x + Math.cos(a) * r, p.y - 5 + Math.sin(a) * r * .7 - (n === 5 ? 3 : 0), 6, 4.4, a, 0, TAU); c.fill(); } c.fillStyle = '#ffd034'; c.beginPath(); c.arc(p.x, p.y - 8, 3, 0, TAU); c.fill(); }
    }
    drawDock(w);
    const ux = Math.cos(yaw), uy = Math.sin(yaw), hand = { x: dock.x + ux * 20, y: dock.y - 22 + uy * 9 }, T = { x: dock.x + ux * 64, y: dock.y - 78 + uy * 30 + tug * 16 };
    if (mode !== 'show') {
      const y = float.y + float.bob * 5; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(T.x, T.y); c.quadraticCurveTo((T.x + float.x) / 2, (T.y + y) / 2 + (1 - tug) * 34, float.x, y - 6); c.stroke();
      if (mode === 'reel') ring(c, guest.x, guest.y, guest.L * .5 + 22, pulled);
      else { c.fillStyle = pal.shade; c.beginPath(); c.ellipse(float.x + 3, float.y + 7, 11, 6, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(float.x, y, 10, 0, TAU); c.fill(); c.fillStyle = '#ff4d4f'; c.beginPath(); c.arc(float.x, y, 10, Math.PI, TAU); c.fill(); c.fillStyle = '#2a2140'; c.beginPath(); c.arc(float.x, y - 10, 2.4, 0, TAU); c.fill(); }
      if (mode === 'bite') { const age = 6 - bite, k = calm ? 1 : 1 + Math.exp(-age * 5) * Math.cos(age * 17) * .7 + Math.sin(w.t * 7) * .04; c.save(); c.translate(float.x, float.y - 26); c.scale(2 - k, k); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-9, -8); c.lineTo(0, 8); c.lineTo(9, -8); c.fill(); c.beginPath(); c.roundRect(-24, -56, 48, 50, 18); c.fill(); c.fillStyle = '#ff4d4f'; c.beginPath(); c.roundRect(-5, -48, 10, 22, 5); c.fill(); c.beginPath(); c.arc(0, -17, 5, 0, TAU); c.fill(); c.restore(); }
    }
    c.strokeStyle = '#8a4f36'; c.lineCap = 'round'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(hand.x, hand.y); c.quadraticCurveTo((hand.x + T.x) / 2, (hand.y + T.y) / 2 - 7, T.x, T.y); c.stroke();
    c.save(); c.translate(dock.x, dock.y); drawAngler(c, w.t, 100, yaw, Math.sin(w.t * .5) * .15, tug); c.restore();
    if (leap) {
      const k = leap.t, x = lerp(leap.from.x, leap.to.x, k), y0 = lerp(leap.from.y, leap.to.y, k), up = Math.sin(k * Math.PI) * 120, f = leap.what, st = 1 + Math.cos(k * TAU) * .1;
      c.fillStyle = pal.shade; c.beginPath(); c.ellipse(x, y0, 24, 13, 0, 0, TAU); c.fill(); c.save(); c.translate(x, y0 - up); if (f.sp) { c.rotate(Math.atan2(leap.to.y - leap.from.y - Math.cos(k * Math.PI) * 377, leap.to.x - leap.from.x)); c.scale(st, 2 - st); drawFish(c, f.sp, w.t * 2.5, f.L * 1.15, { seed: f.seed, effort: 1.6 }); } else { c.rotate(k * TAU); drawItem(c, f.junk, w.t, 70, false); } c.restore();
    }
  },
  glow(w) {
    if (w.day.time !== 'night') return; const c = w.ctx, x = dock.x + 46, y = dock.y - 22, g = c.createRadialGradient(x, y, 4, x, y, 230); g.addColorStop(0, 'rgba(255,214,120,.42)'); g.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 230, 0, TAU); c.fill(); c.fillStyle = '#fff0b0'; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill();
  },
};
function ring(c, x, y, r, k) { c.lineCap = 'round'; c.lineWidth = 11; c.strokeStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = '#ffd034'; c.beginPath(); c.arc(x, y, r, -TAU / 4, -TAU / 4 + TAU * clamp(k, .015)); c.stroke(); }
function drawDock(w) {
  const c = w.ctx, top = dock.y - 26, half = 56, end = w.H + 30; c.fillStyle = w.pal.shade; c.fillRect(dock.x - half + 12, top + 24, half * 2, end); c.fillStyle = '#7a4636'; for (const k of [-1, 1]) for (let y = top + 6; y < end; y += 92) c.fillRect(dock.x + k * (half - 6) - 7, y, 14, 34);
  c.fillStyle = '#a8623f'; c.fillRect(dock.x - half, top + 9, half * 2, end - top); for (let y = top, i = 0; y < end; y += 21, i++) { c.fillStyle = i % 2 ? '#e0985c' : '#d98d52'; c.beginPath(); c.roundRect(dock.x - half - (i % 3 === 1 ? 4 : 0), y, half * 2 + (i % 2 ? 4 : 0), 19, 4); c.fill(); }
  if (w.day.time === 'night') { c.fillStyle = '#5b3a4a'; c.fillRect(dock.x + 41, dock.y - 34, 10, 26); }
}
stage('lake', scene);
window.game.debug = () => ({ mode, pulled, leaping: !!leap, float: { x: float.x, y: float.y }, fish: fish.map(f => ({ x: f.x, y: f.y, wary: f.wary })), caught: (caught?.sp ?? caught?.junk)?.id });
