// The generated CSS loads its fonts from fonts/ only: no font service, every file present, every token weight covered.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const root = pathToFileURL(`${process.cwd()}/`); // scripts/test.mjs runs tests from the repo root
const read = (p: string) => readFileSync(new URL(p, root), 'utf8');
const css = read('css/omakase.css');
const faces = [...css.matchAll(/@font-face\{([^}]*)\}/g)].map((m) => m[1] ?? '');

test('omakase.css contacts no outside service', () => {
  assert.doesNotMatch(css, /@import/);
  assert.doesNotMatch(css, /url\(\s*["']?(https?:)?\/\//, 'no absolute or protocol-relative URL');
  assert.doesNotMatch(css, /googleapis|gstatic/);
});

test('every @font-face uses a WOFF2 file shipped in fonts/, with font-display: swap', () => {
  assert.equal(faces.length, 4);
  let total = 0;
  for (const f of faces) {
    assert.match(f, /font-display:swap/);
    const url = /url\("\.\.\/fonts\/([^"]+\.woff2)"\) format\("woff2"\)/.exec(f)?.[1];
    assert.ok(url, `relative woff2 url in: ${f.slice(0, 80)}`);
    const file = new URL(`fonts/${url}`, root);
    assert.ok(existsSync(file), `fonts/${url} exists`);
    assert.equal(readFileSync(file).subarray(0, 4).toString('latin1'), 'wOF2', `${url} is WOFF2`);
    total += statSync(file).size;
  }
  assert.ok(total < 200 * 1024, `fonts stay small (${total} bytes)`);
  const licences = { 'LICENSE-Inter.txt': 'Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)', 'LICENSE-JetBrainsMono.txt': 'Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono)' };
  for (const [lic, copyright] of Object.entries(licences)) {
    const text = read(`fonts/${lic}`);
    assert.equal(text.split('\n')[0], copyright, `${lic} starts with one clean copyright line`);
    assert.doesNotMatch(text, /Italic|\.ttf/, `${lic} names no file we do not ship`);
    assert.match(text, /SIL Open Font License, Version 1\.1/);
  }
});

test('the font files cover every family and weight the tokens use', () => {
  const tokens = JSON.parse(read('tokens/tokens.json'));
  const used = new Map<string, Set<number>>();
  for (const g of tokens.type.groups) for (const s of g.styles) {
    const fam = tokens.type.families[s.family || g.family] as string;
    const name = fam.split(',')[0]!.replace(/"/g, '').trim();
    if (!used.has(name)) used.set(name, new Set());
    used.get(name)!.add(Number(s.fontWeight));
  }
  for (const w of [400, 500, 600, 700]) used.get('Inter')?.add(w); // components.css uses these too
  assert.deepEqual([...used.keys()].sort(), ['Inter', 'JetBrains Mono']);
  for (const [family, weights] of used) {
    const ranges = faces.filter((f) => f.includes(`font-family:"${family}"`)).map((f) => /font-weight:(\d+) (\d+)/.exec(f)!.slice(1).map(Number));
    assert.equal(ranges.length, 2, `${family}: latin and latin-ext`);
    for (const w of weights) for (const [lo, hi] of ranges) assert.ok(lo! <= w && w <= hi!, `${family} ${w} within ${lo}-${hi}`);
  }
});

test('the package and the installer ship fonts/', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.ok(pkg.files.includes('fonts'));
  assert.equal(pkg.exports['./fonts/*'], './fonts/*');
  assert.match(read('skill/omakase/install.sh'), /"\$TMP\/omakase\/fonts"/);
});
