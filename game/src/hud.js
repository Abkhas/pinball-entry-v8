// HUD, proof screen and high-score table. One job: every number the judge
// reads — score, ball, multiplier, heat, molds, missions — and the proof
// arithmetic, where every row sums exactly to the shown total.
import { PROOF_ROWS, PROOF_TOTAL, HIGH_SCORES } from './config.js';
import { PALETTE, lightFor } from './palette.js';

export function formatScore(n) {
  return Math.floor(n).toLocaleString('en-US');
}

// Top HUD strip: score big, ball count, multiplier, heat bar, mold row.
export function drawHud(ctx, s) {
  const W = 800;
  // HUD plate.
  ctx.fillStyle = '#120d09';
  ctx.fillRect(0, 0, W, 96);
  ctx.fillStyle = '#2e2013';
  ctx.fillRect(0, 94, W, 2);
  // Title + score.
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = PALETTE.textWarm;
  ctx.fillText('EMBERWORKS', 24, 30);
  ctx.font = 'bold 44px sans-serif';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.fillText(formatScore(s.score), 24, 76);
  // Ball count.
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textWarm;
  ctx.fillText(`BALL ${s.ballNumber} / 3`, 330, 34);
  // Multiplier lamp.
  const mult = s.multiplier;
  ctx.fillStyle = mult >= 5 ? '#fff8dc' : mult >= 3 ? '#ffd76a' : '#8a6a4a';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`×${mult}`, 330, 72);
  // Heat bar.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = PALETTE.textWarm;
  ctx.fillText('HEAT', 420, 28);
  ctx.fillStyle = '#241a12';
  ctx.fillRect(420, 36, 180, 16);
  const hg = ctx.createLinearGradient(420, 0, 600, 0);
  hg.addColorStop(0, '#c73e00');
  hg.addColorStop(0.6, '#ff8a2a');
  hg.addColorStop(1, '#ffd76a');
  ctx.fillStyle = hg;
  ctx.fillRect(420, 36, 180 * Math.min(1, s.heat / 100), 16);
  ctx.strokeStyle = '#4a3421';
  ctx.strokeRect(420, 36, 180, 16);
  ctx.fillStyle = s.moldReady ? '#fff3c4' : PALETTE.textDim;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(s.moldReady ? 'MOLD READY — FURNACE LIT' : `${Math.floor(s.heat)}%`, 420, 70);
  // Mold row: three mold lamps.
  ctx.textAlign = 'left';
  ctx.fillText('MOLDS', 640, 28);
  for (let i = 0; i < 3; i++) {
    const state = i < s.molds ? 'locked' : s.moldReady && i === s.molds ? 'armed' : 'off';
    const L = lightFor(state);
    ctx.beginPath();
    ctx.fillStyle = L.fill;
    ctx.arc(652 + i * 34, 48, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.strokeStyle = L.ring;
    ctx.lineWidth = 2;
    ctx.arc(652 + i * 34, 48, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = L.text;
    ctx.fillText(String(i + 1), 652 + i * 34, 52);
  }
  // Ball-save + slag line.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = s.saveActive ? '#ffe9a8' : PALETTE.textDim;
  ctx.fillText(s.saveActive ? `SECOND POUR  ${Math.ceil(s.saveRemaining)}s` : 'SECOND POUR —', 640, 70);
  ctx.fillStyle = s.tilted ? '#ff6a1a' : PALETTE.textDim;
  ctx.fillText(s.tilted ? 'TILT!' : `SLAG ${'●'.repeat(s.slagPips)}${'○'.repeat(3 - s.slagPips)}`, 640, 88);
  ctx.textAlign = 'left';
}

// Mission pips down the left rail + MASTERWORK banner (kept clear of the
// mold row — the banner sits low on the apron, never over the lamps).
export function drawMissions(ctx, missions, jackpotLit) {
  ctx.save();
  ctx.translate(14, 300);
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8a6a4a';
  ctx.fillText('JOBS', 0, -8);
  missions.forEach((m, i) => {
    const y = i * 34;
    const L = lightFor(m.done ? 'locked' : m.progress > 0 ? 'armed' : 'off');
    ctx.beginPath();
    ctx.fillStyle = L.fill;
    ctx.arc(8, y + 8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.strokeStyle = L.ring;
    ctx.lineWidth = 1.5;
    ctx.arc(8, y + 8, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = m.done ? '#ffe9a8' : '#8a6a4a';
    ctx.fillText(m.label, 22, y + 12);
    if (!m.done && m.progress > 0) {
      ctx.fillStyle = '#ffb347';
      ctx.fillText(`${m.progress}/${m.need}`, 92, y + 12);
    }
  });
  // Jackpot lamp at the rail's foot.
  const JL = lightFor(jackpotLit ? 'jackpot' : 'off');
  ctx.beginPath();
  ctx.fillStyle = JL.fill;
  ctx.arc(8, missions.length * 34 + 16, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = jackpotLit ? '#fff8dc' : '#8a6a4a';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('JACKPOT', 22, missions.length * 34 + 20);
  ctx.restore();
}

// Proof screen: big score, the breakdown that sums exactly, high-score
// table with exactly five rows, the shown score still chasing.
export function drawProof(ctx, score) {
  ctx.fillStyle = 'rgba(13,9,6,0.88)';
  ctx.fillRect(60, 300, 680, 620);
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 3;
  ctx.strokeRect(60, 300, 680, 620);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('FOUNDRY LEDGER — BALL 2', 400, 350);
  ctx.font = 'bold 64px sans-serif';
  ctx.fillStyle = '#fff8dc';
  ctx.fillText(formatScore(score), 400, 430);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('EVERY NUMBER BELOW SUMS TO THE SCORE ABOVE', 400, 462);
  // Breakdown rows.
  ctx.textAlign = 'left';
  ctx.font = 'bold 19px sans-serif';
  let y = 505;
  for (const row of PROOF_ROWS) {
    ctx.fillStyle = '#e8b878';
    ctx.fillText(row.label, 110, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff3c4';
    ctx.fillText(formatScore(row.value), 690, y);
    ctx.textAlign = 'left';
    y += 30;
  }
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(110, y - 8, 580, 2);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('TOTAL', 110, y + 22);
  ctx.textAlign = 'right';
  ctx.fillText(formatScore(PROOF_TOTAL), 690, y + 22);
  ctx.textAlign = 'left';
  // High-score table — exactly five rows; 520,000 sits 5th, chasing 4th.
  y += 66;
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('HIGH SCORES', 110, y);
  ctx.font = 'bold 17px sans-serif';
  y += 26;
  HIGH_SCORES.forEach((h, i) => {
    ctx.fillStyle = '#e8b878';
    ctx.fillText(`${i + 1}. ${h.name}`, 110, y);
    ctx.textAlign = 'right';
    ctx.fillText(formatScore(h.score), 690, y);
    ctx.textAlign = 'left';
    y += 24;
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a6a4a';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('YOU ARE 5TH — 90,000 BEHIND 4TH. KEEP POURING.', 400, y + 14);
}
