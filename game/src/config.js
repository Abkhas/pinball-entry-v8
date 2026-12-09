// EMBERWORKS table constants: geometry, physics tuning, scoring values.
// One job: the numbers every other module reads. No drawing, no logic.
export const VIEW_W = 800;
export const VIEW_H = 1200;

// Playfield bounds (table art lives inside these; plunger lane is on the right).
export const TABLE = {
  left: 28, right: 712, top: 150, bottom: 1188,
  laneLeft: 720, laneRight: 772, // plunger lane walls
  domeCx: 370, domeCy: 430, domeR: 342,
};

// Physics tuning — the feel numbers. Fixed timestep, sub-stepped.
export const PHYS = {
  GRAVITY: 2300,          // px / s^2, pulls the ball down the table
  BALL_RADIUS: 11,
  RESTITUTION_WALL: 0.55,
  RESTITUTION_BUMPER: 1.45,
  RESTITUTION_FLIPPER: 0.35,
  RESTITUTION_SLING: 1.15,
  MAX_SPEED: 2200,
  FIXED_DT: 1 / 240,      // sub-step
  SUBSTEPS_PER_FRAME: 4,  // 4 x 1/240 per 1/60 frame
  AIR_DRAG: 0.12,         // per second, gentle
  ROLLING: 22,            // px/s^2 rolling resistance on slow balls
};

// Flippers.
export const FLIPPER = {
  LENGTH: 82,
  RADIUS: 13,
  REST_DEG: 32,     // below horizontal, pointing at the drain
  UP_DEG: -26,      // snapped up
  SNAP_TIME: 0.055, // seconds to snap up — the "snap"
  RETURN_TIME: 0.11,
  TIP_SPEED: 1750,  // px/s at the tip while snapping
  LEFT_PIVOT: { x: 296, y: 1078 },
  RIGHT_PIVOT: { x: 444, y: 1078 },
};

// Scoring values — every award is printed on the shot that pays it.
export const SCORE = {
  BUMPER: 250,
  SLINGSHOT: 150,
  ROLLOVER: 500,
  SPINNER_TICK: 100,
  DROP_TARGET: 500,
  DROP_BANK_BONUS: 5000,
  RAMP_CRUCIBLE: 5000,
  RAMP_CONVEYOR: 3000,
  RAMP_COMBO: 2500,
  SKILL_TIER_3: 25000,
  SKILL_TIER_2: 10000,
  SKILL_TIER_1: 5000,
  MISSION: 15000,
  MOLD_LOCK: 10000,
  JACKPOT_BASE: 50000,
  JACKPOT_STEP: 25000,
};

// Heat ladder: heat 0..100. Ramps feed it, bumpers feed it, molds spend it.
export const HEAT = {
  RAMP: 14,
  BUMPER: 2,
  DROP_TARGET: 4,
  SPINNER_TICK: 1,
  MOLD_READY: 100,   // at full heat a mold is ready to lock
  LOCK_SHOT_HEAT: 0, // locking spends the heat back to 0
};

// Missions: six foundry jobs, each with its own completion rule.
export const MISSIONS = [
  { id: 'SMELT',  label: 'SMELT',  need: 3,  what: 'spark-chamber hits' },
  { id: 'POUR',   label: 'POUR',   need: 1,  what: 'CRUCIBLE ramp' },
  { id: 'QUENCH', label: 'QUENCH', need: 6,  what: 'blower-fan spins' },
  { id: 'HAMMER', label: 'HAMMER', need: 1,  what: 'F-O-R-G-E bank' },
  { id: 'POLISH', label: 'POLISH', need: 2,  what: 'CONVEYOR ramps' },
  { id: 'CAST',   label: 'CAST',   need: 1,  what: 'mold locked' },
];

export const MULTIPLIER_STEPS = [1, 2, 3, 4, 5];
export const BALLS_PER_GAME = 3;
export const BALL_SAVE_SECONDS = 12;
export const TILT_LIMIT = 3;      // nudges inside the window before TILT
export const TILT_WINDOW_MS = 4000;

// Proof-screen arithmetic — every row must sum to the shown score.
// Shot 3 total: 520,000.
export const PROOF_ROWS = [
  { label: 'SPARK CHAMBERS', value: 84500 },
  { label: 'RAMPS',          value: 126000 },
  { label: 'FORGE TARGETS',  value: 45000 },
  { label: 'FOUNDRY JOBS',   value: 150000 },
  { label: 'SKILL SHOTS',    value: 35000 },
  { label: 'JACKPOT',        value: 79500 },
];
export const PROOF_TOTAL = 520000;

// High-score table — exactly five rows, shown score still chasing.
export const HIGH_SCORES = [
  { name: 'EMBER',    score: 1180000 },
  { name: 'SLAG',     score: 940000 },
  { name: 'ANVIL',    score: 760000 },
  { name: 'CRUCIBLE', score: 610000 },
  { name: 'POUR',     score: 430000 },
];
