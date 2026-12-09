// Scene renderer: the foundry table in three depth layers that actually
// separate in a still — background (furnace glow, crane, chains) BEHIND
// the playfield, mid-ground forge stations, foreground table edge and
// ember spill IN FRONT of the lowest elements. One job: draw the table.
import { PALETTE, furnaceGradient, lightFor } from './palette.js';
import { TABLE, POSTS, SHOTS, PLUNGER } from './table.js';

function drawBackground(ctx, t, pulse) {
  // Deep ground.
  ctx.fillStyle = PALETTE.groundDeep;
  ctx.fillRect(0, 96, 800, 1104);
  // Furnace glow spilling from the top dome.
  const g = furnaceGradient(ctx, 370, 190, 320 + pulse * 26);
  ctx.fillStyle = g;
  ctx.fillRect(40, 96, 680, 480);
  // Foundry crane silhouette across the dome.
  ctx.strokeStyle = 'rgba(20,12,7,0.9)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(60, 210); ctx.lineTo(700, 170); ctx.lineTo(700, 150);
  ctx.moveTo(200, 196); ctx.lineTo(200, 260);
  ctx.moveTo(560, 182); ctx.lineTo(560, 250);
  ctx.stroke();
  ctx.fillStyle = 'rgba(20,12,7,0.9)';
  ctx.fillRect(180, 252, 40, 18);
  ctx.fillRect(540, 242, 40, 18);
  // Hanging chains.
  ctx.strokeStyle = 'rgba(40,26,14,0.95)';
  ctx.lineWidth = 3;
  for (const cx of [120, 250, 500, 640]) {
    ctx.beginPath();
    for (let y = 130; y < 300; y += 12) {
      ctx.moveTo(cx - 3, y); ctx.lineTo(cx + 3, y + 6);
    }
    ctx.stroke();
  }
  // Ember bed glow along the bottom third — the mid-lower playfield is
  // never a dark empty region.
  const bed = ctx.createLinearGradient(0, 900, 0, 1188);
  bed.addColorStop(0, 'rgba(255,106,26,0)');
  bed.addColorStop(1, 'rgba(255,106,26,0.28)');
  ctx.fillStyle = bed;
  ctx.fillRect(28, 900, 684, 288);
}

function drawPlayfieldBase(ctx) {
  const T = TABLE;
  // Iron playfield plate.
  ctx.fillStyle = PALETTE.ground;
  ctx.beginPath();
  ctx.moveTo(T.left, 430);
  ctx.arc(T.domeCx, T.domeCy, T.domeR, Math.PI, 0);
  ctx.lineTo(T.right, 1188);
  ctx.lineTo(T.left, 1188);
  ctx.closePath();
  ctx.fill();
  // Dome inner glow ring, with the same ORBIT GATE break as the wall
  // (gap between 315deg and 342deg), plus brass gate posts and a label
  // so the opening reads as a designed gate, not a missing rail.
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(255,179,71,0.25)';
  ctx.lineWidth = 6;
  ctx.arc(T.domeCx, T.domeCy, T.domeR - 12, Math.PI * 1.02, 5.498);
  ctx.stroke();
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(255,179,71,0.25)';
  ctx.lineWidth = 6;
  ctx.arc(T.domeCx, T.domeCy, T.domeR - 12, 5.969, Math.PI * 1.98);
  ctx.stroke();
  for (const [gx, gy] of [[603, 197], [684, 328]]) {
    ctx.beginPath();
    ctx.fillStyle = '#d9a441';
    ctx.arc(gx, gy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = '#2a1c10';
    ctx.arc(gx, gy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a6a4a';
  ctx.fillText('ORBIT', 648, 268);
  // Slag channels: glowing veins running down the mid-table.
  ctx.strokeStyle = 'rgba(255,106,26,0.5)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(180, 700); ctx.quadraticCurveTo(220, 820, 190, 940);
  ctx.moveTo(560, 700); ctx.quadraticCurveTo(520, 820, 550, 940);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,106,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(180, 700); ctx.quadraticCurveTo(220, 820, 190, 940);
  ctx.moveTo(560, 700); ctx.quadraticCurveTo(520, 820, 550, 940);
  ctx.stroke();
  // Striped heat-shields on the forge stations.
  for (const sx of [120, 620]) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,179,71,0.16)' : 'rgba(20,12,7,0.5)';
      ctx.fillRect(sx - 14, 640 + i * 14, 28, 12);
    }
  }
}

