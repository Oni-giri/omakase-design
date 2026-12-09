// Dev-only: the pages tests/browser/browser.test.ts drives in Chromium. Each scene is picked by the URL hash
// (#tab, #stack, ...). Bundled for the browser by scripts/test-browser.mjs.
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { Modal, Select, Toast } from '../../react';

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

const scenes: Record<string, () => React.ReactElement> = { Tab, Order, Stack, Inert, Siblings, Toasts, Return, Selects };
const Scene = scenes[location.hash.slice(1)];
if (Scene) createRoot(document.getElementById('root')!).render(<React.StrictMode><Scene /></React.StrictMode>);
