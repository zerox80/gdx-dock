#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/sources.sh
shopt -s globstar nullglob
files=(extension.js prefs.js)
for dir in "${source_dirs[@]}" tests; do
    files+=("$dir"/**/*.js)
done
for file in "${files[@]}"; do
    node --check "$file"
done
# Keep JavaScript readable side by side in reviews.
if long_lines=$(grep -nE '^.{121,}$' "${files[@]}"); then
    printf '%s\n' "$long_lines" 'JavaScript lines must not exceed 120 characters.' >&2
    exit 1
fi
glib-compile-schemas --strict --dry-run schemas
node --test tests/unit/*.test.js

python3 tests/portability.py
