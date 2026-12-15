/**
 * Win/loss evaluation for all mission objective types.
 */

/**
 * Evaluates current BattleState against state.objective.
 * Returns { status: 'ongoing'|'won'|'lost', reason: string }.
 * @param {any} state
 */
export function evaluateObjectives(state) {
  if (state.phase === 'won' || state.phase === 'lost') {
    return { status: state.phase, reason: state.objectiveReason || '' };
  }
  if (!state.objective) {
    return { status: 'ongoing', reason: '' };
  }

  const squadAlive = state.units.some(
    (u) => u.side === 'squad' && u.hp > 0 && u.alive !== false,
  );
  if (!squadAlive) {
    return { status: 'lost', reason: 'Squad wiped out' };
  }

  switch (state.objective) {
    case 'eliminate': {
      const choirAlive = state.units.some(
        (u) => u.side === 'choir' && u.hp > 0 && u.alive !== false,
      );
      const hasPendingSpawns =
        (Array.isArray(state.spawns) && state.spawns.length > 0) ||
        (Array.isArray(state.spawnWaves) && state.spawnWaves.some((w) => w.turn >= state.turn));
      if (!choirAlive && !hasPendingSpawns) {
        return { status: 'won', reason: 'All Brasswork Choir destroyed' };
      }
      if (state.maxTurn && state.turn > state.maxTurn) {
        return { status: 'lost', reason: 'Turn limit reached' };
      }
      return { status: 'ongoing', reason: '' };
    }

    case 'defendRelays': {
      const relays = state.structures.filter((s) => s.kind === 'relay');
      const relaysAlive = relays.some((r) => r.hp > 0);
      if (!relaysAlive) return { status: 'lost', reason: 'All Solar Relays destroyed' };
      if (state.maxTurn && state.turn > state.maxTurn) {
        return { status: 'won', reason: 'Solar Relays defended' };
      }
      return { status: 'ongoing', reason: '' };
    }

    case 'destroyPylons': {
      const pylons = state.structures.filter((s) => s.kind === 'pylon');
      const pylonsAlive = pylons.some((p) => p.hp > 0);
      if (!pylonsAlive) return { status: 'won', reason: 'All Choir Pylons destroyed' };
      if (state.maxTurn && state.turn > state.maxTurn) {
        return { status: 'lost', reason: 'Turn limit reached' };
      }
      return { status: 'ongoing', reason: '' };
    }

    case 'killCaptain': {
      const cap = state.units.find((u) => u.kind === 'bellCaptain');
      if (cap && (cap.hp <= 0 || cap.alive === false)) {
        return { status: 'won', reason: 'Bell Captain defeated' };
      }
      if (state.maxTurn && state.turn > state.maxTurn) {
        return { status: 'lost', reason: 'Turn limit expired' };
      }
      return { status: 'ongoing', reason: '' };
    }

    case 'boss': {
      const eye = state.structures.find((s) => s.kind === 'eye');
      if (eye && eye.hp <= 0) {
        return { status: 'won', reason: 'Aurex destroyed' };
      }
      return { status: 'ongoing', reason: '' };
    }

    default:
      return { status: 'ongoing', reason: '' };
  }
}

/**
 * Checks objectives and mutates state.phase + emits an objective event if finished.
 * @param {any} state
 * @param {any[]} [events]
 */
export function checkObjectives(state, events = []) {
  const res = evaluateObjectives(state);
  if (res.status === 'won' || res.status === 'lost') {
    state.phase = res.status;
    state.objectiveReason = res.reason;
    events.push({ e: 'objective', status: res.status, reason: res.reason });
  }
  return res;
}
