/**
 * Board tactical overlays: move range, path preview, ability targets,
 * numbered enemy intents (with bent beam previews), spawn markers, and forecast ghosts.
 */

import { ISO, PALETTE } from '../config.js';
import { DIRS, inBounds, tileAt } from '../rules/battlefield.js';
import { previewIntents } from '../rules/combatForecast.js';
import { tileToScreen } from './isoProjection.js';

function drawDiamond(ctx, cx, cy, halfW, halfH, fill, stroke, lineWidth = 2, dashed = false) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - halfH);
  ctx.lineTo(cx + halfW, cy);
  ctx.lineTo(cx, cy + halfH);
  ctx.lineTo(cx - halfW, cy);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function drawOrderChip(ctx, x, y, text, scale, bg = PALETTE.enemyChip) {
  ctx.save();
  ctx.font = `700 ${Math.round(12 * scale)}px system-ui, sans-serif`;
  const w = Math.max(20 * scale, ctx.measureText(text).width + 10 * scale);
  const h = 18 * scale;
  ctx.fillStyle = bg;
  ctx.strokeStyle = '#FFF5E6';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, 9 * scale);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

/**
 * Draws ground-plane overlays (move range, attack targets, path dots, melee intent fills).
 */
export function drawGroundOverlays(ctx, state, cam, ui) {
  const halfW = (ISO.tileW / 2 - 2) * cam.scale;
  const halfH = (ISO.tileH / 2 - 1) * cam.scale;

  // Move range
  if (ui.reachable && !ui.activeAbility) {
    for (const node of ui.reachable.values()) {
      if (ui.selectedUnit && node.x === ui.selectedUnit.x && node.y === ui.selectedUnit.y) continue;
      const tile = tileAt(state.board, node.x, node.y);
      const p = tileToScreen(node.x, node.y, tile.h, cam);
      drawDiamond(ctx, p.x, p.y, halfW, halfH, PALETTE.moveFill, PALETTE.moveOutline, 1.8 * cam.scale);
    }
  }

  // Ability valid targets
  if (ui.activeAbility && ui.validTargets) {
    for (const t of ui.validTargets) {
      const tile = tileAt(state.board, t.x, t.y);
      const p = tileToScreen(t.x, t.y, tile.h, cam);
      const isHovered = ui.hoverTile && ui.hoverTile.x === t.x && ui.hoverTile.y === t.y;
      drawDiamond(
        ctx,
        p.x,
        p.y,
        halfW,
        halfH,
        isHovered ? 'rgba(255, 181, 71, 0.30)' : 'rgba(255, 181, 71, 0.14)',
        PALETTE.attackOutline,
        (isHovered ? 2.6 : 2) * cam.scale,
        true,
      );
    }
  }

  // Spawn markers
  for (const sp of state.spawns || []) {
    const tile = tileAt(state.board, sp.x, sp.y);
    if (!tile) continue;
    const p = tileToScreen(sp.x, sp.y, tile.h, cam);
    drawDiamond(ctx, p.x, p.y, halfW * 0.85, halfH * 0.85, 'rgba(255, 75, 46, 0.18)', PALETTE.enemyLine, 2 * cam.scale, true);
  }

  // Melee / Slam intent target ground fills
  for (const intent of state.intents || []) {
    const owner =
      state.units.find((u) => u.id === intent.ownerId && u.hp > 0 && u.alive !== false) ||
      state.structures.find((s) => s.id === intent.ownerId && s.hp > 0);
    if (!owner) continue;

    if (intent.kind === 'bite' || intent.kind === 'toll' || intent.kind === 'spark') {
      const tx = owner.x + (intent.rel?.dx ?? 0);
      const ty = owner.y + (intent.rel?.dy ?? 0);
      if (!inBounds(state.board, tx, ty)) continue;
      const tile = tileAt(state.board, tx, ty);
      const p = tileToScreen(tx, ty, tile.h, cam);
      drawDiamond(ctx, p.x, p.y, halfW * 0.9, halfH * 0.9, PALETTE.enemyFill, PALETTE.enemyLine, 1.8 * cam.scale);
    } else if (intent.kind === 'slam') {
      for (const cell of intent.area || []) {
        const tile = tileAt(state.board, cell.x, cell.y);
        if (!tile) continue;
        const p = tileToScreen(cell.x, cell.y, tile.h, cam);
        drawDiamond(ctx, p.x, p.y, halfW * 0.92, halfH * 0.92, PALETTE.enemyFill, PALETTE.enemyLine, 1.8 * cam.scale);
      }
    }
  }

  // Hovered move path dots & step cost
  if (ui.hoverPath && ui.hoverPath.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 2.5 * cam.scale;
    ctx.beginPath();
    for (let i = 0; i < ui.hoverPath.length; i++) {
      const step = ui.hoverPath[i];
      const tile = tileAt(state.board, step.x, step.y);
      const p = tileToScreen(step.x, step.y, tile.h, cam);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    for (let i = 1; i < ui.hoverPath.length; i++) {
      const step = ui.hoverPath[i];
      const tile = tileAt(state.board, step.x, step.y);
      const p = tileToScreen(step.x, step.y, tile.h, cam);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(p.x, p.y, (i === ui.hoverPath.length - 1 ? 5 : 3.2) * cam.scale, 0, Math.PI * 2);
      ctx.fill();
    }
    const end = ui.hoverPath[ui.hoverPath.length - 1];
    const endTile = tileAt(state.board, end.x, end.y);
    const endP = tileToScreen(end.x, end.y, endTile.h, cam);
    if (ui.hoverCost != null) {
      drawOrderChip(ctx, endP.x, endP.y - 18 * cam.scale, `${ui.hoverCost}`, cam.scale, '#2F6FD6');
    }
    ctx.restore();
  }
}

/**
 * Draws elevated tactical overlays above units: enemy intent lines/arrows, numbered chips,
 * Set Glass ghost, and forecast push ghosts.
 */
export function drawTopOverlays(ctx, state, cam, ui) {
  const preview = ui.intentPreview || previewIntents(state);

  // Draw traced beam intent lines (shows bends across mirrors/prisms/Bulwark!)
  ctx.save();
  for (const seg of preview.beamSegments || []) {
    const fromT = tileAt(state.board, seg.from.x, seg.from.y);
    const toT = tileAt(state.board, seg.to.x, seg.to.y);
    const p1 = tileToScreen(seg.from.x, seg.from.y, fromT?.h ?? 0, cam);
    const p2 = tileToScreen(seg.to.x, seg.to.y, toT?.h ?? 0, cam);

    ctx.strokeStyle = 'rgba(255, 75, 46, 0.35)';
    ctx.lineWidth = 7 * cam.scale;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - 16 * cam.scale);
    ctx.lineTo(p2.x, p2.y - 16 * cam.scale);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.enemyLine;
    ctx.lineWidth = 2.2 * cam.scale;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - 16 * cam.scale);
    ctx.lineTo(p2.x, p2.y - 16 * cam.scale);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // Draw intent arrows + numbered order badges
  for (const intent of state.intents || []) {
    const owner =
      state.units.find((u) => u.id === intent.ownerId && u.hp > 0 && u.alive !== false) ||
      state.structures.find((s) => s.id === intent.ownerId && s.hp > 0);
    if (!owner) continue;

    if (intent.kind === 'bite' || intent.kind === 'toll' || intent.kind === 'spark') {
      const tx = owner.x + (intent.rel?.dx ?? 0);
      const ty = owner.y + (intent.rel?.dy ?? 0);
      if (!inBounds(state.board, tx, ty)) continue;
      const oTile = tileAt(state.board, owner.x, owner.y);
      const tTile = tileAt(state.board, tx, ty);
      const p1 = tileToScreen(owner.x, owner.y, oTile?.h ?? 0, cam);
      const p2 = tileToScreen(tx, ty, tTile?.h ?? 0, cam);

      ctx.save();
      ctx.strokeStyle = PALETTE.enemyLine;
      ctx.lineWidth = 2.5 * cam.scale;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y - 14 * cam.scale);
      ctx.lineTo(p2.x, p2.y - 4 * cam.scale);
      ctx.stroke();
      ctx.fillStyle = PALETTE.enemyLine;
      ctx.beginPath();
      ctx.arc(p2.x, p2.y - 4 * cam.scale, 4 * cam.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawOrderChip(ctx, p2.x, p2.y - 14 * cam.scale, `${intent.order} · ${intent.damage}`, cam.scale);
    } else if (intent.kind === 'beam' || intent.kind === 'pylonBeam' || intent.kind === 'gaze') {
      const ox = intent.kind === 'gaze' ? intent.column : owner.x;
      const oy = intent.kind === 'gaze' ? 0 : owner.y;
      const oTile = tileAt(state.board, ox, oy);
      const p1 = tileToScreen(ox, oy, oTile?.h ?? 0, cam);
      const dir = intent.kind === 'gaze' ? 'S' : intent.dir;
      const d = DIRS[dir];
      const tipX = ox + d.dx * 0.48;
      const tipY = oy + d.dy * 0.48;
      const pTip = tileToScreen(tipX, tipY, oTile?.h ?? 0, cam);

      drawOrderChip(
        ctx,
        (p1.x + pTip.x) / 2,
        (p1.y + pTip.y) / 2 - 22 * cam.scale,
        `${intent.order} · ${intent.damage}`,
        cam.scale,
      );
    }
  }

  // Forecast ghost preview when hovering an ability target
  if (ui.forecast && ui.forecast.ok) {
    for (const ev of ui.forecast.events) {
      if (ev.e === 'beamSegment') {
        const fromT = tileAt(state.board, ev.from.x, ev.from.y);
        const toT = tileAt(state.board, ev.to.x, ev.to.y);
        const p1 = tileToScreen(ev.from.x, ev.from.y, fromT?.h ?? 0, cam);
        const p2 = tileToScreen(ev.to.x, ev.to.y, toT?.h ?? 0, cam);
        ctx.save();
        ctx.strokeStyle = PALETTE.beamHalo;
        ctx.lineWidth = 4 * cam.scale;
        ctx.setLineDash([8, 4]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y - 18 * cam.scale);
        ctx.lineTo(p2.x, p2.y - 18 * cam.scale);
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const ch of ui.forecast.unitChanges) {
      if (ch.pushedTo) {
        const destTile = tileAt(state.board, ch.pushedTo.x, ch.pushedTo.y);
        const p = tileToScreen(ch.pushedTo.x, ch.pushedTo.y, destTile?.h ?? 0, cam);
        ctx.save();
        ctx.strokeStyle = '#FFE38A';
        ctx.lineWidth = 2.4 * cam.scale;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 18 * cam.scale, 9 * cam.scale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Set Glass ghost mirror orientation
  if (ui.activeAbility === 'setGlass' && ui.hoverTile && ui.validTargets?.some((t) => t.x === ui.hoverTile.x && t.y === ui.hoverTile.y)) {
    const t = tileAt(state.board, ui.hoverTile.x, ui.hoverTile.y);
    const p = tileToScreen(ui.hoverTile.x, ui.hoverTile.y, t.h, cam);
    const dy = ui.mirrorOrient === '/' ? -8 : 8;
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = '#63E0F0';
    ctx.lineWidth = 3 * cam.scale;
    ctx.beginPath();
    ctx.moveTo(p.x - 16 * cam.scale, p.y - (6 + dy) * cam.scale);
    ctx.lineTo(p.x + 16 * cam.scale, p.y - (6 - dy) * cam.scale);
    ctx.lineTo(p.x + 16 * cam.scale, p.y - (26 - dy) * cam.scale);
    ctx.lineTo(p.x - 16 * cam.scale, p.y - (26 + dy) * cam.scale);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}
