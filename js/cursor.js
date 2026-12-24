/* The last number pair is the middle of each drawing: they sit against the pointing tip, not in the centre of their file. */
const CURSORS = [['wand', 'Star wand', [21, 22]], ['arrow', 'Bubble arrow', [18.5, 20]], ['mitten', 'Pointing mitten', [20.5, 23]], ['duck', 'Little duck', [21, 21]], ['strawberry', 'Strawberry', [19, 20]], ['leaf', 'Sleepy leaf', [22, 22.5]]];
const root = document.documentElement;
let chosen = 'wand';
try { const kept = localStorage.getItem('pib-cursor'); if (CURSORS.some(([id]) => id === kept)) chosen = kept; } catch { /* private mode */ }
root.dataset.cursor = chosen;

const picture = id => { const i = document.createElement('img'); const [x, y] = CURSORS.find(k => k[0] === id)[2]; i.src = `cursors/${id}.svg#svgView(viewBox(${x - 21},${y - 21},42,42))`; i.alt = ''; return i; };

/** A button showing the cursor in use, which opens the others to choose from. */
export function buildCursorPicker(box, signal) {
  const wrap = document.createElement('div'), open = document.createElement('button'), list = document.createElement('div');
  wrap.id = 'pick'; open.type = 'button'; open.className = 'round'; open.title = 'Change cursor'; open.setAttribute('aria-label', 'Change cursor'); open.setAttribute('aria-expanded', false); open.append(picture(chosen));
  list.hidden = true; list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Cursor');
  const show = on => { list.hidden = !on; open.setAttribute('aria-expanded', on); };
  for (const [id, name] of CURSORS) {
    const b = document.createElement('button'); b.type = 'button'; b.title = name; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', id === chosen); b.append(picture(id));
    b.addEventListener('click', e => {
      chosen = root.dataset.cursor = id; try { localStorage.setItem('pib-cursor', id); } catch { /* private mode */ }
      for (const o of list.children) o.setAttribute('aria-pressed', o === b); open.replaceChildren(picture(id)); show(false); if (e.detail) document.activeElement.blur(); else open.focus();
    });
    list.append(b);
  }
  open.addEventListener('click', () => show(list.hidden));
  wrap.addEventListener('focusout', e => { if (e.relatedTarget && !wrap.contains(e.relatedTarget)) show(false); });
  addEventListener('pointerdown', e => { if (!wrap.contains(e.target)) show(false); }, { signal });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { show(false); open.focus(); } }, { signal });
  wrap.append(open, list); box.prepend(wrap);
}
