# Omakase — principles

*The chef chooses.* An opinionated interface style for developer tools and personal apps: light, joyous and quiet, with the decisions already made (one accent, drawn glyphs, ratio bars, centred pop-ups) so a new app starts from a finished taste instead of a blank page. First drawn for Holdout, an issue tracker for coding agents; reused for every app after it. It should feel like a clean SF-style SaaS tool, never "vibecoded": no pastel pills, no grain, no heavy dark blocks, no side sheets.

## Principles

1. **Light canvas, colour at the corners.** The page is `canvas` (#F7F8FC) with four soft radial blooms in the corners: `bloom-sky` top-left, `bloom-pink` top-right, `bloom-sun` bottom-right, `bloom-mint` bottom-left, at 38 to 50% alpha (class `om-canvas`). Content always sits on crisp white `surface` cards. No texture of any kind: no grain, dots, grids or topographic lines.
2. **Drawn glyphs, not pills.** Status is a 14px circle that fills as work moves forward, followed by plain text (`om-st`). One drawing has one meaning: a question mark asks you, a cross failed, an arrow goes back. A type (bug, feature) is a plain word. Counts and proportions are ratio bars (`om-ratio`). If you are about to draw a rounded box with text in it, use one of these instead.
3. **Ratio bars scale.** A 6px bar shows proportions (passed vs failed, public vs sealed, done vs left) and works the same for 3 or 300 items. The numbers follow in plain text.
4. **One accent.** Ultramarine `accent` (#3B5BFD) for the primary action, focus, selection and progress. Everything else is ink on white. Green `success` is reserved for Accept, rose for failure and urgent.
5. **Colour is for status, and never alone.** Status glyphs, ratio bars, the sealed hatch and the project squares have colour. Icons and text are ink. No tinted row backgrounds per status, no coloured cards. Every colour that carries meaning comes with a shape or a word: glyphs differ in drawing, ratio bars carry their numbers in text.
6. **Centered, never sideways.** Pop-ups open centered over a scrim. No side sheets or drawers.
7. **Glass only for chrome.** The sidebar, properties rail and phone dock are 58% white with a 16px blur over the blooms. Cards are never glass.
8. **Not grey.** Avoid large grey fills: strips, tab bars and footers are white or `surface-sunken` at most; hover is a faint blue wash (`accent-wash`), not grey.

## Colour

- Grounds: `canvas` (page), `surface` (cards), `surface-sunken` (footers, inner panels), `glass` (chrome).
- Lines: `line` for card borders, `line-soft` for dividers inside cards, `line-strong` for field borders.
- Text: `ink` (titles, main text), `ink-2` (table cells), `ink-muted` (supporting), `ink-subtle` (IDs, times, counts). All pass 4.5:1 on white and on the canvas.
- Accent: `accent` fills, `accent-strong` for links and accent text, `accent-tint` and `accent-wash` for selection and hover.
- Status: `status-spec` (slate, dashed), `status-open`, `status-progress` (blue), `status-review` (amber), `status-returned` (rose), `status-done` (emerald). Progress and returned differ in lightness as well as hue.
- Data: `ratio-pass`, `ratio-fail`, `ratio-sealed` hatched with `ratio-sealed-light`, on `ratio-track`.
- Status glyphs also use `accent` (needs you). `label-*` and `role-*` are old colours, kept so older apps don’t break.
- Projects get a bright 8px square: `project-sky`, `project-pink`, `project-amber`.
- There are no dark surfaces. Toasts and the bulk-action bar are white (`toast`) and float on `shadow-toast`.

## Type

Three sizes, two weights, one typeface. If two texts look different, there is a reason you can name.

| Size | For | Dense | Comfortable |
| --- | --- | --- | --- |
| `text-l` | the name of the page, a big number | 20/28 | 28/36 |
| `text-m` | everything you read | 14/20 | 16/24 |
| `text-s` | what you glance at (column names, counts, hints, types) and code | 12/16 | 14/20 |

- **400 to read, 600 to find.** 600 is for titles, row titles, buttons, names and the current item. Nothing else is bold, and there is no 500.
- **Inter for people, JetBrains Mono for code.** Mono is for real code only: code, commits, branches, paths, commands, keys. Issue numbers and agents are names, so they are set in Inter (`om-id` for numbers).
- Numbers that line up use tabular figures. Only titles are set tighter (−0.015em).
- Both typefaces ship with the CSS (`fonts/`, variable WOFF2), so no page contacts a font service.

## Space, radius, depth

Nobody should have to choose a number. Ask what the space or the line is *for*; there is one answer to each question. (The idea is from everyday things: a good door shows where to push. Distance and lines are our door handles: they say what belongs together and what can be pressed, before anyone reads a word.)

**Space says how related two things are.**

| The two things… | Space | For example |
| --- | --- | --- |
| belong together | 8 | icon and text, two buttons, a label and its field |
| sit side by side | 16 | two cards, two fields, two columns |
| are separate | 24 | two sections, two groups in the rail |

Inside a control the sides are 12. A heading and its rows, or two nav items, are a tight pair: 4 or 8. Larger pages use 32 and 48. There is nothing in between: if 8 looks too tight and 16 too loose, the relation is unclear, not the number. (1 and 2px exist only inside a drawn control, for optical fit.)

**One inset, one text edge.** Content starts `space-inset` (16) from the edge of a card on every side: headings, tabs, rows, fields. A glyph at the start of a line (status, priority, icon, project square) takes a 16px slot, then 8, then the text, whatever its own size. So all text on a page starts on one of two lines.

**Four heights.** `size-control` 36 (buttons, fields, switches, nav items), `size-control-sm` 32 (small buttons, property rows, the smallest click target), `size-row` 44 (list and table rows, tabs, group headings), card headers 48. Rows in one list never differ in height; a second line of text belongs on the detail page. On touch, 44 is the minimum.

**Three lines, three meanings.**

| Line | Means | Where |
| --- | --- | --- |
| `line` | the edge of a surface | cards, menus, panels |
| `line-soft` | the next one of these | between rows and sections inside a surface |
| `line-strong` | you can use this | buttons, fields, switches, filter conditions |

Inside a card, a full-width line starts a new section, and a short line, starting at the text, separates two rows. Never put a line between a heading and what it heads, never two lines within 8px of each other, and never a dashed line except for something optional or still empty.

**Radius follows nesting.** 16 for modals, 12 for cards and floating things, 8 for what sits in them, 6 for the selected part inside a control, 4 for keys and tiny blocks, 3 for bars. A thing inside another is never rounder than its container.

**Depth**: `shadow-card` on every card (hairline plus a long soft fall), `shadow-menu` for menus, `shadow-modal` for dialogs, `shadow-toast` for toasts. The current nav item uses a 1px ring (`shadow-ring`) instead of a border.

**Every press answers.** Anything you can press changes on hover (`accent-wash`) and again while pressed (`accent-tint`). Something that can't work yet is disabled, with the reason in a line next to it.

## Themes and density

- **Light** is the default. **Dark** is graphite: a neutral near-black with no colour cast (`canvas` #0F1012, cards #18191C), surfaces separated by hairlines more than by shade, with the same rules: one ultramarine accent, colour only in small marks, the four blooms reduced to faint glows. Every text token passes 4.5:1 in both themes.
- **Dense** (default) for tools people use all day: 14px text, 44px rows. **Comfortable** (`om-comfy`) for consumer-facing and public pages: 16px text, 56px rows, larger titles and buttons. It changes the role tokens (`text-*`, `space-inset`, `space-page`, `size-*`), so anything built on them follows.

## Layout

- Desktop: a 220px glass sidebar (logo, main pages, projects, saved views, workspace settings at the bottom), a flexible main column, and on detail pages a 300px glass properties rail on the right.
- Lists: a "Needs you" row of cards on top (with an Activity switch), then one card holding status tabs, a filter bar and the table, ending in a strip of keyboard shortcuts.
- Detail pages: breadcrumb, title, status line, an action bar for the current state, then cards stacked by importance.
- Phone: one column, 16px cards, a `text-l` title, actions docked at the bottom in a glass bar, a four-item tab bar.

## Iconography

One set of stroke icons: a 16px grid, a 1.5px line, round joins, always shown at 16px, in the colour of the text around them (`ink-muted` for roles). At another size the line would be thicker or thinner than the rest. An icon says what something is with its shape; colour is kept for status. Status, priority and marks are drawn in CSS, not icons. No emoji anywhere. The SVGs are in `icons/`; the example logo is in `logos/`.

## Voice

- Plain, short sentences in sentence case. Say what will happen and who it goes to: "Send back for round 4", "This is a problem with the tests, so it comes to you."
- Name things by behaviour, not mechanism. Errors give the cause in one bold line, then the next action.
- Buttons start with a verb. Empty states are one calm sentence ("Nothing waiting on you. The agents are working on the rest.").
- Agent names in lowercase, as they are (impl-claude, reviewer-opus).

## Motion

Short and functional: 150ms colour and transform transitions, an 0.8s spinner, a 1.2s fill on hold-to-confirm buttons. Respect reduced motion (slower spinners, no movement).

