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

  if (shotId === 'cover' || shotId === 'm3_beam') {
    // Tamsin moves clear and flips (1,5) to '/'; Pell fires Sunshot North into '/' bending East across row 5 to hit e1 and e2!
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
      animatingEnemyPhase: false,
    };
  }

  if (shotId === 'enemy_phase') {
    // Ysolde steps into Sentinel #3's beam lane and raises Bulwark, then End Turn resolves enemy phase mid-reflection!
    let r = applyAction(state, { type: 'move', unitId: 'ysolde', to: { x: 3, y: 5 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'ability', unitId: 'ysolde', ability: 'bulwark', target: { x: 3, y: 5 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'endTurn' });
    return {
      state,
      events: r.ok ? r.events : [],
      selectedUnitId: 'ysolde',
      activeAbilityId: null,
      hoverTile: null,
      animatingEnemyPhase: true,
    };
  }

  // Default ('hook' / 'm3'): Hook + forecast planning view with ranges, numbered intents, and bent beam telegraphs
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
    animatingEnemyPhase: false,
  };
}
