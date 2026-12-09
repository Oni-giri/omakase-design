import { takeConsole } from './console';
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import * as O from '../react';
import { DetailPage } from '../examples/react/DetailPage';

let roots: Root[] = [];
function render(ui: React.ReactNode): HTMLElement {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(<React.StrictMode>{ui}</React.StrictMode>));
  return host;
}
afterEach(() => {
  for (const r of roots) act(() => r.unmount());
  roots = [];
  document.body.innerHTML = '';
  assert.deepEqual(takeConsole(), [], 'React logged errors or warnings');
});
const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => {
  const el = root.querySelector<T>(sel);
  assert.ok(el, `no element matches ${sel}`);
  return el;
};
/** Element identity check that never prints whole jsdom objects (their inspection can use gigabytes of memory). */
const describe = (el: unknown) => el instanceof Element ? `<${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className ? '.' + String(el.className).replace(/ /g, '.') : ''}>` : String(el);
function same(actual: unknown, expected: unknown, message = 'not the same element') {
  if (actual !== expected) assert.fail(`${message}: got ${describe(actual)}, expected ${describe(expected)}`);
}
const key = (el: Element, k: string, init: KeyboardEventInit = {}) =>
  act(() => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init })); });
const click = (el: HTMLElement) => act(() => { el.click(); });

// A stand-in for a router's link: renders a real <a> and records that it was used.
function TestLink({ href, ...rest }: O.LinkProps) {
  return <a data-router="yes" href={`/app${href}`} {...rest} />;
}

const everything = (
  <O.AppRoot theme="dark" density="comfortable">
    <O.Shell sidebar={<O.Sidebar brand={<O.Brand mark={<span />} name="Act-CI" sub="ci" />}><O.NavGroup label="Main"><O.NavItem href="/runs" active icon={<O.IconPipeline />} count={2} alert>Runs</O.NavItem></O.NavGroup></O.Sidebar>} rail={<O.Prop k="Status"><O.StatusGlyph status="done">Done</O.StatusGlyph></O.Prop>}>
      <O.TopBar><O.Container>top</O.Container></O.TopBar>
      <O.PageHeader title="Runs" breadcrumb={<O.Breadcrumb items={[{ label: 'Runs', href: '/runs' }, { label: '#4' }]} />} />
      <O.Card title="Card" meta="meta" actions={<O.Button size="sm" dashed>Save as view</O.Button>}><O.Panel>p</O.Panel></O.Card>
      <O.StatusTabs value="a" onChange={() => {}} items={[{ key: 'a', label: 'All', count: 3 }, { key: 'b', label: 'Done', status: 'done' }]} />
      <O.Segmented label="View" value="x" onChange={() => {}} options={[{ key: 'x', label: 'X' }, { key: 'y', label: 'Y' }]} />
      <O.Priority level="urgent" /><O.Priority level="low" showLabel /><O.Mark kind="bug">bug</O.Mark><O.Mark color="var(--project-sky)" shape="dots">x</O.Mark>
      <O.RatioBar segments={[{ value: 1, kind: 'pass' }, { value: 1, kind: 'fail' }]} label="1 of 2" /><O.Tile text="ab" large /><O.CodeBlock code="npm i" />
      <O.Sparkline values={[1, 3, 2]} label="trend" /><O.SearchField placeholder="Search" /><O.ProjectLabel color="var(--project-sky)">p</O.ProjectLabel>
      <O.StatTile label="KPI" value="3" ratio={{ segments: [{ value: 1, kind: 'accent' }] }} /><O.Redaction note="hidden" /><O.Skeleton /><O.Kbd>K</O.Kbd>
      <O.HoldButton onConfirm={() => {}}>Hold to delete</O.HoldButton>
      <O.Field id="f" label="Name" hint="hint"><O.Input id="f" /></O.Field><O.Select aria-label="s"><option>a</option></O.Select><O.Textarea aria-label="t" /><O.Checkbox aria-label="c" />
      <O.Switch checked onChange={() => {}} title="On" description="desc" /><O.Switch checked={false} title="Locked" locked />
      <O.FilterCondition field="Status" op="is" value="done" onRemove={() => {}} /><O.Menu open label="Menu" items={[{ label: 'One', onSelect: () => {} }]} />
      <O.InlineAlert title="Broke">why</O.InlineAlert><O.EmptyState>Nothing here.</O.EmptyState>
      <O.RunSteps steps={[{ label: 'a', state: 'done' }, { label: 'b', state: 'now', progress: 50 }, { label: 'c', state: 'todo' }]} />
      <ul><O.ActivityItem glyph={<O.StatusGlyph status="open" />} time="now" unread>event</O.ActivityItem></ul>
      <O.Toast state="pending">Saving</O.Toast><O.BulkBar count={2} onClear={() => {}}><O.BulkAction>Delete</O.BulkAction></O.BulkBar>
      <O.IconChevronDown /><O.IconRoleAuthor size={14} />
    </O.Shell>
  </O.AppRoot>
);

