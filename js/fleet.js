import { stage, clamp, TAU, sound, calm, signal } from './core.js';
import { store } from './math.js';
import { buzz, ticks, coarse } from './haptics.js';
import { MAPS, DOZEN } from './fleet-maps.js';
import { Battle, launch, roused, CELL, SHOT, MAX_PEBBLES, MAX_URCHINS, BLAST } from './fleet-sim.js';
import { BOATS, drawFigure, drawBoat, drawDepths, drawLand, drawWater, drawReeds, drawPebble, drawUrchin, drawMini, REEF, STAR } from './fleet-art.js';
import { LESSONS, drawLesson } from './fleet-help.js';

const $ = id => document.getElementById(id), STEP = 1 / 60, W = 20 * CELL, H = 12 * CELL;
const KEYS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
let world, battle, level = 0, mode = 'pick', wait = 0, spare = 0, view = { x: 0, y: 0, s: 1 }, bits = [], wakes = [], shake = 0, shown = '', back = false;
const held = new Set(), mouse = { x: 0, y: 0, on: false, down: false, from: null, at: 0 }; let drop = false, click = false, clock = 0, grass;
const live = () => mode === 'play' || mode === 'ready';
const letGo = () => { drop = click = mouse.down = false; held.clear(); };
/* The number pad's Enter counts as Enter. */
const codeOf = e => e.code === 'NumpadEnter' ? 'Enter' : e.code;

