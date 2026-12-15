/**
 * Shared test helpers for constructing minimal ASCII battles.
 */

import { createBattle } from '../game/src/rules/battleState.js';

/**
 * Builds a BattleState from ASCII rows, unit specs, and optional mission overrides.
 * @param {string[]} ascii
 * @param {any[]} [units]
 * @param {any} [opts]
 */
export function boardFrom(ascii, units = [], opts = {}) {
  return createBattle(
    {
      id: opts.id ?? 'test',
      ascii,
      meta: opts.meta || {},
      units,
      structures: opts.structures || [],
      intents: opts.intents || [],
      spawns: opts.spawns || [],
      boss: opts.boss,
    },
    opts.upgrades || [],
  );
}
