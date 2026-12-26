/* Plays Paper Fleet with real keys, from the paper boat on the home page to a won pond, and reloads to see that the win is kept.
     node tests/fleet.mjs */
import { check, chromium, done, serve, visit } from './lib.mjs';

const { url, close } = await serve(), browser = await chromium.launch();
const steps = (page, seconds) => page.evaluate(s => { const { world, scene, advance } = window.game; for (let i = Math.round(s * 60); i > 0; i--) if (i % 12 === 1) advance(1 / 60); else { world.t += 1 / 60; scene.update(world, 1 / 60); } }, seconds);
const title = page => page.evaluate(() => (document.getElementById('card').hidden ? '' : document.getElementById('card-title').textContent)), left = page => page.evaluate(() => (document.querySelector('#tally b')?.firstChild?.textContent ?? '').length);

async function play(size) {
  const at = size.join('x'), page = await visit(browser, size, { 'pib-fleet-met': true }); await page.goto(`${url}index.html?day=7`); await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('paper').click()); await page.waitForURL('**/fleet.html*'); await page.locator('#ponds li button').first().waitFor(); check(`fleet ${at}: the paper boat leads here`, true);
  await page.waitForTimeout(1500); await page.evaluate(() => window.game.freeze()); await page.locator('#ponds li button').first().click(); await page.locator('#card .main').click(); await steps(page, 2);
  const full = await left(page); await page.keyboard.press('Space'); await steps(page, .2); check(`fleet ${at}: a quick tap on Space throws`, (await left(page)) === full - 1, [full, await left(page)]);
  await page.keyboard.press('Escape'); check(`fleet ${at}: Esc pauses`, (await title(page)) === 'Paused'); await page.waitForTimeout(600); await page.keyboard.press('Escape'); check(`fleet ${at}: and carries on`, (await title(page)) === '');
  let won = false, lost = 0;
  for (let go = 0; go < 15 && !won; go++) {
    await steps(page, 1.5); await page.keyboard.down('Space');
    for (let i = 0; i < 60; i++) { const key = ['KeyW', 'KeyS'][i % 2]; await page.keyboard.down(key); await steps(page, .6); await page.keyboard.up(key); if (await title(page)) break; }
    await page.keyboard.up('Space'); won = (await title(page)) === 'Pond cleared'; if (won) break; lost++; await page.waitForTimeout(550); await page.locator('#card .main').click(); await steps(page, .6);
  }
  check(`fleet ${at}: a pond can be won with keys alone`, won, `lost ${lost}`);
  const saved = await page.evaluate(() => localStorage.getItem('pib-ponds')); await page.reload(); await page.locator('#ponds li button').first().waitFor();
  check(`fleet ${at}: the win survives a reload and opens the next pond`, saved !== null && saved === await page.evaluate(() => localStorage.getItem('pib-ponds')) && (await page.locator('#ponds li button:enabled').count()) === 2 && (await page.locator('.got').count()) === 1, saved);
  check(`fleet ${at}: no errors`, !page.wrong.length, page.wrong); await page.context().close();
}
await Promise.all([[1280, 800], [1024, 640]].map(size => play(size).catch(e => check(`fleet ${size.join('x')}: gets to the end`, false, e.message))));
await browser.close(); close(); done();
