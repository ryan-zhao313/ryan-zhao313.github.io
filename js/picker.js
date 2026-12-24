import { TAU } from './math.js';

/** A round picture of a face, `size` pixels across: `paint` draws the whole body at size L, and `head` is where its face is. A `dark` one is only a shape, for somebody still locked. */
export function facePicture(size, back, L, head, paint, dark) {
  const k = document.createElement('canvas'),
    c = k.getContext('2d'),
    look = getComputedStyle(document.documentElement);
  k.width = k.height = size * 2;
  k.style.width = k.style.height = `${size}px`;
  c.beginPath();
  c.arc(size, size, size, 0, TAU);
  c.clip();
  const fill = col => {
    c.fillStyle = col;
    c.fillRect(0, 0, size * 2, size * 2);
  };
  if (!dark) fill(back);
  c.save();
  c.translate(size - head[0] * L, size - head[1] * L);
  paint(c);
  c.restore();
  if (dark) {
    c.globalCompositeOperation = 'source-in';
    c.globalAlpha = 0.6;
    fill(look.getPropertyValue('--soft'));
    c.globalCompositeOperation = 'destination-over';
    c.globalAlpha = 1;
    fill(look.getPropertyValue('--hover'));
  }
  return k;
}
/** A round button showing the choice in use, which opens the others. `items` are [id, name], `picture(id, small)` draws one, and `pick(id)` returns the id the button should now show. `locked(id)` gives the badge and the words for one that can't be picked yet, and `tell` says them. Returns a function that shows a choice made elsewhere. */
export function buildPicker(box, signal, { id, title, group, items, chosen, shown = chosen, picture, pick, locked, tell }) {
  const wrap = document.createElement('div'),
    open = document.createElement('button'),
    list = document.createElement('div');
  wrap.id = id;
  wrap.className = 'pick';
  open.type = 'button';
  open.className = 'round';
  open.title = title;
  open.setAttribute('aria-label', title);
  open.setAttribute('aria-expanded', false);
  open.append(picture(shown, true));
  list.hidden = true;
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', group);
  const show = on => {
    if (on) fill();
    list.hidden = !on;
    open.setAttribute('aria-expanded', on);
  };
  /* Filled each time it opens, as somebody may have been unlocked since. */
  function fill() {
    list.replaceChildren();
    for (const [key, name] of items) {
      const b = document.createElement('button'),
        shut = locked?.(key);
      b.type = 'button';
      b.append(picture(key));
      list.append(b);
      if (shut) {
        const badge = document.createElement('b');
        badge.append(...shut.badge);
        b.append(badge);
        b.title = shut.words;
        b.setAttribute('aria-label', `Locked. ${shut.words}`);
        b.setAttribute('aria-disabled', true);
        b.addEventListener('click', () => tell(shut.words));
        continue;
      }
      b.title = name;
      b.setAttribute('aria-label', name);
      b.setAttribute('aria-pressed', key === chosen);
      b.addEventListener('click', e => {
        chosen = key;
        open.replaceChildren(picture(pick(key), true));
        show(false);
        if (e.detail) document.activeElement.blur();
        else open.focus();
      });
    }
  }
  open.addEventListener('click', () => show(list.hidden));
  wrap.addEventListener('focusout', e => {
    if (e.relatedTarget && !wrap.contains(e.relatedTarget)) show(false);
  });
  addEventListener(
    'pointerdown',
    e => {
      if (!wrap.contains(e.target)) show(false);
    },
    { signal },
  );
  addEventListener(
    'keydown',
    e => {
      if (e.key === 'Escape' && !list.hidden) {
        show(false);
        open.focus();
      }
    },
    { signal },
  );
  wrap.append(open, list);
  box.prepend(wrap);
  return key => {
    chosen = key;
    open.replaceChildren(picture(key, true));
  };
}
