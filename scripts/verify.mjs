// Dev-only: every check this repo runs before a release (npm run verify). Needs the devDependencies (npm install).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const steps = [
  ['Generated files up to date', 'node', ['scripts/build.mjs', '--check']],
  ['Style check on react/ and examples/', 'node', ['scripts/check.mjs', 'react', 'examples']],
  ['Type check with React 19', 'node', ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.json']],
  ['Tests with React 19', 'node', ['scripts/test.mjs']],
  ['Browser tests in Chromium', 'node', ['scripts/test-browser.mjs']],
];
let failed = 0;
for (const [name, cmd, args] of steps) {
  console.log(`\n== ${name}`);
  const r = spawnSync(cmd, args, { stdio: 'inherit', cwd: root });
  if (r.status !== 0) { failed++; console.log(`!! ${name}: failed`); }
}
console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