test('every component renders with React 19 in StrictMode, on the client and the server, without warnings', () => {
  assert.equal(React.version.split('.')[0], '19');
  const host = render(everything);
  assert.ok(host.querySelector('.om-shell'));
  assert.match(renderToString(everything), /om-shell/);
  render(<DetailPage />);
  assert.match(renderToString(<DetailPage />), /Retry with backoff/);
});

test('modals and the palette render on the server while open', () => {
  const html = renderToString(<><O.Modal open title="T" onClose={() => {}}>body</O.Modal><O.CommandPalette open onClose={() => {}} groups={[]} /></>);
  assert.match(html, /role="dialog"/);
});

test('links default to <a href>, and NavItem without href stays a plain anchor', () => {
  render(<>
    <O.NavItem href="/runs" active>Runs</O.NavItem>
    <O.NavItem id="nohref">No link</O.NavItem>
    <O.Breadcrumb items={[{ label: 'Runs', href: '/runs' }, { label: 'Middle' }, { label: '#7' }]} />
  </>);
  const nav = $<HTMLAnchorElement>('a.om-nav');
  assert.equal(nav.getAttribute('href'), '/runs');
  assert.equal(nav.getAttribute('aria-current'), 'page');
  assert.equal($('#nohref').hasAttribute('href'), false);
  const crumbs = $('.om-crumbs');
  assert.equal(crumbs.querySelectorAll('a').length, 1);
  assert.equal($('[aria-current="page"]', crumbs).textContent, '#7');
  assert.equal(crumbs.getAttribute('aria-label'), 'Breadcrumb');
});

test('OmakaseLinkProvider sets the link component for NavItem, Breadcrumb and StatusTabs, and a prop overrides it', () => {
  function Other(p: O.LinkProps) { return <a data-other="yes" {...p} />; }
  let navRef: HTMLAnchorElement | null = null;
  render(
    <O.OmakaseLinkProvider component={TestLink}>
      <O.NavItem href="/runs" active className="extra" ref={(el) => { navRef = el; }} onMouseEnter={() => {}}>Runs</O.NavItem>
      <O.NavItem href="/repos" linkComponent={Other}>Repos</O.NavItem>
      <O.Breadcrumb items={[{ label: 'Runs', href: '/runs' }, { label: '#7' }]} />
      <O.StatusTabs value="failed" items={[{ key: 'all', label: 'All', href: '/runs' }, { key: 'failed', label: 'Failed', href: '/runs?status=failed', count: 2 }]} />
    </O.OmakaseLinkProvider>,
  );
  const runs = $<HTMLAnchorElement>('a.om-nav.extra');
  assert.equal(runs.dataset.router, 'yes');
  assert.equal(runs.getAttribute('href'), '/app/runs');
  assert.equal(runs.getAttribute('aria-current'), 'page');
  assert.ok(runs.classList.contains('om-nav-on'));
  same(navRef, runs, 'ref reaches the anchor through the link component');
  assert.equal($<HTMLAnchorElement>('a[data-other]').getAttribute('href'), '/repos');
  assert.equal($<HTMLAnchorElement>('.om-crumbs a').dataset.router, 'yes');
  const tabs = $('nav.om-tabs');
  assert.equal(tabs.getAttribute('role'), null, 'link tabs are a nav, not a tablist');
  const links = tabs.querySelectorAll<HTMLAnchorElement>('a.om-stab');
  assert.equal(links.length, 2);
  assert.equal(links[1]!.getAttribute('href'), '/app/runs?status=failed');
  assert.equal(links[1]!.getAttribute('aria-current'), 'page');
  assert.ok(links[1]!.classList.contains('om-stab-on'));
  assert.equal(links[0]!.hasAttribute('aria-current'), false);
  same(tabs.querySelector('button'), null);
});

