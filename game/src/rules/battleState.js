/**
 * Authoritative battle state creation, deterministic cloning, and single-entry action resolution.
 */

import { dirFromDelta, parseAsciiBoard } from './battlefield.js';
import { pathTo, reachableTiles } from './pathfinding.js';
import { SQUAD_DEFS, createStructure, createUnit } from './unitRoster.js';
import { ABILITIES, isValidAbilityTarget } from './unitAbilities.js';
import { planEnemyTurn } from './enemyAI.js';
import { checkObjectives } from './missionObjectives.js';
import { runEnemyPhase } from './turnOrder.js';
import { syncBossPhases } from './bossAurex.js';

/**
 * Deterministic deep clone for plain JSON-serializable BattleState objects.
 * @param {any} state
 */
export function cloneState(state) {
  return structuredClone(state);
}

/**
 * Creates a fresh BattleState from a mission definition and active upgrade ids.
 * Runs the initial enemy plan step when mission has an objective and no preset intents.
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
    name: mission.name ?? null,
    palette: mission.palette ?? null,
    objective: mission.objective ?? null,
    objectiveText: mission.objectiveText ?? null,
    turn: mission.turn ?? 1,
    maxTurn: mission.maxTurn ?? null,
    phase: mission.phase ?? 'player',
    upgrades: sortedUpgrades,
    board,
    units,
    structures: [...parsedStructures, ...extraStructures],
    intents: cloneState(mission.intents || []),
    spawns: cloneState(mission.spawns || []),
    spawnWaves: mission.spawnWaves ? cloneState(mission.spawnWaves) : null,
    log: [],
  };

  if (mission.boss) {
    state.boss = cloneState(mission.boss);
  }

  const shouldPlan = mission.planOnInit ?? (Boolean(mission.objective) && !mission.intents);
  if (shouldPlan) {
    planEnemyTurn(state);
    if (Array.isArray(state.spawnWaves)) {
      const wave = state.spawnWaves.find((w) => w.turn === state.turn);
      if (wave) state.spawns = wave.spawns.map((s) => ({ ...s }));
    }
  }

  return state;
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
    runEnemyPhase(next, events);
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

    const events = [{ e: 'move', unitId: unit.id, path }];
    syncBossPhases(next, events);
    checkObjectives(next, events);
    return { ok: true, state: next, events };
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
    syncBossPhases(next, events);
    checkObjectives(next, events);
    return { ok: true, state: next, events };
  }

  return { ok: false, reason: `Unknown action type: ${action.type}` };
}
