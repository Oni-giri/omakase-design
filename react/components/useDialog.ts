// Shared behaviour of Omakase pop-ups (Modal, CommandPalette): focus moves in on open, Tab stays inside, Esc closes the
// topmost one, the page behind does not scroll or take focus (inert), and focus returns to the element that opened it.
// Internal: not exported.
import * as React from 'react';

const TABBABLE = [
  'a[href]', 'area[href]', 'button:not([disabled])', 'input:not([disabled]):not([type="hidden"])', 'select:not([disabled])',
  'textarea:not([disabled])', 'iframe', 'audio[controls]', 'video[controls]', 'summary', '[contenteditable]:not([contenteditable="false"])', '[tabindex]',
].join(',');

/** Elements inside `root` that Tab can reach, in order. */
export function tabbables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (el) => el.tabIndex >= 0 && !el.closest('[inert],[hidden]') && (typeof el.checkVisibility !== 'function' || el.checkVisibility({ visibilityProperty: true })),
  );
}

/** Tab order inside `root`: positive tabindex first, then document order, with each radio group as one stop (its checked radio). */
export function tabOrder(root: HTMLElement): HTMLElement[] {
  const all = tabbables(root);
  const groups = new Map<HTMLFormElement | null, Map<string, HTMLInputElement>>();
  for (const el of all) {
    if (!(el instanceof HTMLInputElement) || el.type !== 'radio' || !el.name) continue;
    const byName = groups.get(el.form) ?? new Map<string, HTMLInputElement>();
    groups.set(el.form, byName);
    const rep = byName.get(el.name);
    if (!rep || (el.checked && !rep.checked)) byName.set(el.name, el);
  }
  const kept = all.filter((el) => !(el instanceof HTMLInputElement && el.type === 'radio' && el.name) || groups.get(el.form)?.get(el.name) === el);
  return kept.map((el, i) => ({ el, i })).sort((a, b) => (a.el.tabIndex || Infinity) - (b.el.tabIndex || Infinity) || a.i - b.i).map((x) => x.el);
}
/** The stop in `order` that stands for `el` (a radio stands for its group). */
function stopOf(el: Element | null, order: HTMLElement[]): number {
  if (el instanceof HTMLInputElement && el.type === 'radio' && el.name) {
    return order.findIndex((o) => o instanceof HTMLInputElement && o.type === 'radio' && o.name === el.name && o.form === el.form);
  }
  return el instanceof HTMLElement ? order.indexOf(el) : -1;
}

// Open dialogs in document order. Overlays share one z-index, so the last in the document is the one on top, and a dialog
// nested inside another always sits above it, whatever order their effects ran in. Only the topmost reacts to Esc and Tab.
const stack: HTMLElement[] = [];
const topmost = () => stack[stack.length - 1];
function pushDialog(el: HTMLElement) {
  stack.push(el);
  stack.sort((a, b) => (a === b ? 0 : a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
}

// What had focus before each dialog opened. Kept after it closes, so a dialog opened from another one (a Modal started
// from the command palette) can hand focus back to the first one's opener when its own opener is gone.
const openers = new WeakMap<Element, { opener: Element | null; path: Element[] }>();
const canFocus = (el: Element): el is HTMLElement =>
  el instanceof HTMLElement && el.isConnected && el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]');

/** Where focus goes when a dialog closes: its opener; else, if that was inside a dialog that has closed, that dialog's opener; else the
 * nearest surviving ancestor of the opener (itself or its first focusable element); else the topmost open dialog outside the closing one. */
function returnTarget(start: { opener: Element | null; path: Element[] }, closing: HTMLElement): HTMLElement | null {
  let cur: { opener: Element | null; path: Element[] } | undefined = start;
  const paths: Element[][] = [];
  for (let hops = 0; cur && hops < 20; hops++) {
    const o: Element | null = cur.opener;
    paths.push(cur.path);
    if (o && canFocus(o)) return o;
    const dialog: Element | null | undefined = o?.isConnected ? null : o?.closest('[role="dialog"]');
    cur = dialog ? openers.get(dialog) : undefined;
  }
  for (const path of paths) for (const a of path) {
    if (!a.isConnected || a.contains(closing)) continue;
    if (canFocus(a)) return a;
    const inside = a instanceof HTMLElement ? tabOrder(a)[0] : undefined;
    if (inside) return inside;
  }
  const open = [...stack].reverse().find((d) => !closing.contains(d));
  return open ? firstFocus(open) : null;
}

/** Where focus goes in a dialog that opens (or is returned to) without a given target. */
function firstFocus(el: HTMLElement, body: HTMLElement = el.querySelector<HTMLElement>('.om-modal-b') ?? el): HTMLElement {
  return el.querySelector<HTMLElement>('[data-autofocus]') ?? tabbables(body)[0] ?? el;
}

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
  // Keep the page from shifting sideways when its scrollbar disappears.
  if (scrollbar > 0 && !gutter.includes('stable')) body.style.paddingRight = `calc(${getComputedStyle(body).paddingRight} + ${scrollbar}px)`;
}
function unlockScroll() {
  if (--locks > 0 || !saved) return;
  document.documentElement.style.overflow = saved.overflow;
  document.body.style.paddingRight = saved.paddingRight;
  saved = null;
}

