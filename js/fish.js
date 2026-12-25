import { puffy } from './puffy.js';
import { TAU, clamp } from './math.js';

const INK = '#2a2140';
/* Side on, nose towards +x and back towards -y, in units of the fish's length. `top` marks the one seen from above. `span` is half its height, fins included. */
const F = (id, name, note, base, back, o, draw) => ({
  id,
  name,
  note,
  base,
  back,
  place: 'lake',
  kind: 'fish',
  pace: 1,
  tier: 'common',
  draw,
  ...o,
});
/** How rare each kind is: its name, and how many in 100 of the fish that swim in. */
export const TIERS = {
  common: ['Common', 55],
  uncommon: ['Uncommon', 33],
  rare: ['Rare', 10],
  legendary: ['Legendary', 2],
  mystery: ['Mystery'],
};
/* `visits` marks the ones that come on a timer of their own, and holds the shortest and longest wait in seconds. */
export const FISH = [
  F(
    'crumb',
    'Crumb',
    'The smallest fish in the lake. Has big plans.',
    '#ffdd6e',
    '#ffb53d',
    { size: [3, 5], span: 0.3, pace: 1.5 },
    d => {
      d.tail(-0.2, 0.13);
      d.oval(d.base, 0.06, 0, 0.28, 0.25);
      d.pec(0.0, 0.08, 0.07);
      d.face(0.18, -0.04, 0.042);
    },
  ),
  F('blush', 'Blush', 'Turns pinker the longer you look.', '#ffb3c8', '#ff8bab', { size: [13, 20], span: 0.36, pace: 1.1 }, d => {
    d.tail(-0.28, 0.12);
    d.fin(0.0, -0.22, 0.11, 0.07, -2.5);
    d.oval(d.base, 0.05, 0, 0.34, 0.27);
    d.pec(-0.03, 0.08, 0.08);
    d.face(0.23, -0.05, 0.036, 1.5);
  }),
  F(
    'smalltalk',
    'Small Talk',
    'Mentions the weather, then goes.',
    '#8edcd6',
    '#4fb3b0',
    { size: [9, 15], span: 0.37, pace: 1.4 },
    d => {
      d.tail(-0.27, 0.12);
      d.path(d.base, 'M-.16 .12 Q-.13 .28 -.24 .35 Q-.05 .34 .05 .2Z');
      d.oval(d.base, 0.05, 0, 0.33, 0.25);
      for (const x of [-0.18, -0.08, 0.02]) d.oval('#fff', x, 0.0, 0.03, 0.03);
      d.face(0.22, -0.05, 0.038);
    },
  ),
  F(
    'confetti',
    'Confetti',
    'Late to every party. Brings its own.',
    '#7fe3c4',
    '#3fc4a0',
    { size: [15, 23], span: 0.42, pace: 1.3, weather: ['petals'] },
    d => {
      d.tail(-0.26, 0.11);
      d.fin(0.0, -0.22, 0.15, 0.06, -2.25);
      d.fin(0.0, 0.22, 0.13, 0.05, 2.25);
      d.oval(d.base, 0.06, 0, 0.3, 0.28);
      d.clip(() => {
        for (const [x, y, col] of [
          [-0.12, -0.1, '#ff9cbb'],
          [-0.1, 0.12, '#ffe07a'],
          [0.03, -0.17, '#ffe07a'],
        ])
          d.oval(col, x, y, 0.04, 0.04);
      });
      d.face(0.2, -0.04, 0.036);
    },
  ),
  F('badpenny', 'Bad Penny', 'Put it back all you like.', '#eba566', '#c97b3c', { size: [15, 24], span: 0.34, pace: 1.1 }, d => {
    d.tail(-0.27, 0.12);
    d.oval(d.back, 0.05, 0, 0.31, 0.31);
    d.oval(d.base, 0.05, 0, 0.25, 0.25);
    d.line('#ffd3a3', 0.028, [-0.12, -0.05], [-0.09, -0.14], [-0.0, -0.18]);
    d.pec(-0.02, 0.08, 0.07);
    d.face(0.17, -0.04, 0.038);
  }),
  F(
    'trafficcone',
    'Traffic Cone',
    'Everyone swims around it without knowing why.',
    '#ff7a3d',
    '#e2571f',
    { size: [22, 32], span: 0.34, pace: 0.9 },
    d => {
      d.tail(-0.32, 0.1);
      d.path(d.base, 'M.36 -.12 Q.47 -.09 .47 0 Q.47 .09 .36 .12 L-.24 .27 L-.24 -.27Z');
      d.clip(() => {
        d.line('#fff', 0.1, [-0.07, -0.3], [-0.04, 0], [-0.07, 0.3]);
      });
      d.box(d.back, -0.31, -0.31, 0.1, 0.62, 0.045);
      d.face(0.24, -0.035, 0.032);
    },
  ),
  F(
    'hiccup',
    'Hiccup',
    'Swims in jerks. Has tried holding its breath.',
    '#b4dd6c',
    '#86bd45',
    { size: [24, 34], tier: 'uncommon', span: 0.3, jerk: 1, pace: 1.2, hooked: 'hiccup' },
    d => {
      d.tail(-0.32, 0.11);
      d.fin(0.0, -0.16, 0.1, 0.06, -2.5);
      d.oval(d.base, 0.05, 0, 0.38, 0.2);
      d.belly('#e0f3b4', 0.08, 0.17, 0.3, 0.11);
      d.pec(-0.02, 0.05, 0.07);
      d.face(0.27, -0.04, 0.032);
    },
  ),
  F(
    'marmalade',
    'Marmalade',
    'Sticks to the shallows. Leaves slightly sweeter than it arrived.',
    '#ff9f43',
    '#ffc078',
    { size: [30, 42], span: 0.34 },
    d => {
      d.tail(-0.08, 0.2, 0.5);
      d.fin(0.12, -0.18, 0.12, 0.07, -2.5);
      d.oval(d.base, 0.16, 0, 0.28, 0.22);
      d.pec(0.08, 0.07, 0.08);
      d.face(0.3, -0.04, 0.032);
    },
  ),
  F(
    'nigiri',
    'Nigiri',
    'Got away once. Does not like to talk about it.',
    '#f8ecd8',
    '#ff8f66',
    { size: [34, 46], tier: 'uncommon', span: 0.3, pace: 0.9 },
    d => {
      d.tail(-0.33, 0.12);
      d.oval(d.base, 0.05, 0.05, 0.37, 0.19);
      d.oval(d.back, 0.03, -0.09, 0.36, 0.125);
      d.clip(() => {
        for (const x of [-0.2, 0.08, 0.2]) d.line('#ffd0b8', 0.026, [x, -0.24], [x + 0.05, -0.1], [x + 0.02, 0.05]);
      });
      d.box('#35544a', -0.12, -0.215, 0.11, 0.452, 0.03);
      d.face(0.27, 0.06, 0.032);
    },
  ),
  F(
    'midnight',
    'Midnight Snack',
    'Only out after dark. Never admits what it ate.',
    '#6f63d2',
    '#5146ad',
    { size: [34, 48], tier: 'uncommon', span: 0.4, when: ['night'] },
    d => {
      d.tail(-0.3, 0.12);
      d.line(d.back, 0.026, [0.12, -0.2], [0.2, -0.37], [0.36, -0.3 + d.wag]);
      d.oval('#ffe98a', 0.37, -0.29 + d.wag, 0.045, 0.045);
      d.oval(d.base, 0.05, 0.0, 0.36, 0.25);
      d.pec(-0.02, 0.08, 0.08);
      d.face(0.25, -0.05, 0.034);
      d.path('#fff', 'M.288 .04 L.322 .044 L.306 .088Z');
    },
  ),
  F(
    'frills',
    'Frills',
    'An axolotl. Smiling since birth, and not about to stop.',
    '#ffc2d8',
    '#fb86ae',
    { size: [42, 58], tier: 'uncommon', span: 0.3, pace: 0.8 },
    d => {
      for (const a of [-1.75, -2.25, -2.75])
        d.line(d.back, 0.05, [0.22, -0.05], [0.22 + Math.cos(a) * 0.24, -0.03 + Math.sin(a) * 0.24 + d.wag * 0.3]);
      for (const x of [0.05, -0.15]) d.oval(d.base, x, 0.12, 0.032, 0.065, 0.35 + d.wag * 2);
      d.body(0.5, 0.7, 0.84, 0.11, 0.4);
      d.oval(d.base, 0.28, 0, 0.18, 0.155);
      d.face(0.33, -0.02, 0.03);
    },
  ),
  F(
    'puff',
    'Deep Breath',
    'Holding it. Has been for some time.',
    '#ffd257',
    '#eda63a',
    { size: [44, 60], tier: 'uncommon', span: 0.42, pace: 0.6, hooked: 'swell' },
    d => {
      d.tail(-0.36, 0.09);
      for (let i = 0; i < 9; i++) {
        const a = 3.5 + i * 0.3;
        d.oval(d.back, 0.02 + Math.cos(a) * 0.37, Math.sin(a) * 0.36, 0.045, 0.022, a);
      }
      d.oval(d.base, 0.02, 0, 0.37, 0.36);
      d.belly('#fff3cd', 0.06, 0.26, 0.36, 0.2);
      d.pec(-0.06, 0.06, 0.08);
      d.face(0.22, -0.06, 0.034, 1.3);
    },
  ),
  F(
    'inkwell',
    'Inkwell',
    'Dropped once. Never quite came out.',
    '#a58be8',
    '#8267cb',
    { size: [44, 62], tier: 'uncommon', span: 0.34, pace: 0.7 },
    d => {
      for (let i = 0; i < 4; i++) {
        const k = i - 1.5,
          w = Math.sin(d.sway * 0.8 + i) * 0.04;
        d.line(i % 2 ? d.base : d.back, 0.1, [0.05, k * 0.1], [-0.14, k * 0.13 + w], [-0.3 + Math.abs(k) * 0.03, k * 0.165 - w]);
      }
      d.oval(d.base, 0.16, 0, 0.27, 0.24);
      d.face(0.27, -0.02, 0.034);
    },
  ),
  F(
    'librarian',
    'The Librarian',
    'Shushes the ducks. Knows exactly where everything is.',
    '#b9a7d6',
    '#8f7bb5',
    { size: [46, 68], tier: 'uncommon', span: 0.34, pace: 0.6 },
    d => {
      d.tail(-0.34, 0.12);
      d.oval(d.back, 0.12, -0.25, 0.085, 0.075);
      d.oval(d.base, 0.05, 0, 0.37, 0.23);
      d.belly('#e8def5', 0.08, 0.19, 0.3, 0.12);
      d.pec(-0.03, 0.07, 0.08);
      d.line('#f5c451', 0.018, [0.03, -0.06], [0.17, -0.05]);
      d.oval('#f5c451', 0.25, -0.04, 0.08, 0.083);
      d.oval('#fff', 0.25, -0.04, 0.063, 0.066);
      d.face(0.245, -0.04, 0.032);
    },
  ),
  F(
    'pyjama',
    'Pyjama Carp',
    'Stripes all over. Has not been properly awake since spring.',
    '#fff8ea',
    '#7fb0ee',
    { size: [62, 82], tier: 'uncommon', span: 0.32, pace: 0.6, hooked: 'doze' },
    d => {
      d.tail(-0.34, 0.13);
      d.fin(0.0, -0.17, 0.11, 0.065, -2.5);
      d.oval(d.base, 0.04, 0, 0.4, 0.21);
      d.clip(() => {
        for (const x of [-0.22, -0.07, 0.08]) d.line(d.back, 0.06, [x, -0.3], [x + 0.035, 0], [x, 0.3]);
      });
      d.face(0.28, -0.02, 0.032, 1, 1);
    },
  ),
  F(
    'patches',
    'Patches',
    'No two are alike, and each one has checked.',
    '#ffffff',
    '#ffab86',
    { size: [64, 86], tier: 'uncommon', span: 0.3, pace: 0.7 },
    d => {
      d.tail(-0.35, 0.14);
      d.fin(0.0, -0.14, 0.11, 0.06, -2.5);
      d.oval(d.base, 0.04, 0, 0.41, 0.18);
      d.clip(() => {
        d.oval('#ff8552', 0.29, -0.09, 0.13, 0.13);
        d.oval('#ff8552', -0.12, -0.07, 0.14, 0.12);
      });
      d.pec(0.0, 0.07, 0.075);
      d.face(0.29, -0.02, 0.03);
    },
  ),
  F(
    'noodle',
    'Loose Noodle',
    "Slipped off somebody's fork.",
    '#8fd98a',
    '#62b968',
    { size: [95, 125], tier: 'rare', span: 0.2, pace: 0.9 },
    d => {
      const p = [];
      for (let i = 0; i <= 16; i++) {
        const s = i / 16;
        p.push([0.4 - s * 0.86, Math.sin(s * 8 - d.sway * 0.8) * 0.09 * Math.min(1, s * 2.4)]);
      }
      d.line(d.base, 0.1, ...p);
      d.oval(d.base, 0.41, 0, 0.085, 0.072);
      d.face(0.43, -0.015, 0.019);
    },
  ),
  F(
    'toolbox',
    'Toolbox',
    'A hammerhead. Offers to fix things nobody has broken.',
    '#8fb8dd',
    '#6793bf',
    { size: [95, 125], tier: 'rare', span: 0.31, pace: 0.9 },
    d => {
      d.tail(-0.36, 0.14, 0.65);
      d.path(d.back, 'M.1 -.1 Q-.02 -.2 -.09 -.31 Q-.15 -.2 -.13 -.08Z');
      d.oval(d.base, 0.0, 0.02, 0.38, 0.145);
      d.belly('#dcebf8', 0.04, 0.15, 0.32, 0.08);
      d.box(d.base, 0.27, -0.22, 0.17, 0.42, 0.08);
      d.pec(0.0, 0.08, 0.08);
      d.face(0.355, -0.09, 0.026);
    },
  ),
  F(
    'grandpa',
    'Grandpa Pike',
    'Was here before the lake, and will tell you so.',
    '#a9b86a',
    '#83934a',
    { size: [112, 142], tier: 'rare', span: 0.24, pace: 0.7 },
    d => {
      d.tail(-0.4, 0.11);
      d.fin(-0.2, -0.1, 0.09, 0.05, -2.5);
      d.oval(d.base, 0.02, 0, 0.44, 0.13);
      d.belly('#dbe3ae', 0.04, 0.115, 0.36, 0.07);
      d.pec(0.02, 0.04, 0.06);
      d.face(0.29, -0.03, 0.025, 1, 0, 1);
      d.oval('#fff', 0.4, 0.045, 0.065, 0.03, 0.5);
    },
  ),
  F(
    'unicorn',
    'Toothpick',
    'A narwhal, travel size.',
    '#a5cdf7',
    '#79abe6',
    { size: [108, 138], tier: 'rare', span: 0.27, horn: 1, pace: 0.7 },
    d => {
      d.tail(-0.36, 0.12, 0.75);
      d.path('#fff1cf', 'M.36-.1 L.66-.16 L.4-.03Z');
      d.oval(d.base, 0.04, 0, 0.4, 0.2);
      d.belly('#e2f0ff', 0.08, 0.16, 0.34, 0.11);
      d.pec(0.0, 0.08, 0.08);
      d.face(0.28, -0.02, 0.028);
    },
  ),
  F(
    'foghorn',
    'Foghorn',
    'You hear about it first, and see it a good while later.',
    '#dbe6f8',
    '#a3b7e0',
    { size: [115, 145], tier: 'rare', span: 0.5, pace: 0.45, weather: ['mist'] },
    d => {
      for (const y of [-0.17, -0.06, 0.06, 0.17]) d.oval(d.back, -0.29 + Math.abs(y) * 0.35, y, 0.07, 0.065);
      d.fin(-0.1, -0.23, 0.17, 0.075, -1.85);
      d.fin(-0.1, 0.23, 0.17, 0.075, 1.85);
      d.oval(d.base, 0.05, 0, 0.35, 0.31);
      d.pec(-0.03, 0.05, 0.08);
      d.face(0.25, -0.07, 0.028, 1, 0, 1);
      d.oval('#7d5f86', 0.355, 0.035, 0.024, 0.032);
    },
  ),
  F(
    'umbrella',
    'Umbrella Ray',
    'Opens when it rains.',
    '#79a8ee',
    '#5583d3',
    { size: [128, 162], tier: 'rare', span: 0.42, pace: 0.6, weather: ['rain'], top: 1 },
    d => {
      const f = 0.4 * (1 + d.wag);
      d.line(d.back, 0.035, [-0.15, 0], [-0.35, d.wag], [-0.55, -d.wag]);
      d.path(
        d.base,
        `M.33 0 C.33 ${-f * 0.5} .14 ${-f * 0.7} .02 ${-f} Q-.06 ${-f * 1.12} -.1 ${-f * 0.85} C-.12 ${-f * 0.4} -.2 ${-f * 0.2} -.24 0 C-.2 ${f * 0.2} -.12 ${f * 0.4} -.1 ${f * 0.85} Q-.06 ${f * 1.12} .02 ${f} C.14 ${f * 0.7} .33 ${f * 0.5} .33 0Z`,
      );
      for (const k of [-1, 1]) {
        d.oval('#b5d0fa', -0.02, k * 0.2, 0.035, 0.035);
        d.eye(0.21, k * 0.09, 0.026);
        d.cheek(0.16, k * 0.145, 0.034);
      }
    },
  ),
  F(
    'golden',
    'Golden Hour',
    'Everybody has a story about nearly catching it.',
    '#ffd84d',
    '#ffab2e',
    { size: [46, 60], span: 0.4, pace: 1.3, golden: 1, tier: 'golden', visits: [150, 360] },
    d => {
      for (const [a, len] of [
        [-0.62, 0.2],
        [0.62, 0.2],
        [0, 0.17],
      ]) {
        const r = a + Math.sin(d.sway - 3) * 0.22;
        d.oval(d.back, -0.24 - Math.cos(r) * len * 0.85, -Math.sin(r) * len * 0.85, len, len * 0.36, r);
      }
      d.fin(0.06, -0.17, 0.16, 0.075, -2.4);
      d.fin(0.04, 0.17, 0.12, 0.05, 2.4);
      d.oval(d.base, 0.08, 0, 0.34, 0.22);
      d.belly('#fff4c2', 0.12, 0.18, 0.3, 0.12);
      d.pec(0.0, 0.08, 0.09);
      d.face(0.28, -0.04, 0.034);
    },
  ),
  F(
    'landlord',
    'The Landlord',
    'Owns the deep end. Lets you stay.',
    '#5b98ad',
    '#427a90',
    { size: [180, 230], tier: 'legendary', span: 0.32, pace: 0.4, hooked: 'tow' },
    d => {
      d.tail(-0.36, 0.14, 0.75);
      d.oval(d.base, 0.04, 0, 0.4, 0.27);
      d.belly('#cfe6ea', 0.08, 0.2, 0.36, 0.16);
      d.pec(-0.02, 0.09, 0.1);
      d.face(0.27, -0.02, 0.024);
    },
  ),
  F(
    'question',
    'Dawdle',
    'A seahorse. In no hurry at all.',
    '#ffc45e',
    '#f39a3f',
    { size: [9, 17], span: 0.5, pace: 0.7, tier: 'uncommon', stands: 1 },
    d => {
      const g = d.wag;
      d.fin(-0.08, -0.02, 0.12, 0.075, 2.95);
      d.line(d.base, 0.085, [0.02, 0.18], [-0.02, 0.38], [0.14 + g * 0.3, 0.46], [0.2 + g * 0.3, 0.36], [0.12 + g * 0.3, 0.33]);
      for (const [x, y] of [
        [-0.09, -0.4],
        [-0.13, -0.31],
        [-0.13, -0.21],
      ])
        d.oval(d.back, x, y, 0.045, 0.045);
      d.path(d.base, 'M-.1 -.3 Q-.16 -.14 -.13 .02 Q-.1 .2 -.02 .28 Q.06 .3 .09 .22 Q.2 .1 .17 -.04 Q.15 -.14 .1 -.2Z');
      d.clip(() => {
        d.oval('#fff0c4', 0.17, 0.03, 0.12, 0.2);
        for (const y of [-0.08, 0, 0.08, 0.16]) d.line(d.back, 0.014, [0.03, y], [0.25, y + 0.015]);
      });
      d.box(d.base, 0.08, -0.32, 0.26, 0.085, 0.042);
      d.oval(d.base, 0.02, -0.31, 0.145, 0.135);
      d.eye(0.06, -0.34, 0.034);
      d.cheek(0.03, -0.25, 0.034);
    },
  ),
  F(
    'longway',
    'Moonwalk',
    'A nautilus. Only goes backwards.',
    '#fff0dc',
    '#d9764a',
    { size: [15, 23], backward: 1, span: 0.4, pace: 0.5, tier: 'rare' },
    d => {
      for (let i = 0; i < 4; i++)
        d.line(
          i % 2 ? '#f3a7a0' : '#ffc2b5',
          0.05,
          [0.26, 0.08 + i * 0.045],
          [0.38, 0.06 + i * 0.07 + d.wag * 0.5],
          [0.47 - Math.abs(i - 1.5) * 0.03, 0.04 + i * 0.09 + Math.sin(d.sway + i) * 0.025],
        );
      d.oval('#ffc2b5', 0.21, 0.09, 0.14, 0.135);
      d.oval(d.base, -0.06, -0.03, 0.31, 0.31);
      d.clip(() => {
        for (let i = 0; i < 7; i++) {
          const a = 2.1 + i * 0.52,
            at = (r, b) => [-0.08 + Math.cos(a + b) * r, 0.02 + Math.sin(a + b) * r];
          d.line(d.back, 0.055, at(0.12, 0.35), at(0.22, 0.18), at(0.42, 0));
        }
      });
      const s = [];
      for (let i = 0; i <= 22; i++) {
        const a = 0.35 - i * 0.36,
          r = 0.17 * (1 - i / 24);
        s.push([-0.07 + Math.cos(a) * r, 0.03 + Math.sin(a) * r]);
      }
      d.oval(d.base, -0.07, 0.03, 0.15, 0.15);
      d.line('#b95a35', 0.022, ...s);
      d.face(0.24, 0.05, 0.032);
    },
  ),
  F(
    'faint',
    'Possum',
    'A blue tang. Plays dead, then checks who noticed.',
    '#3f7fe0',
    '#ffd23f',
    { size: [18, 30], span: 0.36, pace: 1.1, tier: 'common' },
    d => {
      d.path('#2a4f9e', 'M-.2 -.12 Q.02 -.36 .28 -.16 L.2 0 L-.2 0Z');
      d.path('#2a4f9e', 'M-.2 .12 Q.02 .33 .22 .16 L.2 0 L-.2 0Z');
      d.tail(-0.31, 0.13);
      d.oval(d.base, 0.06, 0, 0.35, 0.23);
      d.clip(() => {
        d.line('#24407f', 0.075, [0.16, -0.17], [-0.08, -0.13], [-0.18, 0.02], [-0.04, 0.05], [0.04, -0.04]);
      });
      d.pec(0.06, 0.07, 0.075);
      d.face(0.28, -0.03, 0.034);
    },
  ),
  F(
    'sardine',
    'Plus Four',
    'A sardine. Always brings company.',
    '#a9c4dc',
    '#7d9fbe',
    { size: [14, 22], school: 1, span: 0.24, pace: 1.6, tier: 'common' },
    d => {
      d.tail(-0.36, 0.1);
      d.fin(0.0, -0.1, 0.08, 0.045, -2.5);
      d.oval(d.base, 0.03, 0, 0.41, 0.14);
      d.belly('#f1f7fb', 0.05, 0.1, 0.37, 0.1);
      d.clip(() => d.line('#4f7ea8', 0.09, [-0.4, -0.13], [0.0, -0.15], [0.44, -0.1]));
      for (const x of [-0.2, -0.1, 0, 0.1]) d.oval('#4f7ea8', x, -0.02, 0.014, 0.014);
      d.face(0.29, -0.015, 0.028);
      if (d.plain) return;
      d.line('#ff7a59', 0.05, [0.17, -0.11], [0.15, 0], [0.17, 0.11]);
      d.path('#ff7a59', 'M.15 .09 L.08 .21 L.13 .22 L.15 .19 L.18 .22 L.2 .1Z');
    },
  ),
  F(
    'daytrip',
    'Skip',
    'A flying fish. Back in a second.',
    '#79c4e8',
    '#4a9cc9',
    { size: [22, 38], span: 0.42, pace: 1.4, tier: 'uncommon' },
    d => {
      d.tail(-0.36, 0.13, 0.65);
      const wing = (col, x, y, side) => {
        const a = 0.22 + d.flair * 0.95 + d.wag * d.flair,
          len = 0.17 + d.flair * 0.08;
        d.oval(col, x - Math.cos(a) * len, y - Math.sin(a) * len * side, len, 0.05 + d.flair * 0.035, a * side);
      };
      wing('#a7def5', 0.14, -0.07, 1);
      d.oval(d.base, 0.04, 0, 0.4, 0.14);
      d.belly('#eef9fd', 0.06, 0.11, 0.35, 0.085);
      wing('#c9ecfa', 0.13, 0.02, -1);
      d.face(0.29, -0.03, 0.032);
    },
  ),
  F(
    'halo',
    'Little Angel',
    'An angelfish. Bites.',
    '#fff3c4',
    '#ffd776',
    { size: [8, 15], span: 0.5, pace: 0.8, tier: 'rare' },
    d => {
      d.tail(-0.27, 0.1);
      d.path(d.back, 'M.12 -.16 Q.02 -.4 -.2 -.48 Q-.13 -.28 -.16 -.1Z');
      d.path(d.back, 'M.12 .16 Q.02 .4 -.2 .48 Q-.13 .28 -.16 .1Z');
      d.path(d.base, 'M.36 0 Q.22 -.27 .04 -.27 Q-.14 -.2 -.22 0 Q-.14 .2 .04 .27 Q.22 .27 .36 0Z');
      d.clip(() => {
        for (const x of [-0.11, 0.06]) d.line('#7d6aa8', 0.05, [x, -0.3], [x + 0.03, 0], [x, 0.3]);
      });
      d.line('#7d6aa8', 0.014, [0.08, 0.2], [0.04, 0.33], [-0.06, 0.42 + d.wag * 0.3]);
      d.face(0.21, -0.03, 0.033);
    },
  ),
  F(
    'engarde',
    'Corky',
    'A swordfish. Safety first.',
    '#6f8fc9',
    '#4c6aa6',
    { size: [200, 320], span: 0.3, horn: 1, pace: 1.2, tier: 'rare' },
    d => {
      d.tail(-0.37, 0.13, 0.85);
      d.path(d.back, 'M.2 -.1 Q.08 -.31 -.04 -.27 Q-.02 -.17 -.1 -.1Z');
      d.line('#5877b3', 0.034, [0.36, -0.015], [0.62, -0.05]);
      d.box('#d9a56c', 0.585, -0.1, 0.09, 0.095, 0.022);
      d.oval('#b98450', 0.61, -0.07, 0.01, 0.01);
      d.oval('#b98450', 0.645, -0.04, 0.01, 0.01);
      d.oval(d.base, 0.02, 0, 0.39, 0.155);
      d.belly('#dce7f7', 0.04, 0.13, 0.34, 0.09);
      d.pec(0.04, 0.06, 0.09);
      d.face(0.27, -0.02, 0.028);
    },
  ),
  F(
    'parrot',
    'Echo',
    'A parrotfish. Says it twice. Says it twice.',
    '#45c9b4',
    '#ff8fb0',
    { size: [35, 70], span: 0.36, tier: 'rare' },
    d => {
      d.tail(-0.33, 0.13);
      d.path('#ff8fb0', 'M-.24 -.12 Q-.02 -.34 .2 -.18 L.1 0Z');
      d.fin(-0.04, 0.18, 0.1, 0.05, 2.5);
      d.path('#ffc94d', 'M.34 -.11 Q.49 -.1 .47 .055 Q.45 .1 .42 .04 L.33 .08Z');
      d.path('#f0ab2e', 'M.33 .03 L.43 .035 Q.43 .11 .34 .1Z');
      d.oval(d.base, 0.05, 0, 0.35, 0.23);
      d.clip(() => {
        d.oval('#ffe07a', -0.12, 0.03, 0.12, 0.1);
        d.line('#7a8df0', 0.045, [0.12, -0.28], [0.15, 0], [0.12, 0.28]);
      });
      d.fin(0.0, 0.05, 0.1, 0.06, 2.6);
      d.eye(0.25, -0.05, 0.034);
      d.cheek(0.22, 0.06, 0.036);
    },
  ),
  F(
    'curtain',
    'Velvet',
    'A betta. Overdressed for a lake.',
    '#c2375a',
    '#e0486a',
    { size: [5, 7], span: 0.5, pace: 0.7, tier: 'legendary' },
    d => {
      const w = i => Math.sin(d.sway * 0.55 + i) * 0.025;
      const veil = (col, side, g) => {
        const k = side * 0.9;
        d.path(
          col,
          `M.17 ${-0.08 * k} C.12 ${-0.36 * k} -.02 ${-0.46 * k} -.2 ${-0.47 * k + w(0)} C-.3 ${-0.47 * k + w(0)} -.31 ${-0.37 * k + w(1)} -.25 ${-0.32 * k + w(1)} Q-.16 ${-0.2 * k} -.15 ${-0.03 * k}Z`,
        );
        d.line(g, 0.02, [0.03, -0.375 * k], [-0.08, -0.46 * k + w(0)], [-0.21, -0.462 * k + w(0)]);
        for (const x of [-0.17, -0.07])
          d.line('#a32a4a', 0.014, [x * 0.4 + 0.06, -0.13 * k], [x * 0.7 + 0.02, -0.26 * k], [x - 0.03, -0.38 * k + w(x)]);
      };
      d.path(
        d.back,
        `M-.16 -.05 C-.3 -.32 -.5 ${-0.32 + w(2)} -.52 ${-0.14 + w(2)} Q-.46 ${w(3)} -.52 ${0.14 + w(4)} C-.5 ${0.32 + w(4)} -.3 .32 -.16 .05Z`,
      );
      for (const y of [-0.17, -0.06, 0.06, 0.17])
        d.line('#a32a4a', 0.014, [-0.2, y * 0.3], [-0.33, y * 0.9], [-0.46, y + w(y * 9)]);
      d.line('#ffcf5e', 0.024, [-0.51, -0.15 + w(2)], [-0.46, w(3)], [-0.51, 0.15 + w(4)]);
      veil(d.back, 1, '#ffcf5e');
      veil(d.back, -1, '#ffcf5e');
      d.oval(d.base, 0.11, 0, 0.29, 0.145);
      d.belly('#e8637f', 0.14, 0.12, 0.24, 0.08);
      d.pec(0.1, 0.05, 0.08);
      d.face(0.28, -0.025, 0.032);
    },
  ),
  F(
    'nobody',
    'Nobody',
    'Was never here. You saw nothing.',
    '#9aa3c7',
    '#737ca6',
    { size: [40, 60], span: 0.46, pace: 1, tier: 'mystery', visits: [300, 720] },
    d => {
      d.tail(-0.31, 0.13);
      d.oval(d.base, 0.05, 0.03, 0.35, 0.26);
      d.belly('#c9cfe6', 0.06, 0.24, 0.3, 0.12);
      d.pec(-0.08, 0.1, 0.09);
      d.box('#4a4360', 0.02, -0.4, 0.29, 0.2, 0.07);
      d.box('#e8564f', 0.02, -0.27, 0.29, 0.055, 0.01);
      d.box('#4a4360', -0.05, -0.23, 0.43, 0.055, 0.027);
      d.eye(0.16, -0.06, 0.032);
      d.eye(0.32, -0.06, 0.028);
      d.oval('#ffb59c', 0.265, 0.02, 0.05, 0.06);
      const g = d.wag * 0.25;
      for (const k of [-1, 1])
        d.path(
          '#4a3428',
          `M.265 .07 Q${0.265 + k * 0.1} .04 ${0.265 + k * 0.17} ${0.13 + g * k} Q${0.265 + k * 0.08} .17 .265 .115Z`,
        );
      for (const x of [0.16, 0.32]) d.ring('#2a2140', 0.022, x + 0.005, -0.06, 0.077);
      d.line('#2a2140', 0.022, [0.235, -0.07], [0.25, -0.07]);
      d.line('#2a2140', 0.02, [0.09, -0.07], [-0.02, -0.09]);
    },
  ),
];
/** How long to draw one so that it fits a picture, with small ones still looking small. */
export const fitFish = (sp, W, H) =>
  Math.min(W * (sp.horn ? 0.8 : 0.95), H / (sp.span * 2)) * clamp(0.62 + sp.size[1] / 260, 0.62, 1);

