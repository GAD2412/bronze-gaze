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
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, bio.skyTop);
  sky.addColorStop(0.54, bio.skyMid);
  sky.addColorStop(1, bio.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Warm sun corona
  const sunGrad = ctx.createRadialGradient(w * 0.14, h * 0.16, 16, w * 0.14, h * 0.16, w * 0.44);
  sunGrad.addColorStop(0, 'rgba(255, 250, 224, 0.55)');
  sunGrad.addColorStop(1, 'rgba(255, 246, 214, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, w, h);

  // Far sandstone dunes
  ctx.fillStyle = bio.duneBack;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.68);
  ctx.quadraticCurveTo(w * 0.24, h * 0.57, w * 0.52, h * 0.66);
  ctx.quadraticCurveTo(w * 0.80, h * 0.72, w, h * 0.62);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Biome landmark silhouette per ART_DIRECTION.md
  ctx.save();
  if (paletteId === 'morningCliff') {
    // M2: Towering cliff faces & distant rope bridge silhouette
    ctx.fillStyle = 'rgba(70, 92, 102, 0.36)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.lineTo(w * 0.08, h * 0.36);
    ctx.lineTo(w * 0.22, h * 0.42);
    ctx.lineTo(w * 0.26, h * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(54, 72, 82, 0.48)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.20, h * 0.48);
    ctx.quadraticCurveTo(w * 0.42, h * 0.58, w * 0.64, h * 0.46);
    ctx.stroke();
  } else if (paletteId === 'verdigrisHall') {
    // M3: Arched gallery windows & hanging brass lamps
    ctx.fillStyle = 'rgba(134, 212, 198, 0.16)';
    for (let i = 0; i < 3; i++) {
      const wx = w * (0.10 + i * 0.20);
      ctx.beginPath();
      ctx.roundRect(wx, h * 0.14, 58, 128, [29, 29, 0, 0]);
      ctx.fill();
    }
  } else if (paletteId === 'sunsetCauseway') {
    // M4: Toppled bronze armor plates & sun horizon
    ctx.fillStyle = 'rgba(72, 34, 42, 0.45)';
    ctx.beginPath();
    ctx.moveTo(w * 0.04, h * 0.74);
    ctx.lineTo(w * 0.16, h * 0.44);
    ctx.lineTo(w * 0.26, h * 0.56);
    ctx.lineTo(w * 0.20, h * 0.76);
    ctx.closePath();
    ctx.fill();
  } else {
    // M1 / M5: Giant broken bronze colossus arm & half-buried crown silhouette
    ctx.fillStyle = 'rgba(130, 86, 46, 0.42)';
    ctx.strokeStyle = 'rgba(90, 56, 28, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.02, h * 0.72);
    ctx.lineTo(w * 0.06, h * 0.41);
    ctx.lineTo(w * 0.11, h * 0.38);
    ctx.lineTo(w * 0.14, h * 0.44);
    ctx.lineTo(w * 0.11, h * 0.51);
    ctx.lineTo(w * 0.09, h * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w * 0.18, h * 0.65);
    ctx.lineTo(w * 0.22, h * 0.49);
    ctx.lineTo(w * 0.30, h * 0.47);
    ctx.lineTo(w * 0.34, h * 0.63);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Foreground dune sweep
  ctx.fillStyle = bio.duneFront;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.80);
  ctx.quadraticCurveTo(w * 0.32, h * 0.73, w * 0.68, h * 0.82);
  ctx.lineTo(w, h * 0.78);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Foreground corner ruin slabs framing the diorama (outside board)
  ctx.save();
  ctx.fillStyle = '#7A522D';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h - 68);
  ctx.lineTo(54, h - 42);
  ctx.lineTo(96, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#A87948';
  ctx.beginPath();
  ctx.moveTo(0, h - 68);
  ctx.lineTo(54, h - 42);
  ctx.lineTo(38, h - 32);
  ctx.lineTo(0, h - 52);
  ctx.closePath();
  ctx.fill();

  // Bottom-right playfield corner slab (just left of 360px panel)
  const rx = w - 372;
  ctx.fillStyle = '#7A522D';
  ctx.beginPath();
  ctx.moveTo(rx, h);
  ctx.lineTo(rx - 74, h);
  ctx.lineTo(rx - 28, h - 38);
  ctx.lineTo(rx, h - 48);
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

function drawIsoPrismBlock(ctx, cx, cy, halfW, halfH, extrudeH, topColor, leftColor, rightColor, trimColor) {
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

function drawTileDetails(ctx, tile, x, y, pos, scale) {
  const hash = (x * 73 + y * 139) % 11;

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

  // Deterministic tile variation (cracks & warm sand drifts)
  if (hash <= 3) {
    ctx.save();
    ctx.strokeStyle = 'rgba(110, 69, 32, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pos.x - 14 * scale, pos.y - 2 * scale);
    ctx.lineTo(pos.x - 2 * scale, pos.y + 3 * scale);
    ctx.lineTo(pos.x + 9 * scale, pos.y - 1 * scale);
    ctx.stroke();
    ctx.restore();
  } else if (hash >= 8) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 245, 218, 0.24)';
    ctx.beginPath();
    ctx.ellipse(pos.x + 6 * scale, pos.y + 3 * scale, 14 * scale, 4 * scale, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawProp(ctx, tile, cx, cy, scale, timeMs) {
  ctx.save();
  ctx.translate(cx, cy);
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
    ctx.fillStyle = 'rgba(130, 232, 235, 0.78)';
    ctx.strokeStyle = PALETTE.bronze;
    ctx.lineWidth = 3.5;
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
        ctx.fillStyle = bio.chasmDeep;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y - halfH);
        ctx.lineTo(pos.x + halfW, pos.y);
        ctx.lineTo(pos.x, pos.y + halfH);
        ctx.lineTo(pos.x - halfW, pos.y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#9C6B3B';
        ctx.strokeStyle = '#523418';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y - halfH * 0.85);
        ctx.lineTo(pos.x + halfW * 0.85, pos.y);
        ctx.lineTo(pos.x, pos.y + halfH * 0.85);
        ctx.lineTo(pos.x - halfW * 0.85, pos.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        continue;
      }

      const isTerrace = tile.t === 'terrace';
      const extrude = (isTerrace ? ISO.terraceH + ISO.baseSlabH : ISO.baseSlabH) * cam.scale;
      const top = isTerrace ? bio.terraceTop : tile.t === 'rubble' ? '#CE9F66' : bio.sandTop;
      const trim = isTerrace ? PALETTE.terracotta : 'rgba(72, 44, 20, 0.36)';
      drawIsoPrismBlock(ctx, pos.x, pos.y, halfW, halfH, extrude, top, bio.sandLeft, bio.sandRight, trim);
      drawTileDetails(ctx, tile, x, y, pos, cam.scale);
    }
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
            drawProp(ctx, tile, p.x, p.y, cam.scale, timeMs);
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
