/**
 * Sculptural 2x offscreen vector character sprites & portraits for BRONZE GAZE:
 * 3-tone metallic/fabric gradients, crisp dark outlines, warm sun-side rim highlights,
 * dynamic silhouettes & distinct silhouettes readable even in 256px thumbnails.
 */

import { getAsset } from './assetLoader.js';

const SPRITE_W = 160;
const SPRITE_H = 180;
const CX = 80;
const BASE_Y = 154;
const INK = '#190E07';
const RIM = '#FFE8A6';

const spriteCache = new Map();

function tone3(ctx, x0, y0, x1, y1, light, mid, shadow) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, light);
  g.addColorStop(0.5, mid);
  g.addColorStop(1, shadow);
  return g;
}

function drawGear(ctx, x, y, r, teeth, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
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
  ctx.fillStyle = '#24140A';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShieldwright(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Flowing teal cloak with deep folded pleats
  ctx.fillStyle = tone3(ctx, -8, -78, -44, -4, '#5CC9BE', '#2C877E', '#134642');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-16, -74);
  ctx.quadraticCurveTo(-40, -48, -46, -6);
  ctx.quadraticCurveTo(-28, -2, -10, -8);
  ctx.lineTo(4, -68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#18524D';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-22, -62);
  ctx.quadraticCurveTo(-30, -34, -34, -7);
  ctx.stroke();

  // Articulated heavy bronze greaves & Sabatons
  for (const [lx, w] of [[-18, 12], [2, 12]]) {
    ctx.fillStyle = tone3(ctx, lx + w, -24, lx, 0, '#9E7346', '#694726', '#331E0D');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(lx, -24, w, 24, [2, 2, 4, 4]);
    ctx.fill();
    ctx.stroke();
  }

  // Sculpted armored breastplate + segmented skirt tassets
  ctx.fillStyle = tone3(ctx, 16, -74, -24, -20, '#ECC170', '#B07B38', '#593614');
  ctx.beginPath();
  ctx.roundRect(-23, -72, 38, 48, 8);
  ctx.fill();
  ctx.stroke();

  // Tasset plates + crimson belt sash
  ctx.fillStyle = '#B83925';
  ctx.fillRect(-23, -34, 38, 7);
  ctx.strokeRect(-23, -34, 38, 7);

  // Left layered shoulder pauldron
  ctx.fillStyle = tone3(ctx, -6, -76, -28, -50, '#F4CB7E', '#BA823D', '#623D17');
  ctx.beginPath();
  ctx.ellipse(-20, -60, 13, 11, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sweeping vermilion helmet plume
  ctx.fillStyle = tone3(ctx, -4, -116, -42, -74, '#FF7E5F', '#D4422A', '#6D1A10');
  ctx.beginPath();
  ctx.moveTo(-3, -94);
  ctx.quadraticCurveTo(-24, -120, -42, -80);
  ctx.quadraticCurveTo(-24, -82, -7, -84);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Corinthian crested helm + cheek guards
  ctx.fillStyle = tone3(ctx, 12, -96, -18, -66, '#F5CE80', '#BE873E', '#633F17');
  ctx.beginPath();
  ctx.arc(-3, -82, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#24150B';
  ctx.fillRect(0, -84, 13, 5);
  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-3, -82, 14.2, -1.25, 0.25);
  ctx.stroke();

  // HUGE sculpted round bronze tower shield tilted in defensive stance
  const sx = 21;
  const sy = -45;
  ctx.fillStyle = tone3(ctx, sx + 22, sy - 30, sx - 26, sy + 30, '#F7D282', '#BC843A', '#563413');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 27, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Beveled rim ring & rivets
  ctx.strokeStyle = '#6A4119';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 21, 30, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 25.2, 36, 0, -1.15, 0.72);
  ctx.stroke();

  // Embossed Sun-Emblem Boss & 8 rays
  ctx.strokeStyle = '#FFF2BE';
  ctx.lineWidth = 2.1;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 9, sy + Math.sin(a) * 12);
    ctx.lineTo(sx + Math.cos(a) * 17, sy + Math.sin(a) * 23);
    ctx.stroke();
  }
  ctx.fillStyle = tone3(ctx, sx + 6, sy - 9, sx - 6, sy + 9, '#FFF9D6', '#FFC94D', '#AF6B15');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 9, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawGlasswright(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Brass-bound timber rack holding glowing mirrors
  ctx.fillStyle = tone3(ctx, -12, -96, -40, -30, '#8D643D', '#5D3D20', '#2E1B0C');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(-38, -94, 21, 58, 3);
  ctx.fill();
  ctx.stroke();

  // 3 bevel-cut glowing glass panes staggered dynamically
  const panes = [
    { x: -37, y: -54, rot: -0.40 },
    { x: -33, y: -76, rot: -0.18 },
    { x: -26, y: -98, rot: 0.05 },
  ];
  for (const pn of panes) {
    ctx.save();
    ctx.translate(pn.x, pn.y);
    ctx.rotate(pn.rot);
    ctx.fillStyle = tone3(ctx, 11, -17, -11, 17, '#E0FFFD', '#57CEC4', '#1B6663');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.fillRect(-10.5, -18, 21, 32);
    ctx.strokeRect(-10.5, -18, 21, 32);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, -13);
    ctx.lineTo(6, -1);
    ctx.stroke();
    ctx.restore();
  }

  // Agile cuffed artisan boots
  ctx.fillStyle = tone3(ctx, 8, -26, -12, 0, '#6E4F37', '#442F1F', '#22150C');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-12, -26); ctx.lineTo(-4, -26); ctx.lineTo(-4, 0); ctx.lineTo(-14, 0); ctx.closePath();
  ctx.moveTo(3, -26); ctx.lineTo(11, -26); ctx.lineTo(13, 0); ctx.lineTo(3, 0); ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Saffron field coat
  ctx.fillStyle = tone3(ctx, 14, -72, -16, -22, '#F7C872', '#D49138', '#7D4B16');
  ctx.beginPath();
  ctx.moveTo(-13, -72);
  ctx.lineTo(13, -72);
  ctx.lineTo(17, -22);
  ctx.lineTo(-16, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Riveted leather artisan apron
  ctx.fillStyle = tone3(ctx, 10, -58, -10, -14, '#8E6442', '#624026', '#362011');
  ctx.beginPath();
  ctx.moveTo(-9, -58);
  ctx.lineTo(10, -58);
  ctx.lineTo(13, -15);
  ctx.lineTo(-11, -15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tool belt + brass caliper & prism vial
  ctx.fillStyle = '#382010';
  ctx.fillRect(-15, -42, 30, 6);
  ctx.strokeRect(-15, -42, 30, 6);
  ctx.fillStyle = '#E0AF54';
  ctx.fillRect(-13, -43, 6, 8);
  ctx.fillRect(6, -43, 6, 8);
  ctx.strokeStyle = '#E8F6FF';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(15, -46);
  ctx.lineTo(24, -33);
  ctx.stroke();

  // Sculpted head + cap + twin-lens reflective brass goggles
  ctx.fillStyle = tone3(ctx, 10, -94, -12, -72, '#F8D7B6', '#D8A67C', '#9A6C48');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -83, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#4B2B18';
  ctx.beginPath();
  ctx.arc(-1, -86, 12.6, Math.PI * 0.94, Math.PI * 2.06);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#85F6FF';
  ctx.strokeStyle = '#9C6828';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(3, -84, 4.8, 0, Math.PI * 2);
  ctx.arc(12, -84, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(12, -70);
  ctx.lineTo(16, -24);
  ctx.stroke();

  ctx.restore();
}

function drawHooklancer(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Flowing S-curve crimson scarf whipping dynamically
  ctx.fillStyle = tone3(ctx, -4, -82, -56, -46, '#FF725B', '#D93224', '#75130D');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(1, -76);
  ctx.quadraticCurveTo(-28, -96, -58, -64);
  ctx.quadraticCurveTo(-36, -60, -28, -46);
  ctx.quadraticCurveTo(-14, -58, -2, -60);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Athletic forward-lunging armored legs with bronze knee-guards
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.fillStyle = tone3(ctx, 16, -34, -24, 0, '#78573B', '#4B3322', '#26170E');
  ctx.beginPath();
  ctx.moveTo(-6, -34); ctx.lineTo(-24, 0); ctx.lineTo(-14, 0); ctx.lineTo(2, -31); ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(5, -34); ctx.lineTo(24, 0); ctx.lineTo(14, 0); ctx.lineTo(-2, -29); ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Kneecap bosses
  ctx.fillStyle = '#DFAA58';
  ctx.beginPath();
  ctx.arc(12, -16, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Lean torso in sunlit white linen & bronze cross-strap
  ctx.fillStyle = tone3(ctx, 20, -78, -14, -26, '#FFF8E8', '#E0D3B8', '#96876C');
  ctx.beginPath();
  ctx.moveTo(-6, -76);
  ctx.lineTo(19, -70);
  ctx.lineTo(13, -27);
  ctx.lineTo(-13, -29);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#8C5620';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-5, -72);
  ctx.lineTo(13, -30);
  ctx.stroke();

  ctx.fillStyle = tone3(ctx, 22, -76, 6, -56, '#F4C976', '#BD843A', '#633E16');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(15, -67, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head + crimson wind-swept headband
  ctx.fillStyle = tone3(ctx, 18, -98, -2, -76, '#EBBF94', '#C68D60', '#825532');
  ctx.beginPath();
  ctx.arc(10, -86, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#D93224';
  ctx.fillRect(-1, -92, 22, 5);

  // Hook-spear TWICE her height spanning full diagonal
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-48, -4);
  ctx.lineTo(42, -124);
  ctx.stroke();
  ctx.strokeStyle = '#855024';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-48, -4);
  ctx.lineTo(42, -124);
  ctx.stroke();

  // Bronze spearhead collar & razor curved hook blade
  ctx.fillStyle = '#E0AC56';
  ctx.beginPath();
  ctx.arc(36, -116, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = tone3(ctx, 58, -142, 32, -104, '#FFFFFF', '#CFE3EC', '#586C78');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(37, -118);
  ctx.lineTo(58, -140);
  ctx.quadraticCurveTo(63, -112, 38, -98);
  ctx.quadraticCurveTo(46, -110, 41, -119);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(41, -122);
  ctx.lineTo(57, -138);
  ctx.stroke();

  ctx.restore();
}

function drawSunseer(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Radiant golden Sun-Disc Halo behind the hooded head
  const hx = -2;
  const hy = -90;
  const glow = ctx.createRadialGradient(hx, hy, 8, hx, hy, 35);
  glow.addColorStop(0, 'rgba(255, 244, 180, 0.80)');
  glow.addColorStop(0.55, 'rgba(255, 190, 60, 0.30)');
  glow.addColorStop(1, 'rgba(255, 180, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(hx, hy, 35, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FFC94D';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(hx, hy, 24, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(a) * 24, hy + Math.sin(a) * 24);
    ctx.lineTo(hx + Math.cos(a) * (i % 2 === 0 ? 34 : 29), hy + Math.sin(a) * (i % 2 === 0 ? 34 : 29));
    ctx.stroke();
  }

  // Flowing pleated priestly ivory robe
  ctx.fillStyle = tone3(ctx, 22, -74, -28, -2, '#FFF9EB', '#E4D0AE', '#8E714C');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-14, -74);
  ctx.lineTo(14, -74);
  ctx.quadraticCurveTo(24, -38, 29, -2);
  ctx.lineTo(-29, -2);
  ctx.quadraticCurveTo(-24, -38, -14, -74);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden embroidered stole & flared sleeves
  ctx.fillStyle = tone3(ctx, 11, -74, -11, -4, '#FFE694', '#DC9D32', '#7E4F10');
  ctx.beginPath();
  ctx.moveTo(-7.5, -73);
  ctx.lineTo(7.5, -73);
  ctx.lineTo(13, -4);
  ctx.lineTo(-11, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hooded mystic cowl + luminous golden eyes
  ctx.fillStyle = tone3(ctx, 13, -102, -15, -74, '#FFF6E0', '#E0C9A0', '#896D48');
  ctx.beginPath();
  ctx.arc(-1, -88, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#24170E';
  ctx.beginPath();
  ctx.ellipse(3, -87, 7.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFE894';
  ctx.beginPath();
  ctx.arc(5.5, -88, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Tall bronze solar crozier staff + cradle prongs + floating prism
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(29, -2);
  ctx.lineTo(29, -90);
  ctx.stroke();
  ctx.strokeStyle = '#CE9844';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(29, -2);
  ctx.lineTo(29, -90);
  ctx.stroke();

  ctx.strokeStyle = '#EBBF66';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(20, -101);
  ctx.quadraticCurveTo(29, -86, 38, -101);
  ctx.stroke();

  const px = 29;
  const py = -114;
  ctx.fillStyle = 'rgba(130, 245, 255, 0.36)';
  ctx.beginPath();
  ctx.arc(px, py, 17, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = tone3(ctx, px + 9, py - 14, px - 9, py + 14, '#FFFFFF', '#90F8FF', '#288CA6');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(px, py - 16);
  ctx.lineTo(px + 10.5, py);
  ctx.lineTo(px, py + 15);
  ctx.lineTo(px - 10.5, py);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawCogHound(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  // Far mechanical piston legs
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-15, -28); ctx.lineTo(-19, -10); ctx.lineTo(-13, 0);
  ctx.moveTo(15, -28); ctx.lineTo(19, -10); ctx.lineTo(15, 0);
  ctx.stroke();
  ctx.strokeStyle = '#4B2E16';
  ctx.lineWidth = 3.8;
  ctx.stroke();

  // Meshed clockwork gears
  drawGear(ctx, -15, -36, 16, 8, tone3(ctx, -4, -50, -26, -20, '#E8B664', '#A86F2C', '#502E11'));
  drawGear(ctx, 8, -34, 18, 9, tone3(ctx, 18, -50, -4, -18, '#ECC06E', '#B37932', '#583412'));

  // Jagged dorsal gear-tooth ridge
  ctx.fillStyle = '#E0A448';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  for (let i = -26; i <= 16; i += 9) {
    ctx.fillRect(i, -55, 6.5, 10);
    ctx.strokeRect(i, -55, 6.5, 10);
  }

  // Near piston legs with bronze joint pins
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-26, -30); ctx.lineTo(-36, -14); ctx.lineTo(-32, 0);
  ctx.moveTo(24, -28); ctx.lineTo(34, -14); ctx.lineTo(36, 0);
  ctx.stroke();
  ctx.strokeStyle = '#A67236';
  ctx.lineWidth = 4.2;
  ctx.stroke();

  // Armored chassis rib
  ctx.fillStyle = tone3(ctx, 16, -48, -28, -18, '#C28640', '#7E4F1F', '#3C220A');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.roundRect(-30, -46, 50, 23, 7);
  ctx.fill();
  ctx.stroke();

  // Angular armored snout + JAGGED SAW-TOOTH JAW
  ctx.fillStyle = tone3(ctx, 48, -54, 16, -20, '#ECC06E', '#A26A2D', '#4A2B10');
  ctx.beginPath();
  ctx.moveTo(16, -52);
  ctx.lineTo(50, -40);
  ctx.lineTo(46, -29);
  ctx.lineTo(25, -31);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#6A3F1A';
  ctx.beginPath();
  ctx.moveTo(18, -27);
  ctx.lineTo(46, -21);
  ctx.lineTo(40, -12);
  ctx.lineTo(14, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F5F7FA';
  ctx.beginPath();
  ctx.moveTo(27, -29); ctx.lineTo(30, -22); ctx.lineTo(33, -29);
  ctx.lineTo(36, -21); ctx.lineTo(39, -29); ctx.lineTo(42, -22);
  ctx.closePath();
  ctx.fill();

  // Crimson optic sensor
  ctx.fillStyle = '#FF3824';
  ctx.beginPath();
  ctx.arc(32, -40, 5.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFE3DD';
  ctx.beginPath();
  ctx.arc(33.5, -41.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, -51);
  ctx.lineTo(48, -40);
  ctx.stroke();

  ctx.restore();
}

function drawLensSentinel(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  const drawLeg = (tx, ty, color) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(tx * 0.55, -28);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4.6;
    ctx.stroke();
  };
  drawLeg(2, 4, '#244643');
  drawLeg(-34, 0, '#3D736D');
  drawLeg(34, 0, '#599C93');

  ctx.fillStyle = tone3(ctx, 20, -72, -20, -48, '#72B6AE', '#407E77', '#1B403C');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.roundRect(-21, -70, 42, 23, 6);
  ctx.fill();
  ctx.stroke();

  const lx = 3;
  const ly = -94;
  ctx.fillStyle = tone3(ctx, lx + 26, ly - 26, lx - 26, ly + 26, '#F5CD7C', '#B88038', '#563413');
  ctx.beginPath();
  ctx.arc(lx, ly, 29, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2B1B10';
  ctx.beginPath();
  ctx.arc(lx + 4, ly, 21.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#DFAA54';
  ctx.lineWidth = 2.1;
  ctx.stroke();

  ctx.strokeStyle = '#7A542A';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(lx + 4 + Math.cos(a) * 12, ly + Math.sin(a) * 12);
    ctx.lineTo(lx + 4 + Math.cos(a + 0.45) * 20, ly + Math.sin(a + 0.45) * 20);
    ctx.stroke();
  }

  const rg = ctx.createRadialGradient(lx + 9, ly - 4, 2, lx + 6, ly, 14.5);
  rg.addColorStop(0, '#FFF2EE');
  rg.addColorStop(0.32, '#FF5B45');
  rg.addColorStop(0.75, '#C41D14');
  rg.addColorStop(1, '#4A0805');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(lx + 6, ly, 14.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(lx, ly, 27.5, -1.2, 0.35);
  ctx.stroke();

  ctx.restore();
}

function drawBellGolem(ctx, flipX, isCaptain = false) {
  ctx.save();
  ctx.translate(CX, BASE_Y);
  ctx.scale(flipX ? -1 : 1, 1);

  const scaleH = isCaptain ? 1.2 : 1.0;

  if (isCaptain) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(-25, -40);
    ctx.lineTo(-25, -148);
    ctx.stroke();
    ctx.strokeStyle = '#DFAA54';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.fillStyle = tone3(ctx, -20, -146, -60, -90, '#F55F45', '#BD291B', '#5E110A');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-25, -144);
    ctx.lineTo(-62, -138);
    ctx.lineTo(-53, -116);
    ctx.lineTo(-62, -96);
    ctx.lineTo(-25, -102);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFC94D';
    ctx.fillRect(-46, -128, 14, 14);
  }

  ctx.fillStyle = tone3(ctx, 18, -22, -20, 0, '#724E2E', '#482E18', '#24150A');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.fillRect(-23, -21, 15, 21);
  ctx.strokeRect(-23, -21, 15, 21);
  ctx.fillRect(8, -21, 15, 21);
  ctx.strokeRect(8, -21, 15, 21);

  ctx.fillStyle = tone3(ctx, 6, -20, -6, -6, '#EC7656', '#AA3B22', '#4D160B');
  ctx.beginPath();
  ctx.arc(0, -14, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Stubby heavy hammer-gauntlets
  ctx.fillStyle = tone3(ctx, 46, -66, 28, -28, '#E0AC58', '#966328', '#4A2C10');
  ctx.beginPath();
  ctx.roundRect(-47, -62 * scaleH, 15, 29, 4);
  ctx.roundRect(32, -62 * scaleH, 15, 29, 4);
  ctx.fill();
  ctx.stroke();

  // Squat fluted cast-bronze bell body
  const topY = -90 * scaleH;
  ctx.fillStyle = isCaptain
    ? tone3(ctx, 32, topY, -36, -18, '#FCE298', '#D89C3C', '#6E4614')
    : tone3(ctx, 32, topY, -36, -18, '#DFAC64', '#926130', '#452811');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-25, topY);
  ctx.quadraticCurveTo(0, topY - 19, 25, topY);
  ctx.lineTo(40, -21);
  ctx.lineTo(-40, -21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isCaptain ? '#C83B2B' : '#448C84';
  ctx.fillRect(-33, -47 * scaleH, 66, 10.5);
  ctx.strokeRect(-33, -47 * scaleH, 66, 10.5);

  ctx.fillStyle = '#24140B';
  ctx.fillRect(-17, -72 * scaleH, 34, 9.5);
  ctx.fillStyle = '#FF422E';
  ctx.fillRect(-14, -70 * scaleH, 28, 5.5);

  if (isCaptain) {
    ctx.fillStyle = tone3(ctx, 18, topY - 26, -18, topY, '#FFF2B6', '#E0A43E', '#7E4E16');
    ctx.beginPath();
    ctx.moveTo(-21, topY - 6);
    ctx.lineTo(-12, topY - 29);
    ctx.lineTo(0, topY - 14);
    ctx.lineTo(12, topY - 29);
    ctx.lineTo(21, topY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.strokeStyle = RIM;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(23, topY + 2);
  ctx.lineTo(38, -23);
  ctx.stroke();

  ctx.restore();
}

function drawSparkMoth(ctx, flipX) {
  ctx.save();
  ctx.translate(CX, BASE_Y - 25);
  ctx.scale(flipX ? -1 : 1, 1);

  const glow = ctx.createRadialGradient(0, -58, 8, 0, -58, 50);
  glow.addColorStop(0, 'rgba(110, 245, 255, 0.38)');
  glow.addColorStop(1, 'rgba(110, 245, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -58, 50, 0, Math.PI * 2);
  ctx.fill();

  for (const dir of [-1, 1]) {
    ctx.fillStyle = tone3(ctx, dir * 46, -90, 0, -40, '#B4FCFF', '#E48D4E', '#6E3219');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(0, -60);
    ctx.quadraticCurveTo(dir * 54, -98, dir * 44, -47);
    ctx.quadraticCurveTo(dir * 23, -34, 0, -47);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = tone3(ctx, dir * 34, -47, 0, -24, '#84F0FA', '#BC6634', '#4A2210');
    ctx.beginPath();
    ctx.moveTo(0, -47);
    ctx.quadraticCurveTo(dir * 36, -37, dir * 25, -18);
    ctx.quadraticCurveTo(dir * 10, -22, 0, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#CEFFFF';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(dir * 4, -58);
    ctx.lineTo(dir * 35, -68);
    ctx.moveTo(dir * 4, -54);
    ctx.lineTo(dir * 33, -52);
    ctx.stroke();
  }

  ctx.fillStyle = tone3(ctx, 10, -74, -10, -26, '#CC904A', '#76471E', '#331C0A');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.ellipse(0, -49, 10.5, 23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#90F9FF';
  ctx.beginPath();
  ctx.arc(0, -61, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFD47E';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-4, -70); ctx.quadraticCurveTo(-13, -84, -19, -80);
  ctx.moveTo(4, -70); ctx.quadraticCurveTo(13, -84, 19, -80);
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

export function getUnitRaster(kind) {
  return getAsset('units', kind);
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

  const raster = getAsset('portraits', kind);
  if (raster) {
    ctx.drawImage(raster, 0, 0, w, h);
    return;
  }

  const grad = ctx.createRadialGradient(w * 0.38, h * 0.28, 3, w * 0.5, h * 0.5, w * 0.72);
  grad.addColorStop(0, '#7B5534');
  grad.addColorStop(1, '#26180F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const sprite = getUnitSprite(kind, 'S');
  ctx.drawImage(sprite, 22, 18, SPRITE_W * 2 - 44, SPRITE_H * 1.48, 1, 2, w - 2, h - 2);
}
