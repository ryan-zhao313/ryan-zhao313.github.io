/* The sky over the Tarn, where every picture you finish stays. It is drawn from the book, so there is nothing more to save. */
import { TAU, clamp, lerp, smooth, rng } from './math.js';
import { SHAPES, HERD, drawBeast, drawDog, dogToday, starDot } from './creatures.js';
import { book, calm } from './core.js';

/* Pictures it takes to bring up one more animal. The dog comes along with the first. */
const EACH = 2;
/* How wide the hill is, in screens. Any steeper and those at the ends would stand on air. */
const WIDE = 1.9;
let slots = [],
  still = null,
  hill = 0,
  crowd = [],
  dust = [];

export const kept = (have = book.all()) => SHAPES.filter(s => have[s.id]);
/** Who has come up to look: the dog, then animals you have walked home, one for every couple of pictures. */
function watchers(w, have = book.all()) {
  const n = kept(have).length,
    met = rng(41)
      .shuffle(HERD)
      .filter(h => have[h.id]);
  return n ? [{ dog: dogToday(w.day.seed) }, ...met.slice(0, Math.floor(n / EACH)).map(sp => ({ sp }))] : [];
}
/** Somebody this picture brought up the hill, or null. Asked once the picture is in the book. */
export function newcomer(w) {
  const n = kept().length;
  return n % EACH ? null : (watchers(w)[n / EACH]?.sp ?? null);
}

/** A picture of stars that fills this box. */
function figure(c, shape, { x, y, w, h }, r, glow = 1) {
  const at = ([a, b]) => [x + (a - 0.5) * w, y + (b - 0.5) * h];
  c.lineCap = 'round';
  c.lineWidth = Math.max(1.1, r * 0.32);
  c.strokeStyle = `rgba(200,220,255,${0.5 * glow})`;
  c.beginPath();
  for (const [a, b] of shape.lines) {
    c.moveTo(...at(shape.pts[a]));
    c.lineTo(...at(shape.pts[b]));
  }
  c.stroke();
  shape.pts.forEach((p, i) => starDot(c, ...at(p), r, i, '#fff0b4'));
}

const drawWatcher = (c, o, t, happy) =>
  o.dog ? drawDog(c, o.dog, t, o.L, 0, o.face, 0) : drawBeast(c, o.sp, t, o.L, { face: o.face, happy });
/** Looks at an animal as it is drawn, to find where its feet are and how wide it stands. A goose needs a smaller shadow than a tortoise. */
function measure(o) {
  const size = Math.ceil(o.L * 2),
    pic = document.createElement('canvas'),
    c = pic.getContext('2d', { willReadFrequently: true });
  pic.width = pic.height = size;
  c.translate(size / 2, size / 2);
  drawWatcher(c, o, 0.5, false);
  const { data } = c.getImageData(0, 0, size, size),
    solid = (x, y) => data[(y * size + x) * 4 + 3] > 120;
  /** The first and last solid spot on one line across. */
  const across = y => {
    let a = -1,
      b = -1;
    for (let x = 0; x < size; x++)
      if (solid(x, y)) {
        if (a < 0) a = x;
        b = x;
      }
    return a < 0 ? null : [a, b];
  };
  let foot = size - 1;
  while (foot > 0 && !across(foot)) foot--;
  // The feet, and the belly just above them. Tails, beaks and horns are higher up and throw no shadow here.
  const low = [],
    feet = [];
  for (let y = foot; y > foot - o.L * 0.24 && y > 0; y--) {
    const line = across(y);
    if (line) (y > foot - o.L * 0.07 ? feet : low).push(line);
  }
  const ends = list => [Math.min(...list.map(l => l[0])), Math.max(...list.map(l => l[1]))],
    [fa, fb] = ends(feet),
    [ba, bb] = ends(low.length ? low : feet),
    a = lerp(fa, ba, 0.6),
    b = lerp(fb, bb, 0.6);
  return { foot: foot - size / 2, mid: (a + b) / 2 - size / 2, half: (b - a) / 2 + o.L * 0.03 };
}

