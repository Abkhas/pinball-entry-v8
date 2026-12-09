// The ball: a molten gold sphere. One job: state, motion trail, and the
// brightest-object rendering — near-white-gold core, warm halo, a trail
// whose segment gaps widen with speed, and a subtle displaced shadow.
import { PHYS } from './config.js';
import { BALL_STYLE } from './palette.js';

export class Ball {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.r = PHYS.BALL_RADIUS;
    this.alive = true;
    this.trail = []; // {x, y} samples, newest first
    this.spin = 0;
  }

  reset(x, y) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.alive = true; this.trail = [];
  }

  // Record a trail sample each rendered frame; spacing grows with speed
  // because samples are time-based — faster ball, wider gaps.
  sampleTrail() {
    this.trail.unshift({ x: this.x, y: this.y });
    if (this.trail.length > 14) this.trail.pop();
    this.spin += Math.hypot(this.vx, this.vy) * 0.0004;
  }

  speed() { return Math.hypot(this.vx, this.vy); }

  draw(ctx) {
    if (!this.alive) return;
    // Trail: fading gold ghosts along the path, newest brightest.
    for (let i = this.trail.length - 1; i >= 1; i--) {
      const p = this.trail[i];
      const a = BALL_STYLE.trailAlphas[Math.min(i >> 2, 3)] || 0.05;
      const rr = this.r * (1 - i * 0.045);
      if (rr <= 0) continue;
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,190,80,${a})`;
      ctx.arc(p.x, p.y, rr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Soft shadow, displaced 3-4 px down-right, kept subtle so it never
    // competes with the ball itself.
    ctx.beginPath();
    ctx.fillStyle = BALL_STYLE.shadow;
    ctx.arc(this.x + 3.5, this.y + 4, this.r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    // Warm halo that falls off smoothly — the ball glows, nothing else does.
    const halo = ctx.createRadialGradient(this.x, this.y, this.r * 0.5, this.x, this.y, this.r * 3.1);
    halo.addColorStop(0, BALL_STYLE.halo);
    halo.addColorStop(1, BALL_STYLE.haloFar);
    ctx.beginPath();
    ctx.fillStyle = halo;
    ctx.arc(this.x, this.y, this.r * 3.1, 0, Math.PI * 2);
    ctx.fill();
    // Molten body: bright core to ember edge.
    const body = ctx.createRadialGradient(
      this.x - this.r * 0.35, this.y - this.r * 0.4, this.r * 0.1,
      this.x, this.y, this.r);
    body.addColorStop(0, BALL_STYLE.core);
    body.addColorStop(0.55, BALL_STYLE.mid);
    body.addColorStop(1, BALL_STYLE.edge);
    ctx.beginPath();
    ctx.fillStyle = body;
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fill();
    // Hot specular dot — the single brightest pixel on the table.
    ctx.beginPath();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.arc(this.x - this.r * 0.32, this.y - this.r * 0.38, this.r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
}
