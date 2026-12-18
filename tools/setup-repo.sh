#!/usr/bin/env bash
# Set up the git repository and GitHub for Nearest Time. Run once, in WSL, from anywhere in the repo:
#
#   tools/setup-repo.sh [--dry-run] [--private]
#
#   1. checks: git, node and the GitHub CLI (gh, signed in); the unit tests, the build and tools/check.mjs
#   2. git init with main, LF line endings, you as the author (Kevin Mulholland <kevin@27escape.com>)
#   3. the build copied into the sample vault, MAP.md made, and the first commit on main
#   4. the claudeai branch (where AI agents commit), checked out at the end
#   5. the GitHub repository 27escape/nearest-time-obsidian (public unless --private), pushed
#   6. main protected on GitHub: no force pushes, no deleting; you can still push to it (tools/release.sh
#      fast-forwards main), and nobody else has write access
#
# Safe to run again: steps already done are skipped. Commits carry no Claude attribution lines.
set -euo pipefail
cd "$(dirname "$0")/.."

OWNER=27escape
NAME_REPO=nearest-time-obsidian
REPO="$OWNER/$NAME_REPO"
AUTHOR_NAME='Kevin Mulholland'
AUTHOR_EMAIL='kevin@27escape.com'
DESCRIPTION='Obsidian plugin: insert the current time rounded to the nearest 5, 10, 15, 30 or 60 minutes (or down or up), with your own format.'
DRY=0
VIS=--public
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=1 ;;
    --private) VIS=--private ;;
    -h | --help) awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 0 ;;
    *) echo "Unknown option: $a (see --help)" >&2; exit 2 ;;
  esac
done

say() { printf '\n== %s\n' "$*"; }
fail() { printf '\nStopped: %s\n' "$*" >&2; exit 1; }
run() {
  if [ "$DRY" = 1 ]; then printf '   would run: %s\n' "$*"; else printf '   + %s\n' "$*"; "$@" || fail "this step failed: $*"; fi
}

# ---- 1. checks
say "Checks"
command -v git >/dev/null || fail "git is not installed"
command -v node >/dev/null || fail "node is not installed (Node 18 or later)"
command -v gh >/dev/null || fail "the GitHub CLI (gh) is not installed"
gh auth status >/dev/null 2>&1 || fail "gh is not signed in: run gh auth login"
node --test test/*.test.mjs >/dev/null 2>&1 || fail "the unit tests fail: node --test test/*.test.mjs"
echo "   unit tests pass"
node tools/build.mjs | sed 's/^/   /'
node tools/check.mjs dist | tail -1 | sed 's/^/   /'
node tools/map.mjs >/dev/null
# the release workflow: delivered as tools/release.yml, moved into place by hand (once)
[ -f .github/workflows/release.yml ] || fail "no .github/workflows/release.yml: move it into place first with
     mkdir -p .github/workflows && mv tools/release.yml .github/workflows/release.yml"
[ ! -f tools/release.yml ] || fail "tools/release.yml is still there: .github/workflows/release.yml is the one GitHub runs, so delete tools/release.yml"
echo "   release workflow in place"

# ---- 2. git
say "Git"
if [ -d .git ]; then echo "   already a git repository"; else run git init -q -b main; fi
if [ "$DRY" = 0 ]; then
  git config user.name "$AUTHOR_NAME"
  git config user.email "$AUTHOR_EMAIL"
  git config core.autocrlf false
  git config core.fileMode false # OneDrive under /mnt/c can't keep the executable bit: git keeps it (below)
fi
echo "   author: $AUTHOR_NAME <$AUTHOR_EMAIL>"

# ---- 3. the first commit
say "First commit"
if [ "$DRY" = 0 ] && git rev-parse -q --verify HEAD >/dev/null; then
  echo "   main already has commits: $(git log --oneline -1)"
else
  # the first draft of the spec, replaced by docs/spec.md
  if [ -f SPEC.md ] && [ "$DRY" = 0 ]; then
    read -r -p "   SPEC.md (the first draft) is replaced by docs/spec.md. Delete it? [y/N] " r
    if [[ "$r" =~ ^[Yy] ]]; then rm SPEC.md && echo "   deleted SPEC.md"; else echo "   kept SPEC.md (it goes in the first commit)"; fi
  fi
  run tools/install.sh --no-build "sample vault"
  run git add -A
  # the scripts stay executable for anyone cloning, whatever the file system says
  run git update-index --add --chmod=+x tools/release.sh tools/setup-repo.sh tools/install.sh
  run git commit -q -m "Nearest Time: first version (0.1.0 to come)"
fi

# ---- 4. the claudeai branch
say "Branches"
if [ "$DRY" = 0 ] && git rev-parse -q --verify refs/heads/claudeai >/dev/null; then echo "   claudeai is there"; else run git branch claudeai main; fi

# ---- 5. GitHub
say "GitHub: $REPO"
if git remote get-url origin >/dev/null 2>&1; then
  echo "   origin: $(git remote get-url origin)"
elif gh repo view "$REPO" >/dev/null 2>&1; then
  echo "   $REPO already exists on GitHub: adding it as origin"
  run git remote add origin "https://github.com/$REPO.git"
else
  run gh repo create "$REPO" "$VIS" --description "$DESCRIPTION" --source . --remote origin
fi
run git push -u origin main claudeai
run gh repo edit "$REPO" --default-branch main --add-topic obsidian-plugin --add-topic obsidian-md

# ---- 6. protect main
say "Protecting main"
PROTECTION='{"required_status_checks":null,"enforce_admins":false,"required_pull_request_reviews":null,"restrictions":null,"allow_force_pushes":false,"allow_deletions":false}'
if [ "$DRY" = 1 ]; then
  echo "   would run: gh api -X PUT repos/$REPO/branches/main/protection (no force pushes, no deleting)"
else
  printf '%s' "$PROTECTION" | gh api -X PUT "repos/$REPO/branches/main/protection" --input - >/dev/null \
    && echo "   main: no force pushes, no deleting" \
    || echo "   couldn't protect main (a private repo on a free plan can't): set it on github.com under Settings → Branches"
fi

run git checkout -q claudeai
say "Done"
cat <<EOF
   On branch claudeai. Next:
     - try it:          tools/install.sh, then open "sample vault" in Obsidian
     - first release:   tools/release.sh 0.1.0 --dry-run, then tools/release.sh 0.1.0
     - after that:      submit to the community directory (see NEXT-STEPS.md)
EOF
