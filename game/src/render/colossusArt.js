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

function drawColossusGear(ctx, gx, gy, r, teeth, rot) {
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(rot);
  ctx.fillStyle = '#6E451E';
  ctx.strokeStyle = '#261205';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i * Math.PI) / teeth;
    const rad = i % 2 === 0 ? r : r * 0.74;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1E0E04';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Core bronze head portrait renderer centered at (cx, eyeBaseY) with width W and height H.
 * Reused on both the boss board and the Title screen backdrop.
 */
export function renderColossusHead(ctx, cx, eyeBaseY, headW, headH, opts) {
  const {
    phase = 1,
    isCharging = false,
    isDying = false,
    timeMs = 0,
    hp = 16,
    maxHp = 16,
    showBar = true,
    eyeFlash = 0,
  } = opts;
  const hw = headW / 2;
  const topY = eyeBaseY - headH * 0.84;
  const s = headW / 440;
  const damageRatio = Math.max(0, Math.min(1, 1 - hp / Math.max(1, maxHp)));

  ctx.save();

  // Warm golden dusk rim light halo behind the oval Colossus head
  const rimGrad = ctx.createRadialGradient(cx, topY + headH * 0.42, headW * 0.14, cx, topY + headH * 0.44, headW * 0.72);
  rimGrad.addColorStop(0, 'rgba(255, 206, 98, 0.52)');
  rimGrad.addColorStop(0.58, 'rgba(240, 138, 75, 0.2)');
  rimGrad.addColorStop(1, 'rgba(240, 138, 75, 0)');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.ellipse(cx, topY + headH * 0.45, headW * 0.64, headH * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cracked crown of bronze spikes rising from the domed skull plate
  const jawY = eyeBaseY + 12 * s;
  const crownY = topY + 10 * s;
  const faceW = hw * 0.88;

  ctx.save();
  const spikes = [
    [-0.56, 26, -0.35],
    [-0.32, 38, -0.15],
    [-0.08, 46, -0.04],
    [0.14, 42, 0.08],
    [0.36, 34, 0.2],
    [0.58, 24, 0.36],
  ];
  for (let i = 0; i < spikes.length; i++) {
    const [fx, sh, tilt] = spikes[i];
    const sx = cx + faceW * fx;
    const sy = crownY + Math.abs(fx) * 26 * s;
    const broken = i === 2 && (phase >= 2 || damageRatio > 0.35);
    const tipH = (broken ? sh * 0.56 : sh) * s;
    ctx.fillStyle = i < 3 ? '#DC9F4B' : '#8C5622';
    ctx.strokeStyle = '#2B1406';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(sx - 12 * s, sy + 10 * s);
    ctx.lineTo(sx + tilt * 24 * s, sy - tipH);
    ctx.lineTo(sx + 12 * s, sy + 10 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Exposed mechanical gears tucked behind the jaw recesses
  drawColossusGear(ctx, cx - faceW * 0.62, jawY - 26 * s, 20 * s, 9, timeMs * 0.0008);
  drawColossusGear(ctx, cx + faceW * 0.62, jawY - 26 * s, 20 * s, 9, -timeMs * 0.0008);
  drawColossusGear(ctx, cx - faceW * 0.44, jawY - 12 * s, 13 * s, 7, -timeMs * 0.0013);
  drawColossusGear(ctx, cx + faceW * 0.44, jawY - 12 * s, 13 * s, 7, timeMs * 0.0013);

  // Sculpted OVAL bronze face silhouette (domed skull plate, rounded temples, cheekbones, tapered jaw)
  const faceGrad = ctx.createLinearGradient(cx - faceW, crownY, cx + faceW, jawY);
  faceGrad.addColorStop(0, '#E3AE58');
  faceGrad.addColorStop(0.42, '#BA7C35');
  faceGrad.addColorStop(0.82, '#7D4B1E');
  faceGrad.addColorStop(1, '#4E2B0D');

  ctx.fillStyle = faceGrad;
  ctx.strokeStyle = '#FFE08E';
  ctx.lineWidth = 3.2 * s;

  ctx.beginPath();
  ctx.moveTo(cx, crownY);
  // Right dome -> temple -> cheekbone -> jaw -> chin
  ctx.bezierCurveTo(
    cx + faceW * 0.62, crownY,
    cx + faceW * 1.04, topY + headH * 0.24,
    cx + faceW * 0.98, topY + headH * 0.50,
  );
  ctx.bezierCurveTo(
    cx + faceW * 0.92, topY + headH * 0.76,
    cx + faceW * 0.56, jawY - 4 * s,
    cx + faceW * 0.28, jawY,
  );
  ctx.lineTo(cx - faceW * 0.28, jawY);
  // Chin -> left jaw -> left cheekbone -> left temple -> crown
  ctx.bezierCurveTo(
    cx - faceW * 0.56, jawY - 4 * s,
    cx - faceW * 0.92, topY + headH * 0.76,
    cx - faceW * 0.98, topY + headH * 0.50,
  );
  ctx.bezierCurveTo(
    cx - faceW * 1.04, topY + headH * 0.24,
    cx - faceW * 0.62, crownY,
    cx, crownY,
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner dark bronze rim definition
  ctx.strokeStyle = '#2E1606';
  ctx.lineWidth = 2.6 * s;
  ctx.stroke();

  // Sculpted Cheekbone planes (left sunlit highlight, right shadowed)
  const browY = topY + headH * 0.34;
  const sockCy = topY + headH * 0.47;
  const sockH = headH * 0.17;
  const sockW = faceW * 0.54;
  const sockOffX = faceW * 0.42;

  ctx.fillStyle = '#DF9F4D';
  ctx.beginPath();
  ctx.moveTo(cx - faceW * 0.92, sockCy + sockH * 0.35);
  ctx.quadraticCurveTo(cx - faceW * 0.56, sockCy + sockH * 0.85, cx - faceW * 0.18, sockCy + sockH * 0.98);
  ctx.lineTo(cx - faceW * 0.30, jawY - 12 * s);
  ctx.quadraticCurveTo(cx - faceW * 0.78, jawY - 22 * s, cx - faceW * 0.92, sockCy + sockH * 0.35);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#6A3D17';
  ctx.beginPath();
  ctx.moveTo(cx + faceW * 0.92, sockCy + sockH * 0.35);
  ctx.quadraticCurveTo(cx + faceW * 0.56, sockCy + sockH * 0.85, cx + faceW * 0.18, sockCy + sockH * 0.98);
  ctx.lineTo(cx + faceW * 0.30, jawY - 12 * s);
  ctx.quadraticCurveTo(cx + faceW * 0.78, jawY - 22 * s, cx + faceW * 0.92, sockCy + sockH * 0.35);
  ctx.closePath();
  ctx.fill();

  // Subtle cheekbone seam lines & temple rivets
  ctx.strokeStyle = '#3B1E09';
  ctx.lineWidth = 1.8 * s;
  ctx.beginPath();
  ctx.moveTo(cx - faceW * 0.88, sockCy + sockH * 0.55);
  ctx.quadraticCurveTo(cx - faceW * 0.52, sockCy + sockH * 0.92, cx - faceW * 0.24, jawY - 26 * s);
  ctx.moveTo(cx + faceW * 0.88, sockCy + sockH * 0.55);
  ctx.quadraticCurveTo(cx + faceW * 0.52, sockCy + sockH * 0.92, cx + faceW * 0.24, jawY - 26 * s);
  ctx.stroke();

  // Overlapping cranial & temple armor plates with rivets
  ctx.fillStyle = 'rgba(232, 178, 92, 0.34)';
  ctx.strokeStyle = '#361B08';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(cx - faceW * 0.68, topY + headH * 0.28);
  ctx.quadraticCurveTo(cx, crownY + 8 * s, cx + faceW * 0.68, topY + headH * 0.28);
  ctx.quadraticCurveTo(cx, topY + headH * 0.22, cx - faceW * 0.68, topY + headH * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Overlapping cheek & temple plates + rivets
  drawRivets(ctx, [
    [cx - faceW * 0.82, sockCy],
    [cx - faceW * 0.72, jawY - 46 * s],
    [cx - faceW * 0.52, crownY + 26 * s],
    [cx + faceW * 0.52, crownY + 26 * s],
    [cx + faceW * 0.82, sockCy],
    [cx + faceW * 0.72, jawY - 46 * s],
  ], 3.2 * s);

  // Phase 2+: glowing light leaking from armor plate seams
  if (phase >= 2 || isDying) {
    ctx.save();
    ctx.strokeStyle = phase >= 3 ? '#FFF2B2' : '#FFB940';
    ctx.shadowColor = '#FF9C24';
    ctx.shadowBlur = 10 * s;
    ctx.lineWidth = (phase >= 3 ? 3.2 : 2.2) * s;
    ctx.beginPath();
    ctx.moveTo(cx - faceW * 0.86, sockCy + sockH * 0.55);
    ctx.quadraticCurveTo(cx - faceW * 0.52, sockCy + sockH * 0.92, cx - faceW * 0.24, jawY - 26 * s);
    ctx.moveTo(cx + faceW * 0.86, sockCy + sockH * 0.55);
    ctx.quadraticCurveTo(cx + faceW * 0.52, sockCy + sockH * 0.92, cx + faceW * 0.24, jawY - 26 * s);
    ctx.moveTo(cx - faceW * 0.62, topY + headH * 0.27);
    ctx.quadraticCurveTo(cx, crownY + 12 * s, cx + faceW * 0.62, topY + headH * 0.27);
    ctx.stroke();
    ctx.restore();
  }

  // Curved overhanging Brow Ridge with stern central furrow
  ctx.fillStyle = '#D59846';
  ctx.strokeStyle = '#2E1606';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.moveTo(cx - faceW * 0.84, browY + 4 * s);
  ctx.quadraticCurveTo(cx - faceW * 0.42, browY - 16 * s, cx, browY + 8 * s);
  ctx.quadraticCurveTo(cx + faceW * 0.42, browY - 16 * s, cx + faceW * 0.84, browY + 4 * s);
  ctx.lineTo(cx + faceW * 0.76, browY + 20 * s);
  ctx.quadraticCurveTo(cx + faceW * 0.38, browY + 2 * s, cx, browY + 24 * s);
  ctx.quadraticCurveTo(cx - faceW * 0.38, browY + 2 * s, cx - faceW * 0.76, browY + 20 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cracked crown fractures (spread further as Eye takes damage / cracks)
  const crackGlow = phase >= 2 || isDying || eyeFlash > 0.1;
  ctx.strokeStyle = crackGlow ? '#FFE999' : '#2E1707';
  ctx.lineWidth = (crackGlow ? 2.8 : 2.1) * s;
  ctx.beginPath();
  ctx.moveTo(cx - faceW * 0.16, crownY + 8 * s);
  ctx.lineTo(cx - faceW * 0.08, crownY + 40 * s);
  ctx.lineTo(cx - faceW * 0.18, browY - 2 * s);
  if (damageRatio > 0.2 || phase >= 2) {
    ctx.lineTo(cx - faceW * 0.34, browY + 18 * s);
    ctx.moveTo(cx - faceW * 0.08, crownY + 40 * s);
    ctx.lineTo(cx + faceW * 0.06, browY + 4 * s);
  }
  ctx.moveTo(cx + faceW * 0.36, crownY + 18 * s);
  ctx.lineTo(cx + faceW * 0.24, crownY + 52 * s);
  if (phase >= 2 || damageRatio > 0.45) {
    ctx.lineTo(cx + faceW * 0.42, browY + 16 * s);
  }
  ctx.stroke();

  // Verdigris oxidation drips under brow & corners
  drawVerdigrisDrips(ctx, [
    [cx - faceW * 0.68, browY + 18 * s, 44, 4.0],
    [cx + faceW * 0.64, browY + 18 * s, 48, 4.2],
    [cx - faceW * 0.24, crownY + 34 * s, 28, 3.0],
  ], s);

  // Two distinct Eye Sockets:
  // LEFT eye socket (viewer left) = living active Eye of Aurex
  // RIGHT eye socket (viewer right) = dark/cracked blinded ancient socket
  const leftCx = cx - sockOffX;
  const rightCx = cx + sockOffX;

  function traceEyeSocketPath(scx) {
    const rw = sockW * 0.5;
    const rh = sockH * 0.56;
    ctx.beginPath();
    ctx.moveTo(scx - rw, sockCy + 2 * s);
    ctx.quadraticCurveTo(scx, sockCy - rh * 1.2, scx + rw, sockCy + 2 * s);
    ctx.quadraticCurveTo(scx, sockCy + rh * 1.15, scx - rw, sockCy + 2 * s);
    ctx.closePath();
  }

  // Right socket (dark / cracked blind bronze eye)
  ctx.fillStyle = '#140903';
  ctx.strokeStyle = '#3B1E09';
  ctx.lineWidth = 2.8 * s;
  traceEyeSocketPath(rightCx);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = phase >= 2 ? '#FF9A3C' : '#6A3F1A';
  ctx.lineWidth = 2.2 * s;
  ctx.beginPath();
  ctx.moveTo(rightCx - sockW * 0.28, sockCy - sockH * 0.36);
  ctx.lineTo(rightCx + 4 * s, sockCy + 2 * s);
  ctx.lineTo(rightCx - sockW * 0.14, sockCy + sockH * 0.42);
  ctx.moveTo(rightCx + 4 * s, sockCy + 2 * s);
  ctx.lineTo(rightCx + sockW * 0.32, sockCy - sockH * 0.12);
  ctx.stroke();

  // Left socket (active Eye of Aurex with clip to socket contour)
  ctx.save();
  traceEyeSocketPath(leftCx);
  ctx.fillStyle = '#180B04';
  ctx.fill();
  ctx.clip();

  const pulse = isCharging ? 0.93 + 0.11 * Math.sin(timeMs * 0.012) : 0.88 + 0.08 * Math.sin(timeMs * 0.005);
  const irisRx = sockW * (isCharging ? 0.44 : phase >= 2 ? 0.40 : 0.30) * pulse;
  const irisRy = sockH * (isCharging ? 0.66 : phase >= 2 ? 0.58 : 0.44) * pulse;

  if (!isDying) {
    const irisGrad = ctx.createRadialGradient(leftCx, sockCy, 3 * s, leftCx, sockCy, irisRx);
    irisGrad.addColorStop(0, '#FFFFFF');
    irisGrad.addColorStop(0.36, '#FFC94D');
    irisGrad.addColorStop(0.74, '#FF7A1A');
    irisGrad.addColorStop(1, 'rgba(255, 110, 20, 0)');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(leftCx, sockCy, irisRx, irisRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mechanical concentric rotating aperture rings inside the Eye
    const rot1 = timeMs * 0.0014;
    const rot2 = -timeMs * 0.0021;
    ctx.save();
    ctx.translate(leftCx, sockCy);
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.85)';
    ctx.lineWidth = 2.0 * s;
    ctx.beginPath();
    ctx.arc(0, 0, irisRy * 0.78, rot1, rot1 + Math.PI * 1.45);
    ctx.stroke();
    ctx.strokeStyle = '#4B280D';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.arc(0, 0, irisRy * 0.56, rot2, rot2 + Math.PI * 1.25);
    ctx.stroke();
    for (let k = 0; k < 6; k++) {
      const a = rot1 + (k * Math.PI) / 3;
      ctx.strokeStyle = 'rgba(255, 240, 180, 0.75)';
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * irisRy * 0.58, Math.sin(a) * irisRy * 0.58);
      ctx.lineTo(Math.cos(a) * irisRy * 0.86, Math.sin(a) * irisRy * 0.86);
      ctx.stroke();
    }
    ctx.restore();

    if (isCharging) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 244, 180, 0.9)';
      ctx.lineWidth = 2.2 * s;
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2 + timeMs * 0.0025;
        const d = (34 - ((timeMs * 0.05) % 22)) * s;
        ctx.beginPath();
        ctx.moveTo(leftCx + Math.cos(ang) * (d + 16 * s), sockCy + Math.sin(ang) * (d + 10 * s) * 0.62);
        ctx.lineTo(leftCx + Math.cos(ang) * d, sockCy + Math.sin(ang) * d * 0.62);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (phase === 1) {
      const slit = isCharging ? sockH * 0.54 : sockH * 0.14;
      const slatH = (sockH - slit) * 0.65;
      ctx.fillStyle = '#7E4F22';
      ctx.strokeStyle = '#2B1607';
      ctx.lineWidth = 2 * s;
      ctx.fillRect(leftCx - sockW * 0.52, sockCy - sockH * 0.65, sockW * 1.04, slatH);
      ctx.strokeRect(leftCx - sockW * 0.52, sockCy - sockH * 0.65, sockW * 1.04, slatH);
      ctx.fillRect(leftCx - sockW * 0.52, sockCy + slit / 2, sockW * 1.04, slatH);
      ctx.strokeRect(leftCx - sockW * 0.52, sockCy + slit / 2, sockW * 1.04, slatH);
    } else {
      // Phase 2: cracked eye; Phase 3: exposed blazing sun-core
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(leftCx, sockCy, (phase >= 3 ? 18 : 14) * s, (phase >= 3 ? 12 : 9) * s, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FFE38A';
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(leftCx - sockW * 0.42, sockCy - sockH * 0.45);
      ctx.lineTo(leftCx - sockW * 0.12, sockCy - 2 * s);
      ctx.lineTo(leftCx - sockW * 0.34, sockCy + sockH * 0.46);
      ctx.moveTo(leftCx + sockW * 0.42, sockCy - sockH * 0.42);
      ctx.lineTo(leftCx + sockW * 0.16, sockCy + 3 * s);
      ctx.lineTo(leftCx + sockW * 0.32, sockCy + sockH * 0.45);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5 * s;
    ctx.beginPath();
    ctx.moveTo(leftCx - sockW * 0.45, sockCy - sockH * 0.45);
    ctx.lineTo(leftCx + sockW * 0.45, sockCy + sockH * 0.45);
    ctx.moveTo(leftCx + sockW * 0.4, sockCy - sockH * 0.45);
    ctx.lineTo(leftCx - sockW * 0.4, sockCy + sockH * 0.45);
    ctx.stroke();
  }
  ctx.restore();

  // Phase 3: exposed glowing core in forehead + orbiting bronze fragments
  if (phase >= 3 && !isDying) {
    const coreY = crownY + 34 * s;
    const cg = ctx.createRadialGradient(cx, coreY, 2 * s, cx, coreY, 26 * s);
    cg.addColorStop(0, '#FFFFFF');
    cg.addColorStop(0.4, '#FFE07A');
    cg.addColorStop(0.75, 'rgba(255, 130, 30, 0.65)');
    cg.addColorStop(1, 'rgba(255, 110, 20, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, coreY, 26 * s, 0, Math.PI * 2);
    ctx.fill();

    for (let k = 0; k < 5; k++) {
      const ang = timeMs * 0.0016 + (k * Math.PI * 2) / 5;
      const fx = cx + Math.cos(ang) * faceW * 0.78;
      const fy = topY + headH * 0.32 + Math.sin(ang) * 28 * s;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(ang);
      ctx.fillStyle = '#D69A42';
      ctx.strokeStyle = '#2B1406';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(-7 * s, -4 * s);
      ctx.lineTo(8 * s, -2 * s);
      ctx.lineTo(4 * s, 6 * s);
      ctx.lineTo(-6 * s, 4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Reflected Gaze hit flash on the Eye
  if (eyeFlash > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, eyeFlash);
    const fg = ctx.createRadialGradient(leftCx, sockCy, 4 * s, leftCx, sockCy, sockW * 0.85);
    fg.addColorStop(0, '#FFFFFF');
    fg.addColorStop(0.45, 'rgba(255, 240, 170, 0.88)');
    fg.addColorStop(1, 'rgba(255, 180, 50, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(leftCx, sockCy, sockW * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Outer rim on active left eye socket
  ctx.strokeStyle = isCharging || phase >= 2 ? '#FFE08A' : '#4C2B10';
  ctx.lineWidth = 2.8 * s;
  traceEyeSocketPath(leftCx);
  ctx.stroke();

  // Sculpted Nose Ridge running from brow furrow down above mouth
  const noseTopY = browY + 14 * s;
  const noseTipY = sockCy + sockH * 1.15;
  ctx.fillStyle = '#DFAA58';
  ctx.strokeStyle = '#361D09';
  ctx.lineWidth = 2.2 * s;
  ctx.beginPath();
  ctx.moveTo(cx - 11 * s, noseTopY);
  ctx.lineTo(cx + 11 * s, noseTopY);
  ctx.lineTo(cx + 18 * s, noseTipY - 5 * s);
  ctx.lineTo(cx, noseTipY + 4 * s);
  ctx.lineTo(cx - 18 * s, noseTipY - 5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Nose shadow half
  ctx.fillStyle = '#8C5824';
  ctx.beginPath();
  ctx.moveTo(cx, noseTopY);
  ctx.lineTo(cx + 11 * s, noseTopY);
  ctx.lineTo(cx + 18 * s, noseTipY - 5 * s);
  ctx.lineTo(cx, noseTipY + 4 * s);
  ctx.closePath();
  ctx.fill();

  // Mouth Slit + Articulated Bronze Jaw Plate
  const mouthY = noseTipY + 16 * s;
  const mouthW = faceW * 0.56;
  ctx.fillStyle = '#180B04';
  ctx.strokeStyle = '#3D210B';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(cx - mouthW * 0.5, mouthY);
  ctx.lineTo(cx + mouthW * 0.5, mouthY);
  ctx.lineTo(cx + mouthW * 0.42, mouthY + 8 * s);
  ctx.lineTo(cx - mouthW * 0.42, mouthY + 8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Vertical grille teeth/bars inside mouth slit
  ctx.strokeStyle = '#6A411B';
  ctx.lineWidth = 1.6 * s;
  for (let gx = -0.3; gx <= 0.31; gx += 0.15) {
    ctx.beginPath();
    ctx.moveTo(cx + mouthW * gx, mouthY + 1 * s);
    ctx.lineTo(cx + mouthW * gx, mouthY + 7 * s);
    ctx.stroke();
  }

  // Chin / Jaw plate beneath mouth
  ctx.fillStyle = '#9E682B';
  ctx.strokeStyle = '#2E1606';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(cx - mouthW * 0.46, mouthY + 11 * s);
  ctx.lineTo(cx + mouthW * 0.46, mouthY + 11 * s);
  ctx.lineTo(cx + faceW * 0.25, jawY - 2 * s);
  ctx.lineTo(cx - faceW * 0.25, jawY - 2 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (showBar) {
    const barW = 160 * s;
    const barH = 10 * s;
    const bx = cx - barW / 2;
    const by = Math.max(82, topY - 14 * s);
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
export function drawColossusFace(ctx, state, cam, timeMs, animOverrides = null) {
  const eye = state.structures.find((s) => s.kind === 'eye');
  if (!eye) return;

  const pMid = tileToScreen(4.5, 0, 1, cam);
  const pLeft = tileToScreen(0, state.board.h, 0, cam);
  const pRight = tileToScreen(state.board.w, 0, 0, cam);
  const fullBoardW = Math.max(520, pRight.x - pLeft.x);
  const headW = Math.min(460, fullBoardW * 0.54);
  const headH = Math.min(285, Math.max(225, headW * 0.62));

  renderColossusHead(ctx, pMid.x - 10 * cam.scale, pMid.y + 4 * cam.scale, headW, headH, {
    phase: state.boss?.phase ?? 1,
    isCharging: (state.intents || []).some((i) => i.kind === 'gaze'),
    isDying: eye.hp <= 0 || state.phase === 'won',
    timeMs,
    hp: eye.hp,
    maxHp: eye.maxHp,
    showBar: true,
    eyeFlash: animOverrides?.eyeFlash ?? 0,
  });
}

/**
 * Draws a giant articulated bronze Colossus Hand with 4 jointed segmented fingers & knuckle plates.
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
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(2 * s, 7 * s - lift, 34 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Heavy shaded bronze gauntlet backhand
  const hg = ctx.createLinearGradient(26 * s, -52 * s, -28 * s, -16 * s);
  hg.addColorStop(0, isSlamming ? '#F2A958' : '#E3B060');
  hg.addColorStop(0.55, isSlamming ? '#C97030' : '#9E6B32');
  hg.addColorStop(1, '#4C2B10');
  ctx.fillStyle = hg;
  ctx.strokeStyle = isSlamming ? PALETTE.enemyLine : '#2B1406';
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.roundRect(-29 * s, -50 * s, 58 * s, 34 * s, 9 * s);
  ctx.fill();
  ctx.stroke();

  // Verdigris cuff band + rivets
  ctx.fillStyle = PALETTE.verdigris;
  ctx.fillRect(-26 * s, -46 * s, 52 * s, 6.5 * s);
  drawRivets(ctx, [[-21 * s, -32 * s], [21 * s, -32 * s]], 2.2 * s);

  // Raised bronze knuckle guard bar
  ctx.fillStyle = '#DFAA58';
  ctx.strokeStyle = '#2B1406';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.roundRect(-27 * s, -24 * s, 54 * s, 9 * s, 3 * s);
  ctx.fill();
  ctx.stroke();

  // 4 jointed, segmented fingers with knuckle plates gripping the board edge
  for (let i = -1.5; i <= 1.5; i += 1) {
    const fx = i * 13 * s;
    // Knuckle plate boss
    ctx.fillStyle = '#F0C676';
    ctx.strokeStyle = '#2B1406';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.arc(fx, -19.5 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Proximal phalanx
    ctx.fillStyle = '#B88142';
    ctx.fillRect(fx - 5 * s, -16 * s, 10 * s, 10 * s);
    ctx.strokeRect(fx - 5 * s, -16 * s, 10 * s, 10 * s);

    // Middle joint pin
    ctx.fillStyle = '#3B1E09';
    ctx.beginPath();
    ctx.arc(fx, -6 * s, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();

    // Distal curled claw segment gripping ledge
    ctx.fillStyle = '#875624';
    ctx.beginPath();
    ctx.roundRect(fx - 4.5 * s, -5 * s, 9 * s, 11 * s, [1 * s, 1 * s, 3 * s, 3 * s]);
    ctx.fill();
    ctx.stroke();
  }

  // Hand HP bar
  const barW = 46 * s;
  const barH = 6 * s;
  ctx.fillStyle = 'rgba(20, 12, 8, 0.92)';
  ctx.fillRect(-barW / 2 - 1, -61 * s, barW + 2, barH + 2);
  const pipW = barW / hand.maxHp;
  for (let i = 0; i < hand.maxHp; i++) {
    ctx.fillStyle = i < hand.hp ? PALETTE.enemyLine : '#3B2C22';
    ctx.fillRect(-barW / 2 + i * pipW + 0.5, -60 * s, Math.max(1.5, pipW - 1), barH);
  }

  ctx.restore();
}
