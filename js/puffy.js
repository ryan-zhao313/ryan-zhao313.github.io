/* A few pairs of hidden canvases per size, used in turn. Painting on one that was just copied from makes the browser duplicate it first, which was most of the cost of a frame. */
const shelves = new Map();
function pair(size) {
  let s = shelves.get(size);
  if (!s) shelves.set(size, (s = { next: 0, all: [] }));
  const i = s.next;
  s.next = (i + 1) % (size > 512 ? 4 : size > 256 ? 12 : 40);
  return (s.all[i] ??= [0, 1].map(() => {
    const k = document.createElement('canvas');
    k.width = k.height = size;
    return k.getContext('2d');
  }));
}
/* Gives the memory back while nobody is looking, so coming back doesn't have to restore it all at once. */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) shelves.clear();
});
const wipe = (c, size) => {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.clearRect(0, 0, size, size);
};
/** Paints a flat drawing off screen, then rounds it with one soft light from the top left. Shading the finished picture means no parts can poke through each other. `paint` may call its second argument to finish a layer, so what comes next gets an unbroken edge of its own. `box` is the room the drawing needs, as left, top, right, bottom in units of L: work grows with its area. `shadow` casts the drawing's own outline. */
export function puffy(c, L, paint, { k = 1, box = [-1, -1, 1, 1], shadow } = {}) {
  const m = c.getTransform(),
    s = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)),
    u = L * s,
    across = [0, 2].flatMap(i => [1, 3].map(j => (m.a * box[i] + m.c * box[j]) * L)),
    down = [0, 2].flatMap(i => [1, 3].map(j => (m.b * box[i] + m.d * box[j]) * L));
  const x = Math.floor(m.e + Math.min(...across)) - 1,
    y = Math.floor(m.f + Math.min(...down)) - 1,
    w = Math.ceil(m.e + Math.max(...across)) + 1 - x,
    n = Math.ceil(m.f + Math.max(...down)) + 1 - y,
    mid = m.f - y;
  if (u < 2 || x > c.canvas.width || y > c.canvas.height || x + w < 0 || y + n < 0) return;
  const size = 2 ** Math.max(6, Math.ceil(Math.log2(Math.max(w, n)))),
    [a, spare] = pair(size);
  let b = spare;
  wipe(a, size);
  const onto = (from, alpha = c.globalAlpha, dx = 0, dy = 0) => {
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = alpha;
    c.drawImage(from.canvas, 0, 0, w, n, x + dx, y + dy, w, n);
    c.restore();
  };
  const finish = () => {
    a.save();
    a.setTransform(1, 0, 0, 1, 0, 0);
    a.globalAlpha = 1;
    a.globalCompositeOperation = 'source-atop';
    const g = a.createLinearGradient(0, mid - u * 0.4, 0, mid + u * 0.38);
    g.addColorStop(0, `rgba(255,255,255,${0.16 * k})`);
    g.addColorStop(0.45, 'rgba(255,255,255,0)');
    g.addColorStop(0.55, 'rgba(44,24,92,0)');
    g.addColorStop(1, `rgba(44,24,92,${0.1 * k})`);
    a.fillStyle = g;
    a.fillRect(0, 0, w, n);
    if (shadow) {
      const [f] = pair(size);
      wipe(f, size);
      f.drawImage(a.canvas, 0, 0);
      f.globalCompositeOperation = 'source-in';
      f.fillStyle = shadow.col;
      f.fillRect(0, 0, w, n);
      f.globalCompositeOperation = 'destination-out';
      f.drawImage(a.canvas, -shadow.x * s, -shadow.y * s);
      onto(f, shadow.alpha, shadow.x * s, shadow.y * s);
    }
    if (!b) [, b] = pair(size);
    wipe(b, size);
    b.drawImage(a.canvas, 0, 0);
    b.globalCompositeOperation = 'source-in';
    b.fillStyle = `rgba(44,24,92,${0.16 * k})`;
    b.fillRect(0, 0, w, n);
    b.globalCompositeOperation = 'destination-out';
    b.drawImage(a.canvas, -0.008 * u, -0.028 * u);
    onto(a);
    onto(b);
    b = null;
    a.globalCompositeOperation = 'source-over';
    a.clearRect(0, 0, size, size);
    a.restore();
  };
  a.save();
  a.setTransform(m.a, m.b, m.c, m.d, m.e - x, m.f - y);
  paint(a, finish);
  a.restore();
  finish();
}
