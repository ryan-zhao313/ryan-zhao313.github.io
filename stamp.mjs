/* Runs on every commit. Tags every script and style with a version, so that no browser pairs a saved old file with a new one. */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const text = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const scripts = readdirSync('js')
  .filter(f => f.endsWith('.js'))
  .map(f => `js/${f}`);
const v = createHash('sha256')
  .update([...scripts, 'css/site.css'].map(text).join('\0'))
  .digest('hex')
  .slice(0, 8);
const map = `<script type="importmap">${JSON.stringify({ imports: Object.fromEntries(scripts.map(f => [`./${f}`, `./${f}?v=${v}`])) })}</script>\n`;
for (const page of readdirSync('.').filter(f => f.endsWith('.html'))) {
  let html = text(page)
    .replace(/<script type="importmap">.*<\/script>\n/, '')
    .replace(/((?:src|href)="\/?(?:js|css)\/[\w-]+\.(?:js|css))(?:\?v=\w+)?"/g, `$1?v=${v}"`);
  html = html.replace(/<script type="module"/, map + '$&');
  writeFileSync(page, html);
}
console.log(v);
