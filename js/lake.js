import { stage, clamp, lerp, angleTo, smooth, TAU, sound, book, calm, signal } from './core.js';
import { FISH, TIERS, ANGLERS, starDot, drawFish, heading, upright, drawBeast, cm, snore } from './creatures.js';
import { buzz, iphone } from './haptics.js';
import { drawInside, drawFront, nextBoat } from './boats.js';
import { habit, follow, stop } from './habits.js';
import { showCard, showNew, hideCard } from './card.js';
import { buildPicker, facePicture } from './picker.js';
import { startCount, unlocked, progress, earn } from './unlocks.js';
import { store } from './math.js';

const HULL = 0.8,
  boat = { x: 0, y: 0, kind: nextBoat() },
  dock = { x: 0, y: 0 },
  float = { x: 0, y: 0, still: 0, bob: 0, t: 0, from: null };
let fish = [],
  pads = [],
  mode = 'idle',
  guest = null,
  pulled = 0,
  bite = 0,
  caught = null,
  met = 0,
  reach = 0,
  spot = null,
  shown = 0,
  beat = 0,
  side = 1,
  face = 1,
  last = null,
  yaw = -Math.PI / 2,
  tug = 0,
  thrum = 0,
  grip = { x: 0, y: 0 },
  angler = ANGLERS[0],
  news = [],
  showAngler,
  dive = 0,
  bits = [];

/** How far down fish may swim and lines may land, clear of the caption. */
const deepest = w => Math.min(w.floor - 12, w.H - 78 / w.scale);
const crowd = w => (w.small ? 8 : w.H * w.scale < 520 ? 7 : 11);
const inLake = (w, x, y) => w.landAt(x, y) < -0.09 && Math.hypot((x - boat.x) / 104, (y - boat.y + 14) / 72) > 1;
function pickSpecies(w) {
  const out = FISH.filter(
    f => !f.visits && (!f.when || f.when.includes(w.day.time)) && (!f.weather || f.weather.includes(w.day.weather)),
  );
  const special = out.filter(f => (f.when || f.weather) && !fish.some(o => o.sp === f));
  if (special.length && Math.random() < 0.25) return special[Math.floor(Math.random() * special.length)];
  const fresh = out.filter(f => f !== last && !fish.some(o => o.sp === f)),
    list = fresh.length ? fresh : out,
    share = Object.entries(TIERS)
      .map(([tier, [, n]]) => [list.filter(f => f.tier === tier), n])
      .filter(([kinds]) => kinds.length);
  let at = Math.random() * share.reduce((sum, [, n]) => sum + n, 0);
  const [kinds] = share.find(([, n]) => (at -= n) < 0) ?? share[0];
  return kinds[Math.floor(Math.random() * kinds.length)];
}
function newFish(w, sp = pickSpecies(w)) {
  const size = lerp(...sp.size, Math.random() ** 1.6),
    at = w.spot(
      -1,
      -0.25,
      (x, y) => y < deepest(w) - 60 && offBoat(x, y, 120) > 1.1 && fish.every(o => Math.hypot(o.x - x, o.y - y) > 60 + o.L * 0.5),
    );
  return {
    sp,
    size,
    L: Math.min(18 + size * 1.7, 28 + size * 1.02, w.small ? 115 : 185),
    x: at.x,
    y: at.y,
    a: Math.random() * TAU,
    v: 20,
    turn: 0,
    lean: 1,
    spin: 0,
    px: 0,
    py: 0,
    wary: 0,
    t: Math.random() * 20,
    fade: 0,
    sunk: 0,
  };
}
const nose = g => ({ x: g.x + Math.cos(g.a) * g.L * 0.47, y: g.y + Math.sin(g.a) * g.L * 0.47 });
/** The heading closest to `want` with no pad, fish, shore or boat ahead. */
function clearWay(w, f, want) {
  const depth = w.landAt(f.x, f.y),
    open = a =>
      [0.4, 1].every(k => {
        const far = k * (60 + f.L * 0.5),
          x = f.x + Math.cos(a) * far,
          y = f.y + Math.sin(a) * far,
          land = w.landAt(x, y);
        if (x < 0 || y < 0 || x > w.W || y > deepest(w) - f.L * 0.3 || (land > -0.14 && land > depth - 0.03 * k)) return false;
        if (offBoat(x, y, f.L) < Math.min(1.12, offBoat(f.x, f.y, f.L))) return false;
        const past = (p, room) => {
          const d = Math.hypot(x - p.x, y - p.y);
          return d > room || d > Math.hypot(f.x - p.x, f.y - p.y) + far * 0.4;
        };
        return pads.every(p => past(p, f.L * 0.42 + p.r + 6)) && fish.every(p => p === f || past(p, (f.L + p.L) * 0.45));
      });
  if (open(want)) {
    f.lean = f.turn < 0 ? -1 : 1;
    return want;
  }
  const lean = f.lean;
  for (const o of [0.4, 0.8, 1.2, 1.7, 2.3, 3]) for (const s of [lean, -lean]) if (open(want + o * s)) return want + o * s;
  return Math.atan2(w.H / 2 - f.y, w.W / 2 - f.x);
}
/** How far out a fish this long is from the boat and the bear in it: under 1 means they would touch. */
const offBoat = (x, y, L) => Math.hypot((x - boat.x) / (86 + L * 0.5), (y - boat.y + 24) / (72 + L * 0.42));
/** The heading towards a goal, by way of whichever side of the boat is nearer if the boat is between them. */
function roundBoat(f, goal) {
  const direct = Math.atan2(goal.y - f.y, goal.x - f.x),
    far = Math.hypot(goal.x - f.x, goal.y - f.y);
  let hit = false;
  for (let d = 0; d < far - f.L * 0.5; d += 14)
    if (offBoat(f.x + Math.cos(direct) * d, f.y + Math.sin(direct) * d, f.L) < 0.97) {
      hit = true;
      break;
    }
  if (!hit) return direct;
  const out = Math.atan2(f.y - boat.y + 24, f.x - boat.x),
    side = Math.sign(angleTo(out, Math.atan2(goal.y - boat.y + 24, goal.x - boat.x))) || 1;
  return out + side * (offBoat(f.x, f.y, f.L) < 1.15 ? 1.45 : 2);
}
/** Throws up water, bubbles or stars. */
function burst(x, y, n, kind, power = 1) {
  if (calm) return;
  for (let i = 0; i < n && bits.length < 160; i++) {
    const a = Math.random() * TAU,
      v = (0.35 + Math.random() * 0.65) * power;
    bits.push({
      x: x + Math.cos(a) * 9,
      y: y + Math.sin(a) * 6,
      kind,
      t: 0,
      spin: Math.random() * 6,
      vx: Math.cos(a) * v * (kind === 'bubble' || kind === 'ink' ? 26 : 120),
      vy:
        kind === 'ink'
          ? Math.sin(a) * v * 20
          : kind === 'bubble'
            ? -18 - v * 26
            : Math.sin(a) * v * 60 - v * (kind === 'star' ? 190 : 230),
      life: kind === 'ink' ? 1.6 + Math.random() : kind === 'bubble' ? 0.7 + Math.random() * 0.5 : kind === 'star' ? 0.9 : 0.6,
      r: kind === 'ink' ? 9 + Math.random() * 10 : kind === 'star' ? 7 + Math.random() * 5 : 2.4 + Math.random() * 3.4,
      col: kind === 'star' ? ['#ffe27a', '#fff', '#ff9cc0'][i % 3] : kind === 'ink' ? 'rgba(62,45,120,.55)' : '#e8f9ff',
    });
  }
}
/** Every few minutes, if you are lucky, the golden fish or the mystery one swims through for three quarters of a minute. */
const VISITORS = FISH.filter(f => f.visits),
  until = {};
