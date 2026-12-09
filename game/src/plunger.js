// Plunger + skill shot. One job: the launch lane — charge, release, and
// the tiered skill-shot payoff. The launch is a felt moment, not a teleport.
import { PLUNGER } from './table.js';

export class Plunger {
  constructor() {
    this.power = 0;        // 0..1 while charging
    this.charging = false;
    this.chargeDir = 1;
    this.launched = false;
    this.skillShotAt = 0;
  }

  reset() {
    this.power = 0; this.charging = false; this.launched = false;
  }

  // Hold to charge: the spring compresses and the power climbs to full
  // and stays there while held — a clean, hittable full-power launch.
  startCharge() { this.charging = true; }
  update(dt) {
    if (!this.charging) return;
    this.power = Math.min(1, this.power + dt * 1.6);
  }

  // Release: returns the launch speed and the skill-shot tier.
  // Tier 3 (full power) reaches the top lane: 25,000. Tier 2: 10,000.
  // Tier 1 (weak): 5,000 — a soft launch still scores something.
  // The tier is paid when the ball's climb is measured (game.js), not here.
  release(ball) {
    this.charging = false;
    const p = this.power;
    this.power = 0;
    this.launched = true;
    ball.x = PLUNGER.x;
    ball.y = PLUNGER.restY;
    ball.vx = 0;
    ball.vy = -(600 + p * 1500);
    const tier = p >= 0.85 ? 3 : p >= 0.45 ? 2 : 1;
    this.skillShotAt = Date.now();
    return { tier, score: 0, speed: -ball.vy };
  }

  // Draw the spring + power gauge in the lane.
  draw(ctx, ballInLane) {
    const x = PLUNGER.x;
    // Lane floor and spring.
    ctx.strokeStyle = '#4a3421';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(PLUNGER.laneX0, PLUNGER.topY); ctx.lineTo(PLUNGER.laneX0, 1188); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(PLUNGER.laneX1, PLUNGER.topY); ctx.lineTo(PLUNGER.laneX1, 1188); ctx.stroke();
    // Spring zigzag, compressed by the charge.
    const springTop = 1130 - this.power * 46;
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 3;
    ctx.beginPath();
    let sx = x;
    ctx.moveTo(sx, 1180);
    for (let y = 1180; y > springTop; y -= 12) {
      sx = x + (sx === x ? -9 : 9);
      ctx.lineTo(sx, y - 6);
    }
    ctx.lineTo(x, springTop);
    ctx.stroke();
    // Power gauge beside the lane, on the playfield edge so its tier
    // labels are never clipped by the frame edge.
    const gy = 1000;
    const gx = 698;
    ctx.fillStyle = '#1a120c';
    ctx.fillRect(gx, gy, 10, 140);
    const fillH = 140 * this.power;
    const gg = ctx.createLinearGradient(0, gy + 140, 0, gy);
    gg.addColorStop(0, '#c9702e');
    gg.addColorStop(0.7, '#ffb347');
    gg.addColorStop(1, '#fff3c4');
    ctx.fillStyle = gg;
    ctx.fillRect(gx, gy + 140 - fillH, 10, fillH);
    // Skill-shot tier marks on the gauge.
    ctx.fillStyle = '#8a6a4a';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('25K', gx - 4, gy + 12);
    ctx.fillText('10K', gx - 4, gy + 82);
    ctx.fillText('5K', gx - 4, gy + 132);
    if (ballInLane) {
      ctx.font = 'bold 13px sans-serif';
      ctx.fillStyle = '#ffe9a8';
      ctx.textAlign = 'center';
      ctx.fillText('SKILL SHOT', x, 240);
    }
  }
}