/** A side-on fish heading left has to turn over to stay the right way up. Eases there, and holds still while it swims straight up or down. */
export function upright(f, dt) {
  const k = Math.cos(f.a);
  if (Math.abs(k) > 0.3 || !f.roll) f.rollTo = Math.sign(k) || 1;
  f.roll = f.roll ? f.roll + clamp(f.rollTo - f.roll, -dt * 7, dt * 7) : f.rollTo;
}
/** Turns the canvas the way a fish is heading, and returns the roll to draw it with. A seahorse only leans, and turns about like the animals on land. */
export function heading(c, f) {
  if (!f.sp.stands) {
    const back = f.back ?? 0;
    c.rotate(f.a + back * Math.PI);
    return (f.roll ?? 1) * (1 - 2 * back);
  }
  const roll = f.roll ?? 1,
    way = Math.sign(roll) || 1;
  c.rotate(Math.sin(f.a) * 0.3 * way);
  c.scale(Math.max(0.3, Math.abs(roll)) * way, 1);
  return 1;
}
export function drawFish(c, sp, t, L, { effort = 1, roll = 1, shadow, dark, flair = 0, plain } = {}) {
  const tall = sp.span + 0.12,
    wide = sp.horn ? 0.72 : 0.66;
  c.save();
  if (!sp.top) c.scale(1, Math.abs(roll) < 0.3 ? 0.3 * (Math.sign(roll) || 1) : roll);
  puffy(
    c,
    L,
    p => {
      p.save();
      p.scale(L, L);
      p.lineCap = p.lineJoin = 'round';
      sp.draw(tools(p, sp, t, L, { effort, dark, flair, plain }));
      p.restore();
    },
    { box: [-0.7, -tall, wide, tall], shadow },
  );
  c.restore();
}
/** `dark` paints all of it in that one colour, as a shadow. `flair` opens the fins of those that can, and `plain` leaves off what sets one apart. */
function tools(c, sp, t, L, { effort, dark, flair, plain }) {
  const sway = t * (4 + 70 / (L + 14)) * sp.pace,
    wag = Math.sin(sway - 2.4) * 0.07 * effort;
  let last;
  const fill = (col, p) => {
      c.fillStyle = dark ?? col;
      c.fill(p);
      last = p;
    },
    oval = (col, x, y, rx, ry, rot = 0) => {
      const p = new Path2D();
      p.ellipse(x, y, rx, ry, rot, 0, TAU);
      fill(col, p);
    };
  const line = (col, w, ...pts) => {
    c.strokeStyle = dark ?? col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(...pts[0]);
    if (pts.length === 2) c.lineTo(...pts[1]);
    else {
      for (let i = 1; i < pts.length - 2; i++)
        c.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
      c.quadraticCurveTo(...pts.at(-2), ...pts.at(-1));
    }
    c.stroke();
  };
  const fin = (x, y, len, w, a) => {
    const r = a + Math.sign(a) * Math.sin(sway * 0.6) * 0.14;
    oval(sp.back, x + Math.cos(r) * len * 0.7, y + Math.sin(r) * len * 0.7, len, w, r);
  };
  return {
    flair,
    plain,
    base: sp.base,
    back: sp.back,
    sway,
    wag,
    oval,
    line,
    fin,
    ring(col, w, x, y, r) {
      c.strokeStyle = dark ?? col;
      c.lineWidth = w;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.stroke();
    },
    path: (col, p) => fill(col, new Path2D(p)),
    box: (col, x, y, w, h, r) => {
      const p = new Path2D();
      p.roundRect(x, y, w, h, r);
      fill(col, p);
    },
    /** The near side fin, lying on the body. */
    pec: (x, y, len) => fin(x, y, len, len * 0.55, 2.75),
    /** Paints only inside the shape drawn last. */
    clip(paint) {
      const p = last;
      c.save();
      c.clip(p);
      paint();
      c.restore();
    },
    /** A plain fish body from `nose` backwards that bends as it swims. */
    body(p, q, len, g, nose, blunt = 0) {
      const X = s => nose - s * len,
        mid = s => Math.sin(sway - s * 3.2) * 0.07 * effort * s * s,
        wide = s => g * Math.max(Math.sin(Math.PI * clamp(s) ** p) ** q, blunt * (1 - s) * Math.min(1, s * 9)),
        at = i => (1 - Math.cos((i / 20) * Math.PI)) / 2,
        pts = [];
      for (let i = 0; i <= 20; i++) pts.push([X(at(i)), mid(at(i)) - (i % 20 ? wide(at(i)) : 0)]);
      for (let i = 19; i > 0; i--) pts.push([X(at(i)), mid(at(i)) + wide(at(i))]);
      const o = new Path2D(),
        m = i => {
          const a = pts[i % pts.length],
            b = pts[(i + 1) % pts.length];
          return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        };
      o.moveTo(...m(0));
      for (let i = 1; i <= pts.length; i++) o.quadraticCurveTo(...pts[i % pts.length], ...m(i));
      fill(sp.base, o);
    },
    tail(x, size, spread = 0.5) {
      const a = Math.sin(sway - 3) * 0.3 * effort;
      for (const k of [-1, 1]) {
        const r = a + k * spread;
        oval(sp.back, x - Math.cos(r) * size * 0.75, -Math.sin(r) * size * 0.75, size, size * 0.5, r);
      }
    },
    /** A paler underside, kept inside the body just drawn. */
    belly(col, x, y, rx, ry) {
      this.clip(() => oval(col, x, y, rx, ry));
    },
    eye(x, y, r, asleep) {
      if (asleep) return line(INK, r * 0.5, [x - r, y - r * 0.2], [x, y + r], [x + r, y - r * 0.2]);
      const open = (t * 0.37 + sp.name.length * 0.13) % 1 > 0.965 ? 0.12 : 1;
      oval('#fff', x, y, r * 1.6, r * 1.7 * open);
      oval(INK, x + r * 0.42, y, r * 0.95, r * 1.08 * open);
    },
    cheek: (x, y, r) => oval('rgba(255,110,130,.42)', x, y, r * 1.15, r * 0.8),
    /** The same face as the animals on the hill: one eye, a pink cheek and a small smile. */
    face(x, y, r, rosy = 1, asleep = 0, plain = 0) {
      this.eye(x, y, r, asleep);
      this.cheek(x - r * 1.5, y + r * 3, r * rosy);
      if (!plain) line(INK, r * 0.36, [x + r * 0.8, y + r * 2.7], [x + r * 1.5, y + r * 3.4], [x + r * 2.2, y + r * 2.5]);
    },
  };
}
