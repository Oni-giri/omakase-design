# Omakase

*The chef chooses.* An opinionated design system for web apps: light, joyous and quiet. The decisions are already made (one ultramarine accent, drawn status glyphs, ratio bars instead of pills, white cards on a canvas with four soft corner blooms, centred pop-ups), so a new app starts from a finished taste instead of a blank page. Light and dark themes; dense for tools, comfortable for public pages.

![List page](docs/screenshots/list-page.png)

**Building with an AI agent?** Drop the skill into your project:

```bash
git clone --depth 1 https://github.com/Oni-giri/omakase-design /tmp/omakase && mkdir -p .claude/skills && cp -R /tmp/omakase/skill/omakase .claude/skills/
```

The agent then installs the system on its first UI task (`skill/omakase/install.sh`), wires it for the project's stack, reads [`AGENTS.md`](AGENTS.md) and runs the style check before finishing. For agents without skills, point them at `AGENTS.md` directly.

## What's inside

| Path | What |
| --- | --- |
| `css/omakase.css` | The one file to include: fonts, tokens as CSS variables, every component (`om-` classes). Generated. |
| `fonts/` | Inter and JetBrains Mono as WOFF2, with their licences. `css/omakase.css` loads them from `../fonts/`, so copy `css/` and `fonts/` side by side. |
| `css/components.css` | Component source CSS. |
| `tokens/tokens.json` | Source of truth: colours, type, spacing, radius, shadows, each with a usage note. |
| `tokens/tokens.css` | Tokens as CSS custom properties plus `.om-text-*` type classes. Generated. |
| `tokens/tailwind.preset.cjs`, `tokens/tailwind-v4.css` | Tailwind v3 preset and v4 theme mapping to the same tokens. Generated. |
| `react/` | Typed React 19 components (no dependencies), meant to be copied into an app. `react/icons.tsx` is generated from `icons/`. |
| `examples/app.html` | A full list page in plain HTML. |
| `examples/react/DetailPage.tsx` | A detail page composed from the React components. |
| `examples/brewhunt.html` | A public catalogue page in comfortable density (field test on another app). |
| `icons/`, `logos/` | Stroke icons on a 16px grid; Holdout's logo as an example. |
| `docs/` | Principles, component catalogue, page patterns, screenshots, and `audit.md`: the prompt that verifies a finished UI. |
| `scripts/build.mjs` | Regenerates the generated files (`node scripts/build.mjs`, no dependencies). |
| `scripts/check.mjs` | Style check for an app's code: pills, grey fills, side sheets, hard-coded colours… |
| `scripts/verify.mjs`, `tests/` | Checks for this repo (`npm install`, `npx playwright-core install chromium` once, then `npm run verify`): generated files up to date, style check, type check, tests with React 19 in jsdom and in headless Chromium. Dev-only; apps get no dependency. |
| `skill/omakase/` | Drop-in agent skill: `SKILL.md` and `install.sh`. |

## Versions

Releases are git tags (`v0.3.0`, …). [`CHANGELOG.md`](CHANGELOG.md) lists what changed in each, with **Upgrade steps** an agent applies to an app. To update an app built with Omakase, tell its agent: *"Update Omakase to the latest version."* With the skill installed, it re-runs the installer, reads the changelog from the app's `omakase/VERSION` onwards and applies the steps.

Releasing a new version: add an entry at the top of `CHANGELOG.md` (with Upgrade steps), bump `version` in `package.json`, run `node scripts/build.mjs` and `npm run verify`, commit, then `git tag vX.Y.Z && git push --tags`.

## Quick start

Plain HTML:

```html
<link rel="stylesheet" href="css/omakase.css">
<body class="om-app om-canvas">
  <span class="om-st om-st-review">In review</span>
  <span class="om-tline"><span class="om-ratio" style="width:90px"><span class="om-r-pass" style="width:78%"></span><span class="om-r-fail" style="width:22%"></span></span>Hidden 7 of 9</span>
</body>
```

React: copy `react/` into your app, then

```tsx
import './omakase/css/omakase.css';
import { AppRoot, Card, StatusGlyph, RatioBar, Button } from './omakase/react';

<AppRoot>
  <Card title="Current round">
    <StatusGlyph status="review">In review</StatusGlyph>
    <RatioBar segments={[{ value: 7, kind: 'pass' }, { value: 2, kind: 'fail' }]} label="Hidden 7 of 9" />
    <Button variant="primary">Accept</Button>
  </Card>
</AppRoot>
```

## Verify a UI

Paste this to an agent working on an app built with Omakase:

> Run the audit in `omakase/docs/audit.md` on this app.

It measures every margin, padding, border, size and icon, fixes what breaks a rule, checks the screens against *The Design of Everyday Things* and *Don't Make Me Think*, and comes back to you before changing any typography or icon.

## Principles in one breath

Light canvas, colour at the corners, content on white. Drawn glyphs and ratio bars, never pills. One accent. Three text sizes, two weights. Colour for status only. Space and lines that mean something. Centred pop-ups, never side sheets. Glass only for chrome. Not grey. Plain, verb-first copy. Full version: [`docs/principles.md`](docs/principles.md).

Light and dark themes, dense and comfortable sizes:

![Detail page](docs/screenshots/detail-page.png)
![Catalogue page, comfortable, dark](docs/screenshots/catalogue-page-dark.png)
