// Cases that broke once: the public menu on a narrow screen, parts outside the workspace, odd chart values, and changes of mode.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = new URL('..', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
const css = read('css/omakase.css').replace(/@font-face[^}]*\}/g, ''), js = read('js/omakase.js');
let failed = 0;
const ok = (name, yes, more) => { if (!yes) { failed++; console.log(`!! ${name}${more === undefined ? '' : ': ' + JSON.stringify(more)}`); } };
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const open = async (body, { width = 1280, theme = 'studio-light', lang = 'en', head = '' } = {}) => {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  await page.setContent(`<!doctype html><html lang="${lang}" data-theme="${theme}"><head><style>${css}</style><script>${js}</script>${head}</head>${body}</html>`);
  return page;
};
const over = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

/* ---- the public menu ---- */
const site = (links, button = 'Open demo') => `<body><div class="om-app om-website" data-density="comfortable"><div class="om-site"><nav class="om-site-nav"><a class="om-site-brand" href="#"><svg width="24" height="24"></svg>Folio</a>${links.length ? `<div class="om-site-links">${links.map((l) => `<a href="#">${l}</a>`).join('')}</div>` : ''}${button ? `<a class="om-cta-main om-sm" href="#">${button}</a>` : ''}</nav><header class="om-hero"><h1 class="om-hero-title">Projektzusammenarbeit ohne Umwege.</h1></header></div></div></body>`;
const menus = { three: [['Preview', 'Workflow', 'FAQ']], four: [['Product', 'Pricing', 'Customers', 'FAQ']], German: [['Funktionen', 'Anwendungsbeispiele', 'Preisübersicht', 'Häufige Fragen'], 'Kostenlos testen'], none: [[]], 'no button': [['Preview', 'FAQ'], ''] };
for (const [name, [links, button]] of Object.entries(menus)) for (const width of [320, 360, 390, 600, 881, 1280]) {
  const page = await open(site(links, button), { width, lang: 'de' });
  const at = await page.evaluate(() => { const r = document.querySelector('.om-site-nav > :last-child').getBoundingClientRect(), nav = document.querySelector('.om-site-nav'), s = getComputedStyle(nav); return { end: Math.round(r.right), edge: Math.round(nav.getBoundingClientRect().right - parseFloat(s.paddingRight)) }; });
  ok(`menu with ${name} links at ${width}px scrolls sideways`, (await over(page)) <= 0, await over(page));
  ok(`menu with ${name} links at ${width}px does not end on the page edge`, Math.abs(at.end - at.edge) <= 1, at);
  await page.close();
}

for (const width of [320, 390, 768, 1280]) {
  const page = await open(site([]).replace('</a></nav>', '</a><div class="om-site-links" id="l" popover onclick="this.hidePopover()">' + ['Funktionen', 'Anwendungsbeispiele', 'Preisübersicht', 'Häufige Fragen'].map((l) => `<a href="#x">${l}</a>`).join('') + '</div><a class="om-cta-main om-sm" href="#">Kostenlos testen</a><button class="om-site-menu" popovertarget="l" aria-label="Menu"></button></nav>').replace(/<a class="om-cta-main om-sm" href="#">Open demo<\/a>/, ''), { width });
  const links = page.locator('.om-site-links > a'), seen = async () => (await links.evaluateAll((all) => all.filter((a) => { const r = a.getBoundingClientRect(); return a.checkVisibility() && r.width > 0 && r.left >= 0 && r.right <= innerWidth; }).length));
  ok(`the bar with a menu at ${width}px scrolls sideways`, (await over(page)) <= 0);
  if (width === 1280) { ok('on a wide screen the links stand in the bar', (await seen()) === 4 && !(await page.locator('.om-site-menu').isVisible())); await page.close(); continue; }
  ok(`the menu at ${width}px starts closed`, (await seen()) === 0);
  await page.click('.om-site-menu'); ok(`the menu at ${width}px shows every link`, (await seen()) === 4, await seen());
  await page.keyboard.press('Escape'); ok(`Escape closes the menu at ${width}px`, (await seen()) === 0);
  await page.click('.om-site-menu'); await links.first().click(); ok(`a link closes the menu at ${width}px`, (await seen()) === 0);
  await page.close();
}

