// Step 2 of build.sh: renders every Play Store graphic from store.html with headless Chromium.
//   node render.js                 -> icon, feature graphic and all screenshots, every locale
//   node render.js --only 04-detail  -> just that screenshot (all sizes, all locales)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..', '..');

(async () => {
  const onlyAt = process.argv.indexOf('--only');
  const only = onlyAt > 0 ? process.argv[onlyAt + 1] : null;
  const browser = await chromium.launch();

  async function shoot(kind, locale, index, width, height, scale, file) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    page.on('pageerror', (e) => { console.error('PAGEERR', e.message); process.exit(1); });
    await page.goto('file://' + path.join(__dirname, 'store.html'));
    await page.evaluate(([k, l, i]) => window.renderAsset(k, l, i), [kind, locale, index]);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => Promise.all([...document.images].map((img) => img.decode().catch(() => {}))));
    await page.waitForTimeout(150);
    await page.screenshot({ path: file, clip: { x: 0, y: 0, width, height } });
    await page.close();
    console.log('Wrote', path.relative(ROOT, file));
  }

  const probe = await browser.newPage();
  await probe.goto('file://' + path.join(__dirname, 'store.html'));
  const { keys, locales } = await probe.evaluate(() => ({ keys: window.SHOT_KEYS, locales: window.LOCALES }));
  await probe.close();

  if (!only) {
    await shoot('icon', 'en-US', 0, 512, 512, 1, path.join(ROOT, 'graphics', 'icon-512.png'));
    for (const locale of locales) {
      await shoot('feature', locale, 0, 1024, 500, 1, path.join(ROOT, 'graphics', locale, 'feature-graphic-1024x500.png'));
    }
  }
  for (const locale of locales) {
    for (let i = 0; i < keys.length; i++) {
      if (only && keys[i] !== only) continue;
      const name = `${keys[i]}.png`;
      const dir = path.join(ROOT, 'screenshots', locale);
      await shoot('phone', locale, i, 1080, 1920, 1, path.join(dir, 'phone', name));
      await shoot('tablet', locale, i, 1920, 1080, 1, path.join(dir, 'sevenInchTablet', name));
      await shoot('tablet', locale, i, 1920, 1080, 4 / 3, path.join(dir, 'tenInchTablet', name));
    }
  }
  await browser.close();
})();
