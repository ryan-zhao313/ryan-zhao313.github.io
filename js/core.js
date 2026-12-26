import { TAU, clamp, lerp, smooth, angleTo, rng, store } from './math.js';
import { sound } from './sound.js';
import { touchPad, ticks, coarse } from './haptics.js';
import { drawTree } from './scenery.js';
import { buildCursorPicker } from './cursor.js';
export { TAU, clamp, lerp, smooth, angleTo, rng, sound };

export const Tap = coarse ? 'Tap' : 'Click';
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function makeNoise(seed) {
  const h = (x, y) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed | 0, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      xf = x - xi,
      yf = y - yi;
    const u = xf * xf * (3 - 2 * xf),
      v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
  };
}

/* ---------- the day: shared by every page until you ask for a new one ---------- */

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const PALETTES = {
  dawn: {
    deep: '#5b8fe0',
    mid: '#7fb0f0',
    shallow: '#b5d8fb',
    foam: '#ffffff',
    sand: '#ffe0d2',
    soil: '#d98f86',
    a: '#a6dc93',
    b: '#9cd589',
    shade: 'rgba(52,34,110,.2)',
    cast: [16, 14],
  },
  day: {
    deep: '#1590e2',
    mid: '#2fb0f0',
    shallow: '#74dcf7',
    foam: '#ffffff',
    sand: '#ffe6a6',
    soil: '#d9995c',
    a: '#8bdb70',
    b: '#81d366',
    shade: 'rgba(20,34,110,.2)',
    cast: [10, 14],
  },
  evening: {
    deep: '#5b46b8',
    mid: '#7d5bd0',
    shallow: '#f28fae',
    foam: '#ffe9d6',
    sand: '#ffd08f',
    soil: '#c25a63',
    a: '#e0b35a',
    b: '#d9a94f',
    shade: 'rgba(70,20,90,.24)',
    cast: [-18, 14],
  },
  night: {
    deep: '#18246f',
    mid: '#223390',
    shallow: '#3558bd',
    foam: '#a9c4ff',
    sand: '#7f86c9',
    soil: '#3f3f8f',
    a: '#23707f',
    b: '#206876',
    shade: 'rgba(8,8,50,.35)',
    cast: [10, 14],
  },
};
const WEATHER_WORDS = { clear: 'clear', rain: 'light rain', mist: 'mist', petals: 'blossom on the wind' };
const TIME_WORDS = { dawn: 'Early morning', day: 'Midday', evening: 'Evening', night: 'Night' };

const often = shares => Object.entries(shares).flatMap(([name, n]) => Array(n).fill(name));
const TIMES = often({ dawn: 3, day: 7, evening: 3, night: 1 }),
  WEATHERS = often({ clear: 7, mist: 2, petals: 2, rain: 1 });
const timeOf = seed => rng(seed * 7919).pick(TIMES);
export function getDay() {
  const asked = Number(new URLSearchParams(location.search).get('day'));
  let seed = Number.isInteger(asked) && asked > 0 ? asked : store.get('sessionStorage', 'pib-day', 0);
  if (!seed) seed = 1 + Math.floor(Math.random() * 99999);
  store.set('sessionStorage', 'pib-day', seed);
  const time = timeOf(seed),
    r = rng(seed * 7919);
  r();
  const weather = r.pick(WEATHERS);
  return { seed, time, weather, words: `${TIME_WORDS[time]}, ${WEATHER_WORDS[weather]}` };
}
const root = document.documentElement,
  skyOf = name => PALETTES[{ stars: 'night', fleet: 'day' }[name] ?? getDay().time].mid;
const keepSky = sky => {
  try {
    sessionStorage.setItem('pib-curtain', sky);
  } catch {
    /* the next page falls back to the water */
  }
};
/* What belongs to the page on show. It ends when another page takes its place. */
let life = new AbortController(),
  trip = 0,
  starting;
export const signal = () => life.signal;
const on = (target, type, fn) => target.addEventListener(type, fn, { signal: life.signal });
const VERSION = new URL(import.meta.url).searchParams.get('v'),
  ran = new Set([document.querySelector('script[type=module]')?.src]);
