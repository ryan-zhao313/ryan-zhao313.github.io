/** A round button showing the choice in use, which opens the others. `items` are [id, name], `picture(id, small)` draws one, and `pick(id)` returns the id the button should now show. */
export function buildPicker(box, signal, { id, title, group, items, chosen, shown = chosen, picture, pick }) {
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
    list.hidden = !on;
    open.setAttribute('aria-expanded', on);
  };
  for (const [key, name] of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = name;
    b.setAttribute('aria-label', name);
    b.setAttribute('aria-pressed', key === chosen);
    b.append(picture(key));
    b.addEventListener('click', e => {
      const now = pick(key);
      for (const o of list.children) o.setAttribute('aria-pressed', o === b);
      open.replaceChildren(picture(now, true));
      show(false);
      if (e.detail) document.activeElement.blur();
      else open.focus();
    });
    list.append(b);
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
}
