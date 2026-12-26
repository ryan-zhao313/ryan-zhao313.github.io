import { stage, clamp, lerp, TAU, sound, book, rng, smooth } from './core.js';
import { buzz } from './haptics.js';
import { SHAPES, starDot } from './creatures.js';
import { showCard, hideCard } from './card.js';

let shape,
  gaps = [],
  stars = [],
  held = null,
  done = 0,
  order = [],
  round = 0,
  sky = [],
  sparks = [],
  drifting = [],
  flash = 0,
  fresh = false,
  carded = false,
  aimed = null,
  top = 0,
  low = 0,
  box = {};

function layout(w) {
  box = { x: w.W / 2, y: w.floor * (w.tall ? 0.38 : 0.37), w: Math.min(w.W * 0.66, 640), h: Math.min(w.floor * 0.42, 390) };
  box.y = Math.max(box.y, 90 / w.scale + box.h / 2);
  /* How far up and down a star may go before it would be under the bars. */
  const edge = (bar, side) => document.querySelector(bar).getBoundingClientRect()[side] / w.scale;
  top = edge('.top', 'bottom') + 18;
  low = Math.min(w.floor - 24, edge('.low', 'top') - 18);
}
const gapAt = ([x, y]) => ({ x: box.x + (x - 0.5) * box.w, y: box.y + (y - 0.5) * box.h });
function deal(w) {
  shape = order[round++ % order.length];
  done = 0;
  flash = 0;
  carded = false;
  layout(w);
  gaps = shape.pts.map(p => ({ p, ...gapAt(p), full: false }));
  const n = gaps.length;
  stars = gaps.map((g, i) => ({
    x: w.W * (0.5 + (i - (n - 1) / 2) * Math.min(0.1, 0.76 / n)),
    y: w.floor * (w.tall ? 0.85 : 0.81) + Math.sin(i * 2.1) * 26,
    vx: 0,
    vy: 0,
    r: 15,
    spin: i,
    hop: 0,
    set: null,
    thrown: false,
    born: -i * 0.18,
  }));
  w.hint(round === 1 ? 'Pull a star back, then let go to fling it into a gap.' : 'A few more have fallen.');
}
/** Moves a loose star on a little, and returns the gap that caught it, if one did. Gaps only pull a star that has been thrown, or knocked by one that was, so nothing sets itself. Aiming runs this ahead with `heard` off, so the dots show where the star really goes. */
function drift(w, s, dt, heard) {
  const v = Math.hypot(s.vx, s.vy),
    drag = Math.exp(-dt * 1.35);
  s.vx *= drag;
  s.vy *= drag;
  s.spin += v * dt * 0.012;
  if (s.thrown)
    for (const g of gaps)
      if (!g.full) {
        const dx = g.x - s.x,
          dy = g.y - s.y,
          d = Math.hypot(dx, dy) || 1;
        if (d < 95) {
          const f = (1 - d / 95) * 2100;
          s.vx += (dx / d) * f * dt;
          s.vy += (dy / d) * f * dt;
          s.vx *= 1 - dt * 3;
          s.vy *= 1 - dt * 3;
        }
        if (d < 26 && v < 560) return g;
      }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.hop += v * dt;
  if (s.hop > 58) {
    s.hop = 0;
    if (heard && v > 60) {
      w.splash(s.x, s.y, 13, clamp(v / 500, 0.25, 1.1));
      if (v > 200) sound.fx('skip');
    }
  }
  if (w.landAt(s.x, s.y) > -0.06) {
    const [gx, gy] = w.uphill(s.x, s.y),
      into = s.vx * gx + s.vy * gy;
    if (into > 0) {
      s.vx -= gx * into * 1.7;
      s.vy -= gy * into * 1.7;
      if (heard) sound.fx('knock');
    }
    s.x -= gx * 3;
    s.y -= gy * 3;
  }
  s.x = clamp(s.x, 24, w.W - 24);
  if (s.y < top || s.y > low) {
    s.y = clamp(s.y, top, low);
    if (s.y === top ? s.vy < 0 : s.vy > 0) s.vy *= -0.5;
  }
  return null;
}
/** How the star in hand would fly if let go now: the way it takes, as x, y, x, y, up to the gap that catches it or the first star it hits. */
function foresee(w, vx, vy) {
  const s = { ...held, vx, vy, thrown: true },
    way = [s.x, s.y];
  for (let i = 0; i < 300; i++) {
    const g = drift(w, s, 1 / 60);
    if (g) {
      way.push(g.x, g.y);
      return { way, into: g };
    }
    way.push(s.x, s.y);
    if (stars.some(q => meets(s, q) && (q.x - s.x) * s.vx + (q.y - s.y) * s.vy > 0)) break;
  }
  return { way, into: null };
}
const meets = (s, q) => q !== held && !q.set && q.born >= 0 && Math.hypot(q.x - s.x, q.y - s.y) < 32;
/** How hard the star in hand is pulled back, and the speed that gives it. Too small a pull is no throw. */
function throwing(w) {
  const dx = held.ox - w.pointer.x,
    dy = held.oy - w.pointer.y,
    d = Math.hypot(dx, dy),
    pull = Math.min(d, 190);
  return d > 12 && { ux: dx / d, uy: dy / d, pull, vx: (dx / d) * pull * 6.1, vy: (dy / d) * pull * 6.1 };
}
/** Puts the finished picture away and drops the next few stars. */
function next(w) {
  if (!carded) return;
  hideCard();
  deal(w);
  document.getElementById('play').focus({ preventScroll: true });
}
const scene = {
  trees: 26,
  near: 0.76,
  time: 'night',
  weather: 'clear',
  words: 'Night, very still',
  again: 'New sky',
  shape(w, r) {
    w.edge = r.range(0.02, 0.07);
  },
  land(x, y, w, n) {
    const e = Math.min(x, w.W - x, y * 1.1, w.H - y) / Math.min(w.W, w.H);
    return 0.2 + w.edge - e * 4.2 + (n(x / 170, y / 170) - 0.5) * 0.5;
  },
  start(w) {
    const r = rng(w.day.seed * 3);
    order = r.shuffle(SHAPES);
    const have = book.all();
    order.sort((a, b) => !!have[a.id] - !!have[b.id]);
    sky = Array.from({ length: 120 }, () => ({ x: r(), y: r(), s: r() ** 3 * 1.9 + 0.5, p: r() * TAU }));
    drifting = Array.from({ length: 13 }, () => ({ x: r(), y: r(), p: r() * TAU }));
    deal(w);
  },
  resized(w, kx, ky) {
    layout(w);
    gaps.forEach(g => Object.assign(g, gapAt(g.p)));
    for (const s of stars)
      if (s.set) {
        s.x = s.set.x;
        s.y = s.set.y;
      } else {
        s.x *= kx;
        s.y *= ky;
      }
    held = null;
  },
  press(w) {
    if (carded) {
      if (flash > 4) next(w);
      return;
    }
    const P = w.pointer;
    let best = null,
      bd = 62;
    for (const s of stars)
      if (!s.set && s.born >= 0) {
        const d = Math.hypot(s.x - P.x, s.y - P.y);
        if (d < bd) {
          bd = d;
          best = s;
        }
      }
    if (best) {
      held = best;
      held.ox = P.x;
      held.oy = P.y;
      held.pull = 0;
      best.vx = best.vy = 0;
      sound.fx('grab');
    } else {
      w.splash(P.x, P.y, 20, 1.3);
      sound.fx('splash');
    }
  },
  release(w) {
    if (!held) return;
    const go = throwing(w);
    if (go) {
      held.vx = go.vx;
      held.vy = go.vy;
      held.hop = 0;
      held.thrown = true;
      sound.fx('fling');
      w.splash(held.x, held.y, 20, 1.6);
    }
    held = null;
  },
  update(w, dt) {
    if (held) {
      const pull = Math.floor(Math.min(190, Math.hypot(held.ox - w.pointer.x, held.oy - w.pointer.y)) / 27);
      if (pull !== held.pull) {
        held.pull = pull;
        buzz('stretch');
      }
    }
    for (const s of stars) {
      if (s.born < 0) {
        s.born += dt;
        if (s.born >= 0) {
          w.splash(s.x, s.y, 20, 1.9);
          sound.fx('twinkle');
        }
        continue;
      }
      if (s.set) {
        s.x = lerp(s.x, s.set.x, Math.min(1, dt * 9));
        s.y = lerp(s.y, s.set.y, Math.min(1, dt * 9));
        continue;
      }
      if (s === held) continue;
      const g = drift(w, s, dt, true);
      if (g) {
        put(w, s, g);
        continue;
      }
      for (const q of stars)
        if (q !== s && !q.set && q !== held && q.born >= 0) {
          const dx = s.x - q.x,
            dy = s.y - q.y,
            d = Math.hypot(dx, dy) || 1;
          if (d < 32) {
            const push = (32 - d) / 2;
            s.thrown = q.thrown = s.thrown || q.thrown;
            s.x += (dx / d) * push;
            s.y += (dy / d) * push;
            q.x -= (dx / d) * push;
            q.y -= (dy / d) * push;
            const imp = ((q.vx - s.vx) * dx) / d + ((q.vy - s.vy) * dy) / d;
            if (imp > 0) {
              s.vx += (dx / d) * imp * 0.9;
              s.vy += (dy / d) * imp * 0.9;
              q.vx -= (dx / d) * imp * 0.9;
              q.vy -= (dy / d) * imp * 0.9;
              sound.fx('bump');
            }
          }
        }
    }
    sparks = sparks.filter(p => (p.t += dt * 1.3) < 1);
    if (done === gaps.length) {
      flash += dt;
      if (flash > 2.6 && !carded) {
        carded = true;
        w.hint('');
        showCard(shape, { fresh, low: true, action: 'More stars', done: () => next(w) });
      }
    }
  },
  draw() {},
  glow(w, dt) {
    const c = w.ctx;
    for (const s of sky) {
      const x = s.x * w.W,
        y = s.y * w.H;
      if (w.landAt(x, y) > -0.08) continue;
      c.globalAlpha = 0.35 + 0.4 * Math.sin(w.t * 0.8 + s.p) ** 2;
      c.fillStyle = '#dbe9ff';
      c.beginPath();
      c.arc(x, y, s.s, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    const all = done === gaps.length,
      glowUp = all ? smooth(0, 1.6, flash) : 0;
    shape.lines.forEach(([a, b]) => {
      const A = gaps[a],
        B = gaps[b],
        lit = A.full && B.full;
      c.setLineDash(lit ? [] : [2, 13]);
      c.lineCap = 'round';
      c.lineWidth = lit ? 2.4 + glowUp * 2.4 : 2;
      c.strokeStyle = lit ? `rgba(214,230,255,${0.65 + glowUp * 0.35})` : 'rgba(190,215,255,.34)';
      c.beginPath();
      c.moveTo(A.x, A.y);
      c.lineTo(B.x, B.y);
      c.stroke();
    });
    c.setLineDash([]);
    /* The gap that will catch the star in hand lights up. */
    const go = held && throwing(w),
      { way, into } = go ? foresee(w, go.vx, go.vy) : {};
    aimed = into ?? null;
    gaps.forEach((g, i) => {
      if (g.full) return;
      g.lit = lerp(g.lit ?? 0, g === aimed ? 1 : 0, Math.min(1, dt * 14));
      c.strokeStyle = 'rgba(214,230,255,.85)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(g.x, g.y, 17 + Math.sin(w.t * 2 + i) * 2.2, 0, TAU);
      c.stroke();
      if (g.lit < 0.02) return;
      c.globalAlpha = g.lit;
      c.fillStyle = 'rgba(255,232,150,.32)';
      c.fill();
      c.strokeStyle = '#fff0b4';
      c.lineWidth = 3.5;
      c.stroke();
      c.globalAlpha = 1;
    });
    if (go) {
      const { ux, uy, pull } = go,
        n = way.length / 2 - 1;
      let far = 0;
      for (let i = 1; i <= n; i++) far += Math.hypot(way[i * 2] - way[i * 2 - 2], way[i * 2 + 1] - way[i * 2 - 1]);
      c.fillStyle = '#fff6cf';
      for (let i = 1, k = 0, at = 0; i <= n && k < 16; i++) {
        at += Math.hypot(way[i * 2] - way[i * 2 - 2], way[i * 2 + 1] - way[i * 2 - 1]);
        if (at < (far * (k + 1)) / 16 - 0.01) continue;
        k = Math.floor((at / far) * 16 + 0.01);
        c.globalAlpha = (1 - k / 16) * 0.9 + 0.1;
        c.beginPath();
        c.arc(way[i * 2], way[i * 2 + 1], 4.4 - (k / 16) * 2.6, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 0.55;
      c.lineWidth = 3;
      c.strokeStyle = '#fff6cf';
      c.beginPath();
      c.moveTo(held.x, held.y);
      c.lineTo(held.x - ux * pull * 0.45, held.y - uy * pull * 0.45);
      c.stroke();
      c.globalAlpha = 1;
    }
    for (const s of stars) {
      if (s.born < 0) continue;
      const { x, y } = s,
        R = s.r * (s.set ? 0.82 + glowUp * 0.35 : 1),
        g = c.createRadialGradient(x, y, 2, x, y, R * 4.4);
      g.addColorStop(0, 'rgba(255,232,150,.62)');
      g.addColorStop(0.35, 'rgba(255,214,120,.2)');
      g.addColorStop(1, 'rgba(255,200,100,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, R * 4.4, 0, TAU);
      c.fill();
      starDot(c, x, y, R, s.spin * 0.3 + w.t * 0.05, s === held ? '#fff' : '#fff0b4');
      if (!s.set) {
        c.fillStyle = '#7a5a1c';
        for (const k of [-1, 1]) {
          c.beginPath();
          c.arc(x + k * R * 0.24, y - R * 0.02, R * 0.085, 0, TAU);
          c.fill();
        }
      }
    }
    for (const p of sparks) {
      const e = 1 - (1 - p.t) ** 2;
      c.globalAlpha = 1 - p.t;
      starDot(c, p.x + Math.cos(p.a) * p.v * e, p.y + Math.sin(p.a) * p.v * e, 3.4, p.a);
    }
    c.globalAlpha = 1;
    for (const f of drifting) {
      f.x += Math.sin(w.t * 0.3 + f.p) * dt * 0.012;
      f.y += Math.cos(w.t * 0.23 + f.p * 2) * dt * 0.012;
      const x = f.x * w.W,
        y = f.y * w.H;
      if (w.landAt(x, y) < 0) continue;
      c.globalAlpha = Math.max(0, Math.sin(w.t * 1.1 + f.p)) * 0.9;
      const g = c.createRadialGradient(x, y, 0, x, y, 17);
      g.addColorStop(0, '#f1ff9a');
      g.addColorStop(0.2, 'rgba(214,255,120,.6)');
      g.addColorStop(1, 'rgba(200,255,100,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, 17, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  },
};
/** A star is back where it goes. */
function put(w, s, g) {
  g.full = true;
  s.set = g;
  done++;
  sound.fx('note', done - 1);
  w.splash(g.x, g.y, 24, 1.9);
  for (let i = 0; i < 14; i++) sparks.push({ x: g.x, y: g.y, a: Math.random() * TAU, v: 40 + Math.random() * 120, t: 0 });
  const left = gaps.length - done;
  if (left) w.hint(`${done === 1 ? "That's one. " : ''}${left === 1 ? 'One gap left.' : `${left} gaps left.`}`);
  else finish(w);
}
function finish(w) {
  fresh = book.add(shape.id);
  setTimeout(() => sound.fx('finale'), 350);
  w.hint(`${shape.name}.`);
}
stage('stars', scene);
window.game.debug = () => ({
  done,
  shape: shape.id,
  gaps: gaps.map(g => ({ x: g.x, y: g.y, full: g.full })),
  aimed: gaps.indexOf(aimed),
  stars: stars.map(s => ({ x: s.x, y: s.y, set: !!s.set, v: Math.hypot(s.vx, s.vy) })),
});
