#!/usr/bin/env bash
# Build Nearest Time and copy it into one or more vaults, to try it in Obsidian.
#
#   tools/install.sh                     the repo's sample vault
#   tools/install.sh <vault> [<vault>…]  those vaults (their folder, the one with .obsidian in it)
#   tools/install.sh --no-build …        copy the last build without building again
#
# Then in Obsidian: Settings → Community plugins, switch Nearest Time off and on (or reload Obsidian).
# Builds between releases are X.Y.Z-beta.N, so each one shows What's new once.
set -euo pipefail
cd "$(dirname "$0")/.."

BUILD=1
VAULTS=()
for a in "$@"; do
  case "$a" in
    --no-build) BUILD=0 ;;
    -h | --help) awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 0 ;;
    *) VAULTS+=("$a") ;;
  esac
done
[ "${#VAULTS[@]}" -gt 0 ] || VAULTS=("sample vault")

ID=$(node -p "require('./src/manifest.json').id")
[ "$BUILD" = 0 ] || node tools/build.mjs
DIST="dist/$ID"
[ -f "$DIST/main.js" ] || { echo "No build in $DIST: run node tools/build.mjs" >&2; exit 1; }

for v in "${VAULTS[@]}"; do
  [ -d "$v/.obsidian" ] || { echo "Skipped $v: no .obsidian folder there (not a vault?)" >&2; continue; }
  mkdir -p "$v/.obsidian/plugins/$ID"
  cp "$DIST/main.js" "$DIST/styles.css" "$DIST/manifest.json" "$v/.obsidian/plugins/$ID/"
  echo "copied $(node -p "require('./$DIST/manifest.json').version") to $v/.obsidian/plugins/$ID"
done
