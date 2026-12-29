#!/usr/bin/env bash
# Fails unless the build is what HACS installs: one valid file, named like the
# repository, that knows its version.
# Usage: check-build.sh <version>
set -euo pipefail
file=dist/zeta-ha-cards.js
[ "$(ls dist)" = "$(basename "$file")" ] || { echo "::error::dist must hold only $(basename "$file"), not: $(ls -m dist)"; exit 1; }
node --check "$file"
grep -qF "ZETA cards $1" "$file" || grep -qF "\"$1\"" "$file" || { echo "::error::$file was not built as $1."; exit 1; }
echo "$file is $1 ($(wc -c < "$file") bytes)."
