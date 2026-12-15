/**
 * Isometric battlefield renderer: sky/dune backdrop, sandstone terraces, props,
 * contact shadows, and depth-sorted units/structures.
 */

import { BIOMES, ISO, PALETTE } from '../config.js';
import { tileAt } from '../rules/battlefield.js';
import { depthKey, tileToScreen } from './isoProjection.js';
import { getUnitSprite } from './characterArt.js';

export function drawBackdrop(ctx, w, h, paletteId = 'sandstoneNoon', timeMs = 0) {
  const bio = BIOMES[paletteId] || BIOMES.sandstoneNoon;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, bio.skyTop);
  sky.addColorStop(0.58, bio.skyMid);
  sky.addColorStop(1, bio.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Subtle sun disc glow
  const sunGrad = ctx.createRadialGradient(w * 0.16, h * 0.18, 12, w * 0.16, h * 0.18, w * 0.38);
  sunGrad.addColorStop(0, 'rgba(255, 246, 214, 0.48)');
  sunGrad.addColorStop(1, 'rgba(255, 246, 214, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, w, h);

  // Distant dunes + silhouetted broken colossus arm landmark (M1)
  ctx.fillStyle = bio.duneBack;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.quadraticCurveTo(w * 0.25, h * 0.62, w * 0.55, h * 0.70);
  ctx.quadraticCurveTo(w * 0.82, h * 0.76, w, h * 0.66);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Broken colossus arm silhouette on far left horizon
  ctx.save();
  ctx.fillStyle = bio.duneFront;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.moveTo(w * 0.05, h * 0.75);
  ctx.lineTo(w * 0.09, h * 0.50);
  ctx.lineTo(w * 0.14, h * 0.48);
  ctx.lineTo(w * 0.16, h * 0.56);
  ctx.lineTo(w * 0.13, h * 0.76);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Foreground dune sweep
  ctx.fillStyle = bio.duneFront;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.82);
  ctx.quadraticCurveTo(w * 0.35, h * 0.75, w * 0.7, h * 0.84);
  ctx.lineTo(w, h * 0.80);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Subtle ambient dust motes
  ctx.fillStyle = bio.mist;
  for (let i = 0; i < 6; i++) {
    const mx = ((i * 217 + timeMs * 0.012) % (w + 80)) - 40;
    const my = h * (0.2 + (i % 4) * 0.14);
    ctx.beginPath();
    ctx.ellipse(mx, my, 42, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawIsoPrismBlock(ctx, cx, cy, halfW, halfH, extrudeH, topColor, leftColor, rightColor, trimColor) {
  // Top diamond
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(cx, cy - halfH);
  ctx.lineTo(cx + halfW, cy);
  ctx.lineTo(cx, cy + halfH);
  ctx.lineTo(cx - halfW, cy);
  ctx.closePath();
  ctx.fill();

  // Left extruded face
  ctx.fillStyle = leftColor;
  ctx.beginPath();
  ctx.moveTo(cx - halfW, cy);
  ctx.lineTo(cx, cy + halfH);
  ctx.lineTo(cx, cy + halfH + extrudeH);
  ctx.lineTo(cx - halfW, cy + extrudeH);
  ctx.closePath();
  ctx.fill();

  // Right extruded face
  ctx.fillStyle = rightColor;
  ctx.beginPath();
  ctx.moveTo(cx, cy + halfH);
  ctx.lineTo(cx + halfW, cy);
  ctx.lineTo(cx + halfW, cy + extrudeH);
  ctx.lineTo(cx, cy + halfH + extrudeH);
  ctx.closePath();
  ctx.fill();

  // Terracotta lip or subtle 1px seam
  ctx.strokeStyle = trimColor || 'rgba(78, 50, 26, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, cy - halfH);
  ctx.lineTo(cx + halfW, cy);
  ctx.lineTo(cx, cy + halfH);
  ctx.lineTo(cx - halfW, cy);
  ctx.closePath();
  ctx.stroke();
}

function drawProp(ctx, tile, cx, cy, scale, timeMs) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(2, 2, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (tile.t === 'pillar') {
    ctx.fillStyle = PALETTE.sandMid;
    ctx.strokeStyle = PALETTE.bronzeDark;
    ctx.lineWidth = 1.5;
    ctx.fillRect(-10, -34, 20, 34);
    ctx.strokeRect(-10, -34, 20, 34);
    ctx.fillStyle = PALETTE.sandLight;
    ctx.fillRect(-10, -34, 7, 34);
    ctx.fillStyle = PALETTE.bronze;
    ctx.fillRect(-11, -24, 22, 4);
    ctx.fillRect(-11, -8, 22, 4);
    // Jagged broken top
    ctx.fillStyle = PALETTE.sandLight;
    ctx.beginPath();
    ctx.moveTo(-10, -34);
    ctx.lineTo(-3, -40);
    ctx.lineTo(4, -35);
    ctx.lineTo(10, -38);
    ctx.lineTo(10, -34);
    ctx.closePath();
    ctx.fill();
  } else if (tile.t === 'mirror') {
    // Bronze pivot base
    ctx.fillStyle = PALETTE.bronzeDark;
    ctx.beginPath();
    ctx.ellipse(0, 1, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.bronze;
    ctx.fillRect(-3, -10, 6, 11);

    // Visibly angled glass pane matching isometric reflection axis ('/' vs '\')
    // '/' connects screen-N/E to S/W (tilted shallow across diamond); '\' connects N/W to S/E
    const dx = tile.orient === '/' ? 16 : 16;
    const dy = tile.orient === '/' ? -8 : 8;
    ctx.fillStyle = 'rgba(130, 232, 235, 0.72)';
    ctx.strokeStyle = PALETTE.bronze;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-dx, -6 - dy);
    ctx.lineTo(dx, -6 + dy);
    ctx.lineTo(dx, -28 + dy);
    ctx.lineTo(-dx, -28 - dy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright glass sheen streak
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-dx * 0.45, -13 - dy * 0.45);
    ctx.lineTo(dx * 0.45, -23 + dy * 0.45);
    ctx.stroke();
  } else if (tile.t === 'prism') {
    ctx.fillStyle = PALETTE.bronze;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(195, 250, 255, 0.85)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(12, -16);
    ctx.lineTo(0, -2);
    ctx.lineTo(-12, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tile.t === 'coil') {
    ctx.fillStyle = '#52341A';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D67D42';
    ctx.lineWidth = 3.5;
    for (let y = -6; y >= -22; y -= 6) {
      ctx.beginPath();
      ctx.ellipse(0, y, 9, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const pulse = 0.6 + 0.4 * Math.sin(timeMs * 0.008);
    ctx.fillStyle = `rgba(99, 224, 240, ${pulse})`;
    ctx.beginPath();
    ctx.arc(0, -28, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawStructure(ctx, struct, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(2, 2, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (struct.kind === 'relay') {
    ctx.fillStyle = PALETTE.bronze;
    ctx.strokeStyle = PALETTE.bronzeDark;
    ctx.lineWidth = 2;
    ctx.fillRect(-9, -30, 18, 30);
    ctx.strokeRect(-9, -30, 18, 30);
    ctx.fillStyle = '#FFE38A';
    ctx.beginPath();
    ctx.arc(0, -34, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (struct.kind === 'pylon') {
    ctx.fillStyle = PALETTE.verdigris;
    ctx.strokeStyle = '#1C3532';
    ctx.lineWidth = 2;
    ctx.fillRect(-6, -34, 12, 34);
    ctx.strokeRect(-6, -34, 12, 34);
    ctx.fillStyle = PALETTE.enemyLine;
    ctx.beginPath();
    ctx.arc(0, -36, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws the isometric board tiles, props, structures, and units in back-to-front depth order.
 */
export function drawBattlefield(ctx, state, cam, animOverrides, uiState, timeMs) {
  const { board } = state;
  const bio = BIOMES[state.palette] || BIOMES.sandstoneNoon;
  const halfW = (ISO.tileW / 2) * cam.scale;
  const halfH = (ISO.tileH / 2) * cam.scale;

  // Pass 1: base board tiles
  for (let sum = 0; sum <= board.w + board.h - 2; sum++) {
    for (let x = 0; x < board.w; x++) {
      const y = sum - x;
      if (y < 0 || y >= board.h) continue;
      const tile = tileAt(board, x, y);
      const pos = tileToScreen(x, y, tile.h, cam);

      if (tile.t === 'chasm') {
        ctx.fillStyle = bio.chasmDeep;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y - halfH);
        ctx.lineTo(pos.x + halfW, pos.y);
        ctx.lineTo(pos.x, pos.y + halfH);
        ctx.lineTo(pos.x - halfW, pos.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = bio.mist;
        ctx.lineWidth = 1;
        ctx.stroke();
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
        ctx.lineWidth = 1.5;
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
      const top = isTerrace ? bio.terraceTop : tile.t === 'rubble' ? bio.sandLeft : bio.sandTop;
      const trim = isTerrace ? PALETTE.terracotta : 'rgba(78, 50, 26, 0.35)';
      drawIsoPrismBlock(ctx, pos.x, pos.y, halfW, halfH, extrude, top, bio.sandLeft, bio.sandRight, trim);

      if (tile.t === 'rubble') {
        ctx.fillStyle = PALETTE.sandShadow;
        ctx.beginPath();
        ctx.arc(pos.x - 8 * cam.scale, pos.y + 2 * cam.scale, 3.2 * cam.scale, 0, Math.PI * 2);
        ctx.arc(pos.x + 7 * cam.scale, pos.y - 3 * cam.scale, 2.5 * cam.scale, 0, Math.PI * 2);
        ctx.arc(pos.x + 2 * cam.scale, pos.y + 5 * cam.scale, 2 * cam.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Pass 2: Tactical tile highlights (drawn over ground, under props/units)
  if (uiState.drawGroundOverlays) {
    uiState.drawGroundOverlays(ctx, cam);
  }

  // Pass 3: Depth-sorted props, structures, and units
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
    if (s.hp <= 0 || s.kind === 'eye' || s.kind === 'hand') continue;
    drawables.push({
      key: depthKey(s.x, s.y, 2),
      draw: () => {
        const tile = tileAt(board, s.x, s.y);
        const p = tileToScreen(s.x, s.y, tile?.h ?? 0, cam);
        drawStructure(ctx, s, p.x, p.y, cam.scale);
      },
    });
  }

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

        // Base ring (blue squad / red choir / pulsing gold selected)
        const isSelected = uiState.selectedUnitId === u.id;
        ctx.lineWidth = (isSelected ? 3 : 2) * cam.scale;
        ctx.strokeStyle = isSelected
          ? PALETTE.beamHalo
          : u.side === 'squad'
            ? PALETTE.moveOutline
            : PALETTE.enemyLine;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 2 * cam.scale, 22 * cam.scale, 11 * cam.scale, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Contact shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
        ctx.beginPath();
        ctx.ellipse(p.x + 2 * cam.scale, p.y + 2 * cam.scale, 16 * cam.scale, 8 * cam.scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Bulwark cyan-gold shield aura
        if (u.bulwark) {
          ctx.strokeStyle = '#63E0F0';
          ctx.lineWidth = 2.5 * cam.scale;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y - 22 * cam.scale, 24 * cam.scale, 30 * cam.scale, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Idle bob + sprite
        const bob = Math.sin(timeMs * 0.004 + u.x + u.y) * 1.2 * cam.scale;
        const sprite = getUnitSprite(u.kind, u.facing);
        const sw = 68 * unitScale;
        const sh = 80 * unitScale;
        ctx.drawImage(sprite, p.x - sw / 2, p.y - sh + 14 * unitScale - jumpY + bob, sw, sh);

        // Hit flash
        if (ov?.flash) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y - 24 * cam.scale, 18 * cam.scale, 26 * cam.scale, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Compact HP bar above head
        const barW = 34 * cam.scale;
        const barH = 5 * cam.scale;
        const bx = p.x - barW / 2;
        const by = p.y - 62 * cam.scale - jumpY;
        ctx.fillStyle = 'rgba(20, 12, 8, 0.85)';
        ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
        const pipW = barW / u.maxHp;
        for (let i = 0; i < u.maxHp; i++) {
          ctx.fillStyle = i < u.hp ? (u.side === 'squad' ? '#58D68D' : PALETTE.enemyLine) : '#3B2C22';
          ctx.fillRect(bx + i * pipW + 0.5, by, Math.max(1, pipW - 1), barH);
        }

        if (isSelected) {
          ctx.font = `700 ${Math.round(12 * cam.scale)}px Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#2B1D14';
          ctx.fillText(u.name.toUpperCase(), p.x + 1, by - 5 * cam.scale);
          ctx.fillStyle = PALETTE.beamHalo;
          ctx.fillText(u.name.toUpperCase(), p.x, by - 6 * cam.scale);
        }

        ctx.restore();
      },
    });
  }

  drawables.sort((a, b) => a.key - b.key);
  for (const item of drawables) item.draw();
}
