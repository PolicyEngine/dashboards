#!/usr/bin/env bash
# Makes sure that a branch changes only one dashboard: check-scope.sh <name>
# Allowed: apps/<name>/, bun.lock, and package.json for a new library. Looks at commits, staged, unstaged and new files.
set -euo pipefail
name="${1:?Usage: check-scope.sh <name>}"
[[ "$name" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]] || { echo "Not a dashboard name: $name" >&2; exit 2; }
cd "$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --show-toplevel)"

branch="$(git symbolic-ref --short -q HEAD)" || { echo "No branch is checked out." >&2; exit 1; }
[ "$branch" != main ] || { echo "This is main. Work on a branch: git switch -c add-$name" >&2; exit 1; }
base="$(git merge-base origin/main HEAD)"

list="$(mktemp)"
trap 'rm -f "$list"' EXIT
git diff --no-renames --name-only -z "$base" HEAD > "$list"
git diff --no-renames --name-only -z --cached >> "$list"
git diff --no-renames --name-only -z >> "$list"
git ls-files --others --exclude-standard -z >> "$list"

bad=0
while IFS= read -r -d '' file; do
  case "$file" in
    "apps/$name/"*|bun.lock|package.json) ;;
    *) echo "Outside apps/$name: $file" >&2; bad=1 ;;
  esac
done < "$list"
[ "$bad" = 0 ] && echo "Only apps/$name changes on the branch $branch."
exit "$bad"
