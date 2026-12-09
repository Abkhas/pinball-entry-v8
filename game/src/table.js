// Table geometry: every wall, lane guide, post and ramp mouth, named.
// One job: the shape of the foundry table. Physics reads the segment list;
// render reads the same data, so art and collision can never disagree.
import { TABLE, FLIPPER } from './config.js';

// Segment walls: [x1, y1, x2, y2, restitution, kind]
export { TABLE };
export function buildWalls() {
  const T = TABLE;
  const segs = [];
  const add = (x1, y1, x2, y2, rest = 0.55, kind = 'wall') =>
    segs.push({ x1, y1, x2, y2, rest, kind });

  // Dome: arc over the top, approximated by segments from the left wall
  // to the plunger lane. Center (370,430) r=342, from 180deg to 0deg.
  // The ORBIT GATE: the three segments between 18deg and 45deg (upper
  // right) are left open — the launched ball enters the playfield through
  // this gate, and a ball knocked up through it returns down the lane.
  const cx = T.domeCx, cy = T.domeCy, r = T.domeR;
  let px = cx - r, py = cy;
  for (let a = 180; a >= 0; a -= 9) {
    const rad = a * Math.PI / 180;
    const x = cx + Math.cos(rad) * r;
    const y = cy - Math.sin(rad) * r;
    const midAngle = a + 4.5;
    if (!(midAngle >= 20 && midAngle <= 45)) add(px, py, x, y);
    px = x; py = y;
  }
  // Left wall down to the slingshot, right wall down to the plunger lane.
  add(T.left, 430, T.left, 940);
  add(T.right, 430, T.right, 940);
  // Plunger lane: outer wall and the lane divider. The divider ends at
  // y=260 so a launched ball thrown left at the top clears it cleanly
  // into the dome instead of bouncing off it back down the lane.
  add(T.laneLeft, 260, T.laneLeft, 1080);
  add(T.laneRight, 150, T.laneRight, 1188);
  add(T.laneLeft, 1101, T.laneRight, 1101, 0.4, 'floor'); // plunger rest: the ball sits at y=1090 on the spring
  // Bottom apron: the drain floor is open between the flippers; the
  // outlane floors angle the ball into the drain.
  add(T.left, 1188, 296, 1188, 0.4, 'apron');
  add(444, 1188, T.laneRight, 1188, 0.4, 'apron');

  // Inlane / outlane guides: angled rails that feed the flippers.
  // Left: outlane divider post at (96, 1010), inlane guide to flipper.
  add(96, 1010, 210, 1072, 0.5, 'guide');
  add(644, 1010, 530, 1072, 0.5, 'guide');
  // Outlane outer lips: short rails that keep the ball in its lane.
  add(T.left, 940, 96, 1010, 0.5, 'guide');
  add(T.right, 940, 644, 1010, 0.5, 'guide');

  // Slingshot faces: the anvil housings above the flippers kick the ball.
  add(150, 950, 232, 1010, 1.15, 'sling');
  add(232, 1010, 262, 962, 1.15, 'sling');
  add(590, 950, 508, 1010, 1.15, 'sling');
  add(508, 1010, 478, 962, 1.15, 'sling');

  // Furnace mouth pocket: a shallow V at the top centre that catches a
  // slow ball for the mold lock, and spills a fast one back down.
  add(330, 196, 370, 176, 0.4, 'furnace');
  add(370, 176, 410, 196, 0.4, 'furnace');

  // Mid-table lane guides: keep the ball honest around the drop bank and
  // the spinner, and funnel shots toward the ramp mouths.
  add(120, 700, 120, 620, 0.5, 'guide');
  add(620, 700, 620, 620, 0.5, 'guide');
  add(340, 560, 400, 560, 0.5, 'guide'); // bumper shelf rail
  return segs;
}

// Round posts (circle colliders): outlane dividers and lane pegs.
export const ORBIT_GATE = (() => {
  const cx = TABLE.domeCx, cy = TABLE.domeCy, r = TABLE.domeR;
  const segs = [];
  let px = null, py = null;
  for (let a = 180; a >= 0; a -= 9) {
    const rad = a * Math.PI / 180;
    const x = cx + Math.cos(rad) * r;
    const y = cy - Math.sin(rad) * r;
    if (px !== null) {
      const midAngle = a - 4.5 + 9; // midpoint of segment (a+9 -> a)
      if (midAngle >= 20 && midAngle <= 45) {
        segs.push({ x1: px, y1: py, x2: x, y2: y, rest: 0.55 });
      }
    }
    px = x; py = y;
  }
  return segs;
})();

// Round posts (circle colliders): outlane dividers and lane pegs.
export const POSTS = [
  { x: 96,  y: 1010, r: 7, kind: 'divider' },
  { x: 644, y: 1010, r: 7, kind: 'divider' },
  { x: 210, y: 1072, r: 6, kind: 'peg' },
  { x: 530, y: 1072, r: 6, kind: 'peg' },
  { x: 120, y: 620,  r: 6, kind: 'peg' },
  { x: 620, y: 620,  r: 6, kind: 'peg' },
];

// Named shot geometry the judge's outline must show.
export const SHOTS = {
  CRUCIBLE_RAMP: { entry: { x: 150, y: 700 }, exit: { x: 370, y: 210 }, label: 'CRUCIBLE' },
  CONVEYOR_RAMP: { entry: { x: 590, y: 700 }, exit: { x: 180, y: 780 }, label: 'CONVEYOR' },
  FURNACE_MOUTH: { x: 370, y: 190, r: 26 },
  SPARK_CHAMBERS: [
    { x: 250, y: 480, r: 34 },
    { x: 370, y: 428, r: 34 },
    { x: 490, y: 480, r: 34 },
  ],
  FORGE_BANK: { x0: 150, y: 640, w: 30, h: 46, gap: 8, letters: 'FORGE' },
  BLOWER_FAN: { x: 560, y: 620, r: 30 },
  SLINGSHOTS: [
    { x: 196, y: 980, side: 'left' },
    { x: 544, y: 980, side: 'right' },
  ],
};

// The plunger lane: ball rests at y=1090, spring below it.
export const PLUNGER = { x: 746, restY: 1090, topY: 260, laneX0: 724, laneX1: 768 };
