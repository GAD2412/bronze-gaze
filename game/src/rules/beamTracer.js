/**
 * Deterministic light-beam resolution: reflections, prisms, Bulwark reversal,
 * coil chains, bridge collapses, and Colossus Eye hits.
 */

import {
  DIRS,
  createTile,
  inBounds,
  neighbors,
  oppositeDir,
  setTile,
  structureAt,
  tileAt,
  unitAt,
} from './battlefield.js';
import { keyOf } from './pathfinding.js';

const MAX_BEAM_STEPS = 80;

const MIRROR_TURN = Object.freeze({
  '/': Object.freeze({ E: 'N', N: 'E', W: 'S', S: 'W' }),
  '\\': Object.freeze({ E: 'S', S: 'E', W: 'N', N: 'W' }),
});

/**
 * Traces a beam from origin in dir, resolving reflections, splits, Bulwark, coils, and bridge collapses.
 * Deaths and bridge collapses apply after the entire trace finishes.
 *
 * @param {any} state
 * @param {{ x: number, y: number }} origin
 * @param {'N'|'E'|'S'|'W'} dir
 * @param {number} damage
 * @param {string} sourceId
 * @param {{ apply?: boolean, hurtAllies?: boolean }} [options]
 */
export function traceBeam(state, origin, dir, damage, sourceId, options = {}) {
  const apply = options.apply !== false;
  const hurtAllies = options.hurtAllies !== false;

  const events = [];
  const hits = [];
  const eyeHits = [];
  const visited = new Set();
  const dischargedCoils = new Set();
  const markedBridges = new Map();

  const simHp = new Map();
  const livingUnitsBefore = new Set();
  const livingStructsBefore = new Set();

  for (const u of state.units) {
    if (u.hp > 0 && u.alive !== false) {
      simHp.set(u.id, u.hp);
      livingUnitsBefore.add(u.id);
    }
  }
  for (const s of state.structures) {
    if (s.hp > 0) {
      simHp.set(s.id, s.hp);
      livingStructsBefore.add(s.id);
    }
  }

  function recordHit(target, amount, reasons) {
    const prev = simHp.get(target.id) ?? 0;
    const hpAfter = Math.max(0, prev - amount);
    simHp.set(target.id, hpAfter);
    const hitEvent = {
      e: 'hit',
      targetId: target.id,
      amount,
      hpAfter,
      reasons,
    };
    events.push(hitEvent);
    hits.push({
      targetId: target.id,
      kind: target.kind,
      side: target.side ?? 'structure',
      amount,
      hpAfter,
      reasons,
    });
  }

  function dischargeCoilChain(startX, startY) {
    const startKey = keyOf(startX, startY);
    if (dischargedCoils.has(startKey)) return;
    dischargedCoils.add(startKey);

    const cQueue = [{ x: startX, y: startY, chainIndex: 0 }];
    while (cQueue.length > 0) {
      const cur = cQueue.shift();
      events.push({
        e: 'coilDischarge',
        at: { x: cur.x, y: cur.y },
        chainIndex: cur.chainIndex,
      });

      for (const n of neighbors(state.board, cur.x, cur.y)) {
        const nTile = tileAt(state.board, n.x, n.y);
        const nKey = keyOf(n.x, n.y);
        if (nTile?.t === 'coil' && !dischargedCoils.has(nKey)) {
          dischargedCoils.add(nKey);
          cQueue.push({ x: n.x, y: n.y, chainIndex: cur.chainIndex + 1 });
        }

        const u = unitAt(state, n.x, n.y);
        if (u) {
          recordHit(u, 2, ['Coil discharge 2 (ignores armor)']);
        }

        const s = structureAt(state, n.x, n.y);
        if (s) {
          if (s.kind === 'eye') {
            events.push({ e: 'eyeHit', targetId: s.id, amount: 2, at: { x: n.x, y: n.y } });
            eyeHits.push({ amount: 2, at: { x: n.x, y: n.y } });
          }
          recordHit(s, 2, ['Coil discharge 2']);
        }
      }
    }
  }

  const queue = [{ x: origin.x, y: origin.y, dir }];
  let totalSteps = 0;

  while (queue.length > 0 && totalSteps < MAX_BEAM_STEPS) {
    const branch = queue.shift();
    const { dx, dy } = DIRS[branch.dir];
    let cx = branch.x;
    let cy = branch.y;
    const segStart = { x: branch.x, y: branch.y };

    while (totalSteps < MAX_BEAM_STEPS) {
      const nx = cx + dx;
      const ny = cy + dy;

      if (!inBounds(state.board, nx, ny)) {
        if (cx !== segStart.x || cy !== segStart.y) {
          events.push({ e: 'beamSegment', from: segStart, to: { x: cx, y: cy }, dir: branch.dir, sourceId });
        }
        break;
      }

      const vKey = `${nx},${ny},${branch.dir}`;
      if (visited.has(vKey)) {
        if (cx !== segStart.x || cy !== segStart.y) {
          events.push({ e: 'beamSegment', from: segStart, to: { x: cx, y: cy }, dir: branch.dir, sourceId });
        }
        break;
      }
      visited.add(vKey);
      totalSteps += 1;
      cx = nx;
      cy = ny;

      const tile = tileAt(state.board, nx, ny);
      const u = unitAt(state, nx, ny);
      if (u) {
        if (u.kind === 'shieldwright' && u.bulwark) {
          if (tile.t === 'bridge') markedBridges.set(keyOf(nx, ny), { x: nx, y: ny });
          const outDir = oppositeDir(branch.dir);
          events.push({ e: 'beamSegment', from: segStart, to: { x: nx, y: ny }, dir: branch.dir, sourceId });
          events.push({ e: 'reflect', at: { x: nx, y: ny }, inDir: branch.dir, outDir, bulwark: true });
          queue.push({ x: nx, y: ny, dir: outDir });
          break;
        }
        if (hurtAllies || u.side !== 'squad') {
          recordHit(u, damage, ['Beam (ignores armor)']);
        }
        if (tile.t === 'bridge') {
          markedBridges.set(keyOf(nx, ny), { x: nx, y: ny });
        }
        if (totalSteps >= MAX_BEAM_STEPS) {
          events.push({ e: 'beamSegment', from: segStart, to: { x: nx, y: ny }, dir: branch.dir, sourceId });
          break;
        }
        continue;
      }

      const s = structureAt(state, nx, ny);
      if (s) {
        events.push({ e: 'beamSegment', from: segStart, to: { x: nx, y: ny }, dir: branch.dir, sourceId });
        if (s.kind === 'eye') {
          if (branch.dir === 'N') {
            events.push({ e: 'eyeHit', targetId: s.id, amount: damage, at: { x: nx, y: ny } });
            eyeHits.push({ amount: damage, at: { x: nx, y: ny } });
            recordHit(s, damage, ['Reflected Gaze']);
          }
        } else {
          recordHit(s, damage, ['Beam']);
        }
        break;
      }

      if (tile.t === 'pillar' || tile.t === 'colossus' || tile.t === 'eye') {
        events.push({ e: 'beamSegment', from: segStart, to: { x: nx, y: ny }, dir: branch.dir, sourceId });
        events.push({
          e: 'beamBlocked',
          at: { x: nx, y: ny },
          reason: tile.t === 'pillar' ? 'BLOCKED BY PILLAR' : 'BLOCKED',
        });
        break;
      }

      if (tile.t === 'mirror') {
        const outDir = MIRROR_TURN[tile.orient][branch.dir];
        events.push({ e: 'beamSegment', from: segStart, to: { x: nx, y: ny }, dir: branch.dir, sourceId });
        events.push({ e: 'reflect', at: { x: nx, y: ny }, inDir: branch.dir, outDir, orient: tile.orient });
        queue.push({ x: nx, y: ny, dir: outDir });
        break;
      }

      if (tile.t === 'prism') {
        const outDirs = branch.dir === 'E' || branch.dir === 'W' ? ['N', 'S'] : ['E', 'W'];
        events.push({ e: 'beamSegment', from: segStart, to: { x: nx, y: ny }, dir: branch.dir, sourceId });
        events.push({ e: 'split', at: { x: nx, y: ny }, inDir: branch.dir, outDirs });
        for (const od of outDirs) {
          queue.push({ x: nx, y: ny, dir: od });
        }
        break;
      }

      if (tile.t === 'coil') {
        events.push({ e: 'beamSegment', from: segStart, to: { x: nx, y: ny }, dir: branch.dir, sourceId });
        dischargeCoilChain(nx, ny);
        break;
      }

      if (tile.t === 'bridge') {
        markedBridges.set(keyOf(nx, ny), { x: nx, y: ny });
      }

      if (totalSteps >= MAX_BEAM_STEPS) {
        events.push({ e: 'beamSegment', from: segStart, to: { x: nx, y: ny }, dir: branch.dir, sourceId });
        break;
      }
    }
  }

  // Apply deaths after the whole trace finishes.
  for (const u of state.units) {
    if (!livingUnitsBefore.has(u.id)) continue;
    const hp = simHp.get(u.id);
    if (apply) u.hp = hp;
    if (hp <= 0) {
      if (apply) u.alive = false;
      events.push({ e: 'death', unitId: u.id });
    }
  }
  for (const s of state.structures) {
    if (!livingStructsBefore.has(s.id)) continue;
    const hp = simHp.get(s.id);
    if (apply) s.hp = hp;
    if (hp <= 0) {
      events.push({ e: 'death', unitId: s.id, structureKind: s.kind });
    }
  }

  // Collapse marked bridges after all branches & coils finish.
  for (const pos of markedBridges.values()) {
    if (apply) setTile(state.board, pos.x, pos.y, createTile('chasm'));
    events.push({ e: 'bridgeCollapse', at: { x: pos.x, y: pos.y } });

    for (const u of state.units) {
      if (!livingUnitsBefore.has(u.id)) continue;
      const curHp = simHp.get(u.id);
      if (curHp <= 0) continue;
      if (u.x === pos.x && u.y === pos.y && !u.flying && u.side !== 'boss') {
        if (apply) {
          u.hp = 0;
          u.alive = false;
        }
        simHp.set(u.id, 0);
        events.push({ e: 'fall', unitId: u.id, at: { x: pos.x, y: pos.y } });
        events.push({ e: 'death', unitId: u.id });
      }
    }
  }

  return {
    events,
    hits,
    eyeHits,
    collapsedBridges: [...markedBridges.values()],
    dischargedCoilsCount: dischargedCoils.size,
  };
}
