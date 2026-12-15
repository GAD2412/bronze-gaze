/**
 * Deterministic push, pull, collision, and chasm-fall displacement mechanics.
 */

import { DIRS, TERRAIN, dirFromDelta, inBounds, manhattan, structureAt, tileAt, unitAt } from './battlefield.js';

function applyCollisionDamage(unit, events, collideEvent) {
  unit.hp = Math.max(0, unit.hp - 1);
  events.push(collideEvent);
  events.push({
    e: 'hit',
    targetId: unit.id,
    amount: 1,
    hpAfter: unit.hp,
    reasons: ['Collision 1'],
  });
  if (unit.hp <= 0) {
    unit.alive = false;
    events.push({ e: 'death', unitId: unit.id });
  }
}

/**
 * Pushes unit one tile at a time in dir up to distance tiles.
 * Stops on first blocker (dealing 1 collision damage ignoring armor to unit, and 1 to blocking unit)
 * or on falling into a chasm.
 * @param {any} state
 * @param {any} unit
 * @param {'N'|'E'|'S'|'W'} dir
 * @param {number} [distance]
 * @param {any[]} [events]
 */
export function pushUnit(state, unit, dir, distance = 1, events = []) {
  const delta = DIRS[dir];
  if (!delta) throw new Error(`Invalid push direction: ${dir}`);

  for (let step = 0; step < distance; step++) {
    if (unit.hp <= 0 || unit.alive === false) break;

    const nx = unit.x + delta.dx;
    const ny = unit.y + delta.dy;

    if (!inBounds(state.board, nx, ny)) {
      applyCollisionDamage(unit, events, {
        e: 'collide',
        unitId: unit.id,
        amount: 1,
        at: { x: unit.x, y: unit.y },
        reason: 'Board edge',
      });
      break;
    }

    const blocker = unitAt(state, nx, ny);
    if (blocker && blocker.id !== unit.id) {
      unit.hp = Math.max(0, unit.hp - 1);
      blocker.hp = Math.max(0, blocker.hp - 1);
      events.push({
        e: 'collide',
        unitId: unit.id,
        otherId: blocker.id,
        amount: 1,
        at: { x: nx, y: ny },
      });
      events.push({
        e: 'hit',
        targetId: unit.id,
        amount: 1,
        hpAfter: unit.hp,
        reasons: ['Collision 1'],
      });
      events.push({
        e: 'hit',
        targetId: blocker.id,
        amount: 1,
        hpAfter: blocker.hp,
        reasons: ['Collision 1'],
      });
      if (unit.hp <= 0) {
        unit.alive = false;
        events.push({ e: 'death', unitId: unit.id });
      }
      if (blocker.hp <= 0) {
        blocker.alive = false;
        events.push({ e: 'death', unitId: blocker.id });
      }
      break;
    }

    const struct = structureAt(state, nx, ny);
    if (struct) {
      applyCollisionDamage(unit, events, {
        e: 'collide',
        unitId: unit.id,
        structureId: struct.id,
        amount: 1,
        at: { x: nx, y: ny },
      });
      break;
    }

    const tile = tileAt(state.board, nx, ny);
    if (tile.t === 'chasm') {
      const from = { x: unit.x, y: unit.y };
      unit.x = nx;
      unit.y = ny;
      events.push({ e: 'push', unitId: unit.id, from, to: { x: nx, y: ny } });
      if (!unit.flying && unit.side !== 'boss') {
        unit.hp = 0;
        unit.alive = false;
        events.push({ e: 'fall', unitId: unit.id, at: { x: nx, y: ny } });
        events.push({ e: 'death', unitId: unit.id });
        break;
      }
      continue;
    }

    if (TERRAIN[tile.t].blocksMove) {
      applyCollisionDamage(unit, events, {
        e: 'collide',
        unitId: unit.id,
        tile: tile.t,
        amount: 1,
        at: { x: nx, y: ny },
      });
      break;
    }

    const from = { x: unit.x, y: unit.y };
    unit.x = nx;
    unit.y = ny;
    events.push({ e: 'push', unitId: unit.id, from, to: { x: nx, y: ny } });
  }

  return events;
}

/**
 * Pulls unit toward pullerPos along the cardinal axis until adjacent (distance 1) or blocked.
 * @param {any} state
 * @param {any} unit
 * @param {{ x: number, y: number }} pullerPos
 * @param {any[]} [events]
 */
export function pullUnit(state, unit, pullerPos, events = []) {
  const dist = manhattan(unit, pullerPos);
  if (dist <= 1) return events;
  const dir = dirFromDelta(pullerPos.x - unit.x, pullerPos.y - unit.y);
  if (!dir) return events;
  return pushUnit(state, unit, dir, dist - 1, events);
}
