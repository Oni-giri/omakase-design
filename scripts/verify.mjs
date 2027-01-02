// Every check this repo runs before a release (npm run verify). Needs the devDependencies (npm install).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const steps = [
  ['Generated files up to date', ['scripts/build.mjs', '--check']],
  ['Style check on the examples', ['scripts/check.mjs', 'examples']],
  ['Style check and installer, on code made for the purpose', ['scripts/test-tools.mjs']],
  ['Cases that broke once, in Chromium', ['scripts/test-cases.mjs']],
  ['Every example in every theme, in Chromium', ['scripts/test-browser.mjs']],
];
let failed = 0;
for (const [name, args] of steps) {
  console.log(`\n== ${name}`);
  if (spawnSync('node', args, { stdio: 'inherit', cwd: root }).status !== 0) { failed++; console.log(`!! ${name}: failed`); }
}
console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
