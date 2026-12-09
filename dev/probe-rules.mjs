// Rule-path probe: exercise the paths blind play never reaches — mold
// lock, MASTERWORK multiball, jackpot, drain + SECOND POUR save, tilt,
// game over. Drives the live game object, asserts each rule fires.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const server = spawn('node', ['serve.ts', '--port', '8136'], { cwd: repo, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 1500));
const errors = [];
const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`,
});
const page = await browser.newPage({ viewport: { width: 800, height: 1200 } });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${detail}`);
};
const evalJs = (fn) => page.evaluate(fn);

await page.goto('http://localhost:8136/', { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.keyboard.press('Enter');
await page.waitForTimeout(300);

// 1. Mold lock: full heat + slow ball in the furnace mouth locks a mold.
await evalJs(() => {
  const g = window.__game;
  g.ladder.heat = 100; g.ladder.moldReady = true;
  const b = g.balls[0];
  b.x = 370; b.y = 190; b.vx = 0; b.vy = 0;
});
await page.waitForTimeout(700);
check('mold lock 1/3', await evalJs(() => window.__game.ladder.molds === 1), await evalJs(() => `molds=${window.__game.ladder.molds} score=${window.__game.score}`));

// 2. Second + third locks open MASTERWORK multiball (3 balls, jackpot lit).
await evalJs(() => {
  const g = window.__game;
  g.ladder.heat = 100; g.ladder.moldReady = true;
  const b = g.balls[0];
  b.x = 370; b.y = 190; b.vx = 0; b.vy = 0;
});
await page.waitForTimeout(700);
check('mold lock 2/3', await evalJs(() => window.__game.ladder.molds === 2));
await evalJs(() => {
  const g = window.__game;
  g.ladder.heat = 100; g.ladder.moldReady = true;
  const b = g.balls[0];
  b.x = 370; b.y = 190; b.vx = 0; b.vy = 0;
});
await page.waitForTimeout(700);
check('MASTERWORK multiball', await evalJs(() => {
  const g = window.__game;
  return g.ladder.multiball && g.ladder.jackpotLit && g.balls.filter((b) => b.alive).length === 3;
}), await evalJs(() => `multiball=${window.__game.ladder.multiball} jackpot=${window.__game.ladder.jackpotLit} alive=${window.__game.balls.filter((b) => b.alive).length}`));

// 3. Jackpot: a CRUCIBLE ride while jackpot is lit pays the jackpot.
const before = await evalJs(() => window.__game.score);
await evalJs(() => {
  const g = window.__game;
  const b = g.balls.find((x) => x.alive);
  b.x = 150; b.y = 700; b.vx = 0; b.vy = -400;
  g.ramps.ride = { path: null, t: 0, kind: 'crucible', speed: 600 };
  // Drive the ride to completion through the real update path.
  g.ramps.ride.path = [{ x: 150, y: 700 }, { x: 370, y: 212 }];
});
await page.waitForTimeout(1500);
const after = await evalJs(() => window.__game.score);
check('jackpot pays on CRUCIBLE', after - before >= 50000, `+${after - before}`);
check('jackpot relights heat ladder', await evalJs(() => window.__game.ladder.heat >= 50), await evalJs(() => `heat=${Math.round(window.__game.ladder.heat)}`));

// 4. Drain with SECOND POUR active re-serves the same ball.
await evalJs(() => {
  const g = window.__game;
  g.save.arm();
  const b = g.balls.find((x) => x.alive) || g.balls[0];
  b.alive = true; b.x = 370; b.y = 1170; b.vx = 0; b.vy = 100;
});
await page.waitForTimeout(500);
check('SECOND POUR saves the drain', await evalJs(() => {
  const g = window.__game;
  return g.ballsRemaining === 3 && g.balls.some((b) => b.alive && b.x > 720);
}), await evalJs(() => `ballsLeft=${window.__game.ballsRemaining} savesUsed=${window.__game.save.savesUsed}`));

// 5. Drain with the save expired costs a ball.
await evalJs(() => {
  const g = window.__game;
  g.save.active = false; g.save.remaining = 0;
  const b = g.balls.find((x) => x.alive) || g.balls[0];
  b.alive = true; b.x = 370; b.y = 1170; b.vx = 0; b.vy = 100;
});
await page.waitForTimeout(500);
check('drain without save costs a ball', await evalJs(() => window.__game.ballsRemaining === 2), await evalJs(() => `ballsLeft=${window.__game.ballsRemaining} ball=${window.__game.ballNumber}`));

// 6. Three quick nudges tilt the table and kill the flippers.
await page.keyboard.press('KeyA');
await page.waitForTimeout(150);
await page.keyboard.press('KeyA');
await page.waitForTimeout(150);
await page.keyboard.press('KeyA');
await page.waitForTimeout(300);
check('SLAG tilt on 3rd nudge', await evalJs(() => window.__game.slag.tilted === true));
await evalJs(() => { window.__game.setFlipper('left', true); });
await page.waitForTimeout(200);
check('flippers dead while tilted', await evalJs(() => window.__game.flipperL.pressed === false));

// 7. Game over: drain the last ball, state flips, restart works.
await evalJs(() => {
  const g = window.__game;
  g.slag.tilted = false;
  g.ballsRemaining = 1;
  g.save.active = false;
  for (const b of g.balls) b.alive = false;
  const b = g.balls[0];
  b.alive = true; b.x = 370; b.y = 1170; b.vx = 0; b.vy = 100;
});
await page.waitForTimeout(500);
check('game over on last drain', await evalJs(() => window.__game.state === 'gameover'));
await page.keyboard.press('KeyR');
await page.waitForTimeout(300);
check('restart from game over', await evalJs(() => window.__game.state === 'playing' && window.__game.score === 0));

await page.screenshot({ path: join(repo, 'dev', 'probe-rules.jpg'), type: 'jpeg', quality: 80 });
await browser.close();
server.kill();
console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors');
console.log(`rules probe: ${results.filter((r) => r.ok).length}/${results.length} PASS`);
