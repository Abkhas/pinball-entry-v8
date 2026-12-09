// Ramps: CRUCIBLE (jackpot lane) and CONVEYOR (multiplier lane). One job:
// drawn paths with entry gates, the ride along the path, and the payoff.
// A ramp is a real route: the ball enters the mouth, rides the coil, and
// exits at the far end with its speed kept — never a teleport.
import { SCORE, HEAT } from './config.js';
import { SHOTS } from './table.js';

// Path control points (drawn and ridden). CRUCIBLE coils from the left
// mid-table up to the furnace mouth; CONVEYOR dives across the mid-table.
const CRUCIBLE_PATH = [
  { x: 150, y: 700 }, { x: 110, y: 560 }, { x: 130, y: 400 },
  { x: 220, y: 290 }, { x: 330, y: 225 }, { x: 370, y: 212 },
];
const CONVEYOR_PATH = [
  { x: 590, y: 700 }, { x: 620, y: 800 }, { x: 520, y: 860 },
  { x: 380, y: 880 }, { x: 250, y: 850 }, { x: 180, y: 780 },
];

function samplePath(path, t) {
  const n = path.length - 1;
  const f = Math.min(n - 1e-6, Math.max(0, t * n));
  const i = Math.floor(f);
  const u = f - i;
  const a = path[i], b = path[i + 1];
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
}

function drawPath(ctx, path, lit, label, labelAt) {
  // Raised lane: two iron rails with a glowing bed between them.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  path.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = lit ? 'rgba(255,179,71,0.85)' : 'rgba(120,80,40,0.55)';
  ctx.lineWidth = 26;
  ctx.stroke();
  ctx.beginPath();
  path.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 20;
  ctx.stroke();
  // Chevrons show the direction of travel.
  ctx.fillStyle = lit ? '#fff3c4' : '#8a6a4a';
  for (let k = 1; k < path.length - 1; k++) {
    const p = path[k];
    const q = path[k + 1];
    const ang = Math.atan2(q.y - p.y, q.x - p.x);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Name printed on the art, at the mouth.
  ctx.save();
  ctx.translate(labelAt.x, labelAt.y);
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = lit ? '#ffe9a8' : '#8a6a4a';
  ctx.fillText(label, 0, 0);
  ctx.restore();
}

export class Ramps {
  constructor() {
    this.crucibleLit = true;   // the jackpot lane is the loudest thing
    this.conveyorLit = false;
    this.ride = null;          // {path, t, speed, kind}
    this.crucibleRuns = 0;
    this.conveyorRuns = 0;
    this.lastRampAt = -1e9;
    this.comboWindowMs = 6000;
  }

  reset() {
    this.crucibleLit = true; this.conveyorLit = false;
    this.ride = null; this.crucibleRuns = 0; this.conveyorRuns = 0;
  }

  // Entry gates: ball crossing the mouth fast enough and moving up/into
  // the lane starts the ride.
  tryEnter(ball, nowMs) {
    if (this.ride) return null;
    const c = SHOTS.CRUCIBLE_RAMP.entry;
    const v = SHOTS.CONVEYOR_RAMP.entry;
    if (Math.hypot(ball.x - c.x, ball.y - c.y) < 42 && ball.vy < -120) {
      this.ride = { path: CRUCIBLE_PATH, t: 0, kind: 'crucible', speed: Math.max(420, -ball.vy * 0.9) };
      return 'crucible';
    }
    if (Math.hypot(ball.x - v.x, ball.y - v.y) < 42 && ball.vy < -120) {
      this.ride = { path: CONVEYOR_PATH, t: 0, kind: 'conveyor', speed: Math.max(420, -ball.vy * 0.9) };
      return 'conveyor';
    }
    return null;
  }

  // Advance a ride; returns the payoff when the ride completes, else null.
  updateRide(ball, dt, nowMs, jackpotLit, mult) {
    if (!this.ride) return null;
    const r = this.ride;
    const pathLen = 520; // approx px of either path
    r.t += (r.speed * dt) / pathLen;
    const p = samplePath(r.path, Math.min(1, r.t));
    ball.x = p.x; ball.y = p.y;
    ball.vx = 0; ball.vy = 0;
    if (r.t >= 1) {
      this.ride = null;
      const combo = nowMs - this.lastRampAt < this.comboWindowMs;
      this.lastRampAt = nowMs;
      if (r.kind === 'crucible') {
        this.crucibleRuns += 1;
        const pts = (jackpotLit ? SCORE.JACKPOT_BASE + SCORE.JACKPOT_STEP * 2 : SCORE.RAMP_CRUCIBLE)
          + (combo ? SCORE.RAMP_COMBO : 0);
        // Exit the furnace mouth downward with speed kept.
        ball.vx = 120; ball.vy = 420;
        return { kind: 'crucible', score: pts, heat: HEAT.RAMP, jackpot: jackpotLit };
      }
      this.conveyorRuns += 1;
      const pts = SCORE.RAMP_CONVEYOR + (combo ? SCORE.RAMP_COMBO : 0);
      ball.vx = -260; ball.vy = 380;
      return { kind: 'conveyor', score: pts, heat: HEAT.RAMP, jackpot: false };
    }
    return null;
  }

  draw(ctx) {
    drawPath(ctx, CRUCIBLE_PATH, this.crucibleLit, 'CRUCIBLE', { x: 185, y: 385 });
    drawPath(ctx, CONVEYOR_PATH, this.conveyorLit, 'CONVEYOR', { x: 430, y: 905 });
  }
}