/* ---- full pages, and parts outside the workspace ---- */
for (const k of ['om-workspace', 'om-website', 'om-chat']) for (const wrap of [(s) => s, (s) => `<div id="root">${s}</div>`]) {
  const page = await open(`<body>${wrap(`<div class="om-app ${k}">x</div>`)}</body>`);
  ok(`${k} keeps the margin of the browser`, (await page.evaluate(() => getComputedStyle(document.body).margin)) === '0px'); await page.close();
}
{ const page = await open('<body><p>Another site</p><div class="om-app">x</div></body>'); ok('a part inside another page changes that page', (await page.evaluate(() => getComputedStyle(document.body).margin)) === '8px'); await page.close(); }
const parts = `<div class="om-results"><div class="om-scroll"><table class="om-table"><tbody><tr class="om-row-link"><th scope="row"><button class="om-btn om-row-action">Meridian</button></th><td>In review</td></tr></tbody></table></div></div><div class="om-board"><section class="om-lane"><article class="om-card"><button class="om-card-link">Form</button></article></section></div><div class="om-toast om-notice om-cluster">Saved.</div>`;
const look = (page) => page.evaluate(() => ['.om-results > .om-scroll', '.om-row-action', '.om-card-link', '.om-toast'].map((q) => { const s = getComputedStyle(document.querySelector(q)); return [s.borderTopWidth, s.paddingLeft, s.backgroundColor, s.position, s.borderRadius].join(' '); }));
{ const a = await open(`<body class="om-app">${parts}</body>`), b = await open(`<body class="om-app om-workspace">${parts}</body>`); const x = await look(a), y = await look(b); ok('table, board or message needs the workspace', x.join() === y.join(), [x, y]); await a.close(); await b.close(); }

