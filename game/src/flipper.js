// Flippers: rotating capsules that snap. One job: angle state, the snap,
// and swept-capsule collision — the flipper pushes the ball at the tip.
import { FLIPPER } from './config.js';
import { collideFlipperCapsule } from './physics.js';

const DEG = Math.PI / 180;

export class Flipper {
  // side: 'left' | 'right'. Pivot at the base; rest points inward-down.
  constructor(side) {
    this.side = side;
    this.pivot = side === 'left' ? { ...FLIPPER.LEFT_PIVOT } : { ...FLIPPER.RIGHT_PIVOT };
    this.restDeg = side === 'left' ? FLIPPER.REST_DEG : 180 - FLIPPER.REST_DEG;
    this.upDeg = side === 'left' ? FLIPPER.UP_DEG : 180 - FLIPPER.UP_DEG;
    this.angleDeg = this.restDeg;
    this.pressed = false;
    this.angularVel = 0; // deg / s, signed
    this.wasPressed = false;
  }

  // Target angle from the button; snap up fast, return slower.
  update(dt) {
    const target = this.pressed ? this.upDeg : this.restDeg;
    const rate = this.pressed ? FLIPPER.SNAP_TIME : FLIPPER.RETURN_TIME;
    const prev = this.angleDeg;
    const step = (target - this.angleDeg) * Math.min(1, dt / rate * 0.9);
    this.angleDeg = this.angleDeg + step;
    this.angularVel = (this.angleDeg - prev) / Math.max(dt, 1e-6);
  }

  // Tip position and the surface velocity there (for the capsule hit).
  tip() {
    const a = this.angleDeg * DEG;
    return {
      x: this.pivot.x + Math.cos(a) * FLIPPER.LENGTH,
      y: this.pivot.y + Math.sin(a) * FLIPPER.LENGTH,
    };
  }

  surfaceVelocityAt(t) {
    // v = omega x r: perpendicular to the arm, scaled by distance from pivot.
    const a = this.angleDeg * DEG;
    const w = this.angularVel * DEG; // rad / s
    const dx = t.x - this.pivot.x, dy = t.y - this.pivot.y;
    return { x: -w * dy, y: w * dx };
  }

  collide(ball) {
    const tip = this.tip();
    // Surface velocity at the contact point, capped so a snap at the tip
    // throws the ball without ever tunneling it through the wall.
    const mid = { x: (this.pivot.x + tip.x) / 2, y: (this.pivot.y + tip.y) / 2 };
    const sv = this.surfaceVelocityAt(mid);
    const cap = FLIPPER.TIP_SPEED;
    const s = Math.hypot(sv.x, sv.y);
    const surf = s > cap ? { x: sv.x * cap / s, y: sv.y * cap / s } : sv;
    return collideFlipperCapsule(ball, this.pivot.x, this.pivot.y, tip.x, tip.y, surf.x, surf.y, 0.35);
  }

  // Cradle check: is the ball resting on this flipper's upper face?
  cradles(ball) {
    const tip = this.tip();
    const dx = ball.x - this.pivot.x, dy = ball.y - this.pivot.y;
    const along = dx * Math.cos(this.angleDeg * DEG) + dy * Math.sin(this.angleDeg * DEG);
    const dist = Math.abs(dx * -Math.sin(this.angleDeg * DEG) + dy * Math.cos(this.angleDeg * DEG));
    return along > 8 && along < FLIPPER.LENGTH - 4 && dist < ball.r + FLIPPER.RADIUS + 3;
  }

  draw(ctx) {
    const tip = this.tip();
    const a = this.angleDeg * DEG;
    const nx = -Math.sin(a), ny = Math.cos(a);
    // Under-edge: a darker lower face gives the flipper volume.
    ctx.beginPath();
    ctx.strokeStyle = '#3a2410';
    ctx.lineWidth = FLIPPER.RADIUS * 2 + 3;
    ctx.lineCap = 'round';
    ctx.moveTo(this.pivot.x + nx * 2, this.pivot.y + ny * 2);
    ctx.lineTo(tip.x + nx * 2, tip.y + ny * 2);
    ctx.stroke();
    // Brass body with a hot leading edge.
    const g = ctx.createLinearGradient(this.pivot.x, this.pivot.y - 12, this.pivot.x, this.pivot.y + 12);
    g.addColorStop(0, '#ffe9a8');
    g.addColorStop(0.45, '#d9a441');
    g.addColorStop(1, '#8a5a1d');
    ctx.beginPath();
    ctx.strokeStyle = g;
    ctx.lineWidth = FLIPPER.RADIUS * 2;
    ctx.lineCap = 'round';
    ctx.moveTo(this.pivot.x, this.pivot.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    // Pivot bolt.
    ctx.beginPath();
    ctx.fillStyle = '#2a1c10';
    ctx.arc(this.pivot.x, this.pivot.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = '#ffb347';
    ctx.arc(this.pivot.x, this.pivot.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
