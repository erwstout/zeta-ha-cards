#!/usr/bin/env bash
# Fails unless the build is what HACS installs: one valid file, named like the
# repository, that knows its version and carries the licenses of what is in it.
# Usage: check-build.sh <version>
set -euo pipefail
file=dist/zeta-ha-cards.js
[ "$(ls dist)" = "$(basename "$file")" ] || { echo "::error::dist must hold only $(basename "$file"), not: $(ls -m dist)"; exit 1; }
node --check "$file"
# Up to the closing quote, so 0.1.0 doesn't match 0.1.0-rc.3.
grep -qE "ZETA cards ${1//./\\.}[\"'\`]" "$file" || { echo "::error::$file was not built as $1."; exit 1; }
grep -q "Copyright (c) .* Google LLC" "$file" || { echo "::error::$file has no license notice for Lit."; exit 1; }
grep -q "Bricolage Grotesque Project Authors" "$file" || { echo "::error::$file has no license notice for its font."; exit 1; }
echo "$file is $1 ($(wc -c < "$file") bytes)."