/** Makes everything outside `root` inert (siblings of root and of each ancestor up to body); returns the undo. */
function inertOutside(root: HTMLElement): () => void {
  const changed: Element[] = [];
  for (let node: Element = root; node !== document.body && node.parentElement; node = node.parentElement) {
    for (const sib of Array.from(node.parentElement.children)) {
      if (sib === node || sib.hasAttribute('inert') || /^(SCRIPT|STYLE|LINK|TEMPLATE|HEAD)$/.test(sib.tagName)) continue;
      sib.setAttribute('inert', '');
      changed.push(sib);
    }
  }
  return () => { for (const el of changed) el.removeAttribute('inert'); };
}

export interface DialogOptions {
  /** Element to focus on open. Default: an element with `data-autofocus`, else the first field or button in `body`, else the dialog itself. */
  initialFocus?: React.RefObject<HTMLElement | null>;
  /** Where to look for the first focusable element. Default: the dialog. */
  body?: React.RefObject<HTMLElement | null>;
}

/**
 * Wires up a dialog element: call it in the component that renders the dialog, with `ref` on the element that has role="dialog"
 * (give that element tabIndex={-1}). While it is open, everything outside its overlay is inert.
 */
export function useDialog(open: boolean, onClose: () => void, ref: React.RefObject<HTMLElement | null>, options: DialogOptions = {}) {
  // The opener is read while rendering the open state: an autoFocus child takes focus before any effect runs.
  const [opener, setOpener] = React.useState<Element | null>(null);
  const [wasOpen, setWasOpen] = React.useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open && typeof document !== 'undefined') setOpener(document.activeElement);
  }
  const latest = React.useRef({ onClose, options });
  React.useLayoutEffect(() => { latest.current = { onClose, options }; });

  React.useEffect(() => {
    const el = ref.current;
    if (!open || !el) return;
    // Nothing focused (body) means nothing to return to.
    const real = opener && opener !== document.body && opener !== document.documentElement ? opener : null;
    const path: Element[] = [];
    for (let a = real?.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) path.push(a);
    const record = { opener: real, path };
    openers.set(el, record);
    pushDialog(el);
    lockScroll();
    const undoInert = inertOutside(el.closest('.om-overlay') ?? el);
    if (!el.contains(document.activeElement)) {
      const { initialFocus, body } = latest.current.options;
      (initialFocus?.current ?? firstFocus(el, body?.current ?? el)).focus();
    }
    const onKey = (e: KeyboardEvent) => {
      if (topmost() !== el || e.defaultPrevented) return;
      if (e.key === 'Escape' && !e.isComposing) {
        e.preventDefault();
        latest.current.onClose();
      } else if (e.key === 'Tab') {
        // Always move focus ourselves, so radio groups, positive tabindex or an element outside cannot let it leave.
        e.preventDefault();
        const order = tabOrder(el);
        if (!order.length) { el.focus(); return; }
        const i = stopOf(document.activeElement, order);
        const next = i < 0 ? (e.shiftKey ? order.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + order.length) % order.length;
        order[next]?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(el), 1);
      undoInert();
      unlockScroll();
      // Give focus back unless the app already moved it somewhere else, or it is in a dialog nested in this one that stays open.
      const active = document.activeElement;
      const inOpenChild = !!active && stack.some((d) => el.contains(d) && d.contains(active));
      if (!inOpenChild && (!active || active === document.body || el.contains(active))) returnTarget(record, el)?.focus();
    };
  }, [open, opener, ref]);
}

/** Overlay click handlers that close only when the press both starts and ends on the scrim, so a text selection dragged out of the dialog does not close it. */
export function useScrimClose(onClose: () => void) {
  const downOnScrim = React.useRef(false);
  return {
    onMouseDown: (e: React.MouseEvent) => { downOnScrim.current = e.target === e.currentTarget; },
    onClick: (e: React.MouseEvent) => { if (downOnScrim.current && e.target === e.currentTarget) onClose(); downOnScrim.current = false; },
  };
}
