// Shared behaviour of Omakase pop-ups (Modal, CommandPalette): focus moves in on open, Tab stays inside, Esc closes the
// topmost one, the page behind neither scrolls nor takes focus (inert), and focus returns to what opened it.
// Internal: not exported from react/index.ts.
import * as React from 'react';

const TABBABLE = [
  'a[href]', 'area[href]', 'button:not([disabled])', 'input:not([disabled]):not([type="hidden"])', 'select:not([disabled])',
  'textarea:not([disabled])', 'iframe', 'audio[controls]', 'video[controls]', 'summary', '[contenteditable]:not([contenteditable="false"])', '[tabindex]',
].join(',');

const shown = (el: Element) => !el.closest('[inert],[hidden]') && (typeof el.checkVisibility !== 'function' || el.checkVisibility({ visibilityProperty: true }));

/** Elements inside `root` (and inside open shadow roots in it) that Tab can reach, in document order. */
export function tabbables(root: Element | ShadowRoot): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (const el of Array.from(root.querySelectorAll<HTMLElement>('*'))) {
    if (el.matches(TABBABLE) && el.tabIndex >= 0 && shown(el)) out.push(el);
    if (el.shadowRoot) out.push(...tabbables(el.shadowRoot));
  }
  return out;
}

/** The focused element, looking into shadow roots. */
function deepActive(): Element | null {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
}
/** True if `el` is in the dialog `root`, also through shadow roots inside it. */
const within = (root: Element, el: unknown): el is Element => el instanceof Element && (root.contains(el) || composedContains(root, el));
function composedContains(root: Element, el: Element): boolean {
  for (let n: Node | null = el; n; n = n.parentNode ?? (n instanceof ShadowRoot ? n.host : null)) if (n === root) return true;
  return false;
}

/** Where focus goes in a dialog that opens (or is returned to) without a given target. */
function firstFocus(el: HTMLElement, body: HTMLElement = el.querySelector<HTMLElement>('.om-modal-b') ?? el): HTMLElement {
  return el.querySelector<HTMLElement>('[data-autofocus]') ?? tabbables(body)[0] ?? el;
}

// ---- State shared by every copy of this module on the page (an app may bundle Omakase twice, or a micro-frontend may
// bring its own copy): one stack, one set of inert attributes, one observer. A future incompatible copy uses another key.
interface Entry {
  el: HTMLElement;
  overlay: HTMLElement;
  order: number;
  /** The last element focused inside the dialog, for the Tab guards (Tab out of an iframe has no relatedTarget). */
  last: Element | null;
  /** Visible at the last recompute; a dialog hidden by a Suspense fallback is skipped until it shows again. */
  shown: boolean;
}
interface Opened { opener: Element | null; path: Element[]; before: HTMLElement | null; order: number }
interface Shared {
  version: 1;
  /** Open dialogs in the order they opened (topmost last). */
  stack: Entry[];
  /** Inert attributes this code added (an inert set by the app is never in it). */
  ours: Set<Element>;
  opened: number;
  scheduled: boolean;
  observer: MutationObserver | null;
  visibility: MutationObserver | null;
  scroll: { overflow: string; paddingRight: string } | null;
  /** What each dialog element was opened from, kept after it closes so a chain of dialogs can hand focus back. */
  records: WeakMap<Element, Opened>;
}
const KEY = Symbol.for('omakase.dialogs.v1');
const S: Shared = (() => {
  const g = globalThis as unknown as Record<symbol, Shared | undefined>;
  const found = g[KEY];
  if (found?.version === 1) return found;
  const fresh: Shared = { version: 1, stack: [], ours: new Set(), opened: 0, scheduled: false, observer: null, visibility: null, scroll: null, records: new WeakMap() };
  if (!found) g[KEY] = fresh;
  return fresh;
})();

const visible = (e: Entry) => e.overlay.isConnected && (typeof e.overlay.checkVisibility !== 'function' || e.overlay.checkVisibility());
/** The topmost dialog that is on screen. */
const top = (): Entry | undefined => { for (let i = S.stack.length - 1; i >= 0; i--) if (visible(S.stack[i]!)) return S.stack[i]; return undefined; };

