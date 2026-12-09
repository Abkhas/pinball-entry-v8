// SPARK CHAMBERS: the three pop bumpers. One job: bumper hits — flash,
// score popup, heat, and the kick that throws the ball back into play.
import { SCORE, HEAT } from './config.js';
import { SHOTS } from './table.js';
import { collideCircle } from './physics.js';

export class SparkChambers {
  constructor() {
    this.chambers = SHOTS.SPARK_CHAMBERS.map((c, i) => ({
      ...c, id: i, flash: 0, hits: 0,
    }));
    this.popups = []; // {x, y, text, life}
  }

  reset() {
    for (const c of this.chambers) { c.flash = 0; c.hits = 0; }
    this.popups = [];
  }

  // Returns {score, heat, hits} for this step.
  collide(ball, mult, onEvent) {
    let score = 0, heat = 0, hits = 0;
    for (const c of this.chambers) {
      const impact = collideCircle(ball, c.x, c.y, c.r, 1.45);
      if (impact > 60) {
        c.flash = 1;
        c.hits += 1;
        // A pop bumper kicks hard but never past 1500 px/s — the table
        // must stay playable, never a pinball cannon.
        const sp = Math.hypot(ball.vx, ball.vy);
        if (sp > 1500) { ball.vx *= 1500 / sp; ball.vy *= 1500 / sp; }
        const pts = SCORE.BUMPER * mult;
        score += pts;
        heat += HEAT.BUMPER;
        hits += 1;
        this.popups.push({ x: c.x, y: c.y - c.r - 8, text: `+${pts}`, life: 1 });
        if (onEvent) onEvent('bumper', c.id, pts);
      }
    }
    return { score, heat, hits };
  }

  update(dt) {
    for (const c of this.chambers) c.flash = Math.max(0, c.flash - dt * 3.2);
    for (const p of this.popups) { p.y -= 34 * dt; p.life -= dt * 1.4; }
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  totalHits() { return this.chambers.reduce((s, c) => s + c.hits, 0); }

  draw(ctx) {
    for (const c of this.chambers) {
      // Glow bloom while flashing.
      if (c.flash > 0.01) {
        const g = ctx.createRadialGradient(c.x, c.y, c.r * 0.3, c.x, c.y, c.r * 2.1);
        g.addColorStop(0, `rgba(255,190,90,${0.75 * c.flash})`);
        g.addColorStop(1, 'rgba(255,106,26,0)');
        ctx.beginPath(); ctx.fillStyle = g;
        ctx.arc(c.x, c.y, c.r * 2.1, 0, Math.PI * 2); ctx.fill();
      }
      // Iron housing ring.
      ctx.beginPath();
      ctx.fillStyle = '#241a12';
      ctx.arc(c.x, c.y, c.r + 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.strokeStyle = '#4a3421';
      ctx.lineWidth = 3;
      ctx.arc(c.x, c.y, c.r + 5, 0, Math.PI * 2); ctx.stroke();
      // Lit rim: bright when flashing, dim ember otherwise.
      ctx.beginPath();
      ctx.strokeStyle = c.flash > 0.3 ? '#fff3c4' : '#c9702e';
      ctx.lineWidth = 4;
      ctx.arc(c.x, c.y, c.r - 2, 0, Math.PI * 2); ctx.stroke();
      // Cap: hot amber dome with a spark star.
      const cap = ctx.createRadialGradient(c.x - 8, c.y - 9, 2, c.x, c.y, c.r);
      cap.addColorStop(0, c.flash > 0.3 ? '#fff8dc' : '#ffd76a');
      cap.addColorStop(0.7, '#ff8a2a');
      cap.addColorStop(1, '#c73e00');
      ctx.beginPath(); ctx.fillStyle = cap;
      ctx.arc(c.x, c.y, c.r - 6, 0, Math.PI * 2); ctx.fill();
      // Spark star.
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.hits * 0.9);
      ctx.strokeStyle = 'rgba(255,248,220,0.9)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -15); ctx.stroke();
      }
      ctx.restore();
    }
    // Score popups.
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px sans-serif';
    for (const p of this.popups) {
      ctx.fillStyle = `rgba(255,233,168,${Math.max(0, p.life)})`;
      ctx.fillText(p.text, p.x, p.y);
    }
  }
}
