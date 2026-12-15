/**
 * Hero light-beam rendering: white core, gold halo, additive outer glow,
 * tapered ends, and forked blue-white coil chain lightning arcs.
 */

import { PALETTE } from '../config.js';
import { tileAt } from '../rules/battlefield.js';
import { tileToScreen } from './isoProjection.js';

function drawForkedBolt(ctx, x1, y1, x2, y2, seed, scale) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const segs = 4;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const jitter = Math.sin(seed * 3.1 + i * 7.7) * 9 * scale;
    ctx.lineTo(x1 + dx * t + nx * jitter, y1 + dy * t + ny * jitter);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Small side fork at midpoint
  const mx = x1 + dx * 0.5 + nx * Math.sin(seed * 3.1 + 15.4) * 8 * scale;
  const my = y1 + dy * 0.5 + ny * Math.sin(seed * 3.1 + 15.4) * 8 * scale;
  ctx.beginPath();
  ctx.moveTo(mx, my);
  ctx.lineTo(mx + nx * 14 * scale + dx * 0.15, my + ny * 14 * scale + dy * 0.15);
  ctx.stroke();
}

export function drawActiveBeams(ctx, state, cam, activeBeams, activeArcs, timeMs, activeRings = []) {
  if (
    (!activeBeams || activeBeams.length === 0) &&
    (!activeArcs || activeArcs.length === 0) &&
    (!activeRings || activeRings.length === 0)
  ) {
    return;
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (const beam of activeBeams) {
    const fromT = tileAt(state.board, beam.from.x, beam.from.y);
    const toT = tileAt(state.board, beam.to.x, beam.to.y);
    const p1 = tileToScreen(beam.from.x, beam.from.y, fromT?.h ?? 0, cam);
    const p2 = tileToScreen(beam.to.x, beam.to.y, toT?.h ?? 0, cam);
    const yOff = -22 * cam.scale;
    const x1 = p1.x;
    const y1 = p1.y + yOff;
    const x2 = p1.x + (p2.x - p1.x) * beam.progress;
    const y2 = p1.y + yOff + (p2.y - p1.y) * beam.progress;

    const alpha = beam.alpha ?? 1;
    const widthMult = beam.wide ? 1.85 : 1;

    ctx.globalAlpha = alpha * 0.35;
    ctx.strokeStyle = '#FF9F2E';
    ctx.lineCap = 'round';
    ctx.lineWidth = 20 * cam.scale * widthMult;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.88;
    ctx.strokeStyle = PALETTE.beamHalo;
    ctx.lineWidth = 9 * cam.scale * widthMult;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = PALETTE.beamCore;
    ctx.lineWidth = 3.6 * cam.scale * widthMult;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Travelling energy pulse along the beam path
    const pulseT = ((timeMs * 0.0045) + (beam.from.x * 0.17 + beam.from.y * 0.23)) % 1;
    if (pulseT <= beam.progress) {
      const px = p1.x + (p2.x - p1.x) * pulseT;
      const py = p1.y + yOff + (p2.y - p1.y) * pulseT;
      const pg = ctx.createRadialGradient(px, py, 1, px, py, 14 * cam.scale * widthMult);
      pg.addColorStop(0, '#FFFFFF');
      pg.addColorStop(0.45, '#FFE88A');
      pg.addColorStop(1, 'rgba(255, 160, 40, 0)');
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, 14 * cam.scale * widthMult, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x2, y2, 6 * cam.scale * widthMult, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mirror bounce flare + expanding ring waves
  for (const ring of activeRings || []) {
    const tR = tileAt(state.board, ring.at.x, ring.at.y);
    const pR = tileToScreen(ring.at.x, ring.at.y, tR?.h ?? 0, cam);
    const rx = pR.x;
    const ry = pR.y - 22 * cam.scale;
    const prog = 1 - ring.life / Math.max(1, ring.maxLife);
    const rad = (10 + prog * 34) * cam.scale;
    const al = Math.max(0, 1 - prog);

    ctx.globalAlpha = al * 0.9;
    ctx.strokeStyle = ring.color || '#FFF5B8';
    ctx.lineWidth = (3.4 - prog * 2) * cam.scale;
    ctx.beginPath();
    ctx.ellipse(rx, ry, rad, rad * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Starburst reflection flare
    if (prog < 0.65) {
      const flare = (1 - prog / 0.65) * 22 * cam.scale;
      ctx.globalAlpha = al;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.4 * cam.scale;
      ctx.beginPath();
      ctx.moveTo(rx - flare, ry); ctx.lineTo(rx + flare, ry);
      ctx.moveTo(rx, ry - flare); ctx.lineTo(rx, ry + flare);
      ctx.stroke();
    }
  }

  // (b) Bright forked blue-white lightning arcs between coils & outward sparks
  for (const arc of activeArcs) {
    const tA = tileAt(state.board, arc.at.x, arc.at.y);
    const pA = tileToScreen(arc.at.x, arc.at.y, tA?.h ?? 0, cam);
    const seed = timeMs * 0.02 + arc.at.x * 5 + arc.at.y;

    ctx.globalAlpha = arc.alpha;

    if (arc.prev) {
      const tP = tileAt(state.board, arc.prev.x, arc.prev.y);
      const pPrev = tileToScreen(arc.prev.x, arc.prev.y, tP?.h ?? 0, cam);
      ctx.strokeStyle = '#63E0F0';
      ctx.lineWidth = 6 * cam.scale;
      drawForkedBolt(ctx, pPrev.x, pPrev.y - 26 * cam.scale, pA.x, pA.y - 26 * cam.scale, seed, cam.scale);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.6 * cam.scale;
      drawForkedBolt(ctx, pPrev.x, pPrev.y - 26 * cam.scale, pA.x, pA.y - 26 * cam.scale, seed + 1.3, cam.scale);
    }

    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.sin(seed + k) * 0.35;
      const ex = pA.x + Math.cos(a) * 38 * cam.scale;
      const ey = pA.y - 24 * cam.scale + Math.sin(a) * 20 * cam.scale;
      ctx.strokeStyle = '#7CEEFF';
      ctx.lineWidth = 3.2 * cam.scale;
      drawForkedBolt(ctx, pA.x, pA.y - 24 * cam.scale, ex, ey, seed + k, cam.scale);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4 * cam.scale;
      drawForkedBolt(ctx, pA.x, pA.y - 24 * cam.scale, ex, ey, seed + k + 0.5, cam.scale);
    }
  }

  ctx.restore();
}
