/**
 * Procedural vector sprite pre-renderer (2x offscreen canvases) and HUD portraits.
 * Distinct silhouettes per ART_DIRECTION.md.
 */

import { PALETTE } from '../config.js';

const SPRITE_W = 104;
const SPRITE_H = 124;
const CX = 52;
const BASE_Y = 100;

const spriteCache = new Map();

function drawShieldwright(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Lapis cloak trailing back
  ctx.fillStyle = PALETTE.lapis;
  ctx.strokeStyle = '#182A4F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -52);
  ctx.lineTo(-28, -10);
  ctx.lineTo(-4, -8);
  ctx.lineTo(2, -48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Boots & torso
  ctx.fillStyle = '#4B3A2C';
  ctx.fillRect(-10, -14, 7, 14);
  ctx.fillRect(2, -14, 7, 14);
  ctx.fillStyle = '#8B6842';
  ctx.fillRect(-12, -46, 20, 32);

  // Plumed helm
  ctx.fillStyle = PALETTE.bronze;
  ctx.beginPath();
  ctx.arc(-2, -56, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.terracotta;
  ctx.beginPath();
  ctx.moveTo(-4, -67);
  ctx.quadraticCurveTo(-18, -82, -24, -60);
  ctx.quadraticCurveTo(-12, -62, -4, -63);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tall rectangular bronze tower shield with sun emblem
  ctx.fillStyle = PALETTE.bronze;
  ctx.strokeStyle = PALETTE.bronzeDark;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(4, -60, 22, 54, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.beamHalo;
  ctx.beginPath();
  ctx.arc(15, -34, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFF5D6';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(15, -45);
  ctx.lineTo(15, -23);
  ctx.moveTo(7, -34);
  ctx.lineTo(23, -34);
  ctx.stroke();

  ctx.restore();
}

function drawGlasswright(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Backpack rack holding 3 angled teal glass panes
  ctx.strokeStyle = PALETTE.bronzeDark;
  ctx.lineWidth = 2.5;
  ctx.fillStyle = '#57412B';
  ctx.fillRect(-24, -62, 12, 34);

  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(-22 - i * 3, -44 - i * 11);
    ctx.rotate(-0.28 + i * 0.14);
    ctx.fillStyle = 'rgba(79, 163, 154, 0.85)';
    ctx.strokeStyle = '#CFF8F3';
    ctx.lineWidth = 2;
    ctx.fillRect(-7, -14, 14, 24);
    ctx.strokeRect(-7, -14, 14, 24);
    ctx.strokeStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.lineTo(4, -2);
    ctx.stroke();
    ctx.restore();
  }

  // Slim saffron coat & boots
  ctx.fillStyle = '#3C2D22';
  ctx.fillRect(-7, -14, 5, 14);
  ctx.fillRect(3, -14, 5, 14);
  ctx.fillStyle = PALETTE.saffron;
  ctx.strokeStyle = '#6E4520';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, -48);
  ctx.lineTo(9, -48);
  ctx.lineTo(12, -13);
  ctx.lineTo(-12, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head & brass goggles
  ctx.fillStyle = '#E8C39E';
  ctx.beginPath();
  ctx.arc(0, -58, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#63E0F0';
  ctx.strokeStyle = PALETTE.bronzeDark;
  ctx.fillRect(-2, -62, 11, 6);
  ctx.strokeRect(-2, -62, 11, 6);

  ctx.restore();
}

function drawHooklancer(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Trailing red scarf
  ctx.fillStyle = '#D93B2B';
  ctx.strokeStyle = '#631710';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -50);
  ctx.quadraticCurveTo(-24, -56, -34, -40);
  ctx.quadraticCurveTo(-18, -42, -6, -40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lean forward stance in white linen
  ctx.fillStyle = '#3E2F23';
  ctx.fillRect(-10, -16, 6, 16);
  ctx.fillRect(6, -16, 6, 16);
  ctx.fillStyle = PALETTE.linen;
  ctx.strokeStyle = '#6E5A47';
  ctx.beginPath();
  ctx.moveTo(-6, -48);
  ctx.lineTo(12, -45);
  ctx.lineTo(9, -15);
  ctx.lineTo(-11, -15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = '#C9986B';
  ctx.beginPath();
  ctx.arc(4, -57, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Long diagonal hook-spear longer than body
  ctx.strokeStyle = PALETTE.bronzeDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-26, -8);
  ctx.lineTo(28, -78);
  ctx.stroke();
  ctx.strokeStyle = '#E8EEF2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(28, -78);
  ctx.lineTo(36, -88);
  ctx.quadraticCurveTo(40, -72, 26, -70);
  ctx.stroke();

  ctx.restore();
}

function drawSunseer(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Flaring white/gold robe
  ctx.fillStyle = PALETTE.linen;
  ctx.strokeStyle = PALETTE.bronze;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-9, -49);
  ctx.lineTo(9, -49);
  ctx.lineTo(18, -4);
  ctx.lineTo(-18, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold sash
  ctx.fillStyle = PALETTE.beamHalo;
  ctx.beginPath();
  ctx.moveTo(-7, -48);
  ctx.lineTo(7, -48);
  ctx.lineTo(11, -12);
  ctx.lineTo(-3, -12);
  ctx.closePath();
  ctx.fill();

  // Hooded head
  ctx.fillStyle = '#E6D6B8';
  ctx.beginPath();
  ctx.arc(0, -59, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Staff + glowing round sun-disc halo
  ctx.strokeStyle = PALETTE.bronzeDark;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(15, -4);
  ctx.lineTo(15, -62);
  ctx.stroke();

  ctx.fillStyle = PALETTE.beamGlow;
  ctx.beginPath();
  ctx.arc(15, -72, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.beamHalo;
  ctx.lineWidth = 3;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(15, -72, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawCogHound(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // 4 mechanical legs
  ctx.strokeStyle = '#3D2714';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-18, -16); ctx.lineTo(-22, 0);
  ctx.moveTo(-8, -16); ctx.lineTo(-6, 0);
  ctx.moveTo(10, -16); ctx.lineTo(8, 0);
  ctx.moveTo(18, -16); ctx.lineTo(24, 0);
  ctx.stroke();

  // Gear-tooth spine
  ctx.fillStyle = PALETTE.bronze;
  for (let i = -14; i <= 8; i += 8) {
    ctx.fillRect(i, -34, 5, 7);
  }

  // Low bronze body
  ctx.fillStyle = '#6E4520';
  ctx.strokeStyle = '#2B180A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-22, -29, 38, 16, 6);
  ctx.fill();
  ctx.stroke();

  // Angular jaw head + single red eye
  ctx.fillStyle = '#8B5A2B';
  ctx.beginPath();
  ctx.moveTo(12, -32);
  ctx.lineTo(30, -24);
  ctx.lineTo(24, -13);
  ctx.lineTo(10, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.enemyLine;
  ctx.beginPath();
  ctx.arc(21, -24, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawLensSentinel(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Tripod legs
  ctx.strokeStyle = '#31544F';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -34); ctx.lineTo(-20, 0);
  ctx.moveTo(0, -34); ctx.lineTo(2, 2);
  ctx.moveTo(0, -34); ctx.lineTo(20, 0);
  ctx.stroke();

  // Brass chassis & verdigris collar
  ctx.fillStyle = PALETTE.verdigris;
  ctx.strokeStyle = '#1E3532';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-12, -46, 24, 16, 4);
  ctx.fill();
  ctx.stroke();

  // Big round brass lens head + glowing red core
  ctx.fillStyle = PALETTE.bronze;
  ctx.strokeStyle = PALETTE.bronzeDark;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(2, -60, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.enemyLine;
  ctx.beginPath();
  ctx.arc(6, -60, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFD1C7';
  ctx.beginPath();
  ctx.arc(8, -62, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBellGolem(ctx, flipX, isCaptain = false) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Short sturdy legs + clapper
  ctx.fillStyle = '#4A311B';
  ctx.fillRect(-15, -14, 10, 14);
  ctx.fillRect(5, -14, 10, 14);
  ctx.fillStyle = PALETTE.terracotta;
  ctx.beginPath();
  ctx.arc(0, -10, 6, 0, Math.PI * 2);
  ctx.fill();

  // Wide heavy bell body
  ctx.fillStyle = isCaptain ? '#D9A74A' : '#8A6238';
  ctx.strokeStyle = '#3B2310';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-18, -62);
  ctx.quadraticCurveTo(0, -74, 18, -62);
  ctx.lineTo(26, -16);
  ctx.lineTo(-26, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rust/verdigris band + glowing slit eye
  ctx.fillStyle = isCaptain ? PALETTE.terracotta : PALETTE.verdigris;
  ctx.fillRect(-20, -34, 40, 6);
  ctx.fillStyle = PALETTE.enemyLine;
  ctx.fillRect(-9, -51, 18, 5);

  // Hammer arms
  ctx.fillStyle = PALETTE.bronzeDark;
  ctx.fillRect(-30, -44, 9, 20);
  ctx.fillRect(21, -44, 9, 20);

  if (isCaptain) {
    ctx.fillStyle = PALETTE.beamHalo;
    ctx.beginPath();
    ctx.moveTo(-14, -67);
    ctx.lineTo(-8, -82);
    ctx.lineTo(0, -72);
    ctx.lineTo(8, -82);
    ctx.lineTo(14, -67);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawSparkMoth(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y - 18);
  ctx.scale(flipX ? -1 : 1, 1);

  // Copper wings
  ctx.fillStyle = '#C46A3F';
  ctx.strokeStyle = '#63E0F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.quadraticCurveTo(-32, -62, -26, -32);
  ctx.quadraticCurveTo(-14, -24, 0, -32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.quadraticCurveTo(32, -62, 26, -32);
  ctx.quadraticCurveTo(14, -24, 0, -32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Body + cyan crackle orb
  ctx.fillStyle = '#52321B';
  ctx.beginPath();
  ctx.ellipse(0, -36, 7, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#63E0F0';
  ctx.beginPath();
  ctx.arc(0, -44, 5, 0, Math.PI * 2);
  ctx.fill();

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

/**
 * Returns a cached 2x offscreen canvas sprite for (kind, facing).
 */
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

/**
 * Draws a 64x64 HUD portrait of a unit kind onto a target canvas.
 */
export function drawUnitPortrait(canvas, kind) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(w * 0.4, h * 0.3, 4, w * 0.5, h * 0.5, w * 0.7);
  grad.addColorStop(0, '#5B4028');
  grad.addColorStop(1, '#2B1D14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const sprite = getUnitSprite(kind, 'S');
  ctx.drawImage(sprite, 12, 16, SPRITE_W * 2 - 24, SPRITE_H * 1.35, 2, 2, w - 4, h - 2);
}
