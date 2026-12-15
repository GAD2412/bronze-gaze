/**
 * Boss AUREX, the Sleeping Colossus: 3-phase thresholds, Hand Slam 2x2 telegraphs,
 * Eye Gaze cadence & column selection, shutter break, and Phase 2+ Hound spawns.
 */

import { inBounds, manhattan } from './battlefield.js';
import { traceBeam } from './beamTracer.js';

const EDGE_SPAWN_SPOTS = [
  { x: 0, y: 3 },
  { x: 9, y: 3 },
  { x: 0, y: 5 },
  { x: 9, y: 5 },
];

/**
 * Evaluates Eye HP thresholds and transitions boss phase (1 -> 2 at <=11, 2 -> 3 at <=6).
 * Unlocks Eye beamOnly armor on Phase 2 and emits phase/shutterBreak events.
 * @param {any} state
 * @param {any[]} [events]
 */
export function syncBossPhases(state, events = []) {
  if (!state.boss) return;
  const eye = state.structures.find((s) => s.kind === 'eye');
  if (!eye) return;

  if (eye.hp <= 11 && state.boss.phase < 2) {
    state.boss.phase = 2;
    eye.beamOnly = false;
    events.push({ e: 'phase', phase: 2, shutterBreak: true });
  }
  if (eye.hp > 0 && eye.hp <= 6 && state.boss.phase < 3) {
    state.boss.phase = 3;
    eye.beamOnly = false;
    events.push({ e: 'phase', phase: 3, shutterBreak: false });
  }
}

function pickSlamArea(state, handId, takenCells) {
  const livingSquad = state.units.filter(
    (u) => u.side === 'squad' && u.hp > 0 && u.alive !== false,
  );
  let best = null;

  for (let ay = 2; ay <= Math.min(7, state.board.h - 2); ay++) {
    for (let ax = 0; ax <= state.board.w - 2; ax++) {
      const cells = [
        { x: ax, y: ay },
        { x: ax + 1, y: ay },
        { x: ax, y: ay + 1 },
        { x: ax + 1, y: ay + 1 },
      ].filter((c) => inBounds(state.board, c.x, c.y));

      let squadHits = 0;
      let proximity = 0;
      let overlap = 0;
      for (const c of cells) {
        if (takenCells.has(`${c.x},${c.y}`)) overlap += 1;
        for (const sq of livingSquad) {
          if (sq.x === c.x && sq.y === c.y) squadHits += 1;
          proximity += Math.max(0, 6 - manhattan(c, sq));
        }
      }
      const score = squadHits * 20 - overlap * 4 + proximity * 0.2;
      if (!best || score > best.score) {
        best = { score, area: cells };
      }
    }
  }
  return best ? best.area : [];
}

function pickGazeColumns(state, count) {
  const scored = [];
  for (let col = 3; col <= 6; col++) {
    const res = traceBeam(state, { x: col, y: 0 }, 'S', 4, 'eye', { apply: false });
    let s = 0;
    for (const h of res.hits) {
      if (h.side === 'squad') s += 10;
      else if (h.side === 'choir') s -= 5;
      else if (h.targetId === 'eye') s -= 20;
    }
    // Slight deterministic sweep preference when tied at 0 so Gaze moves across columns 3..6
    const sweepBias = ((col - 3) === ((state.turn - 1) % 4)) ? 0.5 : 0;
    scored.push({ col, score: s + sweepBias });
  }
  scored.sort((a, b) => b.score - a.score || a.col - b.col);
  return scored.slice(0, count).map((entry) => entry.col);
}

/**
 * Queues Hand Slam and Eye Gaze intents (plus Phase 2+ Hound spawns) at end of enemy planning.
 * @param {any} state
 * @param {number} startOrder
 */
export function planBossTurn(state, startOrder = 1) {
  if (!state.boss) return startOrder;
  const eye = state.structures.find((s) => s.kind === 'eye');
  if (!eye || eye.hp <= 0) return startOrder;

  let nextOrder = startOrder;
  const takenCells = new Set();

  for (const handId of ['handL', 'handR']) {
    const hand = state.structures.find((s) => s.id === handId && s.hp > 0);
    if (!hand) continue;
    const area = pickSlamArea(state, handId, takenCells);
    for (const c of area) takenCells.add(`${c.x},${c.y}`);
    state.intents.push({
      ownerId: hand.id,
      order: nextOrder++,
      kind: 'slam',
      area,
      damage: 3,
    });
  }

  // Gaze cadence:
  // Phase 1: every 2nd enemy phase (charge 1 -> charging; charge 2 -> fires Gaze, next resets to 1)
  // Phase 2: fires 1 column every phase
  // Phase 3: fires 2 columns every phase
  if (state.boss.phase === 1) {
    state.boss.gazeCharge = state.boss.gazeCharge === 1 ? 2 : 1;
    if (state.boss.gazeCharge === 2) {
      const [col] = pickGazeColumns(state, 1);
      state.intents.push({
        ownerId: 'eye',
        order: nextOrder++,
        kind: 'gaze',
        column: col,
        damage: 4,
      });
    }
  } else if (state.boss.phase === 2) {
    state.boss.gazeCharge = 2;
    const [col] = pickGazeColumns(state, 1);
    state.intents.push({
      ownerId: 'eye',
      order: nextOrder++,
      kind: 'gaze',
      column: col,
      damage: 4,
    });
  } else {
    state.boss.gazeCharge = 2;
    const cols = pickGazeColumns(state, 2);
    for (const col of cols) {
      state.intents.push({
        ownerId: 'eye',
        order: nextOrder++,
        kind: 'gaze',
        column: col,
        damage: 4,
      });
    }
  }

  // First Cog Hound spawn in Phase 1 Turn 2, then every phase in Phase 2+
  if (state.boss.phase >= 2 || (state.boss.phase === 1 && state.turn === 2)) {
    const spot = EDGE_SPAWN_SPOTS[(state.turn - 1) % EDGE_SPAWN_SPOTS.length];
    state.spawns = [{ x: spot.x, y: spot.y, kind: 'cogHound' }];
  }

  return nextOrder;
}
