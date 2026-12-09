// Probe: launch once at full power and log the ball every 100ms.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const server = spawn('node', ['serve.ts', '--port', '8135'], { cwd: repo, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 1500));
const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`,
});
const page = await browser.newPage({ viewport: { width: 800, height: 1200 } });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto('http://localhost:8135/', { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.keyboard.press('Enter');
await page.waitForTimeout(200);
await page.keyboard.down('Space');
await page.waitForTimeout(750);
await page.keyboard.up('Space');
for (let i = 0; i < 30; i++) {
  await page.waitForTimeout(100);
  const s = await page.evaluate(() => {
    const g = window.__game;
    const b = g.balls[0];
    return { x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy), score: g.score, heat: Math.round(g.ladder.heat) };
  });
  console.log(i, JSON.stringify(s));
}
await browser.close();
server.kill();
