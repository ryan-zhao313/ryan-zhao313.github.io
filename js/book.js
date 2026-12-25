import { ALL, TIERS, drawItem, fitFish, cm } from './creatures.js';
import { sound, book, buildNav, arrive, soundButton, getDay, calm, signal, PLACES } from './core.js';

document.documentElement.dataset.time = getDay().time;
buildNav('book');
document.getElementById('controls').append(soundButton());
sound.setup('home', { ...getDay(), weather: 'clear' });
const pages = document.getElementById('pages'),
  views = [];

function render() {
  const have = book.all();
  eye.disconnect();
  pages.replaceChildren();
  views.length = 0;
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
      n.textContent = got ? item.name : 'Not met yet';
      p.textContent = got ? item.note : hintFor(item);
      li.append(pic, n, p);
      if (got) {
        const f = document.createElement('p');
        f.className = 'facts';
        const tier = TIERS[item.tier]?.[0];
        f.textContent =
          (tier ? `${tier}, caught ` : item.place === 'lake' ? 'Caught ' : 'Put back ') +
          `${got.n === 1 ? 'once' : got.n === 2 ? 'twice' : `${got.n} times`}` +
          (got.best ? `, biggest ${cm(got.best)}` : '');
        li.append(f);
      }
      list.append(li);
      views.push({ pic, item, got, seen: false, t: Math.random() * 9 });
    }
    pages.append(sec);
  }
  views.forEach(v => {
    paint(v);
    eye.observe(v.pic);
  });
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
  c.rotate(-0.1);
  const L = { fish: v.item.kind === 'fish' && fitFish(v.item, 270, 185), beast: 170, shape: 270 }[v.item.kind];
  drawItem(c, v.item, v.t, L);
  if (!v.got) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ghost');
    c.fillRect(0, 0, 360, 220);
  }
}
const eye = new IntersectionObserver(es =>
  es.forEach(e => {
    const v = views.find(o => o.pic === e.target);
    if (v) v.seen = e.isIntersecting;
  }),
);
const gone = signal();
let last = 0;
const loop = now => {
  if (gone.aborted) return;
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const v of views)
    if (v.seen && v.got) {
      v.t += dt;
      paint(v);
    }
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
render();
arrive();
addEventListener(
  'pageshow',
  e => {
    if (e.persisted) render();
  },
  { signal: gone },
);
