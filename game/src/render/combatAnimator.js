/**
 * Event-driven animation queue: consumes rule events sequentially into visual playback
 * (hops, lunges, pushes, bridge fractures & falls, beams, mirror flares, coil lightning, banners).
 */

import { PALETTE, TIMINGS } from '../config.js';
import { tileAt } from '../rules/battlefield.js';
import { tileToScreen, triggerShake } from './isoProjection.js';
import { getColossusEyeAnchor } from './colossusArt.js';

export function createCombatAnimator(particles, cam, audio = null) {
  let queue = [];
  let current = null;
  let fastMode = false;
  let banner = null;
  let hitStopTimer = 0;
  let eyeFlash = 0;
  const popups = [];
  const tags = [];
  const activeBeams = [];
  const activeArcs = [];
  const activeRings = [];
  const strikeArcs = [];
  const mirrorEffects = new Map();
  const tileOverrides = new Map();
  const pendingFallUnits = new Map();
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

  function tagMeta(text) {
    if (text === 'LETHAL') return { kind: 'LETHAL', priority: 6, count: 1 };
    if (text === 'BRIDGE BREAK') return { kind: 'BRIDGE_BREAK', priority: 5, count: 1 };
    if (text === 'FALL') return { kind: 'FALL', priority: 4, count: 1 };
    const refMatch = /^REFLECTION ×(\d+)$/.exec(text);
    if (refMatch) return { kind: 'REFLECTION', priority: 3, count: Number(refMatch[1]) };
    const chainMatch = /^CHAIN ×(\d+)$/.exec(text);
    if (chainMatch) return { kind: 'CHAIN', priority: 3, count: Number(chainMatch[1]) };
    if (text.startsWith('ARMOR')) return { kind: 'ARMOR', priority: 2, count: 1 };
    if (text.startsWith('COLLISION')) return { kind: 'COLLISION', priority: 2, count: 1 };
    return { kind: text, priority: 1, count: 1 };
  }

  function spawnTag(x, y, text, color = '#FFE38A') {
    const meta = tagMeta(text);
    const existing = tags.find((t) => t.kind === meta.kind);
    if (existing) {
      if (meta.kind === 'REFLECTION' || meta.kind === 'CHAIN') {
        const bestCount = Math.max(existing.count, meta.count);
        existing.count = bestCount;
        existing.text = `${meta.kind === 'REFLECTION' ? 'REFLECTION' : 'CHAIN'} ×${bestCount}`;
        existing.x = x;
        existing.y = y;
      }
      existing.color = color;
      existing.life = existing.maxLife;
      return;
    }
    tags.push({
      x,
      y,
      text,
      color,
      kind: meta.kind,
      priority: meta.priority,
      count: meta.count,
      life: 1050,
      maxLife: 1050,
    });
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

    // Hold colliding/falling units & collapsing bridges visually in pre-resolution state
    // until their authoritative collapse/fall steps play.
    for (const ev of events || []) {
      if (ev.e === 'bridgeCollapse') {
        tileOverrides.set(`${ev.at.x},${ev.at.y}`, { type: 'bridge', cracked: false, collapseT: 0 });
      } else if (ev.e === 'fall') {
        pendingFallUnits.set(ev.unitId, { x: ev.at.x, y: ev.at.y });
      }
    }

    for (const ev of events || []) {
      if (ev.e === 'move') {
        const steps = Math.max(1, (ev.path?.length ?? 2) - 1);
        queue.push({ type: 'move', ev, board, elapsed: 0, duration: scaleDur(steps * TIMINGS.movePerTile) });
      } else if (ev.e === 'push') {
        queue.push({ type: 'push', ev, board, elapsed: 0, duration: scaleDur(110) });
      } else if (ev.e === 'swap') {
        queue.push({ type: 'swap', ev, board, elapsed: 0, duration: scaleDur(160) });
      } else if (ev.e === 'beamSegment') {
        queue.push({ type: 'beamSegment', ev, board, elapsed: 0, duration: scaleDur(TIMINGS.beamPerSeg) });
      } else if (ev.e === 'beamBlocked') {
        queue.push({ type: 'beamBlocked', ev, board, elapsed: 0, duration: scaleDur(85) });
      } else if (ev.e === 'reflect') {
        reflectCount += 1;
        queue.push({ type: 'reflect', ev, reflectOrdinal: reflectCount, board, elapsed: 0, duration: scaleDur(55) });
      } else if (ev.e === 'split') {
        reflectCount += 1;
        queue.push({ type: 'split', ev, reflectOrdinal: reflectCount, board, elapsed: 0, duration: scaleDur(60) });
      } else if (ev.e === 'coilDischarge') {
        coilCount += 1;
        queue.push({ type: 'coilDischarge', ev, coilOrdinal: coilCount, prevCoilAt, board, elapsed: 0, duration: scaleDur(80) });
        prevCoilAt = ev.at;
      } else if (ev.e === 'bridgeCollapse') {
        queue.push({ type: 'bridgeCollapse', ev, board, elapsed: 0, duration: scaleDur(TIMINGS.bridgeCollapse) });
      } else if (ev.e === 'fall') {
        fallCount += 1;
        queue.push({ type: 'fall', ev, board, elapsed: 0, duration: scaleDur(TIMINGS.fall) });
      } else if (ev.e === 'hit' || ev.e === 'collide') {
        if (ev.e === 'hit' && ev.amount > 0) hitCount += 1;
        queue.push({ type: 'hit', ev, lastCoilAt: prevCoilAt, board, elapsed: 0, duration: scaleDur(TIMINGS.hitFlash) });
      } else if (ev.e === 'death') {
        queue.push({ type: 'death', ev, board, elapsed: 0, duration: scaleDur(TIMINGS.death) });
      } else if (ev.e === 'eyeHit') {
        eyeHitAmount += ev.amount;
        queue.push({ type: 'eyeHit', ev, board, elapsed: 0, duration: scaleDur(170) });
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
    if (ev.e === 'move') {
      audio?.playMoveStep();
    } else if (ev.e === 'beamSegment') {
      if (ev.sourceId === 'eye') audio?.playGazeCharge();
      else audio?.playBeam();

      // Any bridge along the beam path gets pre-fractured glow lines as beam sweeps
      for (const [k, ov] of tileOverrides.entries()) {
        const [tx, ty] = k.split(',').map(Number);
        const minX = Math.min(ev.from.x, ev.to.x);
        const maxX = Math.max(ev.from.x, ev.to.x);
        const minY = Math.min(ev.from.y, ev.to.y);
        const maxY = Math.max(ev.from.y, ev.to.y);
        if (tx >= minX && tx <= maxX && ty >= minY && ty <= maxY && ov.type === 'bridge') {
          ov.cracked = true;
        }
      }
    } else if (ev.e === 'beamBlocked') {
      const p = worldToScreen(board, ev.at);
      spawnTag(p.x, p.y - 36 * cam.scale, ev.reason || 'BLOCKED', '#FFE38A');
      particles.spawnFan(p.x, p.y - 18 * cam.scale, -Math.PI / 2, 8, '#D8B480', 0.1, 'spark');
    } else if (ev.e === 'reflect') {
      const p = worldToScreen(board, ev.at);
      particles.spawnFan(p.x, p.y - 18 * cam.scale, 0, 14, '#FFF5B8', 0.18, 'spark');
      const ord = step.reflectOrdinal || 1;
      spawnTag(p.x, p.y - 44 * cam.scale, `REFLECTION ×${ord}`, '#FFF3A8');
      const rDur = scaleDur(280);
      activeRings.push({ at: ev.at, color: '#FFF5B8', radius: 34, flare: 24, life: rDur, maxLife: rDur });
      const mDur = scaleDur(240);
      mirrorEffects.set(`${ev.at.x},${ev.at.y}`, { life: mDur, maxLife: mDur });
      audio?.playMirrorPing();
    } else if (ev.e === 'split') {
      const p = worldToScreen(board, ev.at);
      particles.spawnFan(p.x, p.y - 18 * cam.scale, 0, 16, '#A8F5FF', 0.19, 'shard');
      spawnTag(p.x, p.y - 46 * cam.scale, `REFLECTION ×${step.reflectOrdinal || 1}`, '#A8F5FF');
      const rDur = scaleDur(280);
      activeRings.push({ at: ev.at, color: '#A8F5FF', radius: 36, flare: 26, life: rDur, maxLife: rDur });
      audio?.playMirrorPing();
    } else if (ev.e === 'coilDischarge') {
      const p = worldToScreen(board, ev.at);
      particles.spawnFan(p.x, p.y - 24 * cam.scale, -Math.PI / 2, 16, '#94F7FF', 0.18, 'spark');
      spawnTag(p.x, p.y - 44 * cam.scale, `CHAIN ×${step.coilOrdinal || 1}`, '#8AF6FF');
      activeArcs.push({ at: ev.at, prev: step.prevCoilAt || null, order: step.coilOrdinal || 1, alpha: 1, life: scaleDur(680), maxLife: scaleDur(680) });
      triggerShake(cam, 4, scaleDur(160));
      audio?.playCoilZap();
    } else if (ev.e === 'bridgeCollapse') {
      const p = worldToScreen(board, ev.at);
      const key = `${ev.at.x},${ev.at.y}`;
      tileOverrides.set(key, { type: 'bridgeCollapsing', cracked: true, collapseT: 0 });
      spawnTag(p.x, p.y - 26 * cam.scale, 'BRIDGE BREAK', '#FFD384');
      for (let k = 0; k < 10; k++) {
        const spread = (k - 4.5) * 5.5 * cam.scale;
        particles.spawn({
          x: p.x + spread,
          y: p.y + ((k % 3) - 1) * 4 * cam.scale,
          vx: (k - 4.5) * 0.016,
          vy: 0.045 + (k % 3) * 0.025,
          life: scaleDur(620 + (k % 3) * 110),
          size: 4.8 * cam.scale,
          color: k % 2 === 0 ? '#A6723E' : '#7C4F26',
          kind: 'plank',
          rot: k * 0.5,
          vrot: (k % 2 === 0 ? 1 : -1) * 0.015,
        });
      }
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        particles.spawn({
          x: p.x + Math.cos(ang) * 11 * cam.scale,
          y: p.y + Math.sin(ang) * 5 * cam.scale,
          vx: Math.cos(ang) * 0.045,
          vy: Math.sin(ang) * 0.02 - 0.018,
          life: scaleDur(500),
          size: 7.5 * cam.scale,
          color: '#DDD0BA',
          kind: 'dust',
        });
      }
      triggerShake(cam, 4.5, scaleDur(210));
      audio?.playBridgeCrumble();
    } else if (ev.e === 'fall') {
      const p = worldToScreen(board, ev.at);
      spawnTag(p.x, p.y - 46 * cam.scale, 'FALL', '#FF9B6A');
    } else if (ev.e === 'collide') {
      const target = state.units.find((u) => u.id === ev.unitId);
      const pos = ev.at || target;
      if (pos) {
        const p = worldToScreen(board, pos);
        spawnTag(p.x, p.y - 54 * cam.scale, 'COLLISION +1', '#FFD27A');
      }
    } else if (ev.e === 'hit') {
      const target =
        state.units.find((u) => u.id === ev.targetId) ||
        state.structures.find((s) => s.id === ev.targetId);
      if (target) {
        if (ev.source === 'coil' && step.lastCoilAt) {
          const arcDur = scaleDur(360);
          strikeArcs.push({ from: step.lastCoilAt, to: { x: target.x, y: target.y }, life: arcDur, maxLife: arcDur });
        }
        const p = worldToScreen(board, target);
        const reasons = ev.reasons || [];
        const immuneMsg = reasons.find((r) => r.startsWith('Immune'));
        const armorMsg = reasons.find((r) => r.startsWith('Bell armor'));
        if (immuneMsg) {
          spawnTag(p.x, p.y - 54 * cam.scale, 'IMMUNE: BEAM ONLY', '#FF9B6A');
        } else if (armorMsg) {
          spawnTag(p.x, p.y - 72 * cam.scale, 'ARMOR −1', '#FFD27A');
        }
        if (ev.amount > 0) {
          const col = ev.source === 'coil' ? '#9CF8FF' : '#FFFFFF';
          spawnPopup(p.x, p.y - 54 * cam.scale, `−${ev.amount}`, col);
          particles.spawnFan(
            p.x,
            p.y - 24 * cam.scale,
            -Math.PI / 2,
            11,
            ev.source === 'coil' ? '#7CEEFF' : PALETTE.beamHalo,
            0.16,
            'spark',
          );
          particles.spawnFan(p.x, p.y - 24 * cam.scale, Math.PI / 2, 6, '#FFFFFF', 0.12, 'spark');
          triggerShake(cam, 3.4, scaleDur(130));
          hitStopTimer = scaleDur(60);
          audio?.playHit();
        }
      }
    } else if (ev.e === 'eyeHit') {
      const eyePos = getColossusEyeAnchor(state, cam);
      particles.spawnFan(eyePos.x, eyePos.y, Math.PI / 2, 22, '#DFAA58', 0.24, 'shard');
      particles.spawnFan(eyePos.x, eyePos.y, -Math.PI / 2, 16, '#FFF2B2', 0.20, 'spark');
      const eDur = scaleDur(360);
      activeRings.push({
        at: { x: 4.5, y: 0 },
        useEyeAnchor: true,
        color: '#FFE38A',
        radius: 42,
        flare: 24,
        flatness: 0.78,
        life: eDur,
        maxLife: eDur,
      });
      eyeFlash = 1.0;
      triggerShake(cam, 6.5, scaleDur(320));
      hitStopTimer = scaleDur(60);
      showBanner(ev.amount >= 4 ? `REFLECTED GAZE −${ev.amount}` : `EYE HIT −${ev.amount}`);
      audio?.playHit();
    } else if (step.type === 'shutterBreak') {
      const eyePos = getColossusEyeAnchor(state, cam);
      particles.spawnFan(eyePos.x, eyePos.y, Math.PI / 2, 26, '#FFE38A', 0.24, 'shard');
      particles.spawnFan(eyePos.x, eyePos.y, 0, 14, '#DFAA58', 0.20, 'debris');
      triggerShake(cam, 7, scaleDur(360));
      hitStopTimer = scaleDur(60);
      showBanner('THE EYE CRACKS');
      audio?.playGazeCharge();
    } else if (step.type === 'bossDefeat') {
      triggerShake(cam, 8, scaleDur(450));
      audio?.playVictory();
      for (let y = 0; y < board.h; y++) {
        for (let x = 0; x < board.w; x++) {
          if (tileAt(board, x, y).t === 'mirror') {
            const mp = worldToScreen(board, { x, y });
            particles.spawnFan(mp.x, mp.y - 20 * cam.scale, -Math.PI / 2, 12, '#FFF6C8', 0.19, 'spark');
          }
        }
      }
    } else if (ev.e === 'death') {
      pendingFallUnits.delete(ev.unitId);
      const u = state.units.find((x) => x.id === ev.unitId);
      if (u) {
        const p = worldToScreen(board, u);
        spawnTag(p.x, p.y - 66 * cam.scale, 'LETHAL', '#FF6B52');
        if (u.side === 'choir') {
          particles.spawnFan(p.x, p.y - 22 * cam.scale, -Math.PI / 2, 16, '#D99B3C', 0.16, 'debris');
          particles.spawnFan(p.x, p.y - 16 * cam.scale, -Math.PI / 2, 10, '#FFE08A', 0.13, 'spark');
        } else {
          particles.spawnFan(p.x, p.y - 22 * cam.scale, -Math.PI / 2, 18, '#B8F0FF', 0.17, 'shard');
        }
      }
    }
  }

  function update(dtMs, state) {
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dtMs;
      pop.y -= 0.028 * dtMs;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    for (let i = tags.length - 1; i >= 0; i--) {
      const tg = tags[i];
      tg.life -= dtMs;
      tg.y -= 0.014 * dtMs;
      if (tg.life <= 0) tags.splice(i, 1);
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
      a.alpha = Math.max(0, a.life / (a.maxLife || 680));
      if (a.life <= 0) activeArcs.splice(i, 1);
    }

    for (let i = activeRings.length - 1; i >= 0; i--) {
      const r = activeRings[i];
      r.life -= dtMs;
      if (r.life <= 0) activeRings.splice(i, 1);
    }

    for (let i = strikeArcs.length - 1; i >= 0; i--) {
      const sa = strikeArcs[i];
      sa.life -= dtMs;
      if (sa.life <= 0) strikeArcs.splice(i, 1);
    }

    for (const [k, fx] of mirrorEffects.entries()) {
      fx.life -= dtMs;
      if (fx.life <= 0) mirrorEffects.delete(k);
    }

    if (banner) {
      banner.life -= dtMs;
      if (banner.life <= 0) banner = null;
    }

    if (eyeFlash > 0) {
      eyeFlash = Math.max(0, eyeFlash - dtMs / Math.max(120, scaleDur(360)));
    }

    if (hitStopTimer > 0) {
      hitStopTimer = Math.max(0, hitStopTimer - dtMs);
      return {
        units: unitOverrides,
        tiles: tileOverrides,
        activeBeams,
        activeArcs,
        activeRings,
        strikeArcs,
        mirrorEffects,
        popups,
        banner,
        eyeFlash,
      };
    }

    unitOverrides.clear();
    for (const [uid, pos] of pendingFallUnits.entries()) {
      unitOverrides.set(uid, { showDead: true, x: pos.x, y: pos.y, scale: 1, alpha: 1, jumpY: 0, rot: 0 });
    }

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
          jumpY: Math.sin(subT * Math.PI) * 7,
          rot: (b.x - a.x) * 0.04,
        });
      } else if (type === 'push') {
        unitOverrides.set(ev.unitId, {
          x: ev.from.x + (ev.to.x - ev.from.x) * t,
          y: ev.from.y + (ev.to.y - ev.from.y) * t,
          rot: Math.sin(t * Math.PI) * 0.14,
        });
      } else if (type === 'swap') {
        unitOverrides.set(ev.unitId, {
          x: ev.from.x + (ev.to.x - ev.from.x) * t,
          y: ev.from.y + (ev.to.y - ev.from.y) * t,
          jumpY: Math.sin(t * Math.PI) * 14,
        });
        unitOverrides.set(ev.targetId, {
          x: ev.to.x + (ev.from.x - ev.to.x) * t,
          y: ev.to.y + (ev.from.y - ev.to.y) * t,
          jumpY: Math.sin(t * Math.PI) * 14,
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
      } else if (type === 'bridgeCollapse') {
        const key = `${ev.at.x},${ev.at.y}`;
        tileOverrides.set(key, { type: 'bridgeCollapsing', cracked: true, collapseT: t });
        if (t >= 1) tileOverrides.delete(key);
      } else if (type === 'hit' && ev.e === 'hit') {
        const stag = Math.sin(t * Math.PI) * (ev.amount > 0 ? 5 : 2);
        unitOverrides.set(ev.targetId, { flash: t < 0.7, offsetX: stag, rot: 0.08 * Math.sin(t * Math.PI) });
      } else if (type === 'fall') {
        pendingFallUnits.set(ev.unitId, ev.at);
        unitOverrides.set(ev.unitId, {
          showDead: true,
          x: ev.at.x,
          y: ev.at.y,
          scale: Math.max(0.28, 1 - t * 0.72),
          alpha: Math.max(0, 1 - t * 0.92),
          jumpY: -t * 34,
          rot: t * 0.85,
        });
        if (t >= 1) pendingFallUnits.delete(ev.unitId);
      }

      if (t >= 1) {
        current = null;
      }
    }

    return {
      units: unitOverrides,
      tiles: tileOverrides,
      activeBeams,
      activeArcs,
      activeRings,
      strikeArcs,
      mirrorEffects,
      popups,
      banner,
      eyeFlash,
    };
  }

  function drawPopupsAndBanner(ctx, viewW, viewH, isBoss = false) {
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

    ctx.font = '800 12px system-ui, -apple-system, sans-serif';
    const prioritized = [...tags]
      .sort((a, b) => (b.priority - a.priority) || (b.life - a.life))
      .slice(0, 4);
    const placedTags = [];
    const tagRowH = 22;
    for (const tg of prioritized) {
      const tw = ctx.measureText(tg.text).width + 14;
      let drawY = tg.y;
      for (let step = 0; step < 3; step++) {
        const overlaps = placedTags.some(
          (p) => Math.abs(tg.x - p.x) < (tw + p.w) * 0.5 + 4 && Math.abs(drawY - p.y) < tagRowH,
        );
        if (!overlaps) break;
        drawY -= tagRowH;
      }
      placedTags.push({ x: tg.x, y: drawY, w: tw, tg });
    }

    for (const item of placedTags) {
      const { tg, y: drawY, w: tw } = item;
      ctx.globalAlpha = Math.min(1, tg.life / 260);
      ctx.fillStyle = 'rgba(30, 19, 13, 0.9)';
      ctx.strokeStyle = tg.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(tg.x - tw / 2, drawY - 10, tw, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = tg.color;
      ctx.textBaseline = 'middle';
      ctx.fillText(tg.text, tg.x, drawY + 0.5);
    }

    // Place sleek heraldic banner outside Aurex's head/eye area on boss scenes
    if (banner) {
      ctx.globalAlpha = Math.min(1, banner.life / 280);
      ctx.font = isBoss
        ? "700 22px Georgia, 'Times New Roman', serif"
        : "700 26px Georgia, 'Times New Roman', serif";
      const tw = ctx.measureText(banner.text).width + 40;
      const bx = isBoss ? Math.max(24 + tw / 2, 185) : (viewW - 320) / 2;
      const by = isBoss ? 92 : 90;
      ctx.fillStyle = 'rgba(34, 21, 13, 0.90)';
      ctx.strokeStyle = PALETTE.uiBorder;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx - tw / 2, by - 21, tw, 40, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.beamHalo;
      ctx.textBaseline = 'middle';
      ctx.fillText(banner.text, bx, by);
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
