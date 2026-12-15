/**
 * Hero light-beam, mirror refraction, eye-impact shockwave, and sequential
 * multi-strand coil chain lightning VFX.
 */

import { PALETTE } from '../config.js';
import { tileAt } from '../rules/battlefield.js';
import { tileToScreen } from './isoProjection.js';
import { getColossusEyeAnchor } from './colossusArt.js';

function drawForkedBolt(ctx, x1, y1, x2, y2, seed, scale, amp = 10) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const segs = 5;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const jitter = Math.sin(seed * 3.7 + i * 8.3) * amp * scale;
    ctx.lineTo(x1 + dx * t + nx * jitter, y1 + dy * t + ny * jitter);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Secondary jagged fork branching from mid-span
  const mx = x1 + dx * 0.48 + nx * Math.sin(seed * 3.7 + 16.6) * amp * 0.85 * scale;
  const my = y1 + dy * 0.48 + ny * Math.sin(seed * 3.7 + 16.6) * amp * 0.85 * scale;
  ctx.beginPath();
  ctx.moveTo(mx, my);
  ctx.lineTo(mx + nx * 16 * scale + dx * 0.16, my + ny * 16 * scale + dy * 0.16);
  ctx.stroke();
}

export function drawActiveBeams(ctx, state, cam, activeBeams, activeArcs, timeMs, activeRings = [], strikeArcs = []) {
  if (
    (!activeBeams || activeBeams.length === 0) &&
    (!activeArcs || activeArcs.length === 0) &&
    (!activeRings || activeRings.length === 0) &&
    (!strikeArcs || strikeArcs.length === 0)
  ) {
    return;
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Subtle floor illumination beneath active beams
  for (const beam of activeBeams || []) {
    const fromT = tileAt(state.board, beam.from.x, beam.from.y);
    const toT = tileAt(state.board, beam.to.x, beam.to.y);
    const p1 = tileToScreen(beam.from.x, beam.from.y, fromT?.h ?? 0, cam);
    const p2 = tileToScreen(beam.to.x, beam.to.y, toT?.h ?? 0, cam);
    const x2 = p1.x + (p2.x - p1.x) * beam.progress;
    const y2 = p1.y + (p2.y - p1.y) * beam.progress;
    const alpha = beam.alpha ?? 1;
    const widthMult = beam.wide ? 1.5 : 1;

    ctx.globalAlpha = alpha * 0.16;
    ctx.strokeStyle = '#FFC94D';
    ctx.lineCap = 'round';
    ctx.lineWidth = 13 * cam.scale * widthMult;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Multi-layered crisp light beams + traveling pulse chevrons (trimmed ~40% for mirror visibility)
  for (const beam of activeBeams || []) {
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
    const widthMult = beam.wide ? 1.55 : 1;

    // Outer amber aura
    ctx.globalAlpha = alpha * 0.25;
    ctx.strokeStyle = '#FF9F2E';
    ctx.lineCap = 'round';
    ctx.lineWidth = 10 * cam.scale * widthMult;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Inner gold plasma halo
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = PALETTE.beamHalo;
    ctx.lineWidth = 4.5 * cam.scale * widthMult;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Crisp incandescent white core
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = PALETTE.beamCore;
    ctx.lineWidth = 2.0 * cam.scale * widthMult;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Traveling energy pulses racing along the beam path
    for (let k = 0; k < 2; k++) {
      const pulseT = ((timeMs * 0.0055 + k * 0.5) + (beam.from.x * 0.17 + beam.from.y * 0.23)) % 1;
      if (pulseT <= beam.progress) {
        const px = p1.x + (p2.x - p1.x) * pulseT;
        const py = p1.y + yOff + (p2.y - p1.y) * pulseT;
        const pg = ctx.createRadialGradient(px, py, 1, px, py, 8 * cam.scale * widthMult);
        pg.addColorStop(0, '#FFFFFF');
        pg.addColorStop(0.45, '#FFE88A');
        pg.addColorStop(1, 'rgba(255, 160, 40, 0)');
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, 8 * cam.scale * widthMult, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Bright lance tip
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x2, y2, 3.6 * cam.scale * widthMult, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mirror bounce flares, diamond bursts, and concentrated Eye impact shockwaves
  for (const ring of activeRings || []) {
    let rx;
    let ry;
    if (ring.useEyeAnchor) {
      const eyePos = getColossusEyeAnchor(state, cam);
      rx = eyePos.x;
      ry = eyePos.y;
    } else {
      const tR = tileAt(state.board, Math.round(ring.at.x), Math.round(ring.at.y));
      const pR = tileToScreen(ring.at.x, ring.at.y, tR?.h ?? 0, cam);
      rx = pR.x + (ring.offsetX ?? 0) * cam.scale;
      ry = pR.y + (ring.offsetY ?? -22) * cam.scale;
    }
    const prog = 1 - ring.life / Math.max(1, ring.maxLife);
    const maxRad = (ring.radius ?? 36) * 0.65;
    const rad = (7 + prog * maxRad) * cam.scale;
    const al = Math.max(0, 1 - prog);

    ctx.globalAlpha = al * 0.88;
    ctx.strokeStyle = ring.color || '#FFF5B8';
    ctx.lineWidth = (2.4 - prog * 1.4) * cam.scale;
    ctx.beginPath();
    ctx.ellipse(rx, ry, rad, rad * (ring.flatness ?? 0.58), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner bright diamond refraction flare + crisp center dot at reflection point
    if (prog < 0.72) {
      const flare = (1 - prog / 0.72) * ((ring.flare ?? 24) * 0.6) * cam.scale;
      ctx.globalAlpha = al;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.7 * cam.scale;
      ctx.beginPath();
      ctx.moveTo(rx - flare, ry); ctx.lineTo(rx + flare, ry);
      ctx.moveTo(rx, ry - flare); ctx.lineTo(rx, ry + flare);
      ctx.moveTo(rx - flare * 0.6, ry - flare * 0.6); ctx.lineTo(rx + flare * 0.6, ry + flare * 0.6);
      ctx.moveTo(rx + flare * 0.6, ry - flare * 0.6); ctx.lineTo(rx - flare * 0.6, ry + flare * 0.6);
      ctx.stroke();
    }

    if (!ring.useEyeAnchor) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = Math.max(0.45, al);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = ring.color || '#FFC94D';
      ctx.lineWidth = 2 * cam.scale;
      ctx.beginPath();
      ctx.arc(rx, ry, 4.2 * cam.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Sequential Coil Chain Lightning arcs + localized ground glow
  for (const arc of activeArcs || []) {
    const tA = tileAt(state.board, arc.at.x, arc.at.y);
    const pA = tileToScreen(arc.at.x, arc.at.y, tA?.h ?? 0, cam);
    const seed = timeMs * 0.025 + arc.at.x * 5 + arc.at.y;

    ctx.globalAlpha = arc.alpha * 0.55;
    const cg = ctx.createRadialGradient(pA.x, pA.y, 2, pA.x, pA.y, 38 * cam.scale);
    cg.addColorStop(0, '#A8FBFF');
    cg.addColorStop(0.45, 'rgba(99, 224, 240, 0.42)');
    cg.addColorStop(1, 'rgba(99, 224, 240, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(pA.x, pA.y, 38 * cam.scale, 19 * cam.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = arc.alpha;
    if (arc.prev) {
      const tP = tileAt(state.board, arc.prev.x, arc.prev.y);
      const pPrev = tileToScreen(arc.prev.x, arc.prev.y, tP?.h ?? 0, cam);
      // Outer violet-teal corona
      ctx.strokeStyle = '#53B9FF';
      ctx.lineWidth = 8 * cam.scale;
      drawForkedBolt(ctx, pPrev.x, pPrev.y - 26 * cam.scale, pA.x, pA.y - 26 * cam.scale, seed, cam.scale, 11);
      // Bright cyan plasma channel
      ctx.strokeStyle = '#84F5FF';
      ctx.lineWidth = 4.5 * cam.scale;
      drawForkedBolt(ctx, pPrev.x, pPrev.y - 26 * cam.scale, pA.x, pA.y - 26 * cam.scale, seed + 0.7, cam.scale, 9);
      // Incandescent white lightning filament
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.0 * cam.scale;
      drawForkedBolt(ctx, pPrev.x, pPrev.y - 26 * cam.scale, pA.x, pA.y - 26 * cam.scale, seed + 1.4, cam.scale, 7);
    }

    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.sin(seed + k) * 0.4;
      const ex = pA.x + Math.cos(a) * 38 * cam.scale;
      const ey = pA.y - 24 * cam.scale + Math.sin(a) * 20 * cam.scale;
      ctx.strokeStyle = '#7CEEFF';
      ctx.lineWidth = 3.0 * cam.scale;
      drawForkedBolt(ctx, pA.x, pA.y - 24 * cam.scale, ex, ey, seed + k, cam.scale, 7);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.3 * cam.scale;
      drawForkedBolt(ctx, pA.x, pA.y - 24 * cam.scale, ex, ey, seed + k + 0.5, cam.scale, 5);
    }

    // Small numbered hop dot (1, 2, 3) on each chained coil in hop order
    const hopY = pA.y - 28 * cam.scale;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = arc.alpha;
    ctx.fillStyle = 'rgba(14, 28, 36, 0.94)';
    ctx.strokeStyle = '#84F5FF';
    ctx.lineWidth = 1.8 * cam.scale;
    ctx.beginPath();
    ctx.arc(pA.x, hopY, 8.5 * cam.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(11 * cam.scale)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(arc.order || 1), pA.x, hopY + 0.5);
    ctx.restore();
  }

  // Distinct localized coil strike arcs hitting adjacent targets
  for (const st of strikeArcs || []) {
    const tF = tileAt(state.board, st.from.x, st.from.y);
    const tT = tileAt(state.board, st.to.x, st.to.y);
    const pF = tileToScreen(st.from.x, st.from.y, tF?.h ?? 0, cam);
    const pT = tileToScreen(st.to.x, st.to.y, tT?.h ?? 0, cam);
    const seed = timeMs * 0.03 + st.to.x * 7 + st.to.y;
    const al = Math.max(0, st.life / Math.max(1, st.maxLife));
    ctx.globalAlpha = al;
    ctx.strokeStyle = '#63E0F0';
    ctx.lineWidth = 5 * cam.scale;
    drawForkedBolt(ctx, pF.x, pF.y - 26 * cam.scale, pT.x, pT.y - 22 * cam.scale, seed, cam.scale, 8);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2 * cam.scale;
    drawForkedBolt(ctx, pF.x, pF.y - 26 * cam.scale, pT.x, pT.y - 22 * cam.scale, seed + 1.1, cam.scale, 6);
  }

  ctx.restore();
}
