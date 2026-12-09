// F-O-R-G-E drop targets: five letters on an iron rack. One job: the
// bank — per-target fall, big high-contrast glyphs, bank-complete payoff.
// A bank that reads half-down proves the shots are sequenced, not toggled.
import { SCORE, HEAT } from './config.js';
import { SHOTS } from './table.js';
import { collideSegment } from './physics.js';

export class ForgeBank {
  constructor() {
    const b = SHOTS.FORGE_BANK;
    this.targets = b.letters.split('').map((letter, i) => ({
      letter,
      x: b.x0 + i * (b.w + b.gap),
      y: b.y,
      w: b.w, h: b.h,
      down: false, fall: 0, // fall 0..1 animates the plate dropping
    }));
    this.bankBonusPaid = false;
  }

  reset() {
    for (const t of this.targets) { t.down = false; t.fall = 0; }
    this.bankBonusPaid = false;
  }

  downCount() { return this.targets.filter((t) => t.down).length; }
  complete() { return this.downCount() === this.targets.length; }

  collide(ball) {
    let score = 0, heat = 0, hitLetter = null;
    for (const t of this.targets) {
      if (t.down) continue;
      // The plate's top edge is the hit face.
      const hit = collideSegment(ball, t.x, t.y, t.x + t.w, t.y, 0.9);
      if (hit) {
        t.down = true; t.fall = 0.01;
        hitLetter = t.letter;
        score += SCORE.DROP_TARGET;
        heat += HEAT.DROP_TARGET;
        if (this.complete() && !this.bankBonusPaid) {
          this.bankBonusPaid = true;
          score += SCORE.DROP_BANK_BONUS;
        }
      }
    }
    return { score, heat, hitLetter, complete: this.complete() };
  }

  update(dt) {
    for (const t of this.targets) {
      if (t.down && t.fall < 1) t.fall = Math.min(1, t.fall + dt * 6);
    }
  }

  draw(ctx) {
    // Iron rack behind the plates.
    const b = SHOTS.FORGE_BANK;
    ctx.fillStyle = '#1a120c';
    ctx.fillRect(b.x0 - 10, b.y - 8, b.letters.length * (b.w + b.gap) + 12, b.h + 20);
    ctx.strokeStyle = '#4a3421';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x0 - 10, b.y - 8, b.letters.length * (b.w + b.gap) + 12, b.h + 20);
    for (const t of this.targets) {
      const drop = t.fall * 13;
      const y = t.y + drop;
      // Plate: lit warm when standing, dark iron when down.
      ctx.fillStyle = t.down ? '#2a1c10' : '#c9702e';
      ctx.fillRect(t.x, y, t.w, t.h);
      ctx.strokeStyle = t.down ? '#3d2a18' : '#ffd76a';
      ctx.lineWidth = 2;
      ctx.strokeRect(t.x, y, t.w, t.h);
      // Big high-contrast glyph — legible at thumbnail size.
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = t.down ? '#5a4028' : '#fff3c4';
      ctx.fillText(t.letter, t.x + t.w / 2, y + t.h / 2 + 1);
      ctx.textBaseline = 'alphabetic';
    }
  }
}