const nameOf = path => path.split('/').pop().replace('.html', '');
/** Fades out and swaps the next page into this one. Phones only let sound carry on while the page itself stays. */
async function travel(sky, url, how) {
  const mine = ++trip,
    faded = new Promise(go => {
      setTimeout(go, 1200);
      root.addEventListener(
        'animationend',
        e => {
          if (e.animationName === 'curtain') go();
        },
        { signal: life.signal },
      );
    });
  keepSky(sky);
  root.style.setProperty('--curtain', sky);
  root.dataset.curtain = 'shut';
  sound.leave();
  try {
    const [html] = await Promise.all([fetch(url).then(r => (r.ok ? r.text() : Promise.reject(r.status))), faded, starting]);
    if (mine !== trip) return;
    const next = new DOMParser().parseFromString(html, 'text/html'),
      src = new URL(next.querySelector('script[type=module]').getAttribute('src'), url);
    if (src.searchParams.get('v') !== VERSION) throw new Error('A newer version is out');
    life.abort();
    life = new AbortController();
    if (how) history[how](null, '', url);
    document.title = next.title;
    document.body.className = next.body.className;
    document.body.replaceChildren(...next.body.childNodes);
    scrollTo(0, 0);
    root.dataset.curtain = 'held';
    // A script runs once per address, so a page seen before needs a new one to start afresh.
    if (ran.has(src.href)) src.searchParams.set('n', trip);
    ran.add(src.href);
    // The next trip waits for this, or a slow page could set itself up inside the one after it.
    starting = import(src.href);
    await starting;
    // Keys and screen readers start from the new page, not from nowhere.
    if (mine === trip && document.activeElement === document.body) {
      const top = document.querySelector('#play:not([aria-hidden])') ?? document.querySelector('h1');
      if (top && top.id !== 'play') top.tabIndex = -1;
      top?.focus({ preventScroll: true });
    }
  } catch {
    if (mine === trip) {
      if (how === 'pushState') location.href = url;
      else if (how) location.replace(url);
      else location.reload();
    }
  }
}
addEventListener('popstate', () => travel(skyOf(nameOf(location.pathname)), location.href));
export const arrive = () =>
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (root.dataset.curtain === 'held') root.dataset.curtain = 'open';
    }),
  );
export function newDay(time) {
  if (root.dataset.curtain === 'shut') return;
  const before = getDay();
  let seed;
  do seed = 1 + Math.floor(Math.random() * 99999);
  while (timeOf(seed) === before.time);
  store.set('sessionStorage', 'pib-day', seed);
  const url = new URL(location.href);
  url.searchParams.delete('day');
  travel(PALETTES[time ?? timeOf(seed)].mid, url.href, 'replaceState');
}

export const book = {
  all: () => store.get('localStorage', 'pib-book', {}),
  add(id, size = 0) {
    const all = book.all(),
      was = all[id];
    all[id] = { n: (was?.n ?? 0) + 1, best: Math.max(was?.best ?? 0, size) };
    store.set('localStorage', 'pib-book', all);
    return !was;
  },
  clear: () => {
    try {
      localStorage.removeItem('pib-book');
    } catch {
      /* nothing saved */
    }
  },
};

/* ---------- ground and water ---------- */

