/* The rules of Paper Fleet, with nothing about the screen, so a map can also be played without one. */
import { TAU, clamp, lerp, angleTo } from './math.js';

export const CELL = 40, BOAT = 17, BLAST = 78, MAX_PEBBLES = 3, MAX_URCHINS = 2, SPEED = 130, SHOT = 260, SKIPS = 1, FUSE = 6, APART = 95;
const LETTER = { d: 'duck', c: 'crab', t: 'tug', s: 'swan', o: 'otter', u: 'diver', w: 'walrus' };
const FLOW = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], v: [0, 1] };
/* Seconds between the points at which a pebble's path is looked at. */
const LOOK = .055;
const NEAR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/* speed; the pebble's speed; seconds between throws; most pebbles out at once; the distance it likes to keep;
   how far off its throws are; how often it sees a pebble coming; how many banked throws it considers each look; how much it leads a moving boat */
export const KINDS = {
  duck: { hp: 1, speed: 45, shot: 185, gap: [2.9, 4.3], most: 1, range: 250, off: .13, dodge: .15, bank: 5, lead: .3 },
  crab: { hp: 1, speed: 0, shot: 195, gap: [2.6, 3.9], most: 2, range: 300, off: .07, dodge: 0, bank: 14, lead: .5 },
  tug: { hp: 1, speed: 65, shot: 205, gap: [2.1, 3.2], most: 2, range: 190, off: .1, dodge: .35, bank: 8, lead: .5 },
  swan: { hp: 1, speed: 75, shot: 235, gap: [2.9, 4.1], most: 1, range: 290, off: .12, dodge: .4, bank: 4, lead: .6 },
  otter: { hp: 1, speed: 74, shot: 195, gap: [2.9, 4.2], most: 1, range: 210, off: .11, dodge: .4, bank: 7, lead: .4, urchins: 2 },
  diver: { hp: 1, speed: 61, shot: 205, gap: [3, 4.3], most: 1, range: 230, off: .08, dodge: .35, bank: 8, lead: .6, dives: true },
  walrus: { hp: 4, speed: 43, shot: 200, gap: [2.6, 3.8], most: 6, range: 260, off: .06, dodge: .2, bank: 8, lead: .5, fan: 3, r: 25 },
};

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** A pebble as it leaves a boat, thrown at angle `a`. */
export const launch = (o, a, shot) => { const ux = Math.cos(a), uy = Math.sin(a); return { x: o.x + ux * (o.r + 9), y: o.y + uy * (o.r + 9), vx: ux * shot, vy: uy * shot, skips: SKIPS }; };
/** Half beaten, the walrus speeds up. */
export const roused = f => f.kind === 'walrus' && f.hp * 2 <= f.k.hp;

/** The same animal, sharper the further along the pond is. */
const seasoned = (k, h) => ({
  ...k, speed: k.speed * lerp(1, 1.2, h), shot: k.shot * lerp(.65, .85, h), gap: k.gap.map(g => g * lerp(1.1, .75, h)), off: k.off * lerp(1.1, .5, h),
  dodge: k.dodge && k.dodge + .3 * h, lead: lerp(k.lead, 1, h * .8), most: k.most + (h > .5 ? 1 : 0),
});

