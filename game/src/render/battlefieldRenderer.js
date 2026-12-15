/**
 * Isometric battlefield renderer: dramatic sky/colossus landmark backdrop,
 * foreground ruin framing, high-contrast sandstone terraces, tile variation,
 * distinct rubble/props, contact shadows, and 2-frame idle units.
 */

import { BIOMES, ISO, PALETTE } from '../config.js';
import { tileAt } from '../rules/battlefield.js';
import { depthKey, tileToScreen } from './isoProjection.js';
import { getAsset } from './assetLoader.js';
import { getUnitRaster, getUnitSprite } from './characterArt.js';
import { drawColossusFace, drawColossusHand } from './colossusArt.js';

export function drawBackdrop(ctx, w, h, paletteId = 'sandstoneNoon', timeMs = 0) {
  const bio = BIOMES[paletteId] || BIOMES.sandstoneNoon;
  const bgImg = getAsset('backdrops', paletteId);
  if (bgImg) {
    const scale = Math.max(w / bgImg.width, h / bgImg.height);
    const dw = bgImg.width * scale;
    const dh = bgImg.height * scale;
    ctx.drawImage(bgImg, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
    return;
  }

  const playW = Math.max(400, w - 320);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, bio.skyTop);
  sky.addColorStop(0.54, bio.skyMid);
  sky.addColorStop(1, bio.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Warm sun corona
  const sunX = paletteId === 'sunsetCauseway' ? playW * 0.52 : playW * 0.18;
  const sunY = paletteId === 'sunsetCauseway' ? h * 0.34 : h * 0.16;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, w * 0.44);
  sunGrad.addColorStop(0, paletteId === 'sunsetCauseway' ? 'rgba(255, 200, 110, 0.72)' : 'rgba(255, 250, 224, 0.55)');
  sunGrad.addColorStop(1, 'rgba(255, 246, 214, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, w, h);

  // LAYER 1: Backdrop silhouette per biome
  ctx.save();
  if (paletteId === 'morningCliff') {
    // M2: Deep canyon walls & distant suspension bridge silhouette
    ctx.fillStyle = 'rgba(54, 72, 82, 0.42)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.28);
    ctx.lineTo(playW * 0.15, h * 0.34);
    ctx.lineTo(playW * 0.24, h * 0.68);
    ctx.lineTo(playW * 0.28, h);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(playW, h);
    ctx.lineTo(playW, h * 0.24);
    ctx.lineTo(playW * 0.84, h * 0.36);
    ctx.lineTo(playW * 0.76, h * 0.70);
    ctx.lineTo(playW * 0.72, h);
    ctx.closePath();
    ctx.fill();

    // Distant rope suspension bridge
    ctx.strokeStyle = 'rgba(42, 56, 66, 0.52)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(playW * 0.14, h * 0.42);
    ctx.quadraticCurveTo(playW * 0.48, h * 0.56, playW * 0.84, h * 0.40);
    ctx.stroke();

    // Drifting falling canyon debris specks
    ctx.fillStyle = 'rgba(130, 108, 86, 0.52)';
    for (let i = 0; i < 9; i++) {
      const dx = playW * (0.18 + ((i * 0.083) % 0.64));
      const dy = ((i * 97 + timeMs * (0.025 + (i % 3) * 0.008)) % (h * 0.75)) + h * 0.22;
      ctx.fillRect(dx, dy, 3 + (i % 3), 3 + ((i + 1) % 2));
    }
  } else if (paletteId === 'verdigrisHall') {
    // M3: Vaulted verdigris generator hall + arched windows + overhead brass pipes
    ctx.fillStyle = 'rgba(134, 212, 198, 0.14)';
    for (let i = 0; i < 4; i++) {
      const wx = playW * (0.06 + i * 0.24);
      ctx.beginPath();
      ctx.roundRect(wx, h * 0.10, 62, 160, [31, 31, 0, 0]);
      ctx.fill();
    }
    // Overhead riveted conduit pipes
    ctx.strokeStyle = 'rgba(79, 148, 138, 0.38)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.16);
    ctx.lineTo(playW, h * 0.16);
    ctx.moveTo(0, h * 0.23);
    ctx.lineTo(playW, h * 0.23);
    ctx.stroke();
  } else if (paletteId === 'sunsetCauseway') {
    // M4: Low sunset sun disk + broken viaduct arches
    ctx.fillStyle = 'rgba(255, 196, 104, 0.58)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(72, 30, 38, 0.48)';
    for (let i = 0; i < 5; i++) {
      const ax = playW * (0.04 + i * 0.20);
      ctx.fillRect(ax, h * 0.42, 22, h * 0.34);
      if (i !== 2) {
        ctx.beginPath();
        ctx.arc(ax + 72, h * 0.48, 52, Math.PI, 0);
        ctx.lineWidth = 12;
        ctx.strokeStyle = 'rgba(72, 30, 38, 0.45)';
        ctx.stroke();
      }
    }
  } else if (paletteId === 'goldenDusk') {
    // M5: Aurex's monumental bronze throne hall ribs & golden sanctuary arch
    ctx.strokeStyle = 'rgba(218, 152, 68, 0.24)';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(playW * 0.50, h * 0.62, playW * 0.46, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(playW * 0.50, h * 0.62, playW * 0.36, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Flanking throne-hall fluted bronze columns
    for (const fx of [0.06, 0.20, 0.80, 0.94]) {
      const cx = playW * fx;
      ctx.fillStyle = 'rgba(74, 42, 18, 0.56)';
      ctx.fillRect(cx - 18, h * 0.08, 36, h * 0.72);
      ctx.fillStyle = 'rgba(220, 160, 76, 0.26)';
      ctx.fillRect(cx - 14, h * 0.08, 6, h * 0.72);
    }
  } else {
    // M1: Sandstone horizon + broken bronze colossus arm & distant temple silhouette
    ctx.fillStyle = bio.duneBack;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.68);
    ctx.quadraticCurveTo(w * 0.24, h * 0.57, w * 0.52, h * 0.66);
    ctx.quadraticCurveTo(w * 0.80, h * 0.72, w, h * 0.62);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(130, 86, 46, 0.42)';
    ctx.beginPath();
    ctx.moveTo(w * 0.02, h * 0.72);
    ctx.lineTo(w * 0.06, h * 0.41);
    ctx.lineTo(w * 0.11, h * 0.38);
    ctx.lineTo(w * 0.14, h * 0.44);
    ctx.lineTo(w * 0.11, h * 0.51);
    ctx.lineTo(w * 0.09, h * 0.72);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // LAYER 2: Midground ruin / architecture layer per biome
  ctx.save();
  if (paletteId === 'sandstoneNoon') {
    // M1: Sandstone temple columns with carved sun glyphs & hanging crimson-gold banners
    const cols = [
      { x: playW * 0.07, y: h * 0.22, ch: 220 },
      { x: playW * 0.21, y: h * 0.17, ch: 175 },
      { x: playW * 0.84, y: h * 0.19, ch: 195 },
    ];
    for (const c of cols) {
      ctx.fillStyle = '#B8844E';
      ctx.strokeStyle = '#6E4520';
      ctx.lineWidth = 2;
      ctx.fillRect(c.x - 16, c.y, 32, c.ch);
      ctx.strokeRect(c.x - 16, c.y, 32, c.ch);
      // Capital
      ctx.fillStyle = '#D4A166';
      ctx.fillRect(c.x - 22, c.y - 10, 44, 12);
      ctx.strokeRect(c.x - 22, c.y - 10, 44, 12);
      // Carved sun glyph
      ctx.strokeStyle = '#FFE099';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(c.x, c.y + 38, 8, 0, Math.PI * 2);
      ctx.stroke();
      // Hanging temple banner
      const sway = Math.sin(timeMs * 0.002 + c.x) * 3;
      ctx.fillStyle = '#B83925';
      ctx.beginPath();
      ctx.moveTo(c.x - 10, c.y + 56);
      ctx.lineTo(c.x + 10, c.y + 56);
      ctx.lineTo(c.x + 8 + sway, c.y + 124);
      ctx.lineTo(c.x + sway, c.y + 112);
      ctx.lineTo(c.x - 8 + sway, c.y + 124);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFC94D';
      ctx.fillRect(c.x - 4 + sway * 0.4, c.y + 72, 8, 12);
    }
  } else if (paletteId === 'morningCliff') {
    // M2: Midground canyon crags & bridge anchor pylons
    ctx.fillStyle = '#566972';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.78);
    ctx.lineTo(playW * 0.11, h * 0.46);
    ctx.lineTo(playW * 0.19, h * 0.62);
    ctx.lineTo(playW * 0.24, h * 0.84);
    ctx.lineTo(0, h * 0.84);
    ctx.closePath();
    ctx.fill();
  } else if (paletteId === 'verdigrisHall') {
    // M3: Midground brass coil towers & vertical generator pipes
    for (const fx of [0.08, 0.88]) {
      const tx = playW * fx;
      ctx.fillStyle = '#2B5350';
      ctx.strokeStyle = '#142A28';
      ctx.lineWidth = 2;
      ctx.fillRect(tx - 18, h * 0.24, 36, h * 0.48);
      ctx.strokeRect(tx - 18, h * 0.24, 36, h * 0.48);
      // Copper coil rings
      ctx.strokeStyle = '#C97A42';
      ctx.lineWidth = 5;
      for (let r = 0; r < 5; r++) {
        ctx.beginPath();
        ctx.moveTo(tx - 24, h * 0.30 + r * 22);
        ctx.lineTo(tx + 24, h * 0.30 + r * 22);
        ctx.stroke();
      }
      // Glowing cyan finial orb
      ctx.fillStyle = 'rgba(99, 224, 240, 0.78)';
      ctx.beginPath();
      ctx.arc(tx, h * 0.21, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (paletteId === 'sunsetCauseway') {
    // M4: Toppled bronze colossus armor slabs & shattered causeway piers
    ctx.fillStyle = '#5D2A2E';
    ctx.beginPath();
    ctx.moveTo(playW * 0.02, h * 0.76);
    ctx.lineTo(playW * 0.14, h * 0.46);
    ctx.lineTo(playW * 0.24, h * 0.58);
    ctx.lineTo(playW * 0.18, h * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#823D36';
    ctx.fillRect(playW * 0.82, h * 0.36, 28, h * 0.36);
  } else if (paletteId === 'goldenDusk') {
    // M5: Hanging throne-hall bronze censers with warm embers
    for (const fx of [0.13, 0.87]) {
      const cx = playW * fx;
      ctx.strokeStyle = '#5A3416';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h * 0.34);
      ctx.stroke();
      ctx.fillStyle = '#B87A35';
      ctx.beginPath();
      ctx.arc(cx, h * 0.36, 14, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 200, 80, 0.65)';
      ctx.beginPath();
      ctx.arc(cx, h * 0.34, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Atmospheric directional sunlight rays from upper-left
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const rayColor =
    paletteId === 'verdigrisHall'
      ? 'rgba(105, 224, 210, 0.08)'
      : paletteId === 'sunsetCauseway'
        ? 'rgba(255, 164, 96, 0.11)'
        : 'rgba(255, 232, 178, 0.09)';
  ctx.fillStyle = rayColor;
  for (let i = 0; i < 4; i++) {
    const rx = playW * (0.04 + i * 0.22);
    ctx.beginPath();
    ctx.moveTo(rx, 0);
    ctx.lineTo(rx + 68, 0);
    ctx.lineTo(rx + 250, h);
    ctx.lineTo(rx + 145, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Foreground dune / floor sweep
  ctx.fillStyle = bio.duneFront;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.82);
  ctx.quadraticCurveTo(w * 0.32, h * 0.76, w * 0.68, h * 0.84);
  ctx.lineTo(w, h * 0.80);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Foreground corner ruin slabs framing the diorama (outside board)
  ctx.save();
  ctx.fillStyle = paletteId === 'verdigrisHall' ? '#244240' : paletteId === 'morningCliff' ? '#495A63' : '#7A522D';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h - 66);
  ctx.lineTo(54, h - 40);
  ctx.lineTo(94, h);
  ctx.closePath();
  ctx.fill();

  const rx = w - 332;
  ctx.beginPath();
  ctx.moveTo(rx, h);
  ctx.lineTo(rx - 72, h);
  ctx.lineTo(rx - 26, h - 36);
  ctx.lineTo(rx, h - 46);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawIsoPrismBlock(
  ctx,
  cx,
  cy,
  halfW,
  halfH,
  extrudeH,
  topColor,
  leftColor,
  rightColor,
  trimColor,
  isEdgeCliff = false,
  isTerrace = false,
) {
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(cx, cy - halfH);
  ctx.lineTo(cx + halfW, cy);
  ctx.lineTo(cx, cy + halfH);
  ctx.lineTo(cx - halfW, cy);
  ctx.closePath();
  ctx.fill();

  // Directional top bevel: warm highlight along sunward upper-left edge, subtle recess lower-right
  ctx.strokeStyle = isTerrace ? 'rgba(255, 248, 224, 0.65)' : 'rgba(255, 245, 220, 0.38)';
  ctx.lineWidth = isTerrace ? 2 : 1.3;
  ctx.beginPath();
  ctx.moveTo(cx - halfW + 1, cy);
  ctx.lineTo(cx, cy - halfH + 1);
  ctx.lineTo(cx + halfW - 1, cy);
  ctx.stroke();

  if (isTerrace) {
    // Carved raised bronze-inlay inner lip on terraces
    ctx.strokeStyle = 'rgba(180, 108, 48, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - halfH * 0.78);
    ctx.lineTo(cx + halfW * 0.78, cy);
    ctx.lineTo(cx, cy + halfH * 0.78);
    ctx.lineTo(cx - halfW * 0.78, cy);
    ctx.closePath();
    ctx.stroke();
  }

  ctx.fillStyle = leftColor;
  ctx.beginPath();
  ctx.moveTo(cx - halfW, cy);
  ctx.lineTo(cx, cy + halfH);
  ctx.lineTo(cx, cy + halfH + extrudeH);
  ctx.lineTo(cx - halfW, cy + extrudeH);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = rightColor;
  ctx.beginPath();
  ctx.moveTo(cx, cy + halfH);
  ctx.lineTo(cx + halfW, cy);
  ctx.lineTo(cx + halfW, cy + extrudeH);
  ctx.lineTo(cx, cy + halfH + extrudeH);
  ctx.closePath();
  ctx.fill();

  // Thick cliff rock strata, vertical ashlar joints, & ground contact base on outer board edges
  if (isEdgeCliff && extrudeH > 16) {
    ctx.save();
    for (const frac of [0.28, 0.56, 0.82]) {
      const dy = extrudeH * frac;
      ctx.strokeStyle = frac === 0.56 ? 'rgba(20, 10, 4, 0.55)' : 'rgba(255, 224, 170, 0.18)';
      ctx.lineWidth = frac === 0.56 ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(cx - halfW + 1, cy + dy);
      ctx.lineTo(cx, cy + halfH + dy);
      ctx.lineTo(cx + halfW - 1, cy + dy);
      ctx.stroke();
    }
    // Weathered stone block joints on front-left & front-right faces
    ctx.strokeStyle = 'rgba(20, 10, 4, 0.42)';
    ctx.lineWidth = 1.2;
    for (const jf of [0.35, 0.7]) {
      const lx = cx - halfW + halfW * jf;
      const ly = cy + halfH * jf;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, ly + extrudeH * 0.56);
      ctx.stroke();
      const rx = cx + halfW * jf;
      const ry = cy + halfH * (1 - jf);
      ctx.beginPath();
      ctx.moveTo(rx, ry + extrudeH * 0.56);
      ctx.lineTo(rx, ry + extrudeH);
      ctx.stroke();
    }
    // Dark base ground-contact rim
    ctx.strokeStyle = 'rgba(12, 6, 3, 0.65)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, cy + extrudeH);
    ctx.lineTo(cx, cy + halfH + extrudeH);
    ctx.lineTo(cx + halfW, cy + extrudeH);
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = trimColor || 'rgba(72, 44, 20, 0.38)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - halfH);
  ctx.lineTo(cx + halfW, cy);
  ctx.lineTo(cx, cy + halfH);
  ctx.lineTo(cx - halfW, cy);
  ctx.closePath();
  ctx.stroke();
}

function drawTileDetails(ctx, tile, x, y, pos, scale, paletteId = 'sandstoneNoon') {
  const variant = ((x * 37 + y * 91 + x * y * 13) & 0x7fffffff) % 3;

  if (tile.t === 'rubble') {
    // Visibly broken sandstone chunks & dark dust crevices
    ctx.save();
    ctx.fillStyle = 'rgba(78, 50, 26, 0.35)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + 1 * scale, 22 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    const chunks = [
      { ox: -12, oy: 2, w: 9, h: 6, c: '#B88954' },
      { ox: 6, oy: -4, w: 8, h: 5, c: '#C79B65' },
      { ox: 1, oy: 5, w: 10, h: 6, c: '#8F6338' },
      { ox: -4, oy: -6, w: 6, h: 4, c: '#DFBD88' },
    ];
    for (const ch of chunks) {
      ctx.fillStyle = ch.c;
      ctx.strokeStyle = '#523418';
      ctx.lineWidth = 1;
      ctx.fillRect(pos.x + ch.ox * scale, pos.y + ch.oy * scale, ch.w * scale, ch.h * scale);
      ctx.strokeRect(pos.x + ch.ox * scale, pos.y + ch.oy * scale, ch.w * scale, ch.h * scale);
    }
    ctx.restore();
    return;
  }

  // 3 deterministic stone texture variants per biome
  ctx.save();
  if (variant === 0) {
    // Ashlar stone slab seam
    ctx.strokeStyle = paletteId === 'verdigrisHall' ? 'rgba(26, 62, 58, 0.28)' : 'rgba(92, 58, 26, 0.24)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(pos.x - 16 * scale, pos.y - 2 * scale);
    ctx.lineTo(pos.x + 14 * scale, pos.y + 6 * scale);
    ctx.moveTo(pos.x - 4 * scale, pos.y + 2 * scale);
    ctx.lineTo(pos.x + 6 * scale, pos.y - 8 * scale);
    ctx.stroke();
  } else if (variant === 1) {
    // Weathered stone crack & pebble fleck
    ctx.strokeStyle = 'rgba(84, 52, 24, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pos.x - 14 * scale, pos.y - 2 * scale);
    ctx.lineTo(pos.x - 2 * scale, pos.y + 3 * scale);
    ctx.lineTo(pos.x + 10 * scale, pos.y - 2 * scale);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 244, 214, 0.24)';
    ctx.fillRect(pos.x - 9 * scale, pos.y + 3 * scale, 4 * scale, 2.5 * scale);
  } else {
    // Biome accent: sand drift / verdigris stain / golden glyph inlay
    ctx.fillStyle =
      paletteId === 'verdigrisHall'
        ? 'rgba(79, 178, 166, 0.22)'
        : paletteId === 'goldenDusk'
          ? 'rgba(255, 210, 110, 0.18)'
          : 'rgba(255, 245, 218, 0.24)';
    ctx.beginPath();
    ctx.ellipse(pos.x + 5 * scale, pos.y + 2 * scale, 15 * scale, 4.5 * scale, -0.32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBoardEdgeProps(ctx, board, cam, paletteId, timeMs) {
  // LAYER 3: Biome props positioned cleanly outside the board perimeter
  ctx.save();
  const s = cam.scale;
  const edgeSpots = [
    { x: -1.15, y: 1.6 },
    { x: board.w + 0.15, y: 2.0 },
    { x: 1.6, y: board.h + 0.2 },
    { x: board.w - 1.6, y: board.h + 0.2 },
  ];
  for (let i = 0; i < edgeSpots.length; i++) {
    const sp = edgeSpots[i];
    const p = tileToScreen(sp.x, sp.y, 0, cam);
    if (paletteId === 'sandstoneNoon' || paletteId === 'sunsetCauseway') {
      // Carved sandstone obelisk / banner post
      ctx.fillStyle = paletteId === 'sunsetCauseway' ? '#6D3A34' : '#B58450';
      ctx.strokeStyle = '#3B2210';
      ctx.lineWidth = 1.6;
      ctx.fillRect(p.x - 8 * s, p.y - 34 * s, 16 * s, 34 * s);
      ctx.strokeRect(p.x - 8 * s, p.y - 34 * s, 16 * s, 34 * s);
      if (i % 2 === 0) {
        const sway = Math.sin(timeMs * 0.003 + i) * 3 * s;
        ctx.fillStyle = '#C83B2B';
        ctx.beginPath();
        ctx.moveTo(p.x + 6 * s, p.y - 32 * s);
        ctx.lineTo(p.x + 22 * s + sway, p.y - 26 * s);
        ctx.lineTo(p.x + 6 * s, p.y - 16 * s);
        ctx.closePath();
        ctx.fill();
      }
    } else if (paletteId === 'morningCliff') {
      // Rope bridge anchor post
      ctx.fillStyle = '#6B4829';
      ctx.strokeStyle = '#2B190B';
      ctx.lineWidth = 1.6;
      ctx.fillRect(p.x - 5 * s, p.y - 26 * s, 10 * s, 26 * s);
      ctx.strokeRect(p.x - 5 * s, p.y - 26 * s, 10 * s, 26 * s);
    } else if (paletteId === 'verdigrisHall') {
      // Verdigris pipe manifold
      ctx.fillStyle = '#3B756E';
      ctx.strokeStyle = '#183330';
      ctx.lineWidth = 1.6;
      ctx.fillRect(p.x - 7 * s, p.y - 30 * s, 14 * s, 30 * s);
      ctx.strokeRect(p.x - 7 * s, p.y - 30 * s, 14 * s, 30 * s);
      ctx.fillStyle = '#63E0F0';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 33 * s, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (paletteId === 'goldenDusk') {
      // Gilt bronze brazier with warm flame
      ctx.fillStyle = '#8F5A24';
      ctx.strokeStyle = '#2E1707';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x - 10 * s, p.y - 22 * s);
      ctx.lineTo(p.x + 10 * s, p.y - 22 * s);
      ctx.lineTo(p.x + 6 * s, p.y);
      ctx.lineTo(p.x - 6 * s, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const fl = 0.85 + 0.2 * Math.sin(timeMs * 0.01 + i * 2);
      ctx.fillStyle = '#FFC94D';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 27 * s, 6 * s * fl, 9 * s * fl, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawProp(ctx, tile, cx, cy, scale, timeMs, mirrorFx = null) {
  ctx.save();
  const shakeX = mirrorFx ? Math.sin(timeMs * 0.09) * 3.5 * (mirrorFx.life / Math.max(1, mirrorFx.maxLife)) : 0;
  ctx.translate(cx + shakeX * scale, cy);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
  ctx.beginPath();
  ctx.ellipse(3, 3, 21, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (tile.t === 'pillar') {
    ctx.fillStyle = PALETTE.sandMid;
    ctx.strokeStyle = PALETTE.bronzeDark;
    ctx.lineWidth = 1.8;
    ctx.fillRect(-13, -44, 26, 44);
    ctx.strokeRect(-13, -44, 26, 44);
    ctx.fillStyle = PALETTE.sandLight;
    ctx.fillRect(-13, -44, 9, 44);
    ctx.fillStyle = PALETTE.bronze;
    ctx.fillRect(-14, -31, 28, 5);
    ctx.fillRect(-14, -10, 28, 5);
    ctx.fillStyle = PALETTE.sandLight;
    ctx.beginPath();
    ctx.moveTo(-13, -44);
    ctx.lineTo(-4, -52);
    ctx.lineTo(5, -45);
    ctx.lineTo(13, -50);
    ctx.lineTo(13, -44);
    ctx.closePath();
    ctx.fill();
  } else if (tile.t === 'mirror') {
    ctx.fillStyle = PALETTE.bronzeDark;
    ctx.beginPath();
    ctx.ellipse(0, 2, 17, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.bronze;
    ctx.fillRect(-4, -14, 8, 15);

    const dx = 21;
    const dy = tile.orient === '/' ? -10 : 10;
    const flashRatio = mirrorFx ? Math.max(0, mirrorFx.life / Math.max(1, mirrorFx.maxLife)) : 0;
    ctx.fillStyle = flashRatio > 0.15 ? 'rgba(255, 252, 224, 0.96)' : 'rgba(130, 232, 235, 0.78)';
    ctx.strokeStyle = flashRatio > 0.15 ? '#FFF4B8' : PALETTE.bronze;
    ctx.lineWidth = flashRatio > 0.15 ? 4.5 : 3.5;
    ctx.beginPath();
    ctx.moveTo(-dx, -8 - dy);
    ctx.lineTo(dx, -8 + dy);
    ctx.lineTo(dx, -38 + dy);
    ctx.lineTo(-dx, -38 - dy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-dx * 0.45, -18 - dy * 0.45);
    ctx.lineTo(dx * 0.45, -30 + dy * 0.45);
    ctx.stroke();
  } else if (tile.t === 'prism') {
    ctx.fillStyle = PALETTE.bronze;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(195, 250, 255, 0.88)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.lineTo(16, -21);
    ctx.lineTo(0, -3);
    ctx.lineTo(-16, -21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tile.t === 'coil') {
    ctx.fillStyle = '#52341A';
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D67D42';
    ctx.lineWidth = 4;
    for (let y = -8; y >= -28; y -= 7) {
      ctx.beginPath();
      ctx.ellipse(0, y, 11, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const pulse = 0.6 + 0.4 * Math.sin(timeMs * 0.008);
    ctx.fillStyle = `rgba(99, 224, 240, ${pulse})`;
    ctx.beginPath();
    ctx.arc(0, -36, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawStructure(ctx, struct, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
  ctx.beginPath();
  ctx.ellipse(3, 3, 21, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (struct.kind === 'relay') {
    ctx.fillStyle = PALETTE.bronze;
    ctx.strokeStyle = PALETTE.bronzeDark;
    ctx.lineWidth = 2.4;
    ctx.fillRect(-12, -40, 24, 40);
    ctx.strokeRect(-12, -40, 24, 40);
    ctx.fillStyle = '#FFE38A';
    ctx.beginPath();
    ctx.arc(0, -45, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (struct.kind === 'pylon') {
    const pylonImg = getUnitRaster('pylon');
    if (pylonImg) {
      const dh = 92;
      const dw = dh * (pylonImg.width / Math.max(1, pylonImg.height));
      ctx.drawImage(pylonImg, -dw * 0.5, -dh + 10, dw, dh);
    } else {
      ctx.fillStyle = PALETTE.verdigris;
      ctx.strokeStyle = '#1C3532';
      ctx.lineWidth = 2.4;
      ctx.fillRect(-8, -44, 16, 44);
      ctx.strokeRect(-8, -44, 16, 44);
      ctx.fillStyle = PALETTE.enemyLine;
      ctx.beginPath();
      ctx.arc(0, -47, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Grounds the isometric board into an architectural temple plinth / canyon gorge / generator hall
 * behind and beneath the board diamond so it reads as part of a world rather than floating.
 */
function drawBoardEnvironmentBase(ctx, board, cam, paletteId, timeMs) {
  const s = cam.scale;
  const halfW = (ISO.tileW / 2) * s;
  const halfH = (ISO.tileH / 2) * s;

  const pTop = tileToScreen(0, 0, 0, cam);
  const pRight = tileToScreen(board.w - 1, 0, 0, cam);
  const pBot = tileToScreen(board.w - 1, board.h - 1, 0, cam);
  const pLeft = tileToScreen(0, board.h - 1, 0, cam);

  const vTop = { x: pTop.x, y: pTop.y - halfH };
  const vRight = { x: pRight.x + halfW, y: pRight.y };
  const vBot = { x: pBot.x, y: pBot.y + halfH };
  const vLeft = { x: pLeft.x - halfW, y: pLeft.y };

  ctx.save();

  // Grounding perimeter blend: directional cast shadow + sandstone plinth apron so board never floats
  const hasRasterTiles = Boolean(getAsset('tiles', 'sand1'));
  if (hasRasterTiles) {
    const skirtDrop = 24 * s;
    // Broad soft contact shadow on the clearing backdrop (sun upper-left -> shadow lower-right)
    ctx.save();
    ctx.shadowColor = paletteId === 'morningCliff' ? 'rgba(6, 12, 18, 0.78)' : 'rgba(16, 8, 3, 0.68)';
    ctx.shadowBlur = 28 * s;
    ctx.shadowOffsetX = 12 * s;
    ctx.shadowOffsetY = 20 * s;
    ctx.fillStyle = paletteId === 'morningCliff' ? 'rgba(10, 18, 24, 0.40)' : 'rgba(18, 10, 4, 0.46)';
    ctx.beginPath();
    ctx.moveTo(vTop.x, vTop.y + 4 * s);
    ctx.lineTo(vRight.x + 2 * s, vRight.y + skirtDrop * 0.75);
    ctx.lineTo(vBot.x + 4 * s, vBot.y + skirtDrop + 10 * s);
    ctx.lineTo(vLeft.x - 2 * s, vLeft.y + skirtDrop * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Soft stepped sandstone plinth rim hugging solid temple/hall arenas (skipped on open canyon chasm)
    if (paletteId !== 'morningCliff') {
      const plinthL = paletteId === 'verdigrisHall' ? '#2A433E' : paletteId === 'sunsetCauseway' ? '#563024' : '#734B26';
      const plinthR = paletteId === 'verdigrisHall' ? '#192A27' : paletteId === 'sunsetCauseway' ? '#381C14' : '#4C2F16';
      const plinthTop = paletteId === 'verdigrisHall' ? '#395751' : paletteId === 'sunsetCauseway' ? '#6D3E30' : '#8A5E34';
      const out = 11 * s;
      const base = skirtDrop + 2 * s;
      const thick = 11 * s;
      ctx.fillStyle = plinthTop;
      ctx.beginPath();
      ctx.moveTo(vLeft.x - out, vLeft.y + base * 0.85);
      ctx.lineTo(vBot.x, vBot.y + base + out * 0.5);
      ctx.lineTo(vRight.x + out, vRight.y + base * 0.85);
      ctx.lineTo(vBot.x, vBot.y + base - 4 * s);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = plinthL;
      ctx.beginPath();
      ctx.moveTo(vLeft.x - out, vLeft.y + base * 0.85);
      ctx.lineTo(vBot.x, vBot.y + base + out * 0.5);
      ctx.lineTo(vBot.x, vBot.y + base + out * 0.5 + thick);
      ctx.lineTo(vLeft.x - out, vLeft.y + base * 0.85 + thick);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = plinthR;
      ctx.beginPath();
      ctx.moveTo(vBot.x, vBot.y + base + out * 0.5);
      ctx.lineTo(vRight.x + out, vRight.y + base * 0.85);
      ctx.lineTo(vRight.x + out, vRight.y + base * 0.85 + thick);
      ctx.lineTo(vBot.x, vBot.y + base + out * 0.5 + thick);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Deep ambient plinth / ground cast shadow under entire board footprint
  const dropY = (ISO.baseSlabH + 34) * s;
  ctx.fillStyle = paletteId === 'morningCliff' ? 'rgba(14, 22, 28, 0.55)' : 'rgba(26, 14, 7, 0.45)';
  ctx.beginPath();
  ctx.moveTo(vLeft.x - 16 * s, vLeft.y + dropY * 0.9);
  ctx.lineTo(vBot.x, vBot.y + dropY + 18 * s);
  ctx.lineTo(vRight.x + 16 * s, vRight.y + dropY * 0.9);
  ctx.lineTo(vRight.x + 8 * s, vRight.y + 8 * s);
  ctx.lineTo(vBot.x, vBot.y + 12 * s);
  ctx.lineTo(vLeft.x - 8 * s, vLeft.y + 8 * s);
  ctx.closePath();
  ctx.fill();

  // Outer stepped stone foundation skirt hugging the front two sides on temple/hall maps
  if (paletteId !== 'morningCliff') {
    const stepOut = 18 * s;
    const stepTop = paletteId === 'verdigrisHall' ? '#415F59' : paletteId === 'sunsetCauseway' ? '#7D4D3B' : '#B58957';
    const stepL = paletteId === 'verdigrisHall' ? '#2A433F' : paletteId === 'sunsetCauseway' ? '#583226' : '#8A5E35';
    const stepR = paletteId === 'verdigrisHall' ? '#1A2B28' : paletteId === 'sunsetCauseway' ? '#3B1E16' : '#57371B';
    const baseDrop = (ISO.baseSlabH + 26) * s;
    const stepThick = 24 * s;

    // Stepped outer apron ledge
    ctx.fillStyle = stepTop;
    ctx.beginPath();
    ctx.moveTo(vLeft.x - stepOut, vLeft.y + baseDrop * 0.78);
    ctx.lineTo(vBot.x, vBot.y + baseDrop + stepOut * 0.55);
    ctx.lineTo(vRight.x + stepOut, vRight.y + baseDrop * 0.78);
    ctx.lineTo(vRight.x, vRight.y + baseDrop * 0.65);
    ctx.lineTo(vBot.x, vBot.y + baseDrop * 0.9);
    ctx.lineTo(vLeft.x, vLeft.y + baseDrop * 0.65);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = stepL;
    ctx.beginPath();
    ctx.moveTo(vLeft.x - stepOut, vLeft.y + baseDrop * 0.78);
    ctx.lineTo(vBot.x, vBot.y + baseDrop + stepOut * 0.55);
    ctx.lineTo(vBot.x, vBot.y + baseDrop + stepOut * 0.55 + stepThick);
    ctx.lineTo(vLeft.x - stepOut, vLeft.y + baseDrop * 0.78 + stepThick);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = stepR;
    ctx.beginPath();
    ctx.moveTo(vBot.x, vBot.y + baseDrop + stepOut * 0.55);
    ctx.lineTo(vRight.x + stepOut, vRight.y + baseDrop * 0.78);
    ctx.lineTo(vRight.x + stepOut, vRight.y + baseDrop * 0.78 + stepThick);
    ctx.lineTo(vBot.x, vBot.y + baseDrop + stepOut * 0.55 + stepThick);
    ctx.closePath();
    ctx.fill();
  }

  // Back-edge architectural colonnade / retaining parapet along NW & NE borders (behind playable tiles)
  if (paletteId === 'sandstoneNoon' || paletteId === 'sunsetCauseway') {
    const wallH = 34 * s;
    const isSunset = paletteId === 'sunsetCauseway';
    // NW parapet wall behind x=0
    ctx.fillStyle = isSunset ? '#7E4A3E' : '#C89962';
    ctx.strokeStyle = '#3B220F';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(vLeft.x, vLeft.y);
    ctx.lineTo(vTop.x, vTop.y);
    ctx.lineTo(vTop.x, vTop.y - wallH);
    ctx.lineTo(vLeft.x, vLeft.y - wallH * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // NE parapet wall behind y=0
    ctx.fillStyle = isSunset ? '#5A312A' : '#9B6E3E';
    ctx.beginPath();
    ctx.moveTo(vTop.x, vTop.y);
    ctx.lineTo(vRight.x, vRight.y);
    ctx.lineTo(vRight.x, vRight.y - wallH * 0.65);
    ctx.lineTo(vTop.x, vTop.y - wallH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Integrated fluted half-columns & bronze torch brackets along NW & NE parapet
    for (const frac of [0.22, 0.52, 0.82]) {
      for (const [ax, ay, bx, by] of [
        [vLeft.x, vLeft.y, vTop.x, vTop.y],
        [vTop.x, vTop.y, vRight.x, vRight.y],
      ]) {
        const cx = ax + (bx - ax) * frac;
        const cy = ay + (by - ay) * frac - 18 * s;
        const colH = (isSunset && frac === 0.52 ? 42 : 66) * s;
        ctx.fillStyle = isSunset ? '#8B5242' : '#D9AE76';
        ctx.fillRect(cx - 9 * s, cy - colH, 18 * s, colH);
        ctx.strokeRect(cx - 9 * s, cy - colH, 18 * s, colH);
        // Sun glyph medallion
        ctx.strokeStyle = '#FFE28A';
        ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.arc(cx, cy - colH * 0.52, 4.5 * s, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#3B220F';
      }
    }
  } else if (paletteId === 'morningCliff') {
    // Deep striated canyon cliff wall plunging cleanly downward below the chasm + suspension cables
    ctx.fillStyle = '#3F525C';
    ctx.strokeStyle = '#1E2A30';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.moveTo(vTop.x, vTop.y);
    ctx.lineTo(vRight.x, vRight.y);
    ctx.lineTo(vRight.x + 12 * s, vRight.y + 82 * s);
    ctx.lineTo(vTop.x - 6 * s, vTop.y + 52 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Iron suspension winch cables anchoring bridge flanks
    ctx.strokeStyle = '#D4AE74';
    ctx.lineWidth = 2.2 * s;
    for (const rowY of [2.0, 3.0]) {
      const bL = tileToScreen(-0.6, rowY, 0, cam);
      const bR = tileToScreen(board.w - 0.4, rowY, 0, cam);
      ctx.beginPath();
      ctx.moveTo(bL.x - 16 * s, bL.y - 24 * s);
      ctx.quadraticCurveTo((bL.x + bR.x) * 0.5, (bL.y + bR.y) * 0.5 + 14 * s, bR.x + 16 * s, bR.y - 24 * s);
      ctx.stroke();
    }
  } else if (paletteId === 'verdigrisHall') {
    // Vaulted verdigris turbine wall & curved copper boiler conduits behind NW/NE edges
    for (const [ax, ay, bx, by, fill] of [
      [vLeft.x, vLeft.y, vTop.x, vTop.y, '#284C47'],
      [vTop.x, vTop.y, vRight.x, vRight.y, '#1D3936'],
    ]) {
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#0F211F';
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx, by - 44 * s);
      ctx.lineTo(ax, ay - 30 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing cyan power conduit pipe running along retaining wall
      ctx.strokeStyle = '#D17D42';
      ctx.lineWidth = 6 * s;
      ctx.beginPath();
      ctx.moveTo(ax, ay - 16 * s);
      ctx.lineTo(bx, by - 24 * s);
      ctx.stroke();

      const pulse = 0.65 + 0.35 * Math.sin(timeMs * 0.006);
      ctx.strokeStyle = `rgba(99, 224, 240, ${pulse})`;
      ctx.lineWidth = 2.2 * s;
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawBattlefield(ctx, state, cam, animOverrides, uiState, timeMs) {
  const { board } = state;
  const bio = BIOMES[state.palette] || BIOMES.sandstoneNoon;
  const halfW = (ISO.tileW / 2) * cam.scale;
  const halfH = (ISO.tileH / 2) * cam.scale;

  // Grounding architectural foundation & back colonnade behind board
  drawBoardEnvironmentBase(ctx, board, cam, state.palette || 'sandstoneNoon', timeMs);

  // Pass 1: base tiles
  for (let sum = 0; sum <= board.w + board.h - 2; sum++) {
    for (let x = 0; x < board.w; x++) {
      const y = sum - x;
      if (y < 0 || y >= board.h) continue;
      const tile = tileAt(board, x, y);
      const tileOv = animOverrides?.tiles?.get(`${x},${y}`);
      const renderType = tileOv ? tileOv.type : tile.t;
      const pos = tileToScreen(x, y, tile.h, cam);

      if (renderType === 'chasm') {
        // (a) Deep void gradient + inner cliff walls + drifting mist (never flat squares)
        const voidGrad = ctx.createLinearGradient(pos.x, pos.y - halfH, pos.x, pos.y + halfH);
        voidGrad.addColorStop(0, bio.chasmTop);
        voidGrad.addColorStop(0.55, bio.chasmDeep);
        voidGrad.addColorStop(1, '#0A0604');
        ctx.fillStyle = voidGrad;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y - halfH);
        ctx.lineTo(pos.x + halfW, pos.y);
        ctx.lineTo(pos.x, pos.y + halfH);
        ctx.lineTo(pos.x - halfW, pos.y);
        ctx.closePath();
        ctx.fill();

        // Inner rocky cliff rim along upper-left & upper-right cut edges
        const cliffDepth = 10 * cam.scale;
        ctx.fillStyle = 'rgba(122, 86, 52, 0.55)';
        ctx.beginPath();
        ctx.moveTo(pos.x - halfW, pos.y);
        ctx.lineTo(pos.x, pos.y - halfH);
        ctx.lineTo(pos.x, pos.y - halfH + cliffDepth);
        ctx.lineTo(pos.x - halfW + 4 * cam.scale, pos.y + 2 * cam.scale);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(72, 48, 28, 0.65)';
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y - halfH);
        ctx.lineTo(pos.x + halfW, pos.y);
        ctx.lineTo(pos.x + halfW - 4 * cam.scale, pos.y + 2 * cam.scale);
        ctx.lineTo(pos.x, pos.y - halfH + cliffDepth);
        ctx.closePath();
        ctx.fill();

        // Subtle drifting mist streak across chasm void (no repetitive per-tile ovals)
        const drift = Math.sin(timeMs * 0.0014 + x * 0.7 + y * 0.5) * 10 * cam.scale;
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = bio.mist;
        ctx.lineWidth = 4 * cam.scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pos.x - halfW * 0.45 + drift, pos.y + 4 * cam.scale);
        ctx.lineTo(pos.x + halfW * 0.45 + drift, pos.y - 2 * cam.scale);
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = 'rgba(20, 12, 8, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y - halfH);
        ctx.lineTo(pos.x + halfW, pos.y);
        ctx.lineTo(pos.x, pos.y + halfH);
        ctx.lineTo(pos.x - halfW, pos.y);
        ctx.closePath();
        ctx.stroke();
        continue;
      }

      if (renderType === 'colossus' || renderType === 'eye') {
        drawIsoPrismBlock(ctx, pos.x, pos.y, halfW, halfH, (ISO.terraceH + ISO.baseSlabH) * cam.scale, '#7D5126', '#613B18', '#42250D', '#331A07', false, true);
        continue;
      }

      if (renderType === 'bridge' || renderType === 'bridgeCollapsing') {
        const dropFrac = tileOv?.collapseT ?? 0;
        // Deep canyon void beneath rope-plank bridge
        const voidGrad = ctx.createLinearGradient(pos.x, pos.y - halfH, pos.x, pos.y + halfH);
        voidGrad.addColorStop(0, bio.chasmTop);
        voidGrad.addColorStop(1, '#0A0604');
        ctx.fillStyle = voidGrad;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y - halfH);
        ctx.lineTo(pos.x + halfW, pos.y);
        ctx.lineTo(pos.x, pos.y + halfH);
        ctx.lineTo(pos.x - halfW, pos.y);
        ctx.closePath();
        ctx.fill();

        if (dropFrac < 0.96) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - dropFrac * 0.85);
          if (renderType === 'bridgeCollapsing') {
            // Left & right halves split apart and tilt into chasm
            for (const side of [-1, 1]) {
              ctx.save();
              ctx.translate(pos.x + side * dropFrac * 10 * cam.scale, pos.y + dropFrac * 26 * cam.scale);
              ctx.rotate(side * dropFrac * 0.42);
              ctx.fillStyle = side < 0 ? '#A6723E' : '#85572D';
              ctx.strokeStyle = '#3D220E';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(0, -halfH * 0.8);
              ctx.lineTo(side * halfW * 0.82, 0);
              ctx.lineTo(0, halfH * 0.8);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
          } else {
            // Intact weathered rope-plank bridge (raster texture when loaded)
            const bridgeImg = getAsset('tiles', 'bridge');
            if (bridgeImg) {
              ctx.drawImage(bridgeImg, pos.x - halfW, pos.y - halfH, halfW * 2, halfH * 2);
            } else {
              ctx.fillStyle = '#A6723E';
              ctx.strokeStyle = '#3D220E';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.moveTo(pos.x, pos.y - halfH * 0.86);
              ctx.lineTo(pos.x + halfW * 0.86, pos.y);
              ctx.lineTo(pos.x, pos.y + halfH * 0.86);
              ctx.lineTo(pos.x - halfW * 0.86, pos.y);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();

              // Plank slats & braided rope rails
              ctx.strokeStyle = '#4A2B12';
              ctx.lineWidth = 1.3;
              for (let k = -2; k <= 2; k++) {
                const frac = k * 0.24;
                ctx.beginPath();
                ctx.moveTo(pos.x + halfW * (frac - 0.38), pos.y + halfH * (-frac - 0.38));
                ctx.lineTo(pos.x + halfW * (frac + 0.38), pos.y + halfH * (-frac + 0.38));
                ctx.stroke();
              }
              ctx.strokeStyle = '#D9B67A';
              ctx.lineWidth = 2.0 * cam.scale;
              ctx.beginPath();
              ctx.moveTo(pos.x - halfW * 0.84, pos.y - 2 * cam.scale);
              ctx.lineTo(pos.x, pos.y - halfH * 0.84 - 2 * cam.scale);
              ctx.moveTo(pos.x + halfW * 0.84, pos.y - 2 * cam.scale);
              ctx.lineTo(pos.x, pos.y + halfH * 0.84 - 2 * cam.scale);
              ctx.stroke();
            }

            // Glowing fracture lines if marked cracked prior to beam collapse
            if (tileOv?.cracked) {
              ctx.strokeStyle = '#FFE38A';
              ctx.lineWidth = 2.2 * cam.scale;
              ctx.beginPath();
              ctx.moveTo(pos.x - halfW * 0.3, pos.y - halfH * 0.25);
              ctx.lineTo(pos.x + 2 * cam.scale, pos.y);
              ctx.lineTo(pos.x + halfW * 0.28, pos.y + halfH * 0.3);
              ctx.stroke();
            }
          }
          ctx.restore();
        }
        continue;
      }

      const isTerrace = renderType === 'terrace';
      const isOuterEdge = x === board.w - 1 || y === board.h - 1;
      const variantKey = `sand${(((x * 37 + y * 91 + x * y * 13) & 0x7fffffff) % 3) + 1}`;
      const tileTex = getAsset('tiles', variantKey);
      if (tileTex) {
        const extrude = (isTerrace ? ISO.terraceH + (isOuterEdge ? 22 : 10) : (isOuterEdge ? 24 : 9)) * cam.scale;
        const sideL = isOuterEdge
          ? (state.palette === 'verdigrisHall' ? '#36524C' : state.palette === 'morningCliff' ? '#5A4A3C' : state.palette === 'sunsetCauseway' ? '#6D3E2F' : '#7D532B')
          : bio.sandLeft;
        const sideR = isOuterEdge
          ? (state.palette === 'verdigrisHall' ? '#203531' : state.palette === 'morningCliff' ? '#3B2F25' : state.palette === 'sunsetCauseway' ? '#49251B' : '#523418')
          : bio.sandRight;
        drawIsoPrismBlock(ctx, pos.x, pos.y, halfW, halfH, extrude, isTerrace ? bio.terraceTop : bio.sandTop, sideL, sideR, 'rgba(54, 32, 14, 0.45)', isOuterEdge, isTerrace);
        ctx.drawImage(tileTex, pos.x - halfW, pos.y - halfH, halfW * 2, halfH * 2);
        if (isTerrace) {
          ctx.fillStyle = 'rgba(255, 240, 190, 0.22)';
          ctx.beginPath();
          ctx.moveTo(pos.x, pos.y - halfH);
          ctx.lineTo(pos.x + halfW, pos.y);
          ctx.lineTo(pos.x, pos.y + halfH);
          ctx.lineTo(pos.x - halfW, pos.y);
          ctx.closePath();
          ctx.fill();
        } else if (renderType === 'rubble') {
          drawTileDetails(ctx, tile, x, y, pos, cam.scale, state.palette);
        }
        // Subtle crisp grid seam so tactical boundaries stay razor-clear
        ctx.strokeStyle = isTerrace ? PALETTE.terracotta : 'rgba(64, 38, 16, 0.36)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y - halfH);
        ctx.lineTo(pos.x + halfW, pos.y);
        ctx.lineTo(pos.x, pos.y + halfH);
        ctx.lineTo(pos.x - halfW, pos.y);
        ctx.closePath();
        ctx.stroke();
        continue;
      }

      const extrude =
        (isTerrace ? ISO.terraceH + ISO.baseSlabH : ISO.baseSlabH) * cam.scale +
        (isOuterEdge ? 26 * cam.scale : 0);
      const top = isTerrace ? bio.terraceTop : renderType === 'rubble' ? '#CE9F66' : bio.sandTop;
      const trim = isTerrace ? PALETTE.terracotta : 'rgba(72, 44, 20, 0.36)';
      drawIsoPrismBlock(ctx, pos.x, pos.y, halfW, halfH, extrude, top, bio.sandLeft, bio.sandRight, trim, isOuterEdge, isTerrace);
      drawTileDetails(ctx, tile, x, y, pos, cam.scale, state.palette);
    }
  }

  // Layer 3: Edge props only in procedural fallback mode
  if (!getAsset('tiles', 'sand1')) {
    drawBoardEdgeProps(ctx, board, cam, state.palette || 'sandstoneNoon', timeMs);
  }

  // Pass 2: Ground tactical overlays
  if (uiState.drawGroundOverlays) {
    uiState.drawGroundOverlays(ctx, cam);
  }

  // Pass 2.5: Colossus face at top of boss map
  if (state.boss) {
    drawColossusFace(ctx, state, cam, timeMs, animOverrides);
  }

  // Pass 3: Depth-sorted props, structures, hands, and 80-100px hero units
  const drawables = [];
  for (let y = 0; y < board.h; y++) {
    for (let x = 0; x < board.w; x++) {
      const tile = tileAt(board, x, y);
      if (tile.t === 'pillar' || tile.t === 'mirror' || tile.t === 'prism' || tile.t === 'coil') {
        drawables.push({
          key: depthKey(x, y, 1),
          draw: () => {
            const p = tileToScreen(x, y, tile.h, cam);
            const mFx = tile.t === 'mirror' ? animOverrides?.mirrorEffects?.get(`${x},${y}`) : null;
            drawProp(ctx, tile, p.x, p.y, cam.scale, timeMs, mFx);
          },
        });
      }
    }
  }

  for (const s of state.structures) {
    if (s.hp <= 0 || s.kind === 'eye') continue;
    if (s.kind === 'hand') {
      const isSlamming = (state.intents || []).some((i) => i.ownerId === s.id);
      drawables.push({
        key: depthKey(s.x, s.y, 2),
        draw: () => drawColossusHand(ctx, s, isSlamming, cam, timeMs),
      });
      continue;
    }
    drawables.push({
      key: depthKey(s.x, s.y, 2),
      draw: () => {
        const tile = tileAt(board, s.x, s.y);
        const p = tileToScreen(s.x, s.y, tile?.h ?? 0, cam);
        drawStructure(ctx, s, p.x, p.y, cam.scale);
      },
    });
  }

  const idleFrame = Math.floor(timeMs / 460) % 2;

  for (const u of state.units) {
    const ov = animOverrides?.units?.get(u.id);
    if ((u.hp <= 0 || u.alive === false) && !ov?.showDead) continue;

    const ux = ov?.x ?? u.x;
    const uy = ov?.y ?? u.y;
    const tile = tileAt(board, Math.round(ux), Math.round(uy));
    const h = tile ? tile.h : 0;

    drawables.push({
      key: depthKey(ux, uy, 3),
      draw: () => {
        const p = tileToScreen(ux, uy, h, cam);
        const jumpY = (ov?.jumpY ?? 0) * cam.scale;
        const unitScale = (ov?.scale ?? 1) * cam.scale;
        const alpha = ov?.alpha ?? (u.acted && u.side === 'squad' ? 0.72 : 1);

        ctx.save();
        ctx.globalAlpha = alpha;

        // Soft contact shadow
        const shGrad = ctx.createRadialGradient(
          p.x + 2 * cam.scale,
          p.y + 4 * cam.scale,
          3 * cam.scale,
          p.x + 2 * cam.scale,
          p.y + 4 * cam.scale,
          28 * cam.scale,
        );
        shGrad.addColorStop(0, 'rgba(12, 7, 3, 0.48)');
        shGrad.addColorStop(0.65, 'rgba(12, 7, 3, 0.22)');
        shGrad.addColorStop(1, 'rgba(12, 7, 3, 0)');
        ctx.fillStyle = shGrad;
        ctx.beginPath();
        ctx.ellipse(p.x + 2 * cam.scale, p.y + 4 * cam.scale, 28 * cam.scale, 13 * cam.scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Team-colored base ring (cyan for squad, red for enemies)
        const isSelected = uiState.selectedUnitId === u.id;
        const teamColor = u.side === 'squad' ? '#58E4F5' : '#F2503D';
        ctx.lineWidth = (isSelected ? 3.4 : 2.5) * cam.scale;
        ctx.strokeStyle = teamColor;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 3 * cam.scale, 30 * cam.scale, 15 * cam.scale, 0, 0, Math.PI * 2);
        ctx.stroke();

        if (isSelected) {
          ctx.lineWidth = 2.4 * cam.scale;
          ctx.strokeStyle = PALETTE.beamHalo;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y + 3 * cam.scale, 34 * cam.scale, 17.5 * cam.scale, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Bulwark aura
        if (u.bulwark) {
          ctx.strokeStyle = '#63E0F0';
          ctx.lineWidth = 3 * cam.scale;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y - 36 * cam.scale, 34 * cam.scale, 46 * cam.scale, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        const bob = (idleFrame === 1 ? -2.0 : 0) * cam.scale;
        const rot = ov?.rot ?? 0;
        const offX = (ov?.offsetX ?? 0) * cam.scale;
        const offY = (ov?.offsetY ?? 0) * cam.scale;
        const rasterImg = getUnitRaster(u.kind);
        const flipX = u.facing === 'W' || u.facing === 'N';

        const rimGlow = u.side === 'squad' ? 'rgba(88, 228, 245, 0.52)' : 'rgba(242, 80, 61, 0.52)';
        if (rasterImg) {
          // Draw painted raster unit ~1.6 isometric vertical tiles tall anchored at boots on tile center
          const sizeFactor = u.kind === 'cogHound' ? 74 : u.kind === 'sparkMoth' ? 84 : u.kind === 'bellCaptain' ? 106 : 96;
          const dh = sizeFactor * unitScale;
          const dw = dh * (rasterImg.width / Math.max(1, rasterImg.height));
          ctx.save();
          ctx.translate(p.x + offX, p.y - jumpY + bob + offY + (u.kind === 'sparkMoth' ? -10 * cam.scale : 5 * cam.scale));
          if (rot !== 0) ctx.rotate(rot);
          if (flipX) ctx.scale(-1, 1);
          ctx.shadowColor = rimGlow;
          ctx.shadowBlur = 3.2 * cam.scale;
          ctx.drawImage(rasterImg, -dw * 0.5, -dh, dw, dh);
          ctx.restore();
        } else {
          const sprite = getUnitSprite(u.kind, u.facing);
          const sw = 126 * unitScale;
          const sh = 142 * unitScale;
          ctx.save();
          ctx.translate(p.x + offX, p.y - jumpY + bob + offY);
          if (rot !== 0) ctx.rotate(rot);
          ctx.shadowColor = rimGlow;
          ctx.shadowBlur = 3.2 * cam.scale;
          ctx.drawImage(sprite, -sw / 2, -sh + 21 * unitScale, sw, sh);
          ctx.restore();
        }

        if (ov?.flash) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = 'rgba(255, 240, 180, 0.78)';
          ctx.beginPath();
          ctx.ellipse(p.x + offX, p.y - 36 * cam.scale, 26 * cam.scale, 38 * cam.scale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Crisp HP bar above sprite
        const barW = 44 * cam.scale;
        const barH = 6 * cam.scale;
        const bx = p.x - barW / 2;
        const by = p.y - 84 * cam.scale - jumpY;
        ctx.fillStyle = 'rgba(20, 12, 8, 0.9)';
        ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
        const pipW = barW / u.maxHp;
        for (let i = 0; i < u.maxHp; i++) {
          ctx.fillStyle = i < u.hp ? (u.side === 'squad' ? '#58D68D' : PALETTE.enemyLine) : '#3B2C22';
          ctx.fillRect(bx + i * pipW + 0.5, by, Math.max(1.5, pipW - 1), barH);
        }

        // Selected unit name tag ONLY, cleanly above HP bar so it never touches intent chips
        if (isSelected) {
          ctx.font = `700 ${Math.round(12 * cam.scale)}px Georgia, serif`;
          const tag = u.name.toUpperCase();
          const tw = ctx.measureText(tag).width + 12 * cam.scale;
          const th = 16 * cam.scale;
          const ty = by - 14 * cam.scale;
          ctx.fillStyle = 'rgba(30, 19, 13, 0.90)';
          ctx.strokeStyle = PALETTE.beamHalo;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(p.x - tw / 2, ty - th / 2, tw, th, 4 * cam.scale);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = PALETTE.beamHalo;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tag, p.x, ty + 0.5);
        }

        ctx.restore();
      },
    });
  }

  drawables.sort((a, b) => a.key - b.key);
  for (const item of drawables) item.draw();
}
