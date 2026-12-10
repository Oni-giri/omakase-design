// Dev-only: the pages tests/browser/browser.test.ts drives in Chromium. Each scene is picked by the URL hash
// (#tab, #stack, ...). Bundled for the browser by scripts/test-browser.mjs.
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { CodeBlock, InlineAlert, Modal, Select, Toast } from '../../react';

/** Hooks the tests call through page.evaluate. */
const hooks: Record<string, unknown> = {};
(window as unknown as { om: typeof hooks }).om = hooks;

class ShadowBox extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = '<button id="s1">shadow one</button><button id="s2">shadow two</button>';
  }
}
customElements.define('shadow-box', ShadowBox);

function Opener({ label, children }: { label: string; children: (open: boolean, close: () => void) => React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  return <><button id={`open-${label}`} onClick={() => setOpen(true)}>open {label}</button>{children(open, () => setOpen(false))}</>;
}

/** Tab inside a modal: radios, shadow DOM, an element with tabindex=-1 in the middle. */
function Tab() {
  return <main>
    <Opener label="tab">{(open, close) => <Modal open={open} title="Tab" onClose={close}>
      <input id="first" aria-label="first" />
      <label><input type="radio" name="x" id="r1" />1</label><label><input type="radio" name="x" id="r2" defaultChecked />2</label>
      {React.createElement('shadow-box', { id: 'sb' })}
      <div id="mid" tabIndex={-1}>mid</div>
      <button id="last">last</button>
    </Modal>}</Opener>
    <button id="after">after</button>
  </main>;
}

/** Positive tabindex comes first inside the modal, like the browser. */
function Order() {
  return <Opener label="order">{(open, close) => <Modal open={open} title="Order" onClose={close}><input id="z" aria-label="z" /><input id="p" aria-label="p" tabIndex={1} /></Modal>}</Opener>;
}

/** B comes before A in the page, and is opened from inside A. */
function Stack() {
  const [a, setA] = React.useState(false);
  const [b, setB] = React.useState(false);
  return <div>
    <Modal open={b} title="B confirm" onClose={() => setB(false)}><button id="b-ok">B ok</button><button id="b-2">B two</button></Modal>
    <button id="open-a" onClick={() => setA(true)}>open A</button>
    <Modal open={a} title="A edit" onClose={() => setA(false)}><button id="open-b" onClick={() => setB(true)}>open B</button></Modal>
  </div>;
}

/** Inert bookkeeping: an element the app keeps inert, one it makes inert while a modal is open, elements added while open. */
function Inert() {
  const [m, setM] = React.useState(false);
  const [extra, setExtra] = React.useState(false);
  const [appInert, setAppInert] = React.useState(false);
  Object.assign(hooks, { setExtra, setAppInert, setM });
  return <div>
    <div id="pre" inert><button>pre-inert</button></div>
    <div id="appctl" inert={appInert}><button>app-controlled</button></div>
    <main id="main"><button id="open-inert" onClick={() => setM(true)}>open</button>{extra && <button id="late">added while open</button>}</main>
    <Modal open={m} title="Inert" onClose={() => setM(false)}><input id="field" aria-label="field" /></Modal>
  </div>;
}

/** Two sibling modals after the page; the first closes while the second stays open. */
function Siblings() {
  const [a, setA] = React.useState(false);
  const [b, setB] = React.useState(false);
  Object.assign(hooks, { setA, setB });
  return <div><main id="main"><button id="bg">bg</button></main>
    <Modal open={a} title="A" onClose={() => setA(false)}><button id="a">a</button></Modal>
    <Modal open={b} title="B" onClose={() => setB(false)}><button id="b">b</button></Modal></div>;
}

/** A toast with an Undo action shown while a modal is open. */
function Toasts() {
  const [t, setT] = React.useState(false);
  const [undone, setUndone] = React.useState(false);
  Object.assign(hooks, { setT });
  return <div><main id="main">{undone ? 'undone' : 'page'}{t && <Toast state="done" action={{ label: 'Undo', onClick: () => setUndone(true) }}>Saved.</Toast>}</main>
    <Modal open title="Toasts" onClose={() => {}}><button id="save">save</button></Modal></div>;
}

/** Focus return: a roving-tabindex opener, and a menu item that closes its menu and opens a modal in one click. */
function Return() {
  const [m, setM] = React.useState(false);
  const [menu, setMenu] = React.useState(false);
  const [n, setN] = React.useState(false);
  Object.assign(hooks, { setN });
  return <div>
    <div role="toolbar" aria-label="tools"><button id="tb1">first</button><button id="tb2" tabIndex={-1} onClick={() => setM(true)}>roving item</button></div>
    <Modal open={m} title="Roving" onClose={() => setM(false)}><button id="x">x</button></Modal>
    <div><button id="before-menu">before</button><button id="trigger" aria-expanded={menu} onClick={() => setMenu(true)}>Actions</button>
      {menu && <div id="menu"><button id="edit" onClick={() => { setMenu(false); setM(true); }}>Edit</button></div>}</div>
    <Modal open={n} title="Timed" onClose={() => setN(false)}><button id="ok">ok</button></Modal>
  </div>;
}

/** Selects that are hidden, sized by the app, or in a right-to-left page. */
function Selects() {
  return <div style={{ width: 600 }}>
    <div id="hidden"><Select aria-label="h" hidden><option>x</option></Select></div>
    <div id="none"><Select aria-label="n" style={{ display: 'none' }}><option>x</option></Select></div>
    <div id="html-hidden"><span className="om-select"><select className="om-fld" aria-label="hh" hidden><option>x</option></select><svg className="om-ic" width="14" height="14" /></span></div>
    <div id="ltr"><Select aria-label="l" style={{ width: 300 }}><option>left to right</option></Select></div>
    <div id="rtl" dir="rtl"><Select aria-label="r" style={{ width: 300 }}><option>right to left</option></Select></div>
  </div>;
}

/** A modal inside a Suspense boundary that suspends again, outside a transition, while the modal is open. */
let pending: Promise<void> | null = null;
let resolvePending = () => {};
function Data() {
  if (pending) throw pending;
  return <span>data</span>;
}
function Susp() {
  const [k, setK] = React.useState(0);
  Object.assign(hooks, {
    suspend: () => { pending = new Promise<void>((r) => { resolvePending = () => { pending = null; r(); }; }); setK((x) => x + 1); },
    resume: () => resolvePending(),
  });
  return <div><header><button id="hdr">header</button></header>
    <React.Suspense fallback={<div id="fallback"><button id="fb">loading</button></div>}>
      <main><Data key={k} /><Opener label="susp">{(open, close) => <Modal open={open} title="Susp" onClose={close}><button id="in">in</button></Modal>}</Opener></main>
    </React.Suspense></div>;
}

/** Live regions behind a modal: an alert with an action, a code block's Copy, a region with aria-live="off". */
function Live() {
  return <main>
    <InlineAlert title="Deploy failed" actions={<button id="retry">Retry</button>}>Something broke.</InlineAlert>
    <CodeBlock code="npm ci" />
    <div aria-live="off" id="off"><button id="off-b">not live</button></div>
    <Opener label="live">{(open, close) => <Modal open={open} title="Live" onClose={close}><input id="f" aria-label="f" /></Modal>}</Opener>
  </main>;
}

/** An iframe last, or first, in the modal's body. */
function Iframe() {
  const frame = <iframe id="fr" title="frame" srcDoc="<button id=in1>in1</button><button id=in2>in2</button>" />;
  return <main>
    <Opener label="last">{(open, close) => <Modal open={open} title="Last" onClose={close}><input id="f" aria-label="f" />{frame}</Modal>}</Opener>
    <Opener label="first">{(open, close) => <Modal open={open} title="First" onClose={close}>{frame}<input id="f" aria-label="f" /></Modal>}</Opener>
  </main>;
}

/** A page of 2,000 rows, each with a status cell, and a live region that keeps changing. */
function Big() {
  return <div><main>{Array.from({ length: 2000 }, (_, i) => <div key={i}><span>row {i}</span><button>a</button><button>b</button><div role="status">ok</div></div>)}</main>
    <div aria-live="polite" id="live" />
    <Opener label="big">{(open, close) => <Modal open={open} title="Big" onClose={close}><button id="in">in</button></Modal>}</Opener></div>;
}

/** The app mounted in a shadow root, with a button outside it in the page. */
function InShadow() {
  return <Opener label="shadow">{(open, close) => <Modal open={open} title="In shadow" onClose={close}><button id="in">in</button></Modal>}</Opener>;
}

/** The first copy's half of #Copies; tests/browser/second.tsx adds a modal from a second copy. */
function Copies() {
  return <main><Opener label="a">{(open, close) => <Modal open={open} title="A" onClose={close}><button id="in-a">in A</button></Modal>}</Opener></main>;
}

/** Modals that CSS, a closed <details> or hidden="until-found" can hide: in an aside a media query hides, in a details element, and in a div. */
function Hiding() {
  return <div><button id="page">page</button>
    <style>{'@media (max-width: 700px) { #side { display: none } }'}</style>
    <aside id="side"><Opener label="side">{(open, close) => <Modal open={open} title="Side" onClose={close}><button id="in-side">in</button></Modal>}</Opener></aside>
    <details open id="det"><summary>more</summary>
      <Opener label="det">{(open, close) => <Modal open={open} title="Det" onClose={close}><button id="in-det">in</button></Modal>}</Opener></details>
    <div id="uf"><Opener label="uf">{(open, close) => <Modal open={open} title="Found" onClose={close}><button id="in-uf">in</button></Modal>}</Opener></div>
  </div>;
}

/** Twelve nested modals over a toast. */
function Nest({ n }: { n: number }) {
  return <Opener label={String(n)}>{(open, close) => <Modal open={open} title={`M${n}`} onClose={close}>{n < 12 && <Nest n={n + 1} />}</Modal>}</Opener>;
}
function Deep() {
  return <main><Toast state="done" action={{ label: 'Undo', onClick: () => {} }}>Saved.</Toast><Nest n={1} /></main>;
}

/** Content from HTML with an autofocus field that is not the first one. */
function Autofocus() {
  return <Opener label="af">{(open, close) => <Modal open={open} title="Autofocus" onClose={close}>
    <div dangerouslySetInnerHTML={{ __html: '<input id="a1" aria-label="a1"><input id="a2" aria-label="a2" autofocus>' }} />
  </Modal>}</Opener>;
}

/** A page taller than the window, with a modal in a wrapper the tests hide and show. */
function Tall() {
  return <div><button id="page">page</button><div style={{ height: 3000 }} />
    <div id="wrap"><Opener label="tall">{(open, close) => <Modal open={open} title="Tall" onClose={close}><button id="in-tall">in</button></Modal>}</Opener></div></div>;
}

/** A modal in a wrapper the tests take out of the page and put back. */
function Detach() {
  return <div><button id="page">page</button>
    <div id="host"><Opener label="host">{(open, close) => <Modal open={open} title="Host" onClose={close}><button id="in-host">in</button></Modal>}</Opener></div></div>;
}

const scenes: Record<string, () => React.ReactElement> = { Tab, Order, Stack, Inert, Siblings, Toasts, Return, Selects, Susp, Live, Iframe, Big, Copies, Hiding, Deep, Autofocus, Tall, Detach };
const name = location.hash.slice(1);
const Scene = scenes[name];
if (Scene) {
  const root = createRoot(document.getElementById('root')!);
  root.render(<React.StrictMode><Scene /></React.StrictMode>);
  hooks.unmount = () => root.unmount();
}
if (name === 'InShadow') {
  const shadow = document.getElementById('root')!.attachShadow({ mode: 'open' });
  const mount = document.createElement('div');
  shadow.appendChild(mount);
  document.body.insertAdjacentHTML('beforeend', '<button id="outside">outside</button>');
  createRoot(mount).render(<React.StrictMode><InShadow /></React.StrictMode>);
}