export class Battle {
  constructor(map, rand = Math.random) {
    this.rand = rand; this.crowd = 2 + Math.round(map.heat * 2); const g = map.rows.map(r => [...r]);
    this.rows = g.length; this.cols = g[0].length; this.W = this.cols * CELL; this.H = this.rows * CELL; this.cells = g.flat();
    this.foes = []; this.pebbles = []; this.urchins = []; this.crates = new Map(); this.whirls = []; this.events = []; this.t = 0; this.ids = 0; this.over = null; this.banks = 0;
    this.cells.forEach((ch, i) => {
      const { x, y } = this.mid(i);
      if (ch === 'x') this.crates.set(i, 2); if (ch === '@') this.whirls.push(i);
      if (ch === 'P') { this.me = { me: true, kind: 'paper', x, y, vx: 0, vy: 0, r: BOAT, hp: 1, aim: 0, safe: 0, cool: 0, shown: 0 }; this.cells[i] = '.'; }
      if (LETTER[ch]) {
        const k = seasoned(KINDS[LETTER[ch]], map.heat); this.cells[i] = '.';
        this.foes.push({ kind: LETTER[ch], k, x, y, vx: 0, vy: 0, r: k.r ?? BOAT, hp: k.hp, aim: Math.PI, want: Math.PI, ready: false, safe: 0, cool: lerp(1.8, 1.1, map.heat) + rand() * 2.4, look: rand() * .2, plan: 0, path: [], heed: new Map(), swerve: null, under: k.dives ? 1 : 0, up: 0, drop: 3 + rand() * 3 });
      }
    });
    this.known = { x: this.me.x, y: this.me.y, vx: 0, vy: 0 };
  }
  mid(i) { return { x: (i % this.cols + .5) * CELL, y: (Math.floor(i / this.cols) + .5) * CELL }; }
  index(x, y) { const c = Math.floor(x / CELL), r = Math.floor(y / CELL); return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? -1 : r * this.cols + c; }
  at(x, y) { return this.cells[this.index(x, y)] ?? '#'; }
  stops(x, y) { const ch = this.at(x, y); return ch === '#' || ch === 'x'; }
  blocks(x, y) { const ch = this.at(x, y); return ch === '#' || ch === 'x' || ch === 'l'; }
  tell(type, x, y, more) { this.events.push({ type, x, y, ...more }); }

  /** Moves a pebble on. Aiming uses the very same steps, so a planned skip is a true one. */
  skim(p, dt) {
    const v = Math.hypot(p.vx, p.vy), n = Math.ceil(v * dt / 5), h = dt / n; let skipped = false;
    for (let i = 0; i < n; i++) {
      const nx = p.x + p.vx * h, ny = p.y + p.vy * h; let hit = -2;
      if (this.stops(nx, p.y)) { hit = this.index(nx, p.y); p.vx = -p.vx; } else p.x = nx;
      if (this.stops(p.x, ny)) { hit = this.index(p.x, ny); p.vy = -p.vy; } else p.y = ny;
      if (hit !== -2) { if (this.cells[hit] === 'x') return { crate: hit }; if (p.skips-- <= 0) return { end: true }; skipped = true; }
      const here = this.index(p.x, p.y);
      if (this.cells[here] !== '@') p.warped = false;
      else if (!p.warped) { const from = this.mid(here), to = this.mid(this.whirls.find(w => w !== here)); p.x += to.x - from.x; p.y += to.y - from.y; p.warped = true; return { warp: true }; }
    }
    return skipped ? { skipped } : null;
  }
  /** Would a pebble thrown this way reach the target, without hitting a friend or coming back at the thrower? Returns when, or -1. */
  trace(who, a, shot, target, friends, lead) {
    const p = launch(who, a, shot); if (this.stops(p.x, p.y)) return -1;
    for (let t = 0; t < 2.6; t += .025) {
      const out = this.skim(p, .025); if (out?.end || out?.crate !== undefined) return -1;
      const l = Math.min(t, .9) * lead; if (Math.hypot(target.x + target.vx * l - p.x, target.y + target.vy * l - p.y) < 15) return t;
      for (const f of friends) if ((f !== who || t > .3) && dist(f, p) < f.r + 9) return -1;
    }
    return -1;
  }
  /** Would a pebble thrown this way, if it missed, come back near the thrower? The margin allows for it moving meanwhile. */
  returns(o, a, shot) {
    const p = launch(o, a, shot);
    for (let t = 0; t < 4; t += .025) { const out = this.skim(p, .025); if (out?.end || out?.crate !== undefined) return false; if (p.skips < SKIPS && dist(o, p) < o.r + 80) return true; }
    return false;
  }
  clear(a, b) { const n = Math.ceil(dist(a, b) / 12); for (let i = 1; i < n; i++) if (this.stops(lerp(a.x, b.x, i / n), lerp(a.y, b.y, i / n))) return false; return true; }

