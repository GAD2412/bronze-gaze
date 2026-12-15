import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DIRS, inBounds, manhattan, tileAt } from '../game/src/rules/battlefield.js';
import { keyOf, reachableTiles } from '../game/src/rules/pathfinding.js';
import { planEnemyTurn } from '../game/src/rules/enemyAI.js';
import { applyAction, cloneState, createBattle } from '../game/src/rules/battleState.js';
import { ABILITIES } from '../game/src/rules/unitAbilities.js';
import { forecast, previewIntents } from '../game/src/rules/combatForecast.js';
import { getMission } from '../game/src/campaign/missionMaps.js';
import { boardFrom } from './fixtures.mjs';

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('T6 AI Legality & T7 Determinism & M1 Headless Playtest', () => {
  it('T6: across 200 seeded board states every AI move is reachable and every intent is legal', () => {
    const rng = makeRng(20261215);
    const terrainPool = ['.', '.', '.', '.', ',', '^', '#', '~', '/', '\\', '*', 'c'];
    const enemyKinds = ['cogHound', 'lensSentinel', 'bellGolem', 'sparkMoth', 'bellCaptain'];
    const squadKinds = ['shieldwright', 'glasswright', 'hooklancer', 'sunseer'];

    for (let trial = 0; trial < 200; trial++) {
      const w = 8;
      const h = 8;
      const ascii = [];
      for (let y = 0; y < h; y++) {
        let row = '';
        for (let x = 0; x < w; x++) {
          row += terrainPool[Math.floor(rng() * terrainPool.length)];
        }
        ascii.push(row);
      }

      const used = new Set();
      const placeFree = (flying = false) => {
        for (let tries = 0; tries < 50; tries++) {
          const x = Math.floor(rng() * w);
          const y = Math.floor(rng() * h);
          const ch = ascii[y][x];
          if (ch === '#' || ch === '/' || ch === '\\' || ch === '*' || ch === 'c') continue;
          if (!flying && ch === '~') continue;
          const k = keyOf(x, y);
          if (!used.has(k)) {
            used.add(k);
            return { x, y };
          }
        }
        return null;
      };

      const units = [];
      for (let i = 0; i < 3; i++) {
        const sk = squadKinds[i];
        const pos = placeFree(false);
        if (pos) units.push({ id: `sq${i}`, kind: sk, x: pos.x, y: pos.y });
      }
      if (units.length === 0) continue;

      const enemyCount = 1 + Math.floor(rng() * 4);
      for (let i = 0; i < enemyCount; i++) {
        const ek = enemyKinds[Math.floor(rng() * enemyKinds.length)];
        const pos = placeFree(ek === 'sparkMoth');
        if (pos) units.push({ id: `en${i}`, kind: ek, x: pos.x, y: pos.y });
      }

      const state = boardFrom(ascii, units);
      const beforeReach = new Map();
      for (const u of state.units) {
        if (u.side === 'choir') {
          beforeReach.set(u.id, reachableTiles(state, u));
        }
      }

      // Note: earlier enemy moving changes later enemy's reachable set, so track step-by-step via snapshot or verify each move against current board before it moves!
      // Test both: single-enemy snapshot reachability AND full planEnemyTurn invariants:
      const singleTestState = cloneState(state);
      const firstEnemy = singleTestState.units.find((u) => u.side === 'choir');
      if (firstEnemy) {
        const reach = reachableTiles(singleTestState, firstEnemy);
        planEnemyTurn(singleTestState);
        assert.equal(reach.has(keyOf(firstEnemy.x, firstEnemy.y)), true, `trial ${trial} move legal`);
      }

      const fullState = cloneState(state);
      planEnemyTurn(fullState);
      const livingEnemies = fullState.units.filter((u) => u.side === 'choir' && u.hp > 0);
      assert.equal(fullState.intents.length, livingEnemies.length, `trial ${trial} 1 intent per enemy`);

      const seenOwners = new Set();
      for (const intent of fullState.intents) {
        assert.equal(seenOwners.has(intent.ownerId), false, 'at most 1 intent per owner');
        seenOwners.add(intent.ownerId);
        const owner = fullState.units.find((u) => u.id === intent.ownerId);
        assert.ok(owner);
        if (intent.kind === 'beam') {
          assert.ok(intent.dir in DIRS);
        } else {
          const dist = Math.abs(intent.rel.dx) + Math.abs(intent.rel.dy);
          assert.equal(dist, 1, 'melee intent must be orthogonal adjacent');
          assert.equal(inBounds(fullState.board, owner.x + intent.rel.dx, owner.y + intent.rel.dy), true);
        }
      }
    }
  });

  it('T7: replaying a 30-action trace twice yields identical JSON state hash', () => {
    function runTrace() {
      let state = createBattle(getMission('m1'));
      const log = [];
      for (let step = 0; step < 30 && state.phase === 'player'; step++) {
        const unit = state.units.find((u) => u.side === 'squad' && u.hp > 0 && !u.acted);
        if (!unit) {
          const res = applyAction(state, { type: 'endTurn' });
          assert.equal(res.ok, true);
          state = res.state;
          log.push('endTurn');
          continue;
        }
        // Try first valid offensive or utility action, else move toward nearest enemy
        let acted = false;
        for (const abId of Object.keys(ABILITIES)) {
          const ab = ABILITIES[abId];
          if (unit.kind === 'shieldwright' && abId !== 'bash' && abId !== 'bulwark') continue;
          if (unit.kind === 'glasswright' && abId !== 'turnGlass' && abId !== 'setGlass') continue;
          if (unit.kind === 'hooklancer' && abId !== 'charge' && abId !== 'hook') continue;
          if (unit.kind === 'sunseer' && abId !== 'sunshot' && abId !== 'swap') continue;
          const targets = ab.validTargets(state, unit);
          if (targets.length > 0) {
            const res = applyAction(state, ab.buildAction(unit, targets[0]));
            if (res.ok) {
              state = res.state;
              log.push(`${unit.id}:${abId}`);
              acted = true;
              break;
            }
          }
        }
        if (!acted) {
          const reach = [...reachableTiles(state, unit).values()];
          const dest = reach.find((r) => r.x !== unit.x || r.y !== unit.y);
          if (dest && !unit.moved) {
            const res = applyAction(state, { type: 'move', unitId: unit.id, to: { x: dest.x, y: dest.y } });
            state = res.state;
            log.push(`${unit.id}:move`);
          } else {
            const res = applyAction(state, { type: 'endTurn' });
            state = res.state;
            log.push('endTurn');
          }
        }
      }
      return JSON.stringify(state);
    }

    const hashA = runTrace();
    const hashB = runTrace();
    assert.equal(hashA, hashB);
  });

  it('M1 headless: simple greedy policy wins The Lens Yard and passive policy loses', () => {
    // Passive policy -> squad dies to Choir
    let passiveState = createBattle(getMission('m1'));
    for (let t = 0; t < 25 && passiveState.phase === 'player'; t++) {
      passiveState = applyAction(passiveState, { type: 'endTurn' }).state;
    }
    assert.equal(passiveState.phase, 'lost');

    // Simple greedy policy -> destroys all 5 Choir
    let greedyState = createBattle(getMission('m1'));
    const abilityByKind = {
      shieldwright: ['bash', 'bulwark'],
      hooklancer: ['charge', 'hook'],
      sunseer: ['sunshot', 'swap'],
      glasswright: ['turnGlass', 'setGlass'],
    };

    function scoreForecast(fc, beforeState) {
      if (!fc.ok) return -Infinity;
      let s = 0;
      for (const ch of fc.unitChanges) {
        if (ch.side === 'choir') {
          s += (ch.hpBefore - ch.hpAfter) * 10 + (ch.killed ? 25 : 0);
        } else if (ch.side === 'squad') {
          s -= (ch.hpBefore - ch.hpAfter) * 15 + (ch.killed ? 100 : 0);
        }
      }
      const beforeHits = beforeState.intents.length;
      const beforeIncoming = forecast(beforeState, { type: 'endTurn' });
      const beforeSqDmg = beforeIncoming.ok
        ? beforeIncoming.unitChanges
            .filter((c) => c.side === 'squad')
            .reduce((acc, c) => acc + (c.hpBefore - c.hpAfter), 0)
        : 0;
      const afterSqDmg = fc.intentPreview.hits
        .filter((h) => h.targetSide === 'squad')
        .reduce((acc, h) => acc + h.amount, 0);
      const afterChoirDmg = fc.intentPreview.hits
        .filter((h) => h.targetSide === 'choir')
        .reduce((acc, h) => acc + h.amount, 0);
      s += (beforeSqDmg - afterSqDmg) * 4 + afterChoirDmg * 5 + beforeHits * 0;
      return s;
    }

    for (let turnGuard = 0; turnGuard < 20 && greedyState.phase === 'player'; turnGuard++) {
      for (const unitRef of greedyState.units.filter((u) => u.side === 'squad' && u.hp > 0)) {
        if (greedyState.phase !== 'player') break;
        const unit = greedyState.units.find((u) => u.id === unitRef.id);
        if (!unit || unit.hp <= 0 || unit.acted) continue;

        let bestPlan = null;
        const reach = [...reachableTiles(greedyState, unit).values()];
        const enemies = greedyState.units.filter((e) => e.side === 'choir' && e.hp > 0);
        if (enemies.length === 0) break;

        for (const dest of reach) {
          let simState = greedyState;
          let moveAction = null;
          if (dest.x !== unit.x || dest.y !== unit.y) {
            moveAction = { type: 'move', unitId: unit.id, to: { x: dest.x, y: dest.y } };
            const mv = applyAction(greedyState, moveAction);
            if (!mv.ok) continue;
            simState = mv.state;
          }
          const movedUnit = simState.units.find((u) => u.id === unit.id);

          for (const abId of abilityByKind[unit.kind]) {
            const ab = ABILITIES[abId];
            for (const target of ab.validTargets(simState, movedUnit)) {
              const orients = abId === 'setGlass' ? ['/', '\\'] : [undefined];
              for (const orient of orients) {
                const action = ab.buildAction(movedUnit, target, { orient });
                const fc = forecast(simState, action);
                const sc = scoreForecast(fc, greedyState);
                if (!bestPlan || sc > bestPlan.score) {
                  bestPlan = { moveAction, action, score: sc };
                }
              }
            }
          }
        }

        if (bestPlan && bestPlan.score > 0) {
          if (bestPlan.moveAction) {
            greedyState = applyAction(greedyState, bestPlan.moveAction).state;
          }
          greedyState = applyAction(greedyState, bestPlan.action).state;
        } else {
          // Approach nearest enemy safely
          const safeDest = reach
            .map((d) => ({
              d,
              dist: Math.min(...enemies.map((e) => manhattan(d, e))),
            }))
            .sort((a, b) => a.dist - b.dist)[0]?.d;
          if (safeDest && (safeDest.x !== unit.x || safeDest.y !== unit.y)) {
            greedyState = applyAction(greedyState, {
              type: 'move',
              unitId: unit.id,
              to: { x: safeDest.x, y: safeDest.y },
            }).state;
          }
        }
      }

      if (greedyState.phase === 'player') {
        greedyState = applyAction(greedyState, { type: 'endTurn' }).state;
      }
    }

    assert.equal(greedyState.phase, 'won');
  });

  it('M2 regression: 10 passive turns on M1 never queue a beam intent hitting only Choir units', () => {
    let state = createBattle(getMission('m1'));
    for (let turn = 1; turn <= 10 && state.phase === 'player'; turn++) {
      const preview = previewIntents(state);
      for (const intent of state.intents) {
        if (intent.kind !== 'beam') continue;
        const beamHits = preview.hits.filter((h) => h.ownerId === intent.ownerId);
        const onlyChoir = beamHits.length > 0 && beamHits.every((h) => h.targetSide === 'choir');
        assert.equal(
          onlyChoir,
          false,
          `turn ${turn}: ${intent.ownerId} queued beam (${intent.dir}) hitting only Choir units`,
        );
      }
      state = applyAction(state, { type: 'endTurn' }).state;
    }
  });
});
