#!/usr/bin/env node
// Drives the web build in headless Chromium and screenshots the main screens, for checking UI
// changes when no emulator/simulator is available (cloud agents). See
// .claude/skills/check-web-ui/SKILL.md.
//
//   ./gradlew :webApp:wasmJsBrowserDistribution
//   (cd webApp/build/dist/wasmJs/productionExecutable && python3 -m http.server 8765) &
//   node scripts/web-screenshots.js <out-dir> [width] [height] [light|dark] [en-US|pt-PT]
//
// Compose draws into a <canvas>, so there is no DOM to query: taps are proportional coordinates
// on the default layout. Adjust them if a screen's layout changes.
const { chromium } = require('playwright');

(async () => {
  const [out = 'screenshots', W = '412', H = '860', scheme = 'light', locale = 'en-US'] = process.argv.slice(2);
  const w = Number(W);
  const h = Number(H);
  const wide = w > h;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, locale, colorScheme: scheme })).newPage();
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  const name = (n) => `${out}/${scheme}-${locale}-${w}x${h}-${n}.png`;
  const shot = async (n, wait = 1800) => {
    await page.waitForTimeout(wait);
    await page.screenshot({ path: name(n) });
    console.log('wrote', name(n));
  };
  await page.goto('http://localhost:8765/', { waitUntil: 'load' });
  await shot('1-home', 6000);
  await page.mouse.click(wide ? w * 0.25 : w * 0.5, wide ? h * 0.6 : h * 0.4); // In person card
  await shot('2-inperson');
  await page.mouse.click(w * 0.27, h * 0.52); // first category
  await shot('3-category');
  await page.mouse.click(w * 0.5, h * 0.75); // first game
  await shot('4-detail');
  await page.goto('http://localhost:8765/', { waitUntil: 'load' });
  await page.waitForTimeout(6000);
  await page.mouse.click(wide ? w * 0.75 : w * 0.5, wide ? h * 0.6 : h * 0.8); // Digital card
  await shot('5-digital');
  await page.mouse.click(wide ? w * 0.25 : w * 0.5, h * 0.6); // first game -> player
  await shot('6-player', 5000);
  await page.goto('http://localhost:8765/', { waitUntil: 'load' });
  await page.waitForTimeout(6000);
  // Settings gear: top-right of the home header (content is centred, max 1100dp wide).
  await page.mouse.click((w + Math.min(w, 1100)) / 2 - 42, 34);
  await shot('7-settings');
  await browser.close();
})();