  shift(o, dx, dy) {
    o.x += dx; o.y += dy;
    for (let pass = 0; pass < 2; pass++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const c = Math.floor(o.x / CELL) + i, r = Math.floor(o.y / CELL) + j; if (!this.blocks((c + .5) * CELL, (r + .5) * CELL)) continue;
      const nx = clamp(o.x, c * CELL, (c + 1) * CELL), ny = clamp(o.y, r * CELL, (r + 1) * CELL), ex = o.x - nx, ey = o.y - ny, d = Math.hypot(ex, ey);
      if (d > 0 && d < o.r) { o.x = nx + ex / d * o.r; o.y = ny + ey / d * o.r; }
    }
    o.x = clamp(o.x, o.r, this.W - o.r); o.y = clamp(o.y, o.r, this.H - o.r);
  }
  /** Boats take a moment to get going and to stop. */
  sail(o, wx, wy, speed, dt, quick = 7) {
    const k = Math.min(1, dt * quick), [fx, fy] = FLOW[this.at(o.x, o.y)] ?? [0, 0]; o.vx = lerp(o.vx, wx * speed, k); o.vy = lerp(o.vy, wy * speed, k);
    this.shift(o, (o.vx + fx * 50) * dt, (o.vy + fy * 50) * dt);
  }
  /** Heading straight at the corner of an island, a boat slips round it instead of stopping dead. */
  round(o, wx, wy) {
    if (!wx === !wy) return [wx, wy]; // still, or already going diagonally
    const R = o.r + 3, wall = off => this.blocks(o.x + wx * R + (wx ? 0 : off), o.y + wy * R + (wx ? off : 0)) || this.index(o.x + wx * R, o.y + wy * R) < 0;
    if (!wall(-o.r * .85) && !wall(0) && !wall(o.r * .85)) return [wx, wy];
    const side = [-1, 1].find(k => !wall(k * CELL * .62) && !wall(k * CELL * .3)); if (!side) return [wx, wy];
    return wx ? [wx * .45, side * .9] : [side * .9, wy * .45];
  }
  out(o) { return this.pebbles.reduce((n, p) => n + (p.by === o), 0); }
  throwPebble(o, a, shot) {
    const p = launch(o, a, shot), mine = !!o.me, fast = shot > 300; if (this.stops(p.x, p.y)) return false;
    this.pebbles.push({ ...p, id: ++this.ids, by: o, mine, age: 0, ahead: [] }); o.kick = 1; this.tell('throw', p.x, p.y, { mine, fast }); return true;
  }
  layUrchin(o) { this.urchins.push({ x: o.x, y: o.y, by: o, mine: !!o.me, t: 0 }); this.tell('drop', o.x, o.y, { mine: !!o.me }); }
  /** `own` is what sank you, if it was yours: a shot or an urchin. */
  hurt(o, own) {
    if (o.safe > 0 || o.hp <= 0) return; o.hp--; o.safe = o.me ? 1.6 : .25; this.tell(o.hp > 0 ? 'hit' : 'sink', o.x, o.y, { mine: !!o.me, kind: o.kind });
    if (o.me && o.hp <= 0) { this.over ??= 'lost'; this.own = own; }
  }
  burst(u) {
    if (u.gone) return; u.gone = true; this.tell('blast', u.x, u.y);
    for (const o of [this.me, ...this.foes]) if (dist(o, u) < BLAST + o.r * .3) this.hurt(o, u.mine && o.me && 'urchin');
    for (const i of [...this.crates.keys()]) if (dist(this.mid(i), u) < BLAST + 14) this.smash(i);
    this.cells.forEach((ch, i) => { const m = this.mid(i); if (ch === 'l' && dist(m, u) < BLAST) { this.cells[i] = '.'; this.tell('leaf', m.x, m.y); } });
    for (const q of this.urchins) if (!q.gone && dist(q, u) < BLAST) q.t = Math.max(q.t, FUSE - .15);
  }
  smash(i) { const m = this.mid(i); this.crates.delete(i); this.cells[i] = '.'; this.tell('smash', m.x, m.y); }

