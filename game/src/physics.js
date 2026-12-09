// Fixed-timestep, sub-stepped pinball physics. One job: move circles and
// resolve them against segments, circles and rotating flipper capsules.
// Circles vs capsules and arcs — never per-axis AABB bounces.
import { PHYS } from './config.js';

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function len(x, y) { return Math.hypot(x, y); }

// Closest point on segment AB to point P.
export function closestOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const d2 = dx * dx + dy * dy;
  let t = d2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / d2 : 0;
  t = clamp(t, 0, 1);
  return { x: ax + dx * t, y: ay + dy * t, t };
}

// Resolve a circle (ball) against a static segment with restitution.
// Returns true when a contact happened. Pushes the ball out and reflects
// the velocity component along the contact normal.
export function collideSegment(ball, ax, ay, bx, by, rest, surfR = 0) {
  const c = closestOnSegment(ball.x, ball.y, ax, ay, bx, by);
  let nx = ball.x - c.x, ny = ball.y - c.y;
  const d = len(nx, ny);
  const minD = ball.r + surfR;
  if (d >= minD || d === 0) return false;
  nx /= d; ny /= d;
  ball.x += nx * (minD - d);
  ball.y += ny * (minD - d);
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + rest) * vn * nx;
    ball.vy -= (1 + rest) * vn * ny;
  }
  return true;
}

// Resolve a circle against a static circle (pop bumper core / post).
// Returns the impact speed along the normal (0 when no contact).
export function collideCircle(ball, cx, cy, cr, rest) {
  let nx = ball.x - cx, ny = ball.y - cy;
  const d = len(nx, ny);
  const minD = ball.r + cr;
  if (d >= minD || d === 0) return 0;
  nx /= d; ny /= d;
  ball.x += nx * (minD - d);
  ball.y += ny * (minD - d);
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + rest) * vn * nx;
    ball.vy -= (1 + rest) * vn * ny;
    return -vn;
  }
  return 0;
}

// Resolve a circle against a ONE-WAY gate segment (the orbit gate): the
// segment is a wall only from the inside side (toward the dome centre),
// so a launched ball passes in from the orbit channel, but a ball in
// play can never escape back out through it.
export function collideGateSegment(ball, ax, ay, bx, by, rest, ccx, ccy) {
  const c = closestOnSegment(ball.x, ball.y, ax, ay, bx, by);
  // Inside side = the side the dome centre lies on.
  const mx = (ax + bx) / 2, my = (ay + by) / 2;
  let dx = ccx - mx, dy = ccy - my;
  const dl = len(dx, dy) || 1;
  dx /= dl; dy /= dl;
  let nx = ball.x - c.x, ny = ball.y - c.y;
  const d = len(nx, ny);
  if (d === 0) return false;
  // Ball on the outside side: the gate is open, ignore it entirely.
  if ((nx * dx + ny * dy) / d < 0) return false;
  const minD = ball.r;
  if (d >= minD) return false;
  nx /= d; ny /= d;
  ball.x += nx * (minD - d);
  ball.y += ny * (minD - d);
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + rest) * vn * nx;
    ball.vy -= (1 + rest) * vn * ny;
  }
  return true;
}
export function collideFlipperCapsule(ball, ax, ay, bx, by, surfVx, surfVy, rest) {
  const c = closestOnSegment(ball.x, ball.y, ax, ay, bx, by);
  let nx = ball.x - c.x, ny = ball.y - c.y;
  const d = len(nx, ny);
  const minD = ball.r + 13; // flipper radius
  if (d >= minD || d === 0) return false;
  nx /= d; ny /= d;
  ball.x += nx * (minD - d);
  ball.y += ny * (minD - d);
  // Relative velocity along the normal, surface velocity included.
  const rvx = ball.vx - surfVx, rvy = ball.vy - surfVy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    ball.vx -= (1 + rest) * vn * nx;
    ball.vy -= (1 + rest) * vn * ny;
    return true;
  }
  return false;
}

// One fixed sub-step: gravity, drag, integrate, cap speed.
export function integrate(ball, dt) {
  ball.vy += PHYS.GRAVITY * dt;
  const drag = 1 - PHYS.AIR_DRAG * dt;
  ball.vx *= drag; ball.vy *= drag;
  const sp = len(ball.vx, ball.vy);
  if (sp > PHYS.MAX_SPEED) {
    ball.vx *= PHYS.MAX_SPEED / sp;
    ball.vy *= PHYS.MAX_SPEED / sp;
  }
  // Gentle rolling resistance so a nearly-dead ball settles instead of
  // creeping forever on a flat.
  if (sp < 60 && sp > 0.5) {
    const f = Math.max(0, sp - PHYS.ROLLING * dt) / sp;
    ball.vx *= f; ball.vy *= f;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
}
