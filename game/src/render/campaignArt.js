/**
 * Mission vignette renderer for the 5-mission Campaign Route cards.
 * Uses cover-fit crops of the mission backdrops (no extra files), with procedural fallback.
 */

import { getAsset } from './assetLoader.js';
import { getBustEyeMetrics } from './colossusArt.js';

const MISSION_BACKDROP = {
  m1: { palette: 'sandstoneNoon', focusY: 0.24, zoom: 0.92 },
  m2: { palette: 'morningCliff', focusY: 0.32, zoom: 0.85 },
  m3: { palette: 'verdigrisHall', focusY: 0.30, zoom: 0.85 },
  m4: { palette: 'sunsetCauseway', focusY: 0.28, zoom: 0.85 },
  m5: { palette: 'goldenDusk', focusY: 0.35, zoom: 0.85 },
};

export function drawMissionVignette(canvas, missionId) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const spec = MISSION_BACKDROP[missionId] || MISSION_BACKDROP.m1;
  const bgImg = getAsset('backdrops', spec.palette);
  if (bgImg) {
    // Cover-fit crop of the mission backdrop
    const sw = bgImg.width * spec.zoom;
    const sh = Math.min(bgImg.height, sw * (h / w));
    const sx = Math.max(0, (bgImg.width - sw) * 0.5);
    const sy = Math.max(0, Math.min(bgImg.height - sh, (bgImg.height - sh) * spec.focusY));
    ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, w, h);

    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, 'rgba(18, 10, 5, 0.08)');
    shade.addColorStop(1, 'rgba(18, 10, 5, 0.34)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);

    if (missionId === 'm5') {
      const bossImg = getAsset('boss', 'headP1');
      if (bossImg) {
        const dh = h * 0.94;
        const dw = dh * (bossImg.width / Math.max(1, bossImg.height));
        const dx = (w - dw) * 0.5;
        const dy = h * 0.03;
        ctx.drawImage(bossImg, dx, dy, dw, dh);
        const { x: ex, y: ey } = getBustEyeMetrics(dx, dy, dw, dh);
        const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, 7);
        eg.addColorStop(0, '#FFFFFF');
        eg.addColorStop(0.45, '#FFC94D');
        eg.addColorStop(1, 'rgba(255, 110, 20, 0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(ex, ey, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }

  if (missionId === 'm1') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#FAF0D7');
    sky.addColorStop(1, '#CE9558');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // Temple columns + banners
    for (const [cx, cy, ch] of [[24, 16, 62], [176, 12, 66]]) {
      ctx.fillStyle = '#B8844E';
      ctx.fillRect(cx - 8, cy, 16, ch);
      ctx.fillStyle = '#B83925';
      ctx.fillRect(cx - 5, cy + 12, 10, 26);
    }
    // Sandstone yard + mirror + gold beam bend
    ctx.fillStyle = '#9E6D3B';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ctx.strokeStyle = '#FFC94D';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(42, 62); ctx.lineTo(106, 46); ctx.lineTo(148, 22);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Mirror stand
    ctx.fillStyle = '#85F0F5';
    ctx.strokeStyle = '#6E4520';
    ctx.lineWidth = 2;
    ctx.fillRect(98, 34, 16, 22);
    ctx.strokeRect(98, 34, 16, 22);
  } else if (missionId === 'm2') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#D9E5E8');
    sky.addColorStop(1, '#5D7078');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // Canyon abyss cliffs
    ctx.fillStyle = '#3C4D57';
    ctx.beginPath();
    ctx.moveTo(0, h); ctx.lineTo(0, 20); ctx.lineTo(68, 42); ctx.lineTo(54, h); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w, h); ctx.lineTo(w, 16); ctx.lineTo(w - 72, 42); ctx.lineTo(w - 58, h); ctx.closePath(); ctx.fill();
    // Rope bridge planks
    ctx.strokeStyle = '#D9B67A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 42); ctx.quadraticCurveTo(w / 2, 58, w - 48, 42);
    ctx.stroke();
    ctx.fillStyle = '#9C6B3B';
    for (let x = 58; x < w - 58; x += 14) {
      ctx.fillRect(x, 47, 10, 6);
    }
    // Solar relay beacon
    ctx.fillStyle = '#FFE38A';
    ctx.beginPath(); ctx.arc(w / 2, 26, 7, 0, Math.PI * 2); ctx.fill();
  } else if (missionId === 'm3') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1B3432');
    sky.addColorStop(1, '#31615B');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // Vaulted arches + coil towers
    ctx.fillStyle = 'rgba(130, 220, 204, 0.16)';
    for (const ax of [34, 92, 150]) {
      ctx.beginPath(); ctx.roundRect(ax, 10, 24, 54, [12, 12, 0, 0]); ctx.fill();
    }
    for (const cx of [52, 110, 166]) {
      ctx.fillStyle = '#2B5350';
      ctx.fillRect(cx - 7, 38, 14, 42);
      ctx.fillStyle = '#D67D42';
      ctx.fillRect(cx - 10, 44, 20, 4);
      ctx.fillRect(cx - 10, 52, 20, 4);
      ctx.fillStyle = '#8CF8FF';
      ctx.beginPath(); ctx.arc(cx, 35, 5, 0, Math.PI * 2); ctx.fill();
    }
    // Forked lightning arc across coils
    ctx.strokeStyle = '#8CF8FF';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(52, 35); ctx.lineTo(80, 24); ctx.lineTo(110, 35); ctx.lineTo(138, 22); ctx.lineTo(166, 35);
    ctx.stroke();
  } else if (missionId === 'm4') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#5B3E7A');
    sky.addColorStop(0.55, '#B9645B');
    sky.addColorStop(1, '#F08A4B');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // Sun disc + viaduct piers
    ctx.fillStyle = 'rgba(255, 210, 120, 0.72)';
    ctx.beginPath(); ctx.arc(w * 0.52, 34, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4B2228';
    ctx.fillRect(0, 62, w, 24);
    for (const px of [24, 72, 134, 182]) ctx.fillRect(px, 38, 14, 26);
    // Crowned Bell Captain silhouette center
    ctx.fillStyle = '#E0AD4B';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 11, 62); ctx.lineTo(w / 2 - 7, 32); ctx.lineTo(w / 2 + 7, 32); ctx.lineTo(w / 2 + 11, 62); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#C83B2B';
    ctx.fillRect(w / 2 - 16, 22, 6, 32);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#3D211D');
    sky.addColorStop(0.6, '#8F4C28');
    sky.addColorStop(1, '#D88D3E');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const bossImg = getAsset('boss', 'headP1');
    if (bossImg) {
      const dh = h * 0.92;
      const dw = dh * (bossImg.width / Math.max(1, bossImg.height));
      ctx.drawImage(bossImg, (w - dw) * 0.5, h * 0.04, dw, dh);
      const { x: ex, y: ey } = getBustEyeMetrics((w - dw) * 0.5, h * 0.04, dw, dh);
      const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, 7);
      eg.addColorStop(0, '#FFFFFF');
      eg.addColorStop(0.45, '#FFC94D');
      eg.addColorStop(1, 'rgba(255, 110, 20, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, 9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const cx = w / 2;
      const cy = 42;
      ctx.fillStyle = '#B87C36';
      ctx.strokeStyle = '#2B1406';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, cy, 42, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const eg = ctx.createRadialGradient(cx - 17, cy - 2, 2, cx - 17, cy - 2, 12);
      eg.addColorStop(0, '#FFFFFF');
      eg.addColorStop(0.4, '#FFC94D');
      eg.addColorStop(1, 'rgba(255, 110, 20, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.arc(cx - 17, cy - 2, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#180B04';
      ctx.fillRect(cx + 8, cy - 5, 18, 6);
      ctx.fillStyle = '#DFAA58';
      ctx.fillRect(cx - 3, cy - 6, 6, 16);
    }
  }
}
