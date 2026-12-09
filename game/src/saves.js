// SECOND POUR: the ball save. One job: the grace window after every
// launch — a drain inside the window re-serves the ball instead of
// costing it, with the countdown always visible.
import { BALL_SAVE_SECONDS } from './config.js';

export class SecondPour {
  constructor() {
    this.active = false;
    this.remaining = 0;
    this.savesUsed = 0;
  }

  reset() { this.active = false; this.remaining = 0; this.savesUsed = 0; }

  // Arm the save on every fresh launch.
  arm() { this.active = true; this.remaining = BALL_SAVE_SECONDS; }

  update(dt) {
    if (!this.active) return;
    this.remaining -= dt;
    if (this.remaining <= 0) { this.active = false; this.remaining = 0; }
  }

  // A drain while the save is live costs nothing: the ball is re-served.
  // Returns true when the drain was saved.
  trySave() {
    if (!this.active) return false;
    this.active = false;
    this.remaining = 0;
    this.savesUsed += 1;
    return true;
  }
}
