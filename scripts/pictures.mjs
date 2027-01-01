// Makes the readme pictures from the real parts, so they never show an old design. Run: node scripts/pictures.mjs [name]
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { chromium } from 'playwright-core';

const root = new URL('..', import.meta.url), out = new URL('docs/pictures/', root), only = process.argv[2];
mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
let sheet = '';
const server = createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1);
  if (path === 'sheet') { r.writeHead(200, { 'content-type': 'text/html' }).end(sheet); return; }
  try { const body = readFileSync(new URL(path, root)); r.writeHead(200, { 'content-type': types[extname(path)] || 'text/plain' }).end(body); } catch { r.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const base = `http://127.0.0.1:${server.address().port}/`;
const S = ['studio', 'signal', 'grove', 'atlas'], name = (s) => s[0].toUpperCase() + s.slice(1);
const frame = (part, theme, w, h, css = '') => `<iframe src="/examples/components/${part}.html?theme=${theme}" style="inline-size:${w}px;block-size:${h}px;${css}"></iframe>`;
const html = (body, css, theme = 'studio-light') => `<!doctype html><html data-theme="${theme}"><meta charset="utf-8"><link rel="stylesheet" href="/css/omakase.css"><script src="/js/omakase.js"></script><style>
body { margin: 0; background: none } * { box-sizing: border-box } iframe { border: 0; display: block } .pic { position: relative; overflow: hidden } ${css}</style>${body}`;

// The same small screen in each style, side by side. The dark version swaps light and dark.
const screen = `<div class="top"><strong class="om-title">Projects</strong><button class="om-btn om-primary">New project</button></div>
  <article class="om-card om-metric"><div class="om-metric-label"><span class="om-mark" data-tone="amber" data-icon="clock"></span><span class="om-grow">In review</span></div><div class="om-value">4</div><div class="om-meta">With the client</div><div class="spark"></div></article>
  <article class="om-card box"><strong class="om-heading">Workload</strong><div class="load"></div></article>
  <article class="om-card rows">${[['Meridian', 'amber', 'In review', 'purple', 'layers'], ['Form &amp; Field', 'blue', 'In progress', 'blue', 'box'], ['Orbit Studio', 'green', 'Approved', 'amber', 'shapes']].map(([n, t, w, c, i]) => `<div><span class="om-tile" data-tone="${c}" data-icon="${i}"></span><b>${n}</b><span class="om-badge" data-tone="${t}">${w}</span></div>`).join('')}</article>`;
const draw = `<script>addEventListener('load', () => { document.querySelectorAll('[data-icon]').forEach((e) => { e.innerHTML = Omakase.icon(e.dataset.icon, 16); }); document.querySelectorAll('.screen').forEach((s) => {
  Omakase.chart(s.querySelector('.spark'), 'spark', { values: [1, 1, 2, 4, 3, 4, 6, 3, 1, 2, 5, 4], tone: 'amber' });
  Omakase.chart(s.querySelector('.load'), 'load', { states: [{ label: 'In progress', tone: 'blue' }, { label: 'In review', tone: 'amber' }], rows: [['Maya', 'MC', 'purple', [1, 2], 4], ['Jules', 'JR', 'blue', [1, 1], 3], ['Anna', 'AR', 'amber', [1, 1], 3], ['Ravi', 'RS', 'green', [1, 0], 2]].map(([name, initials, tone, parts, total]) => ({ name, initials, tone, parts, total })) }); }); })</script>`;
const opening = (mode) => {
  const modes = mode === 'light' ? ['light', 'dark', 'light', 'dark'] : ['dark', 'light', 'dark', 'light'];
  return html(`<div class="pic om-app"><header><h1>Omakase</h1><p>One set of parts.<br>Four styles, light and dark.</p></header>
  <div class="screens">${S.map((s, i) => `<section><h2 class="h">${name(s)}</h2><div class="om-app screen" data-theme="${s}-${modes[i]}" data-density="compact">${screen}</div></section>`).join('')}</div></div>${draw}`,
  `.pic { inline-size: 1600px; padding: 76px 56px 60px; border-radius: 28px; background: var(--om-bg) }
  header { display: flex; align-items: flex-end; justify-content: space-between } h1 { margin: 0 0 0 -5px; font-size: 132px; font-weight: 500; letter-spacing: -.065em; line-height: .86 } header p { margin: 0; font-size: 30px; line-height: 1.28; letter-spacing: -.03em; color: var(--om-muted) }
  .screens { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-block-start: 60px } .pic.pic h2.h { margin: 0 0 16px 2px; font-size: 20px; font-weight: 500; letter-spacing: -.02em }
  .screen { display: grid; gap: 16px; align-content: start; padding: 20px; block-size: 776px; border-radius: 20px; background: var(--om-bg); box-shadow: 0 0 0 1px var(--om-edge), 0 24px 60px -30px #0006 } .screen > .om-card { background: var(--om-surface) } .screen > .om-metric { block-size: 194px }
  .top { display: flex; align-items: center; justify-content: space-between } .box { padding: 16px; display: grid; gap: 14px; align-content: start; block-size: 278px; overflow: hidden } .rows { padding: 2px 16px } .rows > div { display: flex; align-items: center; gap: 10px; block-size: 52px; font-size: 14px; letter-spacing: -.012em } .rows > div + div { border-block-start: 1px solid var(--om-line) } .rows b { flex: 1; font-weight: 500 }`, `studio-${mode}`);
};
// One style: the workspace, light on the left and dark on the right.
const style = (s) => html(`<div class="pic">${frame('Workspace', s + '-light', 1360, 850)}${frame('Workspace', s + '-dark', 1360, 850, 'position:absolute;inset:0;clip-path:polygon(56% 0, 100% 0, 100% 100%, 44% 100%)')}</div>`,
  `.pic { inline-size: 1360px; block-size: 850px; border-radius: 20px } .pic::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1.5px #80808059 }`);
const columns = (inside, css, h, mode = ['light', 'light', 'light', 'light']) => html(`<div class="pic">${S.map((s, i) => `<section class="om-app" data-theme="${s}-${mode[i]}"><h2 class="h">${name(s)}</h2>${inside}</section>`).join('')}</div>`,
  `.pic { inline-size: 1600px; ${h ? `block-size: ${h}px;` : ''} display: grid; grid-template-columns: repeat(4, 1fr); border-radius: 20px } .pic::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1.5px #80808059 }
  section { padding: 28px 32px; min-inline-size: 0 } section + section { border-inline-start: 1px solid #80808040 } .pic.pic h2.h { margin: 0 0 24px; font-size: 19px; font-weight: 500; letter-spacing: -.02em; color: var(--om-muted) } ${css}`);
const markup = columns(`<div class="om-row"><button class="om-btn om-primary">Approve</button><button class="om-btn">Ask for a change</button></div><div class="om-row"><span class="om-badge" data-tone="amber">In review</span><span class="om-badge" data-tone="green">Approved</span></div><progress class="om-progress" data-tone="blue" aria-label="Progress" max="100" value="62"></progress>`,
  `section { display: grid; gap: 22px; align-content: start } .pic.pic section h2.h { margin: 0 } .om-row { display: flex; gap: 10px } .om-row + .om-row { gap: 20px } .om-progress { inline-size: 100% }`, 236, ['light', 'dark', 'light', 'dark']);
const charts = columns('<h3>Is it above last week?</h3><div class="bars"></div><h3>Where is it heading?</h3><div class="trend"></div><h3>How was each week?</h3><div class="weeks"></div>',
  `section { padding-block-end: 32px } .pic.pic h3 { margin: 0 0 18px; font-size: 16px; font-weight: 600; letter-spacing: -.02em } .bars, .trend { margin-block-end: 34px }`, 0) + `<script>addEventListener('load', () => document.querySelectorAll('section').forEach((s) => {
  Omakase.chart(s.querySelector('.bars'), 'bars', { rows: [{ label: 'In progress', tone: 'blue', value: 7, before: 5 }, { label: 'In review', tone: 'amber', value: 4, before: 6 }, { label: 'Approved', tone: 'green', value: 9, before: 7 }], beforeLabel: 'Last week' });
  Omakase.chart(s.querySelector('.trend'), 'trend', { values: [3, 5, 4, 3, 7, 5, 6, 9, 10, 8, 11, 12], tone: 'blue', unit: 'week' });
  Omakase.chart(s.querySelector('.weeks'), 'weeks', { values: [4, 6, 5, 8, 7, 9, 12, 10, 8, 7, 11, 9], tone: 'amber', unit: 'week' }); }))</script>`;
const lights = html(`<div class="pic">${S.map((s) => `<div>${frame('EdgeLight', s + '-light', 1000, 712)}</div>`).join('')}</div>`, `.pic { inline-size: 1600px; block-size: 1148px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px } .pic > div { overflow: hidden; border-radius: 20px; block-size: 568px } .pic iframe { zoom: .797 }`);
const one = (part, theme) => html(`<div class="pic">${frame(part, theme, 1360, 850)}</div>`, `.pic { inline-size: 1360px; block-size: 850px; border-radius: 20px } .pic::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1.5px #80808059 }`);

const pictures = { 'opening-light': opening('light'), 'opening-dark': opening('dark'), ...Object.fromEntries(S.map((s) => [s, style(s)])), markup, charts, lights, assistant: one('Chat', 'studio-light'), page: one('../landings/cut-paper', 'grove-light') };
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [n, s] of Object.entries(pictures)) {
  if (only && !n.startsWith(only)) continue;
  sheet = s;
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' });
  page.on('pageerror', (e) => console.log(n, e.message));
  await page.goto(base + 'sheet', { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700);
  writeFileSync(new URL(n + '.png', out), await page.locator('.pic').first().screenshot({ omitBackground: true })); console.log('made', n); await page.close();
}
await browser.close(); server.close();
