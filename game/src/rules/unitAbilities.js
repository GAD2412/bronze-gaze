/**
 * Squad ability definitions: targeting, invalid reasons, action builders, and execution.
 */

import {
  DIRS,
  TERRAIN,
  createTile,
  dirFromDelta,
  inBounds,
  manhattan,
  neighbors,
  setTile,
  structureAt,
  tileAt,
  unitAt,
} from './battlefield.js';
import { straightLine } from './pathfinding.js';
import { pullUnit, pushUnit } from './displacement.js';
import { traceBeam } from './beamTracer.js';
import { SQUAD_DEFS, hasUpgrade } from './unitRoster.js';

/**
 * Computes direct attack damage with height and armor modifiers.
 */
export function computeAttackDamage(attackerTile, target, baseDamage, targetTile, label = 'Attack') {
  const reasons = [];
  if (target.beamOnly) {
    reasons.push('Immune (beam/coil only)');
    return { amount: 0, reasons };
  }
  let dmg = baseDamage;
  if (attackerTile && targetTile && attackerTile.h > targetTile.h) {
    dmg += 1;
    reasons.push('High ground +1');
  }
  if (target.armor > 0) {
    const blocked = Math.min(dmg, target.armor);
    dmg -= blocked;
    reasons.push(`Bell armor −${blocked}`);
  }
  if (reasons.length === 0) reasons.push(`${label} ${baseDamage}`);
  return { amount: dmg, reasons };
}

function applyDirectDamage(target, amount, reasons, events) {
  target.hp = Math.max(0, target.hp - amount);
  events.push({
    e: 'hit',
    targetId: target.id,
    amount,
    hpAfter: target.hp,
    reasons,
  });
  if (target.hp <= 0) {
    if ('alive' in target) target.alive = false;
    events.push({ e: 'death', unitId: target.id, ...(target.beamOnly !== undefined ? { structureKind: target.kind } : {}) });
  }
}

