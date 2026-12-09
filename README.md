# EMBERWORKS — Foundry Pinball

A foundry at night: molten metal, brass, copper, ember glow on dark iron.
The ball is a molten gold sphere — by nature the brightest object on the
table. The progression is a heat ladder: **HEAT → MOLDS → MASTERWORK**.

## How it plays

- **Flippers:** Z / Left Shift (left), / / Right Shift (right), or click
  left / right half of the table.
- **Plunger:** hold SPACE to charge, release to launch. Full power reaches
  the top lane for a 25,000 skill shot; mid power 10,000; soft 5,000.
- **Spark chambers:** three pop bumpers, 250 × multiplier, each hit feeds
  the heat meter.
- **F-O-R-G-E bank:** five drop targets; completing the bank lights the
  CRUCIBLE ramp.
- **Ramps:** CRUCIBLE (jackpot lane) and CONVEYOR (raises the multiplier
  ×1 → ×5). Alternating ramps build a combo.
- **Blower fan:** the spinner; six spins complete the QUENCH job.
- **Six foundry jobs:** SMELT, POUR, QUENCH, HAMMER, POLISH, CAST — each
  lights an insert and feeds heat.
- **Molds:** at full heat the GREAT FURNACE mouth is lit; a slow ball in
  the mouth locks a mold. Three molds open MASTERWORK multiball (3 balls)
  with the jackpot lit on the CRUCIBLE ramp at 5×.
- **SECOND POUR:** ball save for 12s after every launch; a drain inside
  the window re-serves the ball.
- **SLAG meter:** A / D / W nudge the table; three nudges in 4s tilt it.
- **Orbit gate:** the launched ball enters the playfield through the
  one-way ORBIT gate at the upper right; a ball knocked back up through
  it returns down the shooter lane.

## Shots

1. Cover — mid-play: left flipper snapped up, ball off the tip, bumper
   flash +250, F-O down, CRUCIBLE lit.
2. Aim — ball cradled on the right flipper, aim guide to the lit
   CONVEYOR ramp, plunger at 68%.
3. Proof — the Foundry Ledger: every number sums to 520,000; high-score
   table, exactly five rows, 520,000 chasing 4th.
4. Multiball — MASTERWORK multiball, three balls in three different
   states, jackpot lit, 980,000.

Scores grow 95,000 → 310,000 → 520,000 → 980,000 across one run, ball
1 → 2 → 2 → 3.

## Structure

One job per file under `game/src/` (JavaScript only): `config.js`
(numbers), `palette.js` (the one warm palette + light levels),
`physics.js` (fixed-timestep sub-stepped circles vs segments/capsules),
`ball.js` (molten-gold ball + trail), `flipper.js` (snap + swept-capsule
collision), `table.js` (walls, orbit gate, named shots), `bumpers.js`
(spark chambers), `ramps.js` (CRUCIBLE + CONVEYOR rides), `targets.js`
(F-O-R-G-E bank), `spinner.js` (blower fan), `missions.js` (heat ladder,
jobs, molds, multiball), `plunger.js` (skill shot), `nudge.js` (SLAG),
`saves.js` (SECOND POUR), `hud.js` (HUD + proof ledger), `render.js`
(three depth layers), `input.js`, `game.js` (orchestration + staged
screenshot states), `main.js` (boot).

## Verify

- `node dev/render-shots.mjs` — renders the four screenshots live.
- `node dev/playtest.mjs` — drives the real game in Chromium.
- Run gate: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
  (twice as nobody for byte-identical output).
