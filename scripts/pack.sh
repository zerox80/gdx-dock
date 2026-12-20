#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/sources.sh
extra_sources=()
for source in "${source_dirs[@]}" LICENSE; do
    extra_sources+=("--extra-source=$source")
done
mkdir -p dist
gnome-extensions pack --force --out-dir=dist "${extra_sources[@]}" --podir=po
