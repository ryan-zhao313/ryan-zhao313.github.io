/* What the checks share: a small server, a browser, and a list of what passed. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const KINDS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' };
export const ROOT = fileURLToPath(new URL('..', import.meta.url));
/** Playwright is not part of this repo. It is found wherever Node finds global packages. */
export const { chromium } = createRequire(import.meta.url)('playwright');

/** Serves a folder on whatever port is free. */
export async function serve(root = ROOT) {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)), file = join(root, path.endsWith('/') ? `${path}index.html` : path);
    try { const body = await readFile(file); res.writeHead(200, { 'content-type': KINDS[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body); }
    catch { res.writeHead(404).end(); }
  });
  await new Promise(go => server.listen(0, '127.0.0.1', go));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}
export const SIZES = [[375, 553], [390, 664], [402, 874], [844, 390], [1280, 800]];
export const isPhone = ([w, h]) => Math.min(w, h) < 520;
/** A fresh visitor on a screen of this size, or one with these saves. Whatever goes wrong on the page is kept in `page.wrong`. */
export async function visit(browser, size, saves = {}, more = {}) {
  const phone = isPhone(size);
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, screen: { width: size[0], height: size[1] }, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1, ...more });
  await context.addInitScript(all => { if (sessionStorage.getItem('checked')) return; sessionStorage.setItem('checked', 1); for (const [k, v] of Object.entries(all)) (k === 'pib-aboard' || k === 'pib-day' ? sessionStorage : localStorage).setItem(k, typeof v === 'string' && k === 'pib-cursor' ? v : JSON.stringify(v)); }, saves);
  const page = await context.newPage(); page.wrong = []; page.setDefaultTimeout(12000);
  page.on('pageerror', e => page.wrong.push(e.message)); page.on('console', m => m.type() === 'error' && page.wrong.push(m.text()));
  page.on('requestfailed', r => { if (r.url().startsWith('http://127') && r.failure()?.errorText !== 'net::ERR_ABORTED') page.wrong.push(`${r.url()} ${r.failure()?.errorText}`); });
  return page;
}
let failed = 0, passed = 0;
export function check(name, ok, more = '') { if (ok) passed++; else failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !more ? '' : `: ${typeof more === 'string' ? more : JSON.stringify(more)}`}`); }
export function done() { console.log(`\n${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0; }