test('link tabs keep modifier clicks for the browser (the link component decides)', () => {
  let prevented: boolean | null = null;
  render(<O.StatusTabs value="a" items={[{ key: 'a', label: 'A', href: '/a' }, { key: 'b', label: 'B', href: '/b' }]} />);
  const b = document.querySelectorAll<HTMLAnchorElement>('a.om-stab')[1]!;
  b.addEventListener('click', (e) => { prevented = e.defaultPrevented; e.preventDefault(); });
  act(() => { b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true })); });
  assert.equal(prevented, false, 'Omakase does not cancel a Cmd-click on a plain <a>');
});

test('StatusTabs buttons: a group of toggle buttons with a custom icon, all in the Tab order, no arrow-key capture', () => {
  const changes: string[] = [];
  function Tabs() {
    const [v, setV] = React.useState<'all' | 'you' | 'failed'>('all');
    return <O.StatusTabs value={v} onChange={(k) => { changes.push(k); setV(k); }} items={[
      { key: 'all', label: 'All' }, { key: 'you', label: 'Needs you', icon: <svg data-icon="needs-you" aria-hidden="true" /> }, { key: 'failed', label: 'Failed', status: 'returned', icon: undefined },
    ]} />;
  }
  render(<Tabs />);
  const strip = $('.om-tabs');
  assert.equal(strip.getAttribute('role'), 'group');
  assert.equal(strip.getAttribute('aria-label'), 'Filter by status');
  same(document.querySelector('[role="tab"],[role="tablist"]'), null, 'no tab roles without a tab panel');
  const tabs = [...strip.querySelectorAll<HTMLButtonElement>('button.om-stab')];
  assert.equal(tabs.length, 3);
  assert.ok(tabs[1]!.querySelector('[data-icon="needs-you"]'), 'custom icon shown');
  same(tabs[1]!.querySelector('.om-st'), null);
  assert.ok(tabs[2]!.querySelector('.om-st-ret'), 'status glyph still works');
  assert.deepEqual(tabs.map((t) => t.getAttribute('aria-pressed')), ['true', 'false', 'false']);
  assert.deepEqual(tabs.map((t) => t.tabIndex), [0, 0, 0], 'every button is in the Tab order');
  act(() => tabs[0]!.focus());
  const ev = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
  act(() => { tabs[0]!.dispatchEvent(ev); });
  assert.equal(ev.defaultPrevented, false, 'arrow keys are left alone (page scroll still works)');
  same(document.activeElement, tabs[0]);
  click(tabs[2]!);
  assert.deepEqual(changes, ['failed']);
  assert.deepEqual(tabs.map((t) => t.getAttribute('aria-pressed')), ['false', 'false', 'true']);
});

test('StatusTabs with only some hrefs renders each item as what it is', () => {
  const changes: string[] = [];
  render(<O.StatusTabs value="runs" onChange={(k) => changes.push(k)} items={[{ key: 'runs', label: 'Runs', href: '/runs' }, { key: 'more', label: 'More filters' }]} />);
  const strip = $('nav.om-tabs');
  const link = $<HTMLAnchorElement>('a.om-stab', strip);
  assert.equal(link.getAttribute('href'), '/runs');
  assert.equal(link.getAttribute('aria-current'), 'page');
  const button = $<HTMLButtonElement>('button.om-stab', strip);
  assert.equal(button.getAttribute('aria-pressed'), 'false');
  click(button);
  assert.deepEqual(changes, ['more']);
});

