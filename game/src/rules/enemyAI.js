/**
 * Deterministic one-ply enemy AI scorer per GAME_DESIGN §7.
 * All moves come from reachableTiles(); tie-break: score, lower y, lower x, N/E/S/W.
 */

import {
  DIRS,
  DIR_ORDER,
  inBounds,
  manhattan,
  neighbors,
  structureAt,
  tileAt,
  unitAt,
} from './battlefield.js';
import { keyOf, reachableTiles } from './pathfinding.js';
import { CHOIR_DEFS } from './unitRoster.js';
import { traceBeam } from './beamTracer.js';
import { computeAttackDamage } from './unitAbilities.js';
import { resolveQueuedIntents } from './enemyIntent.js';
import { planBossTurn } from './bossAurex.js';

function collectQueuedBeamTiles(state) {
  const tiles = new Set();
  const addSegments = (origin, dir, damage, ownerId) => {
    const res = traceBeam(state, origin, dir, damage, ownerId, { apply: false });
    for (const ev of res.events) {
      if (ev.e !== 'beamSegment') continue;
      const { dx, dy } = DIRS[ev.dir];
      let cx = ev.from.x;
      let cy = ev.from.y;
      while (cx !== ev.to.x || cy !== ev.to.y) {
        cx += dx;
        cy += dy;
        tiles.add(keyOf(cx, cy));
      }
    }
  };

  for (const s of state.structures) {
    if (s.hp > 0 && s.kind === 'pylon') {
      addSegments({ x: s.x, y: s.y }, s.dir || 'S', 3, s.id);
    }
  }
  for (const intent of state.intents) {
    if (intent.kind !== 'beam' && intent.kind !== 'pylonBeam' && intent.kind !== 'gaze') continue;
    const owner =
      state.units.find((u) => u.id === intent.ownerId && u.hp > 0 && u.alive !== false) ||
      state.structures.find((s) => s.id === intent.ownerId && s.hp > 0);
    if (!owner) continue;
    const origin = intent.kind === 'gaze' ? { x: intent.column, y: 0 } : { x: owner.x, y: owner.y };
    const dir = intent.kind === 'gaze' ? 'S' : intent.dir;
    addSegments(origin, dir, intent.damage, owner.id);
  }
  return tiles;
}

function isAdjacentToChasm(board, x, y) {
  for (const n of neighbors(board, x, y)) {
    if (tileAt(board, n.x, n.y).t === 'chasm') return true;
  }
  return false;
}

function hasNearbyPusher(state, x, y) {
  for (const u of state.units) {
    if (u.hp > 0 && u.alive !== false && u.side === 'squad') {
      if ((u.kind === 'shieldwright' || u.kind === 'hooklancer') && manhattan(u, { x, y }) <= 5) {
        return true;
      }
    }
  }
  return false;
}

function destinationPenalty(state, dest, beamTiles, isCaptain) {
  let pen = -0.1 * dest.cost;
  if (beamTiles.has(keyOf(dest.x, dest.y))) pen -= 5;
  if (isAdjacentToChasm(state.board, dest.x, dest.y)) {
    if (isCaptain) pen -= 50;
    else if (hasNearbyPusher(state, dest.x, dest.y)) pen -= 2;
  }
  return pen;
}

