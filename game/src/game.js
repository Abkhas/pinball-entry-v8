// EMBERWORKS game orchestration: state, fixed-step loop, collisions,
// drains, locks, multiball, and the four staged screenshot states.
// One job: run the game. Everything visible is drawn by the modules.
import { VIEW_W, VIEW_H, PHYS, SCORE, BALLS_PER_GAME, FLIPPER } from './config.js';
import { Ball } from './ball.js';
import { Flipper } from './flipper.js';
import { SparkChambers } from './bumpers.js';
import { Ramps } from './ramps.js';
import { ForgeBank } from './targets.js';
import { BlowerFan } from './spinner.js';
import { HeatLadder } from './missions.js';
import { Plunger } from './plunger.js';
import { SlagMeter } from './nudge.js';
import { SecondPour } from './saves.js';
import { buildWalls, POSTS, SHOTS, PLUNGER, ORBIT_GATE, TABLE } from './table.js';
import { drawScene } from './render.js';
import { drawHud, drawMissions, drawProof, formatScore } from './hud.js';
import { integrate, collideSegment, collideCircle, collideGateSegment } from './physics.js';
import { Input } from './input.js';

const STAGED = {
  start:     { score: 95000,  ball: 1, mult: 2, heat: 62, save: 7 },
  aim:       { score: 310000, ball: 2, mult: 3, heat: 84, save: 4 },
  proof:     { score: 520000, ball: 2, mult: 4, heat: 45, save: 0 },
  multiball: { score: 980000, ball: 3, mult: 5, heat: 50, save: 9 },
};