test('Segmented: arrow keys move the selection like radio buttons', () => {
  function Seg() {
    const [v, setV] = React.useState<'a' | 'b'>('a');
    return <O.Segmented label="View" value={v} onChange={setV} options={[{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }]} />;
  }
  render(<Seg />);
  const radios = [...document.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
  act(() => radios[0]!.focus());
  key(radios[0]!, 'ArrowRight');
  assert.equal(radios[1]!.getAttribute('aria-checked'), 'true');
  same(document.activeElement, radios[1]);
  assert.deepEqual(radios.map((r) => r.tabIndex), [-1, 0]);
});

function ModalHarness({ autoFocusName = false, onCloseSpy }: { autoFocusName?: boolean; onCloseSpy?: () => void }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div>
      <button id="opener" onClick={() => setOpen(true)}>Open</button>
      <O.Modal open={open} title="Trigger a run" onClose={() => { onCloseSpy?.(); setOpen(false); }} footer={<><O.Button id="cancel" onClick={() => setOpen(false)}>Cancel</O.Button><O.Button id="start" variant="primary">Start run</O.Button></>}>
        <O.Field id="repo" label="Repository"><O.Select id="repo"><option>a</option></O.Select></O.Field>
        <O.Field id="name" label="Name"><O.Input id="name" autoFocus={autoFocusName} /></O.Field>
      </O.Modal>
    </div>
  );
}

test('Modal: focus moves in, Tab stays inside, Esc closes, focus returns, and the page does not scroll', () => {
  let closes = 0;
  render(<ModalHarness onCloseSpy={() => { closes++; }} />);
  const opener = $<HTMLButtonElement>('#opener');
  act(() => opener.focus());
  click(opener);
  const dialog = $('[role="dialog"]');
  assert.equal(dialog.getAttribute('aria-modal'), 'true');
  assert.equal(document.getElementById(dialog.getAttribute('aria-labelledby')!)!.textContent, 'Trigger a run');
  same(document.activeElement, $('#repo'), 'first field in the body gets focus');
  assert.equal(document.documentElement.style.overflow, 'hidden', 'background scroll locked');
  const close = $<HTMLButtonElement>('button[aria-label="Close"]');
  const start = $<HTMLButtonElement>('#start');
  act(() => start.focus());
  key(start, 'Tab');
  same(document.activeElement, close, 'Tab on the last element wraps to the first');
  key(close, 'Tab', { shiftKey: true });
  same(document.activeElement, start, 'Shift-Tab on the first element wraps to the last');
  act(() => opener.focus());
  key(opener, 'Tab');
  assert.ok(dialog.contains(document.activeElement), 'Tab from outside comes back inside');
  key(document.activeElement!, 'Escape');
  assert.equal(closes, 1);
  same(document.querySelector('[role="dialog"]'), null);
  same(document.activeElement, opener, 'focus returns to the opener');
  assert.equal(document.documentElement.style.overflow, '', 'scroll lock released');
});

test('Modal: an autoFocus field keeps focus, and the opener still gets it back', () => {
  render(<ModalHarness autoFocusName />);
  const opener = $<HTMLButtonElement>('#opener');
  act(() => opener.focus());
  click(opener);
  same(document.activeElement, $('#name'));
  click($('#cancel'));
  same(document.activeElement, opener);
});

