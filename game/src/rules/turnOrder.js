/**
 * Turn phase machine (player -> resolve -> spawn -> plan -> player)
 * and TURN ORDER strip data builder.
 */

import { resolveQueuedIntents, resolveSpawns } from './enemyIntent.js';
import { planEnemyTurn } from './enemyAI.js';
import { checkObjectives } from './missionObjectives.js';
import { syncBossPhases } from './bossAurex.js';

/**
 * Runs the full enemy phase per GAME_DESIGN §3:
 * 1. Resolve queued intents in order
 * 2. Resolve reinforcement spawns
 * 3. Advance turn and check objectives
 * 4. Plan next enemy moves + intents and reset squad for player phase
 * @param {any} state
 * @param {any[]} [events]
 */
export function runEnemyPhase(state, events = []) {
  state.phase = 'enemy';

  resolveQueuedIntents(state, events);
  syncBossPhases(state, events);
  let obj = checkObjectives(state, events);
  if (obj.status !== 'ongoing') return state;

  resolveSpawns(state, events);
  syncBossPhases(state, events);
  obj = checkObjectives(state, events);
  if (obj.status !== 'ongoing') return state;

  state.turn += 1;
  obj = checkObjectives(state, events);
  if (obj.status !== 'ongoing') return state;

  planEnemyTurn(state, events);
  if (Array.isArray(state.spawnWaves)) {
    const wave = state.spawnWaves.find((w) => w.turn === state.turn);
    if (wave) state.spawns = wave.spawns.map((s) => ({ ...s }));
  }

  for (const u of state.units) {
    if (u.side === 'squad') {
      u.moved = false;
      u.acted = false;
      u.bulwark = false;
      delete u.movedFrom;
    }
  }
  state.phase = 'player';
  return state;
}

/**
 * Builds structured TURN ORDER strip data for the top HUD bar.
 * @param {any} state
 */
export function getTurnOrderData(state) {
  const squad = state.units
    .filter((u) => u.side === 'squad')
    .map((u) => ({
      id: u.id,
      name: u.name,
      kind: u.kind,
      hp: u.hp,
      maxHp: u.maxHp,
      alive: u.hp > 0 && u.alive !== false,
      moved: Boolean(u.moved),
      acted: Boolean(u.acted),
      bulwark: Boolean(u.bulwark),
    }));

  const intents = [...state.intents]
    .sort((a, b) => a.order - b.order || String(a.ownerId).localeCompare(String(b.ownerId)))
    .map((intent) => {
      const owner =
        state.units.find((u) => u.id === intent.ownerId) ||
        state.structures.find((s) => s.id === intent.ownerId);
      return {
        order: intent.order,
        ownerId: intent.ownerId,
        ownerName: owner?.name ?? intent.ownerId,
        ownerKind: owner?.kind ?? intent.kind,
        kind: intent.kind,
        damage: intent.damage,
        dir: intent.dir ?? null,
        column: intent.column ?? null,
        active: Boolean(owner && owner.hp > 0 && (owner.alive === undefined || owner.alive)),
      };
    });

  const eye = state.structures.find((s) => s.kind === 'eye');
  const boss = state.boss || eye
    ? {
        id: 'aurex',
        name: 'AUREX',
        hp: eye?.hp ?? 0,
        maxHp: eye?.maxHp ?? 12,
        phase: state.boss?.phase ?? 1,
        gazeCharge: state.boss?.gazeCharge ?? 0,
        gazeLabel:
          (state.boss?.phase ?? 1) === 1
            ? `GAZE ${state.boss?.gazeCharge ?? 0}/2`
            : (state.boss?.phase ?? 1) === 2
              ? 'GAZE READY'
              : 'GAZE ×2',
      }
    : null;

  return {
    turn: state.turn,
    maxTurn: state.maxTurn ?? null,
    turnLabel: state.maxTurn ? `TURN ${state.turn}/${state.maxTurn}` : `TURN ${state.turn}`,
    phase: state.phase,
    squad,
    intents,
    boss,
  };
}
