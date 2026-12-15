/**
 * Authoritative battle state creation, deterministic cloning, and single-entry action resolution.
 */

import {
  dirFromDelta,
  inBounds,
  parseAsciiBoard,
  structureAt,
  tileAt,
  unitAt,
} from './battlefield.js';
import { pathTo, reachableTiles } from './pathfinding.js';
import { SQUAD_DEFS, createStructure, createUnit } from './unitRoster.js';
import { ABILITIES, computeAttackDamage, isValidAbilityTarget } from './unitAbilities.js';
import { pushUnit } from './displacement.js';
import { traceBeam } from './beamTracer.js';

/**
 * Deterministic deep clone for plain JSON-serializable BattleState objects.
 * @param {any} state
 */
export function cloneState(state) {
  return structuredClone(state);
}

/**
 * Creates a fresh BattleState from a mission definition and active upgrade ids.
 * @param {any} mission
 * @param {string[]} [upgrades]
 */
export function createBattle(mission, upgrades = []) {
  const sortedUpgrades = [...upgrades].sort();
  let board;
  let parsedStructures = [];

  if (mission.board) {
    board = cloneState(mission.board);
  } else if (mission.ascii) {
    const parsed = parseAsciiBoard(mission.ascii, mission.meta || {});
    board = parsed.board;
    parsedStructures = parsed.structures;
  } else {
    throw new Error('Mission must provide ascii or board');
  }

  const units = (mission.units || []).map((u) =>
    createUnit(u.kind, { ...u, upgrades: sortedUpgrades }),
  );
  const extraStructures = (mission.structures || []).map((s) =>
    createStructure(s.kind, s),
  );

  const state = {
    missionId: mission.id ?? mission.missionId ?? 'custom',
    turn: mission.turn ?? 1,
    maxTurn: mission.maxTurn ?? null,
    phase: mission.phase ?? 'player',
    upgrades: sortedUpgrades,
    board,
    units,
    structures: [...parsedStructures, ...extraStructures],
    intents: cloneState(mission.intents || []),
    spawns: cloneState(mission.spawns || []),
    log: [],
  };

  if (mission.boss) {
    state.boss = cloneState(mission.boss);
  }

  return state;
}

/**
 * Resolves all queued enemy/pylon/boss intents in order on state (mutates state).
 * Shared by endTurn and combatForecast.previewIntents so preview == resolution.
 * @param {any} state
 * @param {any[]} [events]
 */
export function resolveQueuedIntents(state, events = []) {
  const ordered = [...state.intents].sort(
    (a, b) => a.order - b.order || String(a.ownerId).localeCompare(String(b.ownerId)),
  );

  for (const intent of ordered) {
    const unitOwner = state.units.find(
      (u) => u.id === intent.ownerId && u.hp > 0 && u.alive !== false,
    );
    const structOwner = state.structures.find(
      (s) => s.id === intent.ownerId && s.hp > 0,
    );
    const owner = unitOwner || structOwner;
    if (!owner) continue;

    if (intent.kind === 'bite' || intent.kind === 'toll' || intent.kind === 'spark') {
      const tx = owner.x + (intent.rel?.dx ?? 0);
      const ty = owner.y + (intent.rel?.dy ?? 0);
      if (inBounds(state.board, tx, ty)) {
        const targetUnit = unitAt(state, tx, ty);
        const targetStruct = structureAt(state, tx, ty);
        const target = targetUnit || targetStruct;
        if (target) {
          const attackerTile = unitOwner && !unitOwner.flying ? tileAt(state.board, owner.x, owner.y) : null;
          const targetTile = tileAt(state.board, tx, ty);
          const { amount, reasons } = computeAttackDamage(attackerTile, target, intent.damage, targetTile);
          target.hp = Math.max(0, target.hp - amount);
          events.push({
            e: 'hit',
            targetId: target.id,
            amount,
            hpAfter: target.hp,
            reasons,
            ownerId: intent.ownerId,
            order: intent.order,
          });
          if (target.hp <= 0) {
            if ('alive' in target) target.alive = false;
            events.push({
              e: 'death',
              unitId: target.id,
              ...(target.beamOnly !== undefined ? { structureKind: target.kind } : {}),
            });
          } else if (intent.kind === 'toll' && targetUnit) {
            const pushDir = dirFromDelta(intent.rel.dx, intent.rel.dy);
            if (pushDir) pushUnit(state, targetUnit, pushDir, 1, events);
          }
        }
      }
    } else if (intent.kind === 'beam' || intent.kind === 'pylonBeam' || intent.kind === 'gaze') {
      const origin =
        intent.kind === 'gaze'
          ? { x: intent.column, y: 0 }
          : { x: owner.x, y: owner.y };
      const dir = intent.kind === 'gaze' ? 'S' : intent.dir;
      const res = traceBeam(state, origin, dir, intent.damage, owner.id);
      for (const ev of res.events) {
        if (ev.e === 'hit' || ev.e === 'beamSegment') {
          events.push({ ...ev, ownerId: intent.ownerId, order: intent.order });
        } else {
          events.push(ev);
        }
      }
    } else if (intent.kind === 'slam') {
      for (const cell of intent.area || []) {
        if (!inBounds(state.board, cell.x, cell.y)) continue;
        const target = unitAt(state, cell.x, cell.y) || structureAt(state, cell.x, cell.y);
        if (!target) continue;
        const { amount, reasons } = computeAttackDamage(null, target, intent.damage, null);
        target.hp = Math.max(0, target.hp - amount);
        events.push({
          e: 'hit',
          targetId: target.id,
          amount,
          hpAfter: target.hp,
          reasons,
          ownerId: intent.ownerId,
          order: intent.order,
        });
        if (target.hp <= 0) {
          if ('alive' in target) target.alive = false;
          events.push({
            e: 'death',
            unitId: target.id,
            ...(target.beamOnly !== undefined ? { structureKind: target.kind } : {}),
          });
        }
      }
    }

    events.push({ e: 'intentResolved', ownerId: intent.ownerId, order: intent.order });
  }

  return events;
}