/** The dialog's Tab order as the browser sees it: positive tabindex first (by value), then the rest in document order. */
function tabGroups(dialog: HTMLElement) {
  const all = tabbables(dialog);
  const positive = all.filter((el) => el.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex);
  const rest = all.filter((el) => el.tabIndex === 0);
  return { positive, rest, order: [...positive, ...rest] };
}
/**
 * Moves focus on from a guard that just got it, coming from `from` (null: from outside the page). The browser's Tab order
 * in a dialog is its positive-tabindex elements, then the rest; the start guard sits between the two groups and the end
 * guard after the rest.
 */
function leaveGuard(dialog: HTMLElement, at: 'start' | 'end', from: Element | null) {
  const { positive, rest, order } = tabGroups(dialog);
  const inside = within(dialog, from);
  const fromPositive = inside && from instanceof HTMLElement && from.tabIndex > 0;
  let to: HTMLElement | undefined;
  if (at === 'start') to = !inside ? order[0] : fromPositive ? rest[0] ?? order[0] : positive[positive.length - 1] ?? order[order.length - 1];
  else to = inside && !fromPositive ? order[0] : order[order.length - 1];
  focusInto(to ?? dialog, to === order[order.length - 1] && order.length > 1 ? 'last' : 'first');
}
/** Focuses `el`; for a same-origin iframe, its first or last control, as Tab into it would. */
function focusInto(el: HTMLElement, end: 'first' | 'last') {
  let doc: Document | null = null;
  try { doc = el instanceof HTMLIFrameElement ? el.contentDocument : null; } catch { /* another origin */ }
  const inner = doc?.body ? tabbables(doc.body) : [];
  const target = end === 'first' ? inner[0] : inner[inner.length - 1];
  (target ?? el).focus();
}

const GUARD: React.CSSProperties = { position: 'fixed', width: 1, height: 1, opacity: 0, overflow: 'hidden', pointerEvents: 'none', outline: 'none' };

/**
 * Invisible Tab stop, rendered first and last in a dialog's overlay. The page behind is inert, so the browser keeps Tab
 * inside the dialog by itself (radio groups, shadow DOM and positive tabindex work as usual); at either end Tab reaches
 * a guard, which wraps focus round to the other end.
 */
export function FocusGuard({ dialog, at }: { dialog: React.RefObject<HTMLElement | null>; at: 'start' | 'end' }) {
  return <span tabIndex={0} data-om-focus-guard="" style={GUARD} onFocus={(e) => {
    const el = dialog.current;
    if (!el) return;
    // Focus leaving an iframe arrives with no relatedTarget: then the last element focused in the dialog says where from.
    const from = e.relatedTarget instanceof Element ? e.relatedTarget : S.stack.find((x) => x.el === el)?.last ?? null;
    leaveGuard(el, at, from);
  }} />;
}

// ---- Inert: everything outside the top dialog's overlay, worked out again on every open and close, and when the page
// changes while a dialog is open (new siblings, portals, a Suspense boundary hiding or showing a dialog). The top
// overlay's ancestors (also through shadow roots) are never inert. Toasts and [data-om-keep-active] stay usable as a
// whole; a live region stays in the accessibility tree, so it is still announced, but the controls in it are inert.
// An inert the app sets itself is never touched; one the app sets on an element while a dialog is open becomes the
// app's, and one it clears is worked out again.
const KEEP = '.om-toast-wrap,[data-om-keep-active]';
const LIVE = '[aria-live]:not([aria-live="off"]),[role="status"],[role="alert"]';
const KEEP_ANY = `${KEEP},${LIVE}`;
const SKIP = /^(SCRIPT|STYLE|LINK|TEMPLATE|HEAD|META|NOSCRIPT)$/;

/** The chain from `el` up to the document: [node, its parent or shadow host, ...]. */
function ancestry(el: Element): Element[] {
  const out: Element[] = [];
  for (let n: Element | null = el; n; ) {
    out.push(n);
    const root = n.getRootNode();
    n = n.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
  }
  return out;
}

