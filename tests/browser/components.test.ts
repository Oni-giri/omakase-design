// Dev-only: dialog and select behaviour in headless Chromium, for what jsdom cannot show (Tab order, inert, stacking,
// layout). Run by scripts/test-browser.mjs, which serves tests/browser/scenes.tsx at OMAKASE_TEST_URL.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, type Browser, type Page } from 'playwright-core';

const url = process.env.OMAKASE_TEST_URL;
let browser: Browser;
let page: Page;
const errors: string[] = [];
const outside: string[] = [];

before(async () => {
  assert.ok(url, 'run through scripts/test-browser.mjs');
  try {
    browser = await chromium.launch();
  } catch (e) {
    throw new Error(`No Chromium for playwright-core. Install it once with: npx playwright-core install chromium\n${String(e)}`);
  }
  page = await browser.newPage();
  page.setDefaultTimeout(5000);
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/*', (route) => {
    if (route.request().url().startsWith(url)) return route.continue();
    outside.push(route.request().url());
    return route.abort();
  });
});
after(async () => {
  await browser?.close();
  assert.deepEqual(outside, [], 'the page asked for something outside 127.0.0.1');
  assert.deepEqual(errors, [], 'the page logged errors or warnings');
});

async function scene(name: string, ready = '#root > *') {
  await page.goto('about:blank');
  await page.goto(`${url}#${name}`);
  await page.waitForSelector(ready);
}
const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 0))));
/** The focused element's id (looking into shadow roots), else its aria-label, else its tag. */
const active = () => page.evaluate(() => {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a ? a.id || a.getAttribute('aria-label') || a.tagName : null;
});
async function tabs(n: number, shift = false) {
  const seen: Array<string | null> = [];
  for (let i = 0; i < n; i++) { await page.keyboard.press(shift ? 'Shift+Tab' : 'Tab'); seen.push(await active()); }
  return seen;
}
/** Calls a hook of the scene (window.om) and waits until React has rendered and run its effects. */
async function call(name: string, arg: unknown) {
  await page.evaluate(([n, a]) => ((window as unknown as { om: Record<string, (v: unknown) => void> }).om[n as string]!)(a), [name, arg]);
  await settle();
}
const titles = () => page.evaluate(() => [...document.querySelectorAll('[role="dialog"] h2')].map((h) => h.textContent));
const inert = (sel: string) => page.evaluate((s) => !!document.querySelector(s)?.closest('[inert]'), sel);

test('Tab is the browser\'s inside a modal: radio groups, shadow DOM, and it wraps both ways', async () => {
  await scene('Tab');
  await page.click('#open-tab');
  assert.equal(await active(), 'first');
  assert.deepEqual(await tabs(6), ['r2', 's1', 's2', 'last', 'Close', 'first']);
  assert.deepEqual(await tabs(2, true), ['Close', 'last']);
  assert.equal(await inert('#after'), true);
});

test('Tab from an element with tabindex=-1 goes to the next control', async () => {
  await scene('Tab');
  await page.click('#open-tab');
  await page.click('#mid');
  assert.equal(await active(), 'mid');
  assert.deepEqual(await tabs(1), ['last']);
  await page.click('#mid');
  assert.deepEqual(await tabs(1, true), ['s2']);
});

test('A positive tabindex inside a modal comes first, and wrapping keeps that order', async () => {
  await scene('Order');
  await page.click('#open-order');
  await page.focus('#p');
  assert.deepEqual(await tabs(3), ['Close', 'z', 'p']);
  assert.deepEqual(await tabs(3, true), ['z', 'Close', 'p']);
});

test('A modal opened from another paints on top, takes clicks and Tab, and Esc closes it first, wherever it is in the page', async () => {
  await scene('Stack');
  await page.click('#open-a');
  await page.click('#open-b');
  assert.equal(await active(), 'b-ok');
  const onTop = await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('[role="dialog"]')?.querySelector('h2')?.textContent);
  assert.equal(onTop, 'B confirm');
  await page.click('#b-2');
  assert.equal(await active(), 'b-2');
  assert.deepEqual(await tabs(2), ['Close', 'b-ok']);
  assert.equal(await inert('#open-b'), true, 'A is behind B');
  await page.keyboard.press('Escape');
  assert.deepEqual(await titles(), ['A edit']);
  assert.equal(await active(), 'open-b');
  assert.equal(await inert('#open-b'), false);
  await page.keyboard.press('Escape');
  assert.deepEqual(await titles(), []);
  assert.equal(await active(), 'open-a');
});

test('Closing one of two open modals keeps the page inert behind the other', async () => {
  await scene('Siblings');
  await page.focus('#bg');
  await call('setA', true);
  await call('setB', true);
  await call('setA', false);
  assert.deepEqual(await titles(), ['B']);
  assert.equal(await inert('#main'), true);
  assert.equal(await inert('#b'), false);
  await page.keyboard.press('Escape');
  assert.equal(await inert('#main'), false);
  assert.equal(await active(), 'bg');
});

test('Inert set by the app is kept, and content added while a modal is open is inert until it closes', async () => {
  await scene('Inert');
  await page.click('#open-inert');
  await page.evaluate(() => {
    const late = document.createElement('div');
    late.id = 'body-late';
    late.innerHTML = '<button>portal</button>';
    document.body.appendChild(late);
  });
  await call('setExtra', true);
  await page.waitForFunction(() => !!document.querySelector('#late') && !!document.querySelector('#body-late')?.closest('[inert]'));
  assert.equal(await inert('#late'), true);
  await call('setAppInert', true);
  await page.keyboard.press('Escape');
  assert.deepEqual(await titles(), []);
  const left = await page.evaluate(() => ['#pre', '#appctl', '#main', '#body-late'].map((s) => document.querySelector(s)!.hasAttribute('inert')));
  assert.deepEqual(left, [true, true, false, false], 'app inert kept on #pre and #appctl, ours removed from #main and #body-late');
});

test('A toast shown while a modal is open stays usable and is announced', async () => {
  await scene('Toasts');
  await call('setT', true);
  await page.waitForSelector('.om-toast');
  assert.equal(await inert('.om-toast-act'), false);
  assert.equal(await inert('#main'), false, 'the toast is in #main, so #main is not made inert');
  // Chromium's own accessibility tree (what screen readers get), with aria-modal and inert applied.
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const seen = nodes.filter((n) => !n.ignored).map((n) => `${n.role?.value} ${n.name?.value ?? ''}`.trim());
  await cdp.detach();
  for (const node of ['status', 'StaticText Saved.', 'button Undo']) assert.ok(seen.includes(node), `${node} is in the accessibility tree`);
  await page.click('.om-toast-act');
  assert.match(await page.textContent('#main') ?? '', /undone/);
});

test('Focus returns to a roving-tabindex opener', async () => {
  await scene('Return');
  await page.click('#tb2');
  assert.equal(await active(), 'x');
  await page.keyboard.press('Escape');
  assert.equal(await active(), 'tb2');
});

test('A menu item that closes its menu and opens a modal returns focus to the menu trigger', async () => {
  await scene('Return');
  await page.click('#trigger');
  await page.click('#edit');
  assert.equal(await active(), 'x');
  await page.keyboard.press('Escape');
  assert.equal(await active(), 'trigger');
});

test('A modal opened while nothing had focus leaves focus on the page when it closes', async () => {
  await scene('Return');
  await call('setN', true);
  assert.equal(await active(), 'ok');
  await page.keyboard.press('Escape');
  assert.equal(await active(), 'BODY');
});

test('Select: hidden or display none hides the arrow too, in React and in HTML', async () => {
  await scene('Selects');
  const shown = await page.evaluate(() => ['#hidden', '#none', '#html-hidden'].map((s) => {
    const icon = document.querySelector(`${s} .om-ic`)!;
    return icon.getBoundingClientRect().width > 0;
  }));
  assert.deepEqual(shown, [false, false, false]);
});

test('Select: the arrow sits 12px from the end, also right to left', async () => {
  await scene('Selects');
  const gaps = await page.evaluate(() => ['#ltr', '#rtl'].map((s) => {
    const sel = document.querySelector(`${s} select`)!.getBoundingClientRect();
    const icon = document.querySelector(`${s} .om-ic`)!.getBoundingClientRect();
    const pad = getComputedStyle(document.querySelector(`${s} select`)!);
    return { start: Math.round(icon.left - sel.left), end: Math.round(sel.right - icon.right), padLeft: pad.paddingLeft, padRight: pad.paddingRight };
  }));
  assert.equal(gaps[0]!.end, 12);
  assert.equal(gaps[0]!.padRight, '36px');
  assert.equal(gaps[1]!.start, 12, 'right to left: the arrow is on the left');
  assert.equal(gaps[1]!.padLeft, '36px');
});

test('A modal hidden by a Suspense fallback lets the page go, and is the top again when it shows', async () => {
  await scene('Susp');
  await page.click('#open-susp');
  assert.equal(await active(), 'in');
  await call('suspend', null);
  assert.equal(await page.evaluate(() => document.querySelector('.om-overlay')!.checkVisibility()), false, 'React hid the modal');
  assert.equal(await inert('#fb'), false, 'the fallback is usable');
  assert.equal(await inert('#hdr'), false, 'the header is usable');
  assert.equal(await page.evaluate(() => document.documentElement.style.overflow), '', 'the page scrolls');
  await page.click('#fb');
  await call('resume', null);
  await page.waitForSelector('#in');
  await settle();
  assert.equal(await inert('#hdr'), true, 'inert again behind the modal');
  assert.equal(await page.evaluate(() => document.documentElement.style.overflow), 'hidden');
  assert.equal(await active(), 'in', 'focus is back in the modal');
  await page.keyboard.press('Escape');
  assert.deepEqual(await titles(), []);
});

test('Behind a modal, live regions are still announced but their controls are not usable', async () => {
  await scene('Live');
  await page.click('#open-live');
  assert.equal(await inert('.om-alert'), false, 'the alert region itself is not inert');
  assert.equal(await inert('#retry'), true);
  assert.equal(await inert('.om-code-b'), true, 'Copy is not a live region any more');
  assert.equal(await inert('#off-b'), true, 'aria-live="off" is not a live region');
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const seen = nodes.filter((n) => !n.ignored).map((n) => `${n.role?.value} ${n.name?.value ?? ''}`.trim());
  assert.deepEqual(seen.filter((n) => n.startsWith('button')), ['button Close'], 'no button behind the modal is exposed');
  assert.ok(seen.includes('StaticText Deploy failed'), 'the alert text is still there');
  // After blur() on the last field, Tab goes on from there: round to the modal's first control, not to Copy.
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await cdp.detach();
  assert.equal(await active(), 'Close');
});

test('Inert the app clears while a modal is open is set again, once', async () => {
  await scene('Inert');
  await page.click('#open-inert');
  await page.evaluate(() => {
    const w = window as unknown as { inertChanges: number };
    w.inertChanges = 0;
    new MutationObserver((r) => { w.inertChanges += r.length; }).observe(document.querySelector('#appctl')!, { attributes: true, attributeFilter: ['inert'] });
  });
  await call('setAppInert', true);
  await call('setAppInert', false);
  assert.equal(await inert('#appctl'), true, 'still inert behind the modal');
  await page.waitForTimeout(200);
  const changes = await page.evaluate(() => (window as unknown as { inertChanges: number }).inertChanges);
  assert.ok(changes <= 3, `the app's two changes and ours, no loop (saw ${changes})`);
  await page.keyboard.press('Escape');
  assert.equal(await inert('#appctl'), false, 'the app cleared it, so it is not inert after the modal');
});

test('The newest dialog stays on top when the app sets the overlay z-index, and --om-overlay-z raises them all', async () => {
  await scene('Siblings');
  await page.addStyleTag({ content: '.om-overlay{z-index:1000}' });
  await call('setA', true);
  await call('setB', true);
  const z = () => page.evaluate(() => [...document.querySelectorAll('.om-overlay')].map((o) => Number(getComputedStyle(o).zIndex)));
  const [a, b] = await z();
  assert.ok(b! >= a!, `B (later in the page, opened last) is not under A: ${a} / ${b}`);
  await scene('Stack');
  await page.addStyleTag({ content: ':root{--om-overlay-z:1000}' });
  await page.click('#open-a');
  await page.click('#open-b');
  const [zb, za] = await z();
  assert.ok(za! >= 1000 && zb! > za!, `B (earlier in the page, opened last) above A: ${za} / ${zb}`);
});

test('Two copies of Omakase on one page share one stack', async () => {
  await scene('Copies');
  await page.click('#open-a');
  await call('openB', null);
  assert.equal(await inert('#in-a'), true, 'A is behind B');
  assert.equal(await inert('#in-b'), false);
  assert.equal(await active(), 'in-b');
  await page.keyboard.press('Escape');
  assert.deepEqual(await titles(), ['A']);
  assert.equal(await inert('#in-a'), false);
  assert.equal(await active(), 'in-a', 'focus back in A');
  await page.keyboard.press('Escape');
  assert.deepEqual(await titles(), []);
  assert.equal(await page.evaluate(() => document.querySelectorAll('[inert]').length), 0);
});

/** Like active(), but inside the iframe #fr it says which of its buttons has focus. */
async function activeIn() {
  const a = await active();
  if (a !== 'fr') return a;
  const frame = page.frames().find((f) => f !== page.mainFrame());
  return `fr:${await frame?.evaluate(() => document.activeElement?.id || document.activeElement?.tagName)}`;
}
const frameLoaded = () => page.waitForFunction(() => !!document.querySelector<HTMLIFrameElement>('#fr')?.contentDocument?.querySelector('#in2'));
async function tabsIn(n: number, shift = false) {
  const seen: Array<string | null> = [];
  for (let i = 0; i < n; i++) { await page.keyboard.press(shift ? 'Shift+Tab' : 'Tab'); seen.push(await activeIn()); }
  return seen;
}

test('An iframe at either end of a modal adds no extra Tab stop', async () => {
  await scene('Iframe');
  await page.click('#open-last');
  await frameLoaded();
  assert.equal(await activeIn(), 'f');
  assert.deepEqual(await tabsIn(5), ['fr:in1', 'fr:in2', 'Close', 'f', 'fr:in1']);
  await page.focus('#f');
  assert.deepEqual(await tabsIn(4, true), ['Close', 'fr:in2', 'fr:in1', 'f']);
  await page.keyboard.press('Escape');
  await page.click('#open-first');
  await frameLoaded();
  await page.focus('#f');
  assert.deepEqual(await tabsIn(4, true), ['fr:in2', 'fr:in1', 'Close', 'f']);
  assert.deepEqual(await tabsIn(4), ['Close', 'fr:in1', 'fr:in2', 'f']);
});

test('A React app inside a shadow root makes the page around it inert', async () => {
  await scene('InShadow', '#outside');
  await page.click('#open-shadow');
  assert.equal(await active(), 'in');
  assert.equal(await inert('#outside'), true);
  assert.deepEqual(await tabs(3), ['Close', 'in', 'Close']);
  await page.keyboard.press('Escape');
  await settle();
  assert.equal(await inert('#outside'), false);
  assert.equal(await active(), 'open-shadow');
});

test('Changes inside a live region cost no recompute, even on a large page', async () => {
  await scene('Big');
  await page.click('#open-big');
  const ms = await page.evaluate(async () => {
    const live = document.getElementById('live')!;
    const times: number[] = [];
    for (let i = 0; i < 21; i++) {
      const t = performance.now();
      live.appendChild(document.createElement('span')).textContent = String(i);
      await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
      times.push(performance.now() - t);
    }
    return times.sort((a, b) => a - b)[10]!;
  });
  assert.ok(ms < 1.5, `median ${ms.toFixed(2)} ms per live-region change`);
  await page.evaluate(() => { for (let i = 0; i < 50; i++) document.body.appendChild(document.createElement('div')).className = 'late'; });
  await settle();
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('.late')].every((e) => e.hasAttribute('inert'))), true, 'new content is still made inert');
});
