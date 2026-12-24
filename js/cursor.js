import { buildPicker } from './picker.js';
/* The last number pair is the middle of each drawing: they sit against the pointing tip, not in the centre of their file. */
const CURSORS = [
  ['wand', 'Star wand', [21, 22]],
  ['arrow', 'Bubble arrow', [18.5, 20]],
  ['mitten', 'Pointing mitten', [20.5, 23]],
  ['duck', 'Little duck', [21, 21]],
  ['strawberry', 'Strawberry', [19, 20]],
  ['leaf', 'Sleepy leaf', [22, 22.5]],
];
const root = document.documentElement;
let chosen = 'wand';
try {
  const kept = localStorage.getItem('pib-cursor');
  if (CURSORS.some(([id]) => id === kept)) chosen = kept;
} catch {
  /* private mode */
}
root.dataset.cursor = chosen;

const picture = id => {
  const i = document.createElement('img');
  const [x, y] = CURSORS.find(k => k[0] === id)[2];
  i.src = `cursors/${id}.svg#svgView(viewBox(${x - 21},${y - 21},42,42))`;
  i.alt = '';
  return i;
};

/** The button that changes the cursor. */
export const buildCursorPicker = (box, signal) =>
  buildPicker(box, signal, {
    id: 'pick',
    title: 'Change cursor',
    group: 'Cursor',
    items: CURSORS,
    chosen,
    picture,
    pick(id) {
      chosen = root.dataset.cursor = id;
      try {
        localStorage.setItem('pib-cursor', id);
      } catch {
        /* private mode */
      }
      return id;
    },
  });
