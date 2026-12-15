/**
 * Authentic screenshot scene staging via ?shot=<id>&t=<ms>.
 * Replays real player Actions through applyAction; never hand-writes BattleState.
 */

import { applyAction, createBattle } from './rules/battleState.js';
import { getMission } from './campaign/missionMaps.js';

/**
 * Runs a real action trace and returns scene configuration + events to advance to tMs.
 */
export function buildShotScene(shotId) {
  if (shotId === 'campaign') {
    return {
      screen: 'campaign',
      save: {
        version: 1,
        unlocked: 3,
        completed: ['m1', 'm2'],
        upgrades: ['heavyBash'],
        seenIntro: true,
      },
      pendingUpgradeMissionId: 'm2',
      state: createBattle(getMission('m2')),
      events: [],
    };
  }

  if (shotId === 'm2_bridge') {
    const state = createBattle(getMission('m2'));
    // Pell fires Sunshot North on Turn 1 across (2,3)-(2,2) bridges while e3 stands on (2,3) -> bridge collapses & e3 falls!
    const r = applyAction(state, { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 2, y: 6 } });
    return {
      screen: 'battle',
      state: r.ok ? r.state : state,
      events: r.ok ? r.events : [],
      selectedUnitId: 'pell',
      activeAbilityId: null,
      hoverTile: null,
      animatingEnemyPhase: false,
    };
  }

  if (shotId === 'm3_coil') {
    const state = createBattle(getMission('m3'));
    // Pell starts at (4,8), coils at (4,5),(4,4),(4,3) -> Sunshot North hits (4,5) coil triggering 3-coil chain!
    const r = applyAction(state, { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 4, y: 7 } });
    return {
      screen: 'battle',
      state: r.ok ? r.state : state,
      events: r.ok ? r.events : [],
      selectedUnitId: 'pell',
      activeAbilityId: null,
      hoverTile: null,
      animatingEnemyPhase: false,
    };
  }

  let state = createBattle(getMission('m1'));

  if (shotId === 'cover' || shotId === 'm3_beam') {
    let r = applyAction(state, { type: 'move', unitId: 'tamsin', to: { x: 0, y: 6 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'ability', unitId: 'tamsin', ability: 'turnGlass', target: { x: 1, y: 5 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'move', unitId: 'pell', to: { x: 1, y: 7 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 1, y: 6 } });
    return {
      screen: 'battle',
      state,
      events: r.ok ? r.events : [],
      selectedUnitId: 'ysolde',
      activeAbilityId: null,
      hoverTile: null,
      animatingEnemyPhase: false,
    };
  }

  if (shotId === 'enemy_phase') {
    let r = applyAction(state, { type: 'move', unitId: 'ysolde', to: { x: 3, y: 5 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'ability', unitId: 'ysolde', ability: 'bulwark', target: { x: 3, y: 5 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'endTurn' });
    return {
      screen: 'battle',
      state,
      events: r.ok ? r.events : [],
      selectedUnitId: 'ysolde',
      activeAbilityId: null,
      hoverTile: null,
      animatingEnemyPhase: true,
    };
  }

  // Default ('hook'): Hook + forecast planning view on M1
  let r = applyAction(state, { type: 'ability', unitId: 'tamsin', ability: 'turnGlass', target: { x: 1, y: 5 } });
  if (r.ok) state = r.state;
  r = applyAction(state, { type: 'move', unitId: 'oduya', to: { x: 7, y: 5 } });
  if (r.ok) state = r.state;

  return {
    screen: 'battle',
    state,
    events: [],
    selectedUnitId: 'oduya',
    activeAbilityId: 'hook',
    hoverTile: { x: 5, y: 5 },
    animatingEnemyPhase: false,
  };
}