function wantedInert(t: Entry | undefined): Set<Element> {
  const want = new Set<Element>();
  if (!t) return want;
  const mark = (el: Element) => {
    if (SKIP.test(el.tagName) || el.matches(KEEP)) return;
    if (el.matches(LIVE)) {
      for (const f of Array.from(el.querySelectorAll(TABBABLE))) if (!f.closest(KEEP)) want.add(f);
      return;
    }
    if (el.querySelector(KEEP_ANY)) { for (const c of Array.from(el.children)) mark(c); return; }
    want.add(el);
  };
  for (const node of ancestry(t.overlay)) {
    if (node === document.body || node === document.documentElement) break;
    const root = node.getRootNode();
    const siblings = node.parentElement?.children ?? (root instanceof ShadowRoot ? root.children : null);
    if (siblings) for (const sib of Array.from(siblings)) if (sib !== node) mark(sib);
  }
  return want;
}

const hasFocusable = (n: Element) => n.matches(TABBABLE) || !!n.querySelector(TABBABLE);
/** Whether a childList change can change what should be inert. Changes inside the top dialog, a toast or a live region's text are skipped. */
function matters(r: MutationRecord, t: Entry | undefined): boolean {
  const removed = Array.from(r.removedNodes).filter((n): n is Element => n instanceof Element);
  const added = Array.from(r.addedNodes).filter((n): n is Element => n instanceof Element);
  if (!removed.length && !added.length) return false;
  if (removed.some((n) => S.ours.has(n))) return true;
  const target = r.target instanceof Element ? r.target : r.target instanceof ShadowRoot ? r.target.host : null;
  if (!target) return true;
  if (r.target instanceof Element && t && within(t.overlay, target)) return false;
  if (target.closest(KEEP)) return false;
  if (target.closest('[inert]')) return added.some((n) => n.matches(KEEP_ANY) || !!n.querySelector(KEEP_ANY));
  if (target.closest(LIVE)) return [...added, ...removed].some(hasFocusable);
  return true;
}
function onRecords(records: MutationRecord[], schedule = true) {
  let dirty = false;
  const t = top();
  for (const r of records) {
    if (r.type === 'attributes') {
      const el = r.target as Element;
      S.ours.delete(el); // the app set or cleared inert itself: from now on it is the app's
      if (!el.hasAttribute('inert')) dirty = true; // cleared: work out again whether it should be inert
    } else if (!dirty && matters(r, t)) dirty = true;
  }
  if (dirty && schedule) scheduleRecompute();
}
/** Recomputes once per microtask for page changes; opening and closing recompute at once. */
function scheduleRecompute() {
  if (S.scheduled) return;
  S.scheduled = true;
  queueMicrotask(() => { if (S.scheduled) recompute(); });
}

function recompute() {
  S.scheduled = false;
  if (S.observer) onRecords(S.observer.takeRecords(), false); // the app's own inert changes first
  S.stack.sort((a, b) => a.order - b.order);
  S.stack.forEach((e, i) => { if (e.overlay.style.getPropertyValue('--om-depth') !== String(i)) e.overlay.style.setProperty('--om-depth', String(i)); });
  const t = top();
  for (const e of S.stack) {
    const now = visible(e);
    // A dialog that shows again (its Suspense boundary resolved) gets focus back if nothing else has it.
    if (now && !e.shown && e === t) {
      const a = deepActive();
      if (!a || a === document.body) { if (!tryFocus(e.last)) firstFocus(e.el).focus(); }
    }
    e.shown = now;
  }
  const want = wantedInert(t);
  for (const el of Array.from(S.ours)) if (!want.has(el) || !el.isConnected) { el.removeAttribute('inert'); S.ours.delete(el); }
  for (const el of want) if (!el.hasAttribute('inert')) { el.setAttribute('inert', ''); S.ours.add(el); }
  setScrollLock(!!t);
  watch();
}

