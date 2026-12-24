import { store } from './math.js';
import { FISH, HERD } from './creatures.js';

const KEY = 'pib-done';
let kept = null;
/** What has been done so far in this browser. The first time, it starts from the book: herds were never counted before, so theirs is a fair guess. A dog picked back when all of them were free stays. */
function done() {
  const was = store.get('localStorage', KEY, kept);
  if (was) return was;
  const met = store.get('localStorage', 'pib-book', {}),
    sum = list => list.reduce((n, o) => n + (met[o.id]?.n ?? 0), 0);
  kept = {
    fish: sum(FISH),
    golden: sum(FISH.filter(f => f.golden)),
    herds: Math.floor(sum(HERD) / 5),
    dog: store.get('localStorage', 'pib-dog', null),
  };
  store.set('localStorage', KEY, kept);
  return kept;
}
/** For the start of a game: begun any later, the first catch would already be in the book and count twice. */
export const startCount = () => void done();
/** Dogs and anglers say what unlocks them: `need` is how many, and `by` is of what. */
export const unlocked = o => !o.need || done()[o.by] >= o.need || (o.by === 'herds' && done().dog === o.id);
export const progress = o => done()[o.by];
/** Counts one more, and returns whoever that unlocks. */
export function earn(by, list) {
  const shut = list.filter(o => !unlocked(o)),
    now = done();
  kept = { ...now, [by]: now[by] + 1 };
  store.set('localStorage', KEY, kept);
  return shut.filter(unlocked);
}
