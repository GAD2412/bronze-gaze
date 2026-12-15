/**
 * Deterministic Dijkstra reachability, path reconstruction, and ray marching.
 */

import { DIRS, inBounds, moveStepCost, neighbors, structureAt, unitAt } from './battlefield.js';

export function keyOf(x, y) {
  return `${x},${y}`;
}

/**
 * Computes all tiles unit can reach within its MOV budget using Dijkstra on 4-neighbours.
 * Units can pass through allies (same side) but cannot end on them; enemies and structures block travel.
 * Returns a Map<"x,y", { x, y, cost, prev, path }> containing only valid destination tiles (including unit's own tile).
 * @param {any} state
 * @param {any} unit
 */
export function reachableTiles(state, unit) {
  const { board } = state;
  const startKey = keyOf(unit.x, unit.y);
  const best = new Map();
  const startNode = {
    x: unit.x,
    y: unit.y,
    cost: 0,
    prev: null,
    path: [{ x: unit.x, y: unit.y }],
  };
  best.set(startKey, startNode);

  const queue = [startNode];
  const visited = new Set();

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost || a.y - b.y || a.x - b.x);
    const cur = queue.shift();
    const curKey = keyOf(cur.x, cur.y);
    if (visited.has(curKey)) continue;
    visited.add(curKey);

    for (const next of neighbors(board, cur.x, cur.y)) {
      const stepCost = moveStepCost(board, cur.x, cur.y, next.x, next.y, unit.flying);
      if (!Number.isFinite(stepCost)) continue;
      const newCost = cur.cost + stepCost;
      if (newCost > unit.mov) continue;

      if (structureAt(state, next.x, next.y)) continue;
      const occupant = unitAt(state, next.x, next.y);
      if (occupant && occupant.id !== unit.id && occupant.side !== unit.side) continue;

      const nKey = keyOf(next.x, next.y);
      const prevBest = best.get(nKey);
      if (!prevBest || newCost < prevBest.cost) {
        const node = {
          x: next.x,
          y: next.y,
          cost: newCost,
          prev: curKey,
          path: [...cur.path, { x: next.x, y: next.y }],
        };
        best.set(nKey, node);
        queue.push(node);
      }
    }
  }

  // Allies may be passed through, never ended on.
  for (const other of state.units) {
    if (other.hp > 0 && other.alive !== false && other.id !== unit.id && other.side === unit.side) {
      best.delete(keyOf(other.x, other.y));
    }
  }

  return best;
}

/**
 * Returns the path [{ x, y }, ...] from unit's start tile to dest, or null if unreachable.
 * @param {Map<string, any>} reachable
 * @param {{ x: number, y: number }} dest
 */
export function pathTo(reachable, dest) {
  const entry = reachable.get(keyOf(dest.x, dest.y));
  return entry ? entry.path : null;
}

/**
 * Steps in a cardinal direction up to maxDist tiles while in bounds.
 * @param {any} board
 * @param {{ x: number, y: number }} origin
 * @param {'N'|'E'|'S'|'W'} dir
 * @param {number} maxDist
 */
export function straightLine(board, origin, dir, maxDist) {
  const { dx, dy } = DIRS[dir];
  const out = [];
  for (let dist = 1; dist <= maxDist; dist++) {
    const x = origin.x + dx * dist;
    const y = origin.y + dy * dist;
    if (!inBounds(board, x, y)) break;
    out.push({ x, y, dist });
  }
  return out;
}
