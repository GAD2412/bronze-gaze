/**
 * Procedural art for AUREX, the Sleeping Colossus:
 * Giant bronze face rising behind the top edge of the board (~60% board width, ~45% canvas height),
 * cracked crown, brow ridge, nose bridge, riveted cheek plates, verdigris drips, warm dusk rim light,
 * 4-state glowing Eye band, and two articulated 4-fingered Hands.
 */

import { PALETTE } from '../config.js';
import { tileAt } from '../rules/battlefield.js';
import { tileToScreen } from './isoProjection.js';

function drawRivets(ctx, pts, r) {
  ctx.fillStyle = '#381E09';
  ctx.strokeStyle = '#DFAA58';
  ctx.lineWidth = 1;
  for (const [rx, ry] of pts) {
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawVerdigrisDrips(ctx, drips, scale) {
  ctx.save();
  ctx.fillStyle = 'rgba(79, 163, 154, 0.72)';
  for (const [dx, dy, len, w] of drips) {
    ctx.beginPath();
    ctx.moveTo(dx - w * scale, dy);
    ctx.lineTo(dx + w * scale, dy);
    ctx.quadraticCurveTo(dx + w * 0.4 * scale, dy + len * 0.65 * scale, dx, dy + len * scale);
    ctx.quadraticCurveTo(dx - w * 0.5 * scale, dy + len * 0.65 * scale, dx - w * scale, dy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Core bronze head portrait renderer centered at (cx, eyeBaseY) with width W and height H.
 * Reused on both the boss board and the Title screen backdrop.
 */
export function renderColossusHead(ctx, cx, eyeBaseY, headW, headH, opts) {
  const { phase = 1, isCharging = false, isDying = false, timeMs = 0, hp = 16, maxHp = 16, showBar = true } = opts;
  const hw = headW / 2;
  const topY = eyeBaseY - headH * 0.84;
  const s = headW / 440;

  ctx.save();

  // Warm golden dusk rim light halo behind the Colossus crown & shoulders
  const rimGrad = ctx.createRadialGradient(cx, topY + headH * 0.35, headW * 0.18, cx, topY + headH * 0.4, headW * 0.75);
  rimGrad.addColorStop(0, 'rgba(255, 206, 98, 0.48)');
  rimGrad.addColorStop(0.6, 'rgba(240, 138, 75, 0.18)');
  rimGrad.addColorStop(1, 'rgba(240, 138, 75, 0)');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.ellipse(cx, topY + headH * 0.42, headW * 0.72, headH * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base sculpted bronze head silhouette
  const faceGrad = ctx.createLinearGradient(cx - hw, topY, cx + hw, eyeBaseY + 20 * s);
  faceGrad.addColorStop(0, '#E3AE58');
  faceGrad.addColorStop(0.45, '#B07430');
  faceGrad.addColorStop(1, '#5B3412');

  ctx.fillStyle = faceGrad;
  ctx.strokeStyle = '#FFE08E';
  ctx.lineWidth = 3 * s;

  ctx.beginPath();
  ctx.moveTo(cx - hw * 0.96, eyeBaseY + 14 * s);
  ctx.lineTo(cx - hw * 0.88, topY + headH * 0.36);
  ctx.lineTo(cx - hw * 0.68, topY + headH * 0.14);
  // Cracked stepped crown crest
  ctx.lineTo(cx - hw * 0.36, topY + headH * 0.16);
  ctx.lineTo(cx - hw * 0.24, topY);
  ctx.lineTo(cx - hw * 0.04, topY + headH * 0.07);
  ctx.lineTo(cx + hw * 0.08, topY - 4 * s);
  ctx.lineTo(cx + hw * 0.34, topY + headH * 0.09);
  ctx.lineTo(cx + hw * 0.68, topY + headH * 0.14);
  ctx.lineTo(cx + hw * 0.88, topY + headH * 0.36);
  ctx.lineTo(cx + hw * 0.96, eyeBaseY + 14 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner dark bronze outline inside rim light
  ctx.strokeStyle = '#331A08';
  ctx.lineWidth = 3 * s;
  ctx.stroke();

  // Cheek plates (left sunlit, right shadowed) with bolted rivets
  ctx.fillStyle = '#C78A3C';
  ctx.beginPath();
  ctx.moveTo(cx - hw * 0.90, eyeBaseY + 10 * s);
  ctx.lineTo(cx - hw * 0.82, eyeBaseY - headH * 0.34);
  ctx.lineTo(cx - hw * 0.38, eyeBaseY - headH * 0.24);
  ctx.lineTo(cx - hw * 0.32, eyeBaseY + 14 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#73451B';
  ctx.beginPath();
  ctx.moveTo(cx + hw * 0.90, eyeBaseY + 10 * s);
  ctx.lineTo(cx + hw * 0.82, eyeBaseY - headH * 0.34);
  ctx.lineTo(cx + hw * 0.38, eyeBaseY - headH * 0.24);
  ctx.lineTo(cx + hw * 0.32, eyeBaseY + 14 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawRivets(ctx, [
    [cx - hw * 0.81, eyeBaseY - 14 * s],
    [cx - hw * 0.77, eyeBaseY - 56 * s],
    [cx - hw * 0.44, eyeBaseY - 44 * s],
    [cx + hw * 0.81, eyeBaseY - 14 * s],
    [cx + hw * 0.77, eyeBaseY - 56 * s],
    [cx + hw * 0.44, eyeBaseY - 44 * s],
  ], 3.5 * s);

  // Heavy overhanging brow ridge
  ctx.fillStyle = '#D59846';
  ctx.beginPath();
  ctx.moveTo(cx - hw * 0.78, eyeBaseY - headH * 0.48);
  ctx.lineTo(cx, eyeBaseY - headH * 0.56);
  ctx.lineTo(cx + hw * 0.78, eyeBaseY - headH * 0.48);
  ctx.lineTo(cx + hw * 0.64, eyeBaseY - headH * 0.34);
  ctx.lineTo(cx, eyeBaseY - headH * 0.40);
  ctx.lineTo(cx - hw * 0.64, eyeBaseY - headH * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cracked crown fractures
  ctx.strokeStyle = phase >= 2 || isDying ? '#FFE38A' : '#2E1707';
  ctx.lineWidth = (phase >= 2 ? 2.6 : 2.2) * s;
  ctx.beginPath();
  ctx.moveTo(cx - hw * 0.14, topY + 6 * s);
  ctx.lineTo(cx - hw * 0.06, topY + 46 * s);
  ctx.lineTo(cx - hw * 0.16, topY + 76 * s);
  ctx.moveTo(cx + hw * 0.28, topY + 26 * s);
  ctx.lineTo(cx + hw * 0.18, topY + 64 * s);
  ctx.stroke();

  // Verdigris drips from brow & cheek seams
  drawVerdigrisDrips(ctx, [
    [cx - hw * 0.66, eyeBaseY - headH * 0.35, 58, 4.5],
    [cx - hw * 0.46, eyeBaseY - headH * 0.24, 42, 3.5],
    [cx + hw * 0.58, eyeBaseY - headH * 0.34, 64, 5],
    [cx + hw * 0.22, topY + headH * 0.28, 36, 3.5],
  ], s);

  // Recessed Eye socket band
  const eyeW = hw * 1.18;
  const eyeH = headH * 0.26;
  const eyeTop = eyeBaseY - eyeH - 6 * s;
  const eyeCy = eyeTop + eyeH / 2;

  ctx.fillStyle = '#180B04';
  ctx.strokeStyle = '#523012';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.roundRect(cx - eyeW / 2, eyeTop, eyeW, eyeH, 8 * s);
  ctx.fill();
  ctx.stroke();

  // Huge glowing Iris (white core -> gold -> orange)
  const pulse = isCharging ? 0.92 + 0.12 * Math.sin(timeMs * 0.012) : 0.88 + 0.08 * Math.sin(timeMs * 0.005);
  const irisRx = eyeW * (isCharging ? 0.34 : phase >= 2 ? 0.30 : 0.22) * pulse;
  const irisRy = eyeH * (isCharging ? 0.55 : phase >= 2 ? 0.48 : 0.38) * pulse;

  if (!isDying) {
    const irisGrad = ctx.createRadialGradient(cx, eyeCy, 4 * s, cx, eyeCy, irisRx);
    irisGrad.addColorStop(0, '#FFFFFF');
    irisGrad.addColorStop(0.35, '#FFC94D');
    irisGrad.addColorStop(0.72, '#FF7A1A');
    irisGrad.addColorStop(1, 'rgba(255, 110, 20, 0)');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(cx, eyeCy, irisRx, irisRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Converging rays in charging state
    if (isCharging) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 240, 170, 0.85)';
      ctx.lineWidth = 2.4 * s;
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2 + timeMs * 0.0025;
        const d = (54 - ((timeMs * 0.06) % 34)) * s;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * (d + 24 * s), eyeCy + Math.sin(ang) * (d + 14 * s) * 0.52);
        ctx.lineTo(cx + Math.cos(ang) * d, eyeCy + Math.sin(ang) * d * 0.52);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Segmented shutter slats (shuttered / charging / cracked)
    if (phase === 1) {
      const slit = isCharging ? eyeH * 0.50 : eyeH * 0.12;
      const slatH = (eyeH - slit) / 2;
      ctx.fillStyle = '#7E4F22';
      ctx.strokeStyle = '#2B1607';
      ctx.lineWidth = 2.2 * s;
      for (const sx of [-0.46, -0.15, 0.16]) {
        const segX = cx + sx * eyeW;
        const segW = eyeW * 0.30;
        ctx.fillRect(segX, eyeTop + 2 * s, segW, slatH);
        ctx.strokeRect(segX, eyeTop + 2 * s, segW, slatH);
        ctx.fillRect(segX, eyeTop + eyeH - slatH - 2 * s, segW, slatH);
        ctx.strokeRect(segX, eyeTop + eyeH - slatH - 2 * s, segW, slatH);
      }
    } else {
      // Phase 2-3: jagged crack lines + blinding molten iris
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(cx, eyeCy, 22 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FFE38A';
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.moveTo(cx - eyeW * 0.45, eyeTop);
      ctx.lineTo(cx - eyeW * 0.25, eyeCy - 4 * s);
      ctx.lineTo(cx - eyeW * 0.36, eyeTop + eyeH);
      ctx.moveTo(cx + eyeW * 0.42, eyeTop);
      ctx.lineTo(cx + eyeW * 0.22, eyeCy + 5 * s);
      ctx.lineTo(cx + eyeW * 0.35, eyeTop + eyeH);
      ctx.stroke();
    }
  } else {
    // Dying fractures bursting with light
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx - eyeW * 0.5, eyeTop - 20 * s);
    ctx.lineTo(cx, eyeCy);
    ctx.lineTo(cx + eyeW * 0.5, eyeTop + eyeH + 15 * s);
    ctx.moveTo(cx + eyeW * 0.2, eyeTop - 40 * s);
    ctx.lineTo(cx - eyeW * 0.3, eyeTop + eyeH + 20 * s);
    ctx.stroke();
  }

  // Sculpted Bronze Nose Bridge rising in front of the center of the brow/socket
  ctx.fillStyle = '#DFAA58';
  ctx.strokeStyle = '#361D09';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.moveTo(cx - 18 * s, eyeBaseY - headH * 0.42);
  ctx.lineTo(cx + 18 * s, eyeBaseY - headH * 0.42);
  ctx.lineTo(cx + 24 * s, eyeBaseY + 12 * s);
  ctx.lineTo(cx, eyeBaseY + 20 * s);
  ctx.lineTo(cx - 24 * s, eyeBaseY + 12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Nose shadow half
  ctx.fillStyle = '#8C5824';
  ctx.beginPath();
  ctx.moveTo(cx, eyeBaseY - headH * 0.42);
  ctx.lineTo(cx + 18 * s, eyeBaseY - headH * 0.42);
  ctx.lineTo(cx + 24 * s, eyeBaseY + 12 * s);
  ctx.lineTo(cx, eyeBaseY + 20 * s);
  ctx.closePath();
  ctx.fill();

  if (showBar) {
    const barW = 160 * s;
    const barH = 10 * s;
    const bx = cx - barW / 2;
    const by = topY - 22 * s;
    ctx.fillStyle = 'rgba(20, 10, 5, 0.92)';
    ctx.fillRect(bx - 2, by - 2, barW + 4, barH + 4);
    const pipW = barW / maxHp;
    for (let i = 0; i < maxHp; i++) {
      ctx.fillStyle = i < hp ? (phase === 1 ? '#C08A3E' : PALETTE.enemyLine) : '#3B2516';
      ctx.fillRect(bx + i * pipW + 0.5, by, Math.max(1.5, pipW - 1), barH);
    }
    ctx.font = `700 ${Math.round(12 * s)}px Georgia, serif`;
    ctx.fillStyle = '#FFE38A';
    ctx.textAlign = 'center';
    ctx.fillText(`AUREX EYE ${hp}/${maxHp} · PHASE ${phase}`, cx, by - 7 * s);
  }

  ctx.restore();
}

/**
 * Draws the Colossus head anchored behind the top edge of the boss board.
 */
export function drawColossusFace(ctx, state, cam, timeMs) {
  const eye = state.structures.find((s) => s.kind === 'eye');
  if (!eye) return;

  const pMid = tileToScreen(4.5, 0, 1, cam);
  const pLeft = tileToScreen(0, state.board.h, 0, cam);
  const pRight = tileToScreen(state.board.w, 0, 0, cam);
  const fullBoardW = Math.max(520, pRight.x - pLeft.x);
  const headW = Math.min(540, fullBoardW * 0.60);
  const headH = Math.min(350, Math.max(250, headW * 0.68));

  renderColossusHead(ctx, pMid.x, pMid.y + 10 * cam.scale, headW, headH, {
    phase: state.boss?.phase ?? 1,
    isCharging: (state.intents || []).some((i) => i.kind === 'gaze'),
    isDying: eye.hp <= 0 || state.phase === 'won',
    timeMs,
    hp: eye.hp,
    maxHp: eye.maxHp,
    showBar: true,
  });
}

/**
 * Draws a giant articulated bronze Colossus Hand with 4 segmented fingers on (1,1) or (8,1).
 */
export function drawColossusHand(ctx, hand, isSlamming, cam, timeMs) {
  if (!hand || hand.hp <= 0) return;
  const tile = tileAt({ w: 10, h: 9, tiles: [] }, hand.x, hand.y);
  const p = tileToScreen(hand.x, hand.y, tile?.h ?? 0, cam);
  const s = cam.scale * 1.25;
  const lift = isSlamming ? (-14 - Math.sin(timeMs * 0.008) * 3.5) * s : 0;

  ctx.save();
  ctx.translate(p.x, p.y + lift);

  // Contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(2 * s, 5 * s - lift, 32 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Heavy bronze gauntlet wrist & knuckles
  ctx.fillStyle = isSlamming ? '#D4823E' : '#9C6B35';
  ctx.strokeStyle = isSlamming ? PALETTE.enemyLine : '#361D09';
  ctx.lineWidth = 2.8 * s;
  ctx.beginPath();
  ctx.roundRect(-27 * s, -48 * s, 54 * s, 32 * s, 8 * s);
  ctx.fill();
  ctx.stroke();

  // Verdigris cuff band
  ctx.fillStyle = PALETTE.verdigris;
  ctx.fillRect(-24 * s, -44 * s, 48 * s, 6 * s);

  // 4 segmented bronze fingers resting onto the board corner
  for (let i = -1.5; i <= 1.5; i += 1) {
    const fx = i * 12.5 * s;
    ctx.fillStyle = '#B88142';
    ctx.strokeStyle = '#361D09';
    ctx.lineWidth = 2 * s;
    // Upper knuckle segment
    ctx.fillRect(fx - 5 * s, -18 * s, 10 * s, 11 * s);
    ctx.strokeRect(fx - 5 * s, -18 * s, 10 * s, 11 * s);
    // Lower finger tip segment
    ctx.fillStyle = '#996730';
    ctx.fillRect(fx - 4.5 * s, -7 * s, 9 * s, 11 * s);
    ctx.strokeRect(fx - 4.5 * s, -7 * s, 9 * s, 11 * s);
  }

  // Hand HP bar
  const barW = 46 * s;
  const barH = 6 * s;
  ctx.fillStyle = 'rgba(20, 12, 8, 0.92)';
  ctx.fillRect(-barW / 2 - 1, -59 * s, barW + 2, barH + 2);
  const pipW = barW / hand.maxHp;
  for (let i = 0; i < hand.maxHp; i++) {
    ctx.fillStyle = i < hand.hp ? PALETTE.enemyLine : '#3B2C22';
    ctx.fillRect(-barW / 2 + i * pipW + 0.5, -58 * s, Math.max(1.5, pipW - 1), barH);
  }

  ctx.restore();
}
