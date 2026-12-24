import { ticks } from './haptics.js';
import { drawItem, drawFish, fitFish } from './creatures.js';

let raf = 0, last = null;
const el = () => document.getElementById('card');

/** Shows the thing you just met. Not a dialog: the water keeps moving behind it. */
export function showCard(item, { fresh, size, action, done }) {
  const box = el();
  box.replaceChildren();
  const pic = document.createElement('canvas'); pic.width = 640; pic.height = 300; pic.setAttribute('aria-hidden', 'true');
  const h = document.createElement('h2'); h.textContent = item.name;
  const p = document.createElement('p'); p.textContent = item.note;
  const facts = document.createElement('p'); facts.className = 'facts';
  facts.textContent = [size, fresh ? 'new in your book' : 'you\'ve met before'].filter(Boolean).join(', ').replace(/^./, s => s.toUpperCase());
  const b = document.createElement('button'); b.type = 'button'; b.className = 'main'; b.textContent = action; b.addEventListener('click', done, { once: true }); b.addEventListener('keydown', e => { if (e.repeat) e.preventDefault(); });
  box.append(pic, h, facts, p, ticks(b)); box.hidden = false; b.focus({ preventScroll: true });
  const c = pic.getContext('2d'), t0 = performance.now(); last = item;
  const loop = now => {
    if (box.hidden || last !== item) return;
    const t = (now - t0) / 1000; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 640, 300); c.translate(320, 150); c.rotate(-.06 + Math.sin(t) * .02);
    if (item.kind === 'fish') drawFish(c, item, t, fitFish(item, 470, 270), { effort: .8 }); else drawItem(c, item, t, 270);
    raf = requestAnimationFrame(loop);
  };
  cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
export function hideCard() { el().hidden = true; cancelAnimationFrame(raf); }
