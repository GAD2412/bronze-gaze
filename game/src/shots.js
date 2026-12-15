/**
 * Authentic screenshot scene staging via ?shot=<id>&t=<ms>.
 * Replays real player Actions through applyAction; never hand-writes BattleState.
 */

import { applyAction, createBattle } from './rules/battleState.js';
import { getMission } from './campaign/missionMaps.js';

/**
 * Runs a real action trace and returns initial state + UI selection/hover + optional queued events to advance to tMs.
 */
export function buildShotScene(shotId) {
  let state = createBattle(getMission('m1'));

  if (shotId === 'm3_beam') {
    // Tamsin moves clear and flips (1,5) to '/'; Pell shoots North into '/' so beam bends East across row 5!
    let r = applyAction(state, { type: 'move', unitId: 'tamsin', to: { x: 0, y: 6 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'ability', unitId: 'tamsin', ability: 'turnGlass', target: { x: 1, y: 5 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'move', unitId: 'pell', to: { x: 1, y: 7 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 1, y: 6 } });
    return {
      state,
      events: r.ok ? r.events : [],
      selectedUnitId: 'ysolde',
      activeAbilityId: null,
      hoverTile: null,
    };
  }

  // Default M3 vertical slice view: Tamsin flips mirror, Oduya moves to (7,5) and selects Hook hovering e2 at (5,5)
  let r = applyAction(state, { type: 'ability', unitId: 'tamsin', ability: 'turnGlass', target: { x: 1, y: 5 } });
  if (r.ok) state = r.state;
  r = applyAction(state, { type: 'move', unitId: 'oduya', to: { x: 7, y: 5 } });
  if (r.ok) state = r.state;

  return {
    state,
    events: [],
    selectedUnitId: 'oduya',
    activeAbilityId: 'hook',
    hoverTile: { x: 5, y: 5 },
  };
}
