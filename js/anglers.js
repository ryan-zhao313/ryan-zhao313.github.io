const INK = '#2a2430';
/* Who can sit in the boat. `by` and `need` are what unlocks them. */
export const ANGLERS = [
  { id: 'angler', name: 'Polar bear', build: 'bear', coat: '#ffffff', face: '#f3f6fb', wear: ['#ffc93c', '#f0a92a', '#4a7fd4'] },
  { id: 'penguin', name: 'Penguin', build: 'diver', coat: '#3a4470', face: '#ffffff', by: 'fish', need: 10 },
  { id: 'cat', name: 'Cat', build: 'sailor', coat: '#f5a552', face: '#fff4e4', by: 'fish', need: 25 },
  { id: 'otter', name: 'Otter', build: 'otter', coat: '#8f6243', face: '#f3dcbb', by: 'fish', need: 50 },
  { id: 'capybara', name: 'Capybara', build: 'bather', coat: '#c08a5c', face: '#a5714a', by: 'fish', need: 80 },
  { id: 'goldbear', name: 'Goldfish bear', build: 'goldfish', coat: '#ffffff', face: '#f3f6fb', by: 'golden', need: 1 },
  { id: 'goldking', name: 'Golden king', build: 'royal', coat: '#ffc936', face: '#fff0b8', by: 'golden', need: 5 },
];

/** A loose coat from the shoulders to the seat, for those who wear one. */
function robe({ c, L }, col) {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(-L * 0.08, -L * 0.06);
  c.bezierCurveTo(-L * 0.17, -L * 0.03, -L * 0.16, L * 0.12, -L * 0.215, L * 0.235);
  c.quadraticCurveTo(-L * 0.22, L * 0.285, -L * 0.17, L * 0.285);
  c.lineTo(L * 0.13, L * 0.285);
  c.quadraticCurveTo(L * 0.18, L * 0.285, L * 0.172, L * 0.235);
  c.bezierCurveTo(L * 0.13, L * 0.12, L * 0.16, -L * 0.03, L * 0.08, -L * 0.06);
  c.fill();
}
const feet = ({ B }, col) => {
  for (const x of [-0.02, 0.085]) B(x + 0.02, 0.272, 0.055, 0.036, col);
};
/** Bent knees and feet, for those without a coat over them. */
function legs({ B }, thigh, foot, size) {
  B(-0.055, 0.225, size, size * 0.72, thigh);
  B(0.075, 0.232, size * 0.88, size * 0.62, thigh);
  B(0.035, 0.27, 0.052, 0.034, foot);
  B(0.155, 0.266, 0.046, 0.033, foot);
}
/* Everybody's hands meet at the same place, so the rod fits them all. */
const farArm = ({ S }, col) => S(col, 0.085, 0.08, 0.05, 0.15, 0.06, 0.2, -0.02);
function nearArm({ B, S }, sleeve, cuff, paw) {
  S(sleeve, 0.1, -0.085, 0.05, -0.03, 0.125, 0.1, 0.055);
  S(cuff, 0.1, 0.115, 0.045, 0.125, 0.04);
  B(0.18, 0.005, 0.05, 0.048, paw);
}
const headAt = t => -0.2 + Math.sin(t * 1.7) * 0.006;
/** One soft curve for a smile, `r` wide each way. */
function arc({ c, L }, col, x, y, r) {
  c.strokeStyle = col;
  c.lineWidth = L * 0.012;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(L * x, L * y, L * r, 0.55, Math.PI - 0.55);
  c.stroke();
}
function box({ c, L }, col, x, y, w, h, r) {
  c.fillStyle = col;
  c.beginPath();
  c.roundRect(L * x, L * y, L * w, L * h, L * r);
  c.fill();
}
/** Points of light that come and go. */
function twinkle({ t, P }, spots, size) {
  spots.forEach(([x, h], i) => {
    const r = size * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 2.1)),
      q = r * 0.26;
    if (r > 0.006)
      P(
        '#fffbe0',
        [x, h - r],
        [x + q, h - q],
        [x + r, h],
        [x + q, h + q],
        [x, h + r],
        [x - q, h + q],
        [x - r, h],
        [x - q, h - q],
      );
  });
}
/** A nose with a small smile under it. */
function smile({ B, S }, y, nose = INK, x = 0) {
  B(x + 0.105, y + 0.046, 0.03, 0.021, nose);
  S(INK, 0.013, x + 0.068, y + 0.082, x + 0.088, y + 0.104, x + 0.105, y + 0.08);
  S(INK, 0.013, x + 0.105, y + 0.08, x + 0.122, y + 0.104, x + 0.142, y + 0.082);
}
function bearHead(o, y, ear) {
  const { sp, B, eye, cheek } = o;
  for (const [x, d] of [
    [-0.15, -0.4],
    [0.18, 0.4],
  ]) {
    B(x, y - 0.13, 0.068, 0.066, sp.coat, d);
    B(x, y - 0.125, 0.036, 0.035, ear, d);
  }
  B(0.02, y, 0.235, 0.19, sp.coat);
  B(0.1, y + 0.075, 0.078, 0.055, sp.face);
  smile(o, y);
  eye(-0.02, y + 0.03, 0.032);
  eye(0.195, y + 0.03, 0.029);
  cheek(-0.075, y + 0.085);
  cheek(0.198, y + 0.088);
}
function whiskers({ S }, y, col) {
  for (const d of [0, 0.03]) {
    S(col, 0.009, 0.01, y + 0.07 + d, -0.085, y + 0.06 + d * 1.6);
    S(col, 0.009, 0.195, y + 0.07 + d, 0.275, y + 0.06 + d * 1.6);
  }
}

