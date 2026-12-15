/**
 * High-contrast procedural vector sprite pre-renderer (2x offscreen canvases)
 * and HUD portraits. 3-tone shading (light, mid, shadow), crisp dark outlines,
 * warm sun-side rim highlights, and distinct silhouettes readable at 64 px.
 */

import { PALETTE } from '../config.js';

const SPRITE_W = 152;
const SPRITE_H = 172;
const CX = 76;
const BASE_Y = 148;
const INK = '#1C1109';
const RIM = '#FFE49E';

const spriteCache = new Map();

function tone3(ctx, x0, y0, x1, y1, light, mid, shadow) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, light);
  g.addColorStop(0.52, mid);
  g.addColorStop(1, shadow);
  return g;
}

function drawGear(ctx, x, y, r, teeth, fill, stroke = INK) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const ang = (i * Math.PI) / teeth;
    const rad = i % 2 === 0 ? r : r * 0.74;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2A1A0E';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShieldwright(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Flowing teal cloak (behind body)
  ctx.fillStyle = tone3(ctx, -10, -72, -40, -6, '#56BDB3', '#2F8A82', '#174E4A');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-16, -70);
  ctx.quadraticCurveTo(-38, -46, -40, -8);
  ctx.lineTo(-10, -6);
  ctx.lineTo(4, -64);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stocky greaves & boots
  ctx.fillStyle = tone3(ctx, -18, -22, 16, 0, '#78573B', '#4F3724', '#2C1D11');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-18, -22, 13, 22, 3);
  ctx.roundRect(1, -22, 13, 22, 3);
  ctx.fill();
  ctx.stroke();

  // Broad armored breastplate + pauldrons
  ctx.fillStyle = tone3(ctx, 14, -70, -22, -18, '#DFB468', '#A5753C', '#5C3B1A');
  ctx.beginPath();
  ctx.roundRect(-22, -68, 36, 48, 7);
  ctx.fill();
  ctx.stroke();

  // Left shoulder pauldron
  ctx.fillStyle = tone3(ctx, -8, -72, -26, -50, '#E8C076', '#B38040', '#633F1B');
  ctx.beginPath();
  ctx.arc(-18, -58, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crested helm + sweeping plume
  ctx.fillStyle = tone3(ctx, -6, -104, -36, -72, '#F07558', '#C84B31', '#7A2516');
  ctx.beginPath();
  ctx.moveTo(-4, -90);
  ctx.quadraticCurveTo(-24, -114, -38, -78);
  ctx.quadraticCurveTo(-20, -80, -6, -82);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = tone3(ctx, 10, -92, -16, -64, '#F0C778', '#BE8B43', '#6A441C');
  ctx.beginPath();
  ctx.arc(-3, -78, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Helm crest + visor slit
  ctx.fillStyle = '#24160D';
  ctx.fillRect(0, -80, 12, 4.5);
  // Warm sun rim on helm
  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-3, -78, 13.5, -1.2, 0.2);
  ctx.stroke();

  // HUGE round bronze tower shield with sun emblem
  const sx = 20;
  const sy = -44;
  ctx.fillStyle = tone3(ctx, sx + 20, sy - 28, sx - 24, sy + 28, '#F2C978', '#B9843E', '#5F3C18');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 26, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner recessed shield ring
  ctx.strokeStyle = '#6A431B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 20, 29, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Rim highlight on sun side of shield
  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 24.5, 34.5, 0, -1.1, 0.7);
  ctx.stroke();

  // Raised sun emblem + 8 rays
  ctx.strokeStyle = '#FFF0B8';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 9, sy + Math.sin(a) * 12);
    ctx.lineTo(sx + Math.cos(a) * 16, sy + Math.sin(a) * 21);
    ctx.stroke();
  }
  ctx.fillStyle = tone3(ctx, sx + 6, sy - 8, sx - 6, sy + 8, '#FFF7CC', '#FFC94D', '#B6721A');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 8.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawGlasswright(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Big timber & bronze pane-frame backpack
  ctx.fillStyle = tone3(ctx, -14, -92, -38, -32, '#87603C', '#5C3D22', '#2E1C0E');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-36, -90, 20, 56, 3);
  ctx.fill();
  ctx.stroke();

  // 3 glowing glass panes fanned in backpack
  const panes = [
    { x: -34, y: -54, rot: -0.38 },
    { x: -31, y: -74, rot: -0.18 },
    { x: -25, y: -93, rot: 0.04 },
  ];
  for (const pn of panes) {
    ctx.save();
    ctx.translate(pn.x, pn.y);
    ctx.rotate(pn.rot);
    ctx.fillStyle = tone3(ctx, 10, -16, -10, 16, '#CFFCF9', '#57C9C0', '#1E6966');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.fillRect(-10, -17, 20, 30);
    ctx.strokeRect(-10, -17, 20, 30);
    // Bright glass specular streak
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, -12);
    ctx.lineTo(5, -2);
    ctx.stroke();
    ctx.restore();
  }

  // Slim legs & boots
  ctx.fillStyle = tone3(ctx, 6, -24, -10, 0, '#5E4430', '#3C2A1C', '#20150D');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.fillRect(-10, -24, 7, 24);
  ctx.strokeRect(-10, -24, 7, 24);
  ctx.fillRect(3, -24, 7, 24);
  ctx.strokeRect(3, -24, 7, 24);

  // Slim tunic
  ctx.fillStyle = tone3(ctx, 12, -68, -14, -22, '#F2BE68', '#CE8E38', '#7D4E19');
  ctx.beginPath();
  ctx.moveTo(-12, -68);
  ctx.lineTo(12, -68);
  ctx.lineTo(15, -22);
  ctx.lineTo(-14, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Leather artisan apron
  ctx.fillStyle = tone3(ctx, 10, -56, -10, -14, '#8A6342', '#614128', '#382314');
  ctx.beginPath();
  ctx.moveTo(-8, -56);
  ctx.lineTo(9, -56);
  ctx.lineTo(12, -16);
  ctx.lineTo(-10, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tool belt + brass pouches + wrench
  ctx.fillStyle = '#3B2312';
  ctx.fillRect(-14, -40, 28, 6);
  ctx.strokeRect(-14, -40, 28, 6);
  ctx.fillStyle = '#D9A754';
  ctx.fillRect(-12, -41, 6, 8);
  ctx.fillRect(6, -41, 6, 8);
  ctx.strokeStyle = '#E0ECF0';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(14, -44);
  ctx.lineTo(22, -32);
  ctx.stroke();

  // Head + hair + glowing brass goggles
  ctx.fillStyle = tone3(ctx, 8, -90, -10, -70, '#F6D3B1', '#D8A87E', '#9C6F4C');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -80, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cap / hair rim
  ctx.fillStyle = '#4B2E1A';
  ctx.beginPath();
  ctx.arc(-1, -83, 12, Math.PI * 0.95, Math.PI * 2.05);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brass twin-lens goggles
  ctx.fillStyle = '#7AF3FF';
  ctx.strokeStyle = '#8C5C24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(3, -81, 4.5, 0, Math.PI * 2);
  ctx.arc(11, -81, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Warm rim highlight
  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(11, -67);
  ctx.lineTo(14, -24);
  ctx.stroke();

  ctx.restore();
}

function drawHooklancer(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Flowing crimson scarf whipping back
  ctx.fillStyle = tone3(ctx, -6, -78, -50, -48, '#FF6854', '#D93426', '#7A1610');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -72);
  ctx.quadraticCurveTo(-28, -90, -52, -62);
  ctx.quadraticCurveTo(-32, -60, -24, -48);
  ctx.quadraticCurveTo(-12, -58, -2, -58);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tall forward-lunge legs
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.fillStyle = tone3(ctx, 14, -30, -20, 0, '#6B4E37', '#463122', '#26180F');
  // Back leg
  ctx.beginPath();
  ctx.moveTo(-6, -32);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-14, 0);
  ctx.lineTo(2, -30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Front lunging leg
  ctx.beginPath();
  ctx.moveTo(4, -32);
  ctx.lineTo(22, 0);
  ctx.lineTo(13, 0);
  ctx.lineTo(-2, -28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lean forward torso in sunlit linen & bronze harness
  ctx.fillStyle = tone3(ctx, 18, -74, -14, -26, '#FAF1DC', '#DCD0B6', '#98896F');
  ctx.beginPath();
  ctx.moveTo(-6, -72);
  ctx.lineTo(18, -66);
  ctx.lineTo(12, -26);
  ctx.lineTo(-12, -28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bronze pauldron + diagonal strap
  ctx.strokeStyle = '#8A5622';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-5, -68);
  ctx.lineTo(12, -30);
  ctx.stroke();
  ctx.fillStyle = tone3(ctx, 20, -72, 6, -54, '#F0C574', '#B9823A', '#633F18');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(14, -64, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head + headband
  ctx.fillStyle = tone3(ctx, 16, -94, -2, -74, '#E8B88C', '#C48D60', '#835634');
  ctx.beginPath();
  ctx.arc(9, -82, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#D93426';
  ctx.fillRect(-1, -88, 20, 4.5);

  // Hook-spear TWICE her height (diagonal shaft across entire sprite)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-44, -6);
  ctx.lineTo(40, -118);
  ctx.stroke();
  ctx.strokeStyle = '#7D4B22';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(-44, -6);
  ctx.lineTo(40, -118);
  ctx.stroke();

  // Razor steel hook blade + warm specular edge
  ctx.fillStyle = tone3(ctx, 54, -134, 30, -104, '#FFFFFF', '#C9DDE6', '#5A6D78');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(35, -112);
  ctx.lineTo(54, -134);
  ctx.quadraticCurveTo(59, -108, 36, -96);
  ctx.quadraticCurveTo(44, -106, 39, -114);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(39, -116);
  ctx.lineTo(53, -132);
  ctx.stroke();

  ctx.restore();
}

function drawSunseer(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Radiant sun-disc halo BEHIND the head
  const hx = -2;
  const hy = -86;
  const glow = ctx.createRadialGradient(hx, hy, 8, hx, hy, 32);
  glow.addColorStop(0, 'rgba(255, 240, 170, 0.72)');
  glow.addColorStop(0.55, 'rgba(255, 190, 60, 0.28)');
  glow.addColorStop(1, 'rgba(255, 180, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(hx, hy, 32, 0, Math.PI * 2);
  ctx.fill();

  // Ornate sun-disc ring + 12 rays
  ctx.strokeStyle = '#FFC94D';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(hx, hy, 22, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(a) * 22, hy + Math.sin(a) * 22);
    ctx.lineTo(hx + Math.cos(a) * (i % 2 === 0 ? 31 : 27), hy + Math.sin(a) * (i % 2 === 0 ? 31 : 27));
    ctx.stroke();
  }

  // Flowing mystic robe (3-tone cream/ivory + deep shadow folds)
  ctx.fillStyle = tone3(ctx, 20, -70, -26, -2, '#FFF6E2', '#E2CFAF', '#8E7350');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-13, -70);
  ctx.lineTo(13, -70);
  ctx.quadraticCurveTo(22, -36, 27, -2);
  ctx.lineTo(-27, -2);
  ctx.quadraticCurveTo(-22, -36, -13, -70);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden embroidered stole
  ctx.fillStyle = tone3(ctx, 10, -70, -10, -4, '#FFE28A', '#D99B30', '#7E5010');
  ctx.beginPath();
  ctx.moveTo(-7, -69);
  ctx.lineTo(7, -69);
  ctx.lineTo(12, -5);
  ctx.lineTo(-10, -5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hooded mystic head
  ctx.fillStyle = tone3(ctx, 12, -98, -14, -70, '#FFF4DC', '#DEC8A2', '#8A6F4B');
  ctx.beginPath();
  ctx.arc(-1, -84, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Shadowed hood face + glowing eyes
  ctx.fillStyle = '#24170E';
  ctx.beginPath();
  ctx.ellipse(3, -83, 7, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFE38A';
  ctx.beginPath();
  ctx.arc(5, -84, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Tall bronze staff with floating crystal prism
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(28, -2);
  ctx.lineTo(28, -86);
  ctx.stroke();
  ctx.strokeStyle = '#C99646';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(28, -2);
  ctx.lineTo(28, -86);
  ctx.stroke();

  // Cradle prongs at top of staff
  ctx.strokeStyle = '#E8BA62';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(20, -96);
  ctx.quadraticCurveTo(28, -82, 36, -96);
  ctx.stroke();

  // Floating luminous prism above staff
  const px = 28;
  const py = -108;
  ctx.fillStyle = 'rgba(130, 245, 255, 0.32)';
  ctx.beginPath();
  ctx.arc(px, py, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = tone3(ctx, px + 8, py - 12, px - 8, py + 12, '#FFFFFF', '#8CF6FF', '#2C8EA8');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(px, py - 15);
  ctx.lineTo(px + 10, py);
  ctx.lineTo(px, py + 14);
  ctx.lineTo(px - 10, py);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawCogHound(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Far legs (shadowed)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -26); ctx.lineTo(-18, -10); ctx.lineTo(-12, 0);
  ctx.moveTo(14, -26); ctx.lineTo(18, -10); ctx.lineTo(14, 0);
  ctx.stroke();
  ctx.strokeStyle = '#4B2E16';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Interlocking gear torso
  drawGear(ctx, -14, -34, 15, 8, tone3(ctx, -4, -48, -26, -20, '#E3B262', '#A66F2D', '#523012'));
  drawGear(ctx, 8, -32, 17, 9, tone3(ctx, 18, -48, -4, -16, '#E8BA6B', '#B07732', '#5A3614'));

  // Gear-tooth dorsal ridge
  ctx.fillStyle = '#D99E46';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  for (let i = -24; i <= 14; i += 9) {
    ctx.fillRect(i, -52, 6, 9);
    ctx.strokeRect(i, -52, 6, 9);
  }

  // Near mechanical legs with bronze joints
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(-24, -28); ctx.lineTo(-34, -14); ctx.lineTo(-30, 0);
  ctx.moveTo(22, -26); ctx.lineTo(32, -14); ctx.lineTo(34, 0);
  ctx.stroke();
  ctx.strokeStyle = '#9E6B33';
  ctx.lineWidth = 3.8;
  ctx.stroke();

  // Armored chassis rib
  ctx.fillStyle = tone3(ctx, 14, -46, -26, -18, '#B87E3C', '#7A4C1E', '#3D220B');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(-28, -44, 48, 22, 7);
  ctx.fill();
  ctx.stroke();

  // Angular bronze head + JAGGED JAW
  ctx.fillStyle = tone3(ctx, 44, -52, 14, -20, '#E5B466', '#9C662C', '#4D2D11');
  ctx.beginPath();
  ctx.moveTo(16, -50);
  ctx.lineTo(48, -38);
  ctx.lineTo(44, -28);
  ctx.lineTo(24, -30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lower jagged jaw with saw teeth
  ctx.fillStyle = '#6A3F1A';
  ctx.beginPath();
  ctx.moveTo(18, -26);
  ctx.lineTo(44, -20);
  ctx.lineTo(38, -12);
  ctx.lineTo(14, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Steel jaw teeth
  ctx.fillStyle = '#F2F5F7';
  ctx.beginPath();
  ctx.moveTo(26, -28); ctx.lineTo(29, -22); ctx.lineTo(32, -28);
  ctx.lineTo(35, -21); ctx.lineTo(38, -28); ctx.lineTo(41, -22);
  ctx.closePath();
  ctx.fill();

  // Blazing red optic + warm rim
  ctx.fillStyle = '#FF3824';
  ctx.beginPath();
  ctx.arc(31, -38, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFE3DD';
  ctx.beginPath();
  ctx.arc(32.5, -39.5, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(18, -49);
  ctx.lineTo(46, -38);
  ctx.stroke();

  ctx.restore();
}

function drawLensSentinel(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Heavy tripod legs with brass knees
  const drawLeg = (tx, ty, color) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -54);
    ctx.lineTo(tx * 0.55, -28);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4.2;
    ctx.stroke();
  };
  drawLeg(2, 4, '#244643');
  drawLeg(-32, 0, '#3C706B');
  drawLeg(32, 0, '#579890');

  // Verdigris gimbal pedestal
  ctx.fillStyle = tone3(ctx, 18, -70, -18, -46, '#6DB0A8', '#3E7A74', '#1D413D');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(-20, -68, 40, 22, 6);
  ctx.fill();
  ctx.stroke();

  // Giant brass lens housing
  const lx = 3;
  const ly = -90;
  ctx.fillStyle = tone3(ctx, lx + 24, ly - 24, lx - 24, ly + 24, '#F0C676', '#B57E38', '#593614');
  ctx.beginPath();
  ctx.arc(lx, ly, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Concentric aperture ring with blades
  ctx.fillStyle = '#2B1B10';
  ctx.beginPath();
  ctx.arc(lx + 4, ly, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#D9A754';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = '#755028';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(lx + 4 + Math.cos(a) * 11, ly + Math.sin(a) * 11);
    ctx.lineTo(lx + 4 + Math.cos(a + 0.45) * 19, ly + Math.sin(a + 0.45) * 19);
    ctx.stroke();
  }

  // Big glowing red ruby lens
  const rg = ctx.createRadialGradient(lx + 9, ly - 4, 2, lx + 6, ly, 14);
  rg.addColorStop(0, '#FFF0EC');
  rg.addColorStop(0.32, '#FF5B45');
  rg.addColorStop(0.75, '#C41D14');
  rg.addColorStop(1, '#4A0805');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(lx + 6, ly, 13.5, 0, Math.PI * 2);
  ctx.fill();

  // Warm sun rim on housing
  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(lx, ly, 25.5, -1.2, 0.35);
  ctx.stroke();

  ctx.restore();
}

function drawBellGolem(ctx, flipX, isCaptain = false) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  const scaleH = isCaptain ? 1.18 : 1.0;

  // Captain's tall war banner mounted behind
  if (isCaptain) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-24, -40);
    ctx.lineTo(-24, -142);
    ctx.stroke();
    ctx.strokeStyle = '#D9A754';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Crimson & gold tattered pennant
    ctx.fillStyle = tone3(ctx, -20, -140, -56, -88, '#F25A42', '#B8281B', '#5E110A');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-24, -138);
    ctx.lineTo(-58, -132);
    ctx.lineTo(-50, -112);
    ctx.lineTo(-58, -94);
    ctx.lineTo(-24, -100);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold banner stripe
    ctx.fillStyle = '#FFC94D';
    ctx.fillRect(-44, -124, 14, 14);
  }

  // Squat legs + hanging iron clapper
  ctx.fillStyle = tone3(ctx, 18, -22, -20, 0, '#6F4C2E', '#462D18', '#24150A');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.fillRect(-22, -20, 14, 20);
  ctx.strokeRect(-22, -20, 14, 20);
  ctx.fillRect(8, -20, 14, 20);
  ctx.strokeRect(8, -20, 14, 20);

  ctx.fillStyle = tone3(ctx, 6, -20, -6, -6, '#E87354', '#A83B22', '#4D160B');
  ctx.beginPath();
  ctx.arc(0, -13, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Stubby hammer arms (behind/beside bell)
  ctx.fillStyle = tone3(ctx, 44, -64, 26, -28, '#D9A554', '#946128', '#4A2C10');
  ctx.beginPath();
  ctx.roundRect(-45, -60 * scaleH, 14, 28, 4);
  ctx.roundRect(31, -60 * scaleH, 14, 28, 4);
  ctx.fill();
  ctx.stroke();

  // Squat fluted bell body (taller for Captain)
  const topY = -88 * scaleH;
  ctx.fillStyle = isCaptain
    ? tone3(ctx, 30, topY, -34, -18, '#FCE095', '#D69A3C', '#6E4614')
    : tone3(ctx, 30, topY, -34, -18, '#D9A762', '#8F6030', '#452811');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(-24, topY);
  ctx.quadraticCurveTo(0, topY - 18, 24, topY);
  ctx.lineTo(38, -20);
  ctx.lineTo(-38, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Verdigris / crimson collar band + rivets
  ctx.fillStyle = isCaptain ? '#C83B2B' : '#438981';
  ctx.fillRect(-31, -46 * scaleH, 62, 10);
  ctx.strokeRect(-31, -46 * scaleH, 62, 10);

  // Glowing visor eye slit
  ctx.fillStyle = '#24140B';
  ctx.fillRect(-16, -70 * scaleH, 32, 9);
  ctx.fillStyle = '#FF422E';
  ctx.fillRect(-13, -68 * scaleH, 26, 5);

  if (isCaptain) {
    // Officer bell-crown crest
    ctx.fillStyle = tone3(ctx, 18, topY - 26, -18, topY, '#FFF0B0', '#E0A43E', '#7E4E16');
    ctx.beginPath();
    ctx.moveTo(-20, topY - 6);
    ctx.lineTo(-12, topY - 28);
    ctx.lineTo(0, topY - 14);
    ctx.lineTo(12, topY - 28);
    ctx.lineTo(20, topY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Sun-side rim highlight
  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(22, topY + 2);
  ctx.lineTo(36, -22);
  ctx.stroke();

  ctx.restore();
}

function drawSparkMoth(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y - 24);
  ctx.scale(flipX ? -1 : 1, 1);

  // Outer wing aura glow
  const glow = ctx.createRadialGradient(0, -56, 8, 0, -56, 48);
  glow.addColorStop(0, 'rgba(110, 245, 255, 0.36)');
  glow.addColorStop(1, 'rgba(110, 245, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -56, 48, 0, Math.PI * 2);
  ctx.fill();

  // Upper glowing wings (L & R)
  for (const dir of [-1, 1]) {
    ctx.fillStyle = tone3(ctx, dir * 44, -88, 0, -40, '#A8FBFF', '#E28B4E', '#6E3219');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -58);
    ctx.quadraticCurveTo(dir * 52, -96, dir * 42, -46);
    ctx.quadraticCurveTo(dir * 22, -34, 0, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lower wing
    ctx.fillStyle = tone3(ctx, dir * 32, -46, 0, -24, '#7EEEF8', '#B86434', '#4A2210');
    ctx.beginPath();
    ctx.moveTo(0, -46);
    ctx.quadraticCurveTo(dir * 34, -36, dir * 24, -18);
    ctx.quadraticCurveTo(dir * 10, -22, 0, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing cyan wing veins
    ctx.strokeStyle = '#C8FFFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(dir * 4, -56);
    ctx.lineTo(dir * 34, -66);
    ctx.moveTo(dir * 4, -52);
    ctx.lineTo(dir * 32, -50);
    ctx.stroke();
  }

  // Segmented bronze moth thorax
  ctx.fillStyle = tone3(ctx, 10, -72, -10, -26, '#C88D48', '#75461E', '#331C0A');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, -48, 10, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Luminous cyan core & antennae
  ctx.fillStyle = '#8CF8FF';
  ctx.beginPath();
  ctx.arc(0, -60, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFD27A';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-4, -68); ctx.quadraticCurveTo(-12, -82, -18, -78);
  ctx.moveTo(4, -68); ctx.quadraticCurveTo(12, -82, 18, -78);
  ctx.stroke();

  ctx.restore();
}

function drawKind(ctx, kind, facing) {
  const flipX = facing === 'W' || facing === 'N';
  switch (kind) {
    case 'shieldwright': drawShieldwright(ctx, flipX); break;
    case 'glasswright': drawGlasswright(ctx, flipX); break;
    case 'hooklancer': drawHooklancer(ctx, flipX); break;
    case 'sunseer': drawSunseer(ctx, flipX); break;
    case 'cogHound': drawCogHound(ctx, flipX); break;
    case 'lensSentinel': drawLensSentinel(ctx, flipX); break;
    case 'bellGolem': drawBellGolem(ctx, flipX, false); break;
    case 'bellCaptain': drawBellGolem(ctx, flipX, true); break;
    case 'sparkMoth': drawSparkMoth(ctx, flipX); break;
    default: break;
  }
}

export function getUnitSprite(kind, facing = 'S') {
  const flip = facing === 'W' || facing === 'N' ? 'L' : 'R';
  const key = `${kind}:${flip}`;
  if (spriteCache.has(key)) return spriteCache.get(key);

  const c = document.createElement('canvas');
  c.width = SPRITE_W * 2;
  c.height = SPRITE_H * 2;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  drawKind(ctx, kind, facing);
  spriteCache.set(key, c);
  return c;
}

export function drawUnitPortrait(canvas, kind) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(w * 0.4, h * 0.3, 4, w * 0.5, h * 0.5, w * 0.7);
  grad.addColorStop(0, '#6B4B2E');
  grad.addColorStop(1, '#2B1D14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const sprite = getUnitSprite(kind, 'S');
  ctx.drawImage(sprite, 22, 20, SPRITE_W * 2 - 44, SPRITE_H * 1.48, 1, 2, w - 2, h - 2);
}
