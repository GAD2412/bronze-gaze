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
  if (shotId === 'victory') {
    return {
      screen: 'victory',
      save: {
        version: 1,
        unlocked: 5,
        completed: ['m1', 'm2', 'm3', 'm4', 'm5'],
        upgrades: ['heavyBash', 'thirdPane', 'longHook', 'kindredLight'],
        seenIntro: true,
      },
      stats: { turns: 8, unitsLost: 1 },
      state: createBattle(getMission('m5')),
      events: [],
    };
  }

  if (shotId === 'title') {
    return {
      screen: 'title',
      save: {
        version: 1,
        unlocked: 3,
        completed: ['m1', 'm2'],
        upgrades: ['heavyBash'],
        seenIntro: true,
      },
      state: createBattle(getMission('m5')),
      events: [],
    };
  }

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
    // M5 T1-T4: squad clears/evades Slams, Ysolde reflects col-6 Gaze via (6,2)/ + Bulwark (4,2) back into Eye!
    let state = createBattle(getMission('m5'));
    const go = (a) => {
      const r = applyAction(state, a);
      if (r.ok) state = r.state;
      return r;
    };
    go({ type: 'move', unitId: 'ysolde', to: { x: 3, y: 7 } });
    go({ type: 'ability', unitId: 'ysolde', ability: 'bash', target: { x: 3, y: 8 } });
    go({ type: 'move', unitId: 'tamsin', to: { x: 0, y: 6 } });
    go({ type: 'move', unitId: 'pell', to: { x: 6, y: 6 } });
    go({ type: 'move', unitId: 'oduya', to: { x: 6, y: 5 } });
    go({ type: 'ability', unitId: 'oduya', ability: 'charge', target: { x: 6, y: 4 } });
    go({ type: 'endTurn' });

    go({ type: 'move', unitId: 'ysolde', to: { x: 3, y: 5 } });
    go({ type: 'move', unitId: 'tamsin', to: { x: 0, y: 3 } });
    go({ type: 'move', unitId: 'oduya', to: { x: 7, y: 2 } });
    go({ type: 'ability', unitId: 'oduya', ability: 'charge', target: { x: 7, y: 3 } });
    go({ type: 'move', unitId: 'pell', to: { x: 6, y: 3 } });
    go({ type: 'endTurn' });

    go({ type: 'move', unitId: 'ysolde', to: { x: 2, y: 3 } });
    go({ type: 'move', unitId: 'tamsin', to: { x: 2, y: 2 } });
    go({ type: 'move', unitId: 'pell', to: { x: 7, y: 1 } });
    go({ type: 'move', unitId: 'oduya', to: { x: 6, y: 1 } });
    go({ type: 'endTurn' });

    go({ type: 'move', unitId: 'oduya', to: { x: 4, y: 1 } });
    go({ type: 'move', unitId: 'tamsin', to: { x: 1, y: 2 } });
    go({ type: 'move', unitId: 'pell', to: { x: 5, y: 1 } });
    go({ type: 'move', unitId: 'ysolde', to: { x: 4, y: 2 } });
    go({ type: 'ability', unitId: 'ysolde', ability: 'bulwark', target: { x: 4, y: 2 } });
    const r = go({ type: 'endTurn' });
    return {
      screen: 'battle',
      state,
      events: r.ok ? r.events : [],
      selectedUnitId: 'pell',
      activeAbilityId: 'sunshot',
      hoverTile: { x: 5, y: 0 },
      animatingEnemyPhase: true,
    };
  }

  if (shotId === 'boss_crack') {
    // M5 T1-T4: Pell Sunshot drops Eye 16->14, Reflected Gaze drops 14->10 <= 11 triggering THE EYE CRACKS (Phase 2)!
    let state = createBattle(getMission('m5'));
    const go = (a) => {
      const r = applyAction(state, a);
      if (r.ok) state = r.state;
      return r;
    };
    go({ type: 'move', unitId: 'ysolde', to: { x: 3, y: 7 } });
    go({ type: 'ability', unitId: 'ysolde', ability: 'bash', target: { x: 3, y: 8 } });
    go({ type: 'move', unitId: 'tamsin', to: { x: 0, y: 6 } });
    go({ type: 'move', unitId: 'pell', to: { x: 6, y: 6 } });
    go({ type: 'move', unitId: 'oduya', to: { x: 6, y: 5 } });
    go({ type: 'ability', unitId: 'oduya', ability: 'charge', target: { x: 6, y: 4 } });
    go({ type: 'endTurn' });

    go({ type: 'move', unitId: 'ysolde', to: { x: 3, y: 5 } });
    go({ type: 'move', unitId: 'tamsin', to: { x: 0, y: 3 } });
    go({ type: 'move', unitId: 'oduya', to: { x: 7, y: 2 } });
    go({ type: 'ability', unitId: 'oduya', ability: 'charge', target: { x: 7, y: 3 } });
    go({ type: 'move', unitId: 'pell', to: { x: 6, y: 3 } });
    go({ type: 'endTurn' });

    go({ type: 'move', unitId: 'ysolde', to: { x: 2, y: 3 } });
    go({ type: 'move', unitId: 'tamsin', to: { x: 2, y: 2 } });
    go({ type: 'move', unitId: 'pell', to: { x: 7, y: 1 } });
    go({ type: 'move', unitId: 'oduya', to: { x: 6, y: 1 } });
    go({ type: 'endTurn' });

    go({ type: 'move', unitId: 'oduya', to: { x: 4, y: 1 } });
    go({ type: 'move', unitId: 'tamsin', to: { x: 1, y: 2 } });
    go({ type: 'move', unitId: 'pell', to: { x: 5, y: 1 } });
    go({ type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 5, y: 0 } });
    go({ type: 'move', unitId: 'ysolde', to: { x: 4, y: 2 } });
    go({ type: 'ability', unitId: 'ysolde', ability: 'bulwark', target: { x: 4, y: 2 } });
    const r = go({ type: 'endTurn' });
    return {
      screen: 'battle',
      state,
      events: r.ok ? r.events : [],
      selectedUnitId: 'oduya',
      activeAbilityId: 'charge',
      hoverTile: { x: 4, y: 0 },
      animatingEnemyPhase: true,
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