/* Seconds before a new boat is shown. */
const REVEAL = .9;
/* Seconds to find your place again after a pause. */
const BACK = 1.2;
/* Several sounds can overlap in a fight, so these go straight to the band rather than through the one-at-a-time effects. */
const heard = {}, NOISES = {
  throw: (b, t, o, e) => { const v = e.mine ? .11 : .08; b.wood(e.fast ? 520 : e.mine ? 330 : 250, t, v, o); b.glide(e.fast ? 900 : 520, 210, t, .12, v * .6, o); },
  skip: (b, t, o) => b.glide(620, 940, t, .07, .09, o), plop: (b, t, o) => b.glide(420, 170, t, .1, .07, o), clack: (b, t, o) => { b.wood(900, t, .1, o); b.wood(1200, t + .03, .06, o); }, knock: (b, t, o) => b.wood(190, t, .14, o),
  leaf: (b, t, o) => b.rustle(t + .05, .14, o, 6, 1900),
  smash: (b, t, o) => { b.wood(170, t, .16, o); b.hiss(3200, t, .09, .1, o); [[.045, 410], [.1, 300], [.17, 520], [.27, 360]].forEach(([at, f], i) => b.wood(f, t + at, .1 - i * .02, o)); }, drop: (b, t, o) => { b.glide(300, 720, t, .14, .1, o); b.hiss(900, t, .2, .07, o); }, warp: (b, t, o) => { b.hiss(900, t, .3, .09, o); [0, .085, .155, .21, .255].forEach((at, i) => b.glide(300 + i * 95, 470 + i * 150, t + at, .085, .1 - i * .01, o)); }, leap: (b, t, o, e) => e.sinks ? b.glide(420, 90, t, .4, .11, o) : b.glide(260, 760, t, .16, .1, o), land: (b, t, o) => { b.glide(360, 150, t, .13, .1, o); b.hiss(800, t, .2, .06, o); },
  mark: (b, t, o) => { b.glide(700, 1050, t, .5, .035, o); }, daze: (b, t, o) => { b.wood(1100, t, .1, o); b.wood(800, t + .07, .1, o); b.glide(700, 300, t + .1, .3, .07, o); },
  /* A padlock rattles, clicks open, and the new boat shines. */
  unlock: (b, t, o) => { for (const at of [0, .1, .4, .5]) b.wood(at % .4 ? 640 : 760, t + at, .1, o); const T = t + REVEAL; b.wood(1300, T, .14, o); b.wood(420, T + .02, .14, o); [0, 2, 4, 5, 7, 9, 10].forEach((k, i) => b.note(k, T + .06 + i * .065, .1, o)); [5, 7, 9].forEach(k => b.note(k, T + .62, .09, o)); b.hiss(6200, T + .05, .7, .025, o); },
  swell: (b, t, o) => b.glide(150, 520, t, .75, .08, o), clang: (b, t, o) => { b.wood(1500, t, .1, o); b.tone('sine', 1250, t, .22, .05, .002, o); }, build: (b, t, o) => { b.wood(230, t, .12, o); b.wood(290, t + .09, .1, o); }, surface: (b, t, o) => { b.glide(180, 520, t, .2, .1, o); b.hiss(700, t, .25, .07, o); },
  sink: (b, t, o, e) => { b.hiss(700, t, .35, .13, o); b.glide(520, 130, t, .34, .13, o, 'triangle'); if (!e.mine) { b.note(5, t + .1, .09, o); b.note(7, t + .19, .09, o); } }, hit: (b, t, o, e) => { b.wood(150, t, .13, o); b.glide(e.mine ? 420 : 300, 110, t, .28, .13, o, 'triangle'); },
  blast: (b, t, o) => { b.hiss(320, t, .6, .14, o); b.glide(150, 42, t, .5, .15, o); b.hiss(1500, t, .2, .05, o); },
  bank: (b, t, o) => { b.note(6, t + .05, .08, o); b.note(8, t + .13, .08, o); b.note(10, t + .21, .08, o); },
  won: (b, t, o) => { [0, 2, 4, 5, 7, 9].forEach((k, i) => b.note(k, t + i * .1, .11, o)); [5, 7, 9].forEach(k => b.note(k, t + .72, .08, o)); }, lost: (b, t, o) => [4, 3, 1, 0].forEach((k, i) => b.note(k, t + i * .19, .1, o)), ready: (b, t, o) => { b.note(2, t, .1, o); b.note(5, t + .16, .11, o); },
  /* A keyboard switch: a press, then a lighter release. Each is tuned a touch differently, as real keys are. */
  key: (b, t, o) => { const n = 430 * (.95 + Math.random() * .1); for (const [at, f, v] of [[t, n, .12], [t + .07, n * 1.35, .042]]) { b.tone('sine', f, at, .05, v, .002, o); b.tone('sine', f * 2.1, at, .025, v / 2, .001, o); b.tone('triangle', f * 9, at, .014, v / 8, .001, o); } },
};
/* A boss's voice: two rough notes a hair apart, sliding together. */
const growl = (b, t, o, from, to, len, v) => { b.glide(from, to, t, len, v, o, 'sawtooth'); b.glide(from * 1.02, to * .98, t, len, v * .7, o, 'sawtooth'); };
const bubbles = (b, t, o, n, from, step, v) => { for (let i = 0; i < n; i++) b.glide(from + i * step, (from + i * step) * 1.6, t + i * .07, .08, v, o); };
/* What only a boss sounds like. Anything not here sounds the same as for the rest. */
const BOSS = {
  walrus: {
    arrive: (b, t, o) => { growl(b, t, o, 230, 130, .24, .1); growl(b, t + .3, o, 250, 115, .4, .12); },
    throw: (b, t, o) => { b.hiss(1700, t, .16, .09, o); b.glide(330, 170, t, .14, .09, o, 'triangle'); },
    hit: (b, t, o) => { b.wood(150, t, .12, o); growl(b, t + .03, o, 290, 150, .2, .1); },
    rouse: (b, t, o) => [0, .2, .4].forEach((at, i) => growl(b, t + .3 + at, o, 230 + i * 45, 130 + i * 20, i < 2 ? .18 : .5, .11)),
    sink: (b, t, o) => { growl(b, t, o, 270, 80, 1, .12); b.hiss(500, t + .35, .7, .13, o); bubbles(b, t + .75, o, 4, 330, -45, .07); },
  },
  kraken: {
    arrive: (b, t, o) => { growl(b, t, o, 95, 170, .8, .13); bubbles(b, t + .15, o, 6, 210, 35, .06); },
    throw: (b, t, o) => b.glide(180, 420, t, .13, .12, o, 'triangle'),
    hit: (b, t, o) => { growl(b, t, o, 200, 105, .28, .12); bubbles(b, t + .08, o, 3, 300, 60, .06); },
    rouse: (b, t, o) => { growl(b, t + .3, o, 110, 260, .7, .13); growl(b, t + .85, o, 250, 90, .6, .11); },
    swell: (b, t, o) => growl(b, t, o, 85, 230, 1.1, .11),
    leap: (b, t, o) => { b.glide(330, 75, t, .5, .13, o); b.hiss(600, t, .4, .09, o); bubbles(b, t + .25, o, 4, 360, -50, .06); },
    land: (b, t, o) => { b.hiss(900, t, .45, .14, o); growl(b, t + .04, o, 120, 190, .3, .1); },
    sink: (b, t, o) => { growl(b, t, o, 240, 60, 1.3, .13); b.hiss(420, t + .4, .9, .14, o); bubbles(b, t + .8, o, 7, 420, -40, .07); },
  },
};
const FEELS = { hit: 40, blast: 45, sink: 24, throw: 8, drop: 12 };
function noise(e) {
  if (FEELS[e.type] && (e.mine || e.type !== 'throw')) buzz(e.type, FEELS[e.type]); const make = BOSS[e.kind]?.[e.type] ?? NOISES[e.type]; if (!sound.ready || !make) return;
  const t = sound.ctx.currentTime; if (Math.abs(t - (heard[e.type] ?? -1)) < .045) return; heard[e.type] = t; make(sound.band, t + .005, sound.band.fx, e);
}