/** Observes the page (and the shadow roots dialogs live in) while any dialog is open, and the style of each overlay's ancestors. */
function watch() {
  S.observer?.takeRecords(); // drop the records of our own changes
  S.visibility?.takeRecords();
  S.observer?.disconnect();
  S.visibility?.disconnect();
  if (!S.stack.length || typeof MutationObserver !== 'function') { S.observer = S.visibility = null; return; }
  S.observer ??= new MutationObserver((r) => onRecords(r));
  S.visibility ??= new MutationObserver(() => scheduleRecompute());
  const roots = new Set<Node>([document.body]);
  const watched = new Set<Element>();
  for (const e of S.stack) for (const a of ancestry(e.overlay)) {
    watched.add(a);
    const root = a.getRootNode();
    if (root instanceof ShadowRoot) roots.add(root);
  }
  for (const root of roots) S.observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['inert'] });
  for (const a of watched) S.visibility.observe(a, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
}

// ---- Scroll lock, on while a dialog is on screen
function setScrollLock(on: boolean) {
  const html = document.documentElement, body = document.body;
  if (on && !S.scroll) {
    const scrollbar = window.innerWidth - html.clientWidth;
    // With scrollbar-gutter: stable the space stays reserved, so the page does not shift and needs no padding.
    const gutter = getComputedStyle(html).getPropertyValue('scrollbar-gutter');
    S.scroll = { overflow: html.style.overflow, paddingRight: body.style.paddingRight };
    html.style.overflow = 'hidden';
    if (scrollbar > 0 && !gutter.includes('stable')) body.style.paddingRight = `calc(${getComputedStyle(body).paddingRight} + ${scrollbar}px)`;
  } else if (!on && S.scroll) {
    html.style.overflow = S.scroll.overflow;
    body.style.paddingRight = S.scroll.paddingRight;
    S.scroll = null;
  }
}

// ---- Focus return
/** Focuses `el` if it can take focus (connected, enabled, not inert or hidden); true if it did. */
function tryFocus(el: Element | null | undefined): boolean {
  if (!(el instanceof HTMLElement) || !el.isConnected || el === document.body || el === document.documentElement) return false;
  if (el.matches(':disabled') || !shown(el)) return false;
  el.focus();
  return deepActive() === el;
}

/**
 * Gives focus back when a dialog closes: to its opener; if that is gone and was inside a dialog that closed, to that
 * dialog's opener, and so on; else to the nearest remaining ancestor of the opener that takes focus, or a menu trigger
 * (aria-expanded or aria-controls) in it; else the control just before the opener; else the first control in that ancestor;
 * else into the open dialog below. A dialog opened while nothing had focus leaves focus on the page body.
 */
function returnFocus(start: Opened, closing: HTMLElement) {
  const chain: Opened[] = [];
  for (let cur: Opened | undefined = start; cur && chain.length < 20; ) {
    chain.push(cur);
    if (tryFocus(cur.opener)) return;
    const dialog: Element | null | undefined = cur.opener && !cur.opener.isConnected ? cur.opener.closest('[role="dialog"]') : null;
    cur = dialog ? S.records.get(dialog) : undefined;
  }
  for (const rec of chain) {
    const alive = rec.path.find((a) => a.isConnected && !a.contains(closing));
    if (!alive) continue;
    if (tryFocus(alive)) return;
    if (tryFocus(alive.querySelector('[aria-expanded],[aria-controls]'))) return;
    if (rec.before && alive.contains(rec.before) && tryFocus(rec.before)) return;
    if (tryFocus(tabbables(alive)[0])) return;
  }
  const below = top();
  if (below && !closing.contains(below.el)) tryFocus(firstFocus(below.el));
}

/** What to record when a dialog opens: the focused element, its ancestors, and the control just before it. */
function recordOpen(): Opened {
  const active = deepActive();
  const opener = active && active !== document.body && active !== document.documentElement ? active : null;
  const path = opener ? ancestry(opener).slice(1).filter((a) => a !== document.body && a !== document.documentElement) : [];
  let before: HTMLElement | null = null;
  if (opener && opener.getRootNode() === document) {
    for (const el of tabbables(document.body)) { if (el === opener || opener.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) break; before = el; }
  }
  return { opener, path, before, order: ++S.opened };
}

