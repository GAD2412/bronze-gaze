import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildShotScene } from '../game/src/shots.js';
import { summarizeEnemyEvents } from '../game/src/ui/forecastPanel.js';
import { UPGRADE_PAIRS } from '../game/src/campaign/campaignProgression.js';

describe('T11 M10 UI, Shots, and Upgrade Regressions', () => {
  it('summarizeEnemyEvents builds concise ENEMY ACTION lines without duplicating reflected Eye hit', () => {
    const sc = buildShotScene('boss_crack');
    const summary = summarizeEnemyEvents(sc.events, sc.state);
    assert.ok(summary.length >= 2, 'enemy phase summary has multiple entries');
    const gazeLines = summary.filter((x) => x.text.includes('Aurex Gaze'));
    assert.equal(gazeLines.length, 1, 'exactly one consolidated Aurex Gaze line');
    assert.ok(gazeLines[0].text.includes('Eye −4'), 'includes reflected Eye −4 outcome');
    assert.equal(
      summary.some((x) => x.text === 'Choir Strike → Aurex Eye −4'),
      false,
      'must not duplicate reflected Gaze hit as Choir Strike',
    );
  });

  it('all battle and UI ?shot= scenes resolve deterministically via real actions', () => {
    for (const id of ['title', 'campaign', 'victory', 'cover', 'hook', 'bridge_collapse', 'm3_coil', 'boss_crack', 'boss_phase3']) {
      const sc = buildShotScene(id);
      assert.ok(sc && sc.state && sc.state.board, `${id} produces valid state`);
      if (id === 'boss_phase3') {
        assert.equal(sc.animatingEnemyPhase, true, 'boss_phase3 runs in enemy phase');
        assert.equal(sc.state.boss.phase, 3, 'boss_phase3 legitimately reaches Phase 3');
        assert.ok(sc.events.some((e) => e.e === 'eyeHit' && e.amount >= 4), 'boss_phase3 has reflected Eye hit');
      }
      if (id === 'bridge_collapse') {
        assert.ok(sc.events.some((e) => e.e === 'bridgeCollapse'), 'bridge_collapse triggers real bridgeCollapse event');
        assert.ok(sc.events.some((e) => e.e === 'fall'), 'bridge_collapse drops enemy unit');
      }
    }
  });

  it('every forge upgrade includes an explicit mechanical diff label', () => {
    for (const pair of Object.values(UPGRADE_PAIRS)) {
      for (const opt of pair.options) {
        assert.ok(typeof opt.diff === 'string' && opt.diff.includes('→'), `${opt.id} has Before → After diff`);
      }
    }
  });
});
