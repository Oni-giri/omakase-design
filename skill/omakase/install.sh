#!/usr/bin/env bash
# Installs the Omakase design system into the current project.
# Usage: bash install.sh [target-dir]     default target: src/omakase if ./src exists, else ./omakase
# Installs the latest release from 1.0 on. Pin one with OMAKASE_REF=1.0.0, or name a branch for unreleased work.
# Releases from 1.0 on are tagged without a leading v. Older copies of this script look for v tags only, so an app on 0.x
# never moves to 1.0 by itself: 1.0 is another design, with other markup.
# Re-running replaces the target folder, nothing else, and prints which entries of CHANGELOG.md to read.
set -euo pipefail

REPO="${OMAKASE_REPO:-https://github.com/Oni-giri/omakase-design}"
REF="${OMAKASE_REF:-}"
if [ -z "$REF" ]; then
  REF="$(git ls-remote --tags --refs "$REPO" | sed 's#.*refs/tags/##' | grep -E '^[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -1 || true)"
  if [ -z "$REF" ]; then REF="main"; echo "No release found, so this installs the newest work from main."; fi
fi
if [ $# -ge 1 ]; then TARGET="$1"; elif [ -d src ]; then TARGET="src/omakase"; else TARGET="omakase"; fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
git -c advice.detachedHead=false clone --quiet --depth 1 --branch "$REF" "$REPO" "$TMP/omakase"
SHA="$(git -C "$TMP/omakase" rev-parse --short HEAD)"

OLD=""
[ -f "$TARGET/VERSION" ] && OLD="$(head -1 "$TARGET/VERSION" | cut -d' ' -f1)"
case "$OLD" in ""|[0-9]*) ;; *) OLD="0.0.0" ;; esac   # installs from before versioning
NEW="$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$TMP/omakase/package.json" | head -1)"

case "$OLD" in
  0.*) if [ "${OMAKASE_MOVE:-}" != "yes" ]; then
    echo "This app uses Omakase $OLD. $NEW is another design with other markup, so moving needs work on every screen." >&2
    echo "Read docs/upgrade-1.0.md in the repo first. When the person agrees to move, run again with OMAKASE_MOVE=yes." >&2
    exit 1
  fi ;;
esac

rm -rf "$TARGET"
mkdir -p "$TARGET"
cp -R "$TMP/omakase/css" "$TMP/omakase/fonts" "$TMP/omakase/tokens" "$TMP/omakase/js" "$TMP/omakase/docs" "$TMP/omakase/examples" "$TARGET/"
rm -rf "$TARGET/docs/pictures"   # only for the readme
cp "$TMP/omakase/AGENTS.md" "$TMP/omakase/CHANGELOG.md" "$TARGET/"
mkdir -p "$TARGET/scripts" && cp "$TMP/omakase/scripts/check.mjs" "$TMP/omakase/scripts/known.json" "$TARGET/scripts/"

# React components, once the release has them and the project uses React.
STACK="html"
if [ -f package.json ] && grep -q '"react"' package.json; then
  STACK="react"
  if [ -d "$TMP/omakase/react" ]; then cp -R "$TMP/omakase/react" "$TARGET/react"; fi
fi
TW="none"
if [ -f package.json ] && grep -q '"tailwindcss"' package.json; then
  if grep -Eq '"tailwindcss": *"[\^~]?4' package.json; then TW="v4"; else TW="v3"; fi
fi

printf '%s (%s@%s, %s)\n' "$NEW" "$REPO" "$SHA" "$REF" > "$TARGET/VERSION"
if [ -n "$OLD" ] && [ "$OLD" != "$NEW" ]; then
  echo "Omakase updated from $OLD to $NEW in $TARGET (stack: $STACK, tailwind: $TW)"
  echo "Read $TARGET/CHANGELOG.md: every entry newer than $OLD, oldest first, and apply its Upgrade steps."
elif [ -n "$OLD" ]; then
  echo "Omakase $NEW reinstalled in $TARGET (already up to date)"
else
  echo "Omakase $NEW installed in $TARGET (stack: $STACK, tailwind: $TW)"
fi
echo "Next: wire it up as $TARGET/AGENTS.md section 1 says, then build, then: node $TARGET/scripts/check.mjs src"