/* ---- charts ---- */
const page = await open('<body class="om-app"><div id="c"></div></body>');
const draw = (type, data) => page.evaluate(([t, d]) => { const v = (x) => JSON.parse(JSON.stringify(x), (k, y) => (y === 'INF' ? Infinity : y)); const el = document.getElementById('c'); try { const c = Omakase.chart(el, t, v(d)); return { html: el.innerHTML, text: el.innerText, said: el.querySelector('[aria-label]')?.getAttribute('aria-label') ?? '', tips: [...el.querySelectorAll('[data-tip]')].map((i) => i.dataset.tip), gaps: el.querySelectorAll('[data-gap]').length, note: c.note }; } catch (e) { return { error: e.message }; } }, [type, data]);
const series = ['trend', 'steps', 'weeks', 'days', 'spark'], sets = { states: [{ label: 'Open', tone: 'blue' }], rows: [{ name: 'Maya', parts: ['INF'], total: 'INF' }] };
const odd = [...series.flatMap((t) => [[t, { values: [1, 'INF', 3] }], [t, { values: [null, null] }], [t, { values: [5] }], [t, { values: [0, 0] }], [t, { values: Array(20000).fill(3) }]]), ['bars', { rows: [{ label: 'A', value: 'INF', before: 2 }], total: 'INF' }], ['load', sets], ['units', sets], ['petals', { parts: [{ label: 'A', tone: 'blue', value: 'INF' }] }], ['strip', { parts: [{ label: 'A', tone: 'blue', value: 'INF' }] }], ['ring', { value: 'INF', total: 'INF' }], ['progress', { rows: [{ name: 'A', value: 'INF', total: 0 }] }]];
for (const [type, data] of odd) { const r = await Promise.race([draw(type, data), new Promise((no) => setTimeout(() => no({ error: 'never ends' }), 8000))]); ok(`${type} with odd values`, !r.error && !/NaN|Infinity|undefined/.test(r.html), r.error ?? r.html?.match(/.{30}(NaN|Infinity|undefined).{20}/)?.[0]); if (r.error === 'never ends') break; }
for (const type of Object.keys(JSON.parse(read('scripts/known.json')).charts.reduce((o, k) => ({ ...o, [k]: 1 }), {})).filter((t) => t !== 'ring')) { const r = await draw(type, { values: series.includes(type) ? [] : undefined, rows: [], parts: type === 'petals' || type === 'strip' ? [] : undefined, states: [] }); ok(`${type} without data`, r.text?.includes('No data yet.'), r); }
{ const r = await draw('trend', { values: [-500, 200, null, 300, -50] }); ok('trend changes a figure below zero', r.said.includes('-500, 200, no data, 300, -50') && r.tips[0].startsWith('-500') && r.tips[2].startsWith('no data') && r.note.includes('below zero'), r.said + ' ' + r.note); ok('trend draws through a gap', (r.html.match(/class="om-ch-line" d="([^"]*)"/)[1].match(/M/g) || []).length === 2); }
{ const r = await draw('bars', { rows: [{ label: 'A', value: -400, before: 100 }, { label: 'B', value: null }, { label: 'C', value: 4 }] }); ok('bars change a figure', r.said === 'A -400, 500 fewer than last week; B no data; C 4' && /-400/.test(r.text) && /No data/.test(r.text), r.said); }
{ const r = await draw('bars', { rows: [{ label: 'A', value: 0.1 + 0.2, before: 0.1 }] }); ok('figures show rounding errors', !/0000|9999/.test(r.html.replace(/style="[^"]*"/g, '')), r.said); }
{ const r = await draw('days', { values: Array(182).fill(null).map((_, i) => (i < 7 ? null : 1)) }); ok('a week without data is a gap', r.gaps >= 1 && r.note.includes('One bar is a week.'), r.gaps); }
const evil = '<img src=x onerror="window.hit=1">', row = { label: evil, name: evil, initials: evil, tone: evil, value: evil, before: evil, total: evil, parts: [evil], names: [[evil]] };
for (const type of ['load', 'units', 'bars', 'petals', 'strip', 'ring', 'progress', 'trend', 'steps', 'weeks', 'days']) { await draw(type, { ...row, caption: evil, rest: evil, beforeLabel: evil, unit: evil, states: [row], rows: [row], parts: [{ ...row, names: [evil] }], values: series.includes(type) ? [evil, 2] : undefined }); const n = await page.evaluate(() => { document.querySelectorAll('[data-petal],[data-legend]').forEach((b) => b.focus()); return document.querySelectorAll('#c img').length + (window.hit ?? 0); }); ok(`${type} puts text into the page as markup`, n === 0); }

/* ---- style and mode ---- */
await page.evaluate(() => { const el = document.createElement('div'); el.id = 'late'; window.late = Omakase.chart(el, 'spark', { values: [1, 2, 3] }); document.documentElement.dataset.theme = 'grove-light'; document.body.append(el); });
await page.waitForTimeout(200);
ok('a chart made before it is on the page keeps the wrong style', await page.evaluate(() => Boolean(document.querySelector('#late .om-ch-weeks'))));
await page.emulateMedia({ colorScheme: 'light' });
await page.evaluate(() => { Omakase.theme(document.documentElement, 'grove', 'auto'); Omakase.theme(document.documentElement, 'studio', 'light'); });
await page.emulateMedia({ colorScheme: 'dark' });
ok('an earlier "auto" goes on after a new choice', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'studio-light');
await page.evaluate(() => { window.stop = Omakase.theme(document.documentElement, 'studio', 'auto'); });
ok('"auto" follows the system', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'studio-dark');
await page.evaluate(() => window.stop()); await page.emulateMedia({ colorScheme: 'light' });
ok('stopping "auto" works', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'studio-dark');
ok('an unknown mode is an error', await page.evaluate(() => { try { Omakase.theme(document.documentElement, 'studio', 'system'); return false; } catch { return true; } }));
await browser.close();

const server = spawnSync('node', ['-e', `import(${JSON.stringify(new URL('js/omakase.js', root).href)}).then(() => console.log(Omakase.icon('plus').startsWith('<svg')))`], { encoding: 'utf8', cwd: fileURLToPath(root) });
ok('the script does not load on a server', server.stdout.trim() === 'true', server.stderr.slice(0, 300));
ok('the style sheet uses a feature that is too new', !/@scope\b/.test(css));
console.log(failed ? `${failed} case(s) failed.` : 'None of them breaks.');
process.exit(failed ? 1 : 0);
