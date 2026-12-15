import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { boardFrom } from './fixtures.mjs';
import { applyAction } from '../game/src/rules/battleState.js';
import { forecast, previewIntents } from '../game/src/rules/combatForecast.js';

describe('T4 Forecast == resolution and Rules purity', () => {
  it('forecast matches applyAction across 20+ scripted actions and all 8 abilities', () => {
    const scenarios = [
      // 1. Move
      {
        state: boardFrom(['.....'], [{ id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 }]),
        action: { type: 'move', unitId: 'ysolde', to: { x: 2, y: 0 } },
      },
      // 2. Bash into floor
      {
        state: boardFrom(['....'], [
          { id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 },
          { id: 'e1', kind: 'cogHound', x: 1, y: 0 },
        ]),
        action: { type: 'ability', unitId: 'ysolde', ability: 'bash', target: { x: 1, y: 0 } },
      },
      // 3. Bash high ground +1 into chasm
      {
        state: boardFrom(['^.~.'], [
          { id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 },
          { id: 'e1', kind: 'cogHound', x: 1, y: 0 },
        ]),
        action: { type: 'ability', unitId: 'ysolde', ability: 'bash', target: { x: 1, y: 0 } },
      },
      // 4. Bash Heavy Bash upgrade vs Bell Golem armor
      {
        state: boardFrom(['...#'], [
          { id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 },
          { id: 'g1', kind: 'bellGolem', x: 1, y: 0 },
        ], { upgrades: ['heavyBash'] }),
        action: { type: 'ability', unitId: 'ysolde', ability: 'bash', target: { x: 1, y: 0 } },
      },
      // 5. Bash Long Bash upgrade colliding with ally unit
      {
        state: boardFrom(['....'], [
          { id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 },
          { id: 'e1', kind: 'cogHound', x: 1, y: 0 },
          { id: 'e2', kind: 'cogHound', x: 3, y: 0 },
        ], { upgrades: ['longBash'] }),
        action: { type: 'ability', unitId: 'ysolde', ability: 'bash', target: { x: 1, y: 0 } },
      },
      // 6. Bulwark self
      {
        state: boardFrom(['...'], [{ id: 'ysolde', kind: 'shieldwright', x: 1, y: 0 }]),
        action: { type: 'ability', unitId: 'ysolde', ability: 'bulwark', target: { x: 1, y: 0 } },
      },
      // 7. Turn Glass
      {
        state: boardFrom(['../'], [{ id: 'tamsin', kind: 'glasswright', x: 0, y: 0 }]),
        action: { type: 'ability', unitId: 'tamsin', ability: 'turnGlass', target: { x: 2, y: 0 } },
      },
      // 8. Turn Glass Far Hand upgrade (range 5)
      {
        state: boardFrom(['.....\\'], [{ id: 'tamsin', kind: 'glasswright', x: 0, y: 0 }], { upgrades: ['farHand'] }),
        action: { type: 'ability', unitId: 'tamsin', ability: 'turnGlass', target: { x: 5, y: 0 } },
      },
      // 9. Set Glass
      {
        state: boardFrom(['....'], [{ id: 'tamsin', kind: 'glasswright', x: 0, y: 0 }]),
        action: { type: 'ability', unitId: 'tamsin', ability: 'setGlass', target: { x: 2, y: 0 }, orient: '\\' },
      },
      // 10. Charge dash empty tile
      {
        state: boardFrom(['.....'], [{ id: 'oduya', kind: 'hooklancer', x: 0, y: 0 }]),
        action: { type: 'ability', unitId: 'oduya', ability: 'charge', target: { x: 4, y: 0 } },
      },
      // 11. Charge hit enemy + push into pillar
      {
        state: boardFrom(['....#'], [
          { id: 'oduya', kind: 'hooklancer', x: 0, y: 0 },
          { id: 'e1', kind: 'cogHound', x: 3, y: 0 },
        ]),
        action: { type: 'ability', unitId: 'oduya', ability: 'charge', target: { x: 3, y: 0 } },
      },
      // 12. Charge from terrace high ground + Trample upgrade
      {
        state: boardFrom(['.^^..'], [
          { id: 'oduya', kind: 'hooklancer', x: 0, y: 0 },
          { id: 'e1', kind: 'cogHound', x: 3, y: 0 },
        ], { upgrades: ['trample'] }),
        action: { type: 'ability', unitId: 'oduya', ability: 'charge', target: { x: 3, y: 0 } },
      },
      // 13. Charge into Bell Golem
      {
        state: boardFrom(['....'], [
          { id: 'oduya', kind: 'hooklancer', x: 0, y: 0 },
          { id: 'g1', kind: 'bellGolem', x: 2, y: 0 },
        ]),
        action: { type: 'ability', unitId: 'oduya', ability: 'charge', target: { x: 2, y: 0 } },
      },
      // 14. Hook pull across floor
      {
        state: boardFrom(['.....'], [
          { id: 'oduya', kind: 'hooklancer', x: 0, y: 0 },
          { id: 'e1', kind: 'cogHound', x: 4, y: 0 },
        ]),
        action: { type: 'ability', unitId: 'oduya', ability: 'hook', target: { x: 4, y: 0 } },
      },
      // 15. Hook pull over chasm -> enemy falls!
      {
        state: boardFrom(['.~..'], [
          { id: 'oduya', kind: 'hooklancer', x: 0, y: 0 },
          { id: 'e1', kind: 'cogHound', x: 3, y: 0 },
        ]),
        action: { type: 'ability', unitId: 'oduya', ability: 'hook', target: { x: 3, y: 0 } },
      },
      // 16. Hook Long Hook upgrade range 6
      {
        state: boardFrom(['.......'], [
          { id: 'oduya', kind: 'hooklancer', x: 0, y: 0 },
          { id: 'e1', kind: 'cogHound', x: 6, y: 0 },
        ], { upgrades: ['longHook'] }),
        action: { type: 'ability', unitId: 'oduya', ability: 'hook', target: { x: 6, y: 0 } },
      },
      // 17. Sunshot hitting enemy + ally (friendly fire warning)
      {
        state: boardFrom(['.....'], [
          { id: 'pell', kind: 'sunseer', x: 0, y: 0 },
          { id: 'ysolde', kind: 'shieldwright', x: 2, y: 0 },
          { id: 'e1', kind: 'cogHound', x: 4, y: 0 },
        ]),
        action: { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 1, y: 0 } },
      },
      // 18. Sunshot Focused Lens + mirror + coil + bridge
      {
        state: boardFrom(['..=/', '...c', '..=.'], [
          { id: 'pell', kind: 'sunseer', x: 0, y: 0 },
          { id: 'e1', kind: 'cogHound', x: 2, y: 0 },
          { id: 'e2', kind: 'cogHound', x: 2, y: 1 },
        ], { upgrades: ['focusedLens'] }),
        action: { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 3, y: 0 } },
      },
      // 19. Sunshot Kindred Light skips ally
      {
        state: boardFrom(['....'], [
          { id: 'pell', kind: 'sunseer', x: 0, y: 0 },
          { id: 'ysolde', kind: 'shieldwright', x: 1, y: 0 },
          { id: 'e1', kind: 'cogHound', x: 3, y: 0 },
        ], { upgrades: ['kindredLight'] }),
        action: { type: 'ability', unitId: 'pell', ability: 'sunshot', target: { x: 2, y: 0 } },
      },
      // 20. Swap with ally
      {
        state: boardFrom(['....'], [
          { id: 'pell', kind: 'sunseer', x: 0, y: 0 },
          { id: 'ysolde', kind: 'shieldwright', x: 3, y: 0 },
        ]),
        action: { type: 'ability', unitId: 'pell', ability: 'swap', target: { x: 3, y: 0 } },
      },
      // 21. Bash on Relay / Hand structure
      {
        state: boardFrom(['.R.'], [{ id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 }]),
        action: { type: 'ability', unitId: 'ysolde', ability: 'bash', target: { x: 1, y: 0 } },
      },
      // 22. Turn Glass affects queued intent preview
      {
        state: boardFrom(
          ['../.', '....', '....'],
          [
            { id: 'tamsin', kind: 'glasswright', x: 0, y: 0 },
            { id: 's1', kind: 'lensSentinel', x: 0, y: 1 },
            { id: 'e1', kind: 'cogHound', x: 2, y: 2 },
          ],
          {
            intents: [{ ownerId: 's1', order: 1, kind: 'beam', dir: 'E', damage: 2 }],
          },
        ),
        action: { type: 'ability', unitId: 'tamsin', ability: 'turnGlass', target: { x: 2, y: 0 } },
      },
    ];

    assert.ok(scenarios.length >= 20);

    for (let i = 0; i < scenarios.length; i++) {
      const { state, action } = scenarios[i];
      const fc = forecast(state, action);
      const res = applyAction(state, action);
      assert.equal(fc.ok, true, `scenario ${i + 1} forecast ok`);
      assert.equal(res.ok, true, `scenario ${i + 1} applyAction ok`);

      for (let uIdx = 0; uIdx < res.state.units.length; uIdx++) {
        const fu = fc.stateAfter.units[uIdx];
        const ru = res.state.units[uIdx];
        assert.equal(fu.hp, ru.hp, `scenario ${i + 1} unit ${ru.id} hp`);
        assert.equal(fu.x, ru.x, `scenario ${i + 1} unit ${ru.id} x`);
        assert.equal(fu.y, ru.y, `scenario ${i + 1} unit ${ru.id} y`);
        assert.equal(fu.alive, ru.alive, `scenario ${i + 1} unit ${ru.id} alive`);
      }
      for (let sIdx = 0; sIdx < res.state.structures.length; sIdx++) {
        assert.equal(fc.stateAfter.structures[sIdx].hp, res.state.structures[sIdx].hp, `scenario ${i + 1} struct hp`);
      }
    }
  });

  it('Set Glass charges 0 refused and undoMove after act refused', () => {
    const s1 = boardFrom(['...'], [
      { id: 'tamsin', kind: 'glasswright', x: 0, y: 0, charges: { setGlass: 0 } },
    ]);
    const r1 = applyAction(s1, {
      type: 'ability',
      unitId: 'tamsin',
      ability: 'setGlass',
      target: { x: 1, y: 0 },
      orient: '/',
    });
    assert.equal(r1.ok, false);
    assert.equal(r1.reason, 'No charges left');

    const s2 = boardFrom(['....'], [{ id: 'ysolde', kind: 'shieldwright', x: 0, y: 0 }]);
    const moved = applyAction(s2, { type: 'move', unitId: 'ysolde', to: { x: 1, y: 0 } });
    assert.equal(moved.ok, true);
    const acted = applyAction(moved.state, {
      type: 'ability',
      unitId: 'ysolde',
      ability: 'bulwark',
      target: { x: 1, y: 0 },
    });
    assert.equal(acted.ok, true);
    const undo = applyAction(acted.state, { type: 'undoMove', unitId: 'ysolde' });
    assert.equal(undo.ok, false);
    assert.equal(undo.reason, 'Cannot undo after acting');

    // Undo before acting works cleanly
    const undoOk = applyAction(moved.state, { type: 'undoMove', unitId: 'ysolde' });
    assert.equal(undoOk.ok, true);
    assert.equal(undoOk.state.units[0].x, 0);
    assert.equal(undoOk.state.units[0].moved, false);
  });

  it('previewIntents equals actual endTurn intent resolution across 10 states', () => {
    const states = [
      // 1. Hound bite
      boardFrom(['...'], [
        { id: 'ysolde', kind: 'shieldwright', x: 1, y: 0 },
        { id: 'e1', kind: 'cogHound', x: 0, y: 0 },
      ], { intents: [{ ownerId: 'e1', order: 1, kind: 'bite', rel: { dx: 1, dy: 0 }, damage: 2 }] }),
      // 2. Golem toll + push into pillar
      boardFrom(['..#'], [
        { id: 'g1', kind: 'bellGolem', x: 0, y: 0 },
        { id: 'ysolde', kind: 'shieldwright', x: 1, y: 0 },
      ], { intents: [{ ownerId: 'g1', order: 1, kind: 'toll', rel: { dx: 1, dy: 0 }, damage: 3 }] }),
      // 3. Sentinel beam through mirror hitting 2 units
      boardFrom(['../.', '....', '....'], [
        { id: 's1', kind: 'lensSentinel', x: 0, y: 0 },
        { id: 'ysolde', kind: 'shieldwright', x: 2, y: 1 },
        { id: 'e1', kind: 'cogHound', x: 2, y: 2 },
      ], { intents: [{ ownerId: 's1', order: 1, kind: 'beam', dir: 'E', damage: 2 }] }),
      // 4. Sentinel beam reflected by Ysolde Bulwark
      boardFrom(['....'], [
        { id: 's1', kind: 'lensSentinel', x: 0, y: 0 },
        { id: 'ysolde', kind: 'shieldwright', x: 3, y: 0, bulwark: true },
      ], { intents: [{ ownerId: 's1', order: 1, kind: 'beam', dir: 'E', damage: 2 }] }),
      // 5. Pylon beam into coil chain
      boardFrom(['P..c.', '....'], [
        { id: 'ysolde', kind: 'shieldwright', x: 3, y: 1 },
      ], { meta: { pylonDirs: ['E'] }, intents: [{ ownerId: 'pylon1', order: 1, kind: 'pylonBeam', dir: 'E', damage: 3 }] }),
      // 6. Spark moth attacks relay
      boardFrom(['.R.'], [
        { id: 'm1', kind: 'sparkMoth', x: 0, y: 0 },
      ], { intents: [{ ownerId: 'm1', order: 1, kind: 'spark', rel: { dx: 1, dy: 0 }, damage: 2 }] }),
      // 7. Two intents where #1 kills target before #2
      boardFrom(['...'], [
        { id: 'e1', kind: 'cogHound', x: 0, y: 0 },
        { id: 'pell', kind: 'sunseer', x: 1, y: 0, hp: 2 },
        { id: 'e2', kind: 'cogHound', x: 2, y: 0 },
      ], {
        intents: [
          { ownerId: 'e1', order: 1, kind: 'bite', rel: { dx: 1, dy: 0 }, damage: 2 },
          { ownerId: 'e2', order: 2, kind: 'bite', rel: { dx: -1, dy: 0 }, damage: 2 },
        ],
      }),
      // 8. Boss hand 2x2 slam
      boardFrom(['....', '....', '....'], [
        { id: 'ysolde', kind: 'shieldwright', x: 1, y: 1 },
        { id: 'pell', kind: 'sunseer', x: 2, y: 2 },
      ], {
        structures: [{ id: 'handL', kind: 'hand', x: 0, y: 0 }],
        intents: [{
          ownerId: 'handL',
          order: 1,
          kind: 'slam',
          area: [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 2 }],
          damage: 3,
        }],
      }),
      // 9. Boss Gaze reflected into Eye
      boardFrom(['BBBEEEEBBB', '..........', '..........'], [
        { id: 'ysolde', kind: 'shieldwright', x: 4, y: 2, bulwark: true },
      ], { intents: [{ ownerId: 'eye', order: 1, kind: 'gaze', column: 4, damage: 4 }] }),
      // 10. Dead intent owner cancelled
      boardFrom(['...'], [
        { id: 'e1', kind: 'cogHound', x: 0, y: 0, hp: 0, alive: false },
        { id: 'ysolde', kind: 'shieldwright', x: 1, y: 0 },
      ], { intents: [{ ownerId: 'e1', order: 1, kind: 'bite', rel: { dx: 1, dy: 0 }, damage: 2 }] }),
    ];

    for (let i = 0; i < states.length; i++) {
      const preview = previewIntents(states[i]);
      const actual = applyAction(states[i], { type: 'endTurn' });
      assert.equal(actual.ok, true);

      const resolvedHits = actual.events
        .filter((e) => e.e === 'hit')
        .map((e) => ({ targetId: e.targetId, amount: e.amount, hpAfter: e.hpAfter }));
      const previewHits = preview.hits.map((h) => ({
        targetId: h.targetId,
        amount: h.amount,
        hpAfter: h.hpAfter,
      }));
      assert.deepEqual(previewHits, resolvedHits, `intent state ${i + 1} hits mismatch`);
    }
  });

  it('game/src/rules/ contains no Math.random, Date, or DOM references', () => {
    const rulesDir = join(process.cwd(), 'game', 'src', 'rules');
    const files = readdirSync(rulesDir).filter((f) => f.endsWith('.js'));
    assert.ok(files.length >= 12);
    for (const file of files) {
      const src = readFileSync(join(rulesDir, file), 'utf8');
      assert.equal(/Math\.random|\bDate\b|\bwindow\b|\bdocument\b/.test(src), false, `purity violation in ${file}`);
    }
  });
});
