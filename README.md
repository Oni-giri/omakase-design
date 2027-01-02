<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/opening-dark.png">
  <img src="docs/pictures/opening-light.png" alt="Omakase. The same project screen four times, in the styles Studio, Signal, Grove and Atlas, two in light and two in dark.">
</picture>

<br>

**Omakase is a design system for web apps and the pages that introduce them.** The name means "the chef chooses": colours, spacing, charts and words are already decided, so a new app looks finished from its first screen. It is plain HTML and CSS, and it is made to be used by coding agents as much as by people.

[Choose a style](#choose-a-style) · [See more](#see-more) · [Use it](#use-it) · [All 54 parts](docs/components.md)

## Choose a style

Every style comes in light and dark. Here each one shows both.

<table>
<tr>
<td width="50%"><img src="docs/pictures/studio.png" alt="A project workspace in Studio, light on the left and dark on the right"><br><br><strong>Studio</strong><br>Black on white, with flat colour. The default, for internal tools.<br><br></td>
<td width="50%"><img src="docs/pictures/signal.png" alt="The same workspace in Signal"><br><br><strong>Signal</strong><br>Cool blue, soft tints with a bright edge. For dashboards and monitoring.<br><br></td>
</tr>
<tr>
<td width="50%"><img src="docs/pictures/grove.png" alt="The same workspace in Grove"><br><br><strong>Grove</strong><br>Greens and one orange, round and soft. For products clients see.<br><br></td>
<td width="50%"><img src="docs/pictures/atlas.png" alt="The same workspace in Atlas"><br><br><strong>Atlas</strong><br>Ink, slate and ember, square and solid. For dense or technical work.<br><br></td>
</tr>
</table>

You write the markup once. To change the style of a whole product, change one word:

```html
<html data-theme="grove-light">   <!-- or studio, signal, atlas, each with -light or -dark -->

<button class="om-btn om-primary">Approve</button>
<button class="om-btn">Ask for a change</button>

<span class="om-badge" data-tone="amber">In review</span>
<span class="om-badge" data-tone="green">Approved</span>

<progress class="om-progress" data-tone="blue" max="100" value="62"></progress>
```

![The two buttons, two statuses and the progress bar above, in each of the four styles](docs/pictures/markup.png)

## See more

### Charts that answer one question

Each style draws them its own way, from the same data. They stay readable with thirty rows, not only with three.

![A bar chart, a trend line and weekly columns, each in the four styles](docs/pictures/charts.png)

### Parts for assistants

Questions and answers, sources, documents beside the conversation, and five seconds to take back an email.

![An assistant that has written an email draft, with the draft open beside the conversation](docs/pictures/assistant.png)

### Public pages

Everything a landing page needs, and room for a picture of your own. This opening is cut from paper, for Grove.

![A landing page with hills, trees and a sun cut from paper, and the product standing between the hills](docs/pictures/page.png)

For a dark opening, each style has its own light. Nothing here moves.

![The same dark opening in the four styles: a spotlight, blue beams, a green sun and lit orange steps](docs/pictures/lights.png)

## Is it for you?

**It probably is, if you like**

- quiet screens where colour always means something
- one main action per view, and words that say what happens
- interfaces that stay still: nothing loops, follows the pointer or scrolls by itself

**It probably isn't, if you want**

- to design every detail yourself
- loud, decorated screens
- ready-made React components today. They come in 1.1; until then a React app uses the same markup

## Use it

**With a coding agent.** Add the skill to your project:

```bash
git clone --depth 1 https://github.com/Oni-giri/omakase-design /tmp/omakase && mkdir -p .claude/skills && cp -R /tmp/omakase/skill/omakase .claude/skills/
```

Then ask for a screen. The agent installs Omakase, follows [its guide](AGENTS.md), and checks its own work before it finishes. If your agent has no skills, point it at `AGENTS.md`.

**By hand.** Copy `css/` and `fonts/` side by side into your app:

```html
<html data-theme="studio-light">
  <head><link rel="stylesheet" href="css/omakase.css"></head>
  <body class="om-app">…</body>
</html>
```

Add `js/omakase.js` for icons, charts, and following the system's light or dark setting. It works in Chrome and Edge 120, Firefox 128, Safari 17.5, and newer.

**To look around first**, clone the repo and open `examples/index.html`. It shows every part in any style.

## Go deeper

- [Principles](docs/principles.md): why things look and behave the way they do
- [Parts](docs/components.md): what each one is for, with its markup
- [Audit](docs/audit.md): a prompt that checks a finished screen
- [Roadmap](ROADMAP.md) and [changelog](CHANGELOG.md)
- [Moving from 0.x](docs/upgrade-1.0.md): 1.0 is another design, so older apps stay where they are until you move them

<details>
<summary><strong>Work on Omakase itself</strong></summary>

<br>

| Path | What |
| --- | --- |
| `tokens/tokens.json` | The source of every colour, size, corner and shadow, each with what it is for |
| `css/components.css` | The source of every part |
| `js/omakase.js` | Icons and charts |
| `css/omakase.css`, `tokens/` | Built from the above, with a preset for Tailwind v3 and a theme for v4 |
| `examples/` | A working page for every part |
| `scripts/check.mjs` | The style check for an app's code |
| `skill/omakase/` | The agent skill and the installer |

```bash
npm install && npx playwright-core install chromium   # once
npm run build                                         # after any change
npm run verify                                        # every part, eight themes, three widths
npm run pictures                                      # the pictures on this page
```

To release: add an entry with its upgrade steps at the top of `CHANGELOG.md`, set the version in `package.json` and `js/omakase.js`, build, verify and commit. Then tag it **without a leading v**: `git tag 1.1.0 && git push origin 1.1.0`. Installers from 0.x look for `v` tags only, which keeps apps on 0.x where they are.

</details>

## Licence

Copyright 2026 Oni-giri. [Apache License 2.0](LICENSE): use it in anything, also in products you sell, and keep the licence and the [notices](THIRD-PARTY-NOTICES.md) with your copy.

The font is [Geist](https://github.com/vercel/geist-font), under the [Open Font License](fonts/LICENSE-Geist.txt). The icons are [Lucide](https://lucide.dev), under the ISC licence. Folio, its clients and its people are made up.
