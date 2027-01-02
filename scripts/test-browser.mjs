// Opens every example in all eight themes, on a desktop, a phone and the smallest phone. Fails on a script error, a missing file,
// a page that scrolls sideways, or an accessibility problem. Once: npx playwright-core install chromium
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname } from 'node:path';
import { chromium } from 'playwright-core';

const root = new URL('..', import.meta.url);
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const server = createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1);
  if (path === 'favicon.ico') { r.writeHead(204).end(); return; }
  try { const body = readFileSync(new URL(path, root)); r.writeHead(200, { 'content-type': types[extname(path)] || 'text/plain' }).end(body); } catch { r.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const base = `http://127.0.0.1:${server.address().port}/`;
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const { themes } = JSON.parse(readFileSync(new URL('scripts/known.json', root), 'utf8'));
const only = process.argv[2];
const pages = readdirSync(new URL('examples/components/', root)).filter((f) => f.endsWith('.html') && (!only || f.startsWith(only)));
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const problems = [];
let seen = 0;
const jobs = pages.flatMap((f) => themes.flatMap((theme) => [1280, 390, 320].map((width) => [f, theme, width])));
// An opening drawn for one product comes in one theme.
if (!only || 'landings'.startsWith(only)) for (const f of readdirSync(new URL('examples/landings/', root)).filter((x) => x.endsWith('.html'))) for (const width of [1280, 390, 320]) jobs.push(['../landings/' + f, 'grove-light', width]);
await Promise.all(Array.from({ length: 8 }, async () => { for (let job; (job = jobs.shift());) {
  const [f, theme, width] = job;
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' }), say = (m) => problems.push(`${f.slice(0, -5)}, ${theme}, ${width}px: ${m}`);
  page.on('pageerror', (e) => say(e.message)); page.on('response', (r) => r.status() >= 400 && say(`${r.status()} ${r.url()}`));
  await page.goto(`${base}examples/components/${f}?theme=${theme}`, { waitUntil: 'load' }); await page.waitForTimeout(150);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (over > 0) say(`scrolls sideways by ${over}px`);
  if (width === 1280) {
    await page.evaluate(axe);
    for (const v of await page.evaluate(() => window.axe.run('.om-app', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }).then((r) => r.violations.map((x) => `${x.id} (${x.nodes.length}), ${x.nodes[0].html.slice(0, 110)}`)))) say(v);
  }
  seen++; await page.close();
} }));
await browser.close(); server.close();
if (problems.length) { console.log([...new Set(problems)].join('\n')); console.log(`\n${problems.length} problem(s) in ${seen} views.`); process.exit(1); }
console.log(`${seen} views: ${pages.length} parts, ${themes.length} themes, three widths. No problems.`);
