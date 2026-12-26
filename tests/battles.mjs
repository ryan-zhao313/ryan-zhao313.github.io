/* Plays Paper Fleet without a screen, to compare ponds with each other. A bot is not a person: read its numbers side by side, never alone.
   node tests/battles.mjs [--js DIR] [--ponds 1-24] [--n 150] [--skill new,able] [--aim free|auto|lead] [--seed 1] [--limit 180] [--jobs N] [--json FILE] [--check MIN,JUMP]
   --aim auto  uses the game's own keyboard aiming (nearest boat in view, no leading); lead does the same but aims ahead.
   --turn      plays every pond a quarter turn round, as an upright phone could show it.
   --check 40,30  exits 1 if any pond is won less than 40% of the time by the best skill, or falls 30 points below the mean of its neighbours. */
import { pathToFileURL, fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { resolve } from 'node:path';
globalThis.CanvasRenderingContext2D ??= class {}; globalThis.Path2D ??= class {};
const args = {}; for (let i = 2; i < process.argv.length; i++) if (process.argv[i].startsWith('--')) { const v = process.argv[i + 1]; args[process.argv[i].slice(2)] = !v || v.startsWith('--') ? true : (i++, v); }
const dir = resolve(args.js ?? fileURLToPath(new URL('../js', import.meta.url)));
const load = f => import(pathToFileURL(resolve(dir, f)).href);
const { Battle, launch, SHOT, SPEED, CELL, BOAT, BLAST, MAX_PEBBLES, MAX_URCHINS } = await load('fleet-sim.js');
const { MAPS } = await load('fleet-maps.js');
/** The same pond a quarter turn round, with you at the bottom, as a phone held upright could show it. */
export const turned = m => ({ ...m, rows: Array.from({ length: m.rows[0].length }, (_, c) => m.rows.map(r => ({ '>': '^', '^': '<', '<': 'v', v: '>' })[r.at(-1 - c)] ?? r.at(-1 - c)).join('')) });

const STEP = 1 / 60, TAU = Math.PI * 2, hyp = Math.hypot, gap = (a, b) => hyp(a.x - b.x, a.y - b.y);
const random = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/* wait: seconds before anything new is noticed. off: aim error, radians (one sigma). think: seconds between decisions. bounces: does it read a shot's path past a bounce?
   banks: banked throws tried per thought. margin: how much room it wants, px. care: chance it checks a throw won't come back. slip: chance a dodge goes wrong. ahead: share of the right lead it gives. */
export const SKILLS = {
  new: { wait: .34, off: .11, think: .17, bounces: false, banks: 1, margin: 8, care: .35, slip: .22, ahead: .4 },
  able: { wait: .22, off: .05, think: .1, bounces: true, banks: 4, margin: 13, care: .85, slip: .06, ahead: .85 },
};
const DIRS = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.round(Math.cos(i * TAU / 8)), Math.round(Math.sin(i * TAU / 8))])];

