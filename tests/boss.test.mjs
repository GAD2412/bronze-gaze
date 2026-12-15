import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, createBattle } from '../game/src/rules/battleState.js';
import { getMission } from '../game/src/campaign/missionMaps.js';
import { boardFrom } from './fixtures.mjs';

describe('T8 Boss Aurex', () => {
  it('Eye immune to non-beam in Phase 1, vulnerable in Phase 2 after shutter break at HP <= 11', () => {
    const state = createBattle(getMission('m5'));
    assert.equal(state.structures.find((st) => st.id === 'eye').hp, 16);

    // Move Ysolde to (3,1) adjacent to Eye (3,0) and try Bash in Phase 1 -> 0 dmg
    const s = { ...state, units: state.units.map((u) => (u.id === 'ysolde' ? { ...u, x: 3, y: 1 } : u)) };
    const bashP1 = applyAction(s, {
      type: 'ability',
      unitId: 'ysolde',
      ability: 'bash',
      target: { x: 3, y: 0 },
    });
    assert.equal(bashP1.ok, true);
    assert.equal(bashP1.state.structures.find((st) => st.id === 'eye').hp, 16);

    // Hit Eye with beams from row 1 until HP <= 11 (16 -> 14 -> 12 -> 10) -> triggers Phase 2 shutter break
    let cur = createBattle(getMission('m5'));
    cur.units = cur.units.map((u) =>
      u.id === 'pell' ? { ...u, x: 5, y: 1, hp: 20, maxHp: 20 } : { ...u, hp: 20, maxHp: 20 },
    );
    for (let i = 0; i < 3; i++) {
      const shot = applyAction(cur, {
        type: 'ability',
        unitId: 'pell',
        ability: 'sunshot',
        target: { x: 5, y: 0 },
      });
      assert.equal(shot.ok, true);
      cur = shot.state;
      if (i < 2) {
        cur = applyAction(cur, { type: 'endTurn' }).state;
      } else {
        assert.equal(cur.boss.phase, 2);
        assert.equal(cur.structures.find((st) => st.id === 'eye').hp, 10);
        assert.ok(shot.events.some((e) => e.e === 'phase' && e.phase === 2 && e.shutterBreak === true));
      }
    }

    // Now in Phase 2, Ysolde at (3,1) can Bash Eye for real damage!
    cur.units = cur.units.map((u) => (u.id === 'ysolde' ? { ...u, x: 3, y: 1, acted: false } : u));
    const bashP2 = applyAction(cur, {
      type: 'ability',
      unitId: 'ysolde',
      ability: 'bash',
      target: { x: 3, y: 0 },
    });
    assert.equal(bashP2.ok, true);
    assert.equal(bashP2.state.structures.find((st) => st.id === 'eye').hp, 8);
  });

  it('Gaze cadence and spawn: P1 charge/spawn Turn 2, every phase P2, two columns P3', () => {
    // Turn 1: P1 charge 1 -> 0 gaze intents, 0 spawns
    let s = createBattle(getMission('m5'));
    s.units.forEach((u) => { if (u.side === 'squad') { u.hp = 20; u.maxHp = 20; } });
    assert.equal(s.boss.phase, 1);
    assert.equal(s.boss.gazeCharge, 1);
    assert.equal(s.intents.filter((i) => i.kind === 'gaze').length, 0);

    // End Turn 1 -> Turn 2: P1 charge 2 -> 1 gaze intent + first Hound spawn queued on Turn 2
    s = applyAction(s, { type: 'endTurn' }).state;
    assert.equal(s.boss.gazeCharge, 2);
    assert.equal(s.intents.filter((i) => i.kind === 'gaze').length, 1);
    assert.equal(s.spawns.length, 1);
    assert.equal(s.spawns[0].kind, 'cogHound');

    // End Turn 2 -> Turn 3: P1 charge resets to 1 -> 0 gaze intents
    s.units.forEach((u) => { if (u.side === 'squad') u.hp = u.maxHp; });
    s = applyAction(s, { type: 'endTurn' }).state;
    assert.equal(s.boss.gazeCharge, 1);
    assert.equal(s.intents.filter((i) => i.kind === 'gaze').length, 0);

    // Drop Eye to 10 (Phase 2 <= 11) -> Gaze queues every turn + Hound spawn queued
    s.units.forEach((u) => { if (u.side === 'squad') u.hp = u.maxHp; });
    s.structures.find((st) => st.id === 'eye').hp = 10;
    s.boss.phase = 2;
    s = applyAction(s, { type: 'endTurn' }).state;
    assert.equal(s.phase, 'player');
    assert.equal(s.intents.filter((i) => i.kind === 'gaze').length, 1);
    assert.equal(s.spawns.length, 1);
    assert.equal(s.spawns[0].kind, 'cogHound');

    // Drop Eye to 6 (Phase 3 <= 6) -> Gaze queues 2 columns!
    s.units.forEach((u) => { if (u.side === 'squad') u.hp = u.maxHp; });
    s.structures.find((st) => st.id === 'eye').hp = 6;
    s.boss.phase = 3;
    s = applyAction(s, { type: 'endTurn' }).state;
    assert.equal(s.phase, 'player');
    const gazesP3 = s.intents.filter((i) => i.kind === 'gaze');
    assert.equal(gazesP3.length, 2);
    assert.notEqual(gazesP3[0].column, gazesP3[1].column);
  });

  it('hand death stops its slam and reflected Gaze damages Eye for 4', () => {
    const s = boardFrom(
      [
        'BBBEEEEBBB',
        '..........',
        '..........',
        '..........',
      ],
      [
        { id: 'ysolde', kind: 'shieldwright', x: 4, y: 2, bulwark: true },
        { id: 'pell', kind: 'sunseer', x: 5, y: 3 },
      ],
      {
        structures: [
          { id: 'handL', kind: 'hand', x: 1, y: 1, hp: 0 },
          { id: 'handR', kind: 'hand', x: 8, y: 1, hp: 6 },
        ],
        boss: { phase: 1, gazeCharge: 2 },
        intents: [{ ownerId: 'eye', order: 1, kind: 'gaze', column: 4, damage: 4 }],
        objective: 'boss',
      },
    );

    const end = applyAction(s, { type: 'endTurn' });
    assert.equal(end.ok, true);
    assert.ok(end.events.some((e) => e.e === 'eyeHit' && e.amount === 4));
    assert.equal(end.state.structures.find((st) => st.id === 'eye').hp, 12);
    const slams = end.state.intents.filter((i) => i.kind === 'slam');
    assert.equal(slams.length, 1);
    assert.equal(slams[0].ownerId, 'handR');
  });

  it('destroying Eye wins Mission 5', () => {
    const s = createBattle(getMission('m5'));
    s.units = s.units.map((u) => (u.id === 'pell' ? { ...u, x: 5, y: 1 } : u));
    s.structures.find((st) => st.id === 'eye').hp = 2;
    const res = applyAction(s, {
      type: 'ability',
      unitId: 'pell',
      ability: 'sunshot',
      target: { x: 5, y: 0 },
    });
    assert.equal(res.ok, true);
    assert.equal(res.state.phase, 'won');
    assert.ok(res.events.some((e) => e.e === 'objective' && e.status === 'won'));
  });
});