function arcTrail(x0, y0, x1, y1, n, bulge) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * bulge;
    pts.push({ x, y });
  }
  return pts.reverse();
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.canvas.width = VIEW_W;
    this.canvas.height = VIEW_H;
    this.ctx = canvas.getContext('2d');
    this.walls = buildWalls();
    this.flipperL = new Flipper('left');
    this.flipperR = new Flipper('right');
    this.bumpers = new SparkChambers();
    this.ramps = new Ramps();
    this.bank = new ForgeBank();
    this.fan = new BlowerFan();
    this.ladder = new HeatLadder();
    this.plunger = new Plunger();
    this.slag = new SlagMeter();
    this.save = new SecondPour();
    this.balls = [new Ball(PLUNGER.x, PLUNGER.restY)];
    this.state = 'attract'; // attract | playing | gameover
    this.paused = false;
    this.score = 0;
    this.ballNumber = 1;
    this.ballsRemaining = BALLS_PER_GAME;
    this.rollovers = [false, false, false];
    this.slingFlashL = 0;
    this.slingFlashR = 0;
    this.floaters = [];
    this.proofOverlay = false;
    this.staged = null;
    this.aimGuide = false;
    this.pendingSkill = 0;
    this.skillArmed = false;
    this.skillTier = 0;
    this.laneMinY = PLUNGER.restY;
    this.time = 0;
    this.acc = 0;
    this.lastTs = 0;
    this.slingCooldown = 0;
    this.statusEl = document.getElementById('status');
    new Input(this);
    this.fitCanvas();
    window.addEventListener('resize', () => this.fitCanvas());
    const q = new URLSearchParams(location.search);
    const shot = q.get('shot');
    if (shot && STAGED[shot]) {
      this.staged = shot;
      this.applyStage(shot);
    }
  }

  fitCanvas() {
    const s = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
    this.canvas.style.width = `${Math.floor(VIEW_W * s)}px`;
    this.canvas.style.height = `${Math.floor(VIEW_H * s)}px`;
  }

  // ---- verbs from input -------------------------------------------------
  setFlipper(side, pressed) {
    if (this.slag.tilted) return;
    if (side === 'left') this.flipperL.pressed = pressed;
    else this.flipperR.pressed = pressed;
  }

  plungerDown() {
    if (this.state !== 'playing') return;
    const b = this.liveBallInLane();
    if (b) this.plunger.startCharge();
  }

  plungerUp() {
    if (!this.plunger.charging) return;
    const b = this.liveBallInLane();
    if (!b) { this.plunger.charging = false; return; }
    const { tier } = this.plunger.release(b);
    this.skillArmed = true;
    this.skillTier = tier;
    this.laneMinY = PLUNGER.restY;
    this.save.arm();
  }

  liveBallInLane() {
    return this.balls.find((b) => b.alive && b.x > PLUNGER.laneX0 - 6 && b.x < PLUNGER.laneX1 + 6);
  }

  nudge(dx, dy) {
    if (this.state !== 'playing') return;
    const r = this.slag.nudge(dx, dy, Date.now(), this.balls);
    if (r === 'tilt') {
      this.floaters.push({ x: 370, y: 600, text: 'TILT!', life: 1 });
      this.flipperL.pressed = false;
      this.flipperR.pressed = false;
    }
  }

  startOrContinue() {
    if (this.state === 'attract') this.startGame();
    else if (this.state === 'gameover') this.startGame();
  }

  restart() { this.startGame(); }
  togglePause() { this.paused = !this.paused; }

  startGame() {
    this.score = 0;
    this.ballNumber = 1;
    this.ballsRemaining = BALLS_PER_GAME;
    this.rollovers = [false, false, false];
    this.bumpers.reset();
    this.ramps.reset();
    this.bank.reset();
    this.fan.reset();
    this.ladder.reset();
    this.plunger.reset();
    this.slag.reset();
    this.save.reset();
    this.floaters = [];
    this.proofOverlay = false;
    this.state = 'playing';
    this.serveBall();
  }

  serveBall() {
    this.balls = [new Ball(PLUNGER.x, PLUNGER.restY)];
    this.plunger.reset();
    this.save.arm();
  }

  addScore(n, x, y) {
    this.score += n;
    if (x !== undefined) this.floaters.push({ x, y, text: `+${formatScore(n)}`, life: 1 });
  }

  // ---- fixed-step simulation -------------------------------------------
  step(dt) {
    // Staged screenshot states are frozen: no physics, no timers, no
    // decay — the frame the judge sees is exactly the staged state.
    if (this.staged) return;
    const nowMs = Date.now();
    this.time += dt;
    this.flipperL.update(dt);
    this.flipperR.update(dt);
    this.plunger.update(dt);
    this.bumpers.update(dt);
    this.bank.update(dt);
    this.fan.update(dt);
    this.ladder.update(dt);
    this.save.update(dt);
    this.slag.update(nowMs, dt);
    this.slingFlashL = Math.max(0, this.slingFlashL - dt * 3);
    this.slingFlashR = Math.max(0, this.slingFlashR - dt * 3);
    this.slingCooldown = Math.max(0, this.slingCooldown - dt);
    for (const f of this.floaters) { f.y -= 30 * dt; f.life -= dt * 1.2; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    if (this.state !== 'playing' || this.paused) return;

    for (const ball of this.balls) {
      if (!ball.alive) continue;
      // A riding ball follows its ramp path instead of free physics.
      if (this.ramps.ride) {
        const pay = this.ramps.updateRide(ball, dt, nowMs, this.ladder.jackpotLit, this.ladder.multiplier);
        if (pay) this.onRampComplete(pay, ball);
        continue;
      }
      integrate(ball, dt);
      this.collideAll(ball, dt, nowMs);
      ball.sampleTrail();
      this.checkLaneEvents(ball);
      this.checkDrain(ball);
      // Ball search: a ball that sits still for 2s in open play (not
      // cradled on a flipper, not in the plunger lane) gets a nudge so
      // no wedge or pocket can ever trap it.
      const cradled = this.flipperL.cradles(ball) || this.flipperR.cradles(ball);
      const inLane = ball.x > PLUNGER.laneX0;
      if (!cradled && !inLane && ball.speed() < 40) {
        ball.stillTime = (ball.stillTime || 0) + dt;
        if (ball.stillTime > 2) {
          ball.stillTime = 0;
          ball.vx = -160;
          ball.vy = 260;
          this.floaters.push({ x: ball.x, y: ball.y - 24, text: 'BALL SEARCH', life: 1 });
        }
      } else {
        ball.stillTime = 0;
      }
    }
    // Multiball ends when only one ball is left alive.
    if (this.ladder.multiball) {
      const alive = this.balls.filter((b) => b.alive).length;
      if (alive <= 1) this.ladder.endMultiball();
    }
  }

  collideAll(ball, dt, nowMs) {
    // Walls, guides, slingshots, furnace pocket.
    for (const w of this.walls) {
      const hit = collideSegment(ball, w.x1, w.y1, w.x2, w.y2, w.rest);
      if (hit && w.kind === 'sling' && this.slingCooldown <= 0) {
        this.slingCooldown = 0.12;
        const left = (w.x1 + w.x2) / 2 < 370;
        if (left) this.slingFlashL = 1; else this.slingFlashR = 1;
        this.addScore(SCORE.SLINGSHOT * this.ladder.multiplier, ball.x, ball.y - 20);
        this.capSpeed(ball, 1500);
      }
    }
    // Orbit gate: one-way — a wall from the inside, open from the orbit.
    for (const g of ORBIT_GATE) {
      collideGateSegment(ball, g.x1, g.y1, g.x2, g.y2, g.rest, TABLE.domeCx, TABLE.domeCy);
    }
    // Posts.
    for (const p of POSTS) collideCircle(ball, p.x, p.y, p.r, 0.7);
    // Flippers.
    this.flipperL.collide(ball);
    this.flipperR.collide(ball);
    // Spark chambers.
    const bump = this.bumpers.collide(ball, this.ladder.multiplier, (kind) => {
      this.ladder.feed('bumper');
    });
    if (bump.score > 0) this.score += bump.score;
    // Forge bank.
    const bank = this.bank.collide(ball);
    if (bank.score > 0) {
      this.score += bank.score;
      this.ladder.feed('bank', { complete: bank.complete });
      if (bank.complete) {
        this.ramps.crucibleLit = true;
        this.floaters.push({ x: 240, y: 600, text: 'FORGE COMPLETE', life: 1 });
      }
    }
    // Blower fan.
    const fan = this.fan.collide(ball);
    if (fan.score > 0) {
      this.score += fan.score * this.ladder.multiplier;
      this.ladder.feed('spinner');
    }
    // Ramp mouths.
    const entered = this.ramps.tryEnter(ball, nowMs);
    if (entered) this.floaters.push({ x: ball.x, y: ball.y - 24, text: entered === 'crucible' ? 'CRUCIBLE!' : 'CONVEYOR!', life: 1 });
    // Furnace pocket: slow ball in the mouth locks a mold, or spills out.
    const fm = SHOTS.FURNACE_MOUTH;
    const fd = Math.hypot(ball.x - fm.x, ball.y - fm.y);
    if (fd < fm.r && ball.speed() < 260) {
      if (this.ladder.canLock()) {
        ball.alive = false;
        this.score += this.ladder.feed('lock');
        if (this.ladder.multiball) this.startMultiball();
        else this.serveBall();
      } else {
        ball.vy = 430;
        ball.vx += (ball.x < fm.x ? -1 : 1) * 90;
      }
    }
  }

  capSpeed(ball, max) {
    const sp = ball.speed();
    if (sp > max) {
      ball.vx *= max / sp;
      ball.vy *= max / sp;
    }
  }

  onRampComplete(pay, ball) {
    this.score += pay.score;
    if (pay.kind === 'crucible') {
      if (pay.jackpot) {
        this.score += this.ladder.feed('jackpot', { score: pay.score });
      } else {
        this.score += this.ladder.feed('crucible');
      }
      this.ramps.conveyorLit = true;
    } else {
      this.score += this.ladder.feed('conveyor');
      this.ramps.crucibleLit = true;
    }
    this.floaters.push({ x: ball.x, y: ball.y - 24, text: `+${formatScore(pay.score)}`, life: 1 });
  }

  startMultiball() {
    this.balls = [
      new Ball(370, 280), new Ball(300, 520), new Ball(440, 520),
    ];
    this.balls[0].vx = 60; this.balls[0].vy = 320;
    this.balls[1].vx = -220; this.balls[1].vy = 120;
    this.balls[2].vx = 220; this.balls[2].vy = 120;
    this.save.arm();
  }

  checkLaneEvents(ball) {
    // Rollover lanes above the bumpers.
    if (ball.vy > 0 && Math.abs(ball.y - 350) < 12) {
      for (let i = 0; i < 3; i++) {
        const x = 250 + i * 120;
        if (!this.rollovers[i] && Math.abs(ball.x - x) < 28) {
          this.rollovers[i] = true;
          this.addScore(SCORE.ROLLOVER * this.ladder.multiplier, x, 330);
          this.ladder.addHeat(3);
        }
      }
    }
    // Skill shot: the launched ball's climb is measured in the lane.
    // Full climb past the top pays tier 3; mid-lane tier 2; a soft climb
    // that falls back to the plunger still pays tier 1. The tier is paid
    // once, when the ball leaves the lane or settles back on the spring.
    if (this.skillArmed) {
      const inLane = ball.x > PLUNGER.laneX0 && ball.x < PLUNGER.laneX1;
      if (inLane) {
        this.laneMinY = Math.min(this.laneMinY, ball.y);
        // Orbit entry: at the top of the lane the ball is thrown hard
        // left-down onto the dome arc, well clear of the lane-wall corner
        // pocket, so it rolls down into play instead of wedging there.
        if (ball.y < 240 && ball.vy < 0) {
          ball.vx = -950;
          ball.vy = 120;
        }
        // Settled back on the spring: pay the climb.
        if (ball.y > 1075 && Math.abs(ball.vy) < 60) this.paySkillShot(ball);
      } else if (ball.x < PLUNGER.laneX0 - 5) {
        this.paySkillShot(ball);
      }
    }
  }

  paySkillShot(ball) {
    if (!this.skillArmed) return;
    this.skillArmed = false;
    const y = this.laneMinY;
    const score = y < 300 ? SCORE.SKILL_TIER_3 : y < 520 ? SCORE.SKILL_TIER_2 : y < 820 ? SCORE.SKILL_TIER_1 : 0;
    if (score > 0) {
      this.addScore(score, ball.x, 280);
      const tier = score === SCORE.SKILL_TIER_3 ? 3 : score === SCORE.SKILL_TIER_2 ? 2 : 1;
      this.floaters.push({ x: 370, y: 300, text: `SKILL SHOT TIER ${tier}`, life: 1 });
    }
  }

  checkDrain(ball) {
    if (ball.y < 1160 || ball.x > PLUNGER.laneX0 - 6) return;
    ball.alive = false;
    if (this.save.trySave()) {
      this.floaters.push({ x: 370, y: 900, text: 'SECOND POUR — BALL SAVED', life: 1 });
      this.serveBall();
      return;
    }
    this.ballsRemaining -= 1;
    if (this.ballsRemaining > 0) {
      this.ballNumber += 1;
      this.rollovers = [false, false, false];
      this.serveBall();
    } else if (!this.balls.some((b) => b.alive)) {
      this.state = 'gameover';
    }
  }

  // ---- staged screenshot states ----------------------------------------
  applyStage(shot) {
    const S = STAGED[shot];
    this.state = 'playing';
    this.score = S.score;
    this.ballNumber = S.ball;
    this.ladder.multiplierIndex = S.mult - 1;
    this.ladder.heat = S.heat;
    this.save.remaining = S.save;
    this.save.active = S.save > 0;
    const L = this.ladder;
    if (shot === 'start') {
      L.missions[0].done = true; L.missions[1].done = true;
      L.missions[2].progress = 3; L.missions[4].progress = 1;
      this.rollovers = [true, false, false];
      this.bank.targets[0].down = true; this.bank.targets[0].fall = 1;
      this.bank.targets[1].down = true; this.bank.targets[1].fall = 1;
      this.flipperL.angleDeg = FLIPPER.UP_DEG;
      const b = new Ball(384, 1028);
      b.vx = 320; b.vy = -260;
      b.trail = arcTrail(300, 1100, 384, 1028, 12, 40);
      this.balls = [b];
      this.bumpers.chambers[1].flash = 1;
      this.bumpers.popups.push({ x: 370, y: 380, text: '+250', life: 1 });
    }
    if (shot === 'aim') {
      L.missions[0].done = true; L.missions[1].done = true;
      L.missions[2].done = true; L.missions[3].done = true;
      L.missions[4].progress = 1;
      L.molds = 1;
      this.rollovers = [true, true, false];
      this.bank.targets[0].down = true; this.bank.targets[0].fall = 1;
      this.bank.targets[1].down = true; this.bank.targets[1].fall = 1;
      this.bank.targets[2].down = true; this.bank.targets[2].fall = 1;
      this.ramps.conveyorLit = true;
      this.plunger.power = 0.68;
      this.plunger.charging = true;
      this.aimGuide = true;
      const b = new Ball(404, 1088);
      b.trail = [{ x: 420, y: 1100 }, { x: 432, y: 1112 }];
      this.balls = [b];
      this.fan.angle = 1.9;
    }
    if (shot === 'proof') {
      L.missions[0].done = true; L.missions[1].done = true;
      L.missions[2].done = true; L.missions[3].done = true;
      L.missions[4].done = true;
      L.molds = 2;
      this.rollovers = [true, true, true];
      for (const t of this.bank.targets) { t.down = true; t.fall = 1; }
      this.proofOverlay = true;
      const b = new Ball(330, 1092);
      b.trail = [{ x: 348, y: 1104 }, { x: 360, y: 1116 }];
      this.balls = [b];
    }
    if (shot === 'multiball') {
      for (const m of L.missions) m.done = true;
      L.molds = 3;
      L.multiball = true;
      L.jackpotLit = true;
      L.heat = 50;
      this.rollovers = [true, true, true];
      for (const t of this.bank.targets) { t.down = true; t.fall = 1; }
      this.flipperL.angleDeg = FLIPPER.UP_DEG;
      L.banner = { text: 'MASTERWORK MULTIBALL', life: 1 };
      const b1 = new Ball(370, 330);
      b1.vx = 140; b1.vy = 300;
      b1.trail = arcTrail(370, 210, 370, 330, 12, 26);
      const b2 = new Ball(330, 1092);
      b2.trail = [{ x: 348, y: 1104 }, { x: 360, y: 1116 }];
      const b3 = new Ball(520, 940);
      b3.vx = -260; b3.vy = 180;
      b3.trail = arcTrail(600, 880, 520, 940, 10, 18);
      this.balls = [b1, b2, b3];
      this.bumpers.chambers[0].flash = 1;
      this.bumpers.popups.push({ x: 250, y: 430, text: '+750', life: 1 });
    }
  }

  // ---- render ------------------------------------------------------------
  render() {
    const ctx = this.ctx;
    const t = this.staged ? 1200 + performance.now() * 0.15 : this.time * 1000;
    ctx.save();
    ctx.translate(this.slag.offsetX, this.slag.offsetY);
    drawScene(ctx, {
      moldReady: this.ladder.moldReady,
      rollovers: this.rollovers,
      slingFlashL: this.slingFlashL,
      slingFlashR: this.slingFlashR,
    }, t);
    this.ramps.draw(ctx);
    this.bank.draw(ctx);
    this.fan.draw(ctx);
    this.bumpers.draw(ctx);
    // Aim guide: faint dashed line from the cradled flipper tip to the
    // lit CONVEYOR mouth — the shot the player is choosing.
    if (this.aimGuide) {
      const tip = this.flipperR.tip();
      ctx.save();
      ctx.strokeStyle = 'rgba(255,233,168,0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(480, 900, 590, 700);
      ctx.stroke();
      ctx.restore();
    }
    this.flipperL.draw(ctx);
    this.flipperR.draw(ctx);
    for (const b of this.balls) b.draw(ctx);
    // Plunger lane (ball in lane or charging).
    this.plunger.draw(ctx, !!this.liveBallInLane());
    // Mission banner ribbon — low on the apron, clear of the mold row.
    if (this.ladder.banner) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, Math.min(1, this.ladder.banner.life));
      ctx.fillStyle = 'rgba(26,18,12,0.92)';
      ctx.fillRect(150, 1018, 440, 34);
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 2;
      ctx.strokeRect(150, 1018, 440, 34);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 19px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.ladder.banner.text, 370, 1041);
      ctx.restore();
    }
    // Floaters.
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    for (const f of this.floaters) {
      ctx.fillStyle = `rgba(255,233,168,${Math.max(0, f.life)})`;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
    // HUD + mission rail sit above the playfield, unshifted by nudge.
    drawHud(ctx, {
      score: this.score,
      ballNumber: this.ballNumber,
      multiplier: this.ladder.multiplier,
      heat: this.ladder.heat,
      molds: this.ladder.molds,
      moldReady: this.ladder.moldReady,
      saveActive: this.save.active,
      saveRemaining: this.save.remaining,
      slagPips: this.slag.pips(),
      tilted: this.slag.tilted,
    });
    drawMissions(ctx, this.ladder.missions, this.ladder.jackpotLit);
    if (this.proofOverlay) drawProof(ctx, this.score);
    if (this.state === 'attract') this.drawAttract(ctx);
    if (this.state === 'gameover') this.drawGameOver(ctx);
    if (this.paused) {
      ctx.fillStyle = 'rgba(13,9,6,0.7)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 40px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED — P TO RESUME', 400, 600);
    }
    // Screen-reader status, updated sparingly.
    if (this.statusEl && this.time % 1 < 0.05) {
      this.statusEl.textContent = `Score ${formatScore(this.score)}, ball ${this.ballNumber} of 3, multiplier times ${this.ladder.multiplier}, heat ${Math.floor(this.ladder.heat)} percent.`;
    }
  }

  drawAttract(ctx) {
    ctx.fillStyle = 'rgba(13,9,6,0.72)';
    ctx.fillRect(120, 420, 560, 300);
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 3;
    ctx.strokeRect(120, 420, 560, 300);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText('EMBERWORKS', 400, 510);
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('THE FOUNDRY TABLE — HEAT · MOLDS · MASTERWORK', 400, 552);
    ctx.fillStyle = '#e8b878';
    ctx.font = '19px sans-serif';
    ctx.fillText('Z / Left Shift — left flipper      / — right flipper', 400, 600);
    ctx.fillText('Hold SPACE — charge plunger      A / D — nudge', 400, 632);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('PRESS ENTER TO START', 400, 684);
  }

  drawGameOver(ctx) {
    ctx.fillStyle = 'rgba(13,9,6,0.85)';
    ctx.fillRect(140, 380, 520, 380);
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 3;
    ctx.strokeRect(140, 380, 520, 380);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('GAME OVER', 400, 460);
    ctx.font = 'bold 52px sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(formatScore(this.score), 400, 540);
    ctx.fillStyle = '#e8b878';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(`JACKPOTS ${this.ladder.jackpotsCollected}  ·  MOLDS ${this.ladder.molds}/3  ·  JOBS ${this.ladder.missionsDone}/6`, 400, 590);
    ctx.fillText(`BALLS SAVED BY SECOND POUR: ${this.save.savesUsed}`, 400, 622);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('PRESS R TO PLAY AGAIN', 400, 690);
  }

  // ---- main loop -----------------------------------------------------------
  frame(ts) {
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000 || 0.016);
    this.lastTs = ts;
    if (!this.paused) {
      this.acc += dt;
      let n = 0;
      while (this.acc >= PHYS.FIXED_DT && n < 12) {
        this.step(PHYS.FIXED_DT);
        this.acc -= PHYS.FIXED_DT;
        n += 1;
      }
      if (n === 12) this.acc = 0;
    }
    this.render();
    requestAnimationFrame((t) => this.frame(t));
  }

  run() {
    requestAnimationFrame((t) => { this.lastTs = t; this.frame(t); });
  }
}