export function play(pond, skillName, seed, { limit = 180, aim = 'free', turn = false } = {}) {
  const k = SKILLS[skillName], rand = random(seed), r2 = random(seed ^ 0x5bd1e995), b = new Battle(turn ? turned(MAPS[pond]) : MAPS[pond], rand), me = b.me;
  const log = { pond, skill: skillName, seed, shots: {}, hits: {}, foeDeaths: {}, mine: 0, banks: 0 }; let source = null;
  const add = (o, key) => (o[key] = (o[key] ?? 0) + 1), nameOf = o => o === me ? 'own' : o.kind;
  { const fly = b.fly, burst = b.burst, hurt = b.hurt, lay = b.layUrchin;
    b.fly = (p, ...x) => { source = { by: nameOf(p.by), what: 'shot', hops: p.hops ?? 0, age: p.age, fast: hyp(p.vx, p.vy) > 300, foe: p.by }; fly.call(b, p, ...x); source = null; };
    b.burst = (u, mine) => { if (u.gone) return; const was = source; source = { by: nameOf(u.by), what: 'urchin', age: u.t, setOff: mine && !u.mine, foe: u.by }; burst.call(b, u, mine); source = was; };
    b.layUrchin = o => { if (o !== me) add(log.shots, `${o.kind} urchin`); lay.call(b, o); };
    b.hurt = (o, own) => {
      const hp = o.hp; hurt.call(b, o, own); if (o.hp === hp) return; const s = source ?? { by: '?', what: '?' };
      if (o === me) { log.death = { by: s.by, what: s.what, hops: s.hops, age: s.age, fast: s.fast, setOff: s.setOff }; if (s.by !== 'own') add(log.hits, s.what === 'urchin' ? `${s.by} urchin` : s.by); }
      else if (o.hp <= 0) add(log.foeDeaths, s.by === 'own' || s.setOff ? s.what === 'shot' ? s.hops ? 'my bank' : 'my shot' : 'my urchin' : s.foe === o ? 'itself' : 'a friend');
    }; }
  const gauss = () => Math.sqrt(-2 * Math.log(1 - r2())) * Math.cos(TAU * r2());
  const past = []; let next = 0, go = [0, 0], path = [], plan = 0, shotAt = null, stuck = 0, last = 0, drop = false; const seen = new Map(), slips = new Map();
  /** What it believes is coming: the shots it has had time to notice, each as places along the next .75 s. */
  const coming = () => {
    const all = [];
    for (const p of b.pebbles) {
      let s = seen.get(p.id); if (!s) seen.set(p.id, s = { t: b.t, hops: 0, slip: r2() < k.slip }); if ((p.hops ?? 0) !== s.hops) { s.hops = p.hops; s.t = b.t; }
      if (s.slip && p.age < .8) continue; if (p.mine ? p.age < .25 || !p.hops && !k.bounces : b.t - s.t < k.wait) continue;
      const q = { ...p }, at = []; for (let i = 0; i < 15; i++) { const out = b.skim(q, .05); if (out?.end || out?.crate !== undefined) break; if (!k.bounces && out?.skipped) break; at.push({ x: q.x, y: q.y }); } all.push(at);
    }
    for (const f of b.foes) if (f.mark > 0 && f.lane && f.k.marks - f.mark > k.wait) all.push({ lane: f.lane, i0: Math.round(f.mark / .025) });
    return all;
  };
  /** The least room it would have, sailing this way for .75 s. Each other boat, urchin and marked line counts too. */
  const room = (d, near) => {
    const l = hyp(...d) || 1, ux = d[0] / l, uy = d[1] / l; let x = me.x, y = me.y, worst = 80;
    for (let i = 0; i < 15; i++) {
      const v = SPEED * .05 * Math.min(1, (i + 1.5) / 2.5), nx = x + ux * v, ny = y + uy * v; if (!b.blocks(nx + Math.sign(ux) * BOAT * .8, y)) x = Math.min(b.W - BOAT, Math.max(BOAT, nx)); if (!b.blocks(x, ny + Math.sign(uy) * BOAT * .8)) y = Math.min(b.H - BOAT, Math.max(BOAT, ny));
      for (const n of near) {
        if (n.lane) { if (i > 9) for (let j = 0; j < n.lane.length; j += 3) worst = Math.min(worst, gap(n.lane[j], { x, y }) - BOAT - 4); continue; }
        if (n[i]) worst = Math.min(worst, gap(n[i], { x, y }) - BOAT - 4);
      }
      if (i > 5) for (const u of b.urchins) if ((u.mine ? u.t > 6 - 2.2 : u.t > k.wait)) worst = Math.min(worst, gap(u, { x, y }) - (u.mine || u.t > 4.2 ? BLAST + 8 : 48));
      for (const f of b.foes) if (f.swell > 0 && f.k.ring) worst = Math.min(worst, (gap(f, { x, y }) - 60) / 3);
    }
    return worst;
  };
  /** The way to a square when crates and lilies are allowed, for breaking through. */
  const through = (from, to) => {
    const cost = new Map([[from, 0]]), came = new Map(), open = [from], shut = new Set();
    while (open.length) {
      open.sort((a, c) => cost.get(c) - cost.get(a)); const i = open.pop(); if (i === to) break; if (shut.has(i)) continue; shut.add(i); const c = i % b.cols, r = Math.floor(i / b.cols);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const C = c + dx, R = r + dy, j = R * b.cols + C; if (C < 0 || R < 0 || C >= b.cols || R >= b.rows || b.cells[j] === '#') continue; const n = cost.get(i) + ('xl'.includes(b.cells[j]) ? 4 : 1); if (n < (cost.get(j) ?? 1e9)) { cost.set(j, n); came.set(j, i); open.push(j); } }
    }
    if (!came.has(to)) return []; const all = []; for (let i = to; i !== from; i = came.get(i)) all.unshift(i); return all;
  };
  const target = () => { const up = b.foes.filter(f => !f.leap), near = (up.length ? up : b.foes).map(f => ({ f, s: gap(f, me) + (b.clear(me, f) ? 0 : 160) + (f.k.hp > 1 ? 60 : 0) })).sort((a, c) => a.s - c.s); return near[0]?.f; };
  /** Somewhere to be: near enough to throw, in view when loaded and out of it when not. */
  const choose = (f, breaking) => {
    if (breaking) { path = through(b.index(me.x, me.y), b.index(f.x, f.y)); return; }
    const loaded = me.cool < .5 && b.out(me) < MAX_PEBBLES, range = { crab: 230, puffer: 215, kraken: 235, walrus: 230, heron: 200 }[f.kind] ?? 200; let best = null, most = -1e9;
    for (let n = 0; n < 22; n++) {
      const x = Math.min(b.W - 1, Math.max(1, me.x + (r2() - .5) * 460)), y = Math.min(b.H - 1, Math.max(1, me.y + (r2() - .5) * 400)), i = b.index(x, y), m = b.mid(i); if (b.blocks(m.x, m.y)) continue;
      let s = -Math.abs(gap(m, f) - range) / 60 - gap(m, me) / 240 + (b.clear(m, f) === loaded ? 1.6 : 0);
      for (const o of b.foes) { if (gap(o, m) < 120) s -= 2; if (o !== f && b.clear(m, o)) s -= .5; } for (const u of b.urchins) if (gap(u, m) < 110) s -= 4;
      if (s > most) { const w = b.way(b.index(me.x, me.y), i); if (!w) continue; most = s; best = w; }
    }
    if (gap(f, me) > 430) { const w = b.way(b.index(me.x, me.y), b.index(f.x, f.y)); if (w) best = w.slice(0, 5); }
    path = best ?? [];
  };
  const comesBack = a => { const p = launch(me, a, SHOT); for (let t = 0; t < 3; t += .025) { const out = b.skim(p, .025); if (out?.end || out?.crate !== undefined) return false; if (t > .25 && gap(p, me) < BOAT + 14) return true; } return false; };
  /** The angle to throw at, or null. */
  const sight = f => {
    const old = past[Math.max(0, past.length - 1 - Math.round(k.wait * 60))]?.get(f) ?? f, it = { x: old.x + old.vx * k.wait * k.ahead, y: old.y + old.vy * k.wait * k.ahead, vx: old.vx * k.ahead, vy: old.vy * k.ahead };
    if (aim !== 'free') {
      const near = [...b.foes].sort((p, q) => gap(p, me) - gap(q, me)), o = near.find(o => b.clear(me, o)) ?? near[0], t = aim === 'lead' ? gap(o, me) / SHOT : 0, a = Math.atan2(o.y + o.vy * t - me.y, o.x + o.vx * t - me.x);
      return b.clear(me, o) && !(r2() < k.care && comesBack(a)) ? a : null;
    }
    const t = gap(it, me) / SHOT, tries = [Math.atan2(it.y + it.vy * t - me.y, it.x + it.vx * t - me.x), Math.atan2(it.y - me.y, it.x - me.x)]; for (let i = 0; i < k.banks; i++) tries.push(r2() * TAU);
    const a = tries.find(a => b.trace(me, a, SHOT, it, [me], 1) >= 0); if (a === undefined || (r2() < k.care && comesBack(a))) return null; return a + gauss() * k.off;
  };
  while (!b.over && b.t < limit) {
    past.push(new Map(b.foes.map(f => [f, { x: f.x, y: f.y, vx: f.vx, vy: f.vy }]))); if (past.length > 40) past.shift();
    let fire = false;
    if (b.t >= next) {
      next = b.t + k.think * (.8 + r2() * .4); const f = target(), breaking = b.t - last > 7 && b.t - stuck > 0; if (!f) break;
      if (b.t >= plan || !path.length) { choose(f, breaking); plan = b.t + .6 + r2() * .8; }
      while (path.length && gap(typeof path[0] === 'number' ? b.mid(path[0]) : path[0], me) < 15) path.shift();
      let want = [0, 0], block = null;
      if (path.length) { const i = path[0], m = typeof i === 'number' ? b.mid(i) : i; if (typeof i === 'number' && b.blocks(m.x, m.y)) block = { i, m }; else { const a = Math.round(Math.atan2(m.y - me.y, m.x - me.x) / (TAU / 8)) * TAU / 8; want = [Math.round(Math.cos(a)), Math.round(Math.sin(a))]; } }
      const near = coming(), ok = room(want, near); go = want;
      if (ok < k.margin) { let most = ok; for (const d of DIRS) { const s = room(d, near) - (d[0] || d[1] ? 0 : 2); if (s > most + 1) { most = s; go = d; } } }
      const mineOut = b.urchins.filter(u => u.mine).length;
      if (block && !mineOut) { if (b.cells[block.i] === 'x' && gap(block.m, me) > 30 && r2() < .8) shotAt = { a: Math.atan2(block.m.y - me.y, block.m.x - me.x), t: b.t + .1 }; else drop = true; }
      else if (mineOut < MAX_URCHINS && b.foes.some(o => !o.leap && gap(o, me) < 78) && r2() < .3) drop = true;
      if (!shotAt && me.cool < .1 && b.out(me) < MAX_PEBBLES) { const a = sight(f); if (a !== null) shotAt = { a, t: b.t + k.wait * .5 }; }
      if (b.t - last > 25) { stuck = b.t + 4; last = b.t - 1; }
    }
    if (shotAt) { me.aim = shotAt.a; if (b.t >= shotAt.t) { fire = me.cool <= 0; if (b.t > shotAt.t + .5) shotAt = null; } }
    const was = b.out(me); b.step(STEP, { mx: go[0], my: go[1], aim: shotAt?.a ?? me.aim, fire, drop }); drop = false;
    for (const e of b.events.splice(0)) { if (e.type === 'throw') { if (e.mine) { log.mine++; last = b.t; shotAt = null; } else add(log.shots, e.kind); } if (e.type === 'bank') log.banks++; }
  }
  log.t = +b.t.toFixed(2); log.over = b.over ?? 'unfinished'; log.left = b.foes.map(f => f.kind); return log;
}

