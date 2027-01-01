# Omakase

*The chef chooses.* A design system for tools people work in all day and the public pages that introduce them. One set of parts, four styles, each in light and dark. Plain HTML and CSS, with no dependencies. Ready-made React components come in 1.1.

| Studio | Signal, dark |
| --- | --- |
| ![A workspace in Studio](docs/screenshots/workspace-studio.png) | ![The same workspace in Signal, dark](docs/screenshots/workspace-signal-dark.png) |
| **Atlas** | **Grove** |
| ![The same workspace in Atlas](docs/screenshots/workspace-atlas.png) | ![A public page in Grove](docs/screenshots/website-grove.png) |

> **1.0 is another design than 0.x.** Apps on 0.x stay there until you move them, see [`docs/upgrade-1.0.md`](docs/upgrade-1.0.md).

## Look at it

Open `examples/index.html`. It shows every part, in any style and mode.

## Use it in an app

With a coding agent, add the skill to the project:

```bash
git clone --depth 1 https://github.com/Oni-giri/omakase-design /tmp/omakase && mkdir -p .claude/skills && cp -R /tmp/omakase/skill/omakase .claude/skills/
```

The agent installs the system on its first UI task, reads [`AGENTS.md`](AGENTS.md), and runs the style check before it finishes. For an agent without skills, point it at `AGENTS.md`.

By hand, copy `css/` and `fonts/` side by side into the app:

```html
<html data-theme="studio-light">
<head><link rel="stylesheet" href="css/omakase.css"></head>
<body class="om-app">
  <button class="om-btn om-primary" type="button">New project</button>
  <span class="om-badge" data-tone="amber">In review</span>
</body>
</html>
```

To change the style of a whole product, change `data-theme`. The markup stays the same.

## What's inside

| Path | What |
| --- | --- |
| `css/omakase.css` | The one file to include: fonts, tokens and every part. Generated |
| `js/omakase.js` | Icons, charts, and following the system's light or dark setting. Optional |
| `tokens/tokens.json` | The source of every colour, size, corner and shadow, each with what it is for |
| `tokens/` | The same as CSS variables, a Tailwind v3 preset and a Tailwind v4 theme. Generated |
| `fonts/` | Geist, in four weights, with its licence |
| `docs/` | [Principles](docs/principles.md), [parts](docs/components.md), [the audit](docs/audit.md), [moving from 0.x](docs/upgrade-1.0.md) |
| `examples/` | A working page for every part |
| `scripts/check.mjs` | The style check for an app's code |
| `skill/omakase/` | The agent skill and the installer |

## Work on it

Edit `tokens/tokens.json`, `css/components.css`, `css/fonts.css` or `js/omakase.js`, then:

```bash
npm install && npx playwright-core install chromium   # once
npm run build
npm run verify                                        # every part, eight themes, two widths
```

To release: add an entry with its upgrade steps at the top of `CHANGELOG.md`, set the version in `package.json` and `js/omakase.js`, build, verify, commit, then tag **without a leading v**: `git tag 1.0.0 && git push origin 1.0.0`. Installers from 0.x look for `v` tags only, which keeps apps on 0.x where they are.
