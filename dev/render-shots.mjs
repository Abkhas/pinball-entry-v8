// Render the four staged screenshots from the LIVE game (Playwright
// Chromium), never static substitutes. Reads shots.json, serves game/ with
// the kit's serve.ts, screenshots each staged state at 800x1200.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const shots = JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));
mkdirSync(join(repo, 'screenshots'), { recursive: true });

const server = spawn('node', ['serve.ts', '--port', '8133'], { cwd: repo, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 1500));

const errors = [];
const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`,
});
const page = await browser.newPage({ viewport: { width: 800, height: 1200 } });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

for (const shot of shots) {
  await page.goto(`http://localhost:8133/${shot.query}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(repo, 'screenshots', shot.name), type: 'jpeg', quality: 82 });
  console.log('shot', shot.name);
}
await browser.close();
server.kill();
console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors');