const wins = () => store.get('localStorage', 'pib-ponds', {}), won = () => Object.keys(wins()).length;
const earned = kind => won() >= kind.wins;
const mine = () => BOATS.find(b => b.id === store.get('localStorage', 'pib-boat', 'paper') && earned(b)) ?? BOATS[0];
/* Winning a pond opens the next one, and a pond once won stays open. */
const isOpen = (i, got = wins()) => i === 0 || got[i - 1] !== undefined || got[i] !== undefined;
const count = n => `${n} pond${n === 1 ? '' : 's'}`;
/** A gold star for each hit off a bounce. */
function stars(n) {
  const p = document.createElement('p'); p.className = 'stars'; p.setAttribute('role', 'img'); p.setAttribute('aria-label', `${n} bank shot${n === 1 ? '' : 's'}`); p.textContent = '★'.repeat(n); return p;
}
const row = (n, of, ch) => `<b aria-hidden="true">${ch.repeat(n)}<i>${ch.repeat(of - n)}</i></b>`;
function button(text, go, main) { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (main) b.className = 'main'; b.addEventListener('click', go); return ticks(b); }

/* Who sank you. */
const SANK = {
  duck: 'A duck got you. Quack!', crab: 'A crab got you, without moving a leg.', croc: 'A crocodile got you. Snap!', swan: 'A swan got you, ever so gracefully.', otter: 'An otter got you, and is rather pleased about it.', diver: 'Something under the bubbles got you.', walrus: 'The old walrus got you. He chuckles into his whiskers.',
  frog: 'A frog got you. Ribbit!', puffer: 'A pufferfish got you. Prickly!', hermit: 'A hermit crab got you, then hid again.', heron: 'A heron got you. That is what the pink line was for.', beaver: 'A beaver got you, then went back to work.', kraken: 'The kraken got you. All its arms are waving.',
};
/* The music picks up through each dozen. The last pond starts quietly, and turns once the boss is half beaten. */
/* The second dozen has two tunes of its own: a brooding one, and a fast one for the later ponds. */
const tuneFor = i => i >= DOZEN ? (i % DOZEN < 6 || i % DOZEN === DOZEN - 1 ? 'undertow' : 'riptide') : i % DOZEN < 4 || i % DOZEN === DOZEN - 1 ? 'fleet' : i % DOZEN < 8 ? 'chase' : 'sprint';
function portrait(kind) {
  const pic = document.createElement('canvas'), c = pic.getContext('2d'); pic.width = 200; pic.height = 140; pic.setAttribute('aria-hidden', 'true');
  c.translate(100, 88); drawFigure(c, kind, 140, 1, -.12); return pic;
}
function padlock() {
  const box = document.createElement('span'); box.className = 'lock'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<svg viewBox="0 0 24 26"><path d="M7 12V8a5 5 0 0 1 10 0v4" fill="none" stroke="#0d3742" stroke-width="3.4" stroke-linecap="round"/><rect x="3" y="11" width="18" height="13" rx="4" fill="#ffc93c" stroke="#0d3742" stroke-width="2.4"/><path d="M12 16v3.2" stroke="#0d3742" stroke-width="3" stroke-linecap="round"/></svg>'; return box;
}
/** Opens a window over the ponds. Esc, its button or a click outside closes it. */
function sheet(title, done, body) {
  const box = $('sheet'), h = document.createElement('h2'), end = button(done, () => box.close(), true);
  h.id = 'sheet-title'; h.textContent = title; box.onclick = e => { if (e.target === box) box.close(); };
  box.replaceChildren(h, body, end); box.showModal(); end.focus({ preventScroll: true }); box.scrollTop = 0;
}
function howTo() {
  const list = document.createElement('ul'); list.className = 'lessons';
  for (const lesson of LESSONS) {
    const li = document.createElement('li'), pic = picture(lesson, grass), h = document.createElement('h3'), p = document.createElement('p');
    h.textContent = lesson.name; p.textContent = lesson.text;
    if (lesson.sign) { const s = document.createElement('b'); s.textContent = lesson.sign; s.setAttribute('aria-hidden', 'true'); h.prepend(s, ' '); }
    li.append(pic, h, p); list.append(li);
  }
  sheet('How to play', 'Got it', list);
}
function boats() {
  const row = document.createElement('div'); row.id = 'boats'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Your boat');
  for (const kind of BOATS) {
    const b = button('', e => {
      e.stopPropagation(); store.set('localStorage', 'pib-boat', kind.id); for (const o of row.children) o.setAttribute('aria-pressed', o === b);
      document.querySelector('#ponds .menu canvas').replaceWith(portrait(kind)); noise({ type: 'key' });
    });
    const open = earned(kind), small = document.createElement('small'); small.textContent = `Win ${count(kind.wins)}`;
    b.prepend(portrait(kind), kind.name); if (!open) b.append(padlock(), small); b.disabled = !open; b.setAttribute('aria-pressed', kind === mine()); row.append(b);
  }
  sheet('Pick your boat', 'Done', row);
}
/* One way back at a time: from a battle to the ponds, and from the ponds to the homepage. */
function wayBack(picking) { $('site').hidden = !picking; $('site').nextElementSibling.hidden = picking; }
function ponds() {
  if (mode === 'ending' && battle.over === 'won') finish(); // left before the card came up, but it still counts
  mode = 'pick'; battle = null; bits = []; $('card').hidden = true; world.hint(''); tally(); wayBack(true); showStage(Math.floor(level / DOZEN));
  $('ponds').querySelectorAll('li button')[level % DOZEN].focus({ preventScroll: level % DOZEN < 4 });
}
function showStage(n) {
  sound.change(n ? 'undertow' : 'fleet'); dress(n > 0);
  const box = $('ponds'), h = document.createElement('h2'), menu = document.createElement('div'), tabs = document.createElement('div'), list = document.createElement('ol'), got = wins();
  h.id = 'pick-pond'; h.textContent = 'Paper Fleet'; menu.className = 'menu'; menu.append(tabs, button('How to play', howTo), button('Boats', boats)); menu.lastChild.prepend(portrait(mine()));
  tabs.className = 'stages'; tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Stage');
  for (const k of [0, 1]) {
    const b = button(`Stage ${k + 1}`, () => { showStage(k); box.querySelectorAll('.stages button')[k].focus(); }); b.setAttribute('aria-pressed', k === n); tabs.append(b);
    if (!isOpen(k * DOZEN, got)) { b.disabled = true; b.prepend(padlock()); b.title = `Win pond ${k * DOZEN} to open`; }
  }
  list.start = n * DOZEN + 1;
  MAPS.slice(n * DOZEN, (n + 1) * DOZEN).forEach((m, k) => {
    const i = n * DOZEN + k, li = document.createElement('li'), b = button('', () => begin(i)), c = document.createElement('canvas'); c.width = 440; c.height = 264; c.setAttribute('aria-hidden', 'true'); drawMini(c.getContext('2d'), m, 440, 264);
    b.disabled = !isOpen(i, got); b.prepend(c, `${i + 1}. ${m.name}`); if (b.disabled) { b.prepend(padlock()); b.title = `Win pond ${i} to open`; } if (got[i] !== undefined) b.append(prizes(got[i])); li.append(b); list.append(li);
  });
  box.replaceChildren(h, menu, list); box.hidden = false; box.scrollTop = 0;
}
/** The mark of a pond that has been won, and its gold stars. None is still a win. */
function prizes(n) {
  const box = document.createElement('span'); box.className = 'got'; box.innerHTML = '<svg viewBox="0 0 24 24" role="img" aria-label="Won"><circle cx="12" cy="12" r="10.5"/><path d="M7 12.500l3.500 3.500L17 8.500"/></svg>';
  if (n > 0) { const s = stars(n); if (n > 5) s.textContent = `★ ${n}`; box.append(s); } return box;
}
/** Gives the whole page one stage's land. */
function dress(reef) { world.tint(reef ? { ...grass, ...REEF } : grass); }
/** `again` is for another go at the same pond, which needs no introduction. */
function begin(i, again) {
  sound.change(tuneFor(i)); dress(MAPS[i].reef); level = i; battle = new Battle(MAPS[i]); battle.me.boat = mine();
  spare = 0; wakes = []; bits = []; letGo(); mouse.on = false; mouse.from = null; $('ponds').hidden = $('card').hidden = true; frame(); wayBack(false);
  const { meet } = MAPS[i]; if (!meet || again) { ready(); return; }
  mode = 'meet'; tally(); world.hint(''); const pic = picture(meet, world.pal); pic.className = 'meet';
  card(meet.title, meet.text, 'Click to continue', ready, [['All ponds', ponds]], pic);
}
function ready() {
  const boss = battle.foes.find(f => BOSS[f.kind]); mode = 'ready'; tally(); wait = 1.8; back = false; letGo(); $('card').hidden = true; world.hint(MAPS[level].tip); noise({ type: 'ready' }); if (boss) setTimeout(() => battle?.foes.includes(boss) && live() && noise({ type: 'arrive', kind: boss.kind }), 600); document.activeElement?.blur(); $('play').focus({ preventScroll: true });
}
/** A lesson, or what a pond brings in, as a picture. */
function picture(lesson, pal) {
  const pic = document.createElement('canvas'), c = pic.getContext('2d'); pic.width = 640; pic.height = 400; pic.setAttribute('aria-hidden', 'true'); c.scale(2, 2); drawLesson(c, lesson, mine(), pal); return pic;
}
function card(title, text, main, go, also, pic) {
  const h = document.createElement('h2'), p = document.createElement('p'), box = document.createElement('div'), first = button(main, go, true);
  h.textContent = title; p.textContent = text; h.id = 'card-title'; p.id = 'card-text'; box.className = 'also'; box.append(...also.map(([t, f]) => button(t, f)));
  // A key still held from the battle must not press the button.
  const at = performance.now(); first.addEventListener('keydown', e => { if (e.key !== 'Tab' && (e.repeat || performance.now() - at < 500)) e.preventDefault(); });
  $('card').classList.remove('tabbed'); $('card').replaceChildren(h, ...(pic ? [pic] : []), p, first, box); $('card').hidden = false; first.focus({ preventScroll: true });
}
function pause() {
  if (!live()) return; const left = mode === 'ready' ? wait : 0, { name, tip } = MAPS[level]; mode = 'paused'; letGo();
  card('Paused', `${name}. ${tip}`, 'Keep going', () => { mode = 'ready'; back = true; wait = Math.max(left, BACK); letGo(); $('card').hidden = true; $('play').focus({ preventScroll: true }); }, [['Start again', () => begin(level, true)], ['All ponds', ponds]]);
  const esc = document.createElement('kbd'); esc.textContent = 'Esc'; esc.setAttribute('aria-hidden', 'true'); $('card').querySelector('.main').append(esc);
}
/** A new boat, shown as a shadow until its padlock opens. Then it shines, with a shower of drops. */
function prize(boat) {
  const box = document.createElement('div'), won = battle; box.className = 'prize'; box.append(portrait(boat), padlock());
  setTimeout(() => {
    if (battle !== won || mode !== 'done') return;
    for (const x of [.2, .35, .65, .8]) for (const col of ['#ffc93c', '#ff6b57', '#fff', '#6dff9e', '#ffb3cc']) spray({ x: W * x, y: H * .45 }, 9, col, 330, 6); ring({ x: W / 2, y: H / 2 }, 330, '#ffc93c');
  }, REVEAL * 1000);
  return box;
}
function finish() {
  mode = 'done'; const again = () => begin(level, true), n = battle.banks;
  if (battle.over === 'lost') { noise({ type: 'lost' }); card('Soaked', battle.own ? `Sunk by your own ${battle.own}!` : `${SANK[battle.by]} ${battle.foes.length} still afloat.`, 'Try again', again, [['All ponds', ponds]]); return; }
  const got = wins(), before = won(); if (n > (got[level] ?? -1)) store.set('localStorage', 'pib-ponds', { ...got, [level]: n });
  const boat = BOATS.find(b => b.wins > before && earned(b)), deep = level === DOZEN - 1 && got[level] === undefined;
  noise({ type: boat ? 'unlock' : 'won' });
  const text = [boat ? `You earned the ${boat.name}!` : `${Math.round(battle.t)} seconds.`, deep && 'Stage 2 is open!'].filter(Boolean).join(' '), pic = boat ? prize(boat) : n > 0 && stars(n), title = boat ? 'New boat!' : 'Pond cleared';
  if (level === MAPS.length - 1) card('The pond is yours', text, 'All ponds', ponds, [['Play again', again]], pic);
  else card(title, text, 'Next pond', () => begin(level + 1), [['Play again', again], ['All ponds', ponds]], pic);
}
function tally() {
  let html = '';
  if (battle && mode !== 'meet') {
    const left = MAX_PEBBLES - battle.out(battle.me), urchins = MAX_URCHINS - battle.urchins.filter(u => u.mine).length, n = battle.foes.length;
    html = `<span class="sr">${n} to sink</span>${row(left, MAX_PEBBLES, '●')}${row(urchins, MAX_URCHINS, '✹')}<span aria-hidden="true">${n} to sink</span>`;
  }
  if (html !== shown || !$('tally').innerHTML) $('tally').innerHTML = shown = html;
}

