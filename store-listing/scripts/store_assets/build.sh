#!/usr/bin/env bash
# Rebuilds every Play Store graphic under store-listing/graphics/ and store-listing/screenshots/.
#   1. builds the wasm web app (the same shared Compose UI as Android) and serves it,
#   2. capture.js screenshots the real app screens (EN + PT, light + dark),
#   3. render.js frames them with the headlines from store.html.
# Needs: the Gradle build (see AGENTS.md), Node + Playwright with Chromium, Python 3 + Pillow.
#   store-listing/scripts/store_assets/build.sh                 # everything
#   store-listing/scripts/store_assets/build.sh --skip-capture  # re-frame the existing raw/ captures
#   store-listing/scripts/store_assets/build.sh --only 04-detail
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$here/../../.." && pwd)"
export NODE_PATH="${NODE_PATH:-$(npm root -g)}"

skip_capture=false
args=()
for a in "$@"; do
    if [ "$a" = "--skip-capture" ]; then skip_capture=true; else args+=("$a"); fi
done

if [ "$skip_capture" = false ]; then
    (cd "$repo" && ./gradlew :webApp:wasmJsBrowserDistribution -q)
    dist="$repo/webApp/build/dist/wasmJs/productionExecutable"
    python3 -m http.server 8765 --directory "$dist" >/dev/null 2>&1 &
    server=$!
    trap 'kill $server 2>/dev/null || true' EXIT
    sleep 1
    node "$here/capture.js"
fi

node "$here/render.js" "${args[@]+"${args[@]}"}"

# Play wants a 32-bit PNG (with alpha) for the hi-res icon, and 24-bit PNGs without alpha for
# screenshots and the feature graphic.
python3 - "$here/../.." <<'PY'
import pathlib, sys
from PIL import Image
root = pathlib.Path(sys.argv[1])
icon = root / "graphics" / "icon-512.png"
Image.open(icon).convert("RGBA").save(icon)
for p in list(root.glob("screenshots/**/*.png")) + list(root.glob("graphics/*/feature-graphic-*.png")):
    Image.open(p).convert("RGB").save(p)
PY
