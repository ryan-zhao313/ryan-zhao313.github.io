import { stage, Tap, clamp, lerp, angleTo, smooth, TAU, sound, book, rng, calm } from './core.js';
import { FISH, THINGS, drawFish, drawHat, cm } from './creatures.js';
import { showCard, hideCard } from './card.js';

const boat = { x: 0, y: 0, a: -1.2, bob: 0 };
const float = { x: 0, y: 0, on: false, t: 0, from: null, to: null, dip: 0 };
let fish = [], pads = [], mode = 'idle', hooked = null, tension = 0, slack = 0, caught = null, tries = 0, junkIn = 3, biter = null, kept = 0;

const tip = () => ({ x: boat.x + Math.cos(boat.a) * 66, y: boat.y + Math.sin(boat.a) * 66 });

function newFish(w, species, x, y) {
  const sp = species ?? pickSpecies(w), size = lerp(...sp.size, Math.random() ** 1.6);
  const at = x === undefined ? w.spot(-1, -.3, (px, py) => Math.hypot(px - boat.x, py - boat.y) > 130) : { x, y };
  return { sp, size, L: clamp(22 + size * .72, 26, 150), seed: Math.floor(Math.random() * 1e6), x: at.x, y: at.y, a: Math.random() * TAU, v: 20, turn: 0, wary: 2 + Math.random() * 4, nibbles: 0, t: Math.random() * 20, state: 'swim', fade: 0 };
}
function pickSpecies(w) {
  const out = FISH.filter(f => (!f.when || f.when.includes(w.day.time)) && (!f.weather || f.weather.includes(w.day.weather)) && Math.random() < (f.rare ?? 1));
  const special = out.filter(f => f.when || f.weather);
  if (special.length && Math.random() < .28) return special[Math.floor(Math.random() * special.length)];
  const fresh = out.filter(f => !fish.some(o => o.sp === f));
  const list = fresh.length ? fresh : out.length ? out : FISH.slice(0, 5);
  return list[Math.floor(Math.random() * list.length)];
}

function cast(w) {
  const { x, y } = w.pointer;
  if (w.landAt(x, y) > -.04) { w.hint('That\'s dry land. Cast somewhere wetter.'); return; }
  if (Math.hypot(x - boat.x, y - boat.y) < 62) { w.hint('A bit further out than that.'); return; }
  if (biter) { biter.state = 'swim'; biter.wary = 3; biter = null; }
  Object.assign(float, { on: true, t: 0, from: tip(), to: { x, y } });
  mode = 'flying'; sound.hush(1800, .35, .07);
}
function letGo(w) {
  const c = caught; caught = null; mode = 'idle'; hideCard();
  const x = boat.x + Math.cos(boat.a) * 70, y = boat.y + Math.sin(boat.a) * 70;
  w.splash(x, y, 34, 2.4); sound.plop(1.6); sound.chime(330);
  if (c.fish) { const f = c.fish; Object.assign(f, { x, y, a: boat.a, v: 190, state: 'swim', wary: 14, fade: 1 }); fish.push(f); if (fish.length > 13) fish.splice(fish.findIndex(o => o !== f && o !== biter), 1); }
  kept++;
  w.hint(kept === 1 ? 'Off it goes. Cast again whenever you like.' : 'Off it goes.');
  document.getElementById('play').focus({ preventScroll: true });
}

