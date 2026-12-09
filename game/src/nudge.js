// SLAG meter: nudge and tilt. One job: survival as a managed resource.
// Nudging shifts the table a few pixels and pushes the ball; too much
// slag in a short window tilts the table and kills the flippers.
import { TILT_LIMIT, TILT_WINDOW_MS } from './config.js';

export class SlagMeter {
  constructor() {
    this.nudges = []; // timestamps of recent nudges
    this.tilted = false;
    this.tiltUntil = 0;
    this.warnings = 0;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  reset() {
    this.nudges = []; this.tilted = false; this.warnings = 0;
    this.offsetX = 0; this.offsetY = 0;
  }

  // A nudge: dx/dy in px, applied to every ball as an impulse.
  nudge(dx, dy, nowMs, balls) {
    if (this.tilted) return 'tilted';
    this.nudges.push(nowMs);
    this.nudges = this.nudges.filter((t) => nowMs - t < TILT_WINDOW_MS);
    this.offsetX = dx * 0.6;
    this.offsetY = dy * 0.6;
    for (const b of balls) {
      if (!b.alive) continue;
      b.vx += dx * 9;
      b.vy += dy * 9;
    }
    if (this.nudges.length >= TILT_LIMIT) {
      this.tilted = true;
      this.tiltUntil = nowMs + 5000;
      this.warnings = 0;
      return 'tilt';
    }
    this.warnings = this.nudges.length;
    return 'nudge';
  }

  update(nowMs, dt) {
    if (this.tilted && nowMs > this.tiltUntil) {
      this.tilted = false;
      this.nudges = [];
      this.warnings = 0;
    }
    // The table settles back to centre.
    this.offsetX *= Math.max(0, 1 - dt * 6);
    this.offsetY *= Math.max(0, 1 - dt * 6);
  }

  // 0..3 pips shown on the HUD.
  pips() { return this.tilted ? 3 : this.warnings; }
}