const VERT = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAG = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec2 uv;
uniform vec2 uWorld,uTexel;
uniform float uT,uSeed,uMist;
uniform sampler2D uLand;
uniform vec3 deep,mid,shallow,foam,sand,soil,gA,gB;
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float tap(vec2 q){vec4 c=texture2D(uLand,q);return (c.r*256.+c.a)/257.;}
float H(vec2 p){vec2 q=p/uWorld,e=uTexel*1.1;return (tap(q+e)+tap(q-e)+tap(q+vec2(e.x,-e.y))+tap(q+vec2(-e.x,e.y)))*.5-1.;}
void main(){
  vec2 p=uv*uWorld;
  float h=H(p),up=H(p-vec2(0.,13.)),d=-max(h,up)+(vn(p*.007+uSeed)-.5)*.1;
  float f=max(fwidth(h),.0008),fd=max(fwidth(d),.0008);
  float lap=sin(uT*.45)*.006;
  vec3 col=mix(shallow,mid,smoothstep(-fd,fd,d-.15-lap));
  col=mix(col,deep,smoothstep(-fd,fd,d-.36+lap));
  col=mix(foam,col,smoothstep(-f,f,-max(h,up)-.026-lap));
  col=mix(col,soil,smoothstep(-f,f,up));
  vec3 grass=mix(gA,gB,smoothstep(-.01,.01,vn(p*.0036+uSeed*2.)-.52));
  vec3 top=mix(sand,grass,smoothstep(-f,f,h-.075));
  col=mix(col,top,smoothstep(-f,f,h));
  float m=vn(p*.0045+vec2(uT*.02,0.))*.7+vn(p*.011-vec2(uT*.015,0.))*.3;
  col=mix(col,foam,uMist*(.1+.3*smoothstep(.3,.8,m)*smoothstep(f,-f,h)));
  gl_FragColor=vec4(col,1.);
}`;

class Ground {
  constructor(canvas, pal, day) {
    this.canvas = canvas;
    this.pal = pal;
    this.day = day;
    const gl = (this.gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }));
    if (!gl) {
      this.flat = canvas.getContext('2d');
      return;
    }
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const init = () => {
      gl.getExtension('OES_standard_derivatives');
      const pr = (this.pr = gl.createProgram());
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(pr);
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      this.u = new Proxy({}, { get: (c, k) => (c[k] ??= gl.getUniformLocation(pr, k)) });
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.uniform1i(this.u.uLand, 0);
      this.colour();
      gl.uniform1f(this.u.uSeed, (this.day.seed % 97) * 0.37);
      gl.uniform1f(this.u.uMist, this.day.weather === 'mist' ? 1 : 0);
    };
    init();
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      this.lost = true;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      init();
      this.lost = false;
      if (this.map) this.setMap(this.map, this.w, this.h, this.W, this.H);
    });
  }
  colour() {
    const { a: gA, b: gB, deep, mid, shallow, foam, sand, soil } = this.pal;
    for (const [k, v] of Object.entries({ deep, mid, shallow, foam, sand, soil, gA, gB })) this.gl.uniform3fv(this.u[k], hex(v));
  }
  /** Changes the colours while the page stays. */
  tint(pal) {
    this.pal = pal;
    if (this.flat) this.map && this.paintFlat(this.map);
    else if (!this.lost) this.colour();
  }
  setMap(map, w, h, W, H) {
    Object.assign(this, { map, w, h, W, H });
    if (this.flat) return this.paintFlat(map);
    const bytes = new Uint8Array(w * h * 2);
    for (let i = 0; i < map.length; i++) {
      const v = Math.round(clamp(map[i] * 0.5 + 0.5) * 65535);
      bytes[i * 2] = v >> 8;
      bytes[i * 2 + 1] = v & 255;
    }
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, w, h, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, bytes);
    gl.uniform2f(this.u.uWorld, W, H);
    gl.uniform2f(this.u.uTexel, 1 / w, 1 / h);
  }
  paintFlat(map) {
    const small = document.createElement('canvas');
    small.width = this.w;
    small.height = this.h;
    const c = small.getContext('2d'),
      img = c.createImageData(this.w, this.h),
      p = this.pal;
    map.forEach((v, i) => {
      const col = hex(v > 0.075 ? p.a : v > 0 ? p.sand : v > -0.15 ? p.shallow : v > -0.36 ? p.mid : p.deep);
      for (let k = 0; k < 3; k++) img.data[i * 4 + k] = col[k] * 255;
      img.data[i * 4 + 3] = 255;
    });
    c.putImageData(img, 0, 0);
    this.flat.drawImage(small, 0, 0, this.canvas.width, this.canvas.height);
  }
  draw(t) {
    if (this.flat || this.lost) return;
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.u.uT, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/* ---------- the stage: sizes, input, loop, weather and controls ---------- */

export function stage(name, scene) {
  const day = getDay(),
    gone = life.signal;
  if (scene.time) day.time = scene.time;
  if (scene.weather) day.weather = scene.weather;
  const pal = PALETTES[day.time];
  document.documentElement.dataset.time = day.time;
  const back = document.getElementById('ground'),
    front = document.getElementById('play');
  const ctx = front.getContext('2d'),
    pad = touchPad(front);
  const ground = new Ground(back, pal, day);
  const r = rng(day.seed * 31 + name.length * 977);
  let rings = [];
  gone.addEventListener('abort', () => {
    ground.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    front.width = 0;
  });
  const world = {
    name,
    day,
    pal,
    r,
    W: 0,
    H: 0,
    t: 0,
    ctx,
    pointer: { x: 0, y: 0, vx: 0, vy: 0, down: false, seen: false, keys: false },
    tint(to) {
      world.pal = to;
      ground.tint(to);
    },
    splash(x, y, rad = 14, amp = 1) {
      if (amp >= 0.5 && rings.length < 40) rings.push({ x, y, r: rad, t: 0 });
    },
    landAt(x, y) {
      const g = world.map,
        fx = clamp(x / world.W) * (g.w - 1.001),
        fy = clamp(y / world.H) * (g.h - 1.001),
        i = fx | 0,
        j = fy | 0,
        k = j * g.w + i;
      return lerp(lerp(g.d[k], g.d[k + 1], fx - i), lerp(g.d[k + g.w], g.d[k + g.w + 1], fx - i), fy - j);
    },
    uphill(x, y) {
      const e = world.W / 60,
        gx = world.landAt(x + e, y) - world.landAt(x - e, y),
        gy = world.landAt(x, y + e) - world.landAt(x, y - e),
        l = Math.hypot(gx, gy) || 1;
      return [gx / l, gy / l];
    },
    /** A random spot that satisfies the height test; falls back to the best one tried. */
    spot(lo, hi, test = () => true) {
      let best = null,
        miss = Infinity;
      for (let i = 0; i < 400; i++) {
        const x = r.range(0.06, 0.94) * world.W,
          y = r.range(0.1, 0.9) * world.floor,
          h = world.landAt(x, y);
        const off = Math.max(0, lo - h, h - hi) + (test(x, y) ? 0 : 1);
        if (off === 0) return { x, y };
        if (off < miss) {
          miss = off;
          best = { x, y };
        }
      }
      return best;
    },
    hint(text) {
      const el = document.getElementById('hint');
      if (gone.aborted || !el || el.textContent === text) return;
      el.textContent = text;
      if (!calm)
        el.animate(
          [
            { opacity: 0, transform: 'translateY(6px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 260, easing: 'ease-out' },
        );
    },
  };

  let sharp = 1,
    frames = -120,
    spent = 0,
    stale = 1,
    slow = 0,
    easy = 0,
    rises = 0,
    trial = null,
    settled = false;
  function sharpen() {
    const cw = front.clientWidth,
      ch = front.clientHeight,
      dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (cw * ch))) * sharp,
      gd = Math.min(dpr, Math.sqrt(1.9e6 / (cw * ch)) * sharp);
    front.width = Math.round(cw * dpr);
    front.height = Math.round(ch * dpr);
    back.width = Math.round(cw * gd);
    back.height = Math.round(ch * gd);
    world.px = dpr * world.scale;
    stale = 1;
  }
  /** Softens the picture only when the page has been slow for a few seconds and it truly helps, and sharpens it again once all is smooth. */
  function keepUp(ms) {
    if (settled) return;
    if (ms > 400) {
      frames = -60;
      spent = slow = 0;
      return;
    }
    if (++frames <= 0) return;
    spent += ms;
    if (frames < 50) return;
    const mean = spent / frames;
    frames = spent = 0;
    const set = to => {
      sharp = to;
      slow = easy = 0;
      frames = -10;
      sharpen();
    };
    if (trial) {
      const { was, before } = trial;
      trial = null;
      if (mean > before * 0.85) {
        settled = true;
        set(was);
        return;
      }
    }
    slow = mean > 24 ? slow + 1 : 0;
    easy = mean < 18 ? easy + 1 : 0;
    if (slow === 3 && sharp > 0.5) {
      trial = { was: sharp, before: mean };
      set(sharp > 0.75 ? 0.7 : 0.5);
    } else if (easy === 5 && sharp < 1 && rises < 2) {
      rises++;
      set(sharp < 0.7 ? 0.7 : 1);
    }
  }
  function resize() {
    const cw = front.clientWidth,
      ch = front.clientHeight,
      oldW = world.W,
      oldH = world.H,
      oldS = world.scale;
    const s = Math.max(Math.min(cw, ch) < 520 ? (scene.near ?? 0.6) : 0.6, Math.sqrt((cw * ch) / (1440 * 900)));
    world.scale = s;
    world.W = cw / s;
    world.H = ch / s;
    world.tall = ch > cw * 1.05;
    // How much there is goes by the device, so a narrow window on a computer still gets everything.
    world.small = world.tall && Math.min(screen.width, screen.height) < 520;
    if (oldW) {
      P.x *= oldS / s;
      P.y *= oldS / s;
    }
    // On a phone the caption, two lines of it, and the tabs cover the bottom.
    const tabs = document.getElementById('places')?.getBoundingClientRect().top ?? 0;
    world.floor = tabs > ch / 2 ? (tabs - 78) / s : world.H;
    sharpen();
    const w = 240,
      h = Math.max(60, Math.round((w * world.H) / world.W)),
      d = new Float32Array(w * h);
    const noise = makeNoise(day.seed + name.length * 13);
    scene.shape?.(world, rng(day.seed * 17 + name.length));
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++)
        d[j * w + i] = clamp(scene.land(((i + 0.5) / w) * world.W, ((j + 0.5) / h) * world.H, world, noise), -1, 1);
    world.map = { d, w, h };
    ground.setMap(d, w, h, world.W, world.H);
    plant();
    if (oldW) scene.resized?.(world, world.W / oldW, world.H / oldH);
  }

  const P = world.pointer;
  const place = e => {
    const x = e.clientX / world.scale,
      y = e.clientY / world.scale;
    P.vx += x - P.x;
    P.vy += y - P.y;
    P.x = x;
    P.y = y;
    P.keys = false;
  };
  pad.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary) return;
    if (pad === front) e.preventDefault();
    document.body.classList.remove('keys');
    P.touch = e.pointerType !== 'mouse';
    front.focus({ preventScroll: true });
    if (!P.seen || e.pointerType !== 'mouse') {
      P.x = e.clientX / world.scale;
      P.y = e.clientY / world.scale;
    }
    place(e);
    P.vx = P.vy = 0;
    P.down = P.seen = true;
    try {
      if (pad === front) front.setPointerCapture(e.pointerId);
    } catch {
      /* pointer already gone */
    }
    scene.press?.(world);
  });
  on(window, 'pointermove', e => {
    if (e.isPrimary) {
      place(e);
      if (!P.seen) {
        P.vx = P.vy = 0;
      }
      P.seen = true;
    }
  });
  const lift = () => {
    if (P.down) {
      P.down = false;
      scene.release?.(world);
    }
  };
  for (const e of ['pointerup', 'pointercancel'])
    on(window, e, o => {
      if (o.isPrimary) lift();
    });
  pad.addEventListener('contextmenu', e => e.preventDefault());

  const held = new Set(),
    ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const wakeKeys = () => {
    P.keys = true;
    P.touch = false;
    if (!P.seen) {
      P.x = world.W / 2;
      P.y = world.H / 2;
      P.seen = true;
    }
  };
  on(window, 'keydown', e => {
    // Screenshot shortcuts start with one of these, and should not draw the focus ring.
    if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) document.body.classList.add('keys');
    if (e.target.closest?.('a,button') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (ARROWS[e.key]) {
      e.preventDefault();
      held.add(e.key);
      wakeKeys();
    } else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      wakeKeys();
      if (!P.down) {
        P.down = true;
        scene.press?.(world);
      }
    }
  });
  on(window, 'keyup', e => {
    held.delete(e.key);
    if (e.key === ' ' || e.key === 'Enter') lift();
  });
  on(window, 'blur', () => {
    held.clear();
    lift();
  });

  sound.setup(name, day);
  on(window, 'pageshow', e => {
    if (e.persisted && store.get('sessionStorage', 'pib-day', day.seed) !== day.seed) location.reload();
  });
  buildControls(name, day, scene);

  /** Trees stand on the land near the edges and lean away when the pointer brushes past. */
  function plant() {
    const q = rng(day.seed * 41 + name.length),
      many = scene.trees ?? 16;
    world.trees = [];
    for (let i = 0; i < many * 30 && world.trees.length < many; i++) {
      const x = q.range(0.01, 0.99) * world.W,
        y = q.range(0.04, 1.03) * world.H,
        size = q.range(60, 104) * (world.tall ? 0.9 : 1);
      if (
        world.landAt(x, y) < 0.2 ||
        world.landAt(x, y + 14) < 0.12 ||
        world.trees.some(o => Math.hypot(o.x - x, (o.y - y) * 1.3) < 88) ||
        !(scene.treeAt?.(x, y, world) ?? true)
      )
        continue;
      world.trees.push({
        x,
        y,
        L: size,
        kind: q.pick(['round', 'round', 'tall', 'pine', 'bush']),
        tone: q.int(0, 2),
        t: q.range(0, 9),
        lean: 0,
        v: 0,
      });
    }
    world.trees.sort((m, n) => m.y - n.y);
  }
  world.drawTree = o => {
    ctx.save();
    ctx.translate(o.x, o.y);
    drawTree(ctx, o, day.time, calm ? 0 : world.t, pal);
    ctx.restore();
  };
  function sway(dt) {
    for (const o of world.trees) {
      const dx = o.x - P.x,
        dy = o.y - o.L * 0.5 - P.y;
      if (P.seen && Math.hypot(dx, dy) < o.L * 0.7) o.v += clamp(P.vx, -30, 30) * 0.09;
      o.v += -o.lean * 60 * dt;
      o.v *= Math.exp(-dt * 4);
      o.lean = clamp(o.lean + o.v * dt, -0.5, 0.5);
    }
  }
  const bits = Array.from({ length: day.weather === 'petals' ? (calm ? 14 : 46) : 0 }, () => ({
    x: r(),
    y: r(),
    z: r.range(0.5, 1.4),
    a: r.range(0, TAU),
  }));
  let drops = [];

  function weather(dt) {
    if (day.weather === 'rain') {
      const n = ((calm ? 12 : 42) * dt * world.W * world.H) / 1.3e6;
      for (let k = Math.random() < n % 1 ? Math.ceil(n) : Math.floor(n); k > 0; k--) {
        const x = Math.random() * world.W,
          y = Math.random() * world.H,
          wet = world.landAt(x, y) < 0;
        drops.push({ x, y, t: 0, wet });
      }
      drops = drops.filter(d => (d.t += dt * 2.6) < 1);
      ctx.lineWidth = 1.6;
      for (const d of drops) {
        ctx.globalAlpha = (1 - d.t) * 0.6;
        ctx.strokeStyle = pal.foam;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.wet ? 3 + d.t * 11 : 2 + d.t * 4, d.wet ? 3 + d.t * 11 : 1.5 + d.t * 2, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    for (const b of bits) {
      b.x += dt * 0.035 * b.z;
      b.y += dt * (0.012 + Math.sin(world.t + b.a) * 0.012) * b.z;
      b.a += dt * b.z;
      if (b.x > 1.05) {
        b.x = -0.05;
        b.y = Math.random();
      }
      if (b.y > 1.05) b.y = -0.05;
      const x = b.x * world.W,
        y = b.y * world.H,
        s = 7 * b.z;
      for (const under of [1, 0]) {
        ctx.save();
        ctx.translate(x + under * 14 * b.z, y + under * 20 * b.z);
        ctx.rotate(b.a);
        ctx.scale(1, 0.5 + 0.5 * Math.abs(Math.sin(b.a * 1.7)));
        ctx.fillStyle = under ? 'rgba(20,30,60,.13)' : b.z > 1 ? '#ffd9e4' : '#fff2f4';
        ctx.beginPath();
        ctx.moveTo(-s, 0);
        ctx.quadraticCurveTo(0, -s, s, 0);
        ctx.quadraticCurveTo(0, s, -s, 0);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  let last = 0,
    stopped = false;
  function tick(now) {
    if (stopped || gone.aborted) return;
    requestAnimationFrame(tick);
    /* Half speed while another app has the focus. */
    const away = !document.hasFocus();
    if (away && now - last < 30) return;
    if (away) {
      frames = -60;
      spent = slow = 0;
    } else keepUp(now - last);
    const dt = Math.min((now - last) / 1000 || 0, 0.05);
    last = now;
    advance(dt);
  }
  function advance(dt) {
    world.t += dt;
    if (held.size) {
      let dx = 0,
        dy = 0;
      for (const k of held) {
        dx += ARROWS[k][0];
        dy += ARROWS[k][1];
      }
      const l = Math.hypot(dx, dy) || 1,
        step = 460 * dt;
      const nx = clamp(P.x + (dx / l) * step, 0, world.W),
        ny = clamp(P.y + (dy / l) * step, 0, world.H);
      P.vx += nx - P.x;
      P.vy += ny - P.y;
      P.x = nx;
      P.y = ny;
    }
    sway(dt);
    ctx.setTransform(world.px, 0, 0, world.px, 0, 0);
    ctx.clearRect(0, 0, world.W, world.H);
    scene.update(world, dt);
    rings = rings.filter(o => (o.t += dt * 1.1) < 1);
    ctx.strokeStyle = pal.foam;
    for (const o of rings) {
      const k = 1 - (1 - o.t) ** 3,
        R = o.r * (0.5 + k * 1.3);
      ctx.globalAlpha = (1 - o.t) * 0.75;
      ctx.lineWidth = 3.2 * (1 - o.t) + 0.6;
      ctx.beginPath();
      ctx.ellipse(o.x, o.y, R, R * 0.72, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    scene.draw(world, dt);
    if (!scene.sorts) world.trees.forEach(world.drawTree);
    if (day.time === 'night' || day.time === 'evening') {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = day.time === 'night' ? 'rgba(12,30,66,.3)' : 'rgba(150,50,110,.12)';
      ctx.fillRect(0, 0, world.W, world.H);
      ctx.globalCompositeOperation = 'source-over';
    }
    scene.glow?.(world, dt);
    weather(dt);
    if (P.keys) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#10333f';
      ctx.beginPath();
      ctx.arc(P.x, P.y, P.down ? 13 : 18, 0, TAU);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
    }
    if ((stale += dt) > 0.03) {
      stale = 0;
      ground.draw(calm ? 0 : world.t);
    }
    P.vx = P.vy = 0;
  }

  let timer;
  on(window, 'resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => gone.aborted || resize(), 120);
  });
  resize();
  scene.start(world);
  requestAnimationFrame(now => {
    last = now;
    tick(now);
    arrive();
  });
  window.game = {
    world,
    scene,
    advance,
    freeze(v = true) {
      if (stopped && !v) {
        stopped = false;
        requestAnimationFrame(tick);
      }
      stopped = v;
    },
  };
  return world;
}

export const PLACES = [
  ['lake', 'Lake'],
  ['hill', 'Hill'],
  ['stars', 'Tarn'],
  ['book', 'Book'],
];

/** Moves the dark highlight to one tab. */
function here(name) {
  for (const a of document.querySelectorAll('#places a'))
    if (a.dataset.place === name) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
}
export function buildNav(name) {
  keepSky(skyOf(name));
  on(document, 'click', e => {
    const a = e.target.closest?.('a[href]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (a.getAttribute('aria-current') || root.dataset.curtain === 'shut') return;
    const to = nameOf(a.pathname);
    here(to);
    travel(skyOf(to), a.href, 'pushState');
  });
  const nav = document.getElementById('places');
  if (!nav) return;
  for (const [id, label] of PLACES) {
    const a = document.createElement('a');
    a.href = `${id}.html`;
    a.textContent = label;
    a.dataset.place = id;
    a.prepend(document.createElement('i'));
    nav.append(a);
  }
  here(name);
  on(window, 'pageshow', e => {
    if (e.persisted) here(name);
  });
}

const SPEAKER =
  '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="currentColor" d="M3.500 9.500h3.300L11.500 5.500v13L6.800 14.500H3.500z"/>';
const WAVES = '<path d="M15.200 9.200a4 4 0 0 1 0 5.600M18 6.400a8 8 0 0 1 0 11.200"/></svg>',
  CROSS = '<path d="M15.700 9.500l5 5M20.700 9.500l-5 5"/></svg>';
export function soundButton() {
  const s = document.createElement('button');
  s.type = 'button';
  s.className = 'round';
  s.setAttribute('aria-label', 'Sound');
  const icon = document.createElement('span');
  s.append(icon);
  const label = () => {
    icon.innerHTML = SPEAKER + (sound.on ? WAVES : CROSS);
    s.title = sound.on ? 'Turn sound off' : 'Turn sound on';
    s.setAttribute('aria-pressed', sound.on);
  };
  s.addEventListener('click', e => {
    sound.toggle();
    label();
    if (e.detail) s.blur();
  });
  label();
  return ticks(s);
}
function buildControls(name, day, scene) {
  buildNav(name);
  const box = document.getElementById('controls');
  if (!box) return;
  const d = document.createElement('button');
  d.type = 'button';
  d.textContent = scene.again ?? 'New day';
  d.addEventListener('click', () => newDay(scene.time));
  box.append(soundButton(), ticks(d));
  buildCursorPicker(box, life.signal);
  const words = document.getElementById('weather');
  if (words) {
    const [when, ...rest] = (scene.words ?? day.words).split(','),
      more = document.createElement('span');
    more.textContent = `,${rest.join(',')}`;
    words.append(when, more);
  }
}