/** The pond is always wider than it is tall, and as big as the window allows. */
function frame() {
  const top = 84 / world.scale, low = 26 / world.scale, s = Math.min((world.W - 44) / W, (world.H - top - low) / H), w = W * s, h = H * s;
  view = { s, w, h, x: (world.W - w) / 2, y: top + (world.H - top - low - h) / 2 };
}
const inPond = (x, y) => ({ x: (x / world.scale - view.x) / view.s, y: (y / world.scale - view.y) / view.s });

function aim() {
  if (!mouse.on) return battle.selfAim(); const { me } = battle, at = inPond(mouse.x, mouse.y); return Math.atan2(at.y - me.y, at.x - me.x);
}
/* What flies up when something happens: rings, and drops thrown `v` fast. */
const ring = (e, size, col = world.pal.foam) => bits.push({ x: e.x, y: e.y, ring: size, col, t: 0, long: .45 });
function spray(e, n, col, v, r) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, s = v * (.4 + Math.random()) * (calm ? .4 : 1);
    bits.push({ x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: r * (.6 + Math.random() * .7), col, t: 0, long: .35 + Math.random() * .35 });
  }
}
const struck = e => { spray(e, 14, '#fff', 150, 4.5); ring(e, 38); if (e.mine) { spray(e, 8, '#ff6b57', 120, 4); shake = .3; } };
const SHOWS = {
  skip: e => ring(e, 12), plop: e => ring(e, 12), drop: e => ring(e, 26), surface: e => ring(e, 26), warp: e => { ring(e, 24); ring(e.from, 24); },
  clack: e => spray(e, 6, '#fff', 110, 2.5), knock: e => spray(e, 4, '#d9a05e', 80, 3.5), smash: e => spray(e, 12, '#d9a05e', 130, 5), leaf: e => spray(e, 6, '#35a060', 120, 5),
  leap: e => ring(e, 26), land: e => { ring(e, 34); spray(e, 8, '#fff', 110, 4); }, clang: e => { ring(e, 14, '#a9c0ff'); spray(e, 5, '#a9c0ff', 120, 2.5); }, daze: e => { ring(e, 34, '#a9c0ff'); spray(e, 10, '#ffc93c', 130, 3.5); }, build: e => spray(e, 7, '#d9a05e', 90, 3.5),
  hit: struck, sink: struck, bank: e => { ring(e, 46, '#ffc93c'); bits.push({ x: e.x, y: e.y - 34, star: true, t: 0, long: .9 }); },
  blast: e => { ring(e, BLAST); ring(e, BLAST * .6, '#fff'); spray(e, 24, '#fff', 210, 6); spray(e, 8, '#ffc93c', 150, 5); shake = Math.max(shake, .25); },
};
function react(e) {
  noise(e); SHOWS[e.type]?.(e); if (e.type === 'hit' && battle.foes.some(roused)) sound.change(MAPS[level].reef ? 'riptide' : 'chase');
}

