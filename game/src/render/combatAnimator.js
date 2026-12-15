/**
 * Event-driven animation queue: consumes rule events sequentially into visual playback
 * (hops, pushes, beams, reflections, coil chains, damage popups, banners).
 */

import { PALETTE, TIMINGS } from '../config.js';
import { tileAt } from '../rules/battlefield.js';
import { tileToScreen, triggerShake } from './isoProjection.js';

export function createCombatAnimator(particles, cam) {
  let queue = [];
  let current = null;
  let fastMode = false;
  let banner = null;
  const popups = [];
  const activeBeams = [];
  const activeArcs = [];
  const unitOverrides = new Map();

  function setFastMode(v) {
    fastMode = Boolean(v);
  }

  function isFastMode() {
    return fastMode;
  }

  function isBusy() {
    return Boolean(current) || queue.length > 0;
  }

  function scaleDur(ms) {
    return fastMode ? ms * TIMINGS.fastScale : ms;
  }

  function spawnPopup(x, y, text, color = '#FFFFFF') {
    popups.push({ x, y, text, color, life: 720, maxLife: 720 });
  }

  function showBanner(text, duration = TIMINGS.bannerDuration) {
    banner = { text, life: duration, maxLife: duration };
  }

  function worldToScreen(board, pos) {
    const tile = tileAt(board, Math.round(pos.x), Math.round(pos.y));
    return tileToScreen(pos.x, pos.y, tile?.h ?? 0, cam);
  }

  /**
   * Queues a batch of rule events returned by applyAction.
   */
  function enqueue(events, board) {
    let reflectCount = 0;
    let coilCount = 0;
    let fallCount = 0;
    let hitCount = 0;
    let eyeHitAmount = 0;
    let shutterBroke = false;
    let bossDefeated = false;
    let prevCoilAt = null;

    for (const ev of events || []) {
      if (ev.e === 'move') {
        const steps = Math.max(1, (ev.path?.length ?? 2) - 1);
        queue.push({ type: 'move', ev, board, elapsed: 0, duration: scaleDur(steps * TIMINGS.movePerTile) });
      } else if (ev.e === 'push') {
        queue.push({ type: 'push', ev, board, elapsed: 0, duration: scaleDur(100) });
      } else if (ev.e === 'swap') {
        queue.push({ type: 'swap', ev, board, elapsed: 0, duration: scaleDur(160) });
      } else if (ev.e === 'beamSegment') {
        queue.push({ type: 'beamSegment', ev, board, elapsed: 0, duration: scaleDur(TIMINGS.beamPerSeg) });
      } else if (ev.e === 'reflect') {
        reflectCount += 1;
        queue.push({ type: 'reflect', ev, board, elapsed: 0, duration: scaleDur(55) });
      } else if (ev.e === 'split') {
        queue.push({ type: 'split', ev, board, elapsed: 0, duration: scaleDur(60) });
      } else if (ev.e === 'coilDischarge') {
        coilCount += 1;
        queue.push({ type: 'coilDischarge', ev, prevCoilAt, board, elapsed: 0, duration: scaleDur(TIMINGS.coilStep) });
        prevCoilAt = ev.at;
      } else if (ev.e === 'bridgeCollapse') {
        queue.push({ type: 'bridgeCollapse', ev, board, elapsed: 0, duration: scaleDur(TIMINGS.bridgeCollapse) });
      } else if (ev.e === 'fall') {
        fallCount += 1;
        queue.push({ type: 'fall', ev, board, elapsed: 0, duration: scaleDur(TIMINGS.fall) });
      } else if (ev.e === 'hit' || ev.e === 'collide') {
        if (ev.e === 'hit' && ev.amount > 0) hitCount += 1;
        queue.push({ type: 'hit', ev, board, elapsed: 0, duration: scaleDur(TIMINGS.hitFlash) });
      } else if (ev.e === 'death') {
        queue.push({ type: 'death', ev, board, elapsed: 0, duration: scaleDur(TIMINGS.death) });
      } else if (ev.e === 'eyeHit') {
        eyeHitAmount += ev.amount;
        queue.push({ type: 'eyeHit', ev, board, elapsed: 0, duration: scaleDur(160) });
      } else if (ev.e === 'phase' && ev.shutterBreak) {
        shutterBroke = true;
        queue.push({ type: 'shutterBreak', ev, board, elapsed: 0, duration: scaleDur(TIMINGS.shutterBreak) });
      } else if (ev.e === 'objective' && ev.status === 'won') {
        bossDefeated = true;
        queue.push({ type: 'bossDefeat', ev, board, elapsed: 0, duration: scaleDur(450) });
      }
    }

    if (bossDefeated && eyeHitAmount > 0) showBanner('AUREX SHATTERED');
    else if (shutterBroke) showBanner('THE EYE CRACKS');
    else if (eyeHitAmount >= 4) showBanner(`REFLECTED GAZE −${eyeHitAmount}`);
    else if (coilCount >= 2) showBanner(`CHAIN ×${coilCount}`);
    else if (fallCount >= 1) showBanner(`BRIDGE FALLS — ${fallCount} FELL`);
    else if (reflectCount >= 2) showBanner(`LIGHT BENT ×${reflectCount}`);
    else if (reflectCount >= 1 && hitCount >= 2) showBanner(`REFLECTED BEAM — ${hitCount} HIT`);
    else if (reflectCount >= 1) showBanner('LIGHT REFLECTED');
  }

  function startStep(step, state) {
    const { ev, board } = step;
    if (ev.e === 'reflect') {
      const p = worldToScreen(board, ev.at);
      particles.spawnFan(p.x, p.y - 18 * cam.scale, 0, 10, '#FFF5B8', 0.16, 'spark');
    } else if (ev.e === 'split') {
      const p = worldToScreen(board, ev.at);
      particles.spawnFan(p.x, p.y - 18 * cam.scale, 0, 14, '#A8F5FF', 0.18, 'shard');
    } else if (ev.e === 'coilDischarge') {
      activeArcs.push({ at: ev.at, prev: step.prevCoilAt || null, alpha: 1, life: scaleDur(640), maxLife: scaleDur(640) });
      triggerShake(cam, 4, 180);
    } else if (step.type === 'shutterBreak') {
      const p = worldToScreen(board, { x: 4.5, y: 0 });
      particles.spawnFan(p.x, p.y - 26 * cam.scale, Math.PI / 2, 22, '#FFE38A', 0.22, 'shard');
      triggerShake(cam, 7, 360);
      showBanner('THE EYE CRACKS');
    } else if (step.type === 'bossDefeat') {
      triggerShake(cam, 8, 450);
      for (let y = 0; y < board.h; y++) {
        for (let x = 0; x < board.w; x++) {
          if (tileAt(board, x, y).t === 'mirror') {
            const mp = worldToScreen(board, { x, y });
            particles.spawnFan(mp.x, mp.y - 20 * cam.scale, -Math.PI / 2, 10, '#FFF6C8', 0.18, 'spark');
          }
        }
      }
    } else if (ev.e === 'bridgeCollapse') {
      const p = worldToScreen(board, ev.at);
      particles.spawnFan(p.x, p.y, Math.PI / 2, 10, '#8A5E35', 0.11, 'debris');
      triggerShake(cam, 4, 200);
    } else if (ev.e === 'hit' && ev.amount > 0) {
      const target =
        state.units.find((u) => u.id === ev.targetId) ||
        state.structures.find((s) => s.id === ev.targetId);
      if (target) {
        const p = worldToScreen(board, target);
        spawnPopup(p.x, p.y - 54 * cam.scale, `−${ev.amount}`, '#FFFFFF');
        particles.spawnFan(p.x, p.y - 24 * cam.scale, -Math.PI / 2, 7, PALETTE.beamHalo, 0.12, 'spark');
      }
    } else if (ev.e === 'eyeHit') {
      triggerShake(cam, 6, 300);
      showBanner(ev.amount >= 4 ? `REFLECTED GAZE −${ev.amount}` : `EYE HIT −${ev.amount}`);
    } else if (ev.e === 'death') {
      const u = state.units.find((x) => x.id === ev.unitId);
      if (u) {
        const p = worldToScreen(board, u);
        particles.spawnFan(p.x, p.y - 20 * cam.scale, -Math.PI / 2, 12, PALETTE.bronze, 0.14, 'shard');
      }
    }
  }

  function update(dtMs, state) {
    // Update popups, beams, arcs, banner
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dtMs;
      pop.y -= 0.028 * dtMs;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    for (let i = activeBeams.length - 1; i >= 0; i--) {
      const b = activeBeams[i];
      b.linger -= dtMs;
      if (b.linger <= 0) {
        b.alpha = Math.max(0, b.alpha - dtMs / 160);
        if (b.alpha <= 0) activeBeams.splice(i, 1);
      }
    }

    for (let i = activeArcs.length - 1; i >= 0; i--) {
      const a = activeArcs[i];
      a.life -= dtMs;
      a.alpha = Math.max(0, a.life / (a.maxLife || 640));
      if (a.life <= 0) activeArcs.splice(i, 1);
    }

    if (banner) {
      banner.life -= dtMs;
      if (banner.life <= 0) banner = null;
    }

    unitOverrides.clear();

    if (!current && queue.length > 0) {
      current = queue.shift();
      startStep(current, state);
    }

    if (current) {
      current.elapsed += dtMs;
      const t = Math.min(1, current.elapsed / Math.max(1, current.duration));
      const { type, ev } = current;

      if (type === 'move' && ev.path?.length >= 2) {
        const segFloat = t * (ev.path.length - 1);
        const idx = Math.min(ev.path.length - 2, Math.floor(segFloat));
        const subT = segFloat - idx;
        const a = ev.path[idx];
        const b = ev.path[idx + 1];
        unitOverrides.set(ev.unitId, {
          x: a.x + (b.x - a.x) * subT,
          y: a.y + (b.y - a.y) * subT,
          jumpY: Math.sin(subT * Math.PI) * 6,
        });
      } else if (type === 'push') {
        unitOverrides.set(ev.unitId, {
          x: ev.from.x + (ev.to.x - ev.from.x) * t,
          y: ev.from.y + (ev.to.y - ev.from.y) * t,
        });
      } else if (type === 'swap') {
        unitOverrides.set(ev.unitId, {
          x: ev.from.x + (ev.to.x - ev.from.x) * t,
          y: ev.from.y + (ev.to.y - ev.from.y) * t,
          jumpY: Math.sin(t * Math.PI) * 12,
        });
        unitOverrides.set(ev.targetId, {
          x: ev.to.x + (ev.from.x - ev.to.x) * t,
          y: ev.to.y + (ev.from.y - ev.to.y) * t,
          jumpY: Math.sin(t * Math.PI) * 12,
        });
      } else if (type === 'beamSegment') {
        let entry = current.beamRef;
        if (!entry) {
          entry = {
            from: ev.from,
            to: ev.to,
            progress: 0,
            linger: scaleDur(TIMINGS.beamLinger * 2),
            alpha: 1,
            wide: ev.sourceId === 'eye',
          };
          current.beamRef = entry;
          activeBeams.push(entry);
        }
        entry.progress = t;
      } else if (type === 'hit' && ev.e === 'hit') {
        unitOverrides.set(ev.targetId, { flash: t < 0.7 });
      } else if (type === 'fall') {
        unitOverrides.set(ev.unitId, {
          showDead: true,
          x: ev.at.x,
          y: ev.at.y,
          scale: 1 - t * 0.65,
          alpha: 1 - t,
          jumpY: -t * 22,
        });
      }

      if (t >= 1) {
        current = null;
      }
    }

    return {
      units: unitOverrides,
      activeBeams,
      activeArcs,
      popups,
      banner,
    };
  }

  function drawPopupsAndBanner(ctx, viewW, viewH) {
    ctx.save();
    ctx.font = '800 26px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    for (const pop of popups) {
      ctx.globalAlpha = Math.min(1, pop.life / 220);
      ctx.strokeStyle = '#1E1109';
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }

    if (banner) {
      ctx.globalAlpha = Math.min(1, banner.life / 280);
      const bx = (viewW - 360) / 2;
      const by = Math.round(viewH * 0.22);
      ctx.font = "700 32px Georgia, 'Times New Roman', serif";
      const tw = ctx.measureText(banner.text).width + 48;
      ctx.fillStyle = 'rgba(43, 29, 20, 0.88)';
      ctx.strokeStyle = PALETTE.uiBorder;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx - tw / 2, by - 28, tw, 50, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.beamHalo;
      ctx.textBaseline = 'middle';
      ctx.fillText(banner.text, bx, by - 2);
    }
    ctx.restore();
  }

  return {
    setFastMode,
    isFastMode,
    isBusy,
    enqueue,
    showBanner,
    update,
    drawPopupsAndBanner,
    getActiveBeams: () => activeBeams,
    getActiveArcs: () => activeArcs,
  };
}
