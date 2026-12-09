// Interactive driver used to capture the app's real screens for the launch video. It keeps the web app open in
// headless Chromium (a phone viewport) and takes commands over HTTP on 127.0.0.1:7788, e.g.
//   curl -s localhost:7788 -d '{"tap":[206,360],"wait":1500,"shot":"en-inperson"}'
// Commands run in order: tap [x,y], type text, wheel dy, wait ms, eval "js", shot name, goto url, scroll [dy, frames, name]
// (wheel in small steps and save one frame per step), quit.
//
//   PLAYWRIGHT=…/node_modules/playwright node docs/brag/driver.mjs [en-US|pt-PT] [light|dark] [412x892x2.5]
// GAMEBOX_URL picks the build (default: the live web app). Compose draws into a <canvas>, so taps are coordinates.
// Math.random is seeded, so "Surprise me" picks the same game on every run and in both languages.
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
// PLAYWRIGHT points at any installed copy of the playwright package (default: the global one).
const { chromium } = require(process.env.PLAYWRIGHT ?? `${execSync('npm root -g').toString().trim()}/playwright`);

const APP = process.env.GAMEBOX_URL ?? 'https://gamebox.pedrovicente.pt/';
const OUT = new URL('./work/shots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const locale = process.argv[2] ?? 'en-US';
const colorScheme = process.argv[3] ?? 'light';
const [w, h, scale] = (process.argv[4] ?? '412x892x2.5').split('x').map(Number);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, locale, colorScheme });
await context.addInitScript(() => {
  let s = 20261209;
  Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
});
const page = await context.newPage();
page.on('pageerror', (e) => console.error('pageerror:', e.message));
await page.goto(APP, { waitUntil: 'load' });

createServer(async (req, res) => {
  let body = '';
  for await (const c of req) body += c;
  const out = [];
  try {
    for (const [cmd, arg] of Object.entries(JSON.parse(body || '{}'))) {
      // After a tap the pointer moves off the page, so no hover highlight shows in the next shot.
      if (cmd === 'tap') { await page.mouse.click(arg[0], arg[1]); await page.mouse.move(-10, -10); }
      else if (cmd === 'wheel') { await page.mouse.move(w / 2, h / 2); for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, arg / 6); await page.waitForTimeout(50); } await page.mouse.move(-10, -10); }
      else if (cmd === 'scroll') {
        const [dy, frames, name] = arg;
        await page.mouse.move(w / 2, h / 2);
        for (let i = 0; i < frames; i++) {
          // Wheel events land where the pointer is, so bring it back before each step and park it after.
          if (i > 0) { await page.mouse.move(w / 2, h / 2); await page.mouse.wheel(0, dy / (frames - 1)); await page.mouse.move(-10, -10); }
          await page.waitForTimeout(350);
          await page.screenshot({ path: `${OUT}${name}-${String(i).padStart(2, '0')}.png` });
        }
        out.push(`${frames} frames`);
      }
      else if (cmd === 'type') await page.keyboard.type(arg, { delay: 60 });
      else if (cmd === 'wait') await page.waitForTimeout(arg);
      else if (cmd === 'eval') out.push(await page.evaluate(arg));
      else if (cmd === 'goto') await page.goto(arg || APP, { waitUntil: 'load' });
      else if (cmd === 'shot') { await page.screenshot({ path: `${OUT}${arg}.png` }); out.push(`${OUT}${arg}.png`); }
      else if (cmd === 'quit') { res.end('bye'); await browser.close(); process.exit(0); }
    }
    res.end(JSON.stringify(out));
  } catch (e) { res.end(`ERR ${e.message}`); }
}).listen(7788, '127.0.0.1', () => console.log(`driver ready on 7788 (${locale}, ${colorScheme}, ${APP})`));
