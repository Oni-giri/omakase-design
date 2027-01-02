// Tries the style check and the installer on small projects made for the purpose, in a temporary folder. No network.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), tmp = mkdtempSync(join(tmpdir(), 'omakase-'));
let failed = 0;
const ok = (name, yes, more = '') => { if (!yes) { failed++; console.log(`!! ${name}${more ? '\n' + more : ''}`); } };
const run = (cmd, args, cwd, env = {}) => { const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', env: { ...process.env, ...env } }); return { code: r.status, out: r.stdout + r.stderr }; };
const put = (path, text) => { const p = join(tmp, path); mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, text); return p; };
const git = (cwd, ...args) => { const r = run('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], cwd); if (r.code) throw new Error(r.out); };

/* ---- style check: every line of these files breaks a rule ---- */
const check = (cwd, ...args) => run('node', [join(root, 'scripts/check.mjs'), ...args], cwd);
const bad = { 'bad/a.css': ".a { color: rgb(1, 2, 3) }\n.b { background: hsl(10 20% 30%) }\n.c { border-color: oklch(.5 .1 20) }\n.d { color: red }\n.e { border-radius: 7px }\n.f { box-shadow: 0 1px 2px #0003 }\n.g { font-family: Georgia, serif }\n.h { letter-spacing: -.02em }\n.i { animation-iteration-count: infinite }\n.j { color: #ff0000 }\n", 'bad/b.tsx': "<b style={{ borderRadius: 7 }} />\n<b style={{ boxShadow: '0 0 3px red' }} />\n<b style={{ color: 'tomato' }} />\n<b data-tone={'orange'} />\n<b data-theme={\"studio\"} />\n<b data-tone={late ? 'rouge' : 'green'} />\n<b className={cn('om-btn', on && 'om-primry')} />\nconst x = Omakase.icon('receipt-euro-x')\nOmakase.chart(el, 'pie', {})\n<b className=\"bg-[#ff0000]\" />\n<b className=\"om-btnn\" />\n<b fill=\"red\" />\nel.classList.add('om-nope')\n<b\n  className={cn(\n    'om-buton',\n  )} />\n<b style={{ letterSpacing: '-.02em', fontFamily: 'Arial' }} />\nconst BTN = 'om-btn om-primarry';\n" };
for (const [f, s] of Object.entries(bad)) put(f, s);
const found = check(tmp, 'bad');
for (const [f, s] of Object.entries(bad)) s.trimEnd().split('\n').forEach((l, i) => { if (!/^<b$|^\s*className=\{cn\($|^\s*\)\} \/>$/.test(l)) ok(`the style check misses: ${l}`, found.out.includes(`${f}:${i + 1} `)); });
ok('the style check ends with 1 when it finds something', found.code === 1);

/* ---- and none of these do ---- */
put('good/src/a.tsx', "<div id=\"om-root\" data-theme={\"studio-light\"} data-tone={state === 'late' ? 'red' : 'green'} />\nlocalStorage.getItem('om-theme'); window.addEventListener('om-change', f);\n<a href=\"/news/om-news\">ticket: #456789</a>\n<a href=\"#add\">x</a> <a href=\"#fade\">y</a>\n<p>The red one: blue, or white.</p>\nconst t = { tone: 'red', status: 'white' }; type C = 'red' | 'blue';\n<b style={{ color: 'var(--om-red)', borderRadius: 'var(--om-radius-md)', width: 10 }} />\n<b className={`om-btn ${primary ? 'om-primary' : ''}`} />\n<b className={cn('om-card', styles.row)} style={{ inlineSize: w }} />\nOmakase.icon('plus', 16); Omakase.chart(ref.current, 'trend', { values });\n<option value=\"red\">red</option>\n"); put('good/src/a.css', "/* color: red; border-radius: 4px */\n@font-face { font-family: Brand; src: url(red.woff2) }\n.white-box { color: var(--om-text); border-radius: var(--om-radius-md); border-start-start-radius: 0; box-shadow: none; background: transparent }\n.red { grid-area: red; border-radius: 50%; letter-spacing: normal; background: url(white.png) no-repeat }\n.own { --om-own: 3px; gap: var(--om-own) }\n.x { box-shadow: 0 0 0 1px var(--om-line), 0 1px 2px var(--om-edge) }\n");
const fine = check(join(tmp, 'good'));
ok('the style check objects to good code', fine.code === 0, fine.out);
ok('no such folder is an error', check(tmp, 'nothere').code === 1);
mkdirSync(join(tmp, 'empty')); ok('nothing to read is an error', check(tmp, 'empty').code === 1);
put('omakase/site/index.html', '<b class="om-nope"></b>'); ok('a project inside a folder named omakase is read', check(tmp, join(tmp, 'omakase/site')).code === 1);

/* ---- installer, from a copy of this repo with releases of its own ---- */
const repo = join(tmp, 'repo'), files = run('git', ['ls-files', '-co', '--exclude-standard'], root).out.trim().split('\n').filter((f) => existsSync(join(root, f)) && !f.startsWith('docs/pictures/'));
for (const f of files) { mkdirSync(join(repo, f, '..'), { recursive: true }); writeFileSync(join(repo, f), readFileSync(join(root, f))); }
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
git(tmp, 'init', '-q', '-b', 'main', repo); git(repo, 'add', '-A'); git(repo, 'commit', '-qm', 'x'); git(repo, 'tag', version); git(repo, 'tag', 'v0.4.0');
const install = (cwd, args = [], env = {}) => run('bash', [join(root, 'skill/omakase/install.sh'), ...args], cwd, { OMAKASE_REPO: 'file://' + repo, ...env });
const app = join(tmp, 'my app'); put('my app/src/app.js', 'mine');
const first = install(app), at = (f) => join(app, 'src/omakase', f);
ok('a new project installs', first.code === 0 && ['VERSION', 'LICENSE', 'THIRD-PARTY-NOTICES.md', 'css/omakase.css', 'fonts/LICENSE-Geist.txt', 'docs/icons.md', 'scripts/known.json'].every((f) => existsSync(at(f))), first.out);
ok('the pictures of the readme stay out', !existsSync(at('docs/pictures')));
ok('installing again works', install(app).code === 0);
ok('the installed style check runs', run('node', ['src/omakase/scripts/check.mjs', 'src'], app).code === 0);
ok('a folder with other files is refused', install(app, ['src']).code === 1 && readFileSync(join(app, 'src/app.js'), 'utf8') === 'mine');
ok('a file is refused', install(app, ['src/app.js']).code === 1);
const before = readFileSync(at('VERSION'), 'utf8');
ok('without the repo nothing changes', install(app, [], { OMAKASE_REPO: 'file:///nowhere' }).code === 1 && readFileSync(at('VERSION'), 'utf8') === before);
ok('a release that does not exist changes nothing', install(app, [], { OMAKASE_REF: '9.9.9' }).code !== 0 && existsSync(at('css/omakase.css')));
writeFileSync(at('VERSION'), '0.4.0 (x)\n');
ok('an app on 0.x stays there', install(app).code === 1 && readFileSync(at('VERSION'), 'utf8').startsWith('0.4.0'));
ok('unless someone decides to move', install(app, [], { OMAKASE_MOVE: 'yes' }).code === 0 && readFileSync(at('VERSION'), 'utf8').startsWith(version));
ok('no half-made folder is left behind', !run('ls', ['-A', join(app, 'src')], app).out.includes('.omakase-'));

rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `${failed} case(s) failed.` : 'The style check and the installer do what they say.');
process.exit(failed ? 1 : 0);