  /** One step. `input` is { mx, my, aim, fire, drop }. */
  step(dt, input) {
    const me = this.me; this.t += dt;
    if (me.hp > 0) {
      const l = Math.hypot(input.mx, input.my), k = l > 1 ? 1 / l : 1; const [wx, wy] = this.round(me, input.mx * k, input.my * k); this.sail(me, wx, wy, SPEED, dt, l ? 16 : 11);
      me.aim = input.aim; me.cool -= dt; me.safe -= dt; me.shown -= dt;
      if (input.fire && me.cool <= 0 && this.out(me) < MAX_PEBBLES && this.throwPebble(me, me.aim, SHOT)) { me.cool = .9; me.shown = .9; }
      if (input.drop && this.urchins.filter(u => u.mine).length < MAX_URCHINS) this.layUrchin(me);
      me.hidden = this.at(me.x, me.y) === 'r' && me.shown <= 0;
      if (!me.hidden || this.foes.some(f => dist(f, me) < 95)) Object.assign(this.known, { x: me.x, y: me.y, vx: me.vx, vy: me.vy }); else this.known.vx = this.known.vy = 0;
    }
    this.foresee();
    for (const f of this.foes) this.command(f, dt);
    const all = [me, ...this.foes]; this.part(all);
    for (const p of this.pebbles) this.fly(p, all, dt);
    this.pebbles.forEach((a, i) => { for (const b of this.pebbles.slice(i + 1)) if (!a.gone && !b.gone && a.by !== b.by && dist(a, b) < 11) { a.gone = b.gone = true; this.tell('clack', a.x, a.y); } });
    for (const u of this.urchins) {
      u.t += dt; const f = FLOW[this.at(u.x, u.y)]; if (f && !this.blocks(u.x + f[0] * 14, u.y + f[1] * 14)) { u.x += f[0] * 40 * dt; u.y += f[1] * 40 * dt; }
      if (u.t > FUSE || (u.t > .7 && all.some(o => o.hp > 0 && !!o.me !== u.mine && dist(o, u) < 38))) this.burst(u);
    }
    this.pebbles = this.pebbles.filter(p => !p.gone); this.urchins = this.urchins.filter(u => !u.gone); this.foes = this.foes.filter(f => f.hp > 0);
    if (!this.foes.length) this.over ??= 'won';
  }
  /** Boats that touch push each other apart, except that nothing moves a crab. */
  part(all) {
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1)) {
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, over = a.r + b.r - d; if (over <= 0) continue;
        const ka = a.k?.speed === 0 ? 0 : b.k?.speed === 0 ? 1 : .5, kb = 1 - ka;
        this.shift(a, -dx / d * over * ka, -dy / d * over * ka); this.shift(b, dx / d * over * kb, dy / d * over * kb);
      }
    });
  }
  /** Moves one pebble on, and deals with whatever it meets. */
  fly(p, all, dt) {
    const was = { x: p.x, y: p.y }, out = this.skim(p, dt); p.age += dt;
    if (out?.skipped) { p.hops = (p.hops ?? 0) + 1; this.tell('skip', p.x, p.y); }
    if (out?.warp) this.tell('warp', p.x, p.y, { from: was });
    if (out?.end) { p.gone = true; this.tell('plop', p.x, p.y); return; }
    if (out?.crate !== undefined) {
      p.gone = true; const left = this.crates.get(out.crate) - 1;
      if (left > 0) { this.crates.set(out.crate, left); this.tell('knock', p.x, p.y); } else this.smash(out.crate); return;
    }
    const o = all.find(o => o.hp > 0 && (p.by !== o || p.age > .25) && dist(o, p) < o.r + 4);
    if (o) {
      p.gone = true; if (o.safe > 0) this.tell('plop', p.x, p.y); else if (p.mine && p.hops && !o.me) { this.banks++; this.tell('bank', o.x, o.y); }
      this.hurt(o, p.by === o && 'shot'); return;
    }
    const u = this.urchins.find(u => !u.gone && u.t > .15 && dist(u, p) < 16); if (u) { p.gone = true; this.burst(u); }
  }

  /** Where every pebble will be over the next moments, skips and whirlpools included. */
  foresee() {
    for (const p of this.pebbles) {
      const q = { ...p }; p.ahead = [];
      for (let i = 0; i < 16; i++) { const out = this.skim(q, LOOK); if (out?.end || out?.crate !== undefined) break; p.ahead.push({ x: q.x, y: q.y }); }
    }
  }
  /** Sails on for a moment in each direction and picks the one that stays furthest from trouble. */
  escape(o, speed, threats) {
    let best = null, most = -1e9;
    for (let i = 0; i <= 12; i++) {
      const a = i / 12 * TAU, ux = i === 12 ? 0 : Math.cos(a), uy = i === 12 ? 0 : Math.sin(a); let worst = 90, x = o.x, y = o.y;
      for (let s = 0; s < 16; s++) {
        const go = speed * LOOK * Math.min(1, (s + 1) / 4), nx = x + ux * go, ny = y + uy * go; if (!this.blocks(nx + ux * o.r, ny + uy * o.r)) { x = nx; y = ny; }
        for (const p of threats) if (p.ahead[s]) worst = Math.min(worst, Math.hypot(p.ahead[s].x - x, p.ahead[s].y - y));
      }
      for (const u of this.urchins) worst = Math.min(worst, Math.hypot(u.x - x, u.y - y) - 45);
      if (worst > most) { most = worst; best = [ux, uy]; }
    }
    return best;
  }
  /** The pebbles that will come close to this boat, out of those it has noticed. */
  threats(o, dodge) {
    return this.pebbles.filter(p => {
      if (p.by === o && p.age < .3) return false;
      if (!o.heed.has(p.id)) o.heed.set(p.id, this.rand() < dodge); if (!o.heed.get(p.id)) return false;
      return p.ahead.some((q, i) => Math.hypot(q.x - o.x - o.vx * (i + 1) * LOOK, q.y - o.y - o.vy * (i + 1) * LOOK) < o.r + 14);
    });
  }
  /** The way from one square to another, never cutting a corner. */
  way(from, to) {
    const { cols, rows, cells } = this, free = i => !'#xl'.includes(cells[i]), came = new Map([[from, -1]]), q = [from];
    for (let n = 0; n < q.length && !came.has(to); n++) {
      const i = q[n], c = i % cols, r = Math.floor(i / cols);
      for (const [dx, dy] of NEAR8) {
        const C = c + dx, R = r + dy, j = R * cols + C; if (C < 0 || R < 0 || C >= cols || R >= rows || came.has(j) || !free(j)) continue;
        if (dx && dy && !(free(r * cols + C) && free(R * cols + c))) continue; came.set(j, i); q.push(j);
      }
    }
    if (!came.has(to)) return null; const path = []; for (let i = to; i !== -1; i = came.get(i)) path.unshift(this.mid(i)); return path.slice(1);
  }
  /** Picks somewhere worth being: the right distance off, with a view when ready to throw and cover when not, away from friends, where they are heading, and urchins. */
  choose(f) {
    const T = this.known, { range } = f.k, ready = f.cool < .7; let best = null, most = -1e9;
    for (let n = 0; n < 16; n++) {
      const i = this.index(clamp(f.x + (this.rand() - .5) * 520, 1, this.W - 1), clamp(f.y + (this.rand() - .5) * 420, 1, this.H - 1)), m = this.mid(i); if (this.blocks(m.x, m.y)) continue;
      let s = -Math.abs(dist(m, T) - range) / 70 - dist(m, f) / 260 + (this.clear(m, T) === ready ? 1.5 : 0);
      for (const o of this.foes) if (o !== f && Math.min(dist(o, m), dist(o.path.at(-1) ?? o, m)) < 110) s -= 2.5;
      for (const u of this.urchins) if (dist(u, m) < 100) s -= 4;
      if (s > most) { most = s; best = i; }
    }
    if (best !== null) f.path = this.way(this.index(f.x, f.y), best) ?? [];
    if (dist(T, f) > 420) f.path = this.way(this.index(f.x, f.y), this.index(T.x, T.y))?.slice(0, 6) ?? f.path;
  }
  command(f, dt) {
    const k = f.k, pace = roused(f) ? 1.5 : 1; f.cool -= dt * pace; f.safe -= dt; f.look -= dt; f.plan -= dt; f.up -= dt;
    if (k.speed) this.steer(f, k.speed * pace, dt);
    if (f.look <= 0) this.sight(f);
    f.aim += clamp(angleTo(f.aim, f.want), -dt * 5, dt * 5);
    const fan = k.fan ?? 1;
    if (f.ready && f.cool <= 0 && this.t > 1.2 && Math.abs(angleTo(f.aim, f.want)) < .05 && this.out(f) + fan <= k.most && this.pebbles.filter(p => !p.mine).length < this.crowd) {
      if (k.dives && f.up <= 0) { f.up = 1.5; f.cool = .38; this.tell('surface', f.x, f.y); }
      else {
        const angles = Array.from({ length: fan }, (_, i) => f.aim + (i - (fan - 1) / 2) * .24 + (this.rand() - .5) * 2 * k.off); f.ready = false;
        if (fan > 1 && angles.some(a => this.returns(f, a, k.shot))) return;
        for (const a of angles) this.throwPebble(f, a, k.shot);
        f.cool = lerp(...k.gap, this.rand());
      }
    }
    if (k.dives) f.under = clamp(f.under + (f.up > 0 ? -dt * 5 : dt * 2.5));
    if (k.urchins && (f.drop -= dt) <= 0) {
      f.drop = 3.5 + this.rand() * 3;
      if (this.urchins.filter(u => u.by === f).length < k.urchins && !this.foes.some(o => o !== f && dist(o, f) < 110)) this.layUrchin(f);
    }
  }
  /** Swerves from trouble, or else follows its path, keeping apart from friends so they don't block each other's throws. */
  steer(f, speed, dt) {
    const near = this.threats(f, f.k.dodge), mines = this.urchins.some(u => (u.by !== f || u.t > .6) && dist(u, f) < BLAST + 25); let wx = 0, wy = 0;
    if (near.length || mines) { if (!f.swerve || (f.swerve.t -= dt) <= 0) f.swerve = { to: this.escape(f, speed, near), t: .12 }; [wx, wy] = f.swerve.to; }
    else {
      f.swerve = null; if (f.plan <= 0 || !f.path.length) { this.choose(f); f.plan = .7 + this.rand() * .9; }
      while (f.path.length && dist(f.path[0], f) < 13) f.path.shift();
      if (f.path.length) { const dx = f.path[0].x - f.x, dy = f.path[0].y - f.y, d = Math.hypot(dx, dy); wx = dx / d; wy = dy / d; }
      for (const o of this.foes) { const d = dist(o, f); if (o !== f && d > 0 && d < APART) { const push = 1.6 * (1 - d / APART) / d; wx += (f.x - o.x) * push; wy += (f.y - o.y) * push; } }
      const l = Math.hypot(wx, wy); if (l > 1) { wx /= l; wy /= l; }
    }
    this.sail(f, wx, wy, speed, dt);
  }
  /** Looks for a throw that would hit: ahead of the boat, straight at it, then a few banked ones. */
  sight(f) {
    const k = f.k, T = this.known, direct = Math.atan2(T.y - f.y, T.x - f.x), t = Math.min(dist(T, f) / k.shot, .9) * k.lead; f.look = .13;
    const tries = [Math.atan2(T.y + T.vy * t - f.y, T.x + T.vx * t - f.x), direct]; for (let i = 0; i < k.bank; i++) tries.push(this.rand() * TAU);
    const found = this.me.hp > 0 ? tries.find(a => this.trace(f, a, k.shot, T, this.foes, k.lead) >= 0) : undefined;
    f.ready = found !== undefined; f.want = found ?? direct;
  }
}
