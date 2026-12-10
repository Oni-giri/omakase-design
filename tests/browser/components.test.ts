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
  page = await openPage();
});
after(async () => {
  await browser?.close();
  assert.deepEqual(outside, [], 'the page asked for something outside 127.0.0.1');
  assert.deepEqual(errors, [], 'the page logged errors or warnings');
});

/** A page that records errors and blocks every request that leaves 127.0.0.1; `init` runs before the page's scripts. */
async function openPage(init?: () => void, from = browser) {
  const p = await from.newPage();
  p.setDefaultTimeout(5000);
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.route('**/*', (route) => {
    if (route.request().url().startsWith(url!)) return route.continue();
    outside.push(route.request().url());
    return route.abort();
  });
  if (init) await p.addInitScript(init);
  return p;
}
/** Runs `body` on a page of its own, made with `init` (in `from`, a browser of its own). */
async function onOwnPage(init: () => void, body: () => Promise<void>, from = browser) {
  const main = page;
  page = await openPage(init, from);
  try { await body(); } finally { await page.close(); page = main; }
}
async function scene(name: string, ready = '#root > *') {
  await page.goto('about:blank');
  await page.goto(`${url}#${name}`);
  await page.waitForSelector(ready);
}
/** Waits two frames: a modal that hides or shows by resizing is handled in the frame after the resize. */
const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 0)))));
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
  await call('setAppInert', true);
  await call('setAppInert', false);
  assert.equal(await inert('#appctl'), true, 'a later toggle by the app is followed too');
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

const shared = () => page.evaluate(() => {
  const s = (globalThis as unknown as Record<symbol, { stack: unknown[]; observer: unknown }>)[Symbol.for('omakase.dialogs.v1')]!;
  return { stack: s.stack.length, observer: !!s.observer };
});

test('A modal hidden by a media query or a closed <details> lets the page go, and takes focus back when it shows', async () => {
  await scene('Hiding');
  await page.click('#open-side');
  assert.equal(await active(), 'in-side');
  await page.setViewportSize({ width: 600, height: 720 });
  await settle();
  assert.equal(await inert('#page'), false, 'a media query hid the modal: the page works');
  assert.equal(await page.evaluate(() => document.documentElement.style.overflow), '');
  await page.setViewportSize({ width: 1280, height: 720 });
  await settle();
  assert.equal(await inert('#page'), true);
  assert.equal(await active(), 'in-side', 'focus is back in the modal');
  await page.keyboard.press('Escape');
  await page.click('#open-det');
  await page.evaluate(() => { (document.getElementById('det') as HTMLDetailsElement).open = false; });
  await page.keyboard.press('Escape'); // no resize: the next key notices the modal is gone
  assert.equal(await inert('#page'), false);
  await page.click('#page');
  assert.equal(await active(), 'page');
  await page.evaluate(() => { (document.getElementById('det') as HTMLDetailsElement).open = true; });
  await page.keyboard.press('Shift');
  assert.equal(await inert('#page'), true);
  assert.equal(await active(), 'in-det');
  await page.keyboard.press('Escape');
  assert.deepEqual(await titles(), []);
});

test('Without checkVisibility (Safari before 17.4) a hidden modal still lets the page go', async () => {
  await onOwnPage(() => { delete (Element.prototype as Partial<Element>).checkVisibility; }, async () => {
    await scene('Hiding');
    assert.equal(await page.evaluate(() => typeof Element.prototype.checkVisibility), 'undefined');
    await page.click('#open-side');
    assert.equal(await active(), 'in-side');
    assert.equal(await inert('#page'), true);
    await page.evaluate(() => document.getElementById('side')!.style.setProperty('display', 'none', 'important'));
    await settle();
    assert.equal(await inert('#page'), false);
    await page.evaluate(() => document.getElementById('side')!.style.removeProperty('display'));
    await settle();
    assert.equal(await active(), 'in-side');
  });
});

test('Toasts stay above twelve stacked dialogs, also with --om-overlay-z', async () => {
  for (const z of ['', '500']) {
    await scene('Deep');
    if (z) await page.evaluate((v) => document.documentElement.style.setProperty('--om-overlay-z', v), z);
    for (let n = 1; n <= 12; n++) await page.click(`#open-${n}`);
    assert.deepEqual((await titles()).length, 12);
    const hit = await page.evaluate(() => {
      const b = document.querySelector('.om-toast-act')!.getBoundingClientRect();
      return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.className;
    });
    assert.equal(hit, 'om-toast-act', `the toast's Undo is on top (--om-overlay-z ${z || 'default'})`);
  }
});

