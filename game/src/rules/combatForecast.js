/**
 * Exact combat forecast and queued-intent preview computed via state cloning.
 * Guarantees preview == resolution by construction.
 */

import { applyAction, cloneState } from './battleState.js';
import { resolveQueuedIntents } from './enemyIntent.js';

/**
 * Previews all currently queued intents on a clone of state without committing.
 * @param {any} state
 */
export function previewIntents(state) {
  const sim = cloneState(state);
  const events = [];
  resolveQueuedIntents(sim, events);

  const hits = [];
  const beamSegments = [];
  const collapsedBridges = [];
  const falls = [];
  const deaths = [];

  for (const ev of events) {
    if (ev.e === 'hit') {
      const target =
        state.units.find((u) => u.id === ev.targetId) ||
        state.structures.find((s) => s.id === ev.targetId);
      hits.push({
        ownerId: ev.ownerId ?? null,
        order: ev.order ?? null,
        targetId: ev.targetId,
        targetName: target?.name ?? ev.targetId,
        targetSide: target?.side ?? 'structure',
        amount: ev.amount,
        hpBefore: target?.hp ?? 0,
        hpAfter: ev.hpAfter,
        killed: ev.hpAfter <= 0,
        reasons: ev.reasons || [],
      });
    } else if (ev.e === 'beamSegment') {
      beamSegments.push(ev);
    } else if (ev.e === 'bridgeCollapse') {
      collapsedBridges.push(ev.at);
    } else if (ev.e === 'fall') {
      falls.push(ev.unitId);
    } else if (ev.e === 'death') {
      deaths.push(ev.unitId);
    }
  }

  return {
    hits,
    beamSegments,
    collapsedBridges,
    falls,
    deaths,
    events,
    stateAfter: sim,
  };
}

function describeDisplacement(before, after, action, state) {
  const dx = after.x - before.x;
  const dy = after.y - before.y;
  const dist = Math.abs(dx) + Math.abs(dy);
  if (dist === 0) return null;
  if (action.ability === 'swap') return 'Swapped positions';
  if (action.ability === 'hook') {
    const actor = state.units.find((u) => u.id === action.unitId);
    return `Pulled ${dist} tile${dist === 1 ? '' : 's'} toward ${actor?.name || 'Oduya'}`;
  }
  if (action.type === 'ability' && action.unitId === before.id) return null;
  const dirWord = dy < 0 ? 'north' : dx > 0 ? 'east' : dy > 0 ? 'south' : 'west';
  return `Pushed ${dist} tile${dist === 1 ? '' : 's'} ${dirWord}`;
}

/**
 * Forecasts any player action by executing applyAction on state (which clones internally)
 * and summarizing unit/structure changes, warnings, and post-action intent impacts.
 * @param {any} state
 * @param {any} action
 */
export function forecast(state, action) {
  const res = applyAction(state, action);
  if (!res.ok) {
    return { ok: false, reason: res.reason };
  }

  const next = res.state;
  const events = res.events;

  const hitReasonsByTarget = new Map();
  const fellIds = new Set();
  const pushedToByUnit = new Map();
  let coilChains = 0;
  let eyeDamage = 0;
  const collapsedBridges = [];

  for (const ev of events) {
    if (ev.e === 'hit') {
      const list = hitReasonsByTarget.get(ev.targetId) || [];
      list.push(...(ev.reasons || []));
      hitReasonsByTarget.set(ev.targetId, list);
    } else if (ev.e === 'fall') {
      fellIds.add(ev.unitId);
    } else if (ev.e === 'push') {
      pushedToByUnit.set(ev.unitId, ev.to);
    } else if (ev.e === 'coilDischarge') {
      coilChains += 1;
    } else if (ev.e === 'bridgeCollapse') {
      collapsedBridges.push(ev.at);
    } else if (ev.e === 'eyeHit') {
      eyeDamage += ev.amount;
    }
  }

  const unitChanges = [];
  let friendlyFire = false;

  for (let i = 0; i < state.units.length; i++) {
    const before = state.units[i];
    const after = next.units[i];
    const hpChanged = before.hp !== after.hp;
    const posChanged = before.x !== after.x || before.y !== after.y;
    const fell = fellIds.has(before.id);
    const reasons = hitReasonsByTarget.get(before.id) || [];

    if (hpChanged || posChanged || fell || reasons.length > 0) {
      const isFriendlyDmg =
        before.side === 'squad' &&
        (after.hp < before.hp || fell || reasons.length > 0);
      if (isFriendlyDmg) friendlyFire = true;

      unitChanges.push({
        id: before.id,
        name: before.name,
        side: before.side,
        hpBefore: before.hp,
        hpAfter: after.hp,
        maxHp: before.maxHp,
        killed: before.hp > 0 && after.hp <= 0,
        fell,
        pushedTo: pushedToByUnit.get(before.id) || null,
        displacementText: pushedToByUnit.has(before.id) || action.ability === 'swap'
          ? describeDisplacement(before, after, action, state)
          : null,
        posAfter: { x: after.x, y: after.y },
        friendlyFire: isFriendlyDmg,
        reasons,
      });
    }
  }

  const structureChanges = [];
  for (let i = 0; i < state.structures.length; i++) {
    const before = state.structures[i];
    const after = next.structures[i];
    const reasons = hitReasonsByTarget.get(before.id) || [];
    if (before.hp !== after.hp || reasons.length > 0) {
      structureChanges.push({
        id: before.id,
        kind: before.kind,
        name: before.name,
        hpBefore: before.hp,
        hpAfter: after.hp,
        maxHp: before.maxHp,
        destroyed: before.hp > 0 && after.hp <= 0,
        reasons,
      });
    }
  }

  const intentPreview = previewIntents(next);

  return {
    ok: true,
    unitChanges,
    structureChanges,
    coilChains,
    collapsedBridges,
    eyeDamage,
    friendlyFire,
    intentPreview,
    events,
    stateAfter: next,
  };
}
