#!/usr/bin/env node
// Omakase style check: finds what the system does not allow in an app's UI code.
// Usage: node check.mjs [dir ...]   (default: src)   Exit code 1 if anything is found.
// It reads line by line, so it can be wrong. Fix each hit, or add the comment omakase-ignore to a line that is fine and say why.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const known = JSON.parse(readFileSync(new URL('known.json', import.meta.url), 'utf8'));
const classes = new Set(known.classes), variables = new Set(known.variables), themes = new Set(known.themes);
const tones = new Set(['blue', 'amber', 'green', 'red', 'purple', 'neutral']);
const dirs = process.argv.slice(2).length ? process.argv.slice(2) : ['src'];
const exts = new Set(['.tsx', '.jsx', '.ts', '.js', '.html', '.vue', '.svelte', '.astro', '.css', '.scss']);
const skip = /(^|\/)(node_modules|dist|build|\.next|\.git|omakase)(\/|$)/;
const all = (re, l) => [...l.matchAll(re)].map((m) => m[1]);

const rules = [
  { id: 'unknown-class', find: (l, own) => all(/(?<![\w-])(om-[a-zA-Z0-9-]*[a-zA-Z0-9])(?![\w-]|\$\{)/g, l.replace(/--om-[\w-]+/g, '')).filter((c) => !classes.has(c) && !variables.has('--' + c) && !own.has(c)),
    msg: (x) => `${x} does not exist. See docs/components.md; if this app comes from 0.4, see docs/upgrade-1.0.md.` },
  { id: 'unknown-variable', find: (l, own) => all(/var\(\s*(--om-[\w-]+)/g, l).filter((v) => !variables.has(v) && !own.has(v)), msg: (x) => `${x} does not exist. Every variable is in tokens/tokens.json.` },
  { id: 'unknown-theme', find: (l) => all(/data-theme=["']([\w-]+)["']/g, l).filter((x) => !themes.has(x)), msg: (x) => `"${x}" is not a theme. Use a style and a mode, such as studio-light. To follow the system setting, call Omakase.theme(root, 'studio', 'auto').` },
  { id: 'unknown-tone', find: (l) => all(/data-tone=["']([\w-]+)["']/g, l).filter((x) => !tones.has(x)), msg: (x) => `"${x}" is not a tone. Use blue, amber, green, red, purple or neutral.` },
  { id: 'raw-colour', // A drawing with its own shading (an inline SVG with gradient stops) keeps its colours.
    find: (l) => all(/(?:color|fill|stroke|background|border|shadow|outline|bg-\[|text-\[|border-\[|:)[\w-]*\s*[=:]?\s*["'`]?\s*(#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4}))\b/gi, l.replace(/<svg\b.*<stop\b.*<\/svg>/g, '')), msg: (x) => `Hard-coded colour ${x}. Use a token, so every style and both modes keep working.` },
  { id: 'loop', find: (l) => /\banimation[\w-]*\s*:[^;]*\binfinite\b|\banimate-(?:pulse|ping|bounce)\b/.test(l) ? [''] : [], msg: () => 'Something moves forever. Nothing loops here, except a spinner while work is under way.' },
  { id: 'emoji', find: (l) => /\p{Extended_Pictographic}/u.test(l.replace(/[©®™]/g, '')) ? [''] : [], msg: () => 'Emoji in the interface. Use Omakase.icon() or plain words.' },
  { id: 'inline-style', find: (l) => all(/style=["'][^"']*\b(border-radius|box-shadow|font-family|letter-spacing)\s*:/g, l), msg: (x) => `${x} set by hand. Each style has its own; use a part or a token.` },
];

const hits = [], files = [];
const walk = (p) => {
  let st; try { st = statSync(p); } catch { return; }
  if (st.isDirectory()) { if (!skip.test(p)) for (const e of readdirSync(p)) walk(join(p, e)); return; }
  if (exts.has(extname(p)) && !skip.test(p)) files.push([p, readFileSync(p, 'utf8')]);
};
dirs.forEach(walk);
// Names the app defines itself are the app's business.
const own = new Set(files.flatMap(([p, s]) => /\.s?css$|\.html$|\.vue$|\.svelte$|\.astro$/.test(p) ? [...all(/\.(om-[\w-]+)[^;{}]*\{/g, s), ...all(/(--om-[\w-]+)\s*:/g, s)] : all(/['"](--om-[\w-]+)['"]\s*:/g, s)));
for (const [p, s] of files) s.split('\n').forEach((l, i) => {
  if (/omakase-ignore/.test(l)) return;
  for (const r of rules) for (const x of new Set(r.find(l, own, p))) hits.push(`${relative(process.cwd(), p)}:${i + 1}  [${r.id}] ${r.msg(x)}`);
});
if (hits.length) { console.log(hits.join('\n') + `\n\n${hits.length} to fix.`); process.exit(1); }
console.log(`Omakase check: nothing found in ${files.length} file${files.length === 1 ? '' : 's'}. Still look at it yourself: one primary action per view, 390px wide, light and dark.`);
