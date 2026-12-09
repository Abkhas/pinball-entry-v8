// The heat ladder: six foundry jobs, three molds, MASTERWORK multiball.
// One job: the consequence cascade — ramps earn heat, heat fills molds,
// molds cast ingots, ingots raise the multiplier, the multiplier raises
// bumper pay, bumper hits feed the heat meter, heat locks MASTERWORK,
// multiball jackpots re-light the ladder. Every shot's outcome changes
// what the next shot is worth.
import { MISSIONS, SCORE, HEAT, MULTIPLIER_STEPS } from './config.js';

export class HeatLadder {
  constructor() {
    this.heat = 0;                 // 0..100
    this.missions = MISSIONS.map((m) => ({ ...m, progress: 0, done: false }));
    this.molds = 0;                // 0..3 locked
    this.moldReady = false;        // heat full: the furnace mouth is lit
    this.multiball = false;
    this.multiballBalls = 0;
    this.jackpotLit = false;
    this.jackpotsCollected = 0;
    this.multiplierIndex = 0;      // into MULTIPLIER_STEPS
    this.ingots = 0;               // cast ingots: each mold casts one
    this.banner = null;            // {text, life} mission-complete banner
    this.comboCount = 0;
    this.lastRampKind = null;
  }

  get multiplier() { return MULTIPLIER_STEPS[this.multiplierIndex]; }
  get missionsDone() { return this.missions.filter((m) => m.done).length; }

  reset() {
    this.heat = 0;
    for (const m of this.missions) { m.progress = 0; m.done = false; }
    this.molds = 0; this.moldReady = false;
    this.multiball = false; this.multiballBalls = 0;
    this.jackpotLit = false; this.jackpotsCollected = 0;
    this.multiplierIndex = 0; this.ingots = 0;
    this.banner = null; this.comboCount = 0; this.lastRampKind = null;
  }

  addHeat(n) {
    this.heat = Math.min(100, this.heat + n);
    if (this.heat >= HEAT.MOLD_READY && this.molds < 3) this.moldReady = true;
  }

  // Feed one event into the ladder. Returns bonus score earned by the
  // ladder itself (mission completions, mold locks).
  feed(kind, detail = {}) {
    let bonus = 0;
    const mission = (id) => this.missions.find((m) => m.id === id);
    const complete = (m) => {
      if (m.done) return;
      m.done = true;
      bonus += SCORE.MISSION;
      this.banner = { text: `${m.label} COMPLETE  +${SCORE.MISSION}`, life: 1 };
      this.addHeat(12);
    };
    if (kind === 'bumper') {
      this.addHeat(HEAT.BUMPER);
      const m = mission('SMELT');
      if (!m.done) { m.progress += 1; if (m.progress >= m.need) complete(m); }
    }
    if (kind === 'crucible') {
      const m = mission('POUR');
      if (!m.done) complete(m);
      this.addHeat(HEAT.RAMP);
      // Ramp combo: alternating ramps build the combo ladder.
      if (this.lastRampKind === 'conveyor') this.comboCount += 1;
      this.lastRampKind = 'crucible';
    }
    if (kind === 'conveyor') {
      const m = mission('POLISH');
      if (!m.done) {
        m.progress += 1;
        if (m.progress >= m.need) complete(m);
      }
      this.addHeat(HEAT.RAMP);
      // Each CONVEYOR run raises the multiplier one step.
      if (this.multiplierIndex < MULTIPLIER_STEPS.length - 1) this.multiplierIndex += 1;
      if (this.lastRampKind === 'crucible') this.comboCount += 1;
      this.lastRampKind = 'conveyor';
    }
    if (kind === 'spinner') {
      const m = mission('QUENCH');
      if (!m.done) {
        m.progress += 1;
        if (m.progress >= m.need) complete(m);
      }
      this.addHeat(HEAT.SPINNER_TICK);
    }
    if (kind === 'bank') {
      const m = mission('HAMMER');
      if (!m.done && detail.complete) complete(m);
      this.addHeat(HEAT.DROP_TARGET);
    }
    if (kind === 'lock') {
      // A mold locks: the ball is held in the furnace, an ingot is cast.
      this.molds += 1;
      this.ingots += 1;
      this.heat = 0;
      this.moldReady = false;
      bonus += SCORE.MOLD_LOCK;
      this.banner = { text: `MOLD ${this.molds}/3 LOCKED  +${SCORE.MOLD_LOCK}`, life: 1 };
      const m = mission('CAST');
      if (!m.done && this.molds >= 1) complete(m);
      if (this.molds >= 3) {
        this.multiball = true;
        this.multiballBalls = 3;
        this.jackpotLit = true;
        this.banner = { text: 'MASTERWORK MULTIBALL', life: 1 };
      }
    }
    if (kind === 'jackpot') {
      this.jackpotsCollected += 1;
      this.jackpotLit = false;
      // Jackpots re-light the ladder: heat jumps back to half.
      this.heat = Math.max(this.heat, 50);
      this.banner = { text: `MASTERWORK JACKPOT  +${detail.score || 0}`, life: 1 };
    }
    return bonus;
  }

  // The furnace mouth locks a mold only when heat is full.
  canLock() { return this.moldReady && this.molds < 3 && !this.multiball; }

  endMultiball() {
    this.multiball = false;
    this.multiballBalls = 0;
    this.molds = 0;
    this.jackpotLit = false;
  }

  update(dt) {
    if (this.banner) {
      this.banner.life -= dt * 0.55;
      if (this.banner.life <= 0) this.banner = null;
    }
  }
}
