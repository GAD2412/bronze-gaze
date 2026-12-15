import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { boardFrom } from './fixtures.mjs';
import { traceBeam } from '../game/src/rules/beamTracer.js';
import { tileAt } from '../game/src/rules/battlefield.js';

describe('T3 Beams', () => {
  it('straight beam pierces multiple units and ignores armor', () => {
    const state = boardFrom(
      ['.....'],
      [
        { id: 'pell', kind: 'sunseer', x: 0, y: 0 },
        { id: 'golem', kind: 'bellGolem', x: 2, y: 0 }, // armor 1, hp 5
        { id: 'hound', kind: 'cogHound', x: 4, y: 0 }, // hp 3
      ],
    );
    const res = traceBeam(state, { x: 0, y: 0 }, 'E', 2, 'pell');
    assert.equal(state.units[1].hp, 3);
    assert.equal(state.units[2].hp, 1);
    assert.equal(res.hits.length, 2);
  });

  it('unit dying mid-beam does not stop beam; deaths apply after trace', () => {
    const state = boardFrom(
      ['....'],
      [
        { id: 'pell', kind: 'sunseer', x: 0, y: 0 },
        { id: 'h1', kind: 'cogHound', x: 1, y: 0, hp: 1 },
        { id: 'h2', kind: 'cogHound', x: 3, y: 0, hp: 2 },
      ],
    );
    const res = traceBeam(state, { x: 0, y: 0 }, 'E', 2, 'pell');
    assert.equal(state.units[1].hp, 0);
    assert.equal(state.units[2].hp, 0);
    const hitIndexes = res.events.map((e, i) => (e.e === 'hit' ? i : -1)).filter((i) => i >= 0);
    const deathIndexes = res.events.map((e, i) => (e.e === 'death' ? i : -1)).filter((i) => i >= 0);
    assert.equal(hitIndexes.length, 2);
    assert.equal(deathIndexes.length, 2);
    assert.ok(Math.max(...hitIndexes) < Math.min(...deathIndexes));
  });

  it('mirrors / and \\ reflect all 4 incoming directions accurately', () => {
    // / mirror: E->N, N->E, W->S, S->W
    const s1 = boardFrom(['./.', '...', '...']);
    assert.equal(traceBeam(s1, { x: 0, y: 0 }, 'E', 2, 's').events.find((e) => e.e === 'reflect').outDir, 'N');
    assert.equal(traceBeam(s1, { x: 1, y: 2 }, 'N', 2, 's').events.find((e) => e.e === 'reflect').outDir, 'E');
    assert.equal(traceBeam(s1, { x: 2, y: 0 }, 'W', 2, 's').events.find((e) => e.e === 'reflect').outDir, 'S');

    const s1b = boardFrom(['...', './.', '...']);
    assert.equal(traceBeam(s1b, { x: 1, y: 0 }, 'S', 2, 's').events.find((e) => e.e === 'reflect').outDir, 'W');

    // \ mirror: E->S, S->E, W->N, N->W
    const s2 = boardFrom(['...', '.\\.', '...']);
    assert.equal(traceBeam(s2, { x: 0, y: 1 }, 'E', 2, 's').events.find((e) => e.e === 'reflect').outDir, 'S');
    assert.equal(traceBeam(s2, { x: 1, y: 0 }, 'S', 2, 's').events.find((e) => e.e === 'reflect').outDir, 'E');
    assert.equal(traceBeam(s2, { x: 2, y: 1 }, 'W', 2, 's').events.find((e) => e.e === 'reflect').outDir, 'N');
    assert.equal(traceBeam(s2, { x: 1, y: 2 }, 'N', 2, 's').events.find((e) => e.e === 'reflect').outDir, 'W');
  });

  it('prism splits beam and prism into prism splits again', () => {
    const state = boardFrom(
      [
        '..*..',
        '..*..',
        '.....',
      ],
      [
        { id: 'hE', kind: 'cogHound', x: 4, y: 0 },
        { id: 'hW', kind: 'cogHound', x: 0, y: 0 },
        { id: 'hS', kind: 'cogHound', x: 2, y: 2 },
      ],
    );
    // Fire E from (0,1) -> hits prism at (2,1), splits N & S; N hits prism at (2,0), splits E & W!
    const res = traceBeam(state, { x: 0, y: 1 }, 'E', 2, 'pell');
    assert.equal(res.events.filter((e) => e.e === 'split').length, 2);
    assert.equal(state.units[0].hp, 1); // hE hit
    assert.equal(state.units[1].hp, 1); // hW hit
    assert.equal(state.units[2].hp, 1); // hS hit
  });

  it('mirror loop box terminates cleanly within 80 steps', () => {
    const state = boardFrom([
      './.\\.',
      '.....',
      '.....',
      '.\\./.',
    ]);
    const res = traceBeam(state, { x: 1, y: 2 }, 'N', 2, 'pell');
    assert.ok(res.events.filter((e) => e.e === 'reflect').length >= 4);
    assert.ok(res.events.filter((e) => e.e === 'beamSegment').length <= 80);
  });

  it('coil chain of 3 discharges each coil once and hits pylons', () => {
    const state = boardFrom(
      [
        '..ccc..',
        '....P..',
      ],
      [{ id: 'h1', kind: 'cogHound', x: 2, y: 1 }],
    );
    const res = traceBeam(state, { x: 0, y: 0 }, 'E', 2, 'pell');
    assert.equal(res.dischargedCoilsCount, 3);
    assert.equal(res.events.filter((e) => e.e === 'coilDischarge').length, 3);
    assert.equal(state.units[0].hp, 1); // adjacent to coil (2,0)
    const pylon = state.structures.find((s) => s.kind === 'pylon');
    assert.equal(pylon.hp, 1); // adjacent to coil (4,0)
  });

  it('bridge collapses after trace and drops shooter when beam reflects back (flier safe)', () => {
    const state = boardFrom(
      ['=.=..'],
      [
        { id: 'pell', kind: 'sunseer', x: 0, y: 0 },
        { id: 'moth', kind: 'sparkMoth', x: 2, y: 0, hp: 5 },
        { id: 'ysolde', kind: 'shieldwright', x: 4, y: 0, bulwark: true },
      ],
    );
    const res = traceBeam(state, { x: 0, y: 0 }, 'E', 2, 'pell');
    // Reflected off Bulwark at (4,0) back W over (2,0) and (0,0) -> both bridges collapse!
    assert.equal(tileAt(state.board, 0, 0).t, 'chasm');
    assert.equal(tileAt(state.board, 2, 0).t, 'chasm');
    assert.equal(state.units[0].hp, 0);
    assert.equal(state.units[0].alive, false);
    assert.equal(state.units[1].hp, 1); // moth took 2+2 beam dmg, survived bridge collapse!
    assert.equal(state.units[1].alive, true);
    assert.ok(res.events.some((e) => e.e === 'bridgeCollapse'));
    assert.ok(res.events.some((e) => e.e === 'fall' && e.unitId === 'pell'));
    assert.ok(!res.events.some((e) => e.e === 'fall' && e.unitId === 'moth'));
  });

  it('Bulwark reverses beam back to source and Shieldwright takes 0 damage', () => {
    const state = boardFrom(
      ['.....'],
      [
        { id: 's1', kind: 'lensSentinel', x: 0, y: 0 },
        { id: 'ysolde', kind: 'shieldwright', x: 3, y: 0, bulwark: true },
      ],
    );
    const res = traceBeam(state, { x: 0, y: 0 }, 'E', 2, 's1');
    assert.equal(state.units[1].hp, 7); // Ysolde took 0
    assert.equal(state.units[0].hp, 1); // Sentinel took 2 from reflected beam
    assert.ok(res.events.some((e) => e.e === 'reflect' && e.bulwark === true));
  });

  it('Colossus Eye hit only from row 1 going N in columns 3-6', () => {
    const state = boardFrom([
      'BBBEEEEBBB',
      '..........',
      '..........',
    ]);
    // Shooting N at x=2 hits colossus body -> 0 eye damage
    const rBody = traceBeam(state, { x: 2, y: 2 }, 'N', 4, 'ysolde');
    assert.equal(rBody.eyeHits.length, 0);
    assert.equal(state.structures[0].hp, 16);

    // Shooting N at x=4 hits eye -> 4 eye damage
    const rEye = traceBeam(state, { x: 4, y: 2 }, 'N', 4, 'ysolde');
    assert.equal(rEye.eyeHits.length, 1);
    assert.equal(state.structures[0].hp, 12);
  });

  it('friendly fire applies unless Kindred Light active', () => {
    const state = boardFrom(
      ['....'],
      [
        { id: 'pell', kind: 'sunseer', x: 0, y: 0 },
        { id: 'ysolde', kind: 'shieldwright', x: 2, y: 0 },
      ],
    );
    traceBeam(state, { x: 0, y: 0 }, 'E', 2, 'pell', { hurtAllies: true });
    assert.equal(state.units[1].hp, 5);

    traceBeam(state, { x: 0, y: 0 }, 'E', 2, 'pell', { hurtAllies: false });
    assert.equal(state.units[1].hp, 5);
  });
});
