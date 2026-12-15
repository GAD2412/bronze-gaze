/**
 * Enemy/structure/boss intent representation, resolution, re-aiming, and spawn handling.
 */

import {
  dirFromDelta,
  inBounds,
  structureAt,
  tileAt,
  unitAt,
} from './battlefield.js';
import { computeAttackDamage } from './unitAbilities.js';
import { pushUnit } from './displacement.js';
import { traceBeam } from './beamTracer.js';
import { createUnit } from './unitRoster.js';

/**
 * Resolves all queued enemy/pylon/boss intents in order on state (mutates state).
 * Shared by turnOrder/endTurn and combatForecast.previewIntents so preview == resolution.
 * @param {any} state
 * @param {any[]} [events]
 */
export function resolveQueuedIntents(state, events = []) {
  const ordered = [...state.intents].sort(
    (a, b) => a.order - b.order || String(a.ownerId).localeCompare(String(b.ownerId)),
  );

  for (const intent of ordered) {
    const unitOwner = state.units.find(
      (u) => u.id === intent.ownerId && u.hp > 0 && u.alive !== false,
    );
    const structOwner = state.structures.find(
      (s) => s.id === intent.ownerId && s.hp > 0,
    );
    const owner = unitOwner || structOwner;
    if (!owner) continue;

    if (intent.kind === 'bite' || intent.kind === 'toll' || intent.kind === 'spark') {
      const tx = owner.x + (intent.rel?.dx ?? 0);
      const ty = owner.y + (intent.rel?.dy ?? 0);
      if (inBounds(state.board, tx, ty)) {
        const targetUnit = unitAt(state, tx, ty);
        const targetStruct = structureAt(state, tx, ty);
        const target = targetUnit || targetStruct;
        if (target) {
          const attackerTile =
            unitOwner && !unitOwner.flying ? tileAt(state.board, owner.x, owner.y) : null;
          const targetTile = tileAt(state.board, tx, ty);
          const label = intent.kind[0].toUpperCase() + intent.kind.slice(1);
          const { amount, reasons } = computeAttackDamage(
            attackerTile,
            target,
            intent.damage,
            targetTile,
            label,
          );
          target.hp = Math.max(0, target.hp - amount);
          events.push({
            e: 'hit',
            targetId: target.id,
            amount,
            hpAfter: target.hp,
            reasons,
            ownerId: intent.ownerId,
            order: intent.order,
          });
          if (target.hp <= 0) {
            if ('alive' in target) target.alive = false;
            events.push({
              e: 'death',
              unitId: target.id,
              ...(target.beamOnly !== undefined ? { structureKind: target.kind } : {}),
            });
          } else if (intent.kind === 'toll' && targetUnit) {
            const pushDir = dirFromDelta(intent.rel.dx, intent.rel.dy);
            if (pushDir) pushUnit(state, targetUnit, pushDir, 1, events);
          }
        }
      }
    } else if (intent.kind === 'beam' || intent.kind === 'pylonBeam' || intent.kind === 'gaze') {
      const origin =
        intent.kind === 'gaze'
          ? { x: intent.column, y: 0 }
          : { x: owner.x, y: owner.y };
      const dir = intent.kind === 'gaze' ? 'S' : intent.dir;
      const res = traceBeam(state, origin, dir, intent.damage, owner.id);
      for (const ev of res.events) {
        if (ev.e === 'hit' || ev.e === 'beamSegment') {
          events.push({ ...ev, ownerId: intent.ownerId, order: intent.order });
        } else {
          events.push(ev);
        }
      }
    } else if (intent.kind === 'slam') {
      for (const cell of intent.area || []) {
        if (!inBounds(state.board, cell.x, cell.y)) continue;
        const target = unitAt(state, cell.x, cell.y) || structureAt(state, cell.x, cell.y);
        if (!target) continue;
        const { amount, reasons } = computeAttackDamage(null, target, intent.damage, null);
        target.hp = Math.max(0, target.hp - amount);
        events.push({
          e: 'hit',
          targetId: target.id,
          amount,
          hpAfter: target.hp,
          reasons,
          ownerId: intent.ownerId,
          order: intent.order,
        });
        if (target.hp <= 0) {
          if ('alive' in target) target.alive = false;
          events.push({
            e: 'death',
            unitId: target.id,
            ...(target.beamOnly !== undefined ? { structureKind: target.kind } : {}),
          });
        }
      }
    }

    events.push({ e: 'intentResolved', ownerId: intent.ownerId, order: intent.order });
  }

  return events;
}

/**
 * Resolves telegraphed reinforcement spawns.
 * If a living unit or structure occupies the spawn tile, cancels the spawn and deals 1 damage.
 * @param {any} state
 * @param {any[]} [events]
 */
export function resolveSpawns(state, events = []) {
  for (const sp of state.spawns || []) {
    if (!inBounds(state.board, sp.x, sp.y)) continue;
    const blockerUnit = unitAt(state, sp.x, sp.y);
    const blockerStruct = structureAt(state, sp.x, sp.y);
    const blocker = blockerUnit || blockerStruct;

    if (blocker) {
      const dmg = blocker.beamOnly ? 0 : 1;
      blocker.hp = Math.max(0, blocker.hp - dmg);
      events.push({
        e: 'spawnBlocked',
        at: { x: sp.x, y: sp.y },
        targetId: blocker.id,
        amount: dmg,
      });
      if (dmg > 0) {
        events.push({
          e: 'hit',
          targetId: blocker.id,
          amount: dmg,
          hpAfter: blocker.hp,
          reasons: ['Spawn blocked 1'],
        });
      }
      if (blocker.hp <= 0) {
        if ('alive' in blocker) blocker.alive = false;
        events.push({
          e: 'death',
          unitId: blocker.id,
          ...(blocker.beamOnly !== undefined ? { structureKind: blocker.kind } : {}),
        });
      }
      continue;
    }

    const id = `e${state.units.length + 1}`;
    const unit = createUnit(sp.kind, { id, x: sp.x, y: sp.y });
    state.units.push(unit);
    events.push({ e: 'spawn', unitId: id, kind: sp.kind, at: { x: sp.x, y: sp.y } });
  }
  state.spawns = [];
  return events;
}

/**
 * Computes the current target tile(s) for an intent given the owner's current position.
 * Useful for UI overlays and tests checking re-aim after displacement.
 * @param {any} state
 * @param {any} intent
 */
export function getIntentTargets(state, intent) {
  const owner =
    state.units.find((u) => u.id === intent.ownerId && u.hp > 0 && u.alive !== false) ||
    state.structures.find((s) => s.id === intent.ownerId && s.hp > 0);
  if (!owner) return [];

  if (intent.kind === 'bite' || intent.kind === 'toll' || intent.kind === 'spark') {
    const x = owner.x + (intent.rel?.dx ?? 0);
    const y = owner.y + (intent.rel?.dy ?? 0);
    return inBounds(state.board, x, y) ? [{ x, y }] : [];
  }
  if (intent.kind === 'slam') {
    return (intent.area || []).filter((c) => inBounds(state.board, c.x, c.y));
  }
  if (intent.kind === 'beam' || intent.kind === 'pylonBeam' || intent.kind === 'gaze') {
    const origin = intent.kind === 'gaze' ? { x: intent.column, y: 0 } : { x: owner.x, y: owner.y };
    const dir = intent.kind === 'gaze' ? 'S' : intent.dir;
    const res = traceBeam(state, origin, dir, intent.damage, owner.id, { apply: false });
    return res.events.filter((e) => e.e === 'beamSegment');
  }
  return [];
}