const waitFor = sp => void (until[sp.id] = lerp(...sp.visits, Math.random()));
/** Their waits carry on from the last visit in this tab, or a new day or a look at the hill would start them again. */
function resumeWaits() {
  const left = store.get('sessionStorage', 'pib-waits', {});
  for (const sp of VISITORS)
    if (left[sp.id] >= 0) until[sp.id] = clamp(left[sp.id], 5, sp.visits[1]);
    else waitFor(sp);
}
let kept = 0;
function visit(w, dt) {
  if ((kept -= dt) < 0) {
    kept = 2;
    store.set('sessionStorage', 'pib-waits', until);
  }
  for (const sp of VISITORS) {
    const f = fish.find(o => o.sp === sp);
    if (f) {
      if (f !== guest && (f.stay -= dt) < 0) {
        f.bye = true;
        f.wary = 9;
      }
      if (f.bye && f.fade <= 0) fish.splice(fish.indexOf(f), 1);
    } else if (mode !== 'show' && (until[sp.id] -= dt) < 0) {
      waitFor(sp);
      const g = newFish(w, sp);
      g.stay = 45;
      fish.push(g);
      w.splash(g.x, g.y, 40);
      if (mode === 'idle') {
        sound.fx('arrive');
        w.hint(sp.golden ? 'Something golden just swam in!' : 'Who is that?');
      }
    }
  }
}
const drop = () => {
  if (guest) {
    guest.near = false;
    guest.swell = 1;
    guest.dozing = false;
    guest.wary = 4;
    guest.v = 90;
  }
  guest = null;
  pulled = 0;
  mode = 'wait';
  float.still = 0;
  dive = 0;
};
/** Where the line would land after holding this long: out from the boat towards the pointer, stopping there or at the shore. */
function aim(w) {
  const P = w.pointer,
    dx = P.x - boat.x,
    dy = P.y - boat.y + 14,
    l = Math.hypot(dx, dy) || 1;
  let best = null;
  for (let r = 70; r <= Math.max(140, Math.min(reach, l)); r += 6) {
    const x = boat.x + (dx / l) * r,
      y = boat.y - 14 + (dy / l) * r;
    if (x < 20 || y < 20 || x > w.W - 20 || y > deepest(w) - 22) break;
    if (inLake(w, x, y)) best = { x, y };
    else if (best) break;
  }
  return best;
}
const sit = id => {
  angler = ANGLERS.find(a => a.id === id && unlocked(a)) ?? ANGLERS[0];
  store.set('localStorage', 'pib-angler', angler.id);
};
/** The golden fish, small, on the badge of whoever it unlocks, with a count if one is not enough. */
function goldBadge(who) {
  const k = document.createElement('canvas'),
    c = k.getContext('2d');
  k.width = 64;
  k.height = 36;
  k.style.width = who.need > 1 ? '24px' : '32px';
  c.translate(32, 18);
  drawFish(
    c,
    FISH.find(f => f.golden),
    0,
    52,
  );
  return who.need > 1 ? [k, `${progress(who)} / ${who.need}`] : [k];
}
function faceOf(who, small) {
  const size = small ? 38 : 54;
  return facePicture(size, '#8fdcf5', size * 2.15, [0.02, -0.21], c => drawBeast(c, who, 0.2, size * 2.15), !unlocked(who));
}
const buildAnglerPicker = w =>
  buildPicker(document.getElementById('controls'), signal(), {
    id: 'anglers',
    title: 'Change who fishes',
    group: 'Who fishes',
    items: ANGLERS.map(a => [a.id, a.name]),
    chosen: angler.id,
    picture: (id, small) =>
      faceOf(
        ANGLERS.find(a => a.id === id),
        small,
      ),
    locked(id) {
      const who = ANGLERS.find(a => a.id === id);
      if (unlocked(who)) return null;
      const golden = who.by === 'golden';
      if (golden && who.need === 1) return { badge: goldBadge(who), words: 'Catch the golden fish to meet this one.' };
      return {
        badge: golden ? goldBadge(who) : [`${progress(who)} / ${who.need}`],
        words: `Catch ${who.need} ${golden ? 'golden fish' : 'fish'} to meet this one. You have ${progress(who)}.`,
      };
    },
    tell: words => w.hint(words),
    pick(id) {
      sit(id);
      w.hint(`The ${angler.name.toLowerCase()} takes the rod.`);
      return id;
    },
  });
