# Audit: verify a finished UI

A prompt for a coding agent. Run it after building or restyling a screen, after updating Omakase, or whenever something looks slightly off. In an app the path is `omakase/docs/audit.md`.

## The prompt

> Audit all design elements for consistency. Pay particular attention to margins, padding and borders, and enhance our design system where it lets inconsistency in. Be inspired by *The Design of Everyday Things* and *Don't Make Me Think*. Consult me on typography and icon changes that would alter the design system.

## How to run it

### 1. Measure, don't look

Two paddings that differ by 2px look the same on a screenshot and wrong on a page. Render every screen with real content, in every state you can reach (open, empty, failed, long text), and read the computed styles of every visible element in the browser. List the distinct values, how often each appears and where:

- padding, margin and gap
- border width, style and colour, and what each line separates
- corner radius
- height of rows, buttons, fields and tabs
- the x position where text starts inside each card
- font size, weight, line height and family
- icon size, line thickness and colour

A long list is the finding. Count before you change anything, so you can show before and after.

### 2. Compare with the rules

The rules are in `docs/principles.md` (space, lines, radius, type, icons). For each value ask what it is for:

- **Space:** do the two things belong together (8), sit side by side (16), or are they separate (24)? A value in between means nobody decided.
- **Edges:** does text start on one of two lines in a card (the inset, or after a 16px icon and 8)? Follow the left edge down the whole page: tabs, headings, rows, fields.
- **Rows:** are rows in one list equally tall?
- **Lines:** is each line an edge, a divider or a control? Is there a line under a heading, two lines close together, or a line where space would do?
- **Type:** three sizes, two weights, mono for code only.
- **Icons:** 16px, 1.5px line, ink. Does one drawing stand for two meanings?

Then run `node omakase/scripts/check.mjs src` for what a script can find.

### 3. Use it as someone who has never seen it

From *The Design of Everyday Things*:

- **Signifiers:** can you tell what can be pressed without trying? Does everything pressable look it, and nothing else?
- **Feedback:** does every press answer at once, and does the result show where you were looking?
- **Mapping:** is a control next to what it changes?
- **Constraints:** is an action that can't work yet disabled, with the reason beside it? Can every mistake be undone?
- **One meaning:** does a colour, shape or word mean the same thing on every screen?

From *Don't Make Me Think*:

- **Five seconds:** is it clear what this page is, what needs attention and what to do next?
- **Nothing to decode:** is there an unlabelled number, an unexplained icon, a colour code, or two names for one thing?
- **Convention first:** is anything unusual where the usual would do?
- **Half the words:** can a sentence go without losing anything?
- **Small screens:** at 390px, is what matters most still there (a title cut to "Retry …" fails), and is every target at least 44px?

### 4. Fix, or ask

| What you found | What to do |
| --- | --- |
| The app breaks a rule | Fix it in the app |
| Two parts of the app do the same thing differently | Pick the one that follows the rules, use it for both |
| The system has no rule, so everyone chose their own | Add the rule and its token or component to Omakase, then use it. Say so in your summary |
| The fix would change **typography or icons** in the system (a size, a weight, a typeface, a drawing, what a drawing means) | **Don't apply it. Ask.** Show today's version and one to three options side by side on a real screen, say which you would take and why, and wait |
| A rule and the user's request disagree | Follow the request and name the rule |

Never fix a symptom with a one-off value. If a gap looks wrong, the relation is wrong, not the number.

### 5. Prove it

Measure again the same way. Look at every screen, light and dark, at 1440 and 390px wide, and click through the main flow. Then report:

1. The cause in one or two sentences, not a list of symptoms.
2. A table: what you measured, before, now.
3. What you changed in the app, and separately what you changed in Omakase.
4. What you need the user to decide (typography and icons), with your pick.
5. What you did not check.
