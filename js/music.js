/* The twelve tunes, and how a bar of one is played. */
const PC = { C: 0, 'C#': 1, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, Ab: 8, A: 9, Bb: 10, B: 11 };
const KIND = { maj7: [4, 7, 11], 6: [4, 7, 9], m7: [3, 7, 10], m6: [3, 7, 9], 7: [4, 7, 10], 9: [4, 10, 14], '7sus': [5, 7, 10] };
const midi = s => {
  const m = s.match(/^([A-G][#b]?)(\d)$/);
  return PC[m[1]] + 12 * (+m[2] + 1);
};
const chord = s => {
  const m = s.match(/^([A-G][#b]?)(.*)$/);
  return { root: PC[m[1]], tones: KIND[m[2]] };
};
/* Each tune is three four-bar lines, played as first, second, third, second. */
const T = (o, a, b, c) => ({ ...o, bars: [...a, ...b, ...c, ...b] });
/* `key` tunes the effects to match, and `level` is measured so that all of them sound equally loud, but for the last five, for battles, which sit lower to leave room for the fight. Tunes are chords and notes with their length in beats. */
const TUNES = {
  islands: T(
    { key: 65, level: 0.172, bpm: 96, beats: 4, comp: 'strum', lead: 'marimba', low: 'two', brush: 'soft' },
    [
      ['Fmaj7', 'C5 1 A4 .5 C5 1 D5 .5 - 1'],
      ['Dm7', 'C5 .5 A4 .5 F4 1 - 2'],
      ['Gm7', 'Bb4 1 G4 .5 Bb4 1 C5 .5 - 1'],
      ['C9', 'A4 .5 G4 .5 E4 1 - 2'],
    ],
    [
      ['Fmaj7', 'C5 1 A4 .5 C5 1 D5 .5 - 1'],
      ['Dm7', 'F5 .5 D5 .5 C5 1 - .5 A4 .5 C5 1'],
      ['Gm7/C9', 'Bb4 .5 A4 .5 G4 1 E4 .5 G4 .5 A4 1'],
      ['F6', 'F4 2 - 2'],
    ],
    [
      ['Bbmaj7', 'D5 1.5 C5 .5 Bb4 1 D5 1'],
      ['Am7', 'C5 1.5 A4 .5 E4 1 - 1'],
      ['Gm7', 'Bb4 1 A4 .5 G4 .5 D4 1 G4 1'],
      ['C9', 'E4 1 G4 .5 Bb4 .5 A4 1 G4 1'],
    ],
  ),
  bobber: T(
    { key: 67, level: 0.172, bpm: 88, beats: 3, comp: 'waltz', lead: 'melodica', low: 'one', brush: 'none' },
    [
      ['Gmaj7', 'B4 2 D5 1'],
      ['Em7', 'B4 1 G4 2'],
      ['Cmaj7', 'E4 1 G4 1 B4 1'],
      ['D9', 'A4 2 - 1'],
    ],
    [
      ['Gmaj7', 'B4 2 D5 1'],
      ['Em7', 'E5 1 D5 1 B4 1'],
      ['D9', 'A4 1 F#4 1 E4 1'],
      ['G6', 'G4 2 - 1'],
    ],
    [
      ['Cmaj7', 'G4 1 B4 1 E5 1'],
      ['Bm7', 'D5 2 B4 1'],
      ['Am7', 'C5 1 A4 1 E4 1'],
      ['D9', 'F#4 2 A4 1'],
    ],
  ),
  still: T(
    { key: 62, level: 0.214, bpm: 72, beats: 4, comp: 'pick', lead: 'piano', low: 'one', brush: 'none' },
    [
      ['Dmaj7', 'F#4 1.5 A4 .5 C#5 2'],
      ['Gmaj7', 'B4 3 - 1'],
      ['Dmaj7', 'F#4 1.5 A4 .5 D5 2'],
      ['Gmaj7', 'B4 1 A4 2 - 1'],
    ],
    [
      ['Bm7', '- 1 D5 1 C#5 1 B4 1'],
      ['Em7', 'G4 2 B4 2'],
      ['A7sus', 'A4 1.5 G4 .5 E4 2'],
      ['D6', 'F#4 3 - 1'],
    ],
    [
      ['Gmaj7', '- 1 B4 1 D5 1 F#5 1'],
      ['F#m7', 'E5 1 C#5 2 - 1'],
      ['Em7', 'B4 1 A4 1 G4 1 E4 1'],
      ['A7sus', 'A4 3 - 1'],
    ],
  ),
  herding: T(
    { key: 60, level: 0.163, bpm: 108, beats: 4, comp: 'chop', lead: 'whistle', low: 'walk', brush: 'swing', swing: 0.11 },
    [
      ['C6', 'E4 .5 G4 .5 A4 .5 G4 .5 C5 1 - 1'],
      ['A7', 'C#5 .5 A4 .5 G4 1 - 2'],
      ['Dm7', 'F4 .5 A4 .5 C5 .5 A4 .5 D5 1 - 1'],
      ['G7', 'B4 .5 G4 .5 F4 1 - 2'],
    ],
    [
      ['C6', 'E4 .5 G4 .5 A4 .5 G4 .5 C5 1 D5 .5 E5 .5'],
      ['A7', 'C#5 1 A4 1 - 2'],
      ['Dm7/G7', 'D5 .5 C5 .5 A4 .5 F4 .5 B4 .5 A4 .5 G4 1'],
      ['C6', 'C5 1 - 3'],
    ],
    [
      ['F6', 'A4 1 C5 .5 A4 .5 F4 1 - 1'],
      ['C6', 'G4 1 C5 .5 G4 .5 E4 1 - 1'],
      ['D7', 'F#4 .5 A4 .5 C5 .5 D5 .5 A4 1 - 1'],
      ['G7', 'G4 .5 A4 .5 B4 .5 D5 .5 G4 1 - 1'],
    ],
  ),
  meadow: T(
    { key: 69, level: 0.23, bpm: 90, beats: 4, comp: 'pick', lead: 'guitar', low: 'two', brush: 'soft' },
    [
      ['Amaj7', 'E4 1 A4 1 C#5 1 B4 1'],
      ['F#m7', 'A4 2 - 1 E4 1'],
      ['Dmaj7', 'F#4 1 A4 1 D5 1 C#5 1'],
      ['E7sus', 'B4 3 - 1'],
    ],
    [
      ['Amaj7', 'E4 1 A4 1 C#5 1 E5 1'],
      ['F#m7', 'C#5 2 A4 1 - 1'],
      ['Bm7/E7', 'B4 .5 A4 .5 F#4 1 G#4 1 B4 1'],
      ['A6', 'A4 3 - 1'],
    ],
    [
      ['Dmaj7', 'F#5 1.5 E5 .5 D5 1 C#5 1'],
      ['C#m7', 'E5 2 C#5 1 - 1'],
      ['Bm7', 'D5 1 C#5 .5 B4 .5 F#4 2'],
      ['E7sus', 'B4 2 A4 1 - 1'],
    ],
  ),
  pool: T(
    { key: 63, level: 0.172, bpm: 64, beats: 4, comp: 'pad', lead: 'bell', low: 'one', brush: 'none' },
    [
      ['Ebmaj7', 'G4 2 Bb4 2'],
      ['Cm7', 'D5 1 C5 2 - 1'],
      ['Abmaj7', 'Eb5 1 C5 1 Ab4 2'],
      ['Bb7sus', 'Bb4 3 - 1'],
    ],
    [
      ['Ebmaj7', 'G4 2 Bb4 2'],
      ['Cm7', 'D5 1 C5 2 - 1'],
      ['Abmaj7/Bb7sus', 'C5 1 Ab4 1 F4 1 Ab4 1'],
      ['Eb6', 'G4 3 - 1'],
    ],
    [
      ['Cm7', '- 1 Eb5 1 D5 1 C5 1'],
      ['Gm7', 'Bb4 2 D5 2'],
      ['Abmaj7', 'C5 1 Bb4 1 Ab4 2'],
      ['Fm7', 'G4 1 Ab4 1 C5 2'],
    ],
  ),
  lounge: T(
    { key: 67, level: 0.157, bpm: 80, beats: 4, comp: 'bossa', lead: 'piano', low: 'bossa', brush: 'bossa' },
    [
      ['Gmaj7', '- .5 D5 1 B4 .5 A4 1 F#4 1'],
      ['E7', 'G#4 1.5 B4 .5 D5 2'],
      ['Am7', '- .5 C5 1 B4 .5 A4 1 E4 1'],
      ['D9', 'F#4 1.5 A4 .5 C5 2'],
    ],
    [
      ['Gmaj7', '- .5 D5 1 B4 .5 A4 1 F#4 1'],
      ['E7', 'G#4 1.5 B4 .5 E5 2'],
      ['Am7/D9', 'C5 .5 B4 .5 A4 1 F#4 1 A4 1'],
      ['G6', 'G4 3 - 1'],
    ],
    [
      ['Cmaj7', '- .5 E5 1 D5 .5 B4 1 G4 1'],
      ['Cm6', 'Eb5 1.5 D5 .5 C5 1 A4 1'],
      ['Bm7/E7', 'B4 1 D5 1 D5 .5 B4 .5 G#4 1'],
      ['Am7/D9', 'A4 1 C5 1 C5 .5 A4 .5 F#4 1'],
    ],
  ),
  sneaky: T({ key: 70, level: .1, bpm: 128, beats: 4, comp: 'chop', lead: 'twang', low: 'walk', brush: 'rock' },
    [['Gm7', 'G4 1 Bb4 .5 D5 .5 C#5 1 D5 1'], ['Gm7', '- .5 D5 .5 C5 .5 Bb4 .5 G4 1 - 1'], ['Cm7', 'C5 1 Eb5 .5 G5 .5 F#5 1 G5 1'], ['D7', 'F#5 .5 D5 .5 C5 .5 A4 .5 F#4 1 - 1']],
    [['Gm7', 'G4 1 Bb4 .5 D5 .5 C#5 1 D5 1'], ['Ebmaj7', 'Bb4 .5 D5 .5 G5 1 F5 .5 D5 .5 Bb4 1'], ['Cm7/D7', 'C5 .5 Eb5 .5 G5 .5 Eb5 .5 D5 .5 C5 .5 A4 1'], ['Gm6', 'G4 .5 G4 .5 - .5 G4 .5 - 2']],
    [['Ebmaj7', 'G5 1.5 F5 .5 D5 1 Bb4 1'], ['F6', 'A5 1.5 F5 .5 C5 1 A4 1'], ['Gm7', 'Bb4 .5 D5 .5 G5 .5 D5 .5 F5 1 D5 1'], ['D7', 'C5 .5 A4 .5 F#4 1 D5 1 - 1']]),
  chase: T({ key: 65, level: .09, bpm: 160, beats: 4, comp: 'skank', lead: 'chip', low: 'drive', brush: 'rock' },
    [['Dm7', 'D5 .5 D5 .5 A4 .5 D5 1 F5 .5 E5 .5 D5 .5'], ['Dm7', 'C5 .5 A4 .5 - .5 G4 .5 A4 1 - 1'], ['Bbmaj7', 'D5 .5 D5 .5 Bb4 .5 D5 1 F5 .5 G5 .5 F5 .5'], ['A7', 'E5 .5 C#5 .5 - .5 A4 .5 C#5 .5 E5 .5 A5 1']],
    [['Dm7', 'D5 .5 D5 .5 A4 .5 D5 1 F5 .5 E5 .5 D5 .5'], ['C9', 'G5 .5 E5 .5 C5 .5 E5 1 D5 .5 C5 1'], ['Bbmaj7/A7', 'D5 .5 F5 .5 D5 .5 Bb4 .5 C#5 .5 E5 .5 G5 .5 E5 .5'], ['Dm6', 'D5 .5 D5 .5 - .5 D5 .5 - 2']],
    [['Fmaj7', 'A5 1 F5 .5 A5 1 G5 .5 F5 1'], ['C9', 'G5 1 E5 .5 G5 1 E5 .5 C5 1'], ['Gm7', 'Bb4 .5 D5 .5 G5 .5 F5 1 D5 .5 Bb4 1'], ['A7', 'C#5 .5 E5 .5 G5 .5 E5 .5 A5 1 - 1']]),
  sprint: T({ key: 67, level: .084, bpm: 176, beats: 4, comp: 'skank', lead: 'twang', low: 'drive', brush: 'dash' },
    [['G6', 'B4 .5 D5 .5 G5 1 D5 .5 B4 .5 D5 1'], ['Em7', 'E5 .5 D5 .5 B4 1 G4 .5 A4 .5 B4 1'], ['Cmaj7', 'C5 .5 E5 .5 G5 1 E5 .5 C5 .5 E5 1'], ['D9', 'D5 .5 C5 .5 A4 .5 F#4 .5 A4 1 - 1']],
    [['G6', 'B4 .5 D5 .5 G5 1 D5 .5 B4 .5 D5 1'], ['E7', 'E5 .5 D5 .5 B4 .5 G#4 .5 B4 1 E5 1'], ['Am7/D9', 'C5 .5 E5 .5 A5 1 F#5 .5 E5 .5 D5 1'], ['G6', 'G5 .5 G5 .5 - .5 G5 .5 - 2']],
    [['Cmaj7', 'G5 1.5 E5 .5 C5 .5 D5 .5 E5 1'], ['Bm7', 'F#5 1.5 D5 .5 B4 .5 C5 .5 D5 1'], ['Am7', 'E5 .5 C5 .5 A4 .5 C5 .5 E5 .5 A5 .5 G5 1'], ['D9', 'F#5 .5 D5 .5 F#5 .5 A5 .5 D5 1 - 1']]),
  undertow: T({ key: 63, level: .1, bpm: 126, beats: 4, comp: 'deep', lead: 'horn', low: 'drive', brush: 'toms' },
    [['Cm7', 'C4 1.5 Eb4 .5 G4 1 F#4 1'], ['Cm7', 'G4 .5 F4 .5 Eb4 .5 D4 .5 C4 1 - 1'], ['Abmaj7', 'Ab4 1.5 G4 .5 Eb4 1 C4 1'], ['G7', 'B3 .5 D4 .5 F4 1 Ab4 1 G4 1']],
    [['Cm7', 'C4 1.5 Eb4 .5 G4 1 F#4 1'], ['Fm7', 'Ab4 .5 C5 .5 Eb5 1 D5 .5 C5 .5 Ab4 1'], ['Abmaj7/G7', 'Eb5 .5 C5 .5 Ab4 .5 C5 .5 B4 .5 D5 .5 F5 .5 D5 .5'], ['Cm6', 'C5 .5 C5 .5 - .5 C5 .5 - 2']],
    [['Fm7', 'F4 .5 Ab4 .5 C5 1 Eb5 1.5 C5 .5'], ['Bb7', 'D5 1 Bb4 .5 F4 .5 Ab4 1 Bb4 1'], ['Ebmaj7', 'G4 .5 Bb4 .5 Eb5 1 D5 .5 Bb4 .5 G4 1'], ['G7', 'F5 .5 D5 .5 B4 1 G4 1 - 1']]),
  riptide: T({ key: 67, level: .09, bpm: 168, beats: 4, comp: 'deep', lead: 'horn', low: 'gallop', brush: 'rock' },
    [['Em7', 'E5 .5 E5 .25 E5 .25 G5 .5 F#5 .5 E5 .5 B4 .5 D5 .5 B4 .5'], ['Em7', 'E5 .5 E5 .25 E5 .25 A5 .5 G5 .5 F#5 1 - 1'], ['Cmaj7', 'G5 .5 G5 .25 G5 .25 E5 .5 C5 .5 E5 .5 G5 .5 F#5 .5 E5 .5'], ['B7', 'F#5 .5 Eb5 .5 B4 .5 Eb5 .5 F#5 .5 A5 .5 F#5 1']],
    [['Em7', 'E5 .5 E5 .25 E5 .25 G5 .5 F#5 .5 E5 .5 B4 .5 D5 .5 B4 .5'], ['Am7', 'C5 .5 C5 .25 C5 .25 E5 .5 D5 .5 C5 .5 A4 .5 C5 .5 E5 .5'], ['Cmaj7/B7', 'G5 .5 E5 .5 C5 .5 E5 .5 F#5 .5 Eb5 .5 B4 .5 Eb5 .5'], ['Em6', 'E5 .5 E5 .5 - .5 E5 .5 - 2']],
    [['Am7', 'A5 1.5 G5 .5 E5 1 C5 1'], ['D7', 'F#5 1.5 E5 .5 D5 1 A4 1'], ['Gmaj7', 'B4 .5 D5 .5 G5 .5 D5 .5 F#5 1 D5 1'], ['B7', 'Eb5 .5 F#5 .5 A5 .5 F#5 .5 B5 1 - 1']]),
};
const PAGES = { home: ['islands'], lake: ['bobber', 'still'], hill: ['herding', 'meadow'], stars: ['pool', 'lounge'], fleet: ['sneaky'], chase: ['chase'], sprint: ['sprint'], undertow: ['undertow'], riptide: ['riptide'] },
  BARS = 16,
  PASSES = 2;
/** A page's tunes take turns, each played twice through. `at` counts bars from the start of the first. */
export function turn(scene, at) {
  const list = PAGES[scene],
    long = BARS * PASSES,
    i = Math.floor(at / long) % list.length,
    last = at % long === long - 1 && list.length > 1;
  const tune = TUNES[list[i]];
  return { tune, n: at % BARS, seconds: ((tune.beats + (last ? 2 : 0)) * 60) / tune.bpm };
}
/** Which tune opens the page: a new day can start with the other one. */
export const opening = (scene, seed) => (seed % PAGES[scene].length) * BARS * PASSES;

/** Plays bar `n` of a tune at time `t`: chords, bass, brushes, then the melody. */
export function playBar(b, tr, n, t) {
  const B = 60 / tr.bpm,
    late = () => Math.random() * 0.012,
    soft = () => 0.85 + Math.random() * 0.25,
    sw = q => (q % 1 === 0.5 ? q + (tr.swing ?? 0) : q),
    [names, tune] = tr.bars[n];
  const cs = names.split('/').map(chord),
    half = cs.length > 1,
    on = q => cs[half && q >= tr.beats / 2 ? 1 : 0],
    when = q => t + sw(q) * B + late();
  const R = c => {
    let m = c.root + 36;
    if (m < 40) m += 12;
    return m > 48 ? m - 12 : m;
  };
  const voice = c =>
    c.tones
      .map(k => {
        let m = c.root + k;
        while (m < 55) m += 12;
        while (m > 67) m -= 12;
        return m;
      })
      .sort((p, q) => p - q);
  const pl = (q, k, v, ring = 1.2, cut = 1300) => {
    const ch = voice(on(q));
    b.pluck(ch[k % 3] + 12 * Math.floor(k / 3), when(q), v * soft(), ring, cut);
  };
  if (tr.comp === 'strum')
    for (const [q, v] of [
      [1, 0.085],
      [1.5, 0.05],
      [2.5, 0.07],
      [3, 0.085],
      [3.5, 0.045],
    ])
      [0, 1, 2].forEach(k => pl(q + k * 0.018, k, v, 0.8, 1500));
  if (tr.comp === 'chop') for (const q of [1, 3]) [0, 1, 2].forEach(k => pl(q + k * 0.014, k, 0.1, 0.45, 1400));
  if (tr.comp === 'skank') for (const q of [.5, 1.5, 2.5, 3.5]) [0, 1, 2].forEach(k => pl(q + k * .01, k, .1, .3, 2200));
  /* A dark, steady picking over one long low note. */
  if (tr.comp === 'deep') {
    for (let q = 0; q < 4; q += .5) pl(q, [0, 2, 1, 2][q * 2 % 4], q % 1 ? .055 : .08, .35, 900);
    b.reed(R(cs[0]) + 12, t, (half ? 2 : 4) * B, .05, 'sawtooth', 480); if (half) b.reed(R(cs[1]) + 12, t + 2 * B, 2 * B, .05, 'sawtooth', 480);
  }
  if (tr.comp === 'waltz')
    for (const [q, k] of [
      [0, 0],
      [0.5, 1],
      [1, 2],
      [1.5, 3],
      [2, 2],
      [2.5, 1],
    ])
      pl(q, k, q % 1 ? 0.075 : 0.1);
  if (tr.comp === 'pick')
    for (const [q, k] of [
      [0, 0],
      [0.5, 1],
      [1, 2],
      [1.5, 1],
      [2, 3],
      [2.5, 2],
      [3, 1],
      [3.5, 2],
    ])
      pl(q, k, q % 1 ? 0.06 : 0.085);
  if (tr.comp === 'bossa') for (const q of [0, 1.5, 2.5, 3.5]) [0, 1, 2].forEach(k => pl(q + k * 0.012, k, 0.075, 0.8, 1200));
  if (tr.comp === 'pad')
    cs.forEach((c, h) =>
      voice(c).forEach((m, k) => {
        const s = t + h * 2 * B,
          len = (half ? 2 : 4) * B;
        b.felt(m, s + k * 0.07 + late(), 0.07);
        b.reed(m, s, len, 0.028, 'triangle', 700);
      }),
    );
  const bs = (q, m, v) => b.bass(m, when(q), v),
    c0 = cs[0],
    c1 = on(tr.beats - 1),
    r0 = R(c0),
    r1 = R(c1),
    next = R(chord(tr.bars[(n + 1) % tr.bars.length][0].split('/')[0]));
  const fifth = r0 + 7 > 50 ? r0 - 5 : r0 + 7;
  if (tr.low === 'one') {
    bs(0, r0, 0.27);
    if (half) bs(2, r1, 0.24);
  }
  if (tr.low === 'two') {
    bs(0, r0, 0.27);
    bs(2, half ? r1 : fifth, 0.2);
  }
  if (tr.low === 'bossa') {
    bs(0, r0, 0.27);
    bs(1.5, half ? r0 : fifth, 0.15);
    bs(2, half ? r1 : fifth, 0.22);
    bs(3.5, half ? r1 : r0, 0.13);
  }
  if (tr.low === 'walk') {
    bs(0, r0, 0.25);
    bs(1, r0 + c0.tones[0], 0.19);
    bs(2, half ? r1 : fifth, 0.22);
    bs(3, next + (next > r1 ? -1 : 1), 0.17);
  }
  if (tr.low === 'drive') for (let q = 0; q < 4; q += .5) b.bass(q === 3.5 ? next + (next > r1 ? -1 : 1) : half && q >= 2 ? r1 : q === 1.5 || q === 3 ? fifth : r0, when(q), q % 1 ? .15 : .22, .32);
  if (tr.low === 'gallop') for (let q = 0; q < 4; q++) for (const [d, v] of [[0, .22], [.5, .13], [.75, .15]]) b.bass(q === 3 && d ? next + (next > r1 ? -1 : 1) : half && q > 1 ? r1 : r0, t + (q + d) * B, v, .26);
  /* Heavy drums at half the speed, tumbling down at the end of every second bar. */
  if (tr.brush === 'toms') {
    const at = q => t + q * B, tom = (q, f, v) => b.glide(f * 1.7, f, at(q), .26, v, b.music);
    for (const q of [0, .75, 2.5]) b.kick(at(q), q ? .2 : .3); b.snare(at(2), .17); for (let q = 0; q < 4; q++) b.hat(at(q), .03, .05);
    for (const [q, f] of n % 2 ? [[3, 150], [3.25, 130], [3.5, 105], [3.75, 85]] : [[1.5, 105], [3.5, 85]]) tom(q, f, .2);
    if (n % 8 === 0) b.hat(t, .08, .9);
  }
  /* The battle kit. Every fourth bar ends on a roll, and every eighth opens with a crash. */
  if (tr.brush === 'rock' || tr.brush === 'dash') {
    const at = q => t + q * B, roll = n % 4 === 3;
    for (const q of tr.brush === 'rock' ? [0, 1.5, 2, 2.5] : [0, 1, 2, 3]) b.kick(at(q), q % 1 ? .2 : .28);
    for (const q of roll ? [1, 2.5, 3, 3.25, 3.5, 3.75] : [1, 3]) b.snare(at(q), q === 1 || q === 3 ? .16 : .1);
    for (let q = 0; q < 4; q += .5) b.hat(at(q), q % 1 ? .05 : .03, tr.brush === 'dash' && q % 1 ? .09 : .04);
    if (n % 8 === 0) b.hat(t, .08, .7);
  }
  if (tr.brush === 'soft') {
    b.brush(t + B, 0.016, 0.2);
    b.brush(t + B * 3, 0.016, 0.2);
    b.brush(when(3.5), 0.008, 0.07);
  }
  if (tr.brush === 'swing')
    for (const [q, v] of [
      [0, 0.009],
      [1, 0.02],
      [1.5, 0.01],
      [2, 0.009],
      [3, 0.02],
      [3.5, 0.01],
    ])
      b.brush(when(q), v, 0.1);
  if (tr.brush === 'bossa') {
    for (let q = 0; q < 4; q += 0.5) b.brush(when(q), q % 1 ? 0.007 : 0.011, 0.07);
    for (const q of n % 2 ? [1, 2.5] : [0, 1.5, 3]) b.wood(420, when(q), 0.018, b.music);
  }
  let q = 0;
  const p = tune.split(' ');
  for (let i = 0; i < p.length; i += 2) {
    const len = +p[i + 1];
    if (p[i] !== '-') b.lead(tr.lead, midi(p[i]), when(q), len * B, (q % 1 ? 0.12 : 0.145) * soft());
    q += len;
  }
}
