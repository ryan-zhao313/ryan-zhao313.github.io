/* Opens every page at every size, plays the main action of each game, and reloads to see that saves are kept.
     node tests/pages.mjs              everything
     node tests/pages.mjs lake stars   only these */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SIZES, check, chromium, done, serve, visit } from './lib.mjs';

const only = process.argv.slice(2), wanted = name => !only.length || only.includes(name);
const { url, close } = await serve(), browser = await chromium.launch();
const saved = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
const ready = page => page.waitForFunction(() => window.game?.debug?.() ?? window.game, null, { timeout: 20000 });
/** Nothing sticks out sideways, and every control can be reached. */
async function fits(page, name) {
  const out = await page.evaluate(() => {
    const all = [...document.querySelectorAll('button, .top a, #places a, #hint, #weather')].filter(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('#ponds, #sheet, main') && e.getBoundingClientRect().width);
    return { wide: document.documentElement.scrollWidth - innerWidth, off: all.filter(e => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1; }).map(e => e.id || e.textContent) };
  });
  check(`${name}: fits the screen`, out.wide <= 1 && !out.off.length, out);
}

/** Everything below plays with a real pointer, and moves time on by hand. Only one step in twelve is drawn, as drawing without a graphics chip is slow. */
const steps = (page, seconds) => page.evaluate(s => {
  const { world, scene, advance } = window.game; for (let i = Math.round(s * 60); i > 0; i--) if (i % 12 === 1) advance(1 / 60); else { world.t += 1 / 60; scene.update(world, 1 / 60); }
}, seconds);
const where = (page, p) => page.evaluate(q => ({ x: q.x * window.game.world.scale, y: q.y * window.game.world.scale }), p);
const PLAY = {
  async lake(page) {
    for (let go = 0; go < 12; go++) {
      const { fish, boat } = await page.evaluate(() => window.game.debug()), W = await page.evaluate(() => ({ W: window.game.world.W, f: window.game.world.floor }));
      const near = fish.filter(f => f.x > 40 && f.x < W.W - 40 && f.y > 110 && f.y < W.f - 30).sort((a, b) => Math.hypot(a.x - boat.x, a.y - boat.y) - Math.hypot(b.x - boat.x, b.y - boat.y))[0] ?? fish[0], at = await where(page, near);
      await page.mouse.move(at.x, at.y); await page.mouse.down(); await steps(page, 4); await page.mouse.up(); await steps(page, .6);
      for (let i = 0; i < 300; i++) { const { mode } = await page.evaluate(() => window.game.debug()); if (mode === 'bite') break; if (mode === 'idle') break; await steps(page, .1); }
      if ((await page.evaluate(() => window.game.debug())).mode !== 'bite') continue;
      await page.mouse.down(); for (let i = 0; i < 80; i++) { await steps(page, .1); if ((await page.evaluate(() => window.game.debug())).mode === 'show') break; } await page.mouse.up();
      if ((await page.evaluate(() => window.game.debug())).caught) return true;
    }
    return false;
  },
  async hill(page) {
    for (let i = 0; i < 1500; i++) {
      const to = await page.evaluate(() => {
        const { herd, pen, dog, home, total } = window.game.debug(), W = window.game.world; if (home === total) return null;
        const left = herd.filter(o => !o.home), far = o => Math.hypot(o.x - pen.x, o.y - pen.y), o = left.filter(q => !q.asleep).sort((a, b) => far(a) - far(b))[0] ?? left[0];
        // It walks round behind, seen from just outside the gate, then pushes.
        const gate = { x: pen.x + Math.cos(pen.gate) * (pen.r + 30), y: pen.y + Math.sin(pen.gate) * (pen.r + 30) }, near = Math.hypot(o.x - gate.x, o.y - gate.y) < 60, goal = near ? pen : gate, a = Math.atan2(o.y - goal.y, o.x - goal.x), turn = Math.atan2(dog.y - o.y, dog.x - o.x), off = Math.atan2(Math.sin(turn - a), Math.cos(turn - a));
        const b = Math.abs(off) > .6 ? turn - Math.sign(off) * .6 : a, R = Math.abs(off) > .6 ? 150 : 62; return { x: Math.max(8, Math.min(W.W - 8, o.x + Math.cos(b) * R)) * W.scale, y: Math.max(8, Math.min(W.floor + 40, o.y + Math.sin(b) * R)) * W.scale, bark: o.asleep };
      });
      if (!to) return true;
      await page.mouse.move(to.x, to.y); await steps(page, .2);
      if (to.bark && i % 8 === 7) { await page.mouse.down(); await page.mouse.up(); }
      if (i > 400 && (await page.evaluate(() => window.game.debug().home)) >= 2) return true;
    }
    return (await page.evaluate(() => window.game.debug().home)) >= 1;
  },
  async stars(page) {
    await steps(page, 2.5);
    for (let go = 0; go < 60; go++) {
      const throwIt = await page.evaluate(() => {
        const { stars, gaps } = window.game.debug(), s = stars.find(o => !o.set), g = gaps.find(o => !o.full), k = window.game.world.scale; if (!s || !g) return null;
        const dx = g.x - s.x, dy = g.y - s.y, d = Math.hypot(dx, dy), pull = Math.min(186, d * 1.35 / 6.1 + 12); return { x: s.x * k, y: s.y * k, tx: (s.x - dx / d * pull) * k, ty: (s.y - dy / d * pull) * k };
      });
      if (!throwIt) return true;
      await page.mouse.move(throwIt.x, throwIt.y); await page.mouse.down(); await page.mouse.move(throwIt.tx, throwIt.ty, { steps: 4 }); await steps(page, .05); await page.mouse.up(); await steps(page, 2.4);
    }
    return page.evaluate(() => window.game.debug().gaps.every(g => g.full));
  },
};
/** A finished picture goes up into the sky you keep, and a press goes back down to the next stars. */
async function sky(page, at) {
  const now = () => page.evaluate(() => window.game.debug()), first = (await now()).shape;
  await steps(page, 3); await page.waitForTimeout(500); await page.locator('#card .main').click(); await steps(page, 1); check(`stars ${at}: the picture goes up`, (await now()).sky.open && (await now()).sky.up !== undefined, (await now()).sky);
  await steps(page, 3); const spot = await page.evaluate(() => { const { world } = window.game; return { x: world.W * world.scale / 2, y: (world.floor - 12) * world.scale }; }); await page.mouse.click(spot.x, spot.y); await steps(page, 3);
  const then = await now(); check(`stars ${at}: and back down there are new stars`, !then.sky.open && then.sky.k === 0 && then.shape !== first && then.done === 0, then.sky);
  await page.locator('[aria-label="Your sky"]').click(); await steps(page, 1.5); check(`stars ${at}: the button opens the sky again`, (await now()).sky.k === 1); await page.keyboard.press('Escape'); await steps(page, 1.5); check(`stars ${at}: Escape closes it`, (await now()).sky.k === 0);
}
async function look(size, name) {
  const at = size.join('x'), page = await visit(browser, size); await page.goto(`${url}${name}.html?day=7`);
  if (name === 'book') await page.waitForSelector('main li'); else if (name === 'index') await page.waitForSelector('#isles a'); else await ready(page);
  await page.waitForTimeout(700); await fits(page, `${name} ${at}`);
  if (PLAY[name]) {
    await page.evaluate(() => window.game.freeze()); const won = await PLAY[name](page); check(`${name} ${at}: the main action works`, won, await page.evaluate(() => window.game.debug()));
    await steps(page, .5); const kept = await saved(page, 'pib-book'); check(`${name} ${at}: it is in the book`, kept && Object.keys(kept).length > 0, kept);
    if (name === 'stars') await sky(page, at);
    await page.reload(); await ready(page); check(`${name} ${at}: the book survives a reload`, JSON.stringify(await saved(page, 'pib-book')) === JSON.stringify(kept));
  }
  check(`${name} ${at}: no errors`, !page.wrong.length, page.wrong); await page.context().close();
}
/* The files themselves: nothing left over from a merge, one script and one style each, and every version the same. */
const tags = new Set();
for (const file of readdirSync(ROOT).filter(f => f.endsWith('.html'))) {
  const text = readFileSync(join(ROOT, file), 'utf8'), n = re => (text.match(re) ?? []).length; for (const [, v] of text.matchAll(/\?v=(\w+)/g)) tags.add(v);
  check(`${file}: is whole`, !/^(<{7}|={7}|>{7})/m.test(text) && n(/rel="stylesheet"/g) === 1 && n(/type="module"/g) <= 1 && n(/type="importmap"/g) <= 1);
}
check('every page asks for the same version', tags.size === 1, [...tags]);
/* Three at a time: more would only wait for each other. */
const jobs = SIZES.flatMap(size => ['index', 'lake', 'hill', 'stars', 'book'].filter(wanted).map(name => [size, name]));
await Promise.all(Array.from({ length: 3 }, async () => { for (let job; (job = jobs.shift());) await look(...job).catch(e => check(`${job[1]} ${job[0].join('x')}: gets to the end`, false, e.message)); }));
await browser.close(); close(); done();