const scene = {
  land(x, y, w, n) {
    const e = Math.min(x, w.W - x, (y + 30) * 1.1, (w.H - y + 30) * 1.1) / Math.min(w.W, w.H);
    let h = .42 - e * 3.1 + (n(x / 170, y / 170) - .5) * .95 + (n(x / 60, y / 60) - .5) * .22;
    for (const i of w.isles) h = Math.max(h, .5 - Math.hypot(x - i.x * w.W, y - i.y * w.H) / i.r * .62 + (n(x / 50, y / 50) - .5) * .3);
    const b = Math.hypot(x - w.W / 2, y - w.H * .66);
    return Math.min(h, -.75 + b / 260);
  },
  shape(w, r) {
    w.isles = Array.from({ length: r.int(0, 2) }, () => ({ x: r() < .5 ? r.range(.2, .34) : r.range(.66, .8), y: r.range(.25, .5), r: r.range(50, 105) }));
  },
  start(w) {
    boat.x = w.W / 2; boat.y = w.H * .66;
    fish = []; for (let i = 0; i < (w.tall ? 9 : 12); i++) { const f = newFish(w); f.fade = 1; fish.push(f); }
    pads = Array.from({ length: w.r.int(4, 8) }, () => w.spot(-.4, -.12)).flatMap(p => Array.from({ length: w.r.int(1, 4) }, () => ({ x: p.x + w.r.range(-60, 60), y: p.y + w.r.range(-50, 50), r: w.r.range(12, 27), a: w.r.range(0, TAU), bloom: w.r() < .25, dx: 0, dy: 0 }))).filter(p => w.landAt(p.x, p.y) < -.06);
    w.hint(`${Tap} the water to cast. Then wait.`);
  },
  resized(w, kx, ky) {
    for (const o of [...fish, ...pads, float]) { o.x *= kx; o.y *= ky; }
    boat.x = w.W / 2; boat.y = w.H * .66;
    if (mode === 'flying' || mode === 'wait') { float.on = false; mode = 'idle'; if (biter) { biter.state = 'swim'; biter = null; } }
  },
  press(w) {
    if (mode === 'show') return;
    if (mode === 'wait' && biter?.state === 'bite') {
      if (biter.junk) {
        const thing = biter.junk; biter = null; float.on = false; caught = { thing }; mode = 'show'; sound.plop(2);
        const fresh = book.add(thing.id); showCard(thing, { fresh, action: 'Put it back', done: () => letGo(w) }); w.hint('');
        return;
      }
      hooked = biter; biter = null; hooked.state = 'hooked'; mode = 'reel'; tension = .25; slack = 0;
      w.splash(float.x, float.y, 24, 1.8); sound.plop(1.4); sound.note(520, .4, .08, 'triangle', 1.5);
      w.hint('Got one. Hold to reel, ease off when the line goes red.');
      return;
    }
    if (mode === 'idle' || mode === 'wait') cast(w);
  },
  update(w, dt) {
    const P = w.pointer;
    boat.bob += dt;
    const aim = mode === 'reel' ? hooked : mode === 'wait' || mode === 'flying' ? (float.to ?? float) : P.seen ? P : { x: boat.x, y: boat.y - 100 };
    boat.a += angleTo(boat.a, Math.atan2(aim.y - boat.y, aim.x - boat.x)) * Math.min(1, dt * 4);
    if (!calm && Math.random() < dt * 1.4) w.splash(boat.x + (Math.random() - .5) * 60, boat.y + (Math.random() - .5) * 60, 14, .22);

    if (mode === 'flying') {
      float.t += dt / .62; const k = clamp(float.t);
      float.x = lerp(float.from.x, float.to.x, k); float.y = lerp(float.from.y, float.to.y, k);
      if (k === 1) { mode = 'wait'; float.dip = 0; float.wait = 0; w.splash(float.x, float.y, 18, 1.5); sound.plop(); w.hint(`Watch the float. ${Tap} when it goes under.`);
        for (const f of fish) { const d = Math.hypot(f.x - float.x, f.y - float.y); if (d < 70 && f.state === 'swim') { f.a = Math.atan2(f.y - float.y, f.x - float.x); f.v = 120; f.wary = 2.5; } } }
    }
    if (mode === 'wait') {
      float.wait += dt; float.dip = Math.max(0, float.dip - dt * 2.5);
      if (float.wait > 11 && !biter) w.hint('Nothing yet. Try casting ahead of a shadow.');
      if (!biter && float.wait > 1) {
        if (junkIn <= 0 && float.wait > 2.5) { biter = { junk: THINGS[Math.floor(Math.random() * THINGS.length)], state: 'bite', window: 3 }; junkIn = 3 + Math.floor(Math.random() * 4); sound.note(180, .4, .1); w.splash(float.x, float.y, 16, 1); }
        else {
          const near = fish.filter(f => f.state === 'swim' && f.wary <= 0 && Math.hypot(f.x - float.x, f.y - float.y) < 300);
          if (near.length && Math.random() < dt * 1.3) { biter = near.sort((a, b) => Math.hypot(a.x - float.x, a.y - float.y) - Math.hypot(b.x - float.x, b.y - float.y))[0]; biter.state = 'come'; biter.nibbles = Math.random() < biter.sp.shy ? 2 + Math.floor(Math.random() * 2) : 1; biter.pause = .4; }
        }
      }
      if (biter?.state === 'bite') {
        biter.window -= dt; float.dip = 1;
        if (Math.random() < dt * 9) w.splash(float.x, float.y, 12, .7);
        if (biter.window <= 0) { if (!biter.junk) { biter.state = 'swim'; biter.wary = 8; biter.v = 130; } biter = null; w.hint('It lost interest. The float is still out.'); }
      }
    }
    if (mode === 'reel') {
      const f = hooked, d = Math.hypot(f.x - boat.x, f.y - boat.y), away = Math.atan2(f.y - boat.y, f.x - boat.x);
      const surge = Math.max(0, Math.sin(w.t * 1.25 + f.seed)) ** 3 * f.sp.pull;
      tension = clamp(tension + dt * (P.down ? .2 + surge * .95 : -.75), 0, 1.06);
      const speed = P.down ? -(105 - 52 * Math.min(1, f.size / 130)) * (1 - surge * .6) : 16 + surge * 60;
      f.a += angleTo(f.a, away + Math.sin(w.t * 2.2 + f.seed) * .8) * Math.min(1, dt * 5);
      let nx = f.x + (Math.cos(away) * speed - Math.sin(away) * Math.sin(w.t * 1.7) * 42) * dt, ny = f.y + (Math.sin(away) * speed + Math.cos(away) * Math.sin(w.t * 1.7) * 42) * dt;
      if (w.landAt(nx, ny) < -.05 || P.down) { f.x = clamp(nx, 20, w.W - 20); f.y = clamp(ny, 20, w.H - 20); }
      f.v = 90; float.x = f.x; float.y = f.y;
      if (Math.random() < dt * (5 + surge * 16)) w.splash(f.x, f.y, 14 + f.L * .12, .7 + surge);
      if (P.down) { f.tick = (f.tick ?? 0) + dt * (1.4 - tension * .6); if (f.tick > .13) { f.tick = 0; sound.note(700 + tension * 500, .04, .025, 'square'); } }
      slack = tension >= 1 ? slack + dt : 0;
      if (slack > .55) {
        f.state = 'swim'; f.wary = 9; f.v = 200; f.a = away; hooked = null; mode = 'idle'; float.on = false; sound.note(300, .5, .09, 'triangle', .5);
        w.splash(f.x, f.y, 26, 2); w.hint(++tries > 1 ? 'Slipped off. Short pulls work better on the big ones.' : 'It slipped off. No harm done. Cast again.');
      } else if (d < 74) {
        fish.splice(fish.indexOf(f), 1); hooked = null; float.on = false; mode = 'show'; caught = { fish: f }; junkIn--; tries = 0;
        w.splash(f.x, f.y, 34, 2.6); sound.plop(1.8); sound.chime();
        const fresh = book.add(f.sp.id, Math.round(f.size)); showCard(f.sp, { fresh, size: cm(f.size), seed: f.seed, action: 'Put it back', done: () => letGo(w) }); w.hint('');
      }
    }

    for (const f of fish) {
      f.t += dt; f.wary -= dt; f.fade = Math.min(1, f.fade + dt * .5);
      if (f.state === 'hooked') continue;
      let want = f.a, speed = 26 * f.sp.pace + 8;
      if (f.sp.jerk) speed *= Math.sin(f.t * 5) > .3 ? 2.6 : .25;
      if (f.state === 'come' && mode === 'wait') {
        const dx = float.x - f.x, dy = float.y - f.y, d = Math.hypot(dx, dy) - f.L * .5; want = Math.atan2(dy, dx); speed = d > 60 ? 70 : clamp(d * 2.2, 0, 60);
        if (d < 8) {
          f.pause -= dt; speed = 0;
          if (f.pause <= 0) {
            if (f.nibbles-- > 0) { float.dip = .45; w.splash(float.x, float.y, 10, .5); sound.note(330, .12, .05); f.pause = .5 + Math.random() * .9; }
            else { f.state = 'bite'; f.window = 1.7; float.dip = 1; w.splash(float.x, float.y, 20, 1.6); sound.plop(1.2); w.hint('Now!'); }
          }
        }
      } else if (f.state !== 'bite') {
        if (f.state === 'come') f.state = 'swim';
        f.turn += (Math.random() - .5) * dt * 5; f.turn *= 1 - dt * .9; want = f.a + f.turn;
        const ax = f.x + Math.cos(f.a) * (60 + f.L * .5), ay = f.y + Math.sin(f.a) * (60 + f.L * .5);
        if (w.landAt(ax, ay) > -.16 || ax < 0 || ay < 0 || ax > w.W || ay > w.H) { const [gx, gy] = w.uphill(ax, ay); want = Math.atan2(-gy + (w.H / 2 - f.y) / w.H, -gx + (w.W / 2 - f.x) / w.W); }
        const bx = f.x - boat.x, by = f.y - boat.y; if (Math.hypot(bx, by) < 95) want = Math.atan2(by, bx);
      } else speed = 0;
      f.a += clamp(angleTo(f.a, want), -1, 1) * dt * 2.6; f.v = lerp(f.v, speed, Math.min(1, dt * 1.8));
      const nx = f.x + Math.cos(f.a) * f.v * dt, ny = f.y + Math.sin(f.a) * f.v * dt;
      if (w.landAt(nx, ny) < -.03) { f.x = clamp(nx, 4, w.W - 4); f.y = clamp(ny, 4, w.H - 4); } else { const [gx, gy] = w.uphill(f.x, f.y); f.x -= gx * 20 * dt; f.y -= gy * 20 * dt; }
    }
    if (fish.length < 9 && Math.random() < dt * .25) fish.push(newFish(w));
    for (const p of pads) { const [sx, sy] = w.waves.slope(p.x, p.y); p.dx = clamp((p.dx - sx * 22) * (1 - dt * 1.5) , -7, 7); p.dy = clamp((p.dy - sy * 22) * (1 - dt * 1.5), -7, 7); }
  },
  draw(w) {
    const c = w.ctx, pal = w.pal;
    for (const f of fish) {
      const deep = smooth(-.15, -.8, w.landAt(f.x, f.y)), near = f.state === 'hooked' || f.state === 'come' || f.state === 'bite' ? .3 : 0;
      c.save(); c.globalAlpha = .28 * f.fade; c.translate(f.x + pal.cast[0] * .35, f.y + 14 + pal.cast[1] * .5); c.rotate(f.a); drawFish(c, f.sp, f.t, f.L, { flat: '#07303c', effort: .6 + f.v / 90, seed: f.seed }); c.restore();
      c.save(); c.globalAlpha = f.fade * clamp(.86 - deep * .4 + near); c.translate(f.x, f.y); c.rotate(f.a); drawFish(c, f.sp, f.t, f.L, { effort: .6 + f.v / 90, seed: f.seed }); c.restore();
    }
    for (const p of pads) {
      const x = p.x + p.dx, y = p.y + p.dy, leaf = (dx, dy, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x + dx, y + dy); c.arc(x + dx, y + dy, p.r, p.a + .25, p.a + TAU - .25); c.fill(); };
      leaf(pal.cast[0] * .18, 5, pal.shade); leaf(0, 0, '#5fa66b'); c.strokeStyle = 'rgba(230,255,220,.35)'; c.lineWidth = 1.2; for (let i = 1; i < 7; i++) { const a = p.a + i * TAU / 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * p.r * .85, y + Math.sin(a) * p.r * .85); c.stroke(); }
      if (p.bloom) for (let i = 0; i < 8; i++) { const a = p.a + i * TAU / 8; c.fillStyle = i % 2 ? '#fff' : '#ffc9d8'; c.beginPath(); c.ellipse(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 7, 3.4, a, 0, TAU); c.fill(); if (i === 7) { c.fillStyle = '#ffd94f'; c.beginPath(); c.arc(x, y, 3.6, 0, TAU); c.fill(); } }
    }
    const T = tip();
    if (float.on) {
      const bend = mode === 'reel' ? (1 - tension) * 38 : 26, mx = (T.x + float.x) / 2, my = (T.y + float.y) / 2 + bend, lift = mode === 'flying' ? Math.sin(clamp(float.t) * Math.PI) * 70 : 0;
      c.lineWidth = mode === 'reel' ? 2.2 : 1.4; c.strokeStyle = mode === 'reel' ? (tension > .72 ? '#ff4a3a' : tension > .45 ? '#ffd36a' : '#fff') : 'rgba(255,255,255,.85)';
      c.beginPath(); c.moveTo(T.x, T.y); c.quadraticCurveTo(mx, my - lift * 1.4, float.x, float.y - lift); c.stroke();
      if (mode !== 'reel') {
        const sink = biter?.state === 'bite', s = sink ? .55 : 1 - float.dip * .35 + Math.sin(w.t * 2.4) * .04, y = float.y - lift;
        c.fillStyle = 'rgba(8,40,52,.25)'; c.beginPath(); c.ellipse(float.x + 5 + lift * .2, float.y + 7 + lift * .3, 8, 6, 0, 0, TAU); c.fill();
        c.globalAlpha = sink ? .75 : 1; c.fillStyle = '#fff'; c.beginPath(); c.arc(float.x, y, 9.5 * s, 0, TAU); c.fill(); c.fillStyle = '#f0482f'; c.beginPath(); c.arc(float.x, y, 7 * s, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(float.x, y, 2.5 * s, 0, TAU); c.fill(); c.globalAlpha = 1;
        if (sink) { c.strokeStyle = '#fff'; c.lineWidth = 3; const k = (w.t * 1.6) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.arc(float.x, float.y, 12 + k * 34, 0, TAU); c.stroke(); c.globalAlpha = 1; }
      }
    }
    drawAngler(w, T);
  },
  glow(w) {
    if (w.day.time !== 'night') return;
    const c = w.ctx, g = c.createRadialGradient(boat.x, boat.y, 4, boat.x, boat.y, 210); g.addColorStop(0, 'rgba(255,214,130,.3)'); g.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(boat.x, boat.y, 210, 0, TAU); c.fill();
    if (float.on) { c.fillStyle = '#ffdf8a'; c.beginPath(); c.arc(float.x, float.y, 3.5, 0, TAU); c.fill(); }
  },
};

