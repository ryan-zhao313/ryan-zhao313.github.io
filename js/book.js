import { ALL, TIERS, drawItem, fitFish, cm } from './creatures.js';
import { sound, book, buildNav, arrive, soundButton, getDay, calm, signal, PLACES } from './core.js';
import { openCard, hideCard } from './card.js';

document.documentElement.dataset.time = getDay().time;
buildNav('book');
document.getElementById('controls').append(soundButton());
sound.setup('home', { ...getDay(), weather: 'clear' });
const pages = document.getElementById('pages'),
  views = [],
  small = matchMedia('(max-width: 760px), (max-height: 520px)');

function render() {
  const have = book.all();
  eye.disconnect();
  pages.replaceChildren();
  views.length = 0;
  hideCard();
  const met = ALL.filter(i => have[i.id]).length;
  document.getElementById('count').textContent =
    met === 0
      ? `Nobody yet. There are ${ALL.length} to meet.`
      : met === ALL.length
        ? `All ${ALL.length}. You've met everyone.`
        : `${met} met so far, ${ALL.length - met} still out there.`;
  document.getElementById('forget').hidden = met === 0;
  for (const [place, label] of PLACES.filter(([id]) => id !== 'book')) {
    const items = ALL.filter(i => i.place === place),
      sec = document.createElement('section'),
      h = document.createElement('h2'),
      a = document.createElement('a'),
      list = document.createElement('ul');
    a.href = `${place}.html`;
    a.textContent = label;
    h.append(a);
    sec.append(h, list);
    for (const item of items) {
      const got = have[item.id],
        li = document.createElement('li'),
        pic = document.createElement('canvas'),
        n = document.createElement('h3'),
        p = document.createElement('p');
      pic.width = 360;
      pic.height = 220;
      pic.setAttribute('aria-hidden', 'true');
      li.className = got ? 'met' : 'unmet';
      const v = { pic, item, got, seen: false, t: Math.random() * 9 },
        title = got ? item.name : 'Not met yet',
        note = got ? item.note : hintFor(item),
        facts = got && factsOf(item, got);
      li.append(pic, n);
      if (small.matches) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = title;
        b.addEventListener('click', () => look(v, { title, note, facts }, b));
        n.append(b);
      } else {
        n.textContent = title;
        p.textContent = note;
        li.append(p);
        if (facts) {
          const f = document.createElement('p');
          f.className = 'facts';
          f.textContent = facts;
          li.append(f);
        }
      }
      list.append(li);
      views.push(v);
    }
    pages.append(sec);
  }
  views.forEach(v => {
    paint(v);
    eye.observe(v.pic);
  });
}
function factsOf(item, got) {
  const tier = TIERS[item.tier]?.[0];
  return (
    (tier ? `${tier}, caught ` : item.place === 'lake' ? 'Caught ' : 'Put back ') +
    `${got.n === 1 ? 'once' : got.n === 2 ? 'twice' : `${got.n} times`}` +
    (got.best ? `, biggest ${cm(got.best)}` : '')
  );
}
let from = null;
/** Small screens show only pictures and names, so a tap opens the rest. */
function look(v, words, button) {
  from = button;
  openCard({
    ...words,
    action: 'Close',
    done: shut,
    paint(c, t) {
      c.scale(1.3, 1.3);
      draw(c, v, calm ? 0 : t);
      if (!v.got) shade(c, 640, 300);
    },
  });
}
function shut() {
  hideCard();
  from?.focus({ preventScroll: true });
}
function hintFor(i) {
  if (i.tier === 'mystery') return 'Only ever seen as a shadow.';
  if (i.golden) return 'Swims by now and then. Look for sparkles.';
  if (i.when?.includes('night')) return 'Comes out at night.';
  if (i.when) return 'Likes early morning and evening.';
  if (i.weather) return { rain: 'Likes the rain.', petals: 'Follows the blossom.', mist: 'Comes out in the mist.' }[i.weather[0]];
  return {
    fish: i.tier === 'legendary' ? 'Hardly ever seen.' : i.tier === 'rare' ? 'Rarely seen.' : 'Somewhere in the lake.',
    beast: 'Out on the hill.',
    shape: 'Fell out of the sky.',
  }[i.kind];
}
function paint(v) {
  const c = v.pic.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, 360, 220);
  c.translate(180, 110);
  draw(c, v, v.t);
  if (!v.got) shade(c, 360, 220);
}
function draw(c, { item, got }, t) {
  // Stars are too pale for the page by day, so they bring their own bit of night.
  if (got && item.kind === 'shape') {
    c.fillStyle = '#223390';
    c.beginPath();
    c.roundRect(-178, -108, 356, 216, 32);
    c.fill();
  }
  c.rotate(-0.1);
  drawItem(c, item, t, { fish: item.kind === 'fish' && fitFish(item, 270, 185), beast: 170, shape: 270 }[item.kind]);
}
/** Turns what is drawn into a flat shadow. */
function shade(c, w, h) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ghost');
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
}
const eye = new IntersectionObserver(es =>
  es.forEach(e => {
    const v = views.find(o => o.pic === e.target);
    if (v) v.seen = e.isIntersecting;
  }),
);
const gone = signal();
/* The browser keeps this script after the page has gone, so let go of the pictures. */
gone.addEventListener('abort', () => {
  eye.disconnect();
  for (const v of views) v.pic.width = 0;
  views.length = 0;
});
let last = 0,
  frame = 0;
const loop = now => {
  if (gone.aborted) return;
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frame++;
  views.forEach((v, i) => {
    if (!v.seen || !v.got) return;
    v.t += dt;
    // A phone shows over twenty at once, so half of them are drawn each frame.
    if (!small.matches || (i + frame) % 2) paint(v);
  });
};
if (!calm) requestAnimationFrame(loop);
const forget = document.getElementById('forget');
let sure = 0;
forget.addEventListener('click', () => {
  if (!sure) {
    forget.textContent = 'Press again to forget everyone';
    sure = setTimeout(() => {
      sure = 0;
      forget.textContent = 'Forget everyone';
    }, 3500);
  } else {
    clearTimeout(sure);
    sure = 0;
    forget.textContent = 'Forget everyone';
    book.clear();
    render();
  }
});
small.addEventListener('change', render, { signal: gone });
addEventListener(
  'keydown',
  e => {
    if (e.key === 'Escape' && !document.getElementById('card').hidden) shut();
  },
  { signal: gone },
);
render();
arrive();
addEventListener(
  'pageshow',
  e => {
    if (e.persisted) render();
  },
  { signal: gone },
);
