#!/usr/bin/env bash
# Checks that the release is out with its file. Safe to run again: if
# semantic-release tagged main and then GitHub's API failed, this finishes the
# release, with the notes from CHANGELOG.md.
# Usage: finish-github-release.sh <version>
# Needs: GH_TOKEN, dist/zeta-ha-cards.js
set -euo pipefail
version=$1
tag=v$version
file=dist/zeta-ha-cards.js

git fetch --tags --force origin
git rev-parse -q --verify "refs/tags/$tag" >/dev/null \
  || { echo "::error::No tag $tag: main moved after the file was built, so nothing was released. The next push to main will release."; exit 1; }

published=$(gh release view "$tag" --json isDraft,assets \
  --jq '(.isDraft | not) and any(.assets[]; .name == "zeta-ha-cards.js" and .state == "uploaded")' 2>/dev/null) || published=missing
if [ "$published" = missing ]; then
  # This version's section: from its heading to the next version's.
  notes=$(git show "$tag:CHANGELOG.md" | awk -v version="$version" '/^##? \[?[0-9]/ { on = index($0, "[" version "]") || index($0, " " version " ") } on')
  gh release create "$tag" "$file" --verify-tag --title "ZETA cards $version" --notes "$notes"
elif [ "$published" = false ]; then
  gh release upload "$tag" "$file" --clobber
  gh release edit "$tag" --draft=false --latest
fi
echo "$tag is out."
