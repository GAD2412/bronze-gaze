/**
 * Isometric battlefield renderer: dramatic sky/colossus landmark backdrop,
 * foreground ruin framing, high-contrast sandstone terraces, tile variation,
 * distinct rubble/props, contact shadows, and 2-frame idle units.
 */

import { BIOMES, ISO, PALETTE } from '../config.js';
import { tileAt } from '../rules/battlefield.js';
import { depthKey, tileToScreen } from './isoProjection.js';
import { getUnitSprite } from './characterArt.js';
import { drawColossusFace, drawColossusHand } from './colossusArt.js';

export function drawBackdrop(ctx, w, h, paletteId = 'sandstoneNoon', timeMs = 0) {
  const bio = BIOMES[paletteId] || BIOMES.sandstoneNoon;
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

  // Subtle ambient sunlit dust drifts
  ctx.fillStyle = bio.mist;
  for (let i = 0; i < 5; i++) {
    const mx = ((i * 230 + timeMs * 0.01) % (w + 100)) - 50;
    const my = h * (0.22 + (i % 4) * 0.13);
    ctx.beginPath();
    ctx.ellipse(mx, my, 46, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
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
) {
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(cx, cy - halfH);
  ctx.lineTo(cx + halfW, cy);
  ctx.lineTo(cx, cy + halfH);
  ctx.lineTo(cx - halfW, cy);
  ctx.closePath();
  ctx.fill();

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

  // Thick cliff rock strata bands on outer board edges
  if (isEdgeCliff && extrudeH > 18) {
    ctx.save();
    for (const frac of [0.28, 0.54, 0.78]) {
      const dy = extrudeH * frac;
      ctx.strokeStyle = frac === 0.54 ? 'rgba(28, 16, 8, 0.42)' : 'rgba(255, 224, 170, 0.22)';
      ctx.lineWidth = frac === 0.54 ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - halfW + 1, cy + dy);
      ctx.lineTo(cx, cy + halfH + dy);
      ctx.lineTo(cx + halfW - 1, cy + dy);
      ctx.stroke();
    }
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
  // LAYER 3: Biome props along the board perimeter (outside playable tiles)
  ctx.save();
  const s = cam.scale;
  const edgeSpots = [
    { x: -0.75, y: 1.5 },
    { x: board.w - 0.25, y: 2.2 },
    { x: -0.75, y: board.h - 2.2 },
    { x: board.w - 0.25, y: board.h - 1.6 },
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

  ctx.restore();
}

export function drawBattlefield(ctx, state, cam, animOverrides, uiState, timeMs) {
  const { board } = state;
  const bio = BIOMES[state.palette] || BIOMES.sandstoneNoon;
  const halfW = (ISO.tileW / 2) * cam.scale;
  const halfH = (ISO.tileH / 2) * cam.scale;

  // Pass 1: base tiles
  for (let sum = 0; sum <= board.w + board.h - 2; sum++) {
    for (let x = 0; x < board.w; x++) {
      const y = sum - x;
      if (y < 0 || y >= board.h) continue;
      const tile = tileAt(board, x, y);
      const pos = tileToScreen(x, y, tile.h, cam);

      if (tile.t === 'chasm') {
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

      if (tile.t === 'colossus' || tile.t === 'eye') {
        drawIsoPrismBlock(ctx, pos.x, pos.y, halfW, halfH, (ISO.terraceH + ISO.baseSlabH) * cam.scale, '#7D5126', '#613B18', '#42250D', '#331A07');
        continue;
      }

      if (tile.t === 'bridge') {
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

        // Timber deck & individual weathered planks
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
        continue;
      }

      const isTerrace = tile.t === 'terrace';
      const isOuterEdge = x === board.w - 1 || y === board.h - 1;
      const extrude =
        (isTerrace ? ISO.terraceH + ISO.baseSlabH : ISO.baseSlabH) * cam.scale +
        (isOuterEdge ? 26 * cam.scale : 0);
      const top = isTerrace ? bio.terraceTop : tile.t === 'rubble' ? '#CE9F66' : bio.sandTop;
      const trim = isTerrace ? PALETTE.terracotta : 'rgba(72, 44, 20, 0.36)';
      drawIsoPrismBlock(ctx, pos.x, pos.y, halfW, halfH, extrude, top, bio.sandLeft, bio.sandRight, trim, isOuterEdge);
      drawTileDetails(ctx, tile, x, y, pos, cam.scale, state.palette);
    }
  }

  // Layer 3: Biome props along board edges
  drawBoardEdgeProps(ctx, board, cam, state.palette || 'sandstoneNoon', timeMs);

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

        // 2-frame idle bob + ~1.25x crisp sprite (stays within own tile + tile behind)
        const bob = (idleFrame === 1 ? -2.0 : 0) * cam.scale;
        const sprite = getUnitSprite(u.kind, u.facing);
        const sw = 124 * unitScale;
        const sh = 140 * unitScale;
        ctx.drawImage(sprite, p.x - sw / 2, p.y - sh + 21 * unitScale - jumpY + bob, sw, sh);

        if (ov?.flash) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y - 34 * cam.scale, 24 * cam.scale, 34 * cam.scale, 0, 0, Math.PI * 2);
          ctx.fill();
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
