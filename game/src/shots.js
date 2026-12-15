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

  if (shotId === 'boss_gaze') {
    // M5 Turn 1: squad dodges Turn 1 slams; endTurn -> Turn 2 queues Gaze on col 3!
    let state = createBattle(getMission('m5'));
    let r = applyAction(state, { type: 'move', unitId: 'oduya', to: { x: 8, y: 5 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'move', unitId: 'ysolde', to: { x: 3, y: 5 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'move', unitId: 'pell', to: { x: 5, y: 6 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'endTurn' });
    if (r.ok) state = r.state;

    // Turn 2: Ysolde raises Bulwark in Gaze col; Oduya steps to (8,2) near Right Hand; End Turn triggers Reflected Gaze!
    const gazeIntent = state.intents.find((i) => i.kind === 'gaze');
    const gazeCol = gazeIntent ? gazeIntent.column : 3;
    if (state.units.find((u) => u.id === 'ysolde').x !== gazeCol) {
      r = applyAction(state, { type: 'move', unitId: 'ysolde', to: { x: gazeCol, y: 5 } });
      if (r.ok) state = r.state;
    }
    r = applyAction(state, { type: 'ability', unitId: 'ysolde', ability: 'bulwark', target: { x: gazeCol, y: 5 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'move', unitId: 'oduya', to: { x: 9, y: 2 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'move', unitId: 'pell', to: { x: 4, y: 6 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'endTurn' });
    return {
      screen: 'battle',
      state: r.ok ? r.state : state,
      events: r.ok ? r.events : [],
      selectedUnitId: 'pell',
      activeAbilityId: 'sunshot',
      hoverTile: { x: 4, y: 5 },
      animatingEnemyPhase: true,
    };
  }

  if (shotId === 'boss_crack') {
    // M5: Pell drops Eye 12->10->8, then 3rd Sunshot breaks the shutter (8->6) unlocking Phase 2!
    let state = createBattle(getMission('m5'));
    let r = applyAction(state, { type: 'move', unitId: 'oduya', to: { x: 8, y: 5 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'move', unitId: 'pell', to: { x: 5, y: 6 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 5, y: 5 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'endTurn' });
    if (r.ok) state = r.state;

    // Turn 2: Ysolde Bulwark on Gaze col 3 + Pell Sunshot (10->8) -> wait, Bulwark + Sunshot would drop 10->8->4!
    // Just move Ysolde out of Gaze col 3 to (2,5), move Oduya to (6,2), Pell shoots (10->8), endTurn
    r = applyAction(state, { type: 'move', unitId: 'ysolde', to: { x: 2, y: 6 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'move', unitId: 'oduya', to: { x: 6, y: 3 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 5, y: 5 } });
    if (r.ok) state = r.state;
    r = applyAction(state, { type: 'endTurn' });
    if (r.ok) state = r.state;

    // Turn 3: Pell fires Sunshot (8 -> 6), triggering shutter break; Oduya selects Charge on now-vulnerable Eye (6,0)!
    r = applyAction(state, { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 5, y: 5 } });
    return {
      screen: 'battle',
      state: r.ok ? r.state : state,
      events: r.ok ? r.events : [],
      selectedUnitId: 'oduya',
      activeAbilityId: 'charge',
      hoverTile: { x: 6, y: 0 },
      animatingEnemyPhase: false,
    };
  }

  if (shotId === 'm2_bridge') {
    const state = createBattle(getMission('m2'));
    const r = applyAction(state, { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 2, y: 6 } });
    return {
      screen: 'battle',
      state: r.ok ? r.state : state,
      events: r.ok ? r.events : [],
      selectedUnitId: 'oduya',
      activeAbilityId: 'charge',
      hoverTile: { x: 2, y: 6 },
      animatingEnemyPhase: false,
    };
  }

  if (shotId === 'm3_coil') {
    const state = createBattle(getMission('m3'));
    const r = applyAction(state, { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 4, y: 7 } });
    return {
      screen: 'battle',
      state: r.ok ? r.state : state,
      events: r.ok ? r.events : [],
      selectedUnitId: 'oduya',
      activeAbilityId: 'charge',
      hoverTile: { x: 5, y: 5 },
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
      selectedUnitId: 'oduya',
      activeAbilityId: 'charge',
      hoverTile: { x: 5, y: 5 },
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
      state: r.ok ? r.state : state,
      events: r.ok ? r.events : [],
      selectedUnitId: 'ysolde',
      activeAbilityId: 'bash',
      hoverTile: { x: 3, y: 4 },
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