/* How each is drawn: sitting, facing right, with only what shows above the side of the boat. */
export const SITTERS = {
  bear(o) {
    const { sp, t, B, S, layer } = o,
      y = headAt(t),
      [coat, trim, boots] = sp.wear;
    feet(o, boots);
    farArm(o, trim);
    layer();
    robe(o, coat);
    S(trim, 0.026, -0.195, 0.24, -0.02, 0.262, 0.155, 0.24);
    S(trim, 0.014, 0.075, 0.02, 0.095, 0.23);
    for (const k of [0.1, 0.175]) B(0.055 + k * 0.1, k, 0.015, 0.015, '#fff6e2');
    layer();
    bearHead(o, y, '#ffc4cf');
    B(0.015, y - 0.165, 0.115, 0.085, coat);
    B(0.015, y - 0.118, 0.165, 0.034, trim);
    layer();
    nearArm(o, coat, trim, sp.coat);
  },
  goldfish(o) {
    const { sp, t, B, S, P, eye, cheek, layer } = o,
      y = headAt(t),
      gold = '#ffc51f',
      fin = '#ff8a1c',
      wag = Math.sin(t * 2.2) * 0.02;
    P(fin, [-0.13, 0.2], [-0.33, 0.03 + wag], [-0.3, 0.14 + wag], [-0.36, 0.27 + wag]);
    B(-0.31, 0.075 + wag, 0.055, 0.05, fin);
    B(-0.325, 0.225 + wag, 0.055, 0.05, fin);
    layer();
    feet(o, fin);
    farArm(o, '#eda30f');
    layer();
    robe(o, gold);
    for (const [h, n] of [
      [0.09, 3],
      [0.15, 4],
      [0.21, 4],
    ])
      for (let i = 0; i < n; i++) arc(o, '#ee9c0c', -0.125 - (h - 0.09) * 0.4 + i * 0.056, h, 0.026);
    B(0.075, 0.15, 0.062, 0.13, '#fff0bd');
    layer();
    P(fin, [-0.2, y - 0.03], [-0.335, y - 0.12], [-0.31, y - 0.01], [-0.335, y + 0.09], [-0.19, y + 0.07]);
    P(fin, [-0.09, y - 0.19], [-0.06, y - 0.34], [0.02, y - 0.285], [0.085, y - 0.335], [0.115, y - 0.19]);
    layer();
    B(0.02, y - 0.012, 0.265, 0.222, gold);
    for (const x of [-0.13, 0.17]) {
      B(x, y - 0.165, 0.068, 0.068, '#ffffff');
      B(x + 0.014, y - 0.165, 0.036, 0.04, INK);
      B(x + 0.026, y - 0.18, 0.012, 0.012, '#ffffff');
    }
    layer();
    B(0.05, y + 0.035, 0.2, 0.15, sp.coat);
    B(0.115, y + 0.085, 0.07, 0.048, sp.face);
    smile(o, y + 0.012, INK, 0.01);
    eye(0.0, y + 0.035, 0.03);
    eye(0.2, y + 0.035, 0.027);
    cheek(-0.05, y + 0.09);
    cheek(0.21, y + 0.09);
    layer();
    nearArm(o, gold, fin, sp.coat);
    layer();
    twinkle(
      o,
      [
        [-0.2, y - 0.2],
        [0.26, y - 0.2],
        [-0.12, 0.12],
        [-0.27, 0.16],
        [0.02, y - 0.24],
      ],
      0.052,
    );
  },
  royal(o) {
    const { sp, t, B, S, P, layer } = o,
      y = headAt(t),
      cape = '#8b45d6';
    P('#6f31b5', [-0.1, -0.05], [-0.262, 0.262], [-0.1, 0.28]);
    layer();
    farArm(o, '#e09a12');
    layer();
    B(-0.01, 0.12, 0.175, 0.18, sp.coat);
    B(0.055, 0.13, 0.1, 0.125, sp.face);
    legs(o, sp.coat, '#ffb52b', 0.095);
    layer();
    P(cape, [-0.08, -0.05], [-0.255, 0.265], [-0.03, 0.28], [-0.04, 0.02]);
    S('#ffffff', 0.04, -0.252, 0.262, -0.04, 0.278);
    layer();
    bearHead(o, y, '#ff9d5c');
    layer();
    P(
      '#ffe071',
      [-0.085, y - 0.15],
      [-0.105, y - 0.262],
      [-0.045, y - 0.215],
      [0.015, y - 0.29],
      [0.075, y - 0.215],
      [0.135, y - 0.262],
      [0.115, y - 0.15],
    );
    for (const [x, h] of [
      [-0.105, 0.262],
      [0.015, 0.29],
      [0.135, 0.262],
    ])
      B(x, y - h, 0.02, 0.02, '#ff5d86');
    S('#f2a516', 0.04, -0.083, y - 0.152, 0.015, y - 0.143, 0.113, y - 0.152);
    for (const x of [-0.045, 0.015, 0.075]) B(x, y - 0.146, 0.011, 0.011, '#fff6cf');
    layer();
    S('#ffffff', 0.062, -0.095, -0.025, 0.02, 0.012, 0.13, -0.025);
    layer();
    nearArm(o, sp.coat, sp.coat, '#ffd75e');
    layer();
    twinkle(
      o,
      [
        [-0.25, y - 0.12],
        [0.29, y - 0.1],
        [-0.14, 0.14],
      ],
      0.05,
    );
  },
  diver(o) {
    const { sp, t, B, S, P, eye, cheek, layer } = o,
      y = headAt(t);
    feet(o, '#ff9a3c');
    farArm(o, '#28305a');
    P('#28305a', [-0.13, 0.17], [-0.235, 0.262], [-0.08, 0.27]);
    layer();
    B(-0.005, 0.1, 0.185, 0.195, sp.coat);
    B(0.045, 0.125, 0.128, 0.16, '#fff');
    layer();
    B(0.02, y, 0.215, 0.195, sp.coat);
    S(sp.coat, 0.034, 0.0, y - 0.18, -0.03, y - 0.222);
    S(sp.coat, 0.034, 0.02, y - 0.18, 0.035, y - 0.225);
    B(0.025, y + 0.015, 0.09, 0.1, '#fff');
    B(0.16, y + 0.015, 0.07, 0.1, '#fff');
    B(0.095, y + 0.085, 0.12, 0.08, '#fff');
    P('#ff9a3c', [0.055, y + 0.045], [0.105, y + 0.03], [0.155, y + 0.045], [0.108, y + 0.105]);
    eye(0.02, y + 0.015, 0.031);
    eye(0.175, y + 0.015, 0.028);
    cheek(-0.02, y + 0.08);
    cheek(0.198, y + 0.08);
    layer();
    S('#d93f55', 0.07, -0.085, 0.0, -0.125, 0.14);
    S('#ff5d70', 0.075, -0.1, -0.025, 0.02, 0.01, 0.13, -0.025);
    S('#ffd9de', 0.02, -0.125, 0.1, -0.1, 0.108);
    for (const x of [-0.045, 0.065]) S('#ffd9de', 0.02, x, -0.035, x + 0.01, 0.025);
    layer();
    S('#4b578c', 0.085, -0.1, 0.045, -0.03, 0.12, 0.09, 0.06);
    S('#4b578c', 0.062, 0.09, 0.06, 0.14, 0.035, 0.18, -0.005);
  },
  sailor(o) {
    const { sp, t, B, S, P, eye, cheek, layer } = o,
      y = headAt(t),
      navy = '#3767c9',
      stripe = '#d97f2c';
    const wag = Math.sin(t * 1.6) * 0.02;
    const tail = Array.from({ length: 15 }, (_, i) => {
      const a = 1.35 + (i / 14) * 3.1;
      return [-0.2 + Math.cos(a) * 0.115 + (i / 14) * wag, 0.135 + Math.sin(a) * 0.12];
    });
    S(sp.coat, 0.058, -0.08, 0.25, ...tail.flat());
    for (const i of [5, 8]) {
      const [x, h] = tail[i],
        a = 1.35 + (i / 14) * 3.1;
      S(stripe, 0.022, x - Math.cos(a) * 0.015, h - Math.sin(a) * 0.015, x + Math.cos(a) * 0.015, h + Math.sin(a) * 0.015);
    }
    farArm(o, '#dbe5f7');
    layer();
    B(-0.01, 0.06, 0.135, 0.14, '#ffffff');
    B(-0.02, 0.14, 0.165, 0.115, '#ffffff');
    for (const [h, l, r] of [
      [0.092, -0.158, 0.124],
      [0.148, -0.176, 0.136],
    ])
      S(navy, 0.021, l, h, -0.02, h + 0.034, r, h);
    layer();
    B(-0.02, 0.232, 0.17, 0.058, sp.coat);
    legs(o, sp.coat, sp.face, 0.1);
    layer();
    S(navy, 0.062, -0.095, -0.02, 0.01, 0.03, 0.115, -0.02);
    P('#ff5d70', [0.03, 0.02], [-0.012, 0.088], [0.035, 0.074], [0.075, 0.09]);
    B(0.032, 0.022, 0.022, 0.02, '#ff5d70');
    layer();
    P(sp.coat, [-0.205, y - 0.03], [-0.19, y - 0.245], [-0.045, y - 0.15]);
    P(sp.coat, [0.225, y - 0.03], [0.215, y - 0.24], [0.085, y - 0.15]);
    P('#ffc4b8', [-0.178, y - 0.08], [-0.17, y - 0.195], [-0.095, y - 0.145]);
    P('#ffc4b8', [0.2, y - 0.08], [0.197, y - 0.19], [0.13, y - 0.145]);
    B(0.02, y, 0.232, 0.18, sp.coat);
    for (const d of [-0.01, 0.045]) S(stripe, 0.02, -0.2, y + d, -0.135, y + d + 0.008);
    B(0.065, y + 0.08, 0.062, 0.052, sp.face);
    B(0.145, y + 0.08, 0.058, 0.052, sp.face);
    smile(o, y, '#f0718a');
    whiskers(o, y, '#fff4e4');
    eye(-0.02, y + 0.02, 0.033);
    eye(0.195, y + 0.02, 0.03);
    cheek(-0.08, y + 0.08);
    layer();
    B(0.02, y - 0.205, 0.115, 0.06, '#ffffff');
    S(navy, 0.046, -0.07, y - 0.158, 0.02, y - 0.148, 0.11, y - 0.158);
    B(0.035, y - 0.155, 0.018, 0.018, '#ffd034');
    layer();
    nearArm(o, '#eaf1fd', navy, sp.coat);
  },
  otter(o) {
    const { sp, t, B, S, eye, cheek, layer } = o,
      y = headAt(t),
      vest = '#ff7f32';
    S('#7b5338', 0.1, -0.08, 0.22, -0.2, 0.255, -0.28, 0.2);
    S('#7b5338', 0.066, -0.28, 0.2, -0.33, 0.16, -0.345, 0.09);
    farArm(o, '#74503a');
    layer();
    B(-0.01, 0.06, 0.13, 0.15, sp.coat);
    B(-0.015, 0.18, 0.145, 0.105, sp.coat);
    B(0.045, 0.13, 0.078, 0.14, sp.face);
    legs(o, sp.coat, '#6d4830', 0.076);
    layer();
    box(o, vest, -0.15, -0.05, 0.13, 0.215, 0.05);
    box(o, vest, 0.068, -0.05, 0.072, 0.215, 0.034);
    S('#fff3d6', 0.024, -0.138, 0.098, -0.034, 0.098);
    S('#fff3d6', 0.024, 0.08, 0.098, 0.128, 0.098);
    S('#3d4660', 0.024, -0.03, 0.045, 0.075, 0.045);
    B(0.022, 0.045, 0.022, 0.022, '#ffd034');
    layer();
    B(-0.175, y - 0.095, 0.05, 0.048, sp.coat);
    B(0.205, y - 0.095, 0.046, 0.046, sp.coat);
    B(-0.172, y - 0.09, 0.026, 0.025, '#5f3f2b');
    B(0.203, y - 0.09, 0.024, 0.024, '#5f3f2b');
    B(0.02, y, 0.225, 0.18, sp.coat);
    B(0.105, y + 0.075, 0.128, 0.082, sp.face);
    S('#5f3f2b', 0.012, 0.108, y + 0.05, 0.108, y + 0.085);
    arc(o, '#5f3f2b', 0.108, y + 0.06, 0.042);
    B(0.108, y + 0.028, 0.044, 0.028, INK);
    B(0.096, y + 0.02, 0.012, 0.007, '#8d8492');
    for (const [x, d] of [
      [0.035, -1],
      [0.18, 1],
    ])
      for (const h of [0.066, 0.09]) B(x + (h - 0.066) * d * 0.4, y + h, 0.006, 0.006, '#b98f66');
    eye(-0.02, y + 0.005, 0.03);
    eye(0.195, y + 0.005, 0.028);
    cheek(-0.085, y + 0.065);
    layer();
    nearArm(o, sp.coat, sp.coat, sp.coat);
  },
  bather(o) {
    const { sp, t, B, S, eye, cheek, layer } = o,
      y = headAt(t);
    farArm(o, '#9c693f');
    layer();
    B(-0.03, 0.12, 0.225, 0.185, sp.coat);
    B(0.055, 0.14, 0.115, 0.125, '#d3a378');
    legs(o, '#b57f52', '#7d5133', 0.105);
    layer();
    for (const [x, d] of [
      [-0.135, -0.5],
      [0.17, 0.5],
    ]) {
      B(x, y - 0.14, 0.045, 0.05, sp.coat, d);
      B(x, y - 0.135, 0.024, 0.028, '#8d5b38', d);
    }
    box(o, sp.coat, -0.205, y - 0.16, 0.445, 0.315, 0.142);
    B(0.075, y + 0.056, 0.132, 0.08, sp.face);
    for (const [x, d] of [
      [0.038, 0.5],
      [0.112, -0.5],
    ])
      B(x, y + 0.018, 0.012, 0.016, '#4d2f1e', d);
    S('#4d2f1e', 0.012, 0.075, y + 0.052, 0.075, y + 0.08);
    arc(o, '#4d2f1e', 0.075, y + 0.058, 0.042);
    eye(-0.09, y - 0.03, 0.031);
    eye(0.196, y - 0.03, 0.028);
    cheek(-0.13, y + 0.04);
    layer();
    B(0.01, y - 0.232, 0.085, 0.078, '#ff9d2e');
    S('#46b05c', 0.026, 0.01, y - 0.305, 0.04, y - 0.335, 0.075, y - 0.325);
    layer();
    S('#ffffff', 0.075, -0.115, -0.03, 0.02, 0.01, 0.13, -0.03);
    S('#ffffff', 0.08, -0.095, 0.0, -0.115, 0.13);
    S('#7fc4ee', 0.02, -0.148, 0.115, -0.08, 0.12);
    layer();
    nearArm(o, sp.coat, sp.coat, '#9c693f');
  },
};
