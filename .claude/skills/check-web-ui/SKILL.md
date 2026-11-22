---
name: check-web-ui
description: Build the wasm web app, serve it locally and screenshot the main screens with Playwright (light/dark, EN/PT, phone/desktop) to visually check a UI change when no Android emulator or iOS simulator is available. Use after changing any composable, theme, string or navigation.
---

# Check the UI through the web build

Compose Multiplatform draws the same shared UI on every platform. In a cloud container without an emulator or simulator, the web build is the way to *see* a change.

1. Build and serve:
   ```bash
   ./gradlew :webApp:wasmJsBrowserDistribution
   (cd webApp/build/dist/wasmJs/productionExecutable && python3 -m http.server 8765 >/dev/null 2>&1 &)
   ```
2. Screenshot the flows. Playwright and Chromium are preinstalled in Claude Code cloud containers; don't run `playwright install`.
   ```bash
   OUT=$(mktemp -d)
   NODE_PATH=$(npm root -g) node scripts/web-screenshots.js "$OUT" 412 860 light en-US
   NODE_PATH=$(npm root -g) node scripts/web-screenshots.js "$OUT" 412 860 dark pt-PT
   NODE_PATH=$(npm root -g) node scripts/web-screenshots.js "$OUT" 1280 800 light en-US
   ```
   The script clicks proportional coordinates, because Compose renders into a canvas with no DOM to query. If a layout change moves the cards, adjust the coordinates in `scripts/web-screenshots.js`.
3. Open the PNGs, compare light and dark, EN and PT, and phone and desktop. Check:
   - text is translated (no English on PT screens)
   - no literal `\'` or `%1$d`
   - contrast in dark mode
   - nothing hidden under the status bar or bottom bar
4. Changed screens? Replace the matching files in `docs/screenshots/` and mention them in the PR.

Limits: this doesn't cover Android/iOS-only code (`core/webview` android/ios actuals, `ImmersiveSystemBars`, `MainActivity`, the Swift entry). State that in the PR's "Not run, and why".
