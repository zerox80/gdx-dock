#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/sources.sh
shopt -s nullglob
case "${1:-update}" in
    update)
        mkdir -p po
        version=$(python3 -c 'import json; print(json.load(open("package.json"))["version"])')
        sources=()
        for dir in "${source_dirs[@]}"; do
            sources+=("$dir"/*.js)
        done
        xgettext --language=JavaScript --from-code=UTF-8 --keyword=_ \
            --add-comments=Translators: \
            --package-name='GDX Dock' --package-version="$version" \
            --copyright-holder='GDX Dock contributors' \
            --msgid-bugs-address='https://github.com/zerox80/gdx-dock/issues' \
            --output=po/gdx-dock.pot "${sources[@]}"
        for catalog in po/*.po; do
            msgmerge --update --backup=none "$catalog" po/gdx-dock.pot
        done
        ;;
    compile)
        for catalog in po/*.po; do
            language=${catalog##*/}
            language=${language%.po}
            mkdir -p "locale/$language/LC_MESSAGES"
            msgfmt --check --check-format "$catalog" -o "locale/$language/LC_MESSAGES/gdx-dock.mo"
        done
        ;;
    *) printf '%s\n' 'Usage: bash scripts/translations.sh [update|compile]' >&2; exit 2 ;;
esac
