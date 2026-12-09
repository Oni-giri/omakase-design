// Shared behaviour of Omakase pop-ups (Modal, CommandPalette): focus moves in on open, Tab stays inside, Esc closes the
// topmost one, the page behind does not scroll, and focus returns to the element that opened it. Internal: not exported.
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

// Open dialogs, topmost last: only the topmost one reacts to Esc and Tab.
const stack: object[] = [];

let locks = 0;
let saved: { overflow: string; paddingRight: string } | null = null;
function lockScroll() {
  if (locks++ > 0) return;
  const html = document.documentElement, body = document.body;
  const scrollbar = window.innerWidth - html.clientWidth;
  saved = { overflow: html.style.overflow, paddingRight: body.style.paddingRight };
  html.style.overflow = 'hidden';
  // Keep the page from shifting sideways when its scrollbar disappears.
  if (scrollbar > 0) body.style.paddingRight = `calc(${getComputedStyle(body).paddingRight} + ${scrollbar}px)`;
}
function unlockScroll() {
  if (--locks > 0 || !saved) return;
  document.documentElement.style.overflow = saved.overflow;
  document.body.style.paddingRight = saved.paddingRight;
  saved = null;
}

export interface DialogOptions {
  /** Element to focus on open. Default: an element with `data-autofocus`, else the first field or button in `body`, else the dialog itself. */
  initialFocus?: React.RefObject<HTMLElement | null>;
  /** Where to look for the first focusable element. Default: the dialog. */
  body?: React.RefObject<HTMLElement | null>;
}

/**
 * Wires up a dialog element: call it in the component that renders the dialog, with `ref` on the element that has role="dialog"
 * (give that element tabIndex={-1}).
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
    const token = {};
    stack.push(token);
    lockScroll();
    if (!el.contains(document.activeElement)) {
      const { initialFocus, body } = latest.current.options;
      const target = initialFocus?.current ?? el.querySelector<HTMLElement>('[data-autofocus]') ?? tabbables(body?.current ?? el)[0] ?? el;
      target.focus();
    }
    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== token || e.defaultPrevented) return;
      if (e.key === 'Escape' && !e.isComposing) {
        e.preventDefault();
        latest.current.onClose();
      } else if (e.key === 'Tab') {
        const items = tabbables(el);
        const first = items[0], last = items[items.length - 1], active = document.activeElement;
        if (!first || !last) { e.preventDefault(); el.focus(); }
        else if (e.shiftKey && (active === first || active === el || !el.contains(active))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (active === last || !el.contains(active))) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(token), 1);
      unlockScroll();
      // Give focus back unless the app already moved it somewhere else.
      const active = document.activeElement;
      if ((!active || active === document.body || el.contains(active)) && opener instanceof HTMLElement && opener.isConnected) opener.focus();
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