function dijkstraDistFromTargets(state, targets, flying) {
  const dist = new Map();
  const queue = [];
  for (const t of targets) {
    for (const n of neighbors(state.board, t.x, t.y)) {
      const tile = tileAt(state.board, n.x, n.y);
      if (!flying && (tile.t === 'chasm' || tile.t === 'pillar' || tile.t === 'mirror' || tile.t === 'prism' || tile.t === 'coil' || tile.t === 'colossus' || tile.t === 'eye')) continue;
      if (flying && (tile.t === 'pillar' || tile.t === 'mirror' || tile.t === 'prism' || tile.t === 'coil' || tile.t === 'colossus' || tile.t === 'eye')) continue;
      const k = keyOf(n.x, n.y);
      if (!dist.has(k)) {
        dist.set(k, 1);
        queue.push({ x: n.x, y: n.y, d: 1 });
      }
    }
  }

  while (queue.length > 0) {
    queue.sort((a, b) => a.d - b.d || a.y - b.y || a.x - b.x);
    const cur = queue.shift();
    for (const n of neighbors(state.board, cur.x, cur.y)) {
      const tile = tileAt(state.board, n.x, n.y);
      if (!flying && (tile.t === 'chasm' || tile.t === 'pillar' || tile.t === 'mirror' || tile.t === 'prism' || tile.t === 'coil' || tile.t === 'colossus' || tile.t === 'eye')) continue;
      if (flying && (tile.t === 'pillar' || tile.t === 'mirror' || tile.t === 'prism' || tile.t === 'coil' || tile.t === 'colossus' || tile.t === 'eye')) continue;
      if (structureAt(state, n.x, n.y)) continue;
      const nd = cur.d + 1;
      const k = keyOf(n.x, n.y);
      if (!dist.has(k) || nd < dist.get(k)) {
        dist.set(k, nd);
        queue.push({ x: n.x, y: n.y, d: nd });
      }
    }
  }
  return dist;
}

function compareCandidates(a, b) {
  const sa = Math.round(a.score * 1000);
  const sb = Math.round(b.score * 1000);
  if (sb !== sa) return sb - sa;
  if (a.dest.y !== b.dest.y) return a.dest.y - b.dest.y;
  if (a.dest.x !== b.dest.x) return a.dest.x - b.dest.x;
  return DIR_ORDER.indexOf(a.dir) - DIR_ORDER.indexOf(b.dir);
}

function scoreMeleeTarget(target, damage, archetype, attackerTile, targetTile) {
  if (!target) return 0;
  const isRelay = target.kind === 'relay';
  const isSquad = target.side === 'squad';
  if (!isRelay && !isSquad) return 0;

  const { amount } = computeAttackDamage(attackerTile, target, damage, targetTile);
  if (amount <= 0) return 0;

  const wouldKill = amount >= target.hp;
  if (archetype === 'objectiveHunter') {
    if (isRelay) return 12 + (wouldKill ? 8 : 0);
    // Else rusher weights
  }
  let s = 10 + (wouldKill ? 8 : 0);
  if (target.kind === 'sunseer' || target.kind === 'glasswright') s += 2;
  return s;
}