const list = s => s.split(',').flatMap(p => { const [a, z = a] = p.split('-').map(Number); return Array.from({ length: z - a + 1 }, (_, i) => a + i); });
const q = (a, p) => a.length ? [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * p)] : null;
const sum = (rows, key) => { const o = {}; for (const r of rows) for (const [n, v] of Object.entries(r[key])) o[n] = (o[n] ?? 0) + v; return o; };
export function digest(rows) {
  const n = rows.length, won = rows.filter(r => r.over === 'won'), lost = rows.filter(r => r.over === 'lost'), why = {}; for (const { death: d } of lost) { const name = d.by === 'own' ? `own ${d.what}` : d.what === 'urchin' ? `${d.by} urchin` : d.by; why[name] = (why[name] ?? 0) + 1; }
  const pct = x => +(100 * x / n).toFixed(1);
  return { n, win: pct(won.length), winT: q(won.map(r => r.t), .5), winT90: q(won.map(r => r.t), .9), dieT: q(lost.map(r => r.t), .5), early: pct(lost.filter(r => r.t < 3).length), young: pct(lost.filter(r => r.death.by !== 'own' && r.death.what === 'shot' && r.death.age < .45).length), bounced: pct(lost.filter(r => r.death.hops).length), unfinished: pct(n - won.length - lost.length), why,
    left: rows.filter(r => r.over === 'unfinished').map(r => r.left.join('+')), bankRate: +(100 * sum(rows, 'foeDeaths')['my bank'] / Math.max(1, Object.values(sum(rows, 'foeDeaths')).reduce((a, c) => a + c, 0)) || 0).toFixed(1), foeDeaths: sum(rows, 'foeDeaths'), shots: sum(rows, 'shots'), hits: sum(rows, 'hits') };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ponds = list(args.ponds ?? '1-24'), n = +(args.n ?? 150), skills = (args.skill ?? 'new,able').split(','), opts = { limit: +(args.limit ?? 180), aim: args.aim ?? 'free', turn: !!args.turn }, base = +(args.seed ?? 1);
  if (args.part) { for (const p of ponds) for (const s of skills) for (let i = 0; i < n; i++) process.stdout.write(`${JSON.stringify(play(p - 1, s, base * 1e6 + p * 1e4 + i, opts))}\n`); }
  else {
    const jobs = [...ponds], rows = [], pass = ['--n', n, '--skill', skills.join(), '--limit', opts.limit, '--aim', opts.aim, '--seed', base, '--js', dir, ...(opts.turn ? ['--turn'] : []), '--part'];
    await Promise.all(Array.from({ length: Math.min(+(args.jobs ?? cpus().length), jobs.length) }, async () => {
      for (let p; (p = jobs.shift());) await new Promise((ok, no) => { let text = ''; const c = spawn(process.execPath, [fileURLToPath(import.meta.url), '--ponds', String(p), ...pass.map(String)], { stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', d => (text += d)); c.on('close', e => { if (e) no(new Error(`pond ${p} failed`)); rows.push(...text.trim().split('\n').map(l => JSON.parse(l))); ok(); }); });
    }));
    const out = {}; for (const s of skills) for (const p of ponds) { const d = digest(rows.filter(r => r.skill === s && r.pond === p - 1)); (out[s] ??= {})[p] = d; }
    for (const s of skills) { console.log(`\n${s} (${opts.aim} aim, ${n} battles a pond)\npond                  win% winT p90T dieT <3s% close% bank% unfin%  causes of death`); for (const p of ponds) { const d = out[s][p]; console.log(`${String(p).padStart(2)} ${MAPS[p - 1].name.padEnd(17)} ${[d.win, d.winT, d.winT90, d.dieT, d.early, d.young, d.bankRate, d.unfinished].map(v => (v === null ? '-' : v.toFixed(0)).padStart(5)).join('')}   ${Object.entries(d.why).sort((a, c) => c[1] - a[1]).map(([w, c]) => `${w} ${c}`).join(', ')}`); } }
    if (args.json) writeFileSync(args.json, JSON.stringify(out));
    if (args.check) { const [min, jump] = String(args.check).split(',').map(Number), best = out[skills.at(-1)], bad = ponds.filter(p => { const near = [p - 1, p + 1].map(i => best[i]?.win).filter(v => v !== undefined), d = best[p]; return d.win < min || (near.length && near.reduce((a, c) => a + c, 0) / near.length - d.win > jump) || d.unfinished > 5; }); if (bad.length) { console.error(`Look at pond ${bad.join(', ')}`); process.exitCode = 1; } }
  }
}
