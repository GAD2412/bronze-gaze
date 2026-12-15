/**
 * Board tactical overlays: move range, path preview, ability targets + line rays,
 * thick enemy beam telegraphs with arrowheads + mirror bend markers, and intent chips.
 */

import { ISO, PALETTE } from '../config.js';
import { DIRS, dirFromDelta, inBounds, tileAt } from '../rules/battlefield.js';
import { straightLine } from '../rules/pathfinding.js';
import { previewIntents } from '../rules/combatForecast.js';
import { tileToScreen } from './isoProjection.js';

const CIRCLED = ['⓪', '①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨'];

export function circledOrder(n) {
  return CIRCLED[n] || `#${n}`;
}

export function intentShortLabel(kind) {
  switch (kind) {
    case 'bite': return 'BITE';
    case 'toll': return 'TOLL';
    case 'spark': return 'SPARK';
    case 'beam': return 'BEAM';
    case 'pylonBeam': return 'PYLON';
    case 'gaze': return 'GAZE';
    case 'slam': return 'SLAM';
    default: return kind.toUpperCase();
  }
}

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
    if (dashed) ctx.setLineDash([6, 4]);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function drawArrowhead(ctx, x1, y1, x2, y2, size, color) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.translate(x2, y2);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-size * 1.4, -size * 0.65);
  ctx.lineTo(-size * 1.0, 0);
  ctx.lineTo(-size * 1.4, size * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawOrderChip(ctx, x, y, text, scale, bg = PALETTE.enemyChip) {
  ctx.save();
  ctx.font = `800 ${Math.round(12 * scale)}px system-ui, sans-serif`;
  const w = Math.max(24 * scale, ctx.measureText(text).width + 12 * scale);
  const h = 20 * scale;
  ctx.fillStyle = bg;
  ctx.strokeStyle = '#FFF5E6';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, 10 * scale);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

export function drawGroundOverlays(ctx, state, cam, ui) {
  const halfW = (ISO.tileW / 2 - 3) * cam.scale;
  const halfH = (ISO.tileH / 2 - 1.5) * cam.scale;

  // Move range (cyan) — always visible while a unit can move
  if (ui.reachable) {
    for (const node of ui.reachable.values()) {
      if (ui.selectedUnit && node.x === ui.selectedUnit.x && node.y === ui.selectedUnit.y) continue;
      const tile = tileAt(state.board, node.x, node.y);
      const p = tileToScreen(node.x, node.y, tile.h, cam);
      drawDiamond(ctx, p.x, p.y, halfW, halfH, PALETTE.moveFill, PALETTE.moveOutline, 2 * cam.scale);
    }
  }

  // Passive ability threat range (amber) — shown alongside move range whenever a unit is selected
  if (!ui.activeAbility && ui.abilityThreatTargets && ui.abilityThreatTargets.length > 0 && ui.selectedUnit) {
    for (const t of ui.abilityThreatTargets) {
      if (t.x === ui.selectedUnit.x && t.y === ui.selectedUnit.y) continue;
      const tile = tileAt(state.board, t.x, t.y);
      const p = tileToScreen(t.x, t.y, tile.h, cam);
      drawDiamond(
        ctx,
        p.x,
        p.y,
        halfW * 0.88,
        halfH * 0.88,
        'rgba(255, 181, 71, 0.14)',
        'rgba(255, 181, 71, 0.78)',
        1.7 * cam.scale,
      );
    }
  }

  // Ability valid target tiles + straight-line guide for Charge / Hook / Sunshot
  if (ui.activeAbility && ui.validTargets && ui.selectedUnit) {
    const abId = ui.activeAbility.id;
    if (abId === 'charge' || abId === 'hook' || abId === 'sunshot') {
      const originTile = tileAt(state.board, ui.selectedUnit.x, ui.selectedUnit.y);
      const pOrigin = tileToScreen(ui.selectedUnit.x, ui.selectedUnit.y, originTile.h, cam);
      const hoverDir = ui.hoverTile
        ? dirFromDelta(ui.hoverTile.x - ui.selectedUnit.x, ui.hoverTile.y - ui.selectedUnit.y)
        : null;
      const maxD = abId === 'sunshot' ? Math.max(state.board.w, state.board.h) : abId === 'hook' ? 6 : 4;

      for (const dir of ['N', 'E', 'S', 'W']) {
        const steps = straightLine(state.board, ui.selectedUnit, dir, maxD);
        const validSteps = steps.filter((s) =>
          ui.validTargets.some((t) => t.x === s.x && t.y === s.y),
        );
        const endStep = validSteps[validSteps.length - 1];
        if (!endStep) continue;
        const endTile = tileAt(state.board, endStep.x, endStep.y);
        const pEnd = tileToScreen(endStep.x, endStep.y, endTile.h, cam);

        ctx.save();
        const activeDir = hoverDir === dir;
        ctx.strokeStyle = activeDir ? PALETTE.beamHalo : 'rgba(255, 181, 71, 0.45)';
        ctx.lineWidth = (activeDir ? 4 : 2.2) * cam.scale;
        ctx.setLineDash(activeDir ? [] : [6, 4]);
        ctx.beginPath();
        ctx.moveTo(pOrigin.x, pOrigin.y);
        ctx.lineTo(pEnd.x, pEnd.y);
        ctx.stroke();
        ctx.restore();
      }
    }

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
        isHovered ? 'rgba(255, 181, 71, 0.36)' : 'rgba(255, 181, 71, 0.18)',
        PALETTE.attackOutline,
        (isHovered ? 3 : 2.2) * cam.scale,
        true,
      );
    }
  }

  // Spawn markers
  for (const sp of state.spawns || []) {
    const tile = tileAt(state.board, sp.x, sp.y);
    if (!tile) continue;
    const p = tileToScreen(sp.x, sp.y, tile.h, cam);
    drawDiamond(ctx, p.x, p.y, halfW * 0.85, halfH * 0.85, 'rgba(255, 75, 46, 0.22)', PALETTE.enemyLine, 2.2 * cam.scale, true);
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
      drawDiamond(ctx, p.x, p.y, halfW * 0.92, halfH * 0.92, PALETTE.enemyFill, PALETTE.enemyLine, 2 * cam.scale);
    } else if (intent.kind === 'slam') {
      for (const cell of intent.area || []) {
        const tile = tileAt(state.board, cell.x, cell.y);
        if (!tile) continue;
        const p = tileToScreen(cell.x, cell.y, tile.h, cam);
        drawDiamond(ctx, p.x, p.y, halfW * 0.94, halfH * 0.94, PALETTE.enemyFill, PALETTE.enemyLine, 2 * cam.scale);
      }
    }
  }

  // Hovered move path dots & cost pill
  if (ui.hoverPath && ui.hoverPath.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = 3 * cam.scale;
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
      ctx.arc(p.x, p.y, (i === ui.hoverPath.length - 1 ? 6 : 3.8) * cam.scale, 0, Math.PI * 2);
      ctx.fill();
    }
    const end = ui.hoverPath[ui.hoverPath.length - 1];
    const endTile = tileAt(state.board, end.x, end.y);
    const endP = tileToScreen(end.x, end.y, endTile.h, cam);
    if (ui.hoverCost != null) {
      drawOrderChip(ctx, endP.x, endP.y - 20 * cam.scale, `${ui.hoverCost}`, cam.scale, '#2F6FD6');
    }
    ctx.restore();
  }
}

