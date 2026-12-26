/* How long one frame takes on a slowed-down processor. With another copy of the site to compare with, it measures both in turn.
     node tests/frames.mjs [folder of the other copy] [slow-down, 6 if left out] */
import { ROOT, chromium, serve, visit } from './lib.mjs';

const [other, rate = 6] = process.argv.slice(2), sites = [['this', await serve(ROOT)]]; if (other) sites.unshift(['other', await serve(`${other}/`)]);
const PAGES = [['index', [390, 664]], ['lake', [390, 664]], ['hill', [390, 664]], ['stars', [390, 664]], ['stars', [1280, 800]], ['fleet', [1280, 800]], ['fleet', [390, 664]]], ROUNDS = 3;
const mid = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const browser = await chromium.launch(), rows = [];
for (const [name, size] of PAGES) {
  const got = Object.fromEntries(sites.map(([n]) => [n, []]));
  for (let round = 0; round < ROUNDS; round++) for (const [which, site] of sites) {
    const page = await visit(browser, size, { 'pib-aboard': true, 'pib-fleet-met': true, 'pib-ponds': Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i, 0])) });
    await page.goto(`${site.url}${name}.html?day=7`); await page.waitForTimeout(1500);
    // An older copy has no way into Paper Fleet on a phone.
    if (name === 'fleet') { if (!page.url().includes('fleet')) { await page.context().close(); continue; } await page.locator('#ponds li button').nth(11).click(); await page.locator('#card .main').click(); }
    const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(rate) });
    // Only our own work is timed. What the graphics chip does can't be measured here.
    const ms = await page.evaluate(() => {
      // The home page has no way to be moved on by hand, so its own frames are timed as they come.
      if (!window.game?.advance) return new Promise(go => { const times = []; const ask = window.requestAnimationFrame; window.requestAnimationFrame = fn => ask(t => { const s = performance.now(); fn(t); times.push(performance.now() - s); if (times.length === 60) { times.sort((a, b) => a - b); go([times[30], times[56]]); } }); });
      const { game } = window, times = []; game.freeze(); for (let i = 0; i < 150; i++) game.advance(1 / 60);
      for (let i = 0; i < 180; i++) { const t = performance.now(); game.advance(1 / 60); times.push(performance.now() - t); } times.sort((a, b) => a - b); return [times[90], times[170]];
    });
    if (ms) got[which].push(ms); await page.context().close();
  }
  rows.push({ page: `${name} ${size.join('x')}`, ...Object.fromEntries(Object.entries(got).flatMap(([n, all]) => all.length ? [[`${n}, usual ms`, +mid(all.map(m => m[0])).toFixed(1)], [`${n}, slow ms`, +mid(all.map(m => m[1])).toFixed(1)]] : [])) });
}
console.table(rows); await browser.close(); for (const [, s] of sites) s.close();