/**
 * Applies a player action to a cloned BattleState. Single rules authority.
 * @param {any} state
 * @param {any} action
 * @returns {{ ok: boolean, reason?: string, state?: any, events?: any[] }}
 */
export function applyAction(state, action) {
  if (!action || typeof action !== 'object') {
    return { ok: false, reason: 'Missing action' };
  }
  if (state.phase !== 'player') {
    return { ok: false, reason: `Cannot act during ${state.phase} phase` };
  }

  if (action.type === 'endTurn') {
    const next = cloneState(state);
    const events = [];
    resolveQueuedIntents(next, events);
    next.intents = [];
    next.turn += 1;
    for (const u of next.units) {
      if (u.side === 'squad') {
        u.moved = false;
        u.acted = false;
        u.bulwark = false;
        delete u.movedFrom;
      }
    }
    return { ok: true, state: next, events };
  }

  const next = cloneState(state);
  const unit = next.units.find((u) => u.id === action.unitId);
  if (!unit || unit.hp <= 0 || unit.alive === false) {
    return { ok: false, reason: 'Unit not alive' };
  }
  if (unit.side !== 'squad') {
    return { ok: false, reason: 'Not a squad unit' };
  }

  if (action.type === 'move') {
    if (unit.acted) return { ok: false, reason: 'Unit already acted' };
    if (unit.moved) return { ok: false, reason: 'Unit already moved' };
    if (!action.to) return { ok: false, reason: 'Missing destination' };
    if (action.to.x === unit.x && action.to.y === unit.y) {
      return { ok: false, reason: 'Already on tile' };
    }

    const reachable = reachableTiles(next, unit);
    const path = pathTo(reachable, action.to);
    if (!path) return { ok: false, reason: 'Tile not reachable' };

    unit.movedFrom = { x: unit.x, y: unit.y };
    unit.x = action.to.x;
    unit.y = action.to.y;
    unit.moved = true;
    const last = path[path.length - 1];
    const prev = path[path.length - 2];
    if (prev && last) {
      const f = dirFromDelta(last.x - prev.x, last.y - prev.y);
      if (f) unit.facing = f;
    }

    return {
      ok: true,
      state: next,
      events: [{ e: 'move', unitId: unit.id, path }],
    };
  }

  if (action.type === 'undoMove') {
    if (unit.acted) return { ok: false, reason: 'Cannot undo after acting' };
    if (!unit.moved || !unit.movedFrom) return { ok: false, reason: 'No move to undo' };

    unit.x = unit.movedFrom.x;
    unit.y = unit.movedFrom.y;
    unit.moved = false;
    delete unit.movedFrom;

    return {
      ok: true,
      state: next,
      events: [{ e: 'undoMove', unitId: unit.id, to: { x: unit.x, y: unit.y } }],
    };
  }

  if (action.type === 'ability') {
    if (unit.acted) return { ok: false, reason: 'Unit already acted' };
    const allowed = SQUAD_DEFS[unit.kind]?.abilities || [];
    if (!allowed.includes(action.ability)) {
      return { ok: false, reason: `Unit cannot use ${action.ability}` };
    }
    const ab = ABILITIES[action.ability];
    if (!ab) return { ok: false, reason: `Unknown ability ${action.ability}` };
    if (!action.target) return { ok: false, reason: 'Missing target' };
    if (!isValidAbilityTarget(next, unit, action.ability, action.target)) {
      return { ok: false, reason: ab.invalidReason(next, unit, action.target) };
    }

    const events = [];
    ab.execute(next, unit, action, events);
    unit.acted = true;
    delete unit.movedFrom;
    return { ok: true, state: next, events };
  }

  return { ok: false, reason: `Unknown action type: ${action.type}` };
}
