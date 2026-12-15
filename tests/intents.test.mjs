import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { boardFrom } from './fixtures.mjs';
import { applyAction, createBattle } from '../game/src/rules/battleState.js';
import { getIntentTargets, resolveQueuedIntents, resolveSpawns } from '../game/src/rules/enemyIntent.js';
import { getTurnOrderData } from '../game/src/rules/turnOrder.js';
import { getMission } from '../game/src/campaign/missionMaps.js';

describe('T5 Intents & Turn Order', () => {
  it('re-aims melee intent after enemy is pushed away from target', () => {
    const state = boardFrom(
      ['.....', '.....'],
      [
        { id: 'ysolde', kind: 'shieldwright', x: 1, y: 0 },
        { id: 'e1', kind: 'cogHound', x: 2, y: 0 },
        { id: 'e2', kind: 'cogHound', x: 3, y: 1 },
      ],
      {
        intents: [{ ownerId: 'e1', order: 1, kind: 'bite', rel: { dx: -1, dy: 0 }, damage: 2 }],
      },
    );

    // Ysolde bashes e1 East from (2,0) to (3,0); e1's bite rel (-1,0) now aims at (2,0) (empty) instead of (1,0)
    const afterBash = applyAction(state, {
      type: 'ability',
      unitId: 'ysolde',
      ability: 'bash',
      target: { x: 2, y: 0 },
    });
    assert.equal(afterBash.ok, true);
    const targets = getIntentTargets(afterBash.state, afterBash.state.intents[0]);
    assert.deepEqual(targets, [{ x: 2, y: 0 }]);

    const afterEnd = applyAction(afterBash.state, { type: 'endTurn' });
    const ysoldeAfter = afterEnd.state.units.find((u) => u.id === 'ysolde');
    assert.equal(ysoldeAfter.hp, 7); // Ysolde took 0 from the re-aimed bite
  });

  it('re-aims Sentinel beam origin when Sentinel is pushed', () => {
    const state = boardFrom(
      ['.....', '.....'],
      [
        { id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 },
        { id: 's1', kind: 'lensSentinel', x: 1, y: 0 },
        { id: 'e1', kind: 'cogHound', x: 2, y: 1 },
        { id: 'pell', kind: 'sunseer', x: 1, y: 1 },
      ],
      {
        intents: [{ ownerId: 's1', order: 1, kind: 'beam', dir: 'S', damage: 2 }],
      },
    );

    const afterBash = applyAction(state, {
      type: 'ability',
      unitId: 'ysolde',
      ability: 'bash',
      target: { x: 1, y: 0 },
    });
    assert.equal(afterBash.ok, true);
    const afterEnd = applyAction(afterBash.state, { type: 'endTurn' });
    const pell = afterEnd.state.units.find((u) => u.id === 'pell');
    const hound = afterEnd.state.units.find((u) => u.id === 'e1');
    assert.equal(pell.hp, 5); // spared
    assert.equal(hound.hp, 1); // hit by Sentinel beam shifted to col 2
  });

  it('dead intent owner cancels intent and order is respected', () => {
    const state = boardFrom(
      ['....'],
      [
        { id: 'e1', kind: 'cogHound', x: 0, y: 0, hp: 0, alive: false },
        { id: 'g1', kind: 'bellGolem', x: 1, y: 0 },
        { id: 'ysolde', kind: 'shieldwright', x: 2, y: 0 },
        { id: 'e2', kind: 'cogHound', x: 3, y: 0, hp: 1 },
      ],
      {
        intents: [
          { ownerId: 'e1', order: 1, kind: 'bite', rel: { dx: 2, dy: 0 }, damage: 2 },
          // Order 2: g1 tolls ysolde East into e2 (1 collision dmg kills e2), cancelling order 3!
          { ownerId: 'e2', order: 3, kind: 'bite', rel: { dx: -1, dy: 0 }, damage: 2 },
          { ownerId: 'g1', order: 2, kind: 'toll', rel: { dx: 1, dy: 0 }, damage: 3 },
        ],
      },
    );

    const events = [];
    resolveQueuedIntents(state, events);
    const resolvedOrders = events.filter((e) => e.e === 'intentResolved').map((e) => e.order);
    assert.deepEqual(resolvedOrders, [2]); // order 1 dead initially; order 3 killed by order 2 collision
    assert.equal(state.units.find((u) => u.id === 'ysolde').hp, 3); // 7 - 3(toll) - 1(collision)
  });

  it('spawn blocked by unit cancels spawn and deals 1 damage; open spawn creates unit', () => {
    const state = boardFrom(
      ['...'],
      [{ id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 }],
      {
        spawns: [
          { x: 0, y: 0, kind: 'cogHound' },
          { x: 2, y: 0, kind: 'sparkMoth' },
        ],
      },
    );

    const events = [];
    resolveSpawns(state, events);
    assert.equal(state.units.find((u) => u.id === 'ysolde').hp, 6);
    assert.equal(state.units.filter((u) => u.side === 'choir').length, 1);
    assert.equal(state.units.find((u) => u.kind === 'sparkMoth').x, 2);
    assert.equal(state.spawns.length, 0);
    assert.ok(events.some((e) => e.e === 'spawnBlocked'));
    assert.ok(events.some((e) => e.e === 'spawn' && e.kind === 'sparkMoth'));
  });

  it('createBattle on M1 runs initial plan and getTurnOrderData formats turn strip', () => {
    const state = createBattle(getMission('m1'));
    assert.equal(state.turn, 1);
    assert.equal(state.phase, 'player');
    assert.equal(state.intents.length, 5);

    const strip = getTurnOrderData(state);
    assert.equal(strip.turnLabel, 'TURN 1/20');
    assert.equal(strip.squad.length, 4);
    assert.equal(strip.intents.length, 5);
    assert.deepEqual(
      strip.intents.map((i) => i.order),
      [1, 2, 3, 4, 5],
    );
  });
});
