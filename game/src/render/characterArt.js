/**
 * High-contrast procedural vector sprite pre-renderer (2x offscreen canvases)
 * and HUD portraits. Hero silhouettes scale to ~85-100px tall on board.
 */

import { PALETTE } from '../config.js';

const SPRITE_W = 136;
const SPRITE_H = 156;
const CX = 68;
const BASE_Y = 132;

const spriteCache = new Map();

function drawShieldwright(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Flowing lapis cloak
  ctx.fillStyle = PALETTE.lapis;
  ctx.strokeStyle = '#13244A';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-16, -66);
  ctx.lineTo(-34, -10);
  ctx.lineTo(-6, -7);
  ctx.lineTo(4, -62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Greaves & breastplate
  ctx.fillStyle = '#4B3626';
  ctx.fillRect(-13, -18, 9, 18);
  ctx.fillRect(2, -18, 9, 18);
  ctx.fillStyle = '#9C7448';
  ctx.strokeStyle = '#332010';
  ctx.fillRect(-15, -62, 26, 44);
  ctx.strokeRect(-15, -62, 26, 44);

  // Bronze crested helm + dramatic plume
  ctx.fillStyle = PALETTE.terracotta;
  ctx.beginPath();
  ctx.moveTo(-4, -84);
  ctx.quadraticCurveTo(-24, -106, -32, -74);
  ctx.quadraticCurveTo(-18, -76, -5, -78);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.bronze;
  ctx.beginPath();
  ctx.arc(-2, -74, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2B1D14';
  ctx.fillRect(0, -76, 11, 4);

  // Broad tall bronze tower shield with sun emblem
  ctx.fillStyle = PALETTE.bronze;
  ctx.strokeStyle = '#3D240E';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(5, -78, 28, 70, 5);
  ctx.fill();
  ctx.stroke();

  // Shield rim bevel
  ctx.strokeStyle = '#FFE38A';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(9, -74, 20, 62);

  // Sun emblem
  ctx.fillStyle = PALETTE.beamHalo;
  ctx.beginPath();
  ctx.arc(19, -43, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(19, -57); ctx.lineTo(19, -29);
  ctx.moveTo(9, -43); ctx.lineTo(29, -43);
  ctx.stroke();

  ctx.restore();
}

function drawGlasswright(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Backpack timber/bronze rack
  ctx.fillStyle = '#573D26';
  ctx.strokeStyle = '#2B1B0E';
  ctx.lineWidth = 2.4;
  ctx.fillRect(-30, -82, 16, 46);
  ctx.strokeRect(-30, -82, 16, 46);

  // 3 angled glowing teal glass panes
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(-26 - i * 4, -56 - i * 14);
    ctx.rotate(-0.32 + i * 0.14);
    ctx.fillStyle = 'rgba(79, 163, 154, 0.88)';
    ctx.strokeStyle = '#D9FFFB';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-9, -18, 18, 30);
    ctx.strokeRect(-9, -18, 18, 30);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, -12);
    ctx.lineTo(5, -2);
    ctx.stroke();
    ctx.restore();
  }

  // Boots & slim saffron coat
  ctx.fillStyle = '#3B2B1E';
  ctx.fillRect(-9, -18, 6, 18);
  ctx.fillRect(4, -18, 6, 18);
  ctx.fillStyle = PALETTE.saffron;
  ctx.strokeStyle = '#5C3918';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-12, -62);
  ctx.lineTo(11, -62);
  ctx.lineTo(15, -16);
  ctx.lineTo(-15, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Belt + head + brass goggles
  ctx.fillStyle = '#5C3918';
  ctx.fillRect(-13, -36, 26, 5);
  ctx.fillStyle = '#ECC5A1';
  ctx.beginPath();
  ctx.arc(0, -75, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#63E0F0';
  ctx.strokeStyle = PALETTE.bronzeDark;
  ctx.fillRect(-2, -80, 14, 8);
  ctx.strokeRect(-2, -80, 14, 8);

  ctx.restore();
}

function drawHooklancer(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Dramatic trailing crimson scarf
  ctx.fillStyle = '#DE3B2B';
  ctx.strokeStyle = '#66150E';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-4, -64);
  ctx.quadraticCurveTo(-30, -76, -44, -52);
  ctx.quadraticCurveTo(-24, -54, -8, -50);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Leaning forward athletic stance in white linen
  ctx.fillStyle = '#3E2E22';
  ctx.fillRect(-13, -20, 7, 20);
  ctx.fillRect(8, -20, 7, 20);
  ctx.fillStyle = PALETTE.linen;
  ctx.strokeStyle = '#6B5642';
  ctx.beginPath();
  ctx.moveTo(-8, -62);
  ctx.lineTo(15, -58);
  ctx.lineTo(11, -18);
  ctx.lineTo(-14, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bronze shoulder guard + head
  ctx.fillStyle = PALETTE.bronze;
  ctx.beginPath();
  ctx.arc(10, -56, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#CFA074';
  ctx.beginPath();
  ctx.arc(5, -74, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Long diagonal hook-spear taller than body
  ctx.strokeStyle = '#4A2C14';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-34, -8);
  ctx.lineTo(34, -98);
  ctx.stroke();

  // Curved steel hook blade
  ctx.strokeStyle = '#F2F7FA';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(34, -98);
  ctx.lineTo(44, -110);
  ctx.quadraticCurveTo(49, -90, 31, -88);
  ctx.stroke();

  ctx.restore();
}

function drawSunseer(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Flaring white & gold robe
  ctx.fillStyle = PALETTE.linen;
  ctx.strokeStyle = PALETTE.bronzeDark;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-11, -64);
  ctx.lineTo(11, -64);
  ctx.lineTo(24, -4);
  ctx.lineTo(-24, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold stole
  ctx.fillStyle = PALETTE.beamHalo;
  ctx.beginPath();
  ctx.moveTo(-8, -63);
  ctx.lineTo(8, -63);
  ctx.lineTo(14, -10);
  ctx.lineTo(-5, -10);
  ctx.closePath();
  ctx.fill();

  // Hooded head
  ctx.fillStyle = '#EFE1C7';
  ctx.beginPath();
  ctx.arc(0, -76, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2B1D14';
  ctx.beginPath();
  ctx.arc(3, -76, 6, -0.7, 0.7);
  ctx.fill();

  // Staff + radiant sun-disc halo
  ctx.strokeStyle = PALETTE.bronzeDark;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(20, -4);
  ctx.lineTo(20, -82);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 180, 50, 0.36)';
  ctx.beginPath();
  ctx.arc(20, -96, 21, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = PALETTE.beamHalo;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(20, -96, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawCogHound(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // 4 mechanical legs
  ctx.strokeStyle = '#382210';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-24, -22); ctx.lineTo(-30, 0);
  ctx.moveTo(-10, -22); ctx.lineTo(-8, 0);
  ctx.moveTo(12, -22); ctx.lineTo(10, 0);
  ctx.moveTo(24, -22); ctx.lineTo(32, 0);
  ctx.stroke();

  // Gear-tooth spine ridge
  ctx.fillStyle = PALETTE.bronze;
  ctx.strokeStyle = '#2B180A';
  ctx.lineWidth = 1.8;
  for (let i = -20; i <= 12; i += 9) {
    ctx.fillRect(i, -46, 6, 10);
    ctx.strokeRect(i, -46, 6, 10);
  }

  // Dark bronze torso
  ctx.fillStyle = '#6A411E';
  ctx.strokeStyle = '#281508';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-29, -39, 50, 22, 8);
  ctx.fill();
  ctx.stroke();

  // Angular jaw head + glowing red eye
  ctx.fillStyle = '#8C592B';
  ctx.beginPath();
  ctx.moveTo(16, -43);
  ctx.lineTo(40, -32);
  ctx.lineTo(32, -16);
  ctx.lineTo(14, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.enemyLine;
  ctx.beginPath();
  ctx.arc(27, -32, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFE1DB';
  ctx.beginPath();
  ctx.arc(28, -33, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawLensSentinel(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Heavy tripod legs
  ctx.strokeStyle = '#2C4E4A';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(0, -45); ctx.lineTo(-27, 0);
  ctx.moveTo(0, -45); ctx.lineTo(2, 3);
  ctx.moveTo(0, -45); ctx.lineTo(27, 0);
  ctx.stroke();

  // Verdigris body collar
  ctx.fillStyle = PALETTE.verdigris;
  ctx.strokeStyle = '#1B3330';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-16, -61, 32, 20, 5);
  ctx.fill();
  ctx.stroke();

  // Giant round brass lens head + glowing red iris
  ctx.fillStyle = PALETTE.bronze;
  ctx.strokeStyle = '#3D240E';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(2, -80, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#FFE38A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(4, -80, 16, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = PALETTE.enemyLine;
  ctx.beginPath();
  ctx.arc(8, -80, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFD5CD';
  ctx.beginPath();
  ctx.arc(11, -83, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBellGolem(ctx, flipX, isCaptain = false) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Legs + iron clapper
  ctx.fillStyle = '#452C17';
  ctx.fillRect(-19, -18, 12, 18);
  ctx.fillRect(7, -18, 12, 18);
  ctx.fillStyle = PALETTE.terracotta;
  ctx.beginPath();
  ctx.arc(0, -13, 8, 0, Math.PI * 2);
  ctx.fill();

  // Wide bell hull
  ctx.fillStyle = isCaptain ? '#E0AD4B' : '#8A6035';
  ctx.strokeStyle = '#361F0D';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-23, -82);
  ctx.quadraticCurveTo(0, -98, 23, -82);
  ctx.lineTo(34, -20);
  ctx.lineTo(-34, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Verdigris band + slit eye
  ctx.fillStyle = isCaptain ? PALETTE.terracotta : PALETTE.verdigris;
  ctx.fillRect(-27, -45, 54, 8);
  ctx.fillStyle = PALETTE.enemyLine;
  ctx.fillRect(-12, -68, 24, 6);

  // Hammer fists
  ctx.fillStyle = PALETTE.bronzeDark;
  ctx.strokeStyle = '#2B180A';
  ctx.lineWidth = 2;
  ctx.fillRect(-40, -58, 12, 26);
  ctx.strokeRect(-40, -58, 12, 26);
  ctx.fillRect(28, -58, 12, 26);
  ctx.strokeRect(28, -58, 12, 26);

  if (isCaptain) {
    ctx.fillStyle = PALETTE.beamHalo;
    ctx.beginPath();
    ctx.moveTo(-18, -89);
    ctx.lineTo(-10, -108);
    ctx.lineTo(0, -95);
    ctx.lineTo(10, -108);
    ctx.lineTo(18, -89);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawSparkMoth(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y - 22);
  ctx.scale(flipX ? -1 : 1, 1);

  ctx.fillStyle = '#C46A3F';
  ctx.strokeStyle = '#63E0F0';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -54);
  ctx.quadraticCurveTo(-42, -82, -34, -42);
  ctx.quadraticCurveTo(-18, -32, 0, -42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -54);
  ctx.quadraticCurveTo(42, -82, 34, -42);
  ctx.quadraticCurveTo(18, -32, 0, -42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#52321B';
  ctx.beginPath();
  ctx.ellipse(0, -48, 9, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#63E0F0';
  ctx.beginPath();
  ctx.arc(0, -58, 6.5, 0, Math.PI * 2);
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
  ctx.drawImage(sprite, 16, 18, SPRITE_W * 2 - 32, SPRITE_H * 1.45, 1, 2, w - 2, h - 2);
}
