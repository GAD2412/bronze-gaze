import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { boardFrom } from './fixtures.mjs';
import { pushUnit, pullUnit } from '../game/src/rules/displacement.js';
import { applyAction } from '../game/src/rules/battleState.js';
import { getAbility } from '../game/src/rules/unitAbilities.js';

describe('T2 Displacement', () => {
  it('push into floor and bridge moves unit without damage', () => {
    const state = boardFrom(
      ['..=.'],
      [{ id: 'e1', kind: 'cogHound', x: 0, y: 0 }],
    );
    const ev1 = pushUnit(state, state.units[0], 'E', 1);
    assert.equal(state.units[0].x, 1);
    assert.equal(state.units[0].hp, 3);
    assert.equal(ev1[0].e, 'push');

    pushUnit(state, state.units[0], 'E', 1);
    assert.equal(state.units[0].x, 2);
    assert.equal(state.units[0].hp, 3);
  });

  it('push into edge, pillar, and mirror deals 1 collision damage and stays put', () => {
    const state = boardFrom(
      ['.#./'],
      [
        { id: 'e1', kind: 'cogHound', x: 0, y: 0 },
        { id: 'e2', kind: 'cogHound', x: 2, y: 0 },
      ],
    );
    // e1 pushed W into board edge
    pushUnit(state, state.units[0], 'W', 1);
    assert.equal(state.units[0].x, 0);
    assert.equal(state.units[0].hp, 2);

    // e1 pushed E into pillar
    pushUnit(state, state.units[0], 'E', 1);
    assert.equal(state.units[0].x, 0);
    assert.equal(state.units[0].hp, 1);

    // e2 pushed E into mirror
    pushUnit(state, state.units[1], 'E', 1);
    assert.equal(state.units[1].x, 2);
    assert.equal(state.units[1].hp, 2);
  });

  it('push into unit deals 1 collision damage to both sides', () => {
    const state = boardFrom(
      ['....'],
      [
        { id: 'e1', kind: 'cogHound', x: 1, y: 0 },
        { id: 'e2', kind: 'cogHound', x: 2, y: 0, hp: 1 },
      ],
    );
    const events = pushUnit(state, state.units[0], 'E', 1);
    assert.equal(state.units[0].x, 1);
    assert.equal(state.units[0].hp, 2);
    assert.equal(state.units[1].hp, 0);
    assert.equal(state.units[1].alive, false);
    assert.ok(events.some((e) => e.e === 'death' && e.unitId === 'e2'));
  });

  it('push into chasm kills non-flier immediately; flier survives', () => {
    const state = boardFrom(
      ['.~.', '.~.'],
      [
        { id: 'e1', kind: 'cogHound', x: 0, y: 0 },
        { id: 'm1', kind: 'sparkMoth', x: 0, y: 1 },
      ],
    );
    const ev1 = pushUnit(state, state.units[0], 'E', 1);
    assert.equal(state.units[0].hp, 0);
    assert.equal(state.units[0].alive, false);
    assert.ok(ev1.some((e) => e.e === 'fall' && e.unitId === 'e1'));

    const ev2 = pushUnit(state, state.units[1], 'E', 1);
    assert.equal(state.units[1].x, 1);
    assert.equal(state.units[1].hp, 2);
    assert.equal(state.units[1].alive, true);
    assert.ok(!ev2.some((e) => e.e === 'fall'));
  });

  it('pull stops at blocker with 1 collision damage', () => {
    const state = boardFrom(
      ['.#..'],
      [
        { id: 'oduya', kind: 'hooklancer', x: 0, y: 0 },
        { id: 'e1', kind: 'cogHound', x: 3, y: 0 },
      ],
    );
    pullUnit(state, state.units[1], { x: 0, y: 0 });
    assert.equal(state.units[1].x, 2);
    assert.equal(state.units[1].hp, 2);
  });

  it('Long Bash 2-tile push stops at first blocker and Golem armor does not reduce collision', () => {
    const state = boardFrom(
      ['...#'],
      [
        { id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 },
        { id: 'golem', kind: 'bellGolem', x: 1, y: 0 }, // HP 5, armor 1
      ],
      { upgrades: ['longBash'] },
    );
    const res = applyAction(state, {
      type: 'ability',
      unitId: 'ysolde',
      ability: 'bash',
      target: { x: 1, y: 0 },
    });
    assert.equal(res.ok, true);
    const golem = res.state.units.find((u) => u.id === 'golem');
    // Bash 2 - 1 armor = 1, pushed 1 to (2,0), then blocked by pillar at (3,0) -> +1 collision (ignores armor) = 3 HP left
    assert.equal(golem.x, 2);
    assert.equal(golem.hp, 3);
  });

  it('Hook with blocker at range 1 cannot target behind blocker', () => {
    const state = boardFrom(
      ['....'],
      [
        { id: 'oduya', kind: 'hooklancer', x: 0, y: 0 },
        { id: 'ally', kind: 'shieldwright', x: 1, y: 0 },
        { id: 'e1', kind: 'cogHound', x: 3, y: 0 },
      ],
    );
    const targets = getAbility('hook').validTargets(state, state.units[0]);
    assert.equal(targets.length, 0);
    const res = applyAction(state, {
      type: 'ability',
      unitId: 'oduya',
      ability: 'hook',
      target: { x: 3, y: 0 },
    });
    assert.equal(res.ok, false);
  });
});
