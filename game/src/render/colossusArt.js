/**
 * Procedural art for AUREX, the Sleeping Colossus:
 * monumental bronze face across row 0, 4-tile segmented Eye (shuttered/charging/cracked/dying),
 * and giant articulated Hands on tiles (1,1) and (8,1).
 */

import { PALETTE } from '../config.js';
import { tileAt } from '../rules/battlefield.js';
import { tileToScreen } from './isoProjection.js';

/**
 * Draws the colossal bronze face spanning row 0 (cols 0..9, Eye cols 3..6).
 */
export function drawColossusFace(ctx, state, cam, timeMs) {
  const eye = state.structures.find((s) => s.kind === 'eye');
  if (!eye) return;

  const pLeft = tileToScreen(0, 0, 1, cam);
  const pMid = tileToScreen(4.5, 0, 1, cam);
  const pRight = tileToScreen(9, 0, 1, cam);
  const pEyeL = tileToScreen(3, 0, 1, cam);
  const pEyeR = tileToScreen(6, 0, 1, cam);

  const s = cam.scale;
  const phase = state.boss?.phase ?? 1;
  const isCharging = (state.intents || []).some((i) => i.kind === 'gaze');
  const isDying = eye.hp <= 0 || state.phase === 'won';

  ctx.save();

  // Monumental bronze head silhouette rising behind row 0
  const grad = ctx.createLinearGradient(pLeft.x, pMid.y - 175 * s, pRight.x, pMid.y + 20 * s);
  grad.addColorStop(0, '#D49B4B');
  grad.addColorStop(0.5, '#A66F2E');
  grad.addColorStop(1, '#5E3814');

  ctx.fillStyle = grad;
  ctx.strokeStyle = '#361D09';
  ctx.lineWidth = 3 * s;

  // Cheek plates & jaw spanning cols 0..9 along iso angle
  ctx.beginPath();
  ctx.moveTo(pLeft.x - 42 * s, pLeft.y + 8 * s);
  ctx.lineTo(pLeft.x - 24 * s, pLeft.y - 120 * s);
  ctx.lineTo(pMid.x, pMid.y - 165 * s);
  ctx.lineTo(pRight.x + 28 * s, pRight.y - 110 * s);
  ctx.lineTo(pRight.x + 42 * s, pRight.y + 12 * s);
  ctx.lineTo(pEyeR.x + 24 * s, pEyeR.y + 14 * s);
  ctx.lineTo(pEyeL.x - 24 * s, pEyeL.y + 14 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Verdigris weathering streaks
  ctx.strokeStyle = 'rgba(79, 163, 154, 0.42)';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(pLeft.x + 12 * s, pLeft.y - 84 * s);
  ctx.lineTo(pLeft.x + 26 * s, pLeft.y - 12 * s);
  ctx.moveTo(pRight.x - 16 * s, pRight.y - 76 * s);
  ctx.lineTo(pRight.x - 6 * s, pRight.y - 8 * s);
  ctx.stroke();

  // Heavy bronze brow ridge over the Eye
  ctx.fillStyle = '#C99044';
  ctx.strokeStyle = '#3D220A';
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath();
  ctx.moveTo(pEyeL.x - 42 * s, pEyeL.y - 68 * s);
  ctx.lineTo(pMid.x, pMid.y - 88 * s);
  ctx.lineTo(pEyeR.x + 42 * s, pEyeR.y - 68 * s);
  ctx.lineTo(pEyeR.x + 30 * s, pEyeR.y - 46 * s);
  ctx.lineTo(pMid.x, pMid.y - 60 * s);
  ctx.lineTo(pEyeL.x - 30 * s, pEyeL.y - 46 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Recessed Eye socket band (4 tiles wide: x=3..6)
  ctx.fillStyle = '#1C0E06';
  ctx.strokeStyle = '#5C3716';
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath();
  ctx.moveTo(pEyeL.x - 28 * s, pEyeL.y - 44 * s);
  ctx.lineTo(pEyeR.x + 28 * s, pEyeR.y - 44 * s);
  ctx.lineTo(pEyeR.x + 22 * s, pEyeR.y - 8 * s);
  ctx.lineTo(pEyeL.x - 22 * s, pEyeL.y - 8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eye interior: iris glow, shuttered / charging / cracked / dying
  const ex = (pEyeL.x + pEyeR.x) / 2;
  const ey = (pEyeL.y + pEyeR.y) / 2 - 26 * s;

  if (!isDying) {
    const pulse = 0.78 + 0.22 * Math.sin(timeMs * 0.008);
    const irisColor = isCharging || phase >= 2 ? '#FFF3B8' : '#D98E2B';
    const glowR = (isCharging ? 66 : phase >= 2 ? 54 : 34) * s * pulse;

    const irisGrad = ctx.createRadialGradient(ex, ey, 4 * s, ex, ey, glowR);
    irisGrad.addColorStop(0, '#FFFFFF');
    irisGrad.addColorStop(0.38, irisColor);
    irisGrad.addColorStop(1, 'rgba(255, 160, 40, 0)');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(ex, ey, glowR, glowR * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Converging charging rays when Gaze is queued
    if (isCharging) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 120, 0.75)';
      ctx.lineWidth = 2 * s;
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2 + timeMs * 0.002;
        const dist = (38 - ((timeMs * 0.04) % 24)) * s;
        ctx.beginPath();
        ctx.moveTo(ex + Math.cos(ang) * (dist + 18 * s), ey + Math.sin(ang) * (dist + 10 * s) * 0.5);
        ctx.lineTo(ex + Math.cos(ang) * dist, ey + Math.sin(ang) * dist * 0.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Segmented bronze shutter plates in Phase 1 (shuttered)
    if (phase === 1) {
      const gap = isCharging ? 9 * s : 3 * s;
      ctx.fillStyle = '#7C4F24';
      ctx.strokeStyle = '#2B1607';
      ctx.lineWidth = 2 * s;
      // Top shutter
      ctx.fillRect(pEyeL.x - 24 * s, ey - 17 * s, pEyeR.x - pEyeL.x + 48 * s, 16 * s - gap);
      ctx.strokeRect(pEyeL.x - 24 * s, ey - 17 * s, pEyeR.x - pEyeL.x + 48 * s, 16 * s - gap);
      // Bottom shutter
      ctx.fillRect(pEyeL.x - 20 * s, ey + gap, pEyeR.x - pEyeL.x + 40 * s, 16 * s - gap);
      ctx.strokeRect(pEyeL.x - 20 * s, ey + gap, pEyeR.x - pEyeL.x + 40 * s, 16 * s - gap);
    } else {
      // Phase 2-3: broken shutter shards at edges + blazing exposed pupil slit
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 14 * s, 9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Dying fractures
    ctx.strokeStyle = '#FFC94D';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(ex - 40 * s, ey - 20 * s);
    ctx.lineTo(ex, ey);
    ctx.lineTo(ex + 45 * s, ey + 15 * s);
    ctx.moveTo(ex + 15 * s, ey - 30 * s);
    ctx.lineTo(ex - 22 * s, ey + 18 * s);
    ctx.stroke();
  }

  // Eye HP bar above brow
  const barW = 132 * s;
  const barH = 9 * s;
  const bx = pMid.x - barW / 2;
  const by = pMid.y - 108 * s;
  ctx.fillStyle = 'rgba(20, 10, 5, 0.9)';
  ctx.fillRect(bx - 2, by - 2, barW + 4, barH + 4);
  const pipW = barW / eye.maxHp;
  for (let i = 0; i < eye.maxHp; i++) {
    ctx.fillStyle = i < eye.hp ? (phase === 1 ? '#C08A3E' : PALETTE.enemyLine) : '#3B2516';
    ctx.fillRect(bx + i * pipW + 0.5, by, Math.max(1.5, pipW - 1), barH);
  }
  ctx.font = `700 ${Math.round(11 * s)}px Georgia, serif`;
  ctx.fillStyle = '#FFE38A';
  ctx.textAlign = 'center';
  ctx.fillText(`AUREX EYE ${eye.hp}/${eye.maxHp} · P${phase}`, pMid.x, by - 6 * s);

  ctx.restore();
}

/**
 * Draws a giant articulated bronze Colossus Hand on (1,1) or (8,1).
 */
export function drawColossusHand(ctx, hand, isSlamming, cam, timeMs) {
  if (!hand || hand.hp <= 0) return;
  const tile = tileAt({ w: 10, h: 9, tiles: [] }, hand.x, hand.y);
  const p = tileToScreen(hand.x, hand.y, tile?.h ?? 0, cam);
  const s = cam.scale;
  const lift = isSlamming ? (-10 - Math.sin(timeMs * 0.008) * 3) * s : 0;

  ctx.save();
  ctx.translate(p.x, p.y + lift);

  // Heavy shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(2 * s, 4 * s - lift, 28 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Palm & bronze gauntlet cuff
  ctx.fillStyle = isSlamming ? '#C97B3A' : '#9C6B35';
  ctx.strokeStyle = isSlamming ? PALETTE.enemyLine : '#361D09';
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.roundRect(-24 * s, -44 * s, 48 * s, 32 * s, 8 * s);
  ctx.fill();
  ctx.stroke();

  // 4 giant articulated fingers resting forward
  for (let i = -1.5; i <= 1.5; i += 1) {
    const fx = i * 11 * s;
    ctx.fillStyle = '#B88142';
    ctx.fillRect(fx - 4.5 * s, -16 * s, 9 * s, 19 * s);
    ctx.strokeRect(fx - 4.5 * s, -16 * s, 9 * s, 19 * s);
  }

  // Hand HP bar
  const barW = 42 * s;
  const barH = 5.5 * s;
  ctx.fillStyle = 'rgba(20, 12, 8, 0.9)';
  ctx.fillRect(-barW / 2 - 1, -55 * s, barW + 2, barH + 2);
  const pipW = barW / hand.maxHp;
  for (let i = 0; i < hand.maxHp; i++) {
    ctx.fillStyle = i < hand.hp ? PALETTE.enemyLine : '#3B2C22';
    ctx.fillRect(-barW / 2 + i * pipW + 0.5, -54 * s, Math.max(1.5, pipW - 1), barH);
  }

  ctx.restore();
}
