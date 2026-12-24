import { TAU, clamp, smooth, store } from './math.js';
import { puffy } from './puffy.js';

const INK = '#1b1d24', H = Math.PI, BLUE = '#7fd0ff', BROWN = '#96562a';
/* The dogs that take turns with the herd, drawn from the side, facing right. Each stands with its feet at y = .36 L. `size` is its L in the herding game, and `says` its barks. `head` is the middle of its face, and `hips` are where its back and front legs hang.
   `gait` is how it walks: when each leg swings (near back, far back, near front, far front), how far it reaches and lifts, how quick the steps are, and how much the body hops and rocks.
   `lie` is for rolling over: how far the back is from the middle, how far the head turns to rest on the ground, the lean of the body, and how far the tail turns if it needs its own. `thigh` colours the folded hind legs of a sitting dog; the small ones hide theirs. */
export const DOGS = [
  { id: 'collie', thigh: '#343945', lie: [.117, 1.7, -.08], name: 'Border collie', head: [.31, -.17], lash: '#c3c9d6', size: 84, says: ['woof', 'arf', 'ruff'], leg: ['#30343f', '#fff'], paw: '#fff', hips: [-.2, .1], gait: { beat: [0, H, H, 0], reach: .28, lift: .05, quick: 1, hop: .035, rock: 0 }, draw({ tilt, tail, B, P, S, plume, eye, layer, wag, nod }) {
    const coat = '#30343f', white = '#fff', flap = '#4a4f5e';
    tail(-.27, 0, () => { plume(coat, [-.27, .0], [-.5, .15], [-.65, -.06 + wag * .5], .066, .022, white); });
    B(-.07, .035, .28, .15, coat, -.03); for (const i of [0, 1, 2]) B(-.19 + i * .085, .165, .055, .04, coat);
    for (const [px, py, q] of [[.06, -.07, .075], [.02, .0, .08], [.03, .08, .08], [.09, .15, .075], [.17, .165, .07], [.235, .11, .07], [.25, .03, .07]]) B(px, py, q, q, white); B(.14, .04, .13, .15, white);
    S('#ff4d4f', .05, .075, -.075, .15, .015, .28, -.005); B(.225, .05, .029, .029, '#ffd034'); layer();
    tilt(.24, -.18); const x = .24, y = -.18 + nod; P('#22252e', [x + .02, y - .1], [x + .065, y - .225], [x + .125, y - .08]); P(flap, [x + .062, y - .225], [x + .15, y - .19], [x + .105, y - .15]);
    P(coat, [x - .13, y - .05], [x - .095, y - .24], [x + .01, y - .11]); B(x, y, .172, .158, coat); B(x + .15, y + .055, .135, .072, white, .06); B(x + .065, y + .09, .095, .055, white);
    S(white, .052, x + .075, y - .125, x + .12, y - .07, x + .15, y + .03); P(flap, [x - .1, y - .24], [x + .015, y - .205], [x - .035, y - .145]);
    eye(x + .032, y - .012, .044, BROWN); B(x + .272, y + .032, .035, .027, INK); S(INK, .013, x + .245, y + .085, x + .19, y + .145, x + .115, y + .078);
  } },
  /* Border collie and husky mix: black and silver, white socks, one blue eye and one brown. */
  { id: 'ruby', thigh: '#3c404c', lie: [.127, 1.5, -.16], name: 'Ruby', lash: '#c3c9d6', head: [.225, -.16], size: 88, says: ['woof', 'arf', 'ruff'], leg: ['#4a4d59', '#4a4d59'], paw: '#fff', hips: [-.2, .1], gait: { beat: [0, H, H, 0], reach: .25, lift: .085, quick: 1.05, hop: .05, rock: 0 }, draw({ tilt, tail, B, P, S, plume, eye, layer, wag, nod, right, mood }) {
    const coat = '#383c47', silver = '#e4e8ef';
    tail(-.25, .02, () => { plume(coat, [-.25, .02], [-.53, .03], [-.39 + wag * .4, -.37], .068, .02); });
    B(-.05, .05, .29, .17, coat); B(.13, .05, .13, .15, coat); P(silver, [.12, .03], [.24, .03], [.215, .12], [.17, .175], [.135, .11]);
    S('#ff7a2f', .052, .025, -.1, .11, .1, .25, .01); layer();
    tilt(.2, -.17, .82); const x = .2, y = -.17 + nod; for (const k of [-1, 1]) { P(coat, [x + k * .045, y - .14], [x + k * .15, y - .265], [x + k * .185, y - .04]); P('#a9b0be', [x + k * .1, y - .15], [x + k * .142, y - .2], [x + k * .155, y - .11]); }
    B(x, y, .215, .19, coat); B(x + .103, y + .083, .148, .084, silver);
    B(x - .018, y - .113, .026, .015, silver, -.25); B(x + .126, y - .115, .022, .014, silver, .25);
    eye(x - .016, y - .042, .046, right ? BLUE : BROWN); eye(x + .128, y - .045, .041, right ? BROWN : BLUE);
    B(x + .196, y + .04, .038, .028, INK);
    const m = x + .026; if (mood === 'run') { B(m + .15, y + .137, .027, .037, '#ff7f8c'); S(silver, .03, m + .2, y + .087, m + .15, y + .118, m + .1, y + .087); S(INK, .013, m + .208, y + .097, m + .15, y + .14, m + .092, y + .097); }
    else if (mood === 'play') { B(m + .108, y + .132, .023, .034, '#ff7f8c', .3); S(silver, .03, m + .19, y + .09, m + .125, y + .122, m + .06, y + .066); S(INK, .013, m + .206, y + .102, m + .13, y + .143, m + .064, y + .088); }
    else { S(INK, .012, m + .16, y + .07, m + .158, y + .1); S(INK, .013, m + .158, y + .1, m + .128, y + .142, m + .098, y + .105); S(INK, .013, m + .158, y + .1, m + .184, y + .138, m + .21, y + .102); }
  } },
  { id: 'dachshund', lie: [.007, .9, -.24], name: 'Dachshund', head: [.36, -.03], size: 66, says: ['yap', 'pup'], leg: ['#c47a3f', '#c47a3f'], short: .11, hips: [-.31, .15], gait: { beat: [0, H, H / 2, H * 1.5], reach: .34, lift: .035, quick: 1.6, hop: .012, rock: .02 }, draw({ tilt, tail, B, S, eye, layer, wag, nod }) {
    const coat = '#8d4a28', tan = '#d18a4c';
    tail(-.38, .12, () => { S(coat, .055, -.38, .12, -.5, .06 + wag * .3, -.55, -.05 + wag * .4); });
    B(-.05, .155, .4, .135, coat); B(.21, .16, .13, .12, tan); S(coat, .23, .2, .12, .27, .02); S('#2fae7a', .05, .125, .045, .19, .135, .325, .14); B(.285, .172, .028, .028, '#ffd034'); layer();
    tilt(.31, -.05); const x = .31, y = -.05 + nod; B(x, y, .155, .145, coat); B(x + .14, y + .05, .125, .062, coat, .12); B(x + .13, y + .078, .115, .045, tan, .12); B(x + .045, y - .085, .025, .017, tan, -.15);
    eye(x + .045, y - .008, .042); B(x + .255, y + .055, .034, .028, INK); S('#5f2f1a', .014, x + .22, y + .088, x + .16, y + .145, x + .075, y + .068); B(x - .08, y + .035, .064, .112, '#5f2f1a', .18);
  } },
  { id: 'golden', thigh: '#efb457', lie: [.15, 1.1, -.24], joy: true, name: 'Golden retriever', head: [.28, -.15], size: 98, says: ['woof', 'arf', 'ruff'], leg: ['#e0a04a', '#e0a04a'], hips: [-.21, .12], gait: { beat: [0, .8, H, H + .8], reach: .34, lift: .06, quick: .8, hop: .05, rock: .045 }, draw({ tilt, tail, B, S, eye, cheek, layer, wag, nod }) {
    const coat = '#efb457', light = '#fbdc9f';
    tail(-.3, .02, () => { S(coat, .12, -.3, .02, -.44, .02 + wag * .3, -.54, -.1 + wag * .4); S(light, .06, -.36, .06, -.47, .05 + wag * .3, -.55, -.06 + wag * .4); });
    B(-.05, .035, .32, .175, coat, -.05); for (const i of [0, 1, 2, 3]) B(-.24 + i * .1, .165, .06, .045, light); B(-.05, .06, .3, .13, coat); B(.17, .07, .125, .16, light); S(coat, .22, .13, .02, .22, -.12); S('#ff6b57', .05, .09, -.06, .17, .015, .29, .02); B(.24, .06, .03, .03, '#fff');
    tilt(.25, -.18); const x = .25, y = -.18 + nod; B(x, y, .185, .17, coat); B(x + .12, y + .055, .125, .085, light);
    eye(x + .055, y - .027, .036); cheek(x + .025, y + .065); B(x + .225, y + .02, .036, .028, INK); S('#8a4f1c', .016, x + .205, y + .075, x + .15, y + .15, x + .075, y + .07); B(x - .115, y + .025, .068, .13, '#cf8431', .22);
  } },
  { id: 'maltese', lie: [.107, 1.1, -.24, -1.75], name: 'Maltese', head: [.23, -.15], size: 56, says: ['tiny', 'happy'], leg: ['#e3e7f1', '#e3e7f1'], short: .17, hips: [-.18, .1], gait: { beat: [0, H, H, 0], reach: .26, lift: .05, quick: 1.4, hop: .075, rock: 0 }, draw({ tilt, tail, B, P, S, eye, cheek, layer, wag, nod }) {
    const coat = '#ffffff', shade = '#dde2ee';
    tail(-.24, .02, () => { S(coat, .13, -.24, .02, -.38, -.16 + wag * .3, -.26, -.2 + wag * .3); }); B(-.03, .08, .29, .17, coat); for (const i of [-3, -2, -1, 0, 1, 2]) B(-.01 + i * .085, .215, .05, .06, shade); for (const i of [-3, -2, -1, 0, 1, 2]) B(-.01 + i * .085, .185, .055, .065, coat);
    B(.16, .08, .13, .16, coat); layer();
    tilt(.22, -.13); const x = .22, y = -.13 + nod; B(x + .01, y - .17, .05, .075, coat, -.25); B(x, y, .185, .17, coat); B(x + .11, y + .06, .1, .075, coat); 
    eye(x + .05, y - .015, .038); cheek(x + .02, y + .07); B(x + .165, y + .025, .034, .027, INK); B(x + .13, y + .088, .02, .025, '#a8455c'); B(x - .12, y + .06, .07, .15, shade, .18);
    P('#ff6fa0', [x + .01, y - .14], [x - .075, y - .19], [x - .065, y - .09]); P('#ff6fa0', [x + .01, y - .14], [x + .095, y - .19], [x + .085, y - .09]); B(x + .01, y - .14, .022, .022, '#e0487f');
  } },
];
/** The dog the player chose, or nothing while they take turns. */
export const dogChosen = () => DOGS.find(d => d.id === store.get('localStorage', 'pib-dog', null));
export const chooseDog = id => store.set('localStorage', 'pib-dog', id);
/** The dog on duty: the chosen one, or Ruby on a first visit and then the next one each new day. */
export function dogToday(seed) {
  const mine = dogChosen(); if (mine) return mine;
  const was = store.get('sessionStorage', 'pib-dog', null); if (was?.seed === seed && DOGS[was.i]) return DOGS[was.i];
  const i = was ? (was.i + 1) % DOGS.length : 1; store.set('sessionStorage', 'pib-dog', { seed, i }); return DOGS[i];
}
/** A round picture of the dog's face, `size` pixels across. */
export function dogFace(dog, size) {
  const k = document.createElement('canvas'), c = k.getContext('2d'), L = size * 3.4; k.width = k.height = size * 2; k.style.width = k.style.height = `${size}px`;
  c.beginPath(); c.arc(size, size, size, 0, TAU); c.clip(); c.fillStyle = '#a5dc8f'; c.fillRect(0, 0, size * 2, size * 2); c.translate(size - dog.head[0] * L, size - dog.head[1] * L); drawDog(c, { ...dog, open: 1, mood: 'run' }, .2, L, 0); return k;
}
export const TRICKS = ['jump', 'stand', 'spin', 'roll', 'sit'];
/** A trick from start (`k` = 0) to end (1), with the ground at y = 0. */
export function drawTrick(c, dog, trick, k, t, L) {
  const e = smooth(0, .2, k) * smooth(1, .8, k), tall = dog.short ?? .26, [back, front] = dog.hips, hip = .32 - tall, pose = { hind: 0, front: 0, tuck: 1, apart: 0, head: 0, tail: 0 };
  const about = (x, a) => { c.translate(L * x, L * hip); c.rotate(a); c.translate(-L * x, -L * hip); };
  let up = 0, face = 1; if (trick === 'jump') up = Math.abs(Math.sin(k * TAU)) * .5; if (trick === 'spin') { up = Math.abs(Math.sin(smooth(0, 1, k) * TAU * 2)) * .1; face = Math.cos(smooth(0, 1, k) * TAU * 2); }
  c.fillStyle = `rgba(13,55,66,${.16 - up * .16})`; oval(c, 0, 0, L * (.36 - up * .25), L * (.05 - up * .03)); c.save(); c.translate(0, -L * up);
  if (trick === 'jump') { const land = k > 0 && k < 1 ? smooth(.14, 0, up) * .13 : 0; c.scale(1 + land * .7, 1 - land); pose.hind = up * 1.5; pose.front = -up * 1.7; pose.head = -up * .3; }
  c.translate(0, -L * .36);
  if (trick === 'stand') { const a = e * .95; about(back, -a); pose.hind = a; pose.front = e * -.55; pose.apart = e * .2; pose.head = a * .75; pose.tail = a * .8; }
  if (trick === 'sit') { const span = front - back, drop = Math.min(.55, tall * (dog.thigh ? .62 : .7) / span), a = e * Math.asin(drop); about(front, -a); pose.hind = pose.front = a; pose.tuck = 1 - span * Math.sin(a) / (tall + .04); pose.sat = e; pose.head = a * .7 + Math.sin(t * 2.4) * .07 * e; pose.tail = a; }
  if (trick === 'roll') { const over = Math.cos(Math.PI * e); c.translate(0, L * (.36 - dog.lie[0]) * e); c.rotate((dog.lie[2] + Math.sin(t * 7) * .025) * e); c.scale(1, turned(over)); pose.hind = e * (.2 + Math.sin(t * 9) * .4); pose.front = e * (-.2 - Math.sin(t * 9 + 1) * .4); pose.apart = -e * Math.sin(t * 9) * .5; pose.tuck = 1 - e * .15; pose.head = e * dog.lie[1]; pose.tail = e * (dog.lie[3] ?? -1.1); }
  puffy(c, L, (p, layer) => shape(p, { ...dog, pose, mood: 'run' }, t, L, 0, face, 0, layer), { box: [-.8, -.7, .8, .6] }); c.restore();
}
/** `face` runs from -1 (left) to 1 (right), and `run` from standing to flat out. */
export function drawDog(c, dog, t, L, run, face = 1, step = 0) { puffy(c, L, (p, layer) => shape(p, dog, t, L, run, face, step, layer), { box: [-.7, -.58, .7, .45] }); }
const oval = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const turned = face => Math.abs(face) < .16 ? .16 * (Math.sign(face) || 1) : face;
/* Four legs, with the far pair a little higher up and in shade. Returns how far the head nods. */
function walk(c, dog, L, run, step, layer) {
  const { beat, reach, lift, quick, hop, rock } = dog.gait, pose = dog.pose, at = step * quick, tall = dog.short ?? .26, wide = .1;
  c.translate(0, -Math.abs(Math.cos(at)) * run * L * hop); c.rotate(Math.sin(at) * run * rock);
  for (const far of [1, 0]) {
    for (const front of [0, 1]) {
      const a = at + beat[front * 2 + far], down = (tall + .04 - far * .022 - Math.max(0, Math.cos(a)) * run * lift) * (!front && pose?.tuck || 1), bar = (y, h, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(-L * wide / 2, L * y, L * wide, L * h, L * Math.min(wide, h) * .45); c.fill(); };
      c.save(); c.translate(L * (dog.hips[front] + far * .085), L * (.32 - tall)); c.rotate(-Math.sin(a) * run * reach + (pose ? (front ? pose.front : pose.hind) + (far ? pose.apart : 0) : 0));
      bar(0, down, dog.leg[front]); if (far) bar(0, down, 'rgba(40,30,72,.34)'); if (dog.paw) bar(down - .075, .075, far ? '#b4afc2' : dog.paw); c.restore();
    }
    layer();
  }
  return Math.sin(at) * run * .015;
}
/* A sitting dog's folded hind legs: a round thigh with the paw flat on the ground in front of it. */
function haunch(c, dog, L) {
  const { sat, hind, tuck } = dog.pose, tall = dog.short ?? .26, down = (tall + .04) * tuck, k = Math.max(.72, tall / .26);
  c.save(); c.globalAlpha = smooth(.35, .9, sat); c.translate(L * dog.hips[0], L * (.32 - tall)); c.rotate(hind);
  const foot = (x, y, shade) => { for (const col of [dog.paw ?? dog.leg[0], shade]) { c.fillStyle = col; c.beginPath(); c.roundRect(L * x, L * (y - .068 * k), L * .23 * k, L * .068 * k, L * .034 * k); c.fill(); } };
  foot(.05 * k, down - .018, 'rgba(40,30,72,.3)'); foot(-.02 * k, down, 'transparent');
  const thigh = (x, col) => { c.fillStyle = col; oval(c, L * (x + .015) * k, L * (down - .115 * k), L * .135 * k, L * .098 * k, -.55); }; thigh(.009, 'rgba(30,22,60,.13)'); thigh(0, dog.thigh); c.restore();
}
/** How open the eyes are, from 0 to 1: a quick blink every few seconds. */
function lids(dog) {
  const at = (performance.now() / 1000 + dog.size) % 3.8, long = dog.joy ? 1.3 : .3, edge = .11;
  return at > long ? 1 : clamp(Math.max(edge - at, at - long + edge) / edge);
}
function shape(c, dog, t, L, run, face, step, layer) {
  const open = dog.open ?? lids(dog);
  const B = (x, y, rx, ry, col, rot = 0) => { c.fillStyle = col; oval(c, L * x, L * y, L * rx, L * ry, rot); };
  c.save(); c.scale(turned(face), 1); const nod = walk(c, dog, L, run, step, layer);
  const mood = dog.mood ?? (run > .3 ? 'run' : performance.now() / 1000 % 9 > 6 ? 'play' : 'rest');
  const pen = {
    B, layer, wag: Math.sin(t * 10) * .16, nod, mood, right: face > 0,
    tail(x, y, paint) { c.save(); c.translate(L * x, L * y); c.rotate(dog.pose?.tail ?? 0); c.translate(-L * x, -L * y); paint(); c.restore(); },
    /* Turns everything drawn after it, which is the head, about the neck; `k` makes it smaller. */
    tilt(x, y, k = 1) { c.translate(L * (x - .05), L * (y + .12)); c.rotate(dog.pose?.head ?? 0); c.scale(k, k); c.translate(-L * (x - .05), -L * (y + .12)); },
    P: (col, ...pts) => { c.fillStyle = c.strokeStyle = col; c.lineWidth = L * .03; c.lineJoin = 'round'; c.beginPath(); for (const [x, y] of pts) c.lineTo(L * x, L * y); c.closePath(); c.fill(); c.stroke(); },
    S: (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = L * w; c.lineCap = 'round'; c.beginPath(); c.moveTo(L * p[0], L * p[1]); if (p.length > 4) c.quadraticCurveTo(L * p[2], L * p[3], L * p[4], L * p[5]); else c.lineTo(L * p[2], L * p[3]); c.stroke(); },
    /* A tail like a brush: it follows the curve a, b, c to a point, with tufts along its lower edge. */
    plume(col, [ax, ay], [bx, by], [cx, cy], size, tuft, end) {
      const part = (from, col) => {
        const low = [], high = []; for (let i = Math.round(from * 40); i <= 40; i++) {
          const k = i / 40, u = 1 - k, dx = 2 * u * (bx - ax) + 2 * k * (cx - bx), dy = 2 * u * (by - ay) + 2 * k * (cy - by), d = Math.hypot(dx, dy), x = u * u * ax + 2 * u * k * bx + k * k * cx, y = u * u * ay + 2 * u * k * by + k * k * cy;
          const wide = size * Math.sin(H * (.22 + .78 * k)), out = wide + (k > .3 && k < .96 ? (k * 4.5 % 1) * tuft : 0); low.push([x + dy / d * out, y - dx / d * out]); high.unshift([x - dy / d * wide, y + dx / d * wide]);
        }
        this.P(col, ...low, ...high);
      };
      part(0, col); if (end) part(.7, end);
    },
    eye(x, y, r, iris) {
      if (open < .2) { const up = dog.joy ? -1 : .7; this.S(dog.lash ?? INK, .018, x - r, y - up * r * .2, x, y + up * r * 1.3, x + r, y - up * r * .2); return; }
      const tall = r * 1.12 * open; if (iris) { B(x, y, r, tall, iris); B(x, y, r * .63, tall * .67, INK); } else B(x, y, r, tall, INK); B(x + r * .3, y - tall * .34, r * .3, r * .3 * open, '#fff');
    },
    cheek: (x, y) => B(x, y, .034, .022, 'rgba(255,120,130,.5)'),
  };
  pen.eye = pen.eye.bind(pen); pen.plume = pen.plume.bind(pen); c.save(); dog.draw(pen); c.restore();
  if (dog.pose?.sat && dog.thigh) haunch(c, dog, L);
  c.restore();
}