test('App code that keeps clearing inert ends up owning it, without a loop', async () => {
  await scene('Inert');
  await page.click('#open-inert');
  const r = await page.evaluate(async () => {
    const el = document.getElementById('appctl')!;
    let n = 0;
    new MutationObserver(() => { if (el.hasAttribute('inert') && n < 1000) { n++; el.removeAttribute('inert'); } }).observe(el, { attributes: true, attributeFilter: ['inert'] });
    el.removeAttribute('inert');
    await new Promise((done) => setTimeout(done, 50));
    return { removals: n, inert: el.hasAttribute('inert') };
  });
  assert.ok(r.removals <= 1, `set again once at most (${r.removals} removals)`);
  assert.equal(r.inert, false, 'the element is the app\'s now');
  assert.equal(await inert('#main'), true, 'the rest of the page is still inert');
});

test('The shared state takes an object made by an older copy with fewer fields', async () => {
  await onOwnPage(() => {
    (globalThis as unknown as Record<symbol, unknown>)[Symbol.for('omakase.dialogs.v1')] = { stack: [], ours: new Set(), opened: 0, scheduled: false, observer: null, scroll: null };
  }, async () => {
    await scene('Copies');
    await page.click('#open-a');
    await call('openB', null);
    assert.equal(await inert('#in-a'), true, 'both copies use the older object');
    await page.keyboard.press('Escape');
    assert.equal(await active(), 'in-a');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.querySelectorAll('[inert]').length), 0);
  });
});

test('Style and class changes on html and body cost nothing while a modal is open', async () => {
  await scene('Big');
  await page.click('#open-big');
  const ms = await page.evaluate(async () => {
    const t = performance.now();
    for (let i = 0; i < 50; i++) {
      document.body.classList.toggle('x');
      document.documentElement.style.setProperty('--x', String(i));
      await Promise.resolve(); await Promise.resolve();
    }
    return (performance.now() - t) / 50;
  });
  assert.ok(ms < 1, `${ms.toFixed(2)} ms per change`);
});

test('Focus the app moves behind an open modal comes back into it', async () => {
  await scene('Inert');
  await page.click('#open-inert');
  await page.evaluate(() => {
    const late = document.body.appendChild(document.createElement('button'));
    late.id = 'late-focus';
    late.focus();
  });
  await settle();
  assert.equal(await inert('#late-focus'), true);
  assert.equal(await active(), 'field');
});

test('A modal whose page is removed (body.innerHTML) lets the page go, and stops when React unmounts it', async () => {
  await scene('Inert');
  await page.click('#open-inert');
  await page.evaluate(() => { document.body.innerHTML = '<button id="fresh">fresh</button>'; });
  await settle();
  assert.deepEqual(await shared(), { stack: 1, observer: true }, 'kept until React unmounts it: it may be put back');
  assert.equal(await page.evaluate(() => document.documentElement.style.overflow), '');
  await page.click('#fresh');
  assert.equal(await active(), 'fresh');
  await call('unmount', null);
  assert.deepEqual(await shared(), { stack: 0, observer: false });
  const cdp = await page.context().newCDPSession(page);
  const { result } = await cdp.send('Runtime.evaluate', { expression: 'document' });
  const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId! });
  await cdp.detach();
  assert.deepEqual(listeners.filter((l) => ['keydown', 'pointerdown', 'focusin', 'focusout'].includes(l.type)).map((l) => l.type), []);
  assert.equal(await page.evaluate(() => document.querySelectorAll('[inert]').length), 0);
});

test('A modal taken out of the page and put back works again', async () => {
  await scene('Detach');
  await page.click('#open-host');
  await page.evaluate(() => { const h = document.getElementById('host')!; (window as unknown as { held: Element }).held = h; h.remove(); });
  await settle();
  assert.equal(await inert('#page'), false, 'while it is out, the page works');
  assert.equal(await page.evaluate(() => document.documentElement.style.overflow), '');
  await page.click('#page');
  assert.equal(await active(), 'page');
  await page.evaluate(() => { document.getElementById('root')!.firstElementChild!.appendChild((window as unknown as { held: Element }).held); });
  await settle();
  assert.equal(await inert('#page'), true);
  assert.equal(await page.evaluate(() => document.documentElement.style.overflow), 'hidden');
  assert.equal(await active(), 'in-host', 'focus is back in the modal');
  await page.keyboard.press('Escape');
  assert.deepEqual(await titles(), [], 'Esc closes it');
  assert.equal(await inert('#page'), false);
});