/** Closes the card, but first shows anybody this catch unlocked. */
function putBack(w) {
  beat = 0;
  const who = news.shift();
  if (!who) return next(w);
  shown = w.t;
  sound.fx('catch', true);
  showNew(who, {
    why:
      who.by === 'golden' && who.need === 1
        ? 'catching the golden fish'
        : `catching ${who.need} ${who.by === 'golden' ? 'golden fish' : 'fish'}`,
    paint(c, t) {
      c.translate(0, 62);
      c.rotate(Math.sin(t * 0.8) * 0.03);
      c.scale(1.72, 1.72);
      drawInside(c, boat.kind);
      c.save();
      c.translate(-4, -37);
      drawBeast(c, who, t, 132, { happy: t % 4 > 3 });
      c.restore();
      drawFront(c, boat.kind);
    },
    play(id) {
      sit(id);
      showAngler(id);
    },
    done: () => putBack(w),
  });
}
/** The catch goes in the book, and somebody new swims in from the far side. */
function next(w) {
  if (!caught) return;
  const { again } = caught;
  caught = null;
  hideCard();
  mode = 'idle';
  met++;
  if (fish.length < crowd(w)) {
    const f = newFish(w);
    fish.push(f);
    w.splash(f.x, f.y, 34);
    w.splash(f.x, f.y, 18);
    sound.fx('arrive');
    if (!again) w.hint(met === 1 ? 'Someone new just swam in. Hold to cast again.' : `${f.sp.name} just swam in.`);
  } else if (!again) w.hint('Hold to cast again.');
  document.getElementById('play').focus({ preventScroll: true });
}
/** How many have ever been caught, from the book. */
function tally(pop) {
  const all = book.all(),
    el = document.querySelector('#caught b');
  el.textContent = FISH.reduce((n, f) => n + (all[f.id]?.n ?? 0), 0);
  if (pop && !calm)
    el.animate([{ scale: 1 }, { scale: 1.45 }, { scale: 1 }], { duration: 420, easing: 'cubic-bezier(.2, .8, .2, 1)' });
}