function pickBestMoveAndIntent(state, enemy, beamTiles) {
  const def = CHOIR_DEFS[enemy.kind];
  const reachable = [...reachableTiles(state, enemy).values()];
  const isCaptain = def.archetype === 'captain';
  const origX = enemy.x;
  const origY = enemy.y;

  const livingSquad = state.units.filter((u) => u.hp > 0 && u.alive !== false && u.side === 'squad');
  const livingRelays = state.structures.filter((s) => s.hp > 0 && s.kind === 'relay');
  const livingSentinels = state.units.filter(
    (u) => u.hp > 0 && u.alive !== false && u.kind === 'lensSentinel' && u.id !== enemy.id,
  );

  let best = null;
  let bestHitScore = 0;

  // Exclude targets already killed by earlier queued intents so ranged enemies don't shoot through allies at corpses.
  let alreadyDead = new Set();
  if (def.archetype === 'ranged' && state.intents.length > 0) {
    const sim = structuredClone(state);
    const evs = [];
    resolveQueuedIntents(sim, evs);
    for (const ev of evs) {
      if (ev.e === 'death') alreadyDead.add(ev.unitId);
    }
  }

  for (const dest of reachable) {
    const basePen = destinationPenalty(state, dest, beamTiles, isCaptain);
    let bodyguardBonus = 0;
    if (def.archetype === 'bodyguard' || def.archetype === 'captain') {
      if (livingSentinels.some((sen) => manhattan(dest, sen) === 1)) {
        bodyguardBonus = 3;
      }
    }

    if (def.archetype === 'ranged') {
      const adjSquadPenalty = livingSquad.some((sq) => manhattan(dest, sq) === 1) ? -3 : 0;
      enemy.x = dest.x;
      enemy.y = dest.y;
      try {
        for (const dir of DIR_ORDER) {
          const res = traceBeam(state, { x: dest.x, y: dest.y }, dir, def.intentDamage, enemy.id, {
            apply: false,
          });
          let hitScore = 0;
          for (const h of res.hits) {
            if (alreadyDead.has(h.targetId)) continue;
            if (h.side === 'squad') hitScore += 6;
            else if (h.kind === 'relay') hitScore += 7;
            else if (h.side === 'choir') hitScore -= 4;
          }
          if (hitScore > 0) {
            const candidate = {
              dest,
              dir,
              hitScore,
              score: hitScore + basePen + adjSquadPenalty,
            };
            if (!best || compareCandidates(candidate, best) < 0) {
              best = candidate;
              bestHitScore = hitScore;
            }
          }
        }
      } finally {
        enemy.x = origX;
        enemy.y = origY;
      }
    } else {
      const attackerTile = !enemy.flying ? tileAt(state.board, dest.x, dest.y) : null;
      for (const dir of DIR_ORDER) {
        const { dx, dy } = DIRS[dir];
        const tx = dest.x + dx;
        const ty = dest.y + dy;
        if (!inBounds(state.board, tx, ty)) continue;
        const tUnit = unitAt(state, tx, ty);
        const tStruct = structureAt(state, tx, ty);
        const target = tUnit && tUnit.id !== enemy.id ? tUnit : tStruct;
        const targetTile = tileAt(state.board, tx, ty);
        const hitScore = scoreMeleeTarget(
          target,
          def.intentDamage,
          def.archetype,
          attackerTile,
          targetTile,
        );
        if (hitScore > 0) {
          const candidate = {
            dest,
            dir,
            hitScore,
            score: hitScore + basePen + bodyguardBonus,
          };
          if (!best || compareCandidates(candidate, best) < 0) {
            best = candidate;
            bestHitScore = hitScore;
          }
        }
      }
    }
  }

  // Fallback: no target in attack reach -> move toward nearest squad unit (Moth: nearest relay).
  if (!best || bestHitScore <= 0) {
    const seekTargets =
      def.archetype === 'objectiveHunter' && livingRelays.length > 0 ? livingRelays : livingSquad;
    const distMap = dijkstraDistFromTargets(state, seekTargets, enemy.flying);
    let bestApproach = null;

    for (const dest of reachable) {
      const basePen = destinationPenalty(state, dest, beamTiles, isCaptain);
      const d = distMap.get(keyOf(dest.x, dest.y)) ?? 99;
      const adjSquadPenalty =
        def.archetype === 'ranged' && livingSquad.some((sq) => manhattan(dest, sq) === 1) ? -3 : 0;

      // Pick legal direction pointing roughly toward nearest target (within bounds).
      let chosenDir = DIR_ORDER[0];
      let bestTargetDist = Infinity;
      for (const dir of DIR_ORDER) {
        const { dx, dy } = DIRS[dir];
        const tx = dest.x + dx;
        const ty = dest.y + dy;
        if (!inBounds(state.board, tx, ty)) continue;
        let minT = Infinity;
        for (const st of seekTargets) {
          minT = Math.min(minT, manhattan({ x: tx, y: ty }, st));
        }
        if (minT < bestTargetDist) {
          bestTargetDist = minT;
          chosenDir = dir;
        }
      }

      const candidate = {
        dest,
        dir: chosenDir,
        score: -d * 2 + basePen + adjSquadPenalty,
      };
      if (!bestApproach || compareCandidates(candidate, bestApproach) < 0) {
        bestApproach = candidate;
      }
    }

    if (bestApproach) {
      const dest = bestApproach.dest;
      if (def.archetype === 'ranged') {
        enemy.x = dest.x;
        enemy.y = dest.y;
        let bestDir = null;
        try {
          for (const dir of DIR_ORDER) {
            const res = traceBeam(state, { x: dest.x, y: dest.y }, dir, def.intentDamage, enemy.id, {
              apply: false,
            });
            let net = 0;
            let choirHits = 0;
            for (const h of res.hits) {
              if (alreadyDead.has(h.targetId)) continue;
              if (h.side === 'squad') net += 6;
              else if (h.kind === 'relay') net += 7;
              else if (h.side === 'choir') {
                net -= 4;
                choirHits += 1;
              }
            }
            const safeNoChoir = choirHits === 0 ? 1 : 0;
            const totalHits = res.hits.length;
            const cand = { dir, net, safeNoChoir, totalHits };
            if (
              !bestDir ||
              (cand.net > 0 || bestDir.net > 0
                ? cand.net > bestDir.net
                : cand.safeNoChoir !== bestDir.safeNoChoir
                  ? cand.safeNoChoir > bestDir.safeNoChoir
                  : cand.safeNoChoir === 1
                    ? cand.totalHits < bestDir.totalHits
                    : cand.net > bestDir.net)
            ) {
              bestDir = cand;
            }
          }
        } finally {
          enemy.x = origX;
          enemy.y = origY;
        }
        if (bestDir) bestApproach.dir = bestDir.dir;
      } else {
        // Melee fallback: never aim into a Choir unit or Choir structure; prefer dir toward nearest target.
        let safeDir = null;
        let bestTargetDist = Infinity;
        for (const dir of DIR_ORDER) {
          const { dx, dy } = DIRS[dir];
          const tx = dest.x + dx;
          const ty = dest.y + dy;
          if (!inBounds(state.board, tx, ty)) continue;
          const adjUnit = unitAt(state, tx, ty);
          const adjStruct = structureAt(state, tx, ty);
          if (adjUnit && adjUnit.id !== enemy.id && adjUnit.side === 'choir') continue;
          if (adjStruct && (adjStruct.kind === 'pylon' || adjStruct.kind === 'hand' || adjStruct.kind === 'eye')) continue;
          let minT = Infinity;
          for (const st of seekTargets) {
            minT = Math.min(minT, manhattan({ x: tx, y: ty }, st));
          }
          if (minT < bestTargetDist) {
            bestTargetDist = minT;
            safeDir = dir;
          }
        }
        if (safeDir) bestApproach.dir = safeDir;
      }
    }
    best = bestApproach;
  }

  if (!best) {
    return {
      dest: { x: enemy.x, y: enemy.y, cost: 0, path: [{ x: enemy.x, y: enemy.y }] },
      dir: 'S',
    };
  }
  return best;
}