function drawAngler(w, T) {
  const c = w.ctx, roll = Math.sin(boat.bob * .9) * .035, keel = -Math.PI / 2 + roll + .16;
  const body = flat => {
    c.save(); c.translate(boat.x, boat.y); c.rotate(keel); c.scale(1.25, 1.25);
    const path = k => { c.beginPath(); c.moveTo(62 * k, 0); c.bezierCurveTo(38 * k, -27 * k, -28 * k, -29 * k, -54 * k, -19 * k); c.quadraticCurveTo(-59 * k, 0, -54 * k, 19 * k); c.bezierCurveTo(-28 * k, 29 * k, 38 * k, 27 * k, 62 * k, 0); c.fill(); };
    c.fillStyle = flat ?? '#f4efe2'; path(1);
    if (!flat) { c.fillStyle = '#2e7f86'; path(.93); c.fillStyle = '#d9a566'; path(.82); c.strokeStyle = 'rgba(120,75,30,.35)'; c.lineWidth = 1; for (let y = -16; y <= 16; y += 8) { c.beginPath(); c.moveTo(-42, y); c.lineTo(38 - Math.abs(y) * 1.1, y); c.stroke(); } c.fillStyle = '#a8713d'; c.fillRect(-10, -20, 12, 40); c.fillRect(-42, -15, 9, 30); c.fillRect(26, -11, 7, 22); c.fillStyle = '#e25d45'; c.beginPath(); c.roundRect(-34, -8, 16, 15, 3); c.fill(); c.fillStyle = '#fff'; c.fillRect(-34, -2, 16, 3); }
    c.restore();
  };
  c.save(); c.translate(w.pal.cast[0] * .4, w.pal.cast[1] * .6); body(w.pal.shade); c.restore(); body();
  c.save(); c.translate(boat.x, boat.y); c.rotate(boat.a);
  c.fillStyle = '#e8b13c'; c.beginPath(); c.ellipse(-3, 0, 12, 21, 0, 0, TAU); c.fill(); c.strokeStyle = '#e8b13c'; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, -15); c.lineTo(20, -5); c.moveTo(0, 15); c.lineTo(17, 5); c.stroke(); c.fillStyle = '#f0c8a0'; c.beginPath(); c.arc(21, -3, 4.6, 0, TAU); c.arc(18, 4, 4.6, 0, TAU); c.fill();
  drawHat(c, 18); c.restore();
  c.strokeStyle = '#5c3a22'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(boat.x + Math.cos(boat.a) * 17, boat.y + Math.sin(boat.a) * 17); c.lineTo(T.x, T.y); c.stroke();
}
stage('lake', scene);
export const debug = () => ({ mode, fish: fish.length, tension, biter: biter?.state, float: { ...float }, boat: { ...boat }, caught: caught?.fish?.sp.id ?? caught?.thing?.id, hooked: hooked && { x: hooked.x, y: hooked.y, size: hooked.size, id: hooked.sp.id } });
window.game.debug = debug;
