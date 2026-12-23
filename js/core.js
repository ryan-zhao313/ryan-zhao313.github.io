export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const angleTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
export const touch = matchMedia('(pointer: coarse)').matches;
export const Tap = touch ? 'Tap' : 'Click';
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function rng(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + r() * (hi - lo);
  r.int = (lo, hi) => Math.floor(r.range(lo, hi + 1));
  r.pick = list => list[Math.floor(r() * list.length)];
  r.shuffle = list => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };
  return r;
}

export function makeNoise(seed) {
  const h = (x, y) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed | 0, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
  };
}

/* ---------- the day: shared by every page until you ask for a new one ---------- */

const store = {
  get(area, key, fallback) { try { return JSON.parse(area.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(area, key, value) { try { area.setItem(key, JSON.stringify(value)); } catch { /* private mode: play on without saving */ } },
};

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const PALETTES = {
  dawn:    { deep: '#5f9fb4', shallow: '#f3d3cb', sand: '#f8e6d8', a: '#c3d4a8', b: '#cfdcb4', sun: '#fff0e2', shade: 'rgba(58,60,98,.28)', cast: [46, 26] },
  day:     { deep: '#2fa3b5', shallow: '#c4f2e2', sand: '#fbf2d5', a: '#aed593', b: '#bbdd9f', sun: '#ffffff', shade: 'rgba(16,62,76,.3)', cast: [12, 16] },
  evening: { deep: '#3b7391', shallow: '#ffd09c', sand: '#ffe2b8', a: '#b9c07c', b: '#c6ca88', sun: '#ffe3a6', shade: 'rgba(66,38,74,.36)', cast: [-50, 22] },
  night:   { deep: '#0e2342', shallow: '#2c6078', sand: '#5b7383', a: '#275354', b: '#2d5c5a', sun: '#cfe4ff', shade: 'rgba(2,8,24,.45)', cast: [18, 14] },
};
const WEATHER_WORDS = { clear: 'clear', rain: 'light rain', mist: 'mist', petals: 'blossom on the wind' };
const TIME_WORDS = { dawn: 'Early morning', day: 'Midday', evening: 'Evening', night: 'Night' };

export function getDay() {
  const asked = Number(new URLSearchParams(location.search).get('day'));
  let seed = Number.isInteger(asked) && asked > 0 ? asked : store.get(sessionStorage, 'pib-day', 0);
  if (!seed) seed = 1 + Math.floor(Math.random() * 99999);
  store.set(sessionStorage, 'pib-day', seed);
  const r = rng(seed * 7919);
  const time = r.pick(['dawn', 'day', 'day', 'evening', 'night']);
  const weather = r.pick(['clear', 'clear', 'rain', 'mist', 'petals']);
  return { seed, time, weather, words: `${TIME_WORDS[time]}, ${WEATHER_WORDS[weather]}` };
}
export function newDay() {
  const before = getDay();
  let seed, r;
  do {
    seed = 1 + Math.floor(Math.random() * 99999);
    r = rng(seed * 7919);
  } while (r.pick(['dawn', 'day', 'day', 'evening', 'night']) === before.time);
  store.set(sessionStorage, 'pib-day', seed);
  const url = new URL(location.href);
  url.searchParams.delete('day');
  location.replace(url);
}

export const book = {
  all: () => store.get(localStorage, 'pib-book', {}),
  add(id, size = 0) {
    const all = book.all(), was = all[id];
    all[id] = { n: (was?.n ?? 0) + 1, best: Math.max(was?.best ?? 0, size) };
    store.set(localStorage, 'pib-book', all);
    return !was;
  },
  clear: () => { try { localStorage.removeItem('pib-book'); } catch { /* nothing saved */ } },
};

/* ---------- sound: everything is synthesised ---------- */

export const sound = {
  on: store.get(localStorage, 'pib-sound', true),
  ctx: null,
  start(scene) {
    if (this.ctx || !this.on) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const c = this.ctx = new Ctx();
    this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(c.destination);
    this.out.gain.linearRampToValueAtTime(.8, c.currentTime + 1.5);
    this.echo = c.createDelay(1); this.echo.delayTime.value = .41;
    const fb = c.createGain(); fb.gain.value = .38;
    this.echo.connect(fb).connect(this.echo); this.echo.connect(this.out);
    const len = c.sampleRate * 4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2 * Math.min(1, i / 9000, (len - i) / 9000); }
    this.noise = buf;
    const n = c.createBufferSource(); n.buffer = buf; n.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    const g = c.createGain(); g.gain.value = .16;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .09; lg.gain.value = .07;
    lfo.connect(lg).connect(g.gain); lfo.start();
    n.connect(lp).connect(g).connect(this.out); n.start();
    const root = { lake: 196, river: 174.6, hill: 220, stars: 146.8, home: 196 }[scene] ?? 196;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    let step = 3;
    const play = () => {
      if (this.on && !document.hidden) {
        step = clamp(step + Math.round((Math.random() - .5) * 4), 0, scale.length - 1);
        this.note(root * 2 ** (scale[step] / 12), 2.6, .05);
        if (Math.random() < .3) this.note(root / 2, 5, .045);
      }
      setTimeout(play, 900 + Math.random() * 2600);
    };
    setTimeout(play, 800);
  },
  toggle(scene) {
    this.on = !this.on;
    store.set(localStorage, 'pib-sound', this.on);
    if (this.on && !this.ctx) this.start(scene);
    else if (this.ctx) this.out.gain.setTargetAtTime(this.on ? .8 : 0, this.ctx.currentTime, .1);
  },
  note(f, len = 1, vol = .1, type = 'sine', slide = 0) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + len * .6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g); g.connect(this.out); g.connect(this.echo); o.start(t); o.stop(t + len + .05);
  },
  hush(freq = 900, len = .3, vol = .2) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8;
    g.gain.setValueAtTime(vol * 3, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 3, len + .1);
  },
  plop(big = 1) { this.note(420 / big, .25, .12, 'sine', .4); this.hush(700, .25 * big, .16); },
  chime(base = 392) { [0, 4, 7, 12].forEach((s, i) => setTimeout(() => this.note(base * 2 ** (s / 12), 1.6, .08), i * 110)); },
};