test('An autofocus field in the modal\'s HTML gets focus', async () => {
  await scene('Autofocus');
  await page.click('#open-af');
  assert.equal(await active(), 'a2');
});

test('With real scrollbars, showing a modal again raises no error, and the lock keeps the page where it was', async () => {
  const withBars = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
  try {
    await onOwnPage(() => {
      const w = window as unknown as { winErrors: string[] };
      w.winErrors = [];
      window.addEventListener('error', (e) => w.winErrors.push(e.message));
    }, async () => {
      await scene('Tall');
      const width = () => page.evaluate(() => document.getElementById('page')!.getBoundingClientRect().width);
      const bar = await page.evaluate(() => innerWidth - document.documentElement.clientWidth);
      assert.ok(bar > 0, 'the page has a scrollbar');
      const before = await width();
      await page.click('#open-tall');
      const pad = () => page.evaluate(() => getComputedStyle(document.body).paddingRight);
      assert.equal(await pad(), `${bar}px`);
      assert.equal(await width(), before, 'the padding takes the scrollbar\'s place');
      const wrap = (display: string) => page.evaluate((d) => document.getElementById('wrap')!.style.setProperty('display', d, 'important'), display);
      for (let i = 0; i < 3; i++) {
        await wrap('none');
        await settle();
        assert.equal(await page.evaluate(() => document.documentElement.style.overflow), '');
        await wrap('block');
        await settle();
        assert.equal(await page.evaluate(() => document.documentElement.style.overflow), 'hidden');
      }
      assert.deepEqual(await page.evaluate(() => (window as unknown as { winErrors: string[] }).winErrors), []);
      await page.keyboard.press('Escape');
      await page.addStyleTag({ content: 'html{scrollbar-gutter:stable}' });
      await page.click('#open-tall');
      assert.equal(await pad(), '0px', 'scrollbar-gutter: stable needs no padding');
      assert.equal(await width(), before);
      await page.keyboard.press('Escape');
    }, withBars);
  } finally {
    await withBars.close();
  }
});

test('Inert the app sets and clears in one go is set again', async () => {
  await scene('Inert');
  await page.click('#open-inert');
  await page.evaluate(() => { const m = document.getElementById('main')!; m.inert = true; m.inert = false; });
  await settle();
  assert.equal(await inert('#main'), true);
});

test('A control in a live region that becomes usable behind a modal is made inert', async () => {
  await scene('Live');
  await page.click('#open-live');
  await page.evaluate(() => {
    document.querySelector('.om-alert')!.insertAdjacentHTML('beforeend',
      '<button id="l-dis" disabled>a</button><a id="l-href">b</a><span id="l-tab">c</span><div id="l-edit">d</div><button id="l-hid" hidden>e</button>');
  });
  await settle();
  await page.evaluate(() => {
    (document.getElementById('l-dis') as HTMLButtonElement).disabled = false;
    (document.getElementById('l-href') as HTMLAnchorElement).href = '#x';
    document.getElementById('l-tab')!.tabIndex = 0;
    document.getElementById('l-edit')!.contentEditable = 'true';
    document.getElementById('l-hid')!.hidden = false;
  });
  await settle();
  for (const id of ['l-dis', 'l-href', 'l-tab', 'l-edit', 'l-hid']) assert.equal(await inert(`#${id}`), true, id);
});

test('A modal hidden by hidden="until-found" or content-visibility lets the page go, and takes focus back when it shows', async () => {
  await scene('Hiding');
  await page.click('#open-uf');
  await page.evaluate(() => document.getElementById('uf')!.setAttribute('hidden', 'until-found'));
  await settle();
  assert.equal(await inert('#page'), false);
  await page.evaluate(() => document.getElementById('uf')!.removeAttribute('hidden'));
  await settle();
  assert.equal(await inert('#page'), true);
  assert.equal(await active(), 'in-uf');
  await page.evaluate(() => { document.getElementById('uf')!.style.contentVisibility = 'hidden'; });
  await settle();
  await page.evaluate(() => { document.getElementById('uf')!.style.contentVisibility = ''; });
  await settle();
  await page.keyboard.press('Shift');
  assert.equal(await active(), 'in-uf', 'the next key brings focus back');
  await page.keyboard.press('Escape');
  assert.deepEqual(await titles(), []);
});
