/* Saves made before today still work, on every page, and one game never spoils another's.
     node tests/saves.mjs */
import { check, chromium, done, serve, visit } from './lib.mjs';

/* As the live site wrote them on 25 December 2026, for somebody well on their way. */
export const OLD = {
  'pib-book': { goldfish: { n: 12, best: 30 }, whale: { n: 1, best: 0 }, plough: { n: 2, best: 0 }, sheep: { n: 4, best: 0 }, cow: { n: 3, best: 0 } },
  'pib-done': { fish: 52, golden: 1, herds: 7, dog: 'golden' }, 'pib-dog': 'maltese', 'pib-angler': 'otter', 'pib-boat': 'BOAT', 'pib-ponds': { 0: 2, 1: 0, 2: 1, 3: 0, 4: 3, 5: 0, 6: 1, 7: 0, 8: 0, 9: 0, 10: 0, 11: 2, 12: 0 }, 'pib-fleet-met': true, 'pib-sound': false, 'pib-cursor': 'paw',
};
const { url, close } = await serve(), browser = await chromium.launch(), all = page => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
const boat = { id: 'pirate', name: 'Fishbone' };
async function careful(size) {
  const at = size.join('x'), page = await visit(browser, size, { ...OLD, 'pib-boat': boat.id, 'pib-aboard': true }), before = {};
  for (const name of ['index', 'lake', 'hill', 'stars', 'book', 'fleet', 'lake', 'fleet']) {
    await page.goto(`${url}${name}.html?day=7`); await page.waitForTimeout(900); const now = await all(page);
    if (!Object.keys(before).length) Object.assign(before, now);
    const lost = Object.keys(before).filter(k => now[k] !== before[k]); check(`${name} ${at}: changes no save by being opened`, !lost.length, lost.map(k => `${k}: ${before[k]} is now ${now[k]}`));
    if (name === 'fleet') {
      // It is made for keys and a mouse, so a phone is sent back to the home page.
      if (size[0] < 760) { check(`${name} ${at}: stays closed on a phone`, !page.url().includes('fleet')); continue; }
      check(`${name} ${at}: opens`, page.url().includes('fleet')); const open = await page.locator('#ponds li button:enabled').count(); check(`${name} ${at}: won ponds and the next one are open`, open === 2, `${open} open in stage 2`);
      await page.locator('#ponds .menu > button').last().click(); check(`${name} ${at}: the picked boat is still picked`, (await page.locator('#boats [aria-pressed=true]').textContent()).includes(boat.name)); await page.keyboard.press('Escape');
    }
    if (name === 'lake' || name === 'hill') { await page.locator('#anglers > button, #dogs > button').click(); const picked = await page.evaluate(() => document.querySelector('#anglers [aria-pressed=true], #dogs [aria-pressed=true]')?.ariaLabel ?? ''); check(`${name} ${at}: the friend picked before is still here`, /otter|maltese/i.test(picked), picked); }
  }
  check(`old saves ${at}: no errors`, !page.wrong.length, page.wrong); await page.context().close();
}
/* Nonsense in every key must never stop a page from opening. */
async function nonsense([what, value]) {
  const page = await visit(browser, [390, 664]); await page.goto(`${url}404.html`); page.wrong.length = 0;
  for (const name of ['index', 'lake', 'hill', 'stars', 'book', 'fleet']) { await page.evaluate(v => { for (const k of ['book', 'done', 'dog', 'angler', 'boat', 'ponds', 'sound', 'cursor', 'fleet-met', 'lake-boat', 'sky']) localStorage.setItem(`pib-${k}`, v); sessionStorage.setItem('pib-aboard', 'true'); }, value); await page.goto(`${url}${name}.html?day=7`); await page.waitForTimeout(700); }
  check(`${what} in every save: every page still opens`, !page.wrong.length, page.wrong); await page.context().close();
}
const jobs = [...[[1280, 800], [390, 664]].map(size => () => careful(size)), ...[['broken text', '{'], ['null', 'null'], ['a number', '7'], ['a list', '[]']].map(kind => () => nonsense(kind))];
await Promise.all(Array.from({ length: 3 }, async () => { for (let job; (job = jobs.shift());) await job().catch(e => check('a check gets to the end', false, e.message)); }));
await browser.close(); close(); done();
