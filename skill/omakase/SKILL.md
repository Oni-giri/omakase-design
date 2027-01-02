---
name: omakase
description: Use for any web UI work in this project (new pages, components, restyling, reviewing or auditing UI). Installs the Omakase design system (one set of parts, four styles, light and dark) from github.com/Oni-giri/omakase-design and follows its rules.
---

# Omakase

This project's UI follows the Omakase design system. The design decisions are made; your job is to apply them.

## 1. Make sure it is installed

Look for an `omakase/` folder (usually `src/omakase/` or `./omakase/`) with `AGENTS.md` and `VERSION`.

- **Missing:** run `bash <this skill's folder>/install.sh` from the project root. Pass a folder as the first argument to choose where it goes. The folder is for Omakase alone, such as `app/omakase`; the script refuses one that holds other files.
- **There, and the version starts with 0:** keep it. Follow the `AGENTS.md` in that folder, not this skill's rules. Move it to 1.0 only if the person asks for that, with `docs/upgrade-1.0.md` from the repo.
- **There, and the person wants an update:** see "Updating".
- **No network or git:** say so, and ask the person to run the script or add the folder by hand.

## 2. Set it up and build

Follow `omakase/AGENTS.md`: section 1 to set it up, section 2 to build a screen, section 3 for the rules. Read a part's page in `omakase/docs/components/` before you use the part, and copy its markup.

## 3. Before you finish

Do section 5 of `omakase/AGENTS.md`. In your summary, list any rule a request made you break.

## Updating

1. Note the first word of `omakase/VERSION`.
2. Run `bash <this skill's folder>/install.sh` with the same target folder.
3. In `omakase/CHANGELOG.md`, apply the **Upgrade steps** of every newer version to the app, oldest first.
4. Run `node omakase/scripts/check.mjs src`, fix what it finds, and look at the app in light and dark.
5. Tell the person which version it was and is, what changes for them, and anything you skipped.
