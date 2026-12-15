import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { boardFrom } from './fixtures.mjs';
import { createTile, manhattan, setTile } from '../game/src/rules/battlefield.js';
import { keyOf, pathTo, reachableTiles } from '../game/src/rules/pathfinding.js';

describe('T1 Pathfinding', () => {
  it('open board reachable set is exact diamond of radius MOV', () => {
    const state = boardFrom(
      Array(9).fill('.........'),
      [{ id: 'ysolde', kind: 'shieldwright', x: 4, y: 4 }],
    );
    const unit = state.units[0];
    const reach = reachableTiles(state, unit);

    assert.equal(reach.size, 25); // 2*3*4 + 1
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        const expected = manhattan({ x, y }, { x: 4, y: 4 }) <= unit.mov;
        assert.equal(reach.has(keyOf(x, y)), expected, `tile (${x},${y})`);
      }
    }
  });

  it('rubble and terrace climb cost 2, level terrace and step down cost 1', () => {
    const state = boardFrom(
      [
        '.,.^..',
        '^^^...',
        '......',
      ],
      [{ id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 }], // mov 3
    );
    const unit = state.units[0];
    const reach = reachableTiles(state, unit);

    // (1,0) is rubble -> cost 2
    assert.equal(reach.get('1,0').cost, 2);
    // (2,0) is floor after rubble -> cost 3
    assert.equal(reach.get('2,0').cost, 3);
    // (3,0) is terrace climb from (2,0) -> would need 3+2 = 5 > 3 -> unreachable
    assert.equal(reach.has('3,0'), false);

    // (0,1) is terrace from floor (0,0) -> cost 2
    assert.equal(reach.get('0,1').cost, 2);
    // (1,1) is level terrace from (0,1) -> cost 3
    assert.equal(reach.get('1,1').cost, 3);
    // (0,2) is floor stepping down from (0,1) -> cost 3
    assert.equal(reach.get('0,2').cost, 3);

    const path = pathTo(reach, { x: 1, y: 1 });
    assert.deepEqual(path, [
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ]);
  });

  it('cannot pass enemies, can pass allies, cannot end on allies', () => {
    const state = boardFrom(
      [
        '.....',
        '#####',
      ],
      [
        { id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 },
        { id: 'tamsin', kind: 'glasswright', x: 1, y: 0 }, // ally
        { id: 'e1', kind: 'cogHound', x: 3, y: 0 }, // enemy
      ],
    );
    const reach = reachableTiles(state, state.units[0]);

    assert.equal(reach.has('1,0'), false, 'cannot end on ally');
    assert.equal(reach.has('2,0'), true, 'can pass through ally');
    assert.equal(reach.get('2,0').cost, 2);
    assert.equal(reach.has('3,0'), false, 'cannot enter enemy tile');
    assert.equal(reach.has('4,0'), false, 'cannot pass through enemy');
  });

  it('fliers cross chasm while non-fliers cannot', () => {
    const state = boardFrom(
      [
        '.~...',
        '.~...',
      ],
      [
        { id: 'moth', kind: 'sparkMoth', x: 0, y: 0 },
        { id: 'hound', kind: 'cogHound', x: 0, y: 1 },
      ],
    );
    const mothReach = reachableTiles(state, state.units[0]);
    const houndReach = reachableTiles(state, state.units[1]);

    assert.equal(mothReach.has('1,0'), true);
    assert.equal(mothReach.has('3,0'), true);
    assert.equal(mothReach.get('3,0').cost, 3);

    assert.equal(houndReach.has('1,1'), false);
    assert.equal(houndReach.has('2,1'), false);
  });

  it('bridge removal updates reachability', () => {
    const state = boardFrom(
      ['..=..'],
      [{ id: 'oduya', kind: 'hooklancer', x: 0, y: 0 }], // mov 4
    );
    const before = reachableTiles(state, state.units[0]);
    assert.equal(before.has('4,0'), true);

    setTile(state.board, 2, 0, createTile('chasm'));
    const after = reachableTiles(state, state.units[0]);
    assert.equal(after.has('2,0'), false);
    assert.equal(after.has('4,0'), false);
  });
});
