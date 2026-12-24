import { ticks } from './haptics.js';
import { drawItem, drawFish, fitFish } from './creatures.js';

let raf = 0;
const el = () => document.getElementById('card');

/** Shows the thing you just met. */
export function showCard(item, { fresh, size, action, done }) {
  const facts = [size, fresh ? 'new in your book' : "you've met before"]
    .filter(Boolean)
    .join(', ')
    .replace(/^./, s => s.toUpperCase());
  openCard({
    title: item.name,
    facts,
    note: item.note,
    action,
    done,
    paint(c, t) {
      c.rotate(-0.06 + Math.sin(t) * 0.02);
      if (item.kind === 'fish') drawFish(c, item, t, fitFish(item, 470, 270), { effort: 0.8 });
      else drawItem(c, item, t, 370);
    },
  });
}
/** A picture, a few words and one button. Not a dialog: the game keeps moving behind it. */
export function openCard({ title, facts, note, action, done, paint, soft = false }) {
  const box = el(),
    t0 = performance.now();
  box.replaceChildren();
  box.classList.toggle('soft', soft);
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
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'main';
  b.textContent = action;
  // The card can land under a finger that is still playing.
  b.addEventListener('click', () => {
    if (performance.now() - t0 > 450) done();
  });
  b.addEventListener('keydown', e => {
    if (e.repeat) e.preventDefault();
  });
  box.append(pic, h, ...(facts ? [line] : []), p, ticks(b));
  box.hidden = false;
  b.focus({ preventScroll: true });
  const c = pic.getContext('2d');
  const loop = now => {
    if (box.hidden || !box.isConnected) return;
    const t = (now - t0) / 1000;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 640, 300);
    c.translate(320, 150);
    paint(c, t);
    raf = requestAnimationFrame(loop);
  };
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(loop);
}
export function hideCard() {
  el().hidden = true;
  cancelAnimationFrame(raf);
}