/** Gives every picture its own place: as many across as makes them biggest, each a little off its square so it doesn't look like a chart. */
export function layoutSky(w) {
  const r = rng(77),
    n = SHAPES.length,
    top = 74 / w.scale,
    L = w.small || !w.tall ? 62 : 84;
  hill = w.floor - (w.tall ? 34 : w.floor < w.H ? 2 : w.H * w.scale < 520 ? 74 : 104) / w.scale;
  const deep = hill - L * 0.95 - top,
    wide = w.W - 28 / w.scale;
  let best = null;
  for (let cols = 3; cols <= 12; cols++) {
    const rows = Math.ceil(n / cols),
      size = Math.min(wide / cols, (deep / rows) * 1.35);
    if (!best || size > best.size) best = { cols, rows, size };
  }
  const { cols, rows } = best,
    cw = wide / cols,
    ch = deep / rows,
    fw = Math.min(cw * 0.66, ch * 0.92, 190),
    order = r.shuffle(SHAPES);
  slots = order.map((shape, i) => {
    const row = Math.floor(i / cols),
      short = row === rows - 1 ? (cols * rows - n) / 2 : 0;
    return {
      shape,
      x: (w.W - wide) / 2 + ((i % cols) + 0.5 + short) * cw + r.range(-0.09, 0.09) * cw,
      y: top + (row + 0.5) * ch + r.range(-0.1, 0.1) * ch,
      w: fw,
      h: fw * 0.72,
    };
  });
  dust = Array.from({ length: 150 }, () => ({ x: r() * w.W, y: r() * hill, s: r() ** 3 * 1.5 + 0.4 }));
  // Where there isn't room for all, the dog and the latest to come are there.
  const [dog, ...rest] = watchers(w),
    room = Math.floor((w.W * 0.92) / (L * 1.02)) - 1;
  crowd = dog ? [dog, ...rest.slice(-room)] : [];
  crowd.forEach((o, i) => Object.assign(o, { L, x: w.W / 2 + (i - (crowd.length - 1) / 2) * L * 1.02, t: i * 1.7, face: i < crowd.length / 2 ? 1 : -1 }));
  for (const o of crowd) o.stand = measure(o);
  still = null;
}
/** What never moves is drawn once. The picture on its way up is left out until it lands. */
function paintStill(w, flying) {
  const have = book.all(),
    pic = document.createElement('canvas'),
    c = pic.getContext('2d');
  pic.width = Math.ceil(w.W * w.px);
  pic.height = Math.ceil(w.H * w.px);
  c.scale(w.px, w.px);
  const night = c.createLinearGradient(0, 0, 0, hill);
  night.addColorStop(0, '#0f1a57');
  night.addColorStop(0.7, '#25378f');
  night.addColorStop(1, '#4a55ac');
  c.fillStyle = night;
  c.fillRect(0, 0, w.W, w.H);
  c.fillStyle = '#dbe9ff';
  for (const d of dust) {
    c.globalAlpha = 0.45;
    c.beginPath();
    c.arc(d.x, d.y, d.s, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
  for (const s of slots) {
    if (have[s.shape.id]) {
      if (s.shape !== flying) figure(c, s.shape, s, clamp(s.w * 0.036, 2.2, 5));
    } else {
      // Room for one that hasn't fallen yet: a smudge, and nothing to say what it will be.
      const g = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.w * 0.4);
      g.addColorStop(0, 'rgba(150,175,255,.13)');
      g.addColorStop(1, 'rgba(150,175,255,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(s.x, s.y, s.w * 0.4, 0, TAU);
      c.fill();
    }
  }
  for (const [lift, col] of [
    [16, '#1c4f74'],
    [0, '#1d5f6d'],
  ]) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(w.W * (lift ? 0.2 : 0.55), hill - lift + w.H, w.W * WIDE, w.H, 0, 0, TAU);
    c.fill();
  }
  still = { pic, flying };
}
/** How high the hill is here. */
const groundAt = (w, x) => hill + w.H * (1 - Math.sqrt(1 - ((x - w.W * 0.55) / (w.W * WIDE)) ** 2));

/** `k` is how far the sky has opened. `up` is the picture on its way: { shape, from, k }. `met` is whoever comes up to see it, once it's there. `cheer` counts down while everyone is pleased. */
export function drawSky(c, w, { k, up, cheer = 0, met = null }) {
  const flying = up && up.k < 1 ? up.shape : null;
  if (!still || still.flying !== flying) paintStill(w, flying);
  c.save();
  c.globalAlpha = smooth(0, 1, k);
  c.drawImage(still.pic, 0, 0, w.W, w.H);
  const t = calm ? 0 : w.t,
    have = book.all();
  // A few of the stars you put back catch the light at a time.
  for (const [i, s] of slots.entries())
    if (have[s.shape.id] && s.shape !== flying) {
      const p = s.shape.pts[(i + Math.floor(t * 0.4 + i * 0.37)) % s.shape.pts.length],
        shine = Math.sin((((t * 0.4 + i * 0.37) % 1) * TAU) / 2);
      if (shine > 0.05) starDot(c, s.x + (p[0] - 0.5) * s.w, s.y + (p[1] - 0.5) * s.h, clamp(s.w * 0.036, 2.2, 5) * (1 + shine * 0.7), i, '#fffbe6');
    }
  for (const [i, o] of crowd.entries()) {
    if (flying && met && o.sp === met) continue;
    const hop = !calm && cheer > 0 ? Math.max(0, Math.sin(w.t * 7 + i * 1.9)) * 6 * clamp(cheer) : 0,
      flat = 1 - hop * 0.05;
    c.save();
    // Everyone stands a little way down the slope, so that feet and shadow are both on the grass.
    const { foot, mid, half } = o.stand,
      up = o.sp?.build === 'bee' ? o.L * 0.12 : 0;
    c.translate(o.x, groundAt(w, o.x) + o.L * 0.16);
    c.fillStyle = 'rgba(8,14,60,.36)';
    c.beginPath();
    c.ellipse(mid, -o.L * 0.015, half * flat * (up ? 0.75 : 1), Math.min(half * 0.3, o.L * 0.085) * flat, 0, 0, TAU);
    c.fill();
    c.translate(0, -foot - hop - up);
    drawWatcher(c, o, t + o.t, cheer > 0);
    c.restore();
  }
  c.restore();
  if (up && up.k < 1) {
    const s = slots.find(o => o.shape === up.shape),
      e = smooth(0, 1, up.k),
      at = Object.fromEntries(['x', 'y', 'w', 'h'].map(n => [n, lerp(up.from[n], s[n], e)]));
    at.y -= Math.sin(e * Math.PI) * 26;
    figure(c, up.shape, at, lerp(17, clamp(s.w * 0.036, 2.2, 5), e), lerp(2, 1, e));
  }
}
/** The picture under a finger. */
export function pictureAt(x, y) {
  const s = slots.find(o => Math.abs(o.x - x) < o.w * 0.62 && Math.abs(o.y - y) < o.h * 0.75);
  return s && { shape: s.shape, met: !!book.all()[s.shape.id] };
}