test('Modal: initialFocus, scrim clicks, and a dialog with nothing focusable in its body', () => {
  let closes = 0;
  function M() {
    const ref = React.useRef<HTMLButtonElement>(null);
    const [open, setOpen] = React.useState(true);
    return <>
      <O.Modal open={open} title="Delete" onClose={() => { closes++; setOpen(false); }} initialFocus={ref} footer={<button ref={ref} id="keep">Keep</button>}>Text only.</O.Modal>
    </>;
  }
  render(<M />);
  same(document.activeElement, $('#keep'));
  const overlay = $('.om-overlay');
  const dialog = $('[role="dialog"]');
  act(() => { dialog.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); overlay.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
  assert.equal(closes, 0, 'a drag that starts inside the dialog does not close it');
  click(dialog);
  assert.equal(closes, 0);
  act(() => { overlay.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); overlay.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
  assert.equal(closes, 1);

  render(<O.Modal open title="Info" onClose={() => {}}>Nothing to focus.</O.Modal>);
  same(document.activeElement, $('[role="dialog"]'), 'the dialog itself takes focus');
});

test('Esc closes only the topmost dialog', () => {
  const closed: string[] = [];
  render(<>
    <O.Modal open title="Outer" onClose={() => closed.push('outer')}><button>a</button></O.Modal>
    <O.Modal open title="Inner" onClose={() => closed.push('inner')}><button id="inner">b</button></O.Modal>
  </>);
  key($('#inner'), 'Escape');
  assert.deepEqual(closed, ['inner']);
});

test('Esc closes the inner of two nested modals opened in the same commit, then the outer; scroll unlocks after both', () => {
  const closed: string[] = [];
  function Nested() {
    const [a, setA] = React.useState(true);
    const [b, setB] = React.useState(true);
    return <O.Modal open={a} title="Outer" onClose={() => { closed.push('outer'); setA(false); }}><input id="ai" />
      <O.Modal open={b} title="Inner" onClose={() => { closed.push('inner'); setB(false); }}><input id="bi" /></O.Modal>
    </O.Modal>;
  }
  render(<Nested />);
  same(document.activeElement, $('#bi'), 'the inner modal has focus');
  key(document.activeElement!, 'Escape');
  assert.deepEqual(closed, ['inner']);
  same(document.activeElement, $('#ai'), 'focus moves to the outer modal');
  assert.equal(document.documentElement.style.overflow, 'hidden', 'still locked while the outer is open');
  key(document.activeElement!, 'Escape');
  assert.deepEqual(closed, ['inner', 'outer']);
  assert.equal(document.documentElement.style.overflow, '');
});

test('A modal opened from the command palette returns focus to what opened the palette', () => {
  function PaletteThenModal() {
    const [p, setP] = React.useState(false);
    const [m, setM] = React.useState(false);
    return <div>
      <button id="openPalette" onClick={() => setP(true)}>palette</button>
      <O.CommandPalette open={p} onClose={() => setP(false)} groups={[{ label: 'G', items: [{ id: 'n', label: 'New issue', run: () => setM(true) }] }]} />
      <O.Modal open={m} title="New issue" onClose={() => setM(false)}><input id="mi" /></O.Modal>
    </div>;
  }
  render(<PaletteThenModal />);
  const opener = $<HTMLButtonElement>('#openPalette');
  act(() => opener.focus());
  click(opener);
  key($('input[role="combobox"]'), 'Enter');
  same(document.activeElement, $('#mi'), 'the modal took focus');
  key($('#mi'), 'Escape');
  same(document.activeElement, opener, 'focus is back on the palette opener, not on body');
});

test('When the opener is gone, focus goes to the nearest remaining control instead of body', () => {
  function List() {
    const [rows, setRows] = React.useState(['a', 'b']);
    const [editing, setEditing] = React.useState<string | null>(null);
    return <div id="list">
      {rows.map((r) => <button key={r} id={`row-${r}`} onClick={() => setEditing(r)}>{r}</button>)}
      <O.Modal open={editing != null} title="Delete row" onClose={() => setEditing(null)} footer={<button id="del" onClick={() => { setRows((x) => x.filter((r) => r !== editing)); setEditing(null); }}>Delete</button>}>Sure?</O.Modal>
    </div>;
  }
  render(<List />);
  const b = $<HTMLButtonElement>('#row-b');
  act(() => b.focus());
  click(b);
  click($('#del'));
  assert.equal(document.getElementById('row-b'), null);
  same(document.activeElement, $('#row-a'));
});

test('Tab never leaves the modal through a radio group or a positive tabindex, and the page behind is inert', () => {
  function Radios() {
    const [o, setO] = React.useState(false);
    return <div>
      <button id="openR" onClick={() => setO(true)}>r</button><button id="after">after</button>
      <O.Modal open={o} title="Radios" onClose={() => setO(false)}><input id="first" />
        <label><input type="radio" name="x" id="r1" />1</label><label><input type="radio" name="x" id="r2" />2</label><label><input type="radio" name="x" id="r3" defaultChecked />3</label>
        <input id="last" />
      </O.Modal>
    </div>;
  }
  render(<Radios />);
  click($('#openR'));
  const dialog = $('[role="dialog"]');
  const outside = $('#openR');
  assert.ok(outside.closest('[inert]') || outside.parentElement!.querySelector(':scope > [inert]') || [...outside.parentElement!.children].some((c) => c !== dialog.closest('.om-overlay') && c.hasAttribute('inert')), 'siblings outside the overlay are inert');
  assert.equal($('#after').hasAttribute('inert'), true);
  assert.equal(dialog.closest('[inert]'), null, 'the dialog itself is not inert');
  const seen: string[] = [];
  act(() => $('#first').focus());
  for (let i = 0; i < 6; i++) { key(document.activeElement!, 'Tab'); seen.push((document.activeElement as HTMLElement).id || (document.activeElement as HTMLElement).getAttribute('aria-label') || '?'); }
  assert.deepEqual(seen, ['r3', 'last', 'Close', 'first', 'r3', 'last'], 'the radio group is one stop: its checked radio');
  act(() => $('#r1').focus());
  key($('#r1'), 'Tab');
  same(document.activeElement, $('#last'), 'Tab from any radio of the group goes past the group');
  key($('#last'), 'Tab', { shiftKey: true });
  same(document.activeElement, $('#r3'));
  key(document.activeElement!, 'Escape');
  assert.equal($('#after').hasAttribute('inert'), false, 'inert removed on close');
});

test('Positive tabindex inside a modal comes first, like the browser', () => {
  render(<O.Modal open title="Order" onClose={() => {}}><input id="z" /><input id="p" tabIndex={1} /></O.Modal>);
  const close = $<HTMLButtonElement>('button[aria-label="Close"]');
  act(() => $('#p').focus());
  key($('#p'), 'Tab');
  same(document.activeElement, close);
  key(close, 'Tab');
  same(document.activeElement, $('#z'));
  key($('#z'), 'Tab');
  same(document.activeElement, $('#p'), 'wraps to the positive tabindex');
});

test('Scroll lock pads for the scrollbar, except with scrollbar-gutter: stable', () => {
  const html = document.documentElement;
  const realGCS = window.getComputedStyle;
  let gutter = 'auto';
  Object.defineProperty(html, 'clientWidth', { value: window.innerWidth - 15, configurable: true });
  (window as unknown as { getComputedStyle: typeof realGCS }).getComputedStyle = ((el: Element, pseudo?: string | null) => {
    const cs = realGCS(el, pseudo);
    if (el !== html) return cs;
    return new Proxy(cs, { get: (t, k) => (k === 'getPropertyValue' ? (n: string) => (n === 'scrollbar-gutter' ? gutter : t.getPropertyValue(n)) : Reflect.get(t, k)) });
  }) as typeof realGCS;
  globalThis.getComputedStyle = window.getComputedStyle;
  try {
    const host = render(<O.Modal open title="A" onClose={() => {}}>x</O.Modal>);
    assert.match(document.body.style.paddingRight, /15px/);
    act(() => roots.pop()!.unmount()); host.remove();
    assert.equal(document.body.style.paddingRight, '');
    gutter = 'stable';
    render(<O.Modal open title="B" onClose={() => {}}>x</O.Modal>);
    assert.equal(document.documentElement.style.overflow, 'hidden');
    assert.equal(document.body.style.paddingRight, '', 'no padding: the gutter stays reserved');
  } finally {
    (window as unknown as { getComputedStyle: typeof realGCS }).getComputedStyle = realGCS;
    globalThis.getComputedStyle = realGCS;
    delete (html as unknown as Record<string, unknown>).clientWidth;
  }
});

test('CommandPalette: focus in the input, arrows set the active option, Enter runs it, focus returns', () => {
  const ran: string[] = [];
  function P() {
    const [open, setOpen] = React.useState(false);
    return <>
      <button id="k" onClick={() => setOpen(true)}>⌘K</button>
      <O.CommandPalette open={open} onClose={() => setOpen(false)} groups={[{ label: 'Go to', items: [{ id: 'r', label: 'Runs', run: () => ran.push('runs') }, { id: 'p', label: 'Repositories', run: () => ran.push('repos') }] }]} />
    </>;
  }
  render(<P />);
  const k = $<HTMLButtonElement>('#k');
  act(() => k.focus());
  click(k);
  const input = $<HTMLInputElement>('input[role="combobox"]');
  same(document.activeElement, input);
  const first = input.getAttribute('aria-activedescendant')!;
  assert.equal(document.getElementById(first)!.textContent, 'Runs');
  key(input, 'ArrowDown');
  assert.equal(document.getElementById(input.getAttribute('aria-activedescendant')!)!.textContent, 'Repositories');
  key(input, 'Tab');
  same(document.activeElement, input, 'Tab stays in the palette');
  key(input, 'Enter');
  assert.deepEqual(ran, ['repos']);
  same(document.querySelector('[role="dialog"]'), null);
  same(document.activeElement, k);
  click(k);
  key($('input[role="combobox"]'), 'Escape');
  same(document.querySelector('[role="dialog"]'), null);
  same(document.activeElement, k);
});

test('Select draws its own arrow; refs are plain props', () => {
  const select = React.createRef<HTMLSelectElement>();
  const input = React.createRef<HTMLInputElement>();
  const area = React.createRef<HTMLTextAreaElement>();
  const button = React.createRef<HTMLButtonElement>();
  render(<>
    <O.Select ref={select} id="s" className="x"><option>a</option></O.Select>
    <O.Select multiple id="m"><option>a</option></O.Select>
    <O.Input ref={input} /><O.Textarea ref={area} style={{ height: 80 }} /><O.Button ref={button}>Go</O.Button>
  </>);
  const wrap = $('.om-select');
  same(wrap.firstElementChild, select.current);
  assert.ok(select.current!.classList.contains('om-fld') && select.current!.classList.contains('x'));
  assert.ok(wrap.querySelector('svg.om-ic[aria-hidden="true"]'), 'chevron drawn, hidden from screen readers');
  assert.equal($('#m').parentElement!.classList.contains('om-select'), false, 'no arrow on a multiple select');
  assert.ok(input.current instanceof HTMLInputElement);
  assert.equal(area.current!.style.resize, 'vertical');
  assert.equal(area.current!.style.height, '80px');
  assert.ok(button.current instanceof HTMLButtonElement);
});

test('Select: sizing and placement styles go to the wrapper, so the arrow follows the select', () => {
  render(<>
    <O.Select id="s1" style={{ width: 160, gridColumn: 'span 2', marginLeft: 8, flex: '0 0 auto', fontSize: 13, padding: '5px 10px' }} className="sel" wrapperClassName="w-40"><option>a</option></O.Select>
    <O.Select id="s2"><option>b</option></O.Select>
  </>);
  const s1 = $<HTMLSelectElement>('#s1'), wrap = s1.parentElement!;
  assert.equal(wrap.tagName, 'SPAN', 'phrasing element: valid inside a label or a sentence');
  assert.ok(wrap.classList.contains('om-select') && wrap.classList.contains('w-40'));
  assert.equal(wrap.style.width, '160px');
  assert.equal(wrap.style.gridColumn, 'span 2');
  assert.equal(wrap.style.marginLeft, '8px');
  assert.equal(wrap.style.flex, '0 0 auto');
  assert.equal(s1.style.width, '', 'the select fills its wrapper');
  assert.equal(s1.style.fontSize, '13px', 'appearance stays on the select');
  assert.equal(s1.style.padding, '5px 10px');
  assert.ok(s1.classList.contains('sel') && !s1.classList.contains('w-40'));
  assert.equal($('#s2').parentElement!.getAttribute('style'), null);
  assert.equal(O.Select.displayName, 'Select');
  assert.equal(O.Input.displayName, 'Input');
});

test('Field links its hint or error to the control; Switch is described by its description', () => {
  render(<>
    <O.Field id="a" label="A" hint="Hint"><O.Input id="a" aria-describedby="other" /></O.Field>
    <O.Field id="b" label="B" error="Required"><O.Input id="b" /></O.Field>
    <O.Switch checked={false} title="Run on push" description="Every push starts a run." />
  </>);
  assert.equal($('#a').getAttribute('aria-describedby'), 'other a-hint');
  assert.equal($('#a-hint').textContent, 'Hint');
  assert.equal($('#b').getAttribute('aria-describedby'), 'b-error');
  assert.equal($('#b').getAttribute('aria-invalid'), 'true');
  const sw = $('[role="switch"]');
  assert.equal(document.getElementById(sw.getAttribute('aria-describedby')!)!.textContent, 'Every push starts a run.');
  assert.equal(document.getElementById(sw.getAttribute('aria-labelledby')!)!.textContent, 'Run on push');
});
