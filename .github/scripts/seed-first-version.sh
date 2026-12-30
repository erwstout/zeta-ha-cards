#!/usr/bin/env bash
# Tags the first commit v0.0.0 when there is no version yet, so the first release
# is 0.1.0 and not 1.0.0.
# Usage: seed-first-version.sh
set -euo pipefail
[ -z "$(git tag --list 'v[0-9]*')" ] || exit 0
git tag v0.0.0 "$(git rev-list --max-parents=0 HEAD | tail -1)"
git push origin v0.0.0
