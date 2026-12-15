import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { boardFrom } from './fixtures.mjs';
import { runPolicy } from './policies.mjs';
import { applyAction } from '../game/src/rules/battleState.js';
import { getAbility } from '../game/src/rules/unitAbilities.js';
import {
  chooseUpgrade,
  createFreshSave,
  loadSave,
  recordVictory,
  resetSave,
  writeSave,
} from '../game/src/campaign/campaignProgression.js';
import { SAVE_KEY } from '../game/src/config.js';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('T9 Campaign Balance Policies (M1-M5)', () => {
  it('each mission M1-M5 is won by >=2 non-passive policies, lost by passive, and uses all 8 abilities', () => {
    const usedAbilities = new Set();
    let totalTurns = 0;
    let totalActiveRuns = 0;

    for (const mId of ['m1', 'm2', 'm3', 'm4', 'm5']) {
      const passive = runPolicy(mId, 'passive');
      assert.equal(passive.outcome, 'lost', `${mId} passive policy must lose`);

      let wins = 0;
      for (const policy of ['greedyDamage', 'protector', 'lightBender']) {
        const res = runPolicy(mId, policy);
        assert.ok(res.outcome === 'won' || res.outcome === 'lost', `${mId} ${policy} must terminate`);
        if (res.outcome === 'won') wins += 1;
        totalTurns += res.turns;
        totalActiveRuns += 1;
        for (const ab of Object.keys(res.abilityCounts)) {
          if (res.abilityCounts[ab] > 0) usedAbilities.add(ab);
        }
      }
      assert.ok(wins >= 2, `${mId} needs >=2 winning policies (got ${wins})`);
    }

    const avgTurns = totalTurns / totalActiveRuns;
    assert.ok(avgTurns >= 3 && avgTurns <= 9, `avg turns ${avgTurns} in range`);
    for (const ab of ['bash', 'bulwark', 'turnGlass', 'setGlass', 'charge', 'hook', 'sunshot', 'swap']) {
      assert.ok(usedAbilities.has(ab), `ability ${ab} used across T9 runs`);
    }
  });
});

describe('T10 Upgrades & Save/Load Progression', () => {
  it('every upgrade changes its stated rule', () => {
    // 1. heavyBash: 3 dmg instead of 2
    const sHeavy = boardFrom(['...'], [
      { id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 },
      { id: 'e1', kind: 'cogHound', x: 1, y: 0 },
    ], { upgrades: ['heavyBash'] });
    const rHeavy = applyAction(sHeavy, { type: 'ability', unitId: 'ysolde', ability: 'bash', target: { x: 1, y: 0 } });
    assert.equal(rHeavy.state.units[1].hp, 0);

    // 2. longBash: pushes 2 tiles
    const sLong = boardFrom(['....'], [
      { id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 },
      { id: 'e1', kind: 'cogHound', x: 1, y: 0 },
    ], { upgrades: ['longBash'] });
    const rLong = applyAction(sLong, { type: 'ability', unitId: 'ysolde', ability: 'bash', target: { x: 1, y: 0 } });
    assert.equal(rLong.state.units[1].x, 3);

    // 3. thirdPane: Set Glass starts with 3 charges
    const sPane = boardFrom(['...'], [{ id: 'tamsin', kind: 'glasswright', x: 0, y: 0 }], { upgrades: ['thirdPane'] });
    assert.equal(sPane.units[0].charges.setGlass, 3);

    // 4. farHand: Turn Glass range 5
    const sFar = boardFrom(['...../'], [{ id: 'tamsin', kind: 'glasswright', x: 0, y: 0 }], { upgrades: ['farHand'] });
    assert.equal(getAbility('turnGlass').validTargets(sFar, sFar.units[0]).length, 1);

    // 5. longHook: Hook range 2-6
    const sHook = boardFrom(['.......'], [
      { id: 'oduya', kind: 'hooklancer', x: 0, y: 0 },
      { id: 'e1', kind: 'cogHound', x: 6, y: 0 },
    ], { upgrades: ['longHook'] });
    assert.equal(getAbility('hook').validTargets(sHook, sHook.units[0]).length, 1);

    // 6. trample: Charge pushes 2
    const sTrample = boardFrom(['......'], [
      { id: 'oduya', kind: 'hooklancer', x: 0, y: 0 },
      { id: 'e1', kind: 'cogHound', x: 2, y: 0 },
    ], { upgrades: ['trample'] });
    const rTrample = applyAction(sTrample, { type: 'ability', unitId: 'oduya', ability: 'charge', target: { x: 2, y: 0 } });
    assert.equal(rTrample.state.units[1].x, 4);

    // 7. focusedLens: Sunshot 3 dmg
    const sFocus = boardFrom(['....'], [
      { id: 'pell', kind: 'sunseer', x: 0, y: 0 },
      { id: 'e1', kind: 'cogHound', x: 2, y: 0 },
    ], { upgrades: ['focusedLens'] });
    const rFocus = applyAction(sFocus, { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 1, y: 0 } });
    assert.equal(rFocus.state.units[1].hp, 0);

    // 8. kindredLight: Sunshot skips allies
    const sKindred = boardFrom(['....'], [
      { id: 'pell', kind: 'sunseer', x: 0, y: 0 },
      { id: 'ysolde', kind: 'shieldwright', x: 1, y: 0 },
      { id: 'e1', kind: 'cogHound', x: 3, y: 0 },
    ], { upgrades: ['kindredLight'] });
    const rKindred = applyAction(sKindred, { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 2, y: 0 } });
    assert.equal(rKindred.state.units[1].hp, 7);
    assert.equal(rKindred.state.units[2].hp, 1);
  });

  it('save/load round-trips progression and corrupted save resets cleanly', () => {
    const storage = makeMemoryStorage();
    let save = createFreshSave();
    save = recordVictory(save, 'm1', 1, storage);
    save = chooseUpgrade(save, 'm1', 'heavyBash', storage);
    save = recordVictory(save, 'm2', 2, storage);
    save = chooseUpgrade(save, 'm2', 'thirdPane', storage);
    writeSave(save, storage);

    const loaded = loadSave(storage);
    assert.equal(loaded.unlocked, 3);
    assert.deepEqual(loaded.completed, ['m1', 'm2']);
    assert.deepEqual(loaded.upgrades, ['heavyBash', 'thirdPane']);

    // Corrupted JSON -> fresh save
    storage.setItem(SAVE_KEY, '{corrupt json!!!');
    const recovered = loadSave(storage);
    assert.equal(recovered.unlocked, 1);
    assert.deepEqual(recovered.upgrades, []);

    // Wrong version -> fresh save
    storage.setItem(SAVE_KEY, JSON.stringify({ version: 99, unlocked: 5 }));
    assert.equal(loadSave(storage).unlocked, 1);

    // Reset clears
    const reset = resetSave(storage);
    assert.equal(reset.unlocked, 1);
    assert.equal(loadSave(storage).unlocked, 1);
  });
});