/* ---------- ground and water ---------- */

const VERT = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
varying vec2 uv;
uniform vec2 uWorld,uTexel;
uniform float uT,uSeed,uMist,uNight;
uniform sampler2D uLand,uWave;
uniform vec3 deep,shallow,sand,gA,gB,sun;
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
float caustic(vec2 p,float t){
  vec2 q=mod(p,6.2831)-250.;vec2 i=q;float c=1.;
  for(int n=0;n<4;n++){float k=t*(1.-3.5/float(n+1));i=q+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(q.x/(sin(i.x+k)/.005),q.y/(cos(i.y+k)/.005)));}
  c=1.17-pow(c/4.,1.4);return pow(abs(c),8.);
}
void main(){
  vec2 p=uv*uWorld;
  vec2 w=(texture2D(uWave,uv).rg-.5)*2.;
  float land0=texture2D(uLand,uv).r*2.-1.;
  vec2 swell=vec2(vn(p*.018+vec2(uT*.22,uSeed))-.5,vn(p*.018+vec2(uSeed,-uT*.19))-.5);
  vec2 bend=(w*26.+swell*9.)*step(land0,.02);
  vec2 q=p+bend;
  float h=texture2D(uLand,q/uWorld).r*2.-1.;
  h+=(fbm(p*.022+uSeed)-.47)*.13;
  float cloud=smoothstep(.5,.72,fbm(p*.0021+vec2(uT*.011,uSeed*1.7)+uT*.004));
  vec3 col;
  if(h<0.){
    float d=clamp(-h*1.5,0.,1.);
    float bed=fbm(q*.012+uSeed*3.);
    d=clamp(d+(bed-.5)*.35*smoothstep(.05,.3,d),0.,1.);
    col=mix(shallow,deep,smoothstep(.02,.85,d));
    col=mix(col,col*vec3(.86,.96,.93),smoothstep(.55,.75,fbm(q*.03+9.))*(1.-d));
    float c=caustic(q*.017,uT*.55+uSeed);
    col+=sun*c*mix(.34,.08,d)*mix(1.,.35,uNight)*(1.-cloud*.7);
    float glint=dot(w,normalize(vec2(.6,.8)))+dot(swell,vec2(.05,.07));
    col+=sun*smoothstep(.03,.55,glint)*mix(.42,.17,uNight);
    col*=1.-smoothstep(.02,.6,-glint)*.3;
    float lap=.022+.016*sin(uT*.8+vn(p*.02)*7.);
    float foam=smoothstep(.013,.0,abs(-h-lap))*(.5+.5*vn(p*.12+uT*.3));
    foam+=smoothstep(.01,.0,abs(-h-lap*2.6))*.4*vn(p*.09-uT*.2);
    col=mix(col,mix(sun,shallow,.15),clamp(foam,0.,1.)*mix(.85,.35,uNight));
  }else{
    float hx=texture2D(uLand,uv+vec2(uTexel.x*2.,0.)).r-texture2D(uLand,uv-vec2(uTexel.x*2.,0.)).r;
    float hy=texture2D(uLand,uv+vec2(0.,uTexel.y*2.)).r-texture2D(uLand,uv-vec2(0.,uTexel.y*2.)).r;
    vec3 grass=mix(gA,gB,smoothstep(.42,.58,vn(p*.0055+uSeed)*.7+vn(p*.013+uSeed)*.3));
    float edge=smoothstep(.05,.13,h+(vn(p*.05)-.5)*.05);
    vec3 beach=sand*(.95+.08*vn(p*.6));
    beach=mix(beach*.84,beach,smoothstep(0.,.025,h));
    col=mix(beach,grass,edge);
    col*=1.+clamp((-hx-hy)*.9,-.1,.09);
  }
  col*=1.-cloud*(h<0.?.13:.055);
  float m=uMist*smoothstep(.34,.8,fbm(p*.0032+vec2(uT*.02,uT*.012)));
  col=mix(col,mix(sun,deep,.25+uNight*.45),m*.72);
  gl_FragColor=vec4(col,1.);
}`;

class Ground {
  constructor(canvas, pal, day) {
    this.canvas = canvas; this.pal = pal; this.day = day;
    const gl = this.gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) { this.flat = canvas.getContext('2d'); return; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const init = () => {
      const pr = this.pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      this.u = new Proxy({}, { get: (c, k) => c[k] ??= gl.getUniformLocation(pr, k) });
      this.tex = [0, 1].map(i => {
        const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        return t;
      });
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.uniform1i(this.u.uLand, 0); gl.uniform1i(this.u.uWave, 1);
      const p = this.pal;
      for (const [k, v] of [['deep', p.deep], ['shallow', p.shallow], ['sand', p.sand], ['gA', p.a], ['gB', p.b], ['sun', p.sun]]) gl.uniform3fv(this.u[k], hex(v));
      gl.uniform1f(this.u.uSeed, (this.day.seed % 97) * .37);
      gl.uniform1f(this.u.uMist, this.day.weather === 'mist' ? 1 : 0);
      gl.uniform1f(this.u.uNight, this.day.time === 'night' ? 1 : 0);
    };
    init();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { init(); this.lost = false; if (this.map) this.setMap(this.map, this.w, this.h, this.W, this.H); });
  }
  setMap(map, w, h, W, H) {
    Object.assign(this, { map, w, h, W, H });
    const bytes = new Uint8Array(w * h);
    for (let i = 0; i < bytes.length; i++) bytes[i] = clamp(map[i] * .5 + .5) * 255;
    if (this.flat) return this.paintFlat(bytes);
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, w, h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
    gl.uniform2f(this.u.uWorld, W, H); gl.uniform2f(this.u.uTexel, 1 / w, 1 / h);
  }
  paintFlat(bytes) {
    const small = document.createElement('canvas'); small.width = this.w; small.height = this.h;
    const c = small.getContext('2d'), img = c.createImageData(this.w, this.h), p = this.pal;
    const deep = hex(p.deep), shallow = hex(p.shallow), sand = hex(p.sand), grass = hex(p.a);
    bytes.forEach((b, i) => {
      const v = b / 127.5 - 1, [from, to, t] = v < 0 ? [shallow, deep, clamp(-v * 1.5)] : [sand, grass, smooth(.04, .12, v)];
      for (let k = 0; k < 3; k++) img.data[i * 4 + k] = lerp(from[k], to[k], t) * 255;
      img.data[i * 4 + 3] = 255;
    });
    c.putImageData(img, 0, 0);
    this.flat.drawImage(small, 0, 0, this.canvas.width, this.canvas.height);
  }
  draw(t, wave) {
    if (this.flat || this.lost) return;
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, wave.w, wave.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, wave.bytes);
    gl.uniform1f(this.u.uT, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

class Waves {
  constructor(W, H) {
    this.w = 176; this.h = Math.max(40, Math.round(176 * H / W)); this.cell = W / this.w;
    const n = this.w * this.h;
    this.a = new Float32Array(n); this.b = new Float32Array(n); this.bytes = new Uint8Array(n * 4).fill(128);
    this.acc = 0;
  }
  splash(x, y, r = 14, amp = 1) {
    const cx = x / this.cell, cy = y / this.cell, R = Math.max(1.3, r / this.cell);
    for (let j = Math.max(1, Math.floor(cy - R)); j <= Math.min(this.h - 2, cy + R); j++)
      for (let i = Math.max(1, Math.floor(cx - R)); i <= Math.min(this.w - 2, cx + R); i++) {
        const d = Math.hypot(i - cx, j - cy) / R;
        if (d < 1) this.a[j * this.w + i] -= amp * (1 - d * d);
      }
  }
  step(dt) {
    this.acc = Math.min(this.acc + dt, .05);
    const { w, h } = this;
    while (this.acc >= 1 / 60) {
      this.acc -= 1 / 60;
      const { a, b } = this;
      for (let j = 1; j < h - 1; j++) for (let i = 1, k = j * w + 1; i < w - 1; i++, k++)
        b[k] = ((a[k - 1] + a[k + 1] + a[k - w] + a[k + w]) * .5 - b[k]) * .977;
      this.a = b; this.b = a;
    }
    const { a, bytes } = this;
    for (let j = 1; j < h - 1; j++) for (let i = 1, k = j * w + 1; i < w - 1; i++, k++) {
      bytes[k * 4] = clamp(128 + (a[k + 1] - a[k - 1]) * 190, 0, 255);
      bytes[k * 4 + 1] = clamp(128 + (a[k + w] - a[k - w]) * 190, 0, 255);
    }
  }
  slope(x, y) {
    const i = clamp(Math.round(x / this.cell), 1, this.w - 2), j = clamp(Math.round(y / this.cell), 1, this.h - 2), k = j * this.w + i;
    return [this.a[k + 1] - this.a[k - 1], this.a[k + this.w] - this.a[k - this.w]];
  }
}

/* ---------- foreground leaves that frame the view ---------- */

function leafSprig(r, colour, dark) {
  const c = document.createElement('canvas'); c.width = 620; c.height = 420;
  const x = c.getContext('2d'); x.translate(0, 40); x.lineCap = 'round';
  const kind = r.int(0, 2), n = 11;
  x.strokeStyle = dark; x.lineWidth = 9;
  const at = t => [t * 560, 40 + Math.sin(t * 2.2) * 210];
  x.beginPath(); for (let i = 0; i <= 20; i++) x.lineTo(...at(i / 20)); x.stroke();
  for (let i = 1; i <= n; i++) for (const side of [-1, 1]) {
    const t = i / n, [px, py] = at(t), dir = .62 * Math.cos(t * 2.2) + side * r.range(.75, 1.15), len = (1.15 - t * .6) * r.range(90, 125);
    x.save(); x.translate(px, py); x.rotate(dir);
    const wide = [.24, .42, .13][kind] * len;
    x.fillStyle = r() < .3 ? dark : colour;
    x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(len * .25, -wide, len * .75, -wide * .9, len, 0); x.bezierCurveTo(len * .75, wide * .9, len * .25, wide, 0, 0); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 2; x.beginPath(); x.moveTo(4, 0); x.lineTo(len * .9, 0); x.stroke();
    x.restore();
  }
  return c;
}

/* ---------- the stage: sizes, input, loop, weather and controls ---------- */

export function stage(name, scene) {
  const day = getDay();
  if (scene.time) day.time = scene.time;
  if (scene.weather) { day.weather = scene.weather; }
  const pal = PALETTES[day.time];
  document.documentElement.dataset.time = day.time;
  const back = document.getElementById('ground'), front = document.getElementById('play');
  const ctx = front.getContext('2d');
  const ground = new Ground(back, pal, day);
  const r = rng(day.seed * 31 + name.length * 977);
  const world = {
    name, day, pal, r, W: 0, H: 0, t: 0, ctx,
    pointer: { x: 0, y: 0, vx: 0, vy: 0, down: false, seen: false, keys: false },
    splash: (x, y, rad, amp) => world.waves.splash(x, y, rad, amp),
    landAt(x, y) {
      const g = world.map, fx = clamp(x / world.W) * (g.w - 1.001), fy = clamp(y / world.H) * (g.h - 1.001), i = fx | 0, j = fy | 0, k = j * g.w + i;
      return lerp(lerp(g.d[k], g.d[k + 1], fx - i), lerp(g.d[k + g.w], g.d[k + g.w + 1], fx - i), fy - j);
    },
    uphill(x, y) {
      const e = world.W / 60, gx = world.landAt(x + e, y) - world.landAt(x - e, y), gy = world.landAt(x, y + e) - world.landAt(x, y - e), l = Math.hypot(gx, gy) || 1;
      return [gx / l, gy / l];
    },
    /** A random spot that satisfies the height test; falls back to the best one tried. */
    spot(lo, hi, test = () => true) {
      let best = null, miss = Infinity;
      for (let i = 0; i < 400; i++) {
        const x = r.range(.06, .94) * world.W, y = r.range(.1, .9) * world.H, h = world.landAt(x, y);
        const off = Math.max(0, lo - h, h - hi) + (test(x, y) ? 0 : 1);
        if (off === 0) return { x, y };
        if (off < miss) { miss = off; best = { x, y }; }
      }
      return best;
    },
    hint(text) { const el = document.getElementById('hint'); if (el && el.textContent !== text) el.textContent = text; },
    shadow(draw, lift = 1) {
      ctx.save(); ctx.translate(pal.cast[0] * .22 * lift, pal.cast[1] * .4 * lift); draw(pal.shade); ctx.restore();
    },
  };

  function resize() {
    const cw = innerWidth, ch = innerHeight, oldW = world.W, oldH = world.H;
    const s = Math.max(.6, Math.sqrt(cw * ch / (1440 * 900)));
    world.scale = s; world.W = cw / s; world.H = ch / s; world.tall = ch > cw * 1.05;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    front.width = cw * dpr; front.height = ch * dpr;
    const gd = Math.min(dpr, Math.sqrt(1.9e6 / (cw * ch)));
    back.width = Math.round(cw * gd); back.height = Math.round(ch * gd);
    world.px = dpr * s;
    const w = 240, h = Math.max(60, Math.round(w * world.H / world.W)), d = new Float32Array(w * h);
    const noise = makeNoise(day.seed + name.length * 13);
    scene.shape?.(world, rng(day.seed * 17 + name.length));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = clamp(scene.land((i + .5) / w * world.W, (j + .5) / h * world.H, world, noise), -1, 1);
    world.map = { d, w, h };
    world.waves = new Waves(world.W, world.H);
    ground.setMap(d, w, h, world.W, world.H);
    if (oldW) scene.resized?.(world, world.W / oldW, world.H / oldH);
  }

  const P = world.pointer;
  const place = e => { const x = e.clientX / world.scale, y = e.clientY / world.scale; P.vx += x - P.x; P.vy += y - P.y; P.x = x; P.y = y; P.keys = false; };
  front.addEventListener('pointerdown', e => {
    if (e.button) return;
    e.preventDefault(); document.body.classList.remove('keys'); front.focus({ preventScroll: true });
    if (!P.seen || e.pointerType !== 'mouse') { P.x = e.clientX / world.scale; P.y = e.clientY / world.scale; }
    place(e); P.vx = P.vy = 0; P.down = P.seen = true;
    try { front.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    sound.start(name); scene.press?.(world);
  });
  addEventListener('pointermove', e => { if (e.isPrimary) { place(e); if (!P.seen) { P.vx = P.vy = 0; } P.seen = true; } });
  const lift = () => { if (P.down) { P.down = false; scene.release?.(world); } };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  front.addEventListener('contextmenu', e => e.preventDefault());

  const held = new Set(), ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  addEventListener('keydown', e => {
    if (e.key === 'Tab' || ARROWS[e.key]) document.body.classList.add('keys');
    if (e.target.closest?.('a,button') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (ARROWS[e.key]) {
      e.preventDefault(); held.add(e.key);
      if (!P.seen) { P.x = world.W / 2; P.y = world.H / 2; P.seen = true; }
      P.keys = true;
    } else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault(); P.keys = true;
      if (!P.seen) { P.x = world.W / 2; P.y = world.H / 2; P.seen = true; }
      if (!P.down) { P.down = true; sound.start(name); scene.press?.(world); }
    }
  });
  addEventListener('keyup', e => { held.delete(e.key); if (e.key === ' ' || e.key === 'Enter') lift(); });
  addEventListener('blur', () => { held.clear(); lift(); });

  buildControls(name, day, scene);

  const leafA = { dawn: '#7f9f86', day: '#4f9a6a', evening: '#7b6a4c', night: '#0c2530' }[day.time];
  const leafB = { dawn: '#6b8b7b', day: '#3c8460', evening: '#5e5145', night: '#081b27' }[day.time];
  const sprigs = scene.bare ? [] : [0, 1].map(i => ({ img: leafSprig(r, leafA, leafB), corner: (i ? 2 : 0) + r.int(0, 1), turn: r.range(-.12, .2), sway: r.range(0, 6) }));
  const bits = Array.from({ length: day.weather === 'petals' ? (calm ? 14 : 46) : 0 }, () => ({ x: r(), y: r(), z: r.range(.5, 1.4), a: r.range(0, TAU) }));
  let drops = [];

  function weather(dt) {
    if (day.weather === 'rain') {
      const n = (calm ? 12 : 42) * dt * world.W * world.H / 1.3e6;
      for (let k = Math.random() < n % 1 ? Math.ceil(n) : Math.floor(n); k > 0; k--) {
        const x = Math.random() * world.W, y = Math.random() * world.H, wet = world.landAt(x, y) < 0;
        if (wet) world.splash(x, y, 7, .3);
        drops.push({ x, y, t: 0, wet });
      }
      drops = drops.filter(d => (d.t += dt * 2.6) < 1);
      ctx.lineWidth = 1.6;
      for (const d of drops) {
        ctx.globalAlpha = (1 - d.t) * .6; ctx.strokeStyle = pal.sun;
        ctx.beginPath(); ctx.ellipse(d.x, d.y, d.wet ? 3 + d.t * 11 : 2 + d.t * 4, d.wet ? 3 + d.t * 11 : 1.5 + d.t * 2, 0, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    for (const b of bits) {
      b.x += dt * .035 * b.z; b.y += dt * (.012 + Math.sin(world.t + b.a) * .012) * b.z; b.a += dt * b.z;
      if (b.x > 1.05) { b.x = -.05; b.y = Math.random(); } if (b.y > 1.05) b.y = -.05;
      const x = b.x * world.W, y = b.y * world.H, s = 7 * b.z;
      for (const under of [1, 0]) {
        ctx.save(); ctx.translate(x + under * 14 * b.z, y + under * 20 * b.z); ctx.rotate(b.a); ctx.scale(1, .5 + .5 * Math.abs(Math.sin(b.a * 1.7)));
        ctx.fillStyle = under ? 'rgba(20,30,60,.13)' : (b.z > 1 ? '#ffd9e4' : '#fff2f4');
        ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s, s, 0); ctx.quadraticCurveTo(0, s, -s, 0); ctx.fill(); ctx.restore();
      }
    }
  }

  function frame() {
    const { W, H } = world, size = Math.min(1, Math.min(W, H) / 900);
    for (const s of sprigs) {
      const right = s.corner % 2, low = s.corner > 1, z = .74 * size;
      const px = calm || !P.seen ? 0 : (P.x / W - .5) * -26, py = calm || !P.seen ? 0 : (P.y / H - .5) * -18;
      for (const under of [1, 0]) {
        ctx.save();
        ctx.translate((right ? W : 0) + px + under * (pal.cast[0] + 14) * .8, (low ? H : 0) + py + under * (pal.cast[1] + 30) * 1.2);
        ctx.scale(right ? -z : z, low ? -z : z);
        ctx.rotate(-.1 + s.turn + (calm ? 0 : Math.sin(world.t * .5 + s.sway) * .025));
        ctx.translate(-150, -150);
        if (under) { ctx.globalAlpha = .16; if ('filter' in ctx) ctx.filter = 'brightness(0)'; }
        ctx.drawImage(s.img, 0, 0); ctx.restore();
      }
    }
  }

  let last = 0, stopped = false;
  function tick(now) {
    if (stopped) return;
    requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000 || 0, .05); last = now;
    advance(dt);
  }
  function advance(dt) {
    world.t += dt;
    if (held.size) {
      let dx = 0, dy = 0;
      for (const k of held) { dx += ARROWS[k][0]; dy += ARROWS[k][1]; }
      const l = Math.hypot(dx, dy) || 1, step = 460 * dt;
      const nx = clamp(P.x + dx / l * step, 0, world.W), ny = clamp(P.y + dy / l * step, 0, world.H);
      P.vx += nx - P.x; P.vy += ny - P.y; P.x = nx; P.y = ny;
    }
    world.waves.step(dt);
    ctx.setTransform(world.px, 0, 0, world.px, 0, 0);
    ctx.clearRect(0, 0, world.W, world.H);
    scene.update(world, dt);
    scene.draw(world, dt);
    if (day.time === 'night' || day.time === 'evening') {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = day.time === 'night' ? 'rgba(12,30,66,.3)' : 'rgba(150,70,60,.14)';
      ctx.fillRect(0, 0, world.W, world.H);
      ctx.globalCompositeOperation = 'source-over';
    }
    scene.glow?.(world, dt);
    weather(dt);
    frame();
    if (P.keys) {
      ctx.lineWidth = 5; ctx.strokeStyle = '#10333f'; ctx.beginPath(); ctx.arc(P.x, P.y, P.down ? 13 : 18, 0, TAU); ctx.stroke();
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
    ground.draw(calm ? world.t * .4 : world.t, world.waves);
    P.vx = P.vy = 0;
  }

  let timer;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 120); });
  resize();
  scene.start(world);
  requestAnimationFrame(now => { last = now; tick(now); });
  window.game = { world, scene, advance, freeze(v = true) { if (stopped && !v) { stopped = false; requestAnimationFrame(tick); } stopped = v; } };
  return world;
}

const PLACES = [['lake', 'Lake'], ['river', 'River'], ['hill', 'Hill'], ['stars', 'Tarn'], ['book', 'Book']];

export function buildNav(name) {
  const nav = document.getElementById('places');
  if (!nav) return;
  for (const [id, label] of PLACES) {
    const a = document.createElement('a'); a.href = `${id}.html`; a.textContent = label;
    if (id === name) a.setAttribute('aria-current', 'page');
    nav.append(a);
  }
}

function buildControls(name, day, scene) {
  buildNav(name);
  const box = document.getElementById('controls');
  if (!box) return;
  const s = document.createElement('button'); s.type = 'button';
  const label = () => { s.textContent = sound.on ? 'Sound on' : 'Sound off'; s.setAttribute('aria-pressed', sound.on); };
  s.addEventListener('click', () => { sound.toggle(name); label(); }); label();
  const d = document.createElement('button'); d.type = 'button'; d.textContent = scene.again ?? 'New day';
  d.addEventListener('click', newDay);
  box.append(s, d);
  const words = document.getElementById('weather');
  if (words) words.textContent = scene.words ?? day.words;
}
