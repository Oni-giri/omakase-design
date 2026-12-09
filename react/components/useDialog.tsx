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

/** Where focus goes in a dialog that opens (or is returned to) without a given target. */
function firstFocus(el: HTMLElement, body: HTMLElement = el.querySelector<HTMLElement>('.om-modal-b') ?? el): HTMLElement {
  return el.querySelector<HTMLElement>('[data-autofocus]') ?? tabbables(body)[0] ?? el;
}

/** The dialog's Tab order as the browser sees it: positive tabindex first (by value), then the rest in document order. */
function tabGroups(dialog: HTMLElement) {
  const all = tabbables(dialog);
  const positive = all.filter((el) => el.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex);
  const rest = all.filter((el) => el.tabIndex === 0);
  return { positive, rest, order: [...positive, ...rest] };
}
function ends(dialog: HTMLElement) {
  const { order } = tabGroups(dialog);
  return { first: order[0], last: order[order.length - 1] };
}
function deepActive() {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
}
/**
 * Moves focus on from a guard that just got it. The browser's Tab order in a dialog is its positive-tabindex elements,
 * then the rest; the start guard sits between the two groups and the end guard after the rest.
 */
function leaveGuard(dialog: HTMLElement, at: 'start' | 'end', from: EventTarget | null) {
  const { positive, rest, order } = tabGroups(dialog);
  const inside = from instanceof Node && dialog.contains(from);
  const fromPositive = inside && from instanceof HTMLElement && from.tabIndex > 0;
  let to: HTMLElement | undefined;
  if (at === 'start') to = !inside ? order[0] : fromPositive ? rest[0] ?? order[0] : positive[positive.length - 1] ?? order[order.length - 1];
  else to = inside && !fromPositive ? order[0] : order[order.length - 1];
  (to ?? dialog).focus();
}

const GUARD: React.CSSProperties = { position: 'fixed', width: 1, height: 1, opacity: 0, overflow: 'hidden', pointerEvents: 'none', outline: 'none' };

/**
 * Invisible Tab stop, rendered first and last in a dialog's overlay. The page behind is inert, so the browser keeps Tab
 * inside the dialog by itself (radio groups, shadow DOM and positive tabindex work as usual); at either end Tab reaches
 * a guard, which wraps focus round to the other end.
 */
export function FocusGuard({ dialog, at }: { dialog: React.RefObject<HTMLElement | null>; at: 'start' | 'end' }) {
  return <span tabIndex={0} data-om-focus-guard="" style={GUARD} onFocus={(e) => { if (dialog.current) leaveGuard(dialog.current, at, e.relatedTarget); }} />;
}

// ---- The stack of open dialogs, in the order they opened (topmost last). The order is taken while rendering the open
// state, so of two dialogs opening in one commit the outer (rendered first) sits below the one nested in it. Each overlay
// gets a z-index from its place, so the newest one paints on top even when it comes earlier in the page.
interface Entry { el: HTMLElement; overlay: HTMLElement; order: number }
const stack: Entry[] = [];
let opened = 0;
const top = () => stack[stack.length - 1];
function restack() {
  stack.sort((a, b) => a.order - b.order);
  stack.forEach((e, i) => { e.overlay.style.zIndex = i ? String(40 + i) : ''; });
  syncInert();
}

// ---- Inert: everything outside the top dialog's overlay, recomputed on every open and close, and when the page changes
// while a dialog is open (new siblings, portals). Never inert: the top overlay and its ancestors, [data-om-keep-active],
// toasts and live regions (with their content). `ours` holds the inert attributes this code added; an inert attribute the
// app set itself is never touched, and one the app sets on an element while a dialog is open becomes the app's.
const KEEP = '[data-om-keep-active],.om-toast-wrap,[aria-live],[role="status"],[role="alert"]';
const SKIP = /^(SCRIPT|STYLE|LINK|TEMPLATE|HEAD|META|NOSCRIPT)$/;
const ours = new Set<Element>();
let observer: MutationObserver | null = null;

