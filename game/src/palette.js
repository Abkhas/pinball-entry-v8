// EMBERWORKS palette: one warm light on dark iron. One job: every color
// the game draws, and the three light levels (off / armed / locked) plus
// jackpot, so lit vs unlit always differs in BOTH color and brightness.
export const PALETTE = {
  // Ground and iron
  page: '#0d0906',
  ground: '#17100b',
  groundDeep: '#100a07',
  iron: '#241a12',
  ironMid: '#33241a',
  ironEdge: '#4a3421',
  ironDark: '#1a120c',
  rail: '#2e2013',
  // Warm light — the single dominant family
  ember: '#ff6a1a',
  emberDeep: '#c73e00',
  amber: '#ffb347',
  gold: '#ffd76a',
  goldBright: '#fff3c4',
  ballCore: '#fff8dc',
  copper: '#c9702e',
  brass: '#d9a441',
  cream: '#fff3d6',
  // Text
  textDim: '#8a6a4a',
  textWarm: '#e8b878',
  textBright: '#ffe9a8',
};

// Light levels. Lit vs unlit differ in color AND brightness, readable at
// thumbnail size. Jackpot is a class of its own: near-white gold + halo.
export const LIGHT = {
  OFF:    { fill: '#3d2a18', glow: 'rgba(0,0,0,0)',        text: '#6b4c2e', ring: '#2a1c10' },
  ARMED:  { fill: '#ffb347', glow: 'rgba(255,179,71,0.45)', text: '#1a120c', ring: '#ff8a2a' },
  LOCKED: { fill: '#ffe9a8', glow: 'rgba(255,215,106,0.75)', text: '#1a120c', ring: '#fff3c4' },
  JACKPOT:{ fill: '#fff8dc', glow: 'rgba(255,248,220,0.9)',  text: '#3a2400', ring: '#ffffff' },
};

// Ball treatment: molten gold sphere — brightest object on the table.
// Core near-white gold, warm halo that falls off smoothly.
export const BALL_STYLE = {
  core: '#fff8dc',
  mid: '#ffd76a',
  edge: '#ff9a2a',
  halo: 'rgba(255,170,60,0.55)',
  haloFar: 'rgba(255,140,40,0.0)',
  shadow: 'rgba(0,0,0,0.35)',
  trailAlphas: [0.5, 0.32, 0.18, 0.08],
};

export function lightFor(state) {
  if (state === 'jackpot') return LIGHT.JACKPOT;
  if (state === 'locked') return LIGHT.LOCKED;
  if (state === 'armed') return LIGHT.ARMED;
  return LIGHT.OFF;
}

// Warm gradient helper: returns a vertical gradient from hot (top) to
// deep iron (bottom) across the furnace glow.
export function furnaceGradient(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
  g.addColorStop(0, 'rgba(255,248,220,0.95)');
  g.addColorStop(0.35, 'rgba(255,179,71,0.75)');
  g.addColorStop(0.7, 'rgba(255,106,26,0.35)');
  g.addColorStop(1, 'rgba(255,106,26,0)');
  return g;
}