function drawFurnace(ctx, t, pulse, moldReady) {
  // GREAT FURNACE: the big glowing mouth that anchors the dome.
  const fx = 370, fy = 205;
  const glow = furnaceGradient(ctx, fx, fy, 92 + pulse * 14);
  ctx.beginPath(); ctx.fillStyle = glow;
  ctx.arc(fx, fy, 92 + pulse * 14, 0, Math.PI * 2); ctx.fill();
  // Furnace mouth: arched opening with fire inside.
  ctx.beginPath();
  ctx.moveTo(fx - 46, fy + 26);
  ctx.quadraticCurveTo(fx - 46, fy - 40, fx, fy - 46);
  ctx.quadraticCurveTo(fx + 46, fy - 40, fx + 46, fy + 26);
  ctx.closePath();
  const fire = ctx.createLinearGradient(0, fy - 46, 0, fy + 26);
  fire.addColorStop(0, '#fff8dc');
  fire.addColorStop(0.5, '#ffb347');
  fire.addColorStop(1, '#c73e00');
  ctx.fillStyle = fire;
  ctx.fill();
  ctx.beginPath();
  ctx.strokeStyle = moldReady ? '#fff3c4' : '#8a5a1d';
  ctx.lineWidth = 5;
  ctx.moveTo(fx - 46, fy + 26);
  ctx.quadraticCurveTo(fx - 46, fy - 40, fx, fy - 46);
  ctx.quadraticCurveTo(fx + 46, fy - 40, fx + 46, fy + 26);
  ctx.stroke();
  // Furnace label + lock state.
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = moldReady ? '#fff3c4' : '#e8b878';
  ctx.fillText(moldReady ? 'FURNACE — MOLD LIT' : 'GREAT FURNACE', fx, fy + 88);
  // Iron bars across the mouth.
  ctx.strokeStyle = '#2a1c10';
  ctx.lineWidth = 4;
  for (const bx of [fx - 24, fx, fx + 24]) {
    ctx.beginPath(); ctx.moveTo(bx, fy - 34); ctx.lineTo(bx, fy + 24); ctx.stroke();
  }
}

function drawSlingshots(ctx, flashL, flashR) {
  // Anvil housings: rounded bodies with a lit kick face — physical
  // objects with depth, never plain triangles.
  const drawOne = (cx, cy, mirror, flash) => {
    ctx.save();
    ctx.translate(cx, cy);
    if (mirror) ctx.scale(-1, 1);
    ctx.beginPath();
    ctx.moveTo(-52, 18);
    ctx.quadraticCurveTo(-58, -18, -20, -30);
    ctx.lineTo(28, -30);
    ctx.quadraticCurveTo(52, -22, 44, 8);
    ctx.lineTo(30, 26);
    ctx.quadraticCurveTo(0, 34, -52, 18);
    ctx.closePath();
    ctx.fillStyle = '#33241a';
    ctx.fill();
    ctx.strokeStyle = '#4a3421';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Kick face: the lit edge that actually strikes the ball.
    ctx.beginPath();
    ctx.moveTo(-52, 18);
    ctx.quadraticCurveTo(-58, -18, -20, -30);
    ctx.strokeStyle = flash > 0.3 ? '#fff3c4' : '#ffb347';
    ctx.lineWidth = 6;
    ctx.stroke();
    // Anvil top detail.
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(-34, -22, 52, 8);
    ctx.restore();
    // Label drawn un-mirrored so it never reads backwards.
    ctx.fillStyle = '#8a5a1d';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(mirror ? 'ANVIL R' : 'ANVIL L', cx, cy + 14);
  };
  drawOne(196, 980, false, flashL);
  drawOne(544, 980, true, flashR);
}

function drawForeground(ctx, t) {
  // Table edge: a brass rim along the bottom, in front of the apron.
  ctx.fillStyle = '#2e2013';
  ctx.fillRect(0, 1188, 800, 12);
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(0, 1188, 800, 3);
  // Ember glow spill across the apron.
  const spill = ctx.createLinearGradient(0, 1100, 0, 1200);
  spill.addColorStop(0, 'rgba(255,140,40,0)');
  spill.addColorStop(1, 'rgba(255,140,40,0.22)');
  ctx.fillStyle = spill;
  ctx.fillRect(28, 1100, 684, 88);
  // Heat shimmer: faint rising streaks above the ember bed.
  ctx.strokeStyle = 'rgba(255,179,71,0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const x = 120 + i * 100 + Math.sin(t * 0.001 + i) * 6;
    ctx.beginPath();
    ctx.moveTo(x, 1160);
    ctx.quadraticCurveTo(x + 8, 1100, x - 4, 1040);
    ctx.stroke();
  }
}

export function drawScene(ctx, s, t) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 0.0022);
  drawBackground(ctx, t, pulse);
  drawPlayfieldBase(ctx);
  drawFurnace(ctx, t, pulse, s.moldReady);
  // Rollover lanes above the bumpers: three lit ovals.
  ctx.textAlign = 'center';
  for (let i = 0; i < 3; i++) {
    const x = 250 + i * 120, y = 350;
    const lit = s.rollovers[i];
    ctx.beginPath();
    ctx.fillStyle = lit ? '#ffd76a' : '#241a12';
    ctx.ellipse(x, y, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.strokeStyle = lit ? '#fff3c4' : '#4a3421';
    ctx.lineWidth = 2;
    ctx.ellipse(x, y, 26, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = lit ? '#1a120c' : '#8a6a4a';
    ctx.fillText(`R${i + 1}`, x, y + 4);
  }
  drawSlingshots(ctx, s.slingFlashL, s.slingFlashR);
  // Posts.
  for (const p of POSTS) {
    ctx.beginPath();
    ctx.fillStyle = '#d9a441';
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = '#2a1c10';
    ctx.arc(p.x, p.y, p.r - 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Drain + outlane labels.
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#8a6a4a';
  ctx.fillText('OUT', 62, 1000);
  ctx.fillText('OUT', 678, 1000);
  ctx.fillText('DRAIN', 370, 1180);
  drawForeground(ctx, t);
}
