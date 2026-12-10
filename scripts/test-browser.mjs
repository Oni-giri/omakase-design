// Dev-only: runs tests/browser/*.test.ts in headless Chromium (npm run test:browser), for what jsdom cannot show:
// Tab order, inert, stacking and layout. Needs the devDependencies and a Chromium for playwright-core
// (npx playwright-core install chromium, once). The scenes page is bundled with esbuild and served on 127.0.0.1;
// the page may load nothing from anywhere else.
import { createServer } from 'node:http';
import { readFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = `${root}node_modules/.cache/omakase-browser`;
const dir = `${root}tests/browser`;
const tests = readdirSync(dir).filter((f) => /\.test\.ts$/.test(f));
rmSync(out, { recursive: true, force: true });
// scenes.js and second.js are bundled apart, so the page holds two copies of Omakase (and of React), as an app and a
// micro-frontend would.
for (const name of ['scenes', 'second']) {
  await build({
    entryPoints: [`${dir}/${name}.tsx`], outfile: `${out}/${name}.js`, bundle: true, platform: 'browser', format: 'iife', target: 'es2022',
    jsx: 'automatic', define: { 'process.env.NODE_ENV': '"development"' }, sourcemap: 'inline', logLevel: 'warning',
  });
}
await build({
  entryPoints: tests.map((f) => `${dir}/${f}`), outdir: out, outExtension: { '.js': '.mjs' },
  bundle: true, platform: 'node', format: 'esm', target: 'node22', packages: 'external', sourcemap: 'inline', logLevel: 'warning',
});

const page = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Omakase browser tests</title>'
  + '<link rel="stylesheet" href="/css/omakase.css"></head><body class="om-app"><div id="root"></div><script src="/scenes.js"></script><script src="/second.js"></script></body></html>';
const types = { '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname));
  const file = /^\/(scenes|second)\.js$/.test(path) ? `${out}${path}` : /^\/(css|fonts)\/[\w.-]+$/.test(path) ? join(root, path) : null;
  if (path === '/') { res.writeHead(200, { 'content-type': 'text/html' }).end(page); return; }
  if (!file || !existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/`;

const files = tests.map((f) => `${out}/${f.replace(/\.ts$/, '.mjs')}`);
const child = spawn(process.execPath, ['--enable-source-maps', '--test', '--test-concurrency=1', '--test-timeout=150000', ...files],
  { stdio: 'inherit', cwd: root, env: { ...process.env, OMAKASE_TEST_URL: url } });
const timer = setTimeout(() => child.kill('SIGKILL'), 180000);
child.on('exit', (code) => { clearTimeout(timer); server.close(); process.exit(code ?? 1); });