export const ABILITIES = Object.freeze({
  bash: {
    id: 'bash',
    name: 'Bash',
    hotkey: '1',
    description: 'Adjacent target: 2 dmg (+1 high ground), push 1 tile away.',
    validTargets(state, unit) {
      const out = [];
      for (const n of neighbors(state.board, unit.x, unit.y)) {
        if (unitAt(state, n.x, n.y) || structureAt(state, n.x, n.y)) {
          out.push({ x: n.x, y: n.y });
        }
      }
      return out;
    },
    invalidReason(state, unit, target) {
      if (!inBounds(state.board, target.x, target.y)) return 'Out of bounds';
      const dist = manhattan(unit, target);
      if (dist !== 1) return `Out of range ${dist}/1`;
      return 'No target on tile';
    },
    buildAction(unit, target) {
      return { type: 'ability', unitId: unit.id, ability: 'bash', target: { x: target.x, y: target.y } };
    },
    execute(state, unit, action, events) {
      const { target } = action;
      const baseDmg = hasUpgrade(state, 'heavyBash') ? 3 : 2;
      const pushDist = hasUpgrade(state, 'longBash') ? 2 : 1;
      const attackerTile = tileAt(state.board, unit.x, unit.y);
      const targetTile = tileAt(state.board, target.x, target.y);
      const dir = dirFromDelta(target.x - unit.x, target.y - unit.y);
      unit.facing = dir;

      const u = unitAt(state, target.x, target.y);
      if (u) {
        const { amount, reasons } = computeAttackDamage(attackerTile, u, baseDmg, targetTile, 'Bash');
        applyDirectDamage(u, amount, reasons, events);
        if (u.hp > 0) pushUnit(state, u, dir, pushDist, events);
        return;
      }
      const s = structureAt(state, target.x, target.y);
      if (s) {
        const { amount, reasons } = computeAttackDamage(attackerTile, s, baseDmg, targetTile, 'Bash');
        applyDirectDamage(s, amount, reasons, events);
      }
    },
  },

  bulwark: {
    id: 'bulwark',
    name: 'Bulwark',
    hotkey: '2',
    description: 'Self: until next turn, beams hitting Ysolde reverse and deal 0 damage.',
    validTargets(_state, unit) {
      return [{ x: unit.x, y: unit.y }];
    },
    invalidReason(_state, unit, target) {
      if (target.x !== unit.x || target.y !== unit.y) return 'Self-target only';
      return 'Invalid target';
    },
    buildAction(unit) {
      return { type: 'ability', unitId: unit.id, ability: 'bulwark', target: { x: unit.x, y: unit.y } };
    },
    execute(_state, unit, _action, events) {
      unit.bulwark = true;
      events.push({ e: 'bulwark', unitId: unit.id });
    },
  },

  turnGlass: {
    id: 'turnGlass',
    name: 'Turn Glass',
    hotkey: '1',
    description: 'Range 3 (no LOS): flip a mirror between / and \\.',
    validTargets(state, unit) {
      const maxRange = hasUpgrade(state, 'farHand') ? 5 : 3;
      const out = [];
      for (let y = 0; y < state.board.h; y++) {
        for (let x = 0; x < state.board.w; x++) {
          if (manhattan(unit, { x, y }) <= maxRange && tileAt(state.board, x, y).t === 'mirror') {
            out.push({ x, y });
          }
        }
      }
      return out;
    },
    invalidReason(state, unit, target) {
      const maxRange = hasUpgrade(state, 'farHand') ? 5 : 3;
      if (!inBounds(state.board, target.x, target.y)) return 'Out of bounds';
      const dist = manhattan(unit, target);
      if (dist > maxRange) return `Out of range ${dist}/${maxRange}`;
      return 'Not a mirror';
    },
    buildAction(unit, target) {
      return { type: 'ability', unitId: unit.id, ability: 'turnGlass', target: { x: target.x, y: target.y } };
    },
    execute(state, unit, action, events) {
      const tile = tileAt(state.board, action.target.x, action.target.y);
      const newOrient = tile.orient === '/' ? '\\' : '/';
      tile.orient = newOrient;
      const d = dirFromDelta(action.target.x - unit.x, action.target.y - unit.y);
      if (d) unit.facing = d;
      events.push({ e: 'turnGlass', at: { x: action.target.x, y: action.target.y }, orient: newOrient });
    },
  },

  setGlass: {
    id: 'setGlass',
    name: 'Set Glass',
    hotkey: '2',
    description: 'Range 2 empty floor: place a mirror (R flips / or \\).',
    validTargets(state, unit) {
      if ((unit.charges?.setGlass ?? 0) <= 0) return [];
      const out = [];
      for (let y = 0; y < state.board.h; y++) {
        for (let x = 0; x < state.board.w; x++) {
          const dist = manhattan(unit, { x, y });
          if (dist < 1 || dist > 2) continue;
          const tile = tileAt(state.board, x, y);
          if (tile.t === 'floor' && !unitAt(state, x, y) && !structureAt(state, x, y)) {
            out.push({ x, y });
          }
        }
      }
      return out;
    },
    invalidReason(state, unit, target) {
      if ((unit.charges?.setGlass ?? 0) <= 0) return 'No charges left';
      if (!inBounds(state.board, target.x, target.y)) return 'Out of bounds';
      const dist = manhattan(unit, target);
      if (dist < 1 || dist > 2) return `Out of range ${dist}/2`;
      if (unitAt(state, target.x, target.y) || structureAt(state, target.x, target.y)) return 'Tile occupied';
      return 'Requires empty floor';
    },
    buildAction(unit, target, extra = {}) {
      return {
        type: 'ability',
        unitId: unit.id,
        ability: 'setGlass',
        target: { x: target.x, y: target.y },
        orient: extra.orient === '\\' ? '\\' : '/',
      };
    },
    execute(state, unit, action, events) {
      const orient = action.orient === '\\' ? '\\' : '/';
      setTile(state.board, action.target.x, action.target.y, createTile('mirror', orient));
      unit.charges.setGlass -= 1;
      events.push({ e: 'setGlass', at: { x: action.target.x, y: action.target.y }, orient });
    },
  },

  charge: {
    id: 'charge',
    name: 'Charge',
    hotkey: '1',
    description: 'Straight line up to 4: dash before blocker; unit hit takes 2 dmg + push 1.',
    validTargets(state, unit) {
      const out = [];
      for (const dir of ['N', 'E', 'S', 'W']) {
        for (const step of straightLine(state.board, unit, dir, 4)) {
          const u = unitAt(state, step.x, step.y);
          const s = structureAt(state, step.x, step.y);
          if (u) {
            out.push({ x: step.x, y: step.y });
            break;
          }
          if (s) {
            if (!s.beamOnly) out.push({ x: step.x, y: step.y });
            break;
          }
          const tile = tileAt(state.board, step.x, step.y);
          if (TERRAIN[tile.t].blocksMove) break;
          out.push({ x: step.x, y: step.y });
        }
      }
      return out;
    },
    invalidReason(state, unit, target) {
      if (!inBounds(state.board, target.x, target.y)) return 'Out of bounds';
      const dir = dirFromDelta(target.x - unit.x, target.y - unit.y);
      if (!dir) return 'Must be straight line';
      const dist = manhattan(unit, target);
      if (dist < 1 || dist > 4) return `Out of range ${dist}/4`;
      return 'No line of travel';
    },
    buildAction(unit, target) {
      return { type: 'ability', unitId: unit.id, ability: 'charge', target: { x: target.x, y: target.y } };
    },
    execute(state, unit, action, events) {
      const { target } = action;
      const dir = dirFromDelta(target.x - unit.x, target.y - unit.y);
      const { dx, dy } = DIRS[dir];
      unit.facing = dir;

      const u = unitAt(state, target.x, target.y);
      const s = structureAt(state, target.x, target.y);
      const hitEntity = u || s;
      const destX = hitEntity ? target.x - dx : target.x;
      const destY = hitEntity ? target.y - dy : target.y;

      if (destX !== unit.x || destY !== unit.y) {
        const path = [{ x: unit.x, y: unit.y }];
        let cx = unit.x;
        let cy = unit.y;
        while (cx !== destX || cy !== destY) {
          cx += dx;
          cy += dy;
          path.push({ x: cx, y: cy });
        }
        unit.x = destX;
        unit.y = destY;
        events.push({ e: 'move', unitId: unit.id, path });
      }

      if (hitEntity) {
        const attackerTile = tileAt(state.board, unit.x, unit.y);
        const targetTile = tileAt(state.board, target.x, target.y);
        const { amount, reasons } = computeAttackDamage(attackerTile, hitEntity, 2, targetTile, 'Charge');
        applyDirectDamage(hitEntity, amount, reasons, events);
        if (u && u.hp > 0) {
          const pushDist = hasUpgrade(state, 'trample') ? 2 : 1;
          pushUnit(state, u, dir, pushDist, events);
        }
      }
    },
  },

  hook: {
    id: 'hook',
    name: 'Hook',
    hotkey: '2',
    description: 'Straight line range 2–4: 1 dmg, pulls first unit adjacent to Oduya.',
    validTargets(state, unit) {
      const maxRange = hasUpgrade(state, 'longHook') ? 6 : 4;
      const out = [];
      for (const dir of ['N', 'E', 'S', 'W']) {
        for (const step of straightLine(state.board, unit, dir, maxRange)) {
          const u = unitAt(state, step.x, step.y);
          if (u) {
            if (step.dist >= 2) out.push({ x: step.x, y: step.y });
            break;
          }
          if (structureAt(state, step.x, step.y)) break;
          const tile = tileAt(state.board, step.x, step.y);
          if (tile.t !== 'chasm' && TERRAIN[tile.t].blocksMove) break;
        }
      }
      return out;
    },
    invalidReason(state, unit, target) {
      const maxRange = hasUpgrade(state, 'longHook') ? 6 : 4;
      if (!inBounds(state.board, target.x, target.y)) return 'Out of bounds';
      const dir = dirFromDelta(target.x - unit.x, target.y - unit.y);
      if (!dir) return 'Must be straight line';
      const dist = manhattan(unit, target);
      if (dist < 2) return 'Too close (min range 2)';
      if (dist > maxRange) return `Out of range ${dist}/${maxRange}`;
      return 'Line blocked or no unit';
    },
    buildAction(unit, target) {
      return { type: 'ability', unitId: unit.id, ability: 'hook', target: { x: target.x, y: target.y } };
    },
    execute(state, unit, action, events) {
      const { target } = action;
      const dir = dirFromDelta(target.x - unit.x, target.y - unit.y);
      unit.facing = dir;
      const u = unitAt(state, target.x, target.y);
      if (!u) return;
      const { amount, reasons } = computeAttackDamage(null, u, 1, null, 'Hook');
      applyDirectDamage(u, amount, reasons, events);
      if (u.hp > 0) {
        pullUnit(state, u, { x: unit.x, y: unit.y }, events);
      }
    },
  },

  sunshot: {
    id: 'sunshot',
    name: 'Sunshot',
    hotkey: '1',
    description: 'Cardinal beam from Pell: 2 dmg per unit (pierces, reflects, hits allies).',
    validTargets(state, unit) {
      const out = [];
      for (const dir of ['N', 'E', 'S', 'W']) {
        for (const step of straightLine(state.board, unit, dir, Math.max(state.board.w, state.board.h))) {
          out.push({ x: step.x, y: step.y });
        }
      }
      return out;
    },
    invalidReason(state, unit, target) {
      if (!inBounds(state.board, target.x, target.y)) return 'Out of bounds';
      if (target.x === unit.x && target.y === unit.y) return 'Pick a direction';
      return 'Must be cardinal direction';
    },
    buildAction(unit, target) {
      return { type: 'ability', unitId: unit.id, ability: 'sunshot', target: { x: target.x, y: target.y } };
    },
    execute(state, unit, action, events) {
      const dir = dirFromDelta(action.target.x - unit.x, action.target.y - unit.y);
      unit.facing = dir;
      const dmg = hasUpgrade(state, 'focusedLens') ? 3 : 2;
      const hurtAllies = !hasUpgrade(state, 'kindredLight');
      const res = traceBeam(state, { x: unit.x, y: unit.y }, dir, dmg, unit.id, { hurtAllies });
      events.push(...res.events);
    },
  },

  swap: {
    id: 'swap',
    name: 'Swap',
    hotkey: '2',
    description: 'Ally within range 3: exchange positions.',
    validTargets(state, unit) {
      const out = [];
      for (const other of state.units) {
        if (other.hp > 0 && other.alive !== false && other.id !== unit.id && other.side === 'squad') {
          if (manhattan(unit, other) <= 3) out.push({ x: other.x, y: other.y });
        }
      }
      return out;
    },
    invalidReason(state, unit, target) {
      if (!inBounds(state.board, target.x, target.y)) return 'Out of bounds';
      const dist = manhattan(unit, target);
      if (dist > 3) return `Out of range ${dist}/3`;
      return 'Requires squad ally';
    },
    buildAction(unit, target) {
      return { type: 'ability', unitId: unit.id, ability: 'swap', target: { x: target.x, y: target.y } };
    },
    execute(state, unit, action, events) {
      const ally = unitAt(state, action.target.x, action.target.y);
      if (!ally) return;
      const from = { x: unit.x, y: unit.y };
      const to = { x: ally.x, y: ally.y };
      unit.x = to.x;
      unit.y = to.y;
      ally.x = from.x;
      ally.y = from.y;
      events.push({ e: 'swap', unitId: unit.id, targetId: ally.id, from, to });
    },
  },
});

