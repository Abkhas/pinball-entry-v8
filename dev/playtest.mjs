// Playtest the live game in desktop Chrome: launch, skill shot, flipper
// snap, bumpers, ramp, lock, multiball, game over, 0 page errors.
// Drives the real game with keyboard events and reads its state back.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const server = spawn('node', ['serve.ts', '--port', '8134'], { cwd: repo, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 1500));

const errors = [];
const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`,
});
const page = await browser.newPage({ viewport: { width: 800, height: 1200 } });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

const state = () => page.evaluate(() => {
  const g = window.__game;
  return g ? { state: g.state, score: g.score, ball: g.ballNumber, ballsLeft: g.ballsRemaining,
    alive: g.balls.filter((b) => b.alive).length,
    ball0: g.balls[0] ? { x: Math.round(g.balls[0].x), y: Math.round(g.balls[0].y), vx: Math.round(g.balls[0].vx), vy: Math.round(g.balls[0].vy) } : null,
    heat: Math.round(g.ladder.heat), molds: g.ladder.molds, mult: g.ladder.multiplier } : null;
});

await page.goto('http://localhost:8134/', { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
console.log('attract:', JSON.stringify(await state()));
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
console.log('started:', JSON.stringify(await state()));
// Charge the plunger to full power and release for a tier-3 skill shot.
await page.keyboard.down('Space');
await page.waitForTimeout(750);
await page.keyboard.up('Space');
await page.waitForTimeout(1200);
console.log('after launch:', JSON.stringify(await state()));
// Flip both flippers repeatedly to keep the ball alive and hit things.
// If the ball falls back into the lane, re-launch it at full power.
for (let i = 0; i < 40; i++) {
  const s = await state();
  if (s && s.ball0 && s.ball0.x > 720 && s.ball0.y > 1000) {
    await page.keyboard.down('Space');
    await page.waitForTimeout(750);
    await page.keyboard.up('Space');
    await page.waitForTimeout(600);
    console.log(`re-launch ${i}:`, JSON.stringify(await state()));
    continue;
  }
  await page.keyboard.down('KeyZ');
  await page.waitForTimeout(110);
  await page.keyboard.up('KeyZ');
  await page.keyboard.down('Slash');
  await page.waitForTimeout(110);
  await page.keyboard.up('Slash');
  await page.waitForTimeout(450);
  if (i % 8 === 7) console.log(`t+${i}:`, JSON.stringify(await state()));
}
await page.screenshot({ path: join(repo, 'dev', 'playtest.jpg'), type: 'jpeg', quality: 80 });
// Nudge once, then let the ball drain to check ball save / next ball.
await page.keyboard.press('KeyA');
await page.waitForTimeout(4000);
console.log('late:', JSON.stringify(await state()));
await page.screenshot({ path: join(repo, 'dev', 'playtest-late.jpg'), type: 'jpeg', quality: 80 });
await browser.close();
server.kill();
console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors');
