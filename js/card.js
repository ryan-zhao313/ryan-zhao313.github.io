import { ticks } from './haptics.js';
import { TIERS, drawItem, drawFish, fitFish, starDot } from './creatures.js';
import { TAU, clamp } from './math.js';
import { calm } from './core.js';

let raf = 0;
const el = () => document.getElementById('card');

/** Turning rays of gold behind the picture, a burst of stars as it opens, then a slow twinkle. */
function goldShine(c, t) {
  c.save();
  c.scale(1.9, 1);
  const g = c.createRadialGradient(0, 0, 10, 0, 0, 148),
    show = clamp(t * 2.5);
  g.addColorStop(0, `rgba(255,205,60,${0.75 * show})`);
  g.addColorStop(0.55, `rgba(255,190,50,${0.38 * show})`);
  g.addColorStop(1, 'rgba(255,190,50,0)');
  c.fillStyle = g;
  c.beginPath();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + t * 0.22;
    c.moveTo(0, 0);
    c.arc(0, 0, 148, a, a + TAU / 28);
  }
  c.fill();
  c.globalAlpha = 0.6;
  c.beginPath();
  c.arc(0, 0, 148, 0, TAU);
  c.fill();
  c.restore();
}
function goldStars(c, t) {
  const COLS = ['#ffd034', '#ffb01f', '#fff3b8'];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      out = 1 - (1 - clamp(t / 1.1)) ** 3,
      far = 90 + ((i * 53) % 60),
      twinkle = Math.max(0, Math.sin(t * 2.2 + i * 1.7)),
      size = (5 + (i % 4) * 2) * (t < 1.1 ? 1 : twinkle);
    if (size > 0.4) starDot(c, Math.cos(a) * far * 1.95 * out, Math.sin(a) * far * 0.92 * out, size, a + t * 0.6, COLS[i % 3]);
  }
}
/** Shows the thing you just met. */
export function showCard(item, { fresh, size, action, done, low }) {
  const facts = [TIERS[item.tier]?.[0], size, fresh ? 'new in your book' : "you've met before"]
    .filter(Boolean)
    .join(', ')
    .replace(/^./, s => s.toUpperCase());
  openCard({
    title: item.name,
    facts,
    note: item.note,
    action,
    done,
    golden: !!item.golden,
    low,
    paint(c, t) {
      if (item.golden) goldShine(c, t);
      c.rotate(-0.06 + Math.sin(t) * 0.02);
      if (item.kind === 'fish') drawFish(c, item, t, fitFish(item, 470, 270), { effort: 0.8 });
      else drawItem(c, item, t, 370);
      if (item.golden) goldStars(c, t);
    },
  });
}
/** Somebody was unlocked: play as them now, or carry on as you were. */
export function showNew(who, { why, paint, play, done }) {
  openCard({
    title: who.name,
    note: `A new friend, for ${why}.`,
    action: `Play as ${who.name.toLowerCase().replace('maltese', 'Maltese')}`,
    done() {
      play(who.id);
      done();
    },
    also: { action: 'Not now', done },
    paint,
  });
}
/** A picture, a few words and one button, or two with `also`. Not a dialog: the game keeps moving behind it. A `low` one has no picture and stays at the bottom, for when the picture is what's behind it. */
export function openCard({ title, facts, note, action, done, also, paint, soft = false, golden = false, low = false }) {
  const box = el(),
    t0 = performance.now();
  box.replaceChildren();
  box.classList.toggle('soft', soft);
  box.classList.toggle('golden', golden);
  box.classList.toggle('low-card', low);
  const pic = document.createElement('canvas');
  pic.width = 640;
  pic.height = 300;
  pic.setAttribute('aria-hidden', 'true');
  const h = document.createElement('h2');
  h.textContent = title;
  const p = document.createElement('p');
  p.textContent = note;
  const line = document.createElement('p');
  line.className = 'facts';
  line.textContent = facts;
  const button = (words, go) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = words;
    // The card can land under a finger that is still playing.
    b.addEventListener('click', () => {
      if (performance.now() - t0 > 450) go();
    });
    b.addEventListener('keydown', e => {
      if (e.repeat) e.preventDefault();
    });
    return b;
  };
  const b = button(action, done);
  b.className = 'main';
  box.append(...(low ? [] : [pic]), h, ...(facts ? [line] : []), p, ticks(b));
  if (also) {
    const more = document.createElement('div');
    more.className = 'also';
    more.append(ticks(button(also.action, also.done)));
    box.append(more);
  }
  box.hidden = false;
  b.focus({ preventScroll: true });
  cancelAnimationFrame(raf);
  if (low) return;
  const c = pic.getContext('2d');
  const loop = now => {
    if (box.hidden || !box.isConnected) return;
    const t = (now - t0) / 1000;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 640, 300);
    c.translate(320, 150);
    paint(c, calm ? 2 : t);
    if (!calm) raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}
export function hideCard() {
  el().hidden = true;
  cancelAnimationFrame(raf);
}
