<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/pictures/opening-dark.png">
  <img src="docs/pictures/opening-light.png" alt="Omakase. The same project screen four times, in the styles Studio, Signal, Grove, and Atlas, two in light and two in dark.">
</picture>

<br>

**Omakase is a design system for web apps and landing pages.** The name means "the chef chooses": colors, spacing, charts, and copy are already decided, so a new app looks finished from the first screen. It's plain HTML and CSS, and it works just as well with a coding agent as by hand.

[Choose a style](#choose-a-style) · [What's inside](#whats-inside) · [Use it](#use-it) · [All 54 parts](docs/components.md)

## Choose a style

Every style comes in light and dark. Each screenshot below shows both.

<table>
<tr>
<td width="50%"><img src="docs/pictures/studio.png" alt="A project workspace in Studio, light on the left and dark on the right"><br><br><strong>Studio</strong><br>Black on white, with flat color. The default, for internal tools.<br><br></td>
<td width="50%"><img src="docs/pictures/signal.png" alt="The same workspace in Signal"><br><br><strong>Signal</strong><br>Cool blue, soft tints with a bright edge. For dashboards and monitoring.<br><br></td>
</tr>
<tr>
<td width="50%"><img src="docs/pictures/grove.png" alt="The same workspace in Grove"><br><br><strong>Grove</strong><br>Greens and one orange, round and soft. For products your clients see.<br><br></td>
<td width="50%"><img src="docs/pictures/atlas.png" alt="The same workspace in Atlas"><br><br><strong>Atlas</strong><br>Ink, slate, and ember, square and solid, with monospace numbers. For dense or technical work.<br><br></td>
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

![The two buttons, two statuses, and progress bar above, in each of the four styles](docs/pictures/markup.png)

## What's inside

### Charts that answer one question

Twelve charts are built in, no charting library needed. Each style draws them its own way from the same data, and they still hold up with thirty rows, not just three.

![A bar chart, a trend line, and weekly columns, each in the four styles](docs/pictures/charts.png)

### Parts for AI assistants

Conversations, inline sources, a document open beside the chat, and five seconds to undo an email before it goes out.

![An assistant that has written an email draft, with the draft open beside the conversation](docs/pictures/assistant.png)

### Landing pages

Everything a landing page needs, with room for artwork of your own. Here's a Grove hero built with cut paper.

![A landing page with hills, trees, and a sun cut from paper, and the product sitting between the hills](docs/pictures/page.png)

Dark heroes get their own lighting in each style. Nothing here moves.

![The same dark hero in the four styles: a spotlight, blue beams, a green sun, and lit orange steps](docs/pictures/lights.png)

## Is it for you?

**It probably is, if you want**

- quiet screens where color always means something
- one main action per view, and labels that say what they do
- interfaces that stay still: nothing loops, follows your cursor, or scrolls on its own
- a system your coding agent can actually follow without improvising

**It probably isn't, if you want**

- to design every detail yourself
- loud, heavily decorated screens
- ready-made React components today (those are coming in 1.1; until then, React apps just use the same markup)

## Use it

**With a coding agent.** Drop the skill into your project (`.claude/skills/` for Claude Code, or your agent's skills folder):

```bash
rm -rf /tmp/omakase && git clone --depth 1 https://github.com/Oni-giri/omakase-design /tmp/omakase && mkdir -p .claude/skills && cp -R /tmp/omakase/skill/omakase .claude/skills/
```

Then ask for a screen. The agent installs Omakase, follows [the guide](AGENTS.md), and checks its own code with the included linter (catching made-up classes, raw hex colors, or emoji) and [audit checklist](docs/audit.md) before it finishes. If your agent doesn't support skills, install Omakase by hand and point it at `AGENTS.md`.

**By hand.** Copy `css/` and `fonts/` side by side into your app (the Geist font is included, so nothing loads from external servers):

```html
<html data-theme="studio-light">
  <head><link rel="stylesheet" href="css/omakase.css"></head>
  <body class="om-app">…</body>
</html>
```

Add `js/omakase.js` if you want the icons, charts, or automatic light/dark switching. Everything has zero dependencies and works with plain HTML, React, Vue, Vite, Astro, and Tailwind v3 or v4 (see [`AGENTS.md`](AGENTS.md#1-set-it-up-once) for setup). Supports Chrome and Edge 120+, Firefox 128+, and Safari 17.5+.

**Want to look around first?** Clone the repo and open `examples/index.html` to see every part in all eight themes.

## Go deeper

- [Principles](docs/principles.md): why things look and behave the way they do
- [Parts](docs/components.md): all 54 parts, with markup and when to use each one
- [Icons](docs/icons.md): all 173 built-in icons
- [Audit](docs/audit.md): a prompt for checking a finished screen
- [Roadmap](ROADMAP.md) and [changelog](CHANGELOG.md)
- [Moving from 0.x](docs/upgrade-1.0.md): 1.0 is a new design, so older apps stay on 0.x until you're ready to move

<details>
<summary><strong>Work on Omakase itself</strong></summary>

<br>

| Path | What |
| --- | --- |
| `tokens/tokens.json` | The source for every color, size, corner, and shadow, with what each one is for |
| `css/components.css` | The source for every part |
| `js/omakase.js` | Icons, charts, and theme switching |
| `css/omakase.css`, `tokens/` | Built from the files above, plus a Tailwind v3 preset and v4 theme |
| `examples/` | A working page for every part |
| `scripts/check.mjs` | The style checker for app code |
| `skill/omakase/` | The agent skill and installer |

```bash
npm install && npx playwright-core install chromium   # once
npm run build                                         # after any change
npm run verify                                        # every part, eight themes, three widths
npm run pictures                                      # regenerate the README screenshots
```

To release: add an entry with upgrade steps at the top of `CHANGELOG.md`, bump the version in `package.json` and `js/omakase.js`, build, verify, and commit. Tag it **without a leading v**: `git tag 1.1.0 && git push origin 1.1.0`. Older 0.x installers only look for `v` tags, so this keeps 0.x apps from upgrading by accident.

</details>

## License

Copyright 2026 Oni-giri. [Apache License 2.0](LICENSE): use it in anything, including commercial products, just keep the license and [notices](THIRD-PARTY-NOTICES.md) with your copy.

The font is [Geist](https://github.com/vercel/geist-font), under the [Open Font License](fonts/LICENSE-Geist.txt). The icons are [Lucide](https://lucide.dev), under the ISC license. Folio, its clients, and its people are made up.
