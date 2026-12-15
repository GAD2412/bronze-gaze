/**
 * Hero light-beam rendering: white core, gold halo, additive outer glow,
 * tapered ends, and coil lightning arcs.
 */

import { PALETTE } from '../config.js';
import { tileAt } from '../rules/battlefield.js';
import { tileToScreen } from './isoProjection.js';

/**
 * Draws active animated beam segments (from combatAnimator) onto canvas.
 */
export function drawActiveBeams(ctx, state, cam, activeBeams, activeArcs, timeMs) {
  if ((!activeBeams || activeBeams.length === 0) && (!activeArcs || activeArcs.length === 0)) {
    return;
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (const beam of activeBeams) {
    const fromT = tileAt(state.board, beam.from.x, beam.from.y);
    const toT = tileAt(state.board, beam.to.x, beam.to.y);
    const p1 = tileToScreen(beam.from.x, beam.from.y, fromT?.h ?? 0, cam);
    const p2 = tileToScreen(beam.to.x, beam.to.y, toT?.h ?? 0, cam);
    const yOff = -20 * cam.scale;
    const x1 = p1.x;
    const y1 = p1.y + yOff;
    const x2 = p1.x + (p2.x - p1.x) * beam.progress;
    const y2 = p1.y + yOff + (p2.y - p1.y) * beam.progress;

    const alpha = beam.alpha ?? 1;
    const widthMult = beam.wide ? 1.5 : 1;

    // Outer orange-gold glow
    ctx.globalAlpha = alpha * 0.35;
    ctx.strokeStyle = '#FF9F2E';
    ctx.lineCap = 'round';
    ctx.lineWidth = 18 * cam.scale * widthMult;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Mid gold halo
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = PALETTE.beamHalo;
    ctx.lineWidth = 8 * cam.scale * widthMult;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Pure white core
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = PALETTE.beamCore;
    ctx.lineWidth = 3.2 * cam.scale * widthMult;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Bright tip flare
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x2, y2, 5.5 * cam.scale * widthMult, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const arc of activeArcs) {
    const tA = tileAt(state.board, arc.at.x, arc.at.y);
    const pA = tileToScreen(arc.at.x, arc.at.y, tA?.h ?? 0, cam);
    ctx.globalAlpha = arc.alpha;
    ctx.strokeStyle = '#9CF6FF';
    ctx.lineWidth = 2.6 * cam.scale;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.sin(timeMs * 0.04 + k) * 0.3;
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y - 16 * cam.scale);
      ctx.lineTo(pA.x + Math.cos(a) * 18 * cam.scale, pA.y - 16 * cam.scale + Math.sin(a) * 10 * cam.scale);
      ctx.lineTo(pA.x + Math.cos(a + 0.2) * 32 * cam.scale, pA.y - 16 * cam.scale + Math.sin(a + 0.2) * 17 * cam.scale);
      ctx.stroke();
    }
  }

  ctx.restore();
}
