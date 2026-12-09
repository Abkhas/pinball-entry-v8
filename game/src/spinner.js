// BLOWER FAN: the physical spinner. One job: a forge blower wheel on a
// visible mount, with a shadow that grounds it — never a floating capsule.
// The wheel spins when the ball passes through it and pays per revolution.
import { SCORE, HEAT } from './config.js';
import { SHOTS } from './table.js';

export class BlowerFan {
  constructor() {
    this.x = SHOTS.BLOWER_FAN.x;
    this.y = SHOTS.BLOWER_FAN.y;
    this.r = SHOTS.BLOWER_FAN.r;
    this.angle = 0.6;
    this.angVel = 0;
    this.spins = 0;
    this.flash = 0;
    this.lastSide = 0;
  }

  reset() {
    this.angle = 0.6; this.angVel = 0; this.spins = 0; this.flash = 0;
  }

  // The ball passing through the wheel plane spins it; each half-turn pays.
  collide(ball) {
    let score = 0, heat = 0, spun = 0;
    const dx = ball.x - this.x, dy = ball.y - this.y;
    if (Math.hypot(dx, dy) < this.r + ball.r + 2) {
      const side = Math.sign(ball.vx) || 1;
      // Push the wheel: the ball's horizontal speed becomes spin.
      this.angVel += (ball.vx * 0.004) * (dy > 0 ? 1 : -1);
      this.angVel = Math.max(-14, Math.min(14, this.angVel));
      if (this.lastSide !== 0 && side !== this.lastSide && Math.abs(ball.vx) > 140) {
        spun = 1;
        this.spins += 1;
        score += SCORE.SPINNER_TICK;
        heat += HEAT.SPINNER_TICK;
        this.flash = 1;
      }
      this.lastSide = side;
      // Slight drag so the wheel doesn't eat the ball's speed entirely.
      ball.vx *= 0.995;
    }
    return { score, heat, spun };
  }

  update(dt) {
    this.angle += this.angVel * dt;
    this.angVel *= (1 - 0.9 * dt);
    if (Math.abs(this.angVel) < 0.05) this.angVel = 0;
    this.flash = Math.max(0, this.flash - dt * 2.5);
  }

  draw(ctx) {
    // Shadow grounds the wheel: a soft ellipse offset down-right.
    ctx.beginPath();
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.ellipse(this.x + 5, this.y + 7, this.r + 6, this.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    // Mount bracket: bolted to the table, the wheel hangs from it.
    ctx.fillStyle = '#33241a';
    ctx.fillRect(this.x - 5, this.y - this.r - 22, 10, 24);
    ctx.beginPath(); ctx.fillStyle = '#4a3421';
    ctx.arc(this.x - 5, this.y - this.r - 20, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(this.x + 5, this.y - this.r - 20, 3, 0, Math.PI * 2); ctx.fill();
    // Wheel ring.
    ctx.beginPath();
    ctx.fillStyle = '#1a120c';
    ctx.arc(this.x, this.y, this.r + 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.strokeStyle = this.flash > 0.4 ? '#fff3c4' : '#d9a441';
    ctx.lineWidth = 3;
    ctx.arc(this.x, this.y, this.r + 4, 0, Math.PI * 2); ctx.stroke();
    // Six blades, hot-edged.
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    for (let k = 0; k < 6; k++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(4, -this.r + 6);
      ctx.lineTo(-4, -this.r + 6);
      ctx.closePath();
      ctx.fillStyle = k % 2 === 0 ? '#c9702e' : '#8a5a1d';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,233,168,0.7)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
    // Hub.
    ctx.beginPath(); ctx.fillStyle = '#ffd76a';
    ctx.arc(this.x, this.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.fillStyle = '#2a1c10';
    ctx.arc(this.x, this.y, 3, 0, Math.PI * 2); ctx.fill();
    // Label under the mount.
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8a6a4a';
    ctx.fillText('BLOWER', this.x, this.y + this.r + 18);
  }
}
