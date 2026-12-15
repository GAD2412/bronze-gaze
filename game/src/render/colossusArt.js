/**
 * Procedural monument art for AUREX, the Sleeping Colossus:
 * Multi-layered mechanical bronze guardian integrated into the north sanctum:
 * - Stepped collar & furnace torso with engraved glyphs and rotating drive gears
 * - Articulated hydraulic shoulder/elbow/forearm linkages connecting to both Hands
 * - Sculpted 3D-beveled bronze head, spiked crown, brow overhang, nose ridge, jaw grille
 * - Rotating concentric iris aperture rings, phase progression (P1 shuttered, P2 cracked,
 *   P3 exposed crown core + orbiting shrapnel), and Reflected Gaze shockwave/crack flare.
 */

import { PALETTE } from '../config.js';
import { tileAt } from '../rules/battlefield.js';
import { tileToScreen } from './isoProjection.js';
import { getAsset } from './assetLoader.js';

function drawRivets(ctx, pts, r) {
  ctx.fillStyle = '#2B1506';
  ctx.strokeStyle = '#E8B862';
  ctx.lineWidth = Math.max(0.8, r * 0.35);
  for (const [rx, ry] of pts) {
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawVerdigrisDrips(ctx, drips, scale) {
  ctx.save();
  for (const [dx, dy, len, w] of drips) {
    const g = ctx.createLinearGradient(dx, dy, dx, dy + len * scale);
    g.addColorStop(0, 'rgba(67, 158, 146, 0.85)');
    g.addColorStop(1, 'rgba(54, 126, 118, 0.15)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(dx - w * scale, dy);
    ctx.lineTo(dx + w * scale, dy);
    ctx.quadraticCurveTo(dx + w * 0.45 * scale, dy + len * 0.65 * scale, dx, dy + len * scale);
    ctx.quadraticCurveTo(dx - w * 0.55 * scale, dy + len * 0.65 * scale, dx - w * scale, dy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawColossusGear(ctx, gx, gy, r, teeth, rot, darkTint = false) {
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(rot);
  const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
  g.addColorStop(0, darkTint ? '#9A6329' : '#DFAA54');
  g.addColorStop(0.65, darkTint ? '#5F3814' : '#965E24');
  g.addColorStop(1, '#2D1606');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#1E0E04';
  ctx.lineWidth = Math.max(1.2, r * 0.08);
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i * Math.PI) / teeth;
    const rad = i % 2 === 0 ? r : r * 0.76;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner spoke cutout ring
  ctx.strokeStyle = '#241105';
  ctx.lineWidth = Math.max(1, r * 0.1);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#190B03';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEngravedSunFrieze(ctx, x1, y1, x2, y2, s, glowAlpha = 0.28) {
  ctx.save();
  ctx.strokeStyle = glowAlpha > 0.45 ? `rgba(255, 224, 130, ${glowAlpha})` : 'rgba(46, 22, 6, 0.65)';
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  const steps = 6;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const mx = x1 + (x2 - x1) * t;
    const my = y1 + (y2 - y1) * t;
    ctx.beginPath();
    ctx.moveTo(mx, my - 4 * s);
    ctx.lineTo(mx + 4 * s, my);
    ctx.lineTo(mx, my + 4 * s);
    ctx.lineTo(mx - 4 * s, my);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws the massive bronze shoulders, furnace chest armor, and articulated hydraulic arms
 * anchoring Aurex physically into the northern board wall and linking to both Hands.
 */
function drawSanctumBodyAndArms(ctx, state, cam, cx, shoulderY, headW, headH, timeMs) {
  const s = cam.scale;
  const phase = state.boss?.phase ?? 1;
  const eye = state.structures.find((st) => st.kind === 'eye');
  const isDying = (eye?.hp ?? 1) <= 0 || state.phase === 'won';
  const handL = state.structures.find((st) => st.id === 'handL');
  const handR = state.structures.find((st) => st.id === 'handR');
  const slammingL = (state.intents || []).some((i) => i.ownerId === 'handL');
  const slammingR = (state.intents || []).some((i) => i.ownerId === 'handR');

  const topLeftCorner = tileToScreen(0, 0, 1, cam);
  const topRightCorner = tileToScreen(9, 0, 1, cam);
  // Isometric ridge vector along row y=0 (from left col to right col)
  const ridgeDx = topRightCorner.x - topLeftCorner.x;
  const ridgeDy = topRightCorner.y - topLeftCorner.y;
  const ridgeLen = Math.hypot(ridgeDx, ridgeDy) || 1;
  const ux = ridgeDx / ridgeLen;
  const uy = ridgeDy / ridgeLen;

  ctx.save();

  // Heavy bronze chest / furnace armor aligned strictly along the isometric north sanctum wall
  const spanHalf = Math.min(ridgeLen * 0.42, headW * 0.68);
  const cMidX = cx;
  const cMidY = shoulderY + 14 * s;
  const wLx = cMidX - ux * spanHalf;
  const wLy = cMidY - uy * spanHalf;
  const wRx = cMidX + ux * spanHalf;
  const wRy = cMidY + uy * spanHalf;
  const torsoH = 44 * s;

  // Exposed deep shoulder turbine gears turning behind armor pauldrons
  drawColossusGear(ctx, wLx - ux * 8 * s, wLy - torsoH * 0.35, 28 * s, 11, timeMs * 0.0007, true);
  drawColossusGear(ctx, wRx + ux * 8 * s, wRy - torsoH * 0.35, 28 * s, 11, -timeMs * 0.0007, true);

  // Monumental Isometric Stepped Torso Armor Wall
  const torsoGrad = ctx.createLinearGradient(wLx, wLy - torsoH, wRx, wRy + 12 * s);
  torsoGrad.addColorStop(0, '#A56E2E');
  torsoGrad.addColorStop(0.32, '#DC9F4D');
  torsoGrad.addColorStop(0.66, '#8F5A22');
  torsoGrad.addColorStop(1, '#4B2A0E');
  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = '#241105';
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(wLx + ux * 20 * s, wLy - torsoH);
  ctx.lineTo(wRx - ux * 20 * s, wRy - torsoH);
  ctx.lineTo(wRx, wRy);
  ctx.lineTo(cMidX, cMidY + 16 * s);
  ctx.lineTo(wLx, wLy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Concentric bronze gorget collar beneath chin + glowing sun-furnace core grate
  const furnacePulse = isDying ? 0.15 : 0.65 + 0.35 * Math.sin(timeMs * 0.005 + phase);
  const fg = ctx.createRadialGradient(cMidX, cMidY - 8 * s, 4 * s, cMidX, cMidY - 8 * s, headW * 0.25);
  fg.addColorStop(0, phase >= 2 ? '#FFF6C8' : '#FFAE38');
  fg.addColorStop(0.55, `rgba(235, 110, 28, ${0.72 * furnacePulse})`);
  fg.addColorStop(1, 'rgba(60, 24, 6, 0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.ellipse(cMidX, cMidY - 8 * s, headW * 0.23, 24 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Furnace vertical armor ribs
  ctx.strokeStyle = '#2B1406';
  ctx.lineWidth = 3.0 * s;
  for (let rx = -3; rx <= 3; rx++) {
    const tX = cMidX + ux * rx * 15 * s;
    const tY = cMidY + uy * rx * 15 * s;
    ctx.beginPath();
    ctx.moveTo(tX, tY - torsoH * 0.72);
    ctx.lineTo(tX, tY + 4 * s);
    ctx.stroke();
  }

  // Carved gold/bronze frieze sloping along chest wall
  drawEngravedSunFrieze(
    ctx,
    cMidX - ux * spanHalf * 0.72,
    cMidY - uy * spanHalf * 0.72 - 6 * s,
    cMidX + ux * spanHalf * 0.72,
    cMidY + uy * spanHalf * 0.72 - 6 * s,
    s,
    phase >= 2 ? 0.68 : 0.25,
  );

  // Massive Layered Shoulder Pauldrons anchored on the isometric flanks
  const renderPauldron = (px, py, dir) => {
    ctx.save();
    ctx.translate(px, py);
    const pg = ctx.createLinearGradient(-dir * 42 * s, -34 * s, dir * 42 * s, 28 * s);
    pg.addColorStop(0, dir < 0 ? '#ECC06E' : '#BA803A');
    pg.addColorStop(0.55, '#8A5520');
    pg.addColorStop(1, '#3D200A');
    ctx.fillStyle = pg;
    ctx.strokeStyle = '#231004';
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(-36 * dir * s, -24 * s);
    ctx.quadraticCurveTo(8 * dir * s, -40 * s, 46 * dir * s, -4 * s);
    ctx.lineTo(38 * dir * s, 22 * s);
    ctx.lineTo(-32 * dir * s, 14 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = dir < 0 ? '#FFE299' : '#8C5926';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(-28 * dir * s, -18 * s);
    ctx.quadraticCurveTo(8 * dir * s, -32 * s, 38 * dir * s, -2 * s);
    ctx.stroke();

    drawRivets(ctx, [[-16 * dir * s, 6 * s], [20 * dir * s, 9 * s], [28 * dir * s, -2 * s]], 2.5 * s);
    ctx.restore();
  };

  const shL = { x: wLx + ux * 16 * s, y: wLy - torsoH * 0.56 };
  const shR = { x: wRx - ux * 16 * s, y: wRy - torsoH * 0.56 };
  renderPauldron(shL.x, shL.y, -1);
  renderPauldron(shR.x, shR.y, 1);

  // Articulated Hydraulic Mechanical Arms connecting shoulders to actual Hands at (1,1) & (8,1)
  const drawArmLinkage = (shoulderPt, hand, isSlamming, sideDir) => {
    const hx = hand ? hand.x : sideDir < 0 ? 1 : 8;
    const hy = hand ? hand.y : 1;
    const tHand = tileAt(state.board, hx, hy);
    const pHand = tileToScreen(hx, hy, tHand?.h ?? 0, cam);
    const liftY = hand && hand.hp > 0 && isSlamming ? (-14 - Math.sin(timeMs * 0.008) * 3.5) * 1.25 * s : 0;
    const wristPt = { x: pHand.x, y: pHand.y + liftY - 38 * s };

    // Dead hand -> severed sparking stump
    if (!hand || hand.hp <= 0) {
      ctx.save();
      ctx.strokeStyle = '#3B1E09';
      ctx.lineWidth = 16 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(shoulderPt.x, shoulderPt.y + 8 * s);
      ctx.lineTo(shoulderPt.x + sideDir * 24 * s, shoulderPt.y + 38 * s);
      ctx.stroke();
      ctx.fillStyle = '#FF9B38';
      ctx.beginPath();
      ctx.arc(shoulderPt.x + sideDir * 24 * s, shoulderPt.y + 38 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const elbowPt = {
      x: (shoulderPt.x + wristPt.x) * 0.5 + sideDir * 34 * s,
      y: Math.min(shoulderPt.y, wristPt.y) + Math.abs(wristPt.y - shoulderPt.y) * 0.36 - 8 * s,
    };

    const drawArmBeam = (a, b, width) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#241105';
      ctx.lineWidth = width + 4.5 * s;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      const ag = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      ag.addColorStop(0, isSlamming ? '#EE9E4A' : '#BA803A');
      ag.addColorStop(0.5, '#8F5A22');
      ag.addColorStop(1, '#583311');
      ctx.strokeStyle = ag;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Parallel copper hydraulic piston rod alongside main arm beam
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 11 * s * sideDir;
      const ny = (dx / len) * 11 * s * sideDir;
      ctx.strokeStyle = isSlamming ? '#FF6B42' : '#58A89E';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(a.x + nx, a.y + ny);
      ctx.lineTo(b.x + nx, b.y + ny);
      ctx.stroke();
      ctx.restore();
    };

    drawArmBeam(shoulderPt, elbowPt, 22 * s);
    drawArmBeam(elbowPt, wristPt, 19 * s);

    // Rotary bronze elbow gear drum
    drawColossusGear(ctx, elbowPt.x, elbowPt.y, 17 * s, 8, (sideDir * timeMs * 0.0012) + (isSlamming ? 0.6 : 0));
  };

  drawArmLinkage(shL, handL, slammingL, -1);
  drawArmLinkage(shR, handR, slammingR, 1);

  ctx.restore();
}

// Exact measured center & inner radius of Aurex's open left eye socket in aurex_head_p1/p3.webp (768x856 px)
export const AUREX_SOCKET_PX = {
  imgW: 768,
  imgH: 856,
  eyeX: 254,
  eyeY: 348,
  rx: 22,
  ry: 18,
};

export function getBustEyeMetrics(drawX, drawY, drawW, drawH) {
  return {
    x: drawX + drawW * (AUREX_SOCKET_PX.eyeX / AUREX_SOCKET_PX.imgW),
    y: drawY + drawH * (AUREX_SOCKET_PX.eyeY / AUREX_SOCKET_PX.imgH),
    rx: drawW * (AUREX_SOCKET_PX.rx / AUREX_SOCKET_PX.imgW),
    ry: drawH * (AUREX_SOCKET_PX.ry / AUREX_SOCKET_PX.imgH),
  };
}

function computeBossBustRect(pMid, fullBoardW, img) {
  const drawW = Math.min(410, fullBoardW * 0.45);
  const aspect = img ? img.height / Math.max(1, img.width) : AUREX_SOCKET_PX.imgH / AUREX_SOCKET_PX.imgW;
  const drawH = drawW * aspect;
  const cx = pMid.x + 8 * (drawW / 380);
  const bottomY = pMid.y + 42 * (drawW / 380);
  const drawX = cx - drawW * 0.5;
  const drawY = bottomY - drawH;
  return { drawX, drawY, drawW, drawH, cx, topY: drawY };
}

export function getColossusEyeAnchor(state, cam) {
  const pMid = tileToScreen(4.5, 0, 1, cam);
  const pLeft = tileToScreen(0, state.board.h, 0, cam);
  const pRight = tileToScreen(state.board.w, 0, 0, cam);
  const fullBoardW = Math.max(520, pRight.x - pLeft.x);
  const headImg = getAsset('boss', 'headP1') || getAsset('boss', 'headP3');
  if (headImg) {
    const r = computeBossBustRect(pMid, fullBoardW, headImg);
    const m = getBustEyeMetrics(r.drawX, r.drawY, r.drawW, r.drawH);
    return { x: m.x, y: m.y };
  }
  return { x: pMid.x - 42 * cam.scale, y: pMid.y - 68 * cam.scale };
}

function drawMechanicalEyeInSocket(ctx, ex, ey, rx, ry, opts, s) {
  const { phase, isCharging, isDying, timeMs, eyeFlash } = opts;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#070301';
  ctx.fill();
  ctx.clip();

  if (isDying) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(ex - rx * 0.7, ey - ry * 0.7);
    ctx.lineTo(ex + rx * 0.7, ey + ry * 0.7);
    ctx.moveTo(ex + rx * 0.7, ey - ry * 0.7);
    ctx.lineTo(ex - rx * 0.7, ey + ry * 0.7);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const pulse = isCharging ? 0.94 + 0.1 * Math.sin(timeMs * 0.012) : 0.89 + 0.07 * Math.sin(timeMs * 0.005);
  const irx = rx * (isCharging ? 1.05 : 0.96) * pulse;
  const iry = ry * (isCharging ? 1.05 : 0.96) * pulse;

  const irisGrad = ctx.createRadialGradient(ex, ey, 2 * s, ex, ey, irx);
  irisGrad.addColorStop(0, '#FFFFFF');
  irisGrad.addColorStop(0.38, '#FFC94D');
  irisGrad.addColorStop(0.75, '#FF7A1A');
  irisGrad.addColorStop(1, 'rgba(255, 110, 20, 0.05)');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.ellipse(ex, ey, irx, iry, 0, 0, Math.PI * 2);
  ctx.fill();

  const rot1 = timeMs * 0.0018;
  const rot2 = -timeMs * 0.0026;
  ctx.strokeStyle = 'rgba(255, 224, 130, 0.92)';
  ctx.lineWidth = 1.8 * s;
  ctx.beginPath();
  ctx.arc(ex, ey, Math.min(irx, iry) * 0.8, rot1, rot1 + Math.PI * 1.48);
  ctx.stroke();
  ctx.strokeStyle = '#3E2009';
  ctx.lineWidth = 2.2 * s;
  ctx.beginPath();
  ctx.arc(ex, ey, Math.min(irx, iry) * 0.54, rot2, rot2 + Math.PI * 1.3);
  ctx.stroke();

  if (phase === 1) {
    // Heavy riveted bronze shutters over the hollow socket (part when charging)
    const slit = isCharging ? ry * 0.92 : ry * 0.32;
    const slatH = ry * 1.1;
    ctx.fillStyle = '#7E4F22';
    ctx.strokeStyle = '#2B1607';
    ctx.lineWidth = 1.6 * s;
    ctx.fillRect(ex - rx, ey - slit * 0.5 - slatH, rx * 2, slatH);
    ctx.strokeRect(ex - rx, ey - slit * 0.5 - slatH, rx * 2, slatH);
    ctx.fillRect(ex - rx, ey + slit * 0.5, rx * 2, slatH);
    ctx.strokeRect(ex - rx, ey + slit * 0.5, rx * 2, slatH);
  }
  ctx.restore();

  // Outer charging convergence rays or eye flash shockwave
  if (isCharging && !isDying) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 244, 180, 0.9)';
    ctx.lineWidth = 2 * s;
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2 + timeMs * 0.0026;
      const d = (18 - ((timeMs * 0.04) % 12)) * s;
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(ang) * (d + 12 * s), ey + Math.sin(ang) * (d + 8 * s));
      ctx.lineTo(ex + Math.cos(ang) * d, ey + Math.sin(ang) * d);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (eyeFlash > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, eyeFlash);
    const fg = ctx.createRadialGradient(ex, ey, 3 * s, ex, ey, rx * 2.4);
    fg.addColorStop(0, '#FFFFFF');
    fg.addColorStop(0.45, 'rgba(255, 240, 170, 0.9)');
    fg.addColorStop(1, 'rgba(255, 180, 50, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(ex, ey, rx * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3 * eyeFlash * s;
    ctx.beginPath();
    ctx.arc(ex, ey, rx * (1.2 + (1 - eyeFlash) * 2.2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Core sculpted bronze head portrait renderer centered at (cx, eyeBaseY) with width headW and height headH.
 * Uses painted raster bust when loaded (with live glowing eye, shutters, Phase 2 cracks, Phase 3 core),
 * falling back cleanly to the procedural guardian portrait if absent.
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
    withCollar = false,
    rasterRect = null,
  } = opts;

  const headImg =
    (phase >= 3 || isDying ? getAsset('boss', 'headP3') : null) ||
    getAsset('boss', 'headP1');

  if (headImg) {
    const drawW = rasterRect ? rasterRect.drawW : headW * 0.98;
    const drawH = rasterRect ? rasterRect.drawH : drawW * (headImg.height / Math.max(1, headImg.width));
    const drawX = rasterRect ? rasterRect.drawX : cx - drawW * 0.5;
    const drawY = rasterRect ? rasterRect.drawY : eyeBaseY - drawH * 0.68;
    const s = drawW / 380;

    ctx.save();
    // Warm golden sanctuary glow behind Aurex bust
    const halo = ctx.createRadialGradient(
      drawX + drawW * 0.45,
      drawY + drawH * 0.44,
      drawW * 0.12,
      drawX + drawW * 0.45,
      drawY + drawH * 0.46,
      drawW * 0.65,
    );
    halo.addColorStop(0, phase >= 3 ? 'rgba(255, 232, 138, 0.72)' : 'rgba(255, 200, 92, 0.54)');
    halo.addColorStop(0.6, 'rgba(240, 138, 75, 0.18)');
    halo.addColorStop(1, 'rgba(240, 138, 75, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(drawX + drawW * 0.45, drawY + drawH * 0.46, drawW * 0.62, drawH * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(headImg, drawX, drawY, drawW, drawH);

    // Code-drawn active Eye strictly inside measured socket center (one eye only)
    const eyeM = getBustEyeMetrics(drawX, drawY, drawW, drawH);
    const ex = eyeM.x;
    const ey = eyeM.y;
    const rx = eyeM.rx;
    const ry = eyeM.ry;
    drawMechanicalEyeInSocket(ctx, ex, ey, rx, ry, { phase, isCharging, isDying, timeMs, eyeFlash }, s);

    // Phase 2 crack overlays drawn in code atop P1 bust
    if (phase === 2 && !isDying) {
      ctx.save();
      ctx.strokeStyle = '#FFE48C';
      ctx.shadowColor = '#FF9C24';
      ctx.shadowBlur = 8 * s;
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(ex, ey - ry * 1.1);
      ctx.lineTo(ex - 14 * s, drawY + drawH * 0.28);
      ctx.lineTo(ex + 6 * s, drawY + drawH * 0.18);
      ctx.moveTo(ex + rx * 0.8, ey + ry * 0.8);
      ctx.lineTo(drawX + drawW * 0.43, drawY + drawH * 0.56);
      ctx.stroke();
      ctx.restore();
    }

    // Phase 3 orbiting bronze fragments around cracked crown
    if (phase >= 3 && !isDying) {
      for (let k = 0; k < 6; k++) {
        const ang = timeMs * 0.0017 + (k * Math.PI * 2) / 6;
        const fx = drawX + drawW * 0.42 + Math.cos(ang) * drawW * 0.34;
        const fy = drawY + drawH * 0.32 + Math.sin(ang) * 24 * s;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(ang * 1.4);
        ctx.fillStyle = '#D69A42';
        ctx.strokeStyle = '#2B1406';
        ctx.lineWidth = 1.5 * s;
        ctx.beginPath();
        ctx.moveTo(-7 * s, -4 * s);
        ctx.lineTo(8 * s, -2 * s);
        ctx.lineTo(4 * s, 6 * s);
        ctx.lineTo(-5 * s, 4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    if (showBar) {
      const barW = 166 * s;
      const barH = 10 * s;
      const barCx = drawX + drawW * 0.44;
      const bx = barCx - barW / 2;
      const by = Math.max(76, drawY + 2 * s);
      ctx.fillStyle = 'rgba(20, 10, 5, 0.92)';
      ctx.fillRect(bx - 2, by - 2, barW + 4, barH + 4);
      const pipW = barW / maxHp;
      for (let i = 0; i < maxHp; i++) {
        ctx.fillStyle = i < hp ? (phase === 1 ? '#C08A3E' : PALETTE.enemyLine) : '#3B2516';
        ctx.fillRect(bx + i * pipW + 0.5, by, Math.max(1.5, pipW - 1), barH);
      }
      ctx.font = `700 ${Math.round(12 * s)}px Georgia, serif`;
      const label = `AUREX EYE ${hp}/${maxHp} · PHASE ${phase}`;
      const lw = ctx.measureText(label).width + 14 * s;
      ctx.fillStyle = 'rgba(22, 12, 6, 0.88)';
      ctx.beginPath();
      ctx.roundRect(barCx - lw / 2, by - 21 * s, lw, 16 * s, 4 * s);
      ctx.fill();
      ctx.fillStyle = '#FFE38A';
      ctx.textAlign = 'center';
      ctx.fillText(label, barCx, by - 8 * s);
    }

    ctx.restore();
    return;
  }

  const hw = headW / 2;
  const topY = eyeBaseY - headH * 0.84;
  const s = headW / 440;
  const damageRatio = Math.max(0, Math.min(1, 1 - hp / Math.max(1, maxHp)));

  ctx.save();

  // Monumental sun-sanctum halo behind the Colossus head
  const rimGrad = ctx.createRadialGradient(cx, topY + headH * 0.42, headW * 0.14, cx, topY + headH * 0.44, headW * 0.78);
  rimGrad.addColorStop(0, phase >= 3 ? 'rgba(255, 232, 138, 0.72)' : 'rgba(255, 206, 98, 0.56)');
  rimGrad.addColorStop(0.58, 'rgba(240, 138, 75, 0.22)');
  rimGrad.addColorStop(1, 'rgba(240, 138, 75, 0)');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.ellipse(cx, topY + headH * 0.45, headW * 0.68, headH * 0.66, 0, 0, Math.PI * 2);
  ctx.fill();

  // Optional sculpted armor shoulders/collar bust (used on Title/Victory backdrop)
  if (withCollar) {
    const cg = ctx.createLinearGradient(cx - hw * 1.35, eyeBaseY - 24 * s, cx + hw * 1.35, eyeBaseY + 64 * s);
    cg.addColorStop(0, '#C98F42');
    cg.addColorStop(0.5, '#87531E');
    cg.addColorStop(1, '#3A1E09');
    ctx.fillStyle = cg;
    ctx.strokeStyle = '#241105';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(cx - hw * 1.28, eyeBaseY + 56 * s);
    ctx.quadraticCurveTo(cx - hw * 1.24, eyeBaseY - 8 * s, cx - hw * 0.62, eyeBaseY - 12 * s);
    ctx.lineTo(cx + hw * 0.62, eyeBaseY - 12 * s);
    ctx.quadraticCurveTo(cx + hw * 1.24, eyeBaseY - 8 * s, cx + hw * 1.28, eyeBaseY + 56 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawColossusGear(ctx, cx - hw * 0.94, eyeBaseY + 14 * s, 26 * s, 9, timeMs * 0.0007, true);
    drawColossusGear(ctx, cx + hw * 0.94, eyeBaseY + 14 * s, 26 * s, 9, -timeMs * 0.0007, true);
    drawEngravedSunFrieze(ctx, cx - hw * 0.65, eyeBaseY + 28 * s, cx + hw * 0.65, eyeBaseY + 28 * s, s, 0.35);
  }

  // Cracked crown of bronze spikes rising from the domed skull plate
  const jawY = eyeBaseY + 12 * s;
  const crownY = topY + 10 * s;
  const faceW = hw * 0.88;

  ctx.save();
  const spikes = [
    [-0.58, 28, -0.35],
    [-0.34, 40, -0.15],
    [-0.10, 48, -0.04],
    [0.14, 44, 0.08],
    [0.36, 36, 0.2],
    [0.58, 26, 0.36],
  ];
  for (let i = 0; i < spikes.length; i++) {
    const [fx, sh, tilt] = spikes[i];
    const sx = cx + faceW * fx;
    const sy = crownY + Math.abs(fx) * 26 * s;
    const broken = (i === 2 || (phase >= 3 && i === 3)) && (phase >= 2 || damageRatio > 0.35);
    const tipH = (broken ? sh * 0.52 : sh) * s;
    const sg = ctx.createLinearGradient(sx - 10 * s, sy - tipH, sx + 10 * s, sy + 10 * s);
    sg.addColorStop(0, i < 3 ? '#F4C574' : '#C88D42');
    sg.addColorStop(1, '#5F3714');
    ctx.fillStyle = sg;
    ctx.strokeStyle = '#241105';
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

  // Exposed mechanical gears tucked behind jaw recesses
  drawColossusGear(ctx, cx - faceW * 0.66, jawY - 26 * s, 21 * s, 9, timeMs * 0.0009, true);
  drawColossusGear(ctx, cx + faceW * 0.66, jawY - 26 * s, 21 * s, 9, -timeMs * 0.0009, true);
  drawColossusGear(ctx, cx - faceW * 0.45, jawY - 11 * s, 14 * s, 7, -timeMs * 0.0014, true);
  drawColossusGear(ctx, cx + faceW * 0.45, jawY - 11 * s, 14 * s, 7, timeMs * 0.0014, true);

  // Sculpted OVAL bronze face silhouette with strong cylindrical shading (warm sun left, deep umber right)
  const faceGrad = ctx.createLinearGradient(cx - faceW, crownY, cx + faceW, jawY);
  faceGrad.addColorStop(0, '#EDC06E');
  faceGrad.addColorStop(0.28, '#CE8E3F');
  faceGrad.addColorStop(0.68, '#8E5722');
  faceGrad.addColorStop(1, '#47250B');

  ctx.fillStyle = faceGrad;
  ctx.strokeStyle = '#FFE08E';
  ctx.lineWidth = 3.2 * s;

  ctx.beginPath();
  ctx.moveTo(cx, crownY);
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

  ctx.strokeStyle = '#281305';
  ctx.lineWidth = 2.6 * s;
  ctx.stroke();

  const browY = topY + headH * 0.34;
  const sockCy = topY + headH * 0.47;
  const sockH = headH * 0.17;
  const sockW = faceW * 0.54;
  const sockOffX = faceW * 0.42;

  // Sculpted orbital recesses (give depth to brow & cheekbones)
  ctx.fillStyle = 'rgba(28, 13, 4, 0.44)';
  ctx.beginPath();
  ctx.ellipse(cx - sockOffX, sockCy + 2 * s, sockW * 0.62, sockH * 0.85, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + sockOffX, sockCy + 2 * s, sockW * 0.62, sockH * 0.85, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted Cheekbone plates (warm beveled highlight left, cast shadow right)
  ctx.fillStyle = '#E5A855';
  ctx.beginPath();
  ctx.moveTo(cx - faceW * 0.92, sockCy + sockH * 0.35);
  ctx.quadraticCurveTo(cx - faceW * 0.56, sockCy + sockH * 0.85, cx - faceW * 0.18, sockCy + sockH * 0.98);
  ctx.lineTo(cx - faceW * 0.30, jawY - 12 * s);
  ctx.quadraticCurveTo(cx - faceW * 0.78, jawY - 22 * s, cx - faceW * 0.92, sockCy + sockH * 0.35);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#5E3412';
  ctx.beginPath();
  ctx.moveTo(cx + faceW * 0.92, sockCy + sockH * 0.35);
  ctx.quadraticCurveTo(cx + faceW * 0.56, sockCy + sockH * 0.85, cx + faceW * 0.18, sockCy + sockH * 0.98);
  ctx.lineTo(cx + faceW * 0.30, jawY - 12 * s);
  ctx.quadraticCurveTo(cx + faceW * 0.78, jawY - 22 * s, cx + faceW * 0.92, sockCy + sockH * 0.35);
  ctx.closePath();
  ctx.fill();

  // Overlapping cranial helmet plate + engraved temple filigree
  ctx.fillStyle = 'rgba(244, 194, 108, 0.34)';
  ctx.strokeStyle = '#361B08';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(cx - faceW * 0.68, topY + headH * 0.28);
  ctx.quadraticCurveTo(cx, crownY + 8 * s, cx + faceW * 0.68, topY + headH * 0.28);
  ctx.quadraticCurveTo(cx, topY + headH * 0.22, cx - faceW * 0.68, topY + headH * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawEngravedSunFrieze(
    ctx,
    cx - faceW * 0.52,
    crownY + 26 * s,
    cx + faceW * 0.52,
    crownY + 26 * s,
    s,
    phase >= 2 ? 0.55 : 0.24,
  );

  // Subtle cheekbone seam lines & rivets
  ctx.strokeStyle = '#3B1E09';
  ctx.lineWidth = 1.9 * s;
  ctx.beginPath();
  ctx.moveTo(cx - faceW * 0.88, sockCy + sockH * 0.55);
  ctx.quadraticCurveTo(cx - faceW * 0.52, sockCy + sockH * 0.92, cx - faceW * 0.24, jawY - 26 * s);
  ctx.moveTo(cx + faceW * 0.88, sockCy + sockH * 0.55);
  ctx.quadraticCurveTo(cx + faceW * 0.52, sockCy + sockH * 0.92, cx + faceW * 0.24, jawY - 26 * s);
  ctx.stroke();

  drawRivets(ctx, [
    [cx - faceW * 0.82, sockCy],
    [cx - faceW * 0.72, jawY - 46 * s],
    [cx - faceW * 0.54, crownY + 28 * s],
    [cx + faceW * 0.54, crownY + 28 * s],
    [cx + faceW * 0.82, sockCy],
    [cx + faceW * 0.72, jawY - 46 * s],
  ], 3.2 * s);

  // Phase 2+: glowing molten light leaking from skull & cheekbone armor seams
  if (phase >= 2 || isDying) {
    ctx.save();
    ctx.strokeStyle = phase >= 3 ? '#FFF2B2' : '#FFB940';
    ctx.shadowColor = '#FF9C24';
    ctx.shadowBlur = 12 * s;
    ctx.lineWidth = (phase >= 3 ? 3.4 : 2.3) * s;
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

  // Curved overhanging Brow Ridge with beveled metallic gradient & stern central furrow
  const browGrad = ctx.createLinearGradient(cx - faceW * 0.8, browY - 12 * s, cx + faceW * 0.8, browY + 20 * s);
  browGrad.addColorStop(0, '#F0BE68');
  browGrad.addColorStop(0.5, '#C98A3A');
  browGrad.addColorStop(1, '#754318');
  ctx.fillStyle = browGrad;
  ctx.strokeStyle = '#281305';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.moveTo(cx - faceW * 0.84, browY + 4 * s);
  ctx.quadraticCurveTo(cx - faceW * 0.42, browY - 16 * s, cx, browY + 8 * s);
  ctx.quadraticCurveTo(cx + faceW * 0.42, browY - 16 * s, cx + faceW * 0.84, browY + 4 * s);
  ctx.lineTo(cx + faceW * 0.76, browY + 21 * s);
  ctx.quadraticCurveTo(cx + faceW * 0.38, browY + 3 * s, cx, browY + 25 * s);
  ctx.quadraticCurveTo(cx - faceW * 0.38, browY + 3 * s, cx - faceW * 0.76, browY + 21 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Structural skull cracks spreading as Eye takes damage
  const crackGlow = phase >= 2 || isDying || eyeFlash > 0.1;
  ctx.strokeStyle = crackGlow ? '#FFE999' : '#2E1707';
  ctx.lineWidth = (crackGlow ? 2.9 : 2.1) * s;
  ctx.beginPath();
  ctx.moveTo(cx - faceW * 0.16, crownY + 8 * s);
  ctx.lineTo(cx - faceW * 0.08, crownY + 40 * s);
  ctx.lineTo(cx - faceW * 0.18, browY - 2 * s);
  if (damageRatio > 0.18 || phase >= 2) {
    ctx.lineTo(cx - faceW * 0.36, browY + 18 * s);
    ctx.moveTo(cx - faceW * 0.08, crownY + 40 * s);
    ctx.lineTo(cx + faceW * 0.06, browY + 4 * s);
  }
  ctx.moveTo(cx + faceW * 0.36, crownY + 18 * s);
  ctx.lineTo(cx + faceW * 0.24, crownY + 52 * s);
  if (phase >= 2 || damageRatio > 0.42) {
    ctx.lineTo(cx + faceW * 0.44, browY + 16 * s);
  }
  if (eyeFlash > 0.15 || phase >= 3) {
    ctx.moveTo(cx - sockOffX - sockW * 0.3, browY + 12 * s);
    ctx.lineTo(cx - sockOffX - sockW * 0.56, sockCy - 6 * s);
  }
  ctx.stroke();

  // Verdigris oxidation drips under brow & forehead
  drawVerdigrisDrips(ctx, [
    [cx - faceW * 0.68, browY + 18 * s, 46, 4.2],
    [cx + faceW * 0.64, browY + 18 * s, 50, 4.2],
    [cx - faceW * 0.24, crownY + 34 * s, 30, 3.0],
    [cx + faceW * 0.26, crownY + 38 * s, 24, 2.6],
  ], s);

  const leftCx = cx - sockOffX;
  const rightCx = cx + sockOffX;

  function traceEyeSocketPath(scx) {
    const rw = sockW * 0.5;
    const rh = sockH * 0.58;
    ctx.beginPath();
    ctx.moveTo(scx - rw, sockCy + 2 * s);
    ctx.quadraticCurveTo(scx, sockCy - rh * 1.24, scx + rw, sockCy + 2 * s);
    ctx.quadraticCurveTo(scx, sockCy + rh * 1.18, scx - rw, sockCy + 2 * s);
    ctx.closePath();
  }

  // Right socket (blinded ancient bronze socket — cracks leak ember glow in P2+)
  ctx.fillStyle = '#120702';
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

  // Left socket: Great mechanical Eye of Aurex
  ctx.save();
  traceEyeSocketPath(leftCx);
  ctx.fillStyle = '#140802';
  ctx.fill();
  ctx.clip();

  const pulse = isCharging ? 0.94 + 0.1 * Math.sin(timeMs * 0.012) : 0.89 + 0.07 * Math.sin(timeMs * 0.005);
  const irisRx = sockW * (isCharging ? 0.45 : phase >= 2 ? 0.42 : 0.31) * pulse;
  const irisRy = sockH * (isCharging ? 0.68 : phase >= 2 ? 0.60 : 0.46) * pulse;

  if (!isDying) {
    const irisGrad = ctx.createRadialGradient(leftCx, sockCy, 3 * s, leftCx, sockCy, irisRx);
    irisGrad.addColorStop(0, '#FFFFFF');
    irisGrad.addColorStop(0.35, '#FFC94D');
    irisGrad.addColorStop(0.72, '#FF7A1A');
    irisGrad.addColorStop(1, 'rgba(255, 110, 20, 0)');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(leftCx, sockCy, irisRx, irisRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mechanical concentric rotating aperture rings & optical iris vanes
    const rot1 = timeMs * 0.0016;
    const rot2 = -timeMs * 0.0024;
    ctx.save();
    ctx.translate(leftCx, sockCy);
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.9)';
    ctx.lineWidth = 2.1 * s;
    ctx.beginPath();
    ctx.arc(0, 0, irisRy * 0.82, rot1, rot1 + Math.PI * 1.48);
    ctx.stroke();
    ctx.strokeStyle = '#3E2009';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.arc(0, 0, irisRy * 0.56, rot2, rot2 + Math.PI * 1.3);
    ctx.stroke();
    for (let k = 0; k < 8; k++) {
      const a = rot1 + (k * Math.PI) / 4;
      ctx.strokeStyle = 'rgba(255, 244, 190, 0.78)';
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * irisRy * 0.56, Math.sin(a) * irisRy * 0.56);
      ctx.lineTo(Math.cos(a + 0.25) * irisRy * 0.9, Math.sin(a + 0.25) * irisRy * 0.9);
      ctx.stroke();
    }
    ctx.restore();

    if (isCharging) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 244, 180, 0.92)';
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
      // Phase 1 heavy riveted shutters clamped across eye (parting slightly when charging Gaze)
      const slit = isCharging ? sockH * 0.52 : sockH * 0.14;
      const slatH = (sockH - slit) * 0.68;
      ctx.fillStyle = '#7E4F22';
      ctx.strokeStyle = '#2B1607';
      ctx.lineWidth = 2 * s;
      ctx.fillRect(leftCx - sockW * 0.52, sockCy - sockH * 0.68, sockW * 1.04, slatH);
      ctx.strokeRect(leftCx - sockW * 0.52, sockCy - sockH * 0.68, sockW * 1.04, slatH);
      ctx.fillRect(leftCx - sockW * 0.52, sockCy + slit / 2, sockW * 1.04, slatH);
      ctx.strokeRect(leftCx - sockW * 0.52, sockCy + slit / 2, sockW * 1.04, slatH);
    } else {
      // Phase 2+: shattered shutters, bright molten pupil, radiating cracks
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

  // Outer brass socket ring
  ctx.strokeStyle = isCharging || phase >= 2 ? '#FFE08A' : '#4C2B10';
  ctx.lineWidth = 2.8 * s;
  traceEyeSocketPath(leftCx);
  ctx.stroke();

  // Phase 3: Exposed blazing forehead core + orbiting bronze fragments
  if (phase >= 3 && !isDying) {
    const coreY = crownY + 34 * s;
    const cg = ctx.createRadialGradient(cx, coreY, 2 * s, cx, coreY, 28 * s);
    cg.addColorStop(0, '#FFFFFF');
    cg.addColorStop(0.4, '#FFE07A');
    cg.addColorStop(0.75, 'rgba(255, 130, 30, 0.68)');
    cg.addColorStop(1, 'rgba(255, 110, 20, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, coreY, 28 * s, 0, Math.PI * 2);
    ctx.fill();

    for (let k = 0; k < 6; k++) {
      const ang = timeMs * 0.0017 + (k * Math.PI * 2) / 6;
      const fx = cx + Math.cos(ang) * faceW * 0.84;
      const fy = topY + headH * 0.30 + Math.sin(ang) * 30 * s;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(ang * 1.4);
      ctx.fillStyle = '#D69A42';
      ctx.strokeStyle = '#2B1406';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(-8 * s, -4 * s);
      ctx.lineTo(9 * s, -2 * s);
      ctx.lineTo(4 * s, 7 * s);
      ctx.lineTo(-6 * s, 5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Reflected Gaze hit flash & concentric shockwave on the Eye
  if (eyeFlash > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, eyeFlash);
    const fg = ctx.createRadialGradient(leftCx, sockCy, 4 * s, leftCx, sockCy, sockW * 0.92);
    fg.addColorStop(0, '#FFFFFF');
    fg.addColorStop(0.45, 'rgba(255, 240, 170, 0.92)');
    fg.addColorStop(1, 'rgba(255, 180, 50, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(leftCx, sockCy, sockW * 0.92, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = (3.5 * eyeFlash) * s;
    ctx.beginPath();
    ctx.arc(leftCx, sockCy, sockW * (0.25 + (1 - eyeFlash) * 0.72), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Sculpted beveled Nose Ridge
  const noseTopY = browY + 14 * s;
  const noseTipY = sockCy + sockH * 1.15;
  ctx.fillStyle = '#E6B260';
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

  ctx.fillStyle = '#845020';
  ctx.beginPath();
  ctx.moveTo(cx, noseTopY);
  ctx.lineTo(cx + 11 * s, noseTopY);
  ctx.lineTo(cx + 18 * s, noseTipY - 5 * s);
  ctx.lineTo(cx, noseTipY + 4 * s);
  ctx.closePath();
  ctx.fill();

  // Mouth Slit + Internal Furnace Teeth Grille + Articulated Jaw Plate
  const mouthY = noseTipY + 16 * s;
  const mouthW = faceW * 0.56;
  ctx.fillStyle = '#180B04';
  ctx.strokeStyle = '#3D210B';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(cx - mouthW * 0.5, mouthY);
  ctx.lineTo(cx + mouthW * 0.5, mouthY);
  ctx.lineTo(cx + mouthW * 0.42, mouthY + 9 * s);
  ctx.lineTo(cx - mouthW * 0.42, mouthY + 9 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (phase >= 2 || isCharging) {
    ctx.fillStyle = 'rgba(255, 160, 40, 0.55)';
    ctx.fillRect(cx - mouthW * 0.35, mouthY + 2 * s, mouthW * 0.7, 5 * s);
  }

  ctx.strokeStyle = '#6A411B';
  ctx.lineWidth = 1.6 * s;
  for (let gx = -0.3; gx <= 0.31; gx += 0.15) {
    ctx.beginPath();
    ctx.moveTo(cx + mouthW * gx, mouthY + 1 * s);
    ctx.lineTo(cx + mouthW * gx, mouthY + 8 * s);
    ctx.stroke();
  }

  const jawG = ctx.createLinearGradient(cx - mouthW * 0.4, mouthY + 11 * s, cx + mouthW * 0.4, jawY);
  jawG.addColorStop(0, '#C78E42');
  jawG.addColorStop(0.55, '#8F5922');
  jawG.addColorStop(1, '#4C2A0E');
  ctx.fillStyle = jawG;
  ctx.strokeStyle = '#281305';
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
    const barW = 166 * s;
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
 * Draws the Colossus upper torso, articulated arms, and head anchored behind the top edge of the boss board.
 */
export function drawColossusFace(ctx, state, cam, timeMs, animOverrides = null) {
  const eye = state.structures.find((s) => s.kind === 'eye');
  if (!eye) return;

  const pMid = tileToScreen(4.5, 0, 1, cam);
  const pLeft = tileToScreen(0, state.board.h, 0, cam);
  const pRight = tileToScreen(state.board.w, 0, 0, cam);
  const fullBoardW = Math.max(520, pRight.x - pLeft.x);
  const headW = Math.min(440, fullBoardW * 0.50);
  const headH = Math.min(268, Math.max(210, headW * 0.61));
  const headCx = pMid.x - 10 * cam.scale;
  const shoulderY = pMid.y + 8 * cam.scale;

  const headImg = getAsset('boss', 'headP1');
  if (headImg) {
    const rasterRect = computeBossBustRect(pMid, fullBoardW, headImg);
    renderColossusHead(ctx, headCx, shoulderY - 8 * cam.scale, headW, headH, {
      phase: state.boss?.phase ?? 1,
      isCharging: (state.intents || []).some((i) => i.kind === 'gaze'),
      isDying: eye.hp <= 0 || state.phase === 'won',
      timeMs,
      hp: eye.hp,
      maxHp: eye.maxHp,
      showBar: true,
      eyeFlash: animOverrides?.eyeFlash ?? 0,
      rasterRect,
    });
    return;
  }

  drawSanctumBodyAndArms(ctx, state, cam, headCx, shoulderY, headW, headH, timeMs);

  renderColossusHead(ctx, headCx, shoulderY - 8 * cam.scale, headW, headH, {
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

  const handImg = getAsset('boss', hand.id === 'handL' ? 'handL' : 'handR');
  if (handImg) {
    const dw = 78 * s;
    const dh = dw * (handImg.height / Math.max(1, handImg.width));
    ctx.save();
    ctx.translate(p.x, p.y + lift);

    ctx.fillStyle = isSlamming ? 'rgba(255, 75, 46, 0.34)' : 'rgba(0, 0, 0, 0.44)';
    ctx.beginPath();
    ctx.ellipse(2 * s, 7 * s - lift, 34 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(handImg, -dw * 0.5, -dh + 18 * s, dw, dh);

    const barW = 46 * s;
    const barH = 6 * s;
    ctx.fillStyle = 'rgba(20, 12, 8, 0.92)';
    ctx.fillRect(-barW / 2 - 1, -dh + 8 * s, barW + 2, barH + 2);
    const pipW = barW / hand.maxHp;
    for (let i = 0; i < hand.maxHp; i++) {
      ctx.fillStyle = i < hand.hp ? PALETTE.enemyLine : '#3B2C22';
      ctx.fillRect(-barW / 2 + i * pipW + 0.5, -dh + 9 * s, Math.max(1.5, pipW - 1), barH);
    }
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(p.x, p.y + lift);

  // Contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(2 * s, 7 * s - lift, 34 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wrist coupling flange connecting upward into forearm
  ctx.fillStyle = '#5E3816';
  ctx.strokeStyle = '#241105';
  ctx.lineWidth = 2.2 * s;
  ctx.fillRect(-17 * s, -58 * s, 34 * s, 14 * s);
  ctx.strokeRect(-17 * s, -58 * s, 34 * s, 14 * s);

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

  // Verdigris cuff band + engraved sun boss + rivets
  ctx.fillStyle = PALETTE.verdigris;
  ctx.fillRect(-26 * s, -46 * s, 52 * s, 6.5 * s);
  ctx.fillStyle = isSlamming ? '#FF6B42' : '#DFAA54';
  ctx.beginPath();
  ctx.arc(0, -32 * s, 6 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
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
    ctx.fillStyle = '#F0C676';
    ctx.strokeStyle = '#2B1406';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.arc(fx, -19.5 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#B88142';
    ctx.fillRect(fx - 5 * s, -16 * s, 10 * s, 10 * s);
    ctx.strokeRect(fx - 5 * s, -16 * s, 10 * s, 10 * s);

    ctx.fillStyle = '#3B1E09';
    ctx.beginPath();
    ctx.arc(fx, -6 * s, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();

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
  ctx.fillRect(-barW / 2 - 1, -67 * s, barW + 2, barH + 2);
  const pipW = barW / hand.maxHp;
  for (let i = 0; i < hand.maxHp; i++) {
    ctx.fillStyle = i < hand.hp ? PALETTE.enemyLine : '#3B2C22';
    ctx.fillRect(-barW / 2 + i * pipW + 0.5, -66 * s, Math.max(1.5, pipW - 1), barH);
  }

  ctx.restore();
}
