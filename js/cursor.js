const CURSORS = [['wand', 'Star wand'], ['arrow', 'Bubble arrow'], ['mitten', 'Pointing mitten'], ['duck', 'Little duck'], ['strawberry', 'Strawberry'], ['leaf', 'Sleepy leaf']];
const root = document.documentElement;
let chosen = 'wand';
try { const kept = localStorage.getItem('pib-cursor'); if (CURSORS.some(([id]) => id === kept)) chosen = kept; } catch { /* private mode */ }
root.dataset.cursor = chosen;

const picture = id => { const i = document.createElement('img'); i.src = `cursors/${id}.svg`; i.alt = ''; return i; };

/** A button showing the cursor in use, which opens the others to choose from. */
export function buildCursorPicker(box) {
  const wrap = document.createElement('div'), open = document.createElement('button'), list = document.createElement('div');
  wrap.id = 'pick'; open.type = 'button'; open.title = 'Change cursor'; open.setAttribute('aria-label', 'Change cursor'); open.setAttribute('aria-expanded', false); open.append(picture(chosen));
  list.hidden = true; list.setAttribute('role', 'radiogroup'); list.setAttribute('aria-label', 'Cursor');
  const show = on => { list.hidden = !on; open.setAttribute('aria-expanded', on); };
  for (const [id, name] of CURSORS) {
    const b = document.createElement('button'); b.type = 'button'; b.title = name; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', name); b.setAttribute('aria-checked', id === chosen); b.append(picture(id));
    b.addEventListener('click', () => {
      chosen = root.dataset.cursor = id; try { localStorage.setItem('pib-cursor', id); } catch { /* private mode */ }
      for (const o of list.children) o.setAttribute('aria-checked', o === b); open.replaceChildren(picture(id)); show(false); open.focus();
    });
    list.append(b);
  }
  open.addEventListener('click', () => show(list.hidden));
  addEventListener('pointerdown', e => { if (!wrap.contains(e.target)) show(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { show(false); open.focus(); } });
  wrap.append(open, list); box.prepend(wrap);
}