export function getAbility(abilityId) {
  return ABILITIES[abilityId] || null;
}

/**
 * Returns the two ability definitions for a squad unit, reflecting active upgrades.
 */
export function getUnitAbilities(state, unit) {
  const def = SQUAD_DEFS[unit.kind];
  if (!def) return [];
  return def.abilities.map((id) => {
    const ab = ABILITIES[id];
    let description = ab.description;
    if (id === 'bash' && hasUpgrade(state, 'heavyBash')) {
      description = 'Adjacent target: 3 dmg (+1 high ground), push 1 tile away.';
    } else if (id === 'bash' && hasUpgrade(state, 'longBash')) {
      description = 'Adjacent target: 2 dmg (+1 high ground), push 2 tiles away.';
    } else if (id === 'turnGlass' && hasUpgrade(state, 'farHand')) {
      description = 'Range 5 (no LOS): flip a mirror between / and \\.';
    } else if (id === 'hook' && hasUpgrade(state, 'longHook')) {
      description = 'Straight line range 2–6: 1 dmg, pulls first unit adjacent to Oduya.';
    } else if (id === 'charge' && hasUpgrade(state, 'trample')) {
      description = 'Straight line up to 4: dash before blocker; unit hit takes 2 dmg + push 2.';
    } else if (id === 'sunshot' && hasUpgrade(state, 'focusedLens')) {
      description = 'Cardinal beam from Pell: 3 dmg per unit (pierces, reflects, hits allies).';
    } else if (id === 'sunshot' && hasUpgrade(state, 'kindredLight')) {
      description = 'Cardinal beam from Pell: 2 dmg to foes (passes allies harmlessly).';
    }
    return { ...ab, description };
  });
}

/**
 * Dry-run preview callback (wired cleanly through combatForecast or applyAction).
 */
export function isValidAbilityTarget(state, unit, abilityId, target) {
  const ab = ABILITIES[abilityId];
  if (!ab || !target) return false;
  return ab.validTargets(state, unit).some((t) => t.x === target.x && t.y === target.y);
}
