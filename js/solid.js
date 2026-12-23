import { TAU, clamp } from './math.js';

/* Characters are balls and limbs in 3D: x forward, y to their right, z up, feet at z = 0. Each group is lit as one shape in two flat tones. */

const SIN = .56, COS = .83;
const tones = new Map();
export function dim(col, k = .24) {
  const key = col + k; if (tones.has(key)) return tones.get(key);
  const n = parseInt(col.slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16), f = (v, to) => Math.round(v + (to - v) * k);
  const out = `rgb(${f(n >> 16, 44)},${f(n >> 8 & 255, 24)},${f(n & 255, 92)})`; tones.set(key, out); return out;
}

export class Solid {
  constructor(L, yaw = 0) { this.L = L; this.groups = new Map(); this.yaw = yaw; this.frame = null; }
  /** Places following parts inside a turning joint, such as a head on its neck. */
  joint(x, y, z, yaw = 0, nod = 0) { this.frame = { x, y, z, c: Math.cos(yaw), s: Math.sin(yaw), nc: Math.cos(nod), ns: Math.sin(nod) }; return this; }
  root() { this.frame = null; return this; }
  turn([x, y, z], point = true) {
    const f = this.frame;
    if (f) { [x, z] = [x * f.nc + z * f.ns, z * f.nc - x * f.ns]; [x, y] = [x * f.c - y * f.s, x * f.s + y * f.c]; if (point) { x += f.x; y += f.y; z += f.z; } }
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), X = x * c - y * s, Y = x * s + y * c;
    return { x: X * this.L, y: (Y * SIN - z * COS) * this.L, d: Y * COS + z * SIN };
  }
  group(name, col, shade, lift = 0) { let g = this.groups.get(name); if (!g) { g = { col, shade: shade ?? dim(col), lift, balls: [], marks: [], d: 0, n: 0 }; this.groups.set(name, g); } return g; }
  ball(g, x, y, z, r, flat = 1) { const p = this.turn([x, y, z]); p.r = r * this.L; p.v = p.r * Math.hypot(SIN, flat * COS); g.balls.push(p); g.d += p.d; g.n++; return { x, y, z, r, flat, g }; }
  limb(g, a, b, r1, r2 = r1) {
    const A = this.turn(a), B = this.turn(b), n = Math.max(2, Math.ceil(Math.hypot(A.x - B.x, A.y - B.y) / (Math.min(r1, r2) * this.L * .22)));
    for (let i = 0; i <= n; i++) { const k = i / n, r = (r1 + (r2 - r1) * k) * this.L; g.balls.push({ x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k, r, v: r }); }
    g.d += A.d + B.d; g.n += 2;
  }
  /** Something flat lying on a ball's surface, in direction n. It foreshortens and hides round the back. */
  mark(o, n, rx, ry, col, open = 1) {
    const l = Math.hypot(...n), u = n.map(v => v / l), p = this.turn([o.x + u[0] * o.r, o.y + u[1] * o.r, o.z + u[2] * o.r * o.flat]), q = this.turn(u, false);
    if (q.d > .06) o.g.marks.push({ x: p.x, y: p.y, a: Math.atan2(q.y, q.x), k: clamp(q.d * 1.25), rx: rx * this.L, ry: ry * this.L * open, col });
  }
  line(o, dirs, w, col) {
    if (this.turn(dirs[dirs.length >> 1], false).d < .12) return;
    o.g.marks.push({ col, w: w * this.L, path: dirs.map(n => { const l = Math.hypot(...n); return this.turn([o.x + n[0] / l * o.r, o.y + n[1] / l * o.r, o.z + n[2] / l * o.r * o.flat]); }) });
  }
  /** A band round a limb: only the half facing us is drawn, so it wraps instead of floating. */
  band(name, at, axis, r, w, col, lift = 0) {
    const l = Math.hypot(...axis), [ax, , az] = axis.map(v => v / l), pts = [];
    for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, s = Math.sin(a), c = Math.cos(a); const n = [az * c, s, -ax * c]; pts.push({ p: this.turn([at[0] + n[0] * r, at[1] + n[1] * r, at[2] + n[2] * r]), v: this.turn(n, false).d > -.02 }); }
    const first = pts.findIndex((q, i) => q.v && !pts[(i + 35) % 36].v), path = []; for (let i = 0; i < 36; i++) { const q = pts[(first + i) % 36]; if (!q.v) break; path.push(q.p); }
    const g = this.group(name, col, null, lift); g.d += this.turn(at).d; g.n++; g.marks.push({ col, w: w * this.L, path });
  }
  draw(c) {
    c.lineCap = c.lineJoin = 'round';
    for (const g of [...this.groups.values()].sort((a, b) => a.d / a.n + a.lift - b.d / b.n - b.lift)) {
      for (const lit of [0, 1]) {
        c.fillStyle = lit ? g.col : g.shade; c.beginPath();
        for (const b of g.balls) { const k = lit ? .86 : 1, x = b.x - lit * b.r * .09, y = b.y - lit * b.v * .11; c.moveTo(x + b.r * k, y); c.ellipse(x, y, b.r * k, b.v * k, 0, 0, TAU); }
        c.fill();
      }
      for (const m of g.marks) {
        if (m.path) { c.strokeStyle = m.col; c.lineWidth = m.w; c.beginPath(); m.path.forEach(p => c.lineTo(p.x, p.y)); c.stroke(); continue; }
        c.save(); c.translate(m.x, m.y); c.rotate(m.a); c.scale(m.k, 1); c.rotate(-m.a); c.fillStyle = m.col; c.beginPath(); c.ellipse(0, 0, m.rx, m.ry, 0, 0, TAU); c.fill(); c.restore();
      }
    }
  }
}

export function contact(c, L, shade, rx = .3, ry = .15) { c.fillStyle = shade; c.beginPath(); c.ellipse(L * .03, L * .02, L * rx, L * ry, 0, 0, TAU); c.fill(); }

/* Turns a flat top-down drawing into a solid by stacking it: dark copies for the sides, the drawing on top. */
const sprites = new WeakMap();
function sprite(key, L, paint) {
  let s = sprites.get(key); if (s && s.L >= L * .8 && s.L <= L * 1.6) return s;
  const N = Math.ceil(L * 2.6), make = side => { const k = document.createElement('canvas'); k.width = k.height = N; const c = k.getContext('2d'); c.translate(N / 2, N / 2); c.scale(2, 2); paint(c, L); if (side) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(34,22,92,.38)'; c.fillRect(0, 0, N, N); } return k; };
  s = { L, N, top: make(false), side: make(true) }; sprites.set(key, s); return s;
}
export function drawStack(c, key, L, paint, { a = 0, high = .13, tilt = .72, rise, roll = 0 } = {}) {
  const s = sprite(key, L, paint), S = s.N / 2 * L / s.L, H = L * high, n = Math.max(2, Math.round(H / 1.3));
  const layer = (z, f) => { c.save(); c.translate(z * roll, -z); c.scale(1, tilt); c.rotate(a); f(); c.restore(); };
  for (let i = 0; i < n; i++) layer(H * i / n, () => c.drawImage(s.side, -S / 2, -S / 2, S, S));
  layer(H, () => c.drawImage(s.top, -S / 2, -S / 2, S, S));
  if (rise) { const R = rise.h * L, m = Math.max(3, Math.round(R / 1.3)); for (let i = 0; i <= m; i++) layer(H + R * i / m, () => rise.paint(c, L, i / m, i === m)); }
}