export interface DialogOptions {
  /** Element to focus on open. Default: an element with `data-autofocus`, else the first field or button in `body`, else the dialog itself. */
  initialFocus?: React.RefObject<HTMLElement | null>;
  /** Where to look for the first focusable element. Default: the dialog. */
  body?: React.RefObject<HTMLElement | null>;
}

/**
 * Wires up a dialog element: call it in the component that renders the dialog, with `ref` on the element that has
 * role="dialog" (tabIndex={-1}) inside an `om-overlay`, and render a FocusGuard first and last in the overlay.
 */
export function useDialog(open: boolean, onClose: () => void, ref: React.RefObject<HTMLElement | null>, options: DialogOptions = {}) {
  // Recorded while rendering the open state: an autoFocus child takes focus, and a menu holding the opener may unmount,
  // before any effect runs. Cleared on close so removed elements are not kept.
  const [opening, setOpening] = React.useState<Opened | null>(null);
  const [wasOpen, setWasOpen] = React.useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    setOpening(open && typeof document !== 'undefined' ? recordOpen() : null);
  }
  const latest = React.useRef({ onClose, options });
  React.useLayoutEffect(() => { latest.current = { onClose, options }; });

  React.useEffect(() => {
    const el = ref.current;
    if (!open || !el || !opening) return;
    const entry: Entry = { el, overlay: el.closest<HTMLElement>('.om-overlay') ?? el, order: opening.order, last: null, shown: true };
    S.records.set(el, opening);
    S.stack.push(entry);
    recompute();
    if (!within(el, deepActive())) {
      const { initialFocus, body } = latest.current.options;
      (initialFocus?.current ?? firstFocus(el, body?.current ?? el)).focus();
    }
    const onKey = (e: KeyboardEvent) => {
      if (top() !== entry || e.defaultPrevented || e.isComposing) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        latest.current.onClose();
      } else if (e.key === 'Tab' && e.shiftKey) {
        // The one edge no guard sees: Shift-Tab from a positive tabindex that is first in the order leaves the page.
        const { order } = tabGroups(el);
        const first = order[0], last = order[order.length - 1];
        if (first && first.tabIndex > 0 && deepActive() === first && last) { e.preventDefault(); focusInto(last, 'last'); }
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      const target = e.composedPath()[0];
      if (target instanceof Element && target.hasAttribute('data-om-focus-guard')) return;
      entry.last = within(el, target) ? target : null;
    };
    // The window loses focus when an iframe in the dialog takes it (keep the iframe as the last element) or when the
    // browser's own UI does (forget it, so Tab back in from there starts at the first control). After blur(), Tab goes
    // on from where focus was, so the last element is kept then.
    const onWindowBlur = () => {
      const a = deepActive();
      entry.last = a instanceof HTMLIFrameElement && within(el, a) ? a : null;
    };
    entry.last = within(el, deepActive()) ? deepActive() : null;
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocusIn, true);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocusIn, true);
      window.removeEventListener('blur', onWindowBlur);
      S.stack.splice(S.stack.indexOf(entry), 1);
      entry.overlay.style.removeProperty('--om-depth');
      recompute();
      // Give focus back unless the app already moved it, or it is in a dialog nested in this one that stays open.
      const active = deepActive();
      const inOpenChild = !!active && S.stack.some((d) => el.contains(d.el) && within(d.el, active));
      if (!inOpenChild && (!active || active === document.body || within(el, active))) returnFocus(opening, el);
    };
  }, [open, opening, ref]);
}

/** Keeps clicks inside a dialog from reaching elements around it (a Modal rendered inside a clickable row, say). */
export const stopClick = (e: React.MouseEvent) => e.stopPropagation();

/** Overlay click handlers that close only when the press both starts and ends on the scrim, so a text selection dragged out of the dialog does not close it. */
export function useScrimClose(onClose: () => void) {
  const downOnScrim = React.useRef(false);
  return {
    onMouseDown: (e: React.MouseEvent) => { downOnScrim.current = e.target === e.currentTarget; },
    onClick: (e: React.MouseEvent) => { if (downOnScrim.current && e.target === e.currentTarget) onClose(); downOnScrim.current = false; },
  };
}