/** The line a heron's dart is about to take, bounces and all. */
function drawMark(c, b, f) {
  const p = launch(f, f.aim, f.k.shot); c.globalAlpha = .35 + .6 * (1 - f.mark / f.k.marks); c.strokeStyle = '#ff5fa2'; c.lineWidth = 3.5; c.lineCap = c.lineJoin = 'round'; c.setLineDash([9, 9]); c.beginPath(); c.moveTo(p.x, p.y);
  for (let i = 0; i < 300; i++) { const out = b.skim(p, .02); if (out?.warp) c.moveTo(p.x, p.y); else c.lineTo(p.x, p.y); if (out?.end || out?.crate !== undefined) break; }
  c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
}
/** A few dots to show where a throw will go, as far as the first thing in its way. */
function drawAim(c, b) {
  const p = launch(b.me, b.me.aim, SHOT, 0); c.fillStyle = '#fff';
  for (let i = 1; i < 9 && !b.skim(p, .055); i++) { c.globalAlpha = .75 - i * .07; c.beginPath(); c.arc(p.x, p.y, 2.3, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
}
/** Counts you back in: a ring that runs out round your boat, and three numbers. */
function drawCount(c, b) {
  const { x, y } = b.me, k = Math.min(1, wait / BACK), n = `${Math.ceil(k * 3)}`, Y = y < 90 ? y + 62 : y - 46; c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, 37, -TAU / 4, -TAU / 4 + TAU * k); c.stroke();
  c.font = '44px Bagel, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = '#0d3742'; c.strokeText(n, x, Y); c.fillStyle = '#fff'; c.fillText(n, x, Y);
}
function drawWake(c, k, pal) { const f = k.t / .9; c.globalAlpha = (1 - f) * .3; c.fillStyle = pal.foam; c.beginPath(); c.ellipse(k.x, k.y, k.r * (.45 + f * .5), k.r * (.28 + f * .3), 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
function drawBit(c, p) {
  const k = p.t / p.long; c.globalAlpha = 1 - k;
  // Pops up, holds, then fades.
  if (p.star) { const s = Math.min(1, k * 6); c.globalAlpha = Math.min(1, (1 - k) * 3); c.save(); c.translate(p.x, p.y); c.rotate(-TAU / 4); c.scale(1.25 * s, 1.25 * s); c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#0d3742'; c.stroke(STAR); c.fillStyle = '#ffc93c'; c.fill(STAR); c.restore(); }
  else if (p.ring) { c.strokeStyle = p.col; c.lineWidth = 4 * (1 - k) + 1; c.beginPath(); c.arc(p.x, p.y, p.ring * (.3 + .7 * (1 - (1 - k) ** 3)), 0, TAU); c.stroke(); }
  else { c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r * (1 - k * .5), 0, TAU); c.fill(); }
  c.globalAlpha = 1;
}

const scene = {
  time: 'day', weather: 'clear', trees: 18,
  treeAt: (x, y) => x < view.x - 26 || x > view.x + view.w + 26 || y > view.y + view.h + 95 || y < view.y - 14,
  shape(w) { world = w; frame(); },
  /* Water inside the pond, land all round it. The bank's face is 13 tall, so the top edge stands back by that much. */
  land(x, y) { const d = Math.max(view.x - x, x - view.x - view.w, view.y - 13 - y, y - view.y - view.h); return d > 0 ? Math.min(.9, d / 90) : Math.max(-.3, d / 70); },
  start(w) {
    if (coarse || !store.get('sessionStorage', 'pib-aboard', false)) { location.replace('./'); return; }
    world = w; grass = w.pal; const on = (el, type, fn, o) => el.addEventListener(type, fn, { signal: signal(), ...o });
    // A new day would throw the battle away.
    document.querySelector('#controls > button:not(.round)').remove();
    const all = button('All ponds', ponds); all.className = 'name'; $('site').after(all);
    on(window, 'keydown', e => {
      if (mode === 'pick' || e.ctrlKey || e.metaKey || e.altKey) return; const code = codeOf(e), act = code === 'Space' || code === 'Enter', lay = code === 'KeyE';
      if (code === 'Tab') $('card').classList.add('tabbed');
      if (code === 'Escape' || code === 'KeyP') { if (!e.repeat) { if (mode === 'paused') $('card').querySelector('.main').click(); else pause(); } return; }
      if (!live() || (!KEYS[code] && !act && !lay) || (act && e.target.closest?.('a,button'))) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (KEYS[code]) held.add(code); if (lay && !e.repeat) drop = true;
      // `click` remembers a tap too quick for a frame to see.
      if (act && !e.repeat) { held.add(code); click = true; }
    }, { capture: true });
    on(window, 'keyup', e => held.delete(codeOf(e)));
    on(window, 'blur', pause); on(document, 'visibilitychange', () => { if (document.hidden) pause(); });
    // Each battle starts by aiming for you. The mouse takes over once it's truly moved, not just nudged, and then keeps the aim however still it is.
    on(window, 'pointermove', e => {
      mouse.x = e.clientX; mouse.y = e.clientY; if (mouse.on || !live()) return;
      // A few small knocks a while apart don't add up to a move.
      const now = performance.now(); if (!mouse.from || now - mouse.at > 300) mouse.from = { x: mouse.x, y: mouse.y }; mouse.at = now; mouse.on = Math.hypot(mouse.x - mouse.from.x, mouse.y - mouse.from.y) > 12;
    });
    on(window, 'pointerdown', e => {
      if (!live() || e.target.closest?.('a,button,#card,#ponds,#pick')) return;
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; if (e.button === 2) drop = true; else if (!e.button) mouse.down = click = true;
    }, { capture: true });
    for (const type of ['pointerup', 'pointercancel']) on(window, type, () => { mouse.down = false; });
    // Starts at the next pond to beat.
    level = Math.max(0, MAPS.findIndex((m, i) => wins()[i] === undefined && isOpen(i))); ponds();
    // The first visit opens How to play, once the page has faded in.
    if (!store.get('localStorage', 'pib-fleet-met', false)) setTimeout(() => { if (gone.aborted || mode !== 'pick' || $('sheet').open) return; store.set('localStorage', 'pib-fleet-met', true); howTo(); }, 900);
  },
  resized: pause,
  update(w, dt) {
    if (mode === 'paused') return; clock += dt;
    shake = Math.max(0, shake - dt);
    for (const p of bits) { p.t += dt; if (p.star) p.y -= dt * 14; else if (!p.ring) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 3; p.vy *= 1 - dt * 3; } }
    bits = bits.filter(p => p.t < p.long); if (!battle) return;
    for (const k of wakes) k.t += dt; wakes = wakes.filter(k => k.t < .9);
    if (mode === 'play') for (const o of [battle.me, ...battle.foes]) if (Math.hypot(o.vx, o.vy) > 40 && !(o.under > .5) && !o.leap && (o.trail = (o.trail ?? 0) - dt) <= 0) { o.trail = .07; wakes.push({ x: o.x, y: o.y + 6, r: o.r, t: 0 }); }
    if (mode === 'ready') { battle.me.aim = aim(); drop = click = false; if ((wait -= dt) <= 0) { mode = 'play'; w.hint(''); } return; }
    if (mode === 'ending') { if ((wait -= dt) <= 0) finish(); return; }
    if (mode !== 'play') return;
    for (spare = Math.min(spare + dt, .1); spare >= STEP; spare -= STEP) {
      let mx = 0, my = 0; for (const k of held) { mx += KEYS[k]?.[0] ?? 0; my += KEYS[k]?.[1] ?? 0; }
      battle.step(STEP, { mx: clamp(mx, -1, 1), my: clamp(my, -1, 1), aim: aim(), fire: held.has('Space') || held.has('Enter') || click || mouse.down, drop }); drop = click = false;
      for (const e of battle.events.splice(0)) react(e);
      if (battle.over) { mode = 'ending'; wait = .9; break; }
    }
    tally();
  },
  draw(w, dt) {
    if (!battle) return; if (mode === 'paused') dt = 0; const c = w.ctx, b = battle, pal = w.pal, t = clock, jolt = calm ? 0 : shake * 16;
    c.save(); c.translate(view.x + Math.sin(t * 71) * jolt, view.y + Math.cos(t * 83) * jolt); c.scale(view.s, view.s);
    drawDepths(c, b, pal, calm ? 0 : t); drawWater(c, b, pal, t); for (const k of wakes) drawWake(c, k, pal);
    drawLand(c, b, pal, calm ? 0 : t, MAPS[level].reef); for (const u of b.urchins) drawUrchin(c, u, t); for (const f of b.foes) if (f.mark > 0) drawMark(c, b, f); if (live()) drawAim(c, b);
    for (const o of [b.me, ...b.foes].sort((p, q) => p.y - q.y)) if (o.hp > 0) drawBoat(c, o, t, pal, dt);
    drawReeds(c, b, t); for (const p of b.pebbles) drawPebble(c, p, pal, t); for (const p of bits) drawBit(c, p); if (back && mode === 'ready') drawCount(c, b);
    c.restore();
  },
};
const gone = signal();
document.fonts.load('30px Bagel', 'Paper Fleet').catch(() => {}).then(() => { if (!gone.aborted) stage('fleet', scene); });