/** What happens at each step of a catch, frame by frame: aim, fly, wait, bite, reel, land. */
function aiming(w, dt) {
  const was = reach;
  reach = Math.min(reach + dt * 430, Math.hypot(w.W, w.H));
  spot = aim(w);
  if (Math.floor(was / 70) < Math.floor(reach / 70) && reach < 900) sound.fx('payout', Math.floor(reach / 110));
}
function flying(w, dt) {
  float.t = Math.min(1, float.t + dt / 0.42);
  float.x = lerp(float.from.x, spot.x, float.t);
  float.y = lerp(float.from.y, spot.y, float.t);
  if (float.t === 1) {
    mode = 'wait';
    float.still = 0;
    w.splash(float.x, float.y, 30);
    burst(float.x, float.y, 9, 'drop', 0.8);
    sound.fx('splash', 1);
    for (const f of fish) if (Math.hypot(f.x - float.x, f.y - float.y) < 340) f.gaze = 1.3;
    w.hint(iphone ? 'Wiggle a finger on the float to feel the bite.' : "Now wait. Little nibbles don't count.");
  }
}
function waiting(w, dt) {
  float.still += dt;
  if (!guest && float.still > 0.35)
    guest =
      fish
        .filter(f => f.wary <= 0 && !f.look?.z && Math.hypot(f.x - float.x, f.y - float.y) < (float.still > 2.5 ? 1e4 : 300))
        .sort((a, b) => Math.hypot(a.x - float.x, a.y - float.y) - Math.hypot(b.x - float.x, b.y - float.y))[0] ?? null;
  if (
    guest &&
    !guest.near &&
    float.still > 0.3 &&
    Math.hypot(guest.x - float.x, guest.y - float.y) < guest.L * 0.5 + 11 &&
    Math.abs(angleTo(guest.a, Math.atan2(float.y - guest.y, float.x - guest.x))) < 0.35
  ) {
    guest.near = true;
    guest.nibbles = Math.random() < 0.25 ? 0 : Math.random() < 0.65 ? 1 : 2;
    guest.next = 0.25;
  }
  if (guest?.near && (guest.next -= dt) < 0 && guest.nibbles-- > 0) {
    guest.next = 0.55 + Math.random() * 0.5;
    float.bob = 1;
    w.splash(float.x, float.y, 17);
    burst(float.x, float.y, 3, 'bubble');
    sound.fx('nibble');
  } else if (guest?.near && guest.next < 0) {
    guest.near = false;
    mode = 'bite';
    bite = 2.6;
    burst(float.x, float.y, 12, 'drop');
    burst(float.x, float.y, 7, 'bubble');
    sound.fx('bite');
    w.splash(float.x, float.y, 28);
    w.hint(
      w.pointer.keys
        ? 'A bite! Hold space to reel it in.'
        : iphone && w.pointer.down
          ? 'A bite! Slide your finger to reel it in.'
          : 'A bite! Hold to reel it in.',
    );
  }
}
function strike(w) {
  mode = 'reel';
  pulled = 0;
  guest.hx = undefined;
  burst(float.x, float.y, 18, 'drop', 1.25);
  burst(float.x, float.y, 7, 'star', 0.9);
  w.splash(float.x, float.y, 58);
  sound.fx('strike');
  thrum = 0.28;
  w.splash(float.x, float.y, 34);
  w.hint(iphone ? 'Keep holding. Wiggle your finger to feel it fight.' : 'Keep holding.');
}
function biting(w, dt) {
  const was = bite,
    P = w.pointer;
  bite -= dt;
  // Lifting a finger would cut an iPhone's ticks short, so one already on the float reels by sliding. The bite is felt for a moment first.
  if (!P.down || bite > 2) grip = { x: P.x, y: P.y };
  else if (iphone && Math.hypot(P.x - grip.x, P.y - grip.y) > 20 / w.scale) return strike(w);
  dive = Math.min(1, dive + dt * 5);
  if (Math.floor(was * 3.4) > Math.floor(bite * 3.4)) {
    buzz('tremble');
    w.splash(float.x, float.y, 26);
    burst(float.x, float.y, 2, 'bubble');
  }
  guest.a += angleTo(guest.a, Math.atan2(float.y - guest.y, float.x - guest.x)) * Math.min(1, dt * 10);
  const back = guest.L * 0.47 + 3 + Math.sin(w.t * 16) * 4,
    k = Math.min(1, dt * 12);
  guest.x = lerp(guest.x, float.x - Math.cos(guest.a) * back, k);
  guest.y = lerp(guest.y, float.y - Math.sin(guest.a) * back, k);
  guest.v = 90;
  if (bite < 0) {
    drop();
    sound.fx('miss');
    w.hint('It wandered off. Hold when you see the !');
  }
}
function reeling(w, dt) {
  const P = w.pointer;
  const way = guest.sp.hooked,
    asleep = way === 'doze' && pulled > 0.35,
    before = pulled;
  if (asleep && !guest.dozing) {
    guest.dozing = true;
    w.hint(`${guest.sp.name} has nodded off.`);
  }
  if (way === 'hiccup' && P.down && pulled < 0.85 && (guest.hic = (guest.hic ?? 0.4) - dt) < 0) {
    guest.hic = 0.5;
    guest.jolt = 1;
    pulled = Math.max(0, pulled - 0.1);
    w.splash(guest.x, guest.y, 30);
    burst(guest.x, guest.y, 5, 'bubble');
    sound.fx('nibble');
    w.hint('Hic!');
  }
  guest.jolt = Math.max(0, (guest.jolt ?? 0) - dt * 4);
  if (way === 'swell') {
    guest.swell = 1 + 0.4 * smooth(0, 0.8, pulled);
    if (before === 0) w.hint("It's holding its breath.");
  }
  if (way === 'tow' && before === 0) w.hint("It's towing you!");
  pulled = P.down ? pulled + (dt * (asleep ? 1.5 : 1)) / clamp(0.9 + guest.size / 80, 1, 2.6) : Math.max(0, pulled - dt * 0.1);
  tug = lerp(tug, P.down ? 1 : 0, dt * 8);
  // The line thrums in the hand: in bursts, as the fish thrashes, and quicker and harder the nearer it gets.
  if (P.down && (thrum -= dt) < 0 && Math.sin(w.t * 9) > -0.6) {
    thrum = lerp(0.13, 0.055, pulled);
    buzz('pull', Math.round(lerp(15, 28, pulled)));
  }
  if (Math.floor(before * 8) < Math.floor(pulled * 8)) {
    sound.fx('reel', Math.floor(pulled * 8));
    burst(guest.x, guest.y, 3, 'bubble');
  }
  if (guest.hx === undefined) {
    guest.hx = guest.x;
    guest.hy = guest.y;
    const a = Math.atan2(guest.y - boat.y + 14, guest.x - boat.x);
    guest.tx = clamp(boat.x + Math.cos(a) * (97 + guest.L * 0.5), 20, w.W - 20);
    guest.ty = boat.y - 14 + Math.sin(a) * ((a < 0 ? 112 : 70) + guest.L * 0.5);
  }
  const k = smooth(0, 1, pulled) * 0.9,
    wig = asleep ? 0 : Math.sin(w.t * 9) * 12 * (1 - pulled);
  guest.x = lerp(guest.hx, guest.tx, k) + wig;
  guest.y = lerp(guest.hy, guest.ty, k) - guest.jolt * 16;
  if (way === 'tow') {
    const dx = guest.hx - guest.tx,
      dy = guest.hy - guest.ty,
      far = Math.hypot(dx, dy) || 1,
      pull = Math.min(75, far * 0.5) * Math.sin(pulled * Math.PI);
    boat.x = lerp(boat.x, dock.x + (dx / far) * pull, Math.min(1, dt * 4));
    boat.y = lerp(boat.y, dock.y + (dy / far) * pull * 0.6, Math.min(1, dt * 4));
    if (Math.random() < dt * 5) w.splash(boat.x, boat.y + 14, 40);
  }
  guest.a +=
    angleTo(guest.a, Math.atan2(guest.hy - boat.y, guest.hx - boat.x) + Math.PI + (asleep ? 0 : Math.sin(w.t * 9) * 0.3)) *
    Math.min(1, dt * 9);
  guest.v = asleep ? 20 : 120;
  const n = nose(guest);
  float.x = n.x;
  float.y = n.y;
  if (!P.down && pulled > 0.02) w.hint("Hold to keep pulling. It won't get away.");
  if (pulled >= 1) {
    mode = 'land';
    guest.up = 0;
    guest.hx = guest.x;
    guest.hy = guest.y;
    w.splash(guest.x, guest.y, 70);
    burst(guest.x, guest.y, 26, 'drop', 1.5);
    sound.fx('leap');
  }
}
function landing(w, dt) {
  const g = guest;
  g.up = Math.min(1, g.up + dt / 0.55);
  g.swell = lerp(g.swell ?? 1, 1, Math.min(1, dt * 6));
  g.x = lerp(g.hx, boat.x, g.up);
  g.y = lerp(g.hy, boat.y - 50, g.up) - Math.sin(g.up * Math.PI) * 120;
  g.a += dt * 9 * (g.hx < boat.x ? 1 : -1);
  const n = nose(g);
  float.x = n.x;
  float.y = n.y;
  if (Math.random() < dt * 40) burst(g.x, g.y, 1, 'drop', 0.5);
  if (g.up === 1) {
    guest = null;
    mode = 'show';
    pulled = 0;
    burst(boat.x, boat.y - 58, g.sp.golden ? 44 : 16, 'star', g.sp.golden ? 2 : 1.5);
    fish.splice(fish.indexOf(g), 1);
    caught = g;
    last = g.sp;
    shown = w.t;
    const fresh = book.add(g.sp.id, Math.round(g.size));
    sound.fx(g.sp.golden ? 'golden' : 'catch', fresh);
    tally(true);
    news = earn('fish', ANGLERS);
    if (g.sp.golden) news.push(...earn('golden', ANGLERS));
    g.again = !fresh && !g.sp.golden;
    if (!g.again) {
      showCard(g.sp, { fresh, size: cm(g.size), action: 'Keep fishing', done: () => putBack(w) });
      w.hint('');
    } else {
      beat = 0.9;
      w.hint(`${g.sp.name} again, ${cm(g.size)}. Hold to cast again.`);
    }
  }
}
/** The bear, and the rod, turn towards whatever matters most. */
function lookAbout(w, dt) {
  const P = w.pointer;
  const look =
    mode === 'idle' || mode === 'aim'
      ? P.seen
        ? P
        : { x: boat.x + 80, y: boat.y - 160 }
      : mode === 'show'
        ? { x: boat.x + side * 80, y: boat.y - 160 }
        : float;
  yaw += angleTo(yaw, Math.atan2(look.y - boat.y, look.x - boat.x)) * Math.min(1, dt * 9);
  if (Math.abs(look.x - boat.x) > 14) side = Math.sign(look.x - boat.x);
  face = lerp(face, side, Math.min(1, dt * 12));
}
function moveBits(dt) {
  for (const b of bits) {
    b.t += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += (b.kind === 'bubble' || b.kind === 'ink' ? 0 : b.kind === 'star' ? 300 : 620) * dt;
  }
  bits = bits.filter(b => b.t < b.life);
}
/** Where a fish means to go, and how fast. */
function steer(w, f, dt) {
  let want = f.a,
    speed = 24 * f.sp.pace + 8;
  if (f === guest) {
    const dx = float.x - f.x,
      dy = float.y - f.y,
      d = Math.hypot(dx, dy) - f.L * 0.5;
    want = roundBoat(f, float);
    speed = d < 7 ? 0 : clamp(d * 2, 25, 170) * clamp(Math.cos(angleTo(f.a, want)), 0.12, 1);
  } else {
    f.turn = (f.turn + (Math.random() - 0.5) * dt * 3) * (1 - dt * 0.9);
    want = f.a + f.turn - (f.sp.top ? 0 : Math.sin(f.a * 2) * 0.3);
    if (f.gaze > 0) {
      f.gaze -= dt;
      f.turn = 0;
      want = Math.atan2(float.y - f.y, float.x - f.x);
      speed *= 0.35;
    }
    if (f.fright > 0) {
      f.fright -= dt;
      want = f.flee;
      speed = 170;
    }
    if (f.sp.backward) speed *= 0.3 + 2.6 * Math.max(0, Math.sin(f.t * 2.4)) ** 3;
    if (f.sp.jerk) speed *= Math.sin(f.t * 5) > 0.3 ? 2.4 : 0.3;
    want = clearWay(w, f, want);
  }
  return { want, speed };
}
/** How the pads, the other fish, the caption and the boat push a fish aside. */
function shove(w, f) {
  let bend = 0,
    px = 0,
    py = 0;
  if (f !== guest)
    for (const p of pads) {
      const dx = f.x - p.x,
        dy = f.y - p.y,
        d = Math.hypot(dx, dy) || 1,
        room = f.L * 0.42 + p.r;
      if (d < room) {
        const k = Math.min(1, (room - d) / 12) * 40;
        px += (dx / d) * k;
        py += (dy / d) * k;
      }
    }
  if (f !== guest)
    for (const o of fish)
      if (o !== f) {
        const dx = f.x - o.x,
          dy = f.y - o.y,
          d = Math.hypot(dx, dy) || 1,
          room = (f.L + o.L) * 0.5 + 8;
        if (d < room) {
          const k = Math.min(1, (room - d) / 30);
          px += (dx / d) * k * 46;
          py += (dy / d) * k * 46;
          bend += clamp(angleTo(f.a, Math.atan2(dy, dx)), -1, 1) * k * 1.4;
        }
      }
  const under = f.y + f.L * 0.3 - deepest(w);
  if (under > 0) py -= 40 + Math.min(80, under * 3);
  const near = offBoat(f.x, f.y, f.L);
  if (near < 1) {
    const dx = f.x - boat.x,
      dy = f.y - boat.y + 24,
      d = Math.hypot(dx, dy) || 1,
      k = Math.min(1, (1 - near) * 8) * 130;
    px += (dx / d) * k;
    py += (dy / d) * k;
  }
  return { bend, px, py };
}
/** What a habit may know about the lake, and do to it. */
const lakeFor = w => ({
  w,
  fish,
  pads: pads.filter(p => !p.dry),
  guest,
  upright,
  open: (x, y, L) => inLake(w, x, y) && w.landAt(x, y) < -0.16 && y < deepest(w) - L * 0.5 && offBoat(x, y, L) > 1.05,
  splash(f, k) {
    w.splash(f.x, f.y, 34 * k);
    burst(f.x, f.y, 9 * k, 'drop', 0.8 * k);
  },
  bubble: (f, n, s = 0) => burst(f.x + Math.cos(f.a) * f.L * s, f.y + Math.sin(f.a) * f.L * s, n, 'bubble'),
  ink: f => burst(f.x, f.y, 14, 'ink'),
});
function swim(w, f, dt, lake) {
  f.t += dt;
  f.sunk = lerp(f.sunk, f === guest && (mode === 'bite' || mode === 'reel') ? 1 : 0, Math.min(1, dt * 6));
  const busy = habit(f, dt, lake);
  if ((mode !== 'land' || f !== guest) && !busy?.turn) upright(f, dt);
  if (f.sp.backward) f.back = lerp(f.back ?? 1, f === guest ? 0 : 1, Math.min(1, dt * 7));
  if (f.sp.school) follow(f, dt, lake);
  f.dozing = f === guest ? f.dozing : busy?.asleep;
  f.wary -= dt;
  f.fade = clamp(f.fade + dt * (f.bye ? -0.7 : 0.7));
  if (f === guest && mode !== 'wait') {
    f.spin = f.px = f.py = 0;
    return;
  }
  if (busy?.air) {
    f.x += Math.cos(f.a) * busy.speed * dt;
    f.y += Math.sin(f.a) * busy.speed * dt;
    f.v = 60;
    return;
  }
  const { want, speed } = { ...steer(w, f, dt), ...busy };
  f.v = lerp(f.v, speed, Math.min(1, dt * (busy || f.fright > 0 ? 6 : 2.4)));
  let { bend, px, py } = shove(w, f);
  let vx = Math.cos(f.a) * f.v,
    vy = Math.sin(f.a) * f.v;
  const edge = -0.06 - f.L / 800,
    probes = [
      [0, edge],
      [0.5, -0.09],
      [-0.55, -0.09],
    ].map(([s, lim]) => {
      const x = f.x + Math.cos(f.a) * f.L * s,
        y = f.y + Math.sin(f.a) * f.L * s;
      return { x, y, k: smooth(lim - 0.07, lim + 0.03, w.landAt(x, y)) };
    });
  if (f !== guest)
    for (const { x, y, k } of probes)
      if (k) {
        const [gx, gy] = w.uphill(x, y),
          into = Math.max(0, vx * gx + vy * gy) * k;
        vx -= gx * into;
        vy -= gy * into;
        px -= gx * k * 34;
        py -= gy * k * 34;
      }
  /* Shoves and turns ease in, or a big fish in a tight spot shivers between them. */
  f.px = lerp(f.px, px, Math.min(1, dt * 5));
  f.py = lerp(f.py, py, Math.min(1, dt * 5));
  f.x = clamp(f.x + (vx + f.px) * dt, 4, w.W - 4);
  f.y = clamp(f.y + (vy + f.py) * dt, 4, w.H - 4);
  f.spin = lerp(
    f.spin,
    clamp(angleTo(f.a, want), -1, 1) * (f === guest ? 6 : f.gaze > 0 ? 4 : 2.2) + bend,
    Math.min(1, dt * (f === guest ? 14 : 4)),
  );
  if (busy?.turn) {
    f.spin = 0;
    f.a += busy.turn * dt;
  } else f.a += f.spin * dt;
}

