/* Little taps in the hand to go with the effects. Android buzzes on request. An iPhone only ever ticks when a finger moves a real
   on/off switch, so there an invisible one sits over the game and slides under the finger whenever a tick is due.
   The sliding is adapted from github.com/ilyassesalama/vibration (MIT, Copyright (c) 2026 Ilyasse). */

/* Milliseconds on and off, for Android. An iPhone has one kind of tick, so there each of these is just that. */
const FEEL = {
  payout: 8,
  reel: 10,
  stretch: 8,
  nibble: 28,
  skip: 8,
  knock: 14,
  bump: 12,
  splash: 12,
  grab: 14,
  note: 18,
  swing: 16,
  fling: 22,
  wade: 14,
  bark: 20,
  spook: [14, 40, 14],
  strike: [40, 30, 30, 30, 50],
  bite: [110, 25, 110],
  tremble: [80, 40, 80],
  pull: 12,
  leap: [30, 40, 45],
  catch: [18, 60, 32],
  golden: [18, 40, 18, 40, 18, 40, 60],
  home: [16, 50, 24],
  miss: 24,
  finale: [18, 60, 18, 60, 40],
};
/* The big moments are worth a few ticks in a row on an iPhone. */
const TIMES = { bite: 8, tremble: 7, strike: 4, leap: 3, catch: 3, golden: 5 };
export const coarse = matchMedia('(pointer: coarse)').matches;
const shakes = coarse && typeof navigator.vibrate === 'function';
export const iphone =
  !shakes && coarse && CSS.supports('-webkit-touch-callout', 'none') && 'switch' in HTMLInputElement.prototype;
/* Safari follows a finger on a switch only once it has been down for a fifth of a second. */
const HOLD = 250,
  GAP = 35,
  WIDE = 4000,
  REST = 'position:absolute;inset:0;width:100%;height:100%;';
let drag = null,
  due = 0,
  owed = 0,
  last = 0,
  touched = -1e4,
  knob = null;

function makeSwitch() {
  const s = document.createElement('input');
  s.type = 'checkbox';
  s.setAttribute('switch', '');
  s.tabIndex = -1;
  s.setAttribute('aria-hidden', 'true');
  s.className = 'tick';
  s.style.cssText = REST;
  return s;
}
/** Before iOS 26.5 a script could press a switch by itself, which also works as a finger lifts. Null on anything newer. */
function oldKnob() {
  const l = document.createElement('label'),
    s = makeSwitch();
  let real = false;
  l.append(s);
  l.hidden = true;
  l.addEventListener('click', e => {
    real = e.isTrusted;
    e.stopPropagation();
  });
  document.documentElement.append(l);
  l.click();
  if (real) return l;
  l.remove();
  return null;
}
if (iphone) {
  knob = oldKnob();
  for (const e of ['touchstart', 'touchend', 'click'])
    addEventListener(
      e,
      o => {
        if (o.isTrusted) touched = performance.now();
      },
      { capture: true, passive: true },
    );
}

/** Feel an effect, for this long if given. On a new iPhone it only lands while a finger is moving on the game, however slightly. */
export function buzz(name, long) {
  const feel = long ?? FEEL[name],
    now = performance.now();
  if (!feel || document.hidden) return;
  if (shakes) {
    if (now - last < 45) return;
    last = now;
    navigator.vibrate(feel);
    return;
  }
  if (!iphone) return;
  if (knob && now - touched < 900) {
    if (now - last < 45) return;
    last = now;
    knob.click();
    owed = (TIMES[name] ?? 1) - 1;
  } else owed = Math.max(owed, TIMES[name] ?? 1);
  due = now;
}

/** Puts the switch under the finger: a quarter of the way along it, or three quarters. Going from one to the other is a tick. */
function place(d) {
  const left = d.x - d.box.getBoundingClientRect().left - WIDE * (d.far ? 0.75 : 0.25);
  d.s.style.cssText = `position:absolute;top:0;left:${left}px;width:${WIDE}px;height:8px;pointer-events:none;`;
  void d.s.offsetWidth;
}

/** The thing that takes the game's touches: the canvas itself, or on an iPhone the switch laid over it. */
export function touchPad(canvas) {
  drag = null;
  if (!iphone) return canvas;
  const box = document.createElement('div'),
    s = makeSwitch();
  box.className = 'pad';
  box.append(s);
  canvas.after(box);
  let back = 0;
  const listen = (type, fn) => box.addEventListener(type, fn, { capture: true, passive: true });
  const mine = e => [...e.changedTouches].find(t => t.identifier === drag?.id);
  // The press is heard just before its touch starts, so anything asked for earlier is forgotten here and not below.
  listen('pointerdown', () => {
    owed = 0;
  });
  listen('touchstart', e => {
    if (drag || e.targetTouches.length !== 1) return;
    const t = e.changedTouches[0];
    clearTimeout(back);
    // A quick tap leaves the switch on, and Safari never ticks for a finger moving on one that starts out on.
    s.checked = false;
    drag = { box, s, id: t.identifier, x: t.clientX, far: false, at: performance.now(), stamp: e.timeStamp };
    place(drag);
  });
  listen('touchmove', e => {
    const t = mine(e);
    if (!t) return;
    const now = performance.now();
    drag.x = t.clientX;
    if (owed && now - drag.at >= HOLD && now - last >= GAP) {
      if (now - due < 450) {
        drag.far = !drag.far;
        last = now;
        owed--;
      } else owed = 0;
    }
    place(drag);
  });
  const end = e => {
    if (!mine(e)) return;
    const { at, stamp } = drag,
      now = performance.now(),
      tap = e.type === 'touchend' && owed && !knob && e.timeStamp - stamp < 180;
    drag = null;
    owed = 0;
    // A quick tap goes on to press the switch, which is its tick. After a longer hold the switch steps aside, so letting go does nothing.
    s.style.cssText = tap ? REST : 'display:none';
    void s.offsetWidth;
    if (!tap)
      back = setTimeout(
        () => {
          s.style.cssText = REST;
        },
        Math.max(0, at + HOLD + 50 - now),
      );
  };
  listen('touchend', end);
  listen('touchcancel', end);
  return box;
}
/** A button that ticks when pressed. The press lands on the switch and carries on to the button. */
export function ticks(button) {
  if (iphone && !knob) button.append(makeSwitch());
  else
    button.addEventListener('click', () => {
      if (shakes) navigator.vibrate(12);
      else knob?.click();
    });
  return button;
}
