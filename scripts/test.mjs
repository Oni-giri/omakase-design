// Dev-only: runs tests/*.test.tsx with React 19 in jsdom (npm test). Needs the devDependencies (npm install).
// Each test file is bundled with esbuild (packages stay external) into node_modules/.cache, then run by node --test
// with tests/setup.ts (the jsdom globals) preloaded.
import { readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = `${root}node_modules/.cache/omakase-tests`;
const tests = readdirSync(`${root}tests`).filter((f) => /\.test\.tsx?$/.test(f));
const setup = `${out}/setup.mjs`;
rmSync(out, { recursive: true, force: true });
await build({
  entryPoints: [...tests, 'setup.ts'].map((f) => `${root}tests/${f}`), outdir: out, outExtension: { '.js': '.mjs' },
  bundle: true, platform: 'node', format: 'esm', target: 'node22', jsx: 'automatic', packages: 'external', sourcemap: 'inline', logLevel: 'warning',
});
const files = tests.map((f) => `${out}/${f.replace(/\.tsx?$/, '.mjs')}`);
const r = spawnSync(process.execPath, ['--enable-source-maps', '--import', setup, '--test', '--test-concurrency=1', '--test-timeout=20000', ...files], { stdio: 'inherit', cwd: root, timeout: 120000 });
process.exit(r.status ?? 1);
