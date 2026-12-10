// A browser-like global environment for React DOM, made with jsdom. scripts/test.mjs preloads it (node --import),
// so it runs before React DOM is first evaluated.
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
const g = globalThis as Record<string, unknown>;
for (const key of Object.getOwnPropertyNames(dom.window)) {
  if (key in g || key.startsWith('_')) continue;
  g[key] = (dom.window as unknown as Record<string, unknown>)[key];
}
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
g.window = dom.window;
g.document = dom.window.document;
g.IS_REACT_ACT_ENVIRONMENT = true;
// jsdom has no layout: treat every element as rendered (the browser tests cover hiding).
dom.window.Element.prototype.checkVisibility ??= () => true;

// Console errors and warnings (React reports its warnings through these), read by takeConsole() in tests/console.ts.
const logged: string[] = [];
g.__omakaseConsole = logged;
for (const level of ['error', 'warn'] as const) {
  console[level] = (...args: unknown[]) => { logged.push(`${level}: ${args.map(String).join(' ')}`); };
}