function wantedInert(): Set<Element> {
  const want = new Set<Element>();
  const t = top();
  if (!t || !t.overlay.isConnected) return want;
  const mark = (el: Element) => {
    if (SKIP.test(el.tagName) || el.matches(KEEP)) return;
    if (el.querySelector(KEEP)) { for (const c of Array.from(el.children)) mark(c); return; }
    want.add(el);
  };
  for (let node: Element = t.overlay; node !== document.body && node.parentElement; node = node.parentElement) {
    for (const sib of Array.from(node.parentElement.children)) if (sib !== node) mark(sib);
  }
  return want;
}
function onMutations(records: MutationRecord[], sync = true) {
  let dirty = false;
  const t = top();
  for (const r of records) {
    if (r.type === 'attributes') ours.delete(r.target as Element); // the app set inert itself: it is the app's from now on
    else for (const n of Array.from(r.addedNodes)) {
      if (n instanceof Element && t && !t.overlay.contains(n) && (!n.parentElement?.closest('[inert]') || n.matches(KEEP) || !!n.querySelector(KEEP))) dirty = true;
    }
  }
  if (dirty && sync) syncInert();
}
function syncInert() {
  if (observer) onMutations(observer.takeRecords(), false); // the app's own changes first
  const want = wantedInert();
  for (const el of Array.from(ours)) if (!want.has(el) || !el.isConnected) { el.removeAttribute('inert'); ours.delete(el); }
  for (const el of want) if (!el.hasAttribute('inert')) { el.setAttribute('inert', ''); ours.add(el); }
  observer?.takeRecords(); // drop the records of our own changes
  if (stack.length && !observer && typeof MutationObserver === 'function') {
    observer = new MutationObserver((r) => onMutations(r));
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['inert'] });
  } else if (!stack.length && observer) {
    observer.disconnect();
    observer = null;
  }
}

// ---- Scroll lock
let locks = 0;
let saved: { overflow: string; paddingRight: string } | null = null;
function lockScroll() {
  if (locks++ > 0) return;
  const html = document.documentElement, body = document.body;
  const scrollbar = window.innerWidth - html.clientWidth;
  // With scrollbar-gutter: stable the space stays reserved, so the page does not shift and needs no padding.
  const gutter = getComputedStyle(html).getPropertyValue('scrollbar-gutter');
  saved = { overflow: html.style.overflow, paddingRight: body.style.paddingRight };
  html.style.overflow = 'hidden';
  if (scrollbar > 0 && !gutter.includes('stable')) body.style.paddingRight = `calc(${getComputedStyle(body).paddingRight} + ${scrollbar}px)`;
}
function unlockScroll() {
  if (--locks > 0 || !saved) return;
  document.documentElement.style.overflow = saved.overflow;
  document.body.style.paddingRight = saved.paddingRight;
  saved = null;
}

// ---- Focus return
interface Opened { opener: Element | null; path: Element[]; before: HTMLElement | null; order: number }
// Kept per dialog element after it closes, so a dialog opened from another one (a Modal started from the command palette)
// can hand focus to that one's opener when its own is gone. Dropped with the element.
const records = new WeakMap<Element, Opened>();

/** Focuses `el` if it can take focus (connected, enabled, not inert or hidden); true if it did. */
function tryFocus(el: Element | null | undefined): boolean {
  if (!(el instanceof HTMLElement) || !el.isConnected || el === document.body || el === document.documentElement) return false;
  if (el.matches(':disabled') || !shown(el)) return false;
  el.focus();
  return document.activeElement === el;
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
    cur = dialog ? records.get(dialog) : undefined;
  }
  for (const rec of chain) {
    const alive = rec.path.find((a) => a.isConnected && !a.contains(closing));
    if (!alive) continue;
    if (tryFocus(alive)) return;
    if (tryFocus(alive.querySelector('[aria-expanded],[aria-controls]'))) return;
    if (rec.before && alive.contains(rec.before) && tryFocus(rec.before)) return;
    if (tryFocus(tabbables(alive)[0])) return;
  }
  const below = [...stack].reverse().find((e) => !closing.contains(e.el));
  if (below) tryFocus(firstFocus(below.el));
}

/** What to record when a dialog opens: the focused element, its ancestors, and the control just before it. */
function recordOpen(): Opened {
  const active = document.activeElement;
  const opener = active && active !== document.body && active !== document.documentElement ? active : null;
  const path: Element[] = [];
  for (let a = opener?.parentElement; a && a !== document.body; a = a.parentElement) path.push(a);
  let before: HTMLElement | null = null;
  if (opener) for (const el of tabbables(document.body)) { if (el === opener || opener.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) break; before = el; }
  return { opener, path, before, order: ++opened };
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
    const entry: Entry = { el, overlay: el.closest<HTMLElement>('.om-overlay') ?? el, order: opening.order };
    records.set(el, opening);
    stack.push(entry);
    restack();
    lockScroll();
    if (!el.contains(document.activeElement)) {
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
        const { first, last } = ends(el);
        if (first && first.tabIndex > 0 && deepActive() === first && last) { e.preventDefault(); last.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(entry), 1);
      entry.overlay.style.zIndex = '';
      restack();
      unlockScroll();
      // Give focus back unless the app already moved it, or it is in a dialog nested in this one that stays open.
      const active = document.activeElement;
      const inOpenChild = !!active && stack.some((d) => el.contains(d.el) && d.el.contains(active));
      if (!inOpenChild && (!active || active === document.body || el.contains(active))) returnFocus(opening, el);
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