/**
 * Plans moves and intents for all living Choir enemies, then queues Pylon beams.
 * @param {any} state
 * @param {any[]} [events]
 */
export function planEnemyTurn(state, events = []) {
  state.intents = [];
  let nextOrder = 1;

  let beamTiles = collectQueuedBeamTiles(state);

  for (const unit of state.units) {
    if (unit.side !== 'choir' || unit.hp <= 0 || unit.alive === false) continue;
    const def = CHOIR_DEFS[unit.kind];
    if (!def) continue;

    const choice = pickBestMoveAndIntent(state, unit, beamTiles);
    if (choice.dest.x !== unit.x || choice.dest.y !== unit.y) {
      unit.x = choice.dest.x;
      unit.y = choice.dest.y;
      events.push({ e: 'move', unitId: unit.id, path: choice.dest.path });
    }
    unit.facing = choice.dir;

    let intent;
    if (def.intentKind === 'beam') {
      intent = {
        ownerId: unit.id,
        order: nextOrder++,
        kind: 'beam',
        dir: choice.dir,
        damage: def.intentDamage,
      };
    } else {
      const { dx, dy } = DIRS[choice.dir];
      intent = {
        ownerId: unit.id,
        order: nextOrder++,
        kind: def.intentKind,
        rel: { dx, dy },
        damage: def.intentDamage,
      };
    }
    state.intents.push(intent);

    // Recompute beam tiles after each beam intent so later enemies avoid lines just queued.
    if (intent.kind === 'beam') {
      beamTiles = collectQueuedBeamTiles(state);
    }
  }

  // Queue Pylons
  for (const s of state.structures) {
    if (s.hp <= 0 || s.kind !== 'pylon') continue;
    state.intents.push({
      ownerId: s.id,
      order: nextOrder++,
      kind: 'pylonBeam',
      dir: s.dir || 'S',
      damage: 3,
    });
  }

  // Queue Boss Aurex (Hands + Eye Gaze)
  if (state.boss) {
    nextOrder = planBossTurn(state, nextOrder);
  }

  return state.intents;
}