export function drawTopOverlays(ctx, state, cam, ui) {
  const preview = ui.intentPreview || previewIntents(state);
  const beamYOff = -24 * cam.scale;

  // Thick beam telegraphs with arrowheads and bend markers at mirrors/prisms/Bulwark
  ctx.save();
  for (const seg of preview.beamSegments || []) {
    const fromT = tileAt(state.board, seg.from.x, seg.from.y);
    const toT = tileAt(state.board, seg.to.x, seg.to.y);
    const p1 = tileToScreen(seg.from.x, seg.from.y, fromT?.h ?? 0, cam);
    const p2 = tileToScreen(seg.to.x, seg.to.y, toT?.h ?? 0, cam);
    const x1 = p1.x;
    const y1 = p1.y + beamYOff;
    const x2 = p2.x;
    const y2 = p2.y + beamYOff;

    // Soft outer danger ribbon
    ctx.strokeStyle = 'rgba(255, 75, 46, 0.32)';
    ctx.lineWidth = 10 * cam.scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Bright dashed core line
    ctx.strokeStyle = PALETTE.enemyLine;
    ctx.lineWidth = 3.2 * cam.scale;
    ctx.setLineDash([9, 5]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Mid-segment + endpoint arrowheads
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    drawArrowhead(ctx, x1, y1, mx, my, 6.5 * cam.scale, '#FF765E');
    drawArrowhead(ctx, x1, y1, x2, y2, 7.5 * cam.scale, PALETTE.enemyLine);
  }

  // Bend markers at mirror reflections and splits
  for (const ev of preview.events || []) {
    if (ev.e !== 'reflect' && ev.e !== 'split') continue;
    const t = tileAt(state.board, ev.at.x, ev.at.y);
    const p = tileToScreen(ev.at.x, ev.at.y, t?.h ?? 0, cam);
    const r = 7.5 * cam.scale;
    ctx.fillStyle = ev.bulwark ? '#63E0F0' : PALETTE.beamHalo;
    ctx.strokeStyle = PALETTE.enemyChip;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + beamYOff - r);
    ctx.lineTo(p.x + r, p.y + beamYOff);
    ctx.lineTo(p.x, p.y + beamYOff + r);
    ctx.lineTo(p.x - r, p.y + beamYOff);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Intent target arrows + "① BITE 2" / "③ BEAM 2" chips
  for (const intent of state.intents || []) {
    const owner =
      state.units.find((u) => u.id === intent.ownerId && u.hp > 0 && u.alive !== false) ||
      state.structures.find((s) => s.id === intent.ownerId && s.hp > 0);
    if (!owner) continue;

    const chipText = `${circledOrder(intent.order)} ${intentShortLabel(intent.kind)} ${intent.damage}`;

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
      ctx.lineWidth = 3 * cam.scale;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y - 16 * cam.scale);
      ctx.lineTo(p2.x, p2.y - 4 * cam.scale);
      ctx.stroke();
      drawArrowhead(ctx, p1.x, p1.y - 16 * cam.scale, p2.x, p2.y - 4 * cam.scale, 6 * cam.scale, PALETTE.enemyLine);
      ctx.restore();

      drawOrderChip(ctx, p2.x, p2.y - 15 * cam.scale, chipText, cam.scale);
    } else if (intent.kind === 'beam' || intent.kind === 'pylonBeam' || intent.kind === 'gaze') {
      const ox = intent.kind === 'gaze' ? intent.column : owner.x;
      const oy = intent.kind === 'gaze' ? 0 : owner.y;
      const oTile = tileAt(state.board, ox, oy);
      const p1 = tileToScreen(ox, oy, oTile?.h ?? 0, cam);
      const dir = intent.kind === 'gaze' ? 'S' : intent.dir;
      const d = DIRS[dir];
      const pTip = tileToScreen(ox + d.dx * 0.65, oy + d.dy * 0.65, oTile?.h ?? 0, cam);

      drawOrderChip(
        ctx,
        (p1.x + pTip.x) / 2,
        (p1.y + pTip.y) / 2 - 26 * cam.scale,
        chipText,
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
        ctx.strokeStyle = 'rgba(32, 18, 8, 0.55)';
        ctx.lineWidth = 4.2 * cam.scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y + beamYOff);
        ctx.lineTo(p2.x, p2.y + beamYOff);
        ctx.stroke();

        ctx.strokeStyle = '#FFF3A8';
        ctx.lineWidth = 2.2 * cam.scale;
        ctx.setLineDash([7, 4]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y + beamYOff);
        ctx.lineTo(p2.x, p2.y + beamYOff);
        ctx.stroke();
        ctx.setLineDash([]);
        drawArrowhead(ctx, p1.x, p1.y + beamYOff, p2.x, p2.y + beamYOff, 5.5 * cam.scale, '#FFF3A8');
        ctx.restore();
      }
    }

    // Small bright marker at each forecasted reflection / split point
    for (const ev of ui.forecast.events) {
      if (ev.e !== 'reflect' && ev.e !== 'split') continue;
      const t = tileAt(state.board, ev.at.x, ev.at.y);
      const p = tileToScreen(ev.at.x, ev.at.y, t?.h ?? 0, cam);
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#E08A1E';
      ctx.lineWidth = 2 * cam.scale;
      ctx.beginPath();
      ctx.arc(p.x, p.y + beamYOff, 5 * cam.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const ch of ui.forecast.unitChanges) {
      if (ch.pushedTo) {
        const destTile = tileAt(state.board, ch.pushedTo.x, ch.pushedTo.y);
        const p = tileToScreen(ch.pushedTo.x, ch.pushedTo.y, destTile?.h ?? 0, cam);
        ctx.save();
        ctx.strokeStyle = '#FFE38A';
        ctx.lineWidth = 2.8 * cam.scale;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 24 * cam.scale, 12 * cam.scale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Set Glass ghost mirror orientation
  if (ui.activeAbility?.id === 'setGlass' && ui.hoverTile && ui.validTargets?.some((t) => t.x === ui.hoverTile.x && t.y === ui.hoverTile.y)) {
    const t = tileAt(state.board, ui.hoverTile.x, ui.hoverTile.y);
    const p = tileToScreen(ui.hoverTile.x, ui.hoverTile.y, t.h, cam);
    const dy = ui.mirrorOrient === '/' ? -10 : 10;
    ctx.save();
    ctx.globalAlpha = 0.78;
    ctx.strokeStyle = '#63E0F0';
    ctx.lineWidth = 3.5 * cam.scale;
    ctx.beginPath();
    ctx.moveTo(p.x - 21 * cam.scale, p.y - (8 + dy) * cam.scale);
    ctx.lineTo(p.x + 21 * cam.scale, p.y - (8 - dy) * cam.scale);
    ctx.lineTo(p.x + 21 * cam.scale, p.y - (36 - dy) * cam.scale);
    ctx.lineTo(p.x - 21 * cam.scale, p.y - (36 + dy) * cam.scale);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // First-turn dismissable M1 hint arrows
  if (state.missionId === 'm1' && state.turn === 1 && !ui.hintDismissed && !ui.activeAbility) {
    const bob = Math.sin((ui.timeMs || 0) * 0.005) * 4 * cam.scale;
    const hints = [
      { x: 1, y: 5, label: 'TURN / AIM MIRROR' },
      { x: 5, y: 5, label: 'PUSH INTO LINE' },
    ];
    for (const h of hints) {
      const tile = tileAt(state.board, h.x, h.y);
      if (!tile) continue;
      const p = tileToScreen(h.x, h.y, tile.h, cam);
      const ay = p.y - 58 * cam.scale + bob;
      ctx.save();
      ctx.fillStyle = '#FFE38A';
      ctx.strokeStyle = '#1E1109';
      ctx.lineWidth = 2 * cam.scale;
      ctx.beginPath();
      ctx.moveTo(p.x, ay + 14 * cam.scale);
      ctx.lineTo(p.x - 7 * cam.scale, ay);
      ctx.lineTo(p.x + 7 * cam.scale, ay);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.font = `800 ${Math.round(11 * cam.scale)}px system-ui, sans-serif`;
      const tw = ctx.measureText(h.label).width + 12 * cam.scale;
      ctx.fillStyle = 'rgba(28, 17, 10, 0.9)';
      ctx.strokeStyle = '#F2C063';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(p.x - tw / 2, ay - 22 * cam.scale, tw, 18 * cam.scale, 5 * cam.scale);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFE8A6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(h.label, p.x, ay - 13 * cam.scale);
      ctx.restore();
    }
  }
}
