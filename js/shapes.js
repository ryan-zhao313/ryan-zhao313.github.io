/* More pictures for the Tarn: points in a unit box, then the lines between them. */
const S = (id, name, note, pts, lines) => ({ id, name, note, place: 'stars', kind: 'shape', pts, lines });
/** One line through all of these points, one after another. */
const through = (...at) => at.slice(1).map((b, i) => [at[i], b]);
// prettier-ignore
export const MORE_SHAPES = [
  S('teacup', 'The Teacup', 'Never far from the Kettle.', [[0.08, 0.28], [0.72, 0.28], [0.6, 0.82], [0.2, 0.82], [0.97, 0.4], [0.8, 0.68]], [...through(0, 1, 2, 3, 0), ...through(1, 4, 5, 2)]),
  S('paperboat', 'The Paper Boat', "Has never sunk. Hasn't got anywhere, either.", [[0, 0.58], [0.3, 0.58], [0.5, 0.1], [0.7, 0.58], [1, 0.58], [0.78, 0.92], [0.22, 0.92]], [...through(0, 1, 2, 3, 4, 5, 6, 0), [1, 3]]),
  S('spoon', 'The Big Spoon', 'Stirs the night, very slowly.', [[0, 0.14], [0.2, 0.24], [0.38, 0.38], [0.56, 0.5], [0.62, 0.86], [0.94, 0.88], [1, 0.52]], [...through(0, 1, 2, 3, 4, 5, 6, 3)]),
  S('scarf', 'The Scarf', 'Longer every winter. Nobody is knitting it.', [[0, 0.3], [0.2, 0.68], [0.4, 0.3], [0.6, 0.68], [0.8, 0.3], [1, 0.68]], through(0, 1, 2, 3, 4, 5)),
  S('staringowl', 'The Owl', 'Sees everything. Says nothing.', [[0.2, 0.05], [0.5, 0.2], [0.8, 0.05], [0.92, 0.6], [0.5, 1], [0.08, 0.6], [0.34, 0.5], [0.66, 0.5]], [...through(0, 1, 2, 3, 4, 5, 0), [6, 7]]),
  S('hat', 'The Hat', 'Blew off years ago. Still going.', [[0, 0.84], [0.24, 0.74], [0.34, 0.16], [0.66, 0.16], [0.76, 0.74], [1, 0.84]], [...through(0, 1, 2, 3, 4, 5), [1, 4]]),
  S('key', 'The Key', 'Nobody has found the door.', [[0, 0.45], [0.19, 0.16], [0.38, 0.45], [0.19, 0.74], [0.76, 0.45], [1, 0.45], [0.76, 0.82], [1, 0.76]], [...through(0, 1, 2, 3, 0), ...through(2, 4, 5), [4, 6], [5, 7]]),
  S('mushroom', 'The Mushroom', 'Came up overnight.', [[0, 0.5], [0.25, 0.12], [0.75, 0.12], [1, 0.5], [0.64, 0.5], [0.62, 0.95], [0.38, 0.95], [0.36, 0.5]], through(0, 1, 2, 3, 4, 5, 6, 7, 0)),
  S('butterfly', 'The Butterfly', 'Only lands on very tall flowers.', [[0.5, 0.26], [0.06, 0.04], [0.12, 0.54], [0.5, 0.66], [0.94, 0.04], [0.88, 0.54], [0.24, 0.98], [0.76, 0.98]], [...through(0, 1, 2, 3, 5, 4, 0), ...through(2, 6, 3, 7, 5), [0, 3]]),
  S('othermoon', 'The Other Moon', 'A spare, just in case.', [[0.68, 0], [0.32, 0.16], [0.16, 0.5], [0.32, 0.84], [0.68, 1], [0.46, 0.5]], through(0, 1, 2, 3, 4, 5, 0)),
  S('laterabbit', 'The Rabbit', 'Late for something. Has been for ages.', [[0.16, 0], [0.27, 0.36], [0.45, 0.03], [0.02, 0.58], [0.68, 0.46], [1, 0.7], [0.76, 1], [0.24, 0.96]], [[0, 1], [2, 1], ...through(1, 3, 7, 6, 5, 4, 1)]),
  S('crown', 'The Crown', 'Nobody has claimed it. You would need a ladder.', [[0, 0.2], [0.1, 0.86], [0.9, 0.86], [1, 0.2], [0.73, 0.52], [0.5, 0.06], [0.27, 0.52]], through(0, 1, 2, 3, 4, 5, 6, 0)),
  S('anchor', 'The Anchor', 'Stops the night from drifting off.', [[0.5, 0], [0.5, 0.3], [0.5, 0.96], [0.08, 0.66], [0.92, 0.66], [0.26, 0.3], [0.74, 0.3]], [...through(0, 1, 2), ...through(3, 2, 4), ...through(5, 1, 6)]),
  S('lighthouse', 'The Lighthouse', 'So the moon can find its way home.', [[0.5, 0], [0.34, 0.24], [0.66, 0.24], [0.74, 0.98], [0.26, 0.98], [0, 0.36], [1, 0.36]], [...through(1, 0, 2, 3, 4, 1, 2), [1, 5], [2, 6]]),
];