const shade = f => (f.sp.tier === 'mystery' ? '#0d1038' : undefined);
function drawSwimmer(w, f) {
  if (f === guest && mode === 'land') return;
  const c = w.ctx;
  const { z = 0, tilt = 0, size = 1, flair = 0 } = f.look ?? {};
  if (f.pals && f.fade * (1 - f.sunk) > 0.02)
    for (const p of f.pals) {
      c.save();
      c.globalAlpha = f.fade * (1 - f.sunk) * 0.95;
      c.translate(p.x, p.y);
      const roll = heading(c, p);
      drawFish(c, p.sp, p.t, f.L * 0.8, { roll, plain: true, shadow: { x: 2, y: 5, col: '#10206e', alpha: f.fade * 0.2 } });
      c.restore();
    }
  const deep = smooth(-0.15, -0.8, w.landAt(f.x, f.y)),
    effort = 0.6 + f.v / 110;
  c.save();
  c.globalAlpha = f.fade * (1 - deep * 0.16) * (1 - f.sunk * 0.25);
  c.translate(f.x, f.y - z);
  const roll = heading(c, f);
  c.rotate(tilt * (Math.cos(f.a) < 0 ? -1 : 1));
  drawFish(c, f.sp, f.t, f.L * (1 - f.sunk * 0.08) * (f.swell ?? 1) * size, {
    effort,
    roll,
    flair,
    dark: shade(f),
    shadow: { x: 2, y: 5 + f.L * 0.035 + z, col: '#10206e', alpha: f.fade * 0.2 },
  });
  c.restore();
  if (f.sp.golden)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + f.t * 0.5,
        k = Math.max(0, Math.sin(f.t * 3 + i * 2.1));
      c.globalAlpha = f.fade;
      if (k > 0.05)
        starDot(c, f.x + Math.cos(a) * f.L * 0.62, f.y + Math.sin(a) * f.L * 0.42, 7 * k, a, i % 2 ? '#fff' : '#ffe27a');
      c.globalAlpha = 1;
    }
  if (f.dozing && (f !== guest || mode === 'reel')) snore(c, f.x + 24, f.y - 30, w.t * 0.6, 0.85);
}
function drawRipples(w) {
  const c = w.ctx;
  c.strokeStyle = w.pal.foam;
  for (const o of [0, 0.5]) {
    const k = (w.t * 0.8 + o) % 1;
    c.globalAlpha = (1 - k) * 0.8;
    c.lineWidth = 3 * (1 - k) + 0.6;
    c.beginPath();
    c.ellipse(float.x, float.y, 7 + k * 26, 5 + k * 18, 0, 0, TAU);
    c.stroke();
  }
  c.globalAlpha = 1;
}
function drawPad(c, p) {
  const leaf = (dy, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, dy / 0.72);
    c.arc(0, dy / 0.72, p.r, p.a + 0.25, p.a + TAU - 0.25);
    c.fill();
  };
  c.save();
  c.translate(p.x, p.y);
  c.scale(1, 0.72);
  leaf(4, '#1f8a5b');
  leaf(0, '#3fc073');
  c.restore();
  if (p.bloom) {
    for (const [n, r, col] of [
      [6, 7.5, '#ff9cc0'],
      [5, 4.5, '#ffd3e3'],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + n;
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(p.x + Math.cos(a) * r, p.y - 5 + Math.sin(a) * r * 0.7 - (n === 5 ? 3 : 0), 6, 4.4, a, 0, TAU);
        c.fill();
      }
    c.fillStyle = '#ffd034';
    c.beginPath();
    c.arc(p.x, p.y - 8, 3, 0, TAU);
    c.fill();
  }
}
/** The dotted throw and the ring where it would land. */
function drawAim(w) {
  const c = w.ctx;
  const sx = boat.x + face * 32,
    sy = boat.y - 56;
  c.fillStyle = '#fff';
  for (let i = 1; i < 12; i++) {
    const k = i / 12,
      lift = Math.sin(k * Math.PI) * 46;
    c.globalAlpha = 0.35 + k * 0.6;
    c.beginPath();
    c.arc(lerp(sx, spot.x, k), lerp(sy, spot.y, k) - lift, 3.6, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
  const r = 20 + Math.sin(w.t * 9) * 2;
  c.lineWidth = 5;
  c.strokeStyle = '#fff';
  c.beginPath();
  c.ellipse(spot.x, spot.y, r, r * 0.74, 0, 0, TAU);
  c.stroke();
  c.fillStyle = '#ff4d4f';
  c.beginPath();
  c.ellipse(spot.x, spot.y, 7, 5.4, 0, 0, TAU);
  c.fill();
}
/** The line and the float, from the tip of the rod. */
function drawLine(w, T) {
  const c = w.ctx;
  if (mode === 'idle' || mode === 'aim' || mode === 'show') {
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(T.x, T.y);
    c.lineTo(T.x, T.y + 24);
    c.stroke();
    bobber(c, T.x, T.y + 32, 0.8);
    return;
  }
  const up = mode === 'fly' ? Math.sin(float.t * Math.PI) * 80 : 0,
    deep = dive * (0.82 + Math.sin(w.t * 13) * 0.18),
    y = float.y + float.bob * 7 + deep * 20 - up;
  c.strokeStyle = '#fff';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(T.x, T.y);
  c.quadraticCurveTo((T.x + float.x) / 2, (T.y + y) / 2 + (1 - tug) * 34 - up, float.x, y - 6);
  c.stroke();
  if (mode === 'reel') ring(c, guest.x, guest.y, guest.L * 0.5 + 22, pulled);
  else if (mode !== 'land') {
    if (deep) {
      c.fillStyle = 'rgba(16,32,110,.35)';
      c.beginPath();
      c.ellipse(float.x, float.y + 6, 22 * deep, 14 * deep, 0, 0, TAU);
      c.fill();
    } else {
      c.fillStyle = w.pal.shade;
      c.beginPath();
      c.ellipse(float.x + 3, float.y + 7, 11, 6, 0, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1 - deep * 0.6;
    bobber(c, float.x, y, 1 - deep * 0.3);
    c.globalAlpha = 1;
  }
}
/** The big ! over the float. */
function drawBite(w) {
  const c = w.ctx;
  const age = 2.6 - bite,
    k = calm ? 1 : 1 + Math.exp(-age * 5) * Math.cos(age * 17) * 0.7 + Math.sin(w.t * 7) * 0.04;
  c.save();
  c.translate(float.x, float.y - 26);
  c.scale(2 - k, k);
  c.fillStyle = '#fff';
  c.beginPath();
  c.moveTo(-9, -8);
  c.lineTo(0, 8);
  c.lineTo(9, -8);
  c.fill();
  c.beginPath();
  c.roundRect(-24, -56, 48, 50, 18);
  c.fill();
  c.fillStyle = '#ff4d4f';
  c.beginPath();
  c.roundRect(-5, -48, 10, 22, 5);
  c.fill();
  c.beginPath();
  c.arc(0, -17, 5, 0, TAU);
  c.fill();
  c.restore();
}
function drawBit(c, b) {
  const k = 1 - b.t / b.life;
  c.globalAlpha = Math.min(1, k * 1.8);
  if (b.kind === 'star') starDot(c, b.x, b.y, b.r * (0.5 + k * 0.5), b.spin + b.t * 5, b.col);
  else {
    c.beginPath();
    c.arc(b.x, b.y, b.r * (b.kind === 'bubble' ? 1.3 - k * 0.4 : 0.4 + k * 0.6), 0, TAU);
    if (b.kind === 'bubble') {
      c.lineWidth = 1.8;
      c.strokeStyle = b.col;
      c.stroke();
    } else {
      c.fillStyle = b.col;
      c.fill();
    }
  }
}

const scene = {
  trees: 22,
  near: 0.62,
  treeAt: (x, y, w) => y < 70 || w.landAt(x, y - 80) > 0.1,
  shape(w) {
    dock.x = boat.x = w.W / 2;
    dock.y = boat.y = w.floor * (w.tall ? 0.56 : 0.6);
  },
  land(x, y, w, n) {
    // The narrower the window, the closer the water runs to its sides. On a phone it goes on under the caption and the tabs.
    const bank = lerp(3.2, 1, smooth(0.6, 1.2, w.W / w.H)),
      top = w.tall ? 8 : 10,
      end = w.tall ? w.H + 34 : w.floor + 20,
      e = Math.min(x * bank, (w.W - x) * bank, (y + top) * 1.1, (end - y) * 1.1) / Math.min(w.W, w.H);
    const h = 0.46 - e * 3.3 + (n(x / 210, y / 210) - 0.5) * 0.8;
    return Math.min(h, -0.7 + Math.hypot((x - dock.x) * 0.8, y - dock.y) / 250);
  },
  start(w) {
    startCount();
    fish = [];
    resumeWaits();
    for (let i = 0; i < crowd(w); i++) {
      const f = newFish(w);
      f.fade = 1;
      fish.push(f);
    }
    pads = Array.from({ length: w.small ? 3 : 5 }, () => w.spot(-0.2, -0.1))
      .flatMap(p =>
        Array.from({ length: w.r.int(1, 3) }, () => ({
          x: p.x + w.r.range(-50, 50),
          y: p.y + w.r.range(-36, 36),
          r: w.r.range(14, 26),
          a: w.r.range(0, TAU),
          bloom: w.r() < 0.4,
        })),
      )
      .filter(
        (p, i, all) =>
          w.landAt(p.x, p.y) < -0.08 &&
          all.slice(0, i).every(o => Math.hypot(o.x - p.x, (o.y - p.y) * 1.3) > o.r + p.r + 4) &&
          Math.hypot(p.x - boat.x, p.y - boat.y) > 150,
      );
    tally();
    sit(store.get('localStorage', 'pib-angler', null));
    showAngler = buildAnglerPicker(w);
    w.hint('Point at a fish and hold to throw your line. Let go to drop it.');
  },
  resized(w, kx, ky) {
    for (const o of [...fish, ...pads]) {
      o.x *= kx;
      o.y *= ky;
    }
    for (const p of pads) p.dry = w.landAt(p.x, p.y) > -0.08 || Math.hypot(p.x - boat.x, p.y - boat.y) < 150;
    for (const f of fish)
      if (!(f === guest && mode === 'land') && !inLake(w, f.x, f.y))
        Object.assign(
          f,
          w.spot(-1, -0.25, (x, y) => y < deepest(w) - 60 && inLake(w, x, y)),
        );
    fish.forEach(stop);
    while (fish.length < crowd(w)) fish.push(newFish(w));
    if (mode !== 'show' && mode !== 'land') {
      if (mode === 'aim') w.hint('Hold to cast again.');
      else if (mode !== 'idle') w.hint('The line slipped. Hold to cast again.');
      drop();
      mode = 'idle';
    }
  },
  press(w) {
    if (mode === 'bite') {
      strike(w);
      return;
    }
    if (mode === 'show') {
      const quick = beat > 0;
      if (quick || w.t - shown > 1.5) putBack(w);
      if (!quick || mode === 'show') return;
    }
    // An iPhone can only be felt by a finger on the screen, so one may rest on the float without casting again.
    if (iphone && mode === 'wait' && Math.hypot(w.pointer.x - float.x, w.pointer.y - float.y) < 48 / w.scale) return;
    if (mode === 'wait' && guest?.near) {
      guest.a += 2.4;
      burst(float.x, float.y, 6, 'drop', 0.7);
      drop();
      sound.fx('spook');
      w.hint('Too soon! Wait for the !');
      return;
    }
    if (mode === 'idle' || mode === 'wait') {
      if (guest) guest.wary = 1;
      guest = null;
      mode = 'aim';
      reach = 90;
      spot = null;
      w.hint('Further, further... let go to drop it.');
    }
  },
  release(w) {
    if (mode !== 'aim') return;
    spot = aim(w);
    if (!spot) {
      mode = 'idle';
      w.hint('Point at the water, then hold.');
      return;
    }
    mode = 'fly';
    float.t = 0;
    float.from = { x: boat.x + side * 40, y: boat.y - 64 };
    sound.fx('swing');
  },
  update(w, dt) {
    float.bob = Math.max(0, float.bob - dt * 3);
    if (mode === 'aim') aiming(w, dt);
    if (mode === 'fly') flying(w, dt);
    if (mode === 'wait') waiting(w, dt);
    else if (mode === 'bite') biting(w, dt);
    else if (mode === 'reel') reeling(w, dt);
    else if (mode === 'land') landing(w, dt);
    if (mode !== 'reel') {
      boat.x = lerp(boat.x, dock.x, Math.min(1, dt * 1.6));
      boat.y = lerp(boat.y, dock.y, Math.min(1, dt * 1.6));
    }
    if (beat && (beat -= dt) <= 0) putBack(w);
    visit(w, dt);
    if (mode !== 'bite') dive = Math.max(0, dive - dt * 6);
    if (mode !== 'reel') tug = lerp(tug, 0, dt * 8);
    moveBits(dt);
    lookAbout(w, dt);
    const lake = lakeFor(w);
    for (const f of fish) swim(w, f, dt, lake);
    if (fish.length < Math.min(8, crowd(w)) && Math.random() < dt * 0.3) fish.push(newFish(w));
  },
  draw(w) {
    const c = w.ctx;
    for (const f of fish) if (!f.look?.z) drawSwimmer(w, f);
    if (mode === 'reel') drawRipples(w);
    for (const p of pads) if (!p.dry) drawPad(c, p);
    for (const f of fish) if (f.look?.z) drawSwimmer(w, f);
    const back = mode === 'aim' ? Math.min(1, reach / 420) : 0;
    const ux = Math.cos(yaw),
      uy = Math.sin(yaw),
      hand = { x: face * 20, y: -37 },
      tip = { x: ux * (58 - back * 80) + face * 34, y: -112 + uy * 22 * (1 - back) + tug * 16 };
    const s = sway(w.t);
    drawBoat(w, s, back, () => {
      c.strokeStyle = '#8a4f36';
      c.lineCap = 'round';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(hand.x, hand.y);
      c.quadraticCurveTo((hand.x + tip.x) / 2, (hand.y + tip.y) / 2 - 7, tip.x, tip.y);
      c.stroke();
    });
    const tx = tip.x * HULL,
      ty = tip.y * HULL,
      T = {
        x: boat.x + s.x + tx * Math.cos(s.a) - ty * Math.sin(s.a),
        y: boat.y + s.y + tx * Math.sin(s.a) + ty * Math.cos(s.a),
      };
    if (mode === 'land') {
      c.save();
      c.translate(guest.x, guest.y);
      c.rotate(guest.a);
      drawFish(c, guest.sp, guest.t, guest.L * (guest.swell ?? 1), { effort: 1.6, roll: guest.roll, dark: shade(guest) });
      c.restore();
    }
    if (mode === 'aim' && spot) drawAim(w);
    drawLine(w, T);
    if (mode === 'bite') drawBite(w);
    for (const b of bits) drawBit(c, b);
    c.globalAlpha = 1;
  },
  glow(w) {
    if (w.day.time !== 'night') return;
    const c = w.ctx,
      x = boat.x + 76 * HULL,
      y = boat.y - 46 * HULL,
      g = c.createRadialGradient(x, y, 4, x, y, 230);
    g.addColorStop(0, 'rgba(255,214,120,.42)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, 230, 0, TAU);
    c.fill();
    c.fillStyle = '#fff0b0';
    c.beginPath();
    c.arc(x, y, 6, 0, TAU);
    c.fill();
  },
};
function bobber(c, x, y, k = 1) {
  const r = 10 * k;
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.fillStyle = '#ff4d4f';
  c.beginPath();
  c.arc(x, y, r, Math.PI, TAU);
  c.fill();
  c.fillStyle = '#2a2140';
  c.beginPath();
  c.arc(x, y - r, 2.4, 0, TAU);
  c.fill();
}
function ring(c, x, y, r, k) {
  c.lineCap = 'round';
  c.lineWidth = 11;
  c.strokeStyle = 'rgba(255,255,255,.45)';
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
  c.strokeStyle = '#ffd034';
  c.beginPath();
  c.arc(x, y, r, -TAU / 4, -TAU / 4 + TAU * clamp(k, 0.015));
  c.stroke();
}
/** A slow roll with a little drift, like a boat at rest. */
const sway = t => ({ x: Math.sin(t * 0.55) * 3, y: Math.sin(t * 1.1) * 2.2, a: Math.sin(t * 0.8) * 0.032 });
function drawBoat(w, s, back, rod) {
  const c = w.ctx;
  c.fillStyle = w.pal.shade;
  c.beginPath();
  c.ellipse(boat.x + 5, boat.y + 16, 98 * HULL, 24 * HULL, 0, 0, TAU);
  c.fill();
  c.save();
  c.translate(boat.x + s.x, boat.y + s.y);
  c.rotate(s.a);
  c.scale(HULL, HULL);
  drawInside(c, boat.kind);
  rod();
  c.save();
  c.translate(-4, -37);
  c.rotate(-face * (tug * 0.07 + back * 0.06));
  drawBeast(c, angler, w.t, 132, { face, happy: mode === 'show' });
  c.restore();
  drawFront(c, boat.kind);
  if (w.day.time === 'night') {
    c.fillStyle = '#5b3a4a';
    c.fillRect(74, -40, 5, 26);
    c.beginPath();
    c.roundRect(68, -56, 17, 19, 5);
    c.fill();
  }
  c.restore();
}
stage('lake', scene);
window.game.debug = () => ({
  mode,
  near: !!guest?.near,
  pulled,
  spot,
  boat: { ...boat },
  float: { x: float.x, y: float.y },
  fish: fish.map(f => ({ x: f.x, y: f.y, a: f.a, roll: f.roll, wary: f.wary, L: f.L, id: f.sp.id })),
  pads: pads.map(p => ({ x: p.x, y: p.y, r: p.r })),
  caught: caught?.sp.id,
});
