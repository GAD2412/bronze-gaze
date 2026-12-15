/**
 * Automated playtest policies for T9 balance verification.
 * Runnable directly (`node tests/policies.mjs`) to print a balance table.
 */

import { fileURLToPath } from 'node:url';
import { manhattan } from '../game/src/rules/battlefield.js';
import { reachableTiles } from '../game/src/rules/pathfinding.js';
import { applyAction, createBattle } from '../game/src/rules/battleState.js';
import { ABILITIES } from '../game/src/rules/unitAbilities.js';
import { forecast, previewIntents } from '../game/src/rules/combatForecast.js';
import { getMission } from '../game/src/campaign/missionMaps.js';

const ABILITY_BY_KIND = {
  shieldwright: ['bash', 'bulwark'],
  glasswright: ['turnGlass', 'setGlass'],
  hooklancer: ['charge', 'hook'],
  sunseer: ['sunshot', 'swap'],
};

function incomingFriendlyDamage(state) {
  const prev = previewIntents(state);
  let dmg = 0;
  for (const h of prev.hits) {
    if (h.targetSide === 'squad') dmg += h.amount + (h.killed ? 15 : 0);
    else if (h.targetId.startsWith('relay')) dmg += h.amount * 2 + (h.killed ? 25 : 0);
  }
  return dmg;
}

function incomingEnemyDamage(prev) {
  let dmg = 0;
  for (const h of prev.hits) {
    if (h.targetSide === 'choir' || h.targetId.startsWith('pylon')) {
      dmg += h.amount + (h.killed ? 12 : 0);
    } else if (h.targetId === 'eye') {
      dmg += h.amount * 6 + (h.killed ? 40 : 0);
    }
  }
  return dmg;
}

function scoreAction(policyName, beforeState, fc) {
  if (!fc.ok) return -Infinity;
  const beforeThreat = incomingFriendlyDamage(beforeState);
  const afterThreat = incomingFriendlyDamage(fc.stateAfter);
  const threatReduced = beforeThreat - afterThreat;
  const choirIntentDmg = incomingEnemyDamage(fc.intentPreview);

  let choirDmg = 0;
  let squadDmg = 0;
  let pylonDmg = 0;
  let relayDmg = 0;

  for (const ch of fc.unitChanges) {
    const delta = ch.hpBefore - ch.hpAfter;
    if (ch.side === 'choir') choirDmg += delta + (ch.killed ? 20 : 0) + (ch.fell ? 20 : 0);
    else if (ch.side === 'squad') squadDmg += delta + (ch.killed ? 80 : 0) + (ch.fell ? 80 : 0);
  }
  for (const st of fc.structureChanges) {
    const delta = st.hpBefore - st.hpAfter;
    if (st.kind === 'pylon') pylonDmg += delta * 4 + (st.destroyed ? 40 : 0);
    else if (st.kind === 'eye') pylonDmg += delta * 8 + (st.destroyed ? 80 : 0);
    else if (st.kind === 'hand') pylonDmg += delta * 3 + (st.destroyed ? 18 : 0);
    else if (st.kind === 'relay') relayDmg += delta * 6 + (st.destroyed ? 80 : 0);
  }

  let bendBonus = 0;
  for (const ev of fc.events) {
    if (ev.e === 'reflect') bendBonus += 14;
    else if (ev.e === 'split') bendBonus += 10;
    else if (ev.e === 'coilDischarge') bendBonus += 16;
    else if (ev.e === 'bridgeCollapse') bendBonus += 8;
    else if (ev.e === 'fall') bendBonus += 25;
  }

  const bulwarkBonus = fc.events.some((e) => e.e === 'bulwark') && threatReduced > 0 ? 12 : 0;
  const swapEv = fc.events.find((e) => e.e === 'swap');
  let swapSaveBonus = 0;
  if (swapEv) {
    const u1 = beforeState.units.find((u) => u.id === swapEv.unitId);
    const u2 = beforeState.units.find((u) => u.id === swapEv.targetId);
    const prevHits = previewIntents(beforeState).hits;
    const targetWasThreatened = prevHits.some((h) => h.targetId === u2?.id);
    if (targetWasThreatened && u1 && u2 && u1.hp > u2.hp) swapSaveBonus = 18;
    else if (beforeState.objective === 'killCaptain' && u2?.kind === 'shieldwright') swapSaveBonus = 14;
  }

  if (policyName === 'greedyDamage') {
    return (choirDmg + pylonDmg) * 10 + choirIntentDmg * 4 + threatReduced * 3 - squadDmg * 12 - relayDmg * 12;
  }
  if (policyName === 'protector') {
    return threatReduced * 14 + (choirDmg + pylonDmg) * 6 + choirIntentDmg * 6 + bulwarkBonus + swapSaveBonus - squadDmg * 20 - relayDmg * 25;
  }
  if (policyName === 'lightBender') {
    return bendBonus * 3 + (choirDmg + pylonDmg) * 8 + choirIntentDmg * 9 + threatReduced * 5 - squadDmg * 14 - relayDmg * 14;
  }
  return 0;
}

function chooseApproachTargets(state) {
  const targets = [];
  if (state.objective === 'destroyPylons') {
    for (const s of state.structures) {
      if (s.hp > 0 && s.kind === 'pylon') targets.push(s);
    }
  } else if (state.objective === 'killCaptain') {
    const cap = state.units.find((u) => u.kind === 'bellCaptain' && u.hp > 0);
    if (cap) targets.push(cap);
  } else if (state.objective === 'boss') {
    for (const u of state.units) {
      if (u.side === 'choir' && u.hp > 0) targets.push(u);
    }
    const eye = state.structures.find((s) => s.kind === 'eye' && s.hp > 0);
    if (eye) targets.push({ x: 5, y: 1 });
  }
  if (targets.length === 0) {
    for (const u of state.units) {
      if (u.side === 'choir' && u.hp > 0) targets.push(u);
    }
  }
  return targets;
}

/**
 * Plays a mission with a named policy and returns telemetry.
 * @param {string} missionId
 * @param {'greedyDamage'|'protector'|'lightBender'|'passive'} policyName
 * @param {string[]} [upgrades]
 */
export function runPolicy(missionId, policyName, upgrades = []) {
  let state = createBattle(getMission(missionId), upgrades);
  const abilityCounts = {};
  let squadDmgTaken = 0;
  const maxLoop = 30;

  const initialSquadHp = state.units
    .filter((u) => u.side === 'squad')
    .reduce((acc, u) => acc + u.hp, 0);

  for (let loop = 0; loop < maxLoop && state.phase === 'player'; loop++) {
    if (policyName !== 'passive') {
      for (const unitRef of state.units.filter((u) => u.side === 'squad' && u.hp > 0)) {
        if (state.phase !== 'player') break;
        const unit = state.units.find((u) => u.id === unitRef.id);
        if (!unit || unit.hp <= 0 || unit.acted) continue;

        let best = null;
        const reach = [...reachableTiles(state, unit).values()];

        for (const dest of reach) {
          let simState = state;
          let moveAction = null;
          if (dest.x !== unit.x || dest.y !== unit.y) {
            moveAction = { type: 'move', unitId: unit.id, to: { x: dest.x, y: dest.y } };
            const mv = applyAction(state, moveAction);
            if (!mv.ok) continue;
            simState = mv.state;
          }
          const movedUnit = simState.units.find((u) => u.id === unit.id);

          for (const abId of ABILITY_BY_KIND[unit.kind]) {
            const ab = ABILITIES[abId];
            for (const target of ab.validTargets(simState, movedUnit)) {
              const orients = abId === 'setGlass' ? ['/', '\\'] : [undefined];
              for (const orient of orients) {
                const action = ab.buildAction(movedUnit, target, { orient });
                const fc = forecast(simState, action);
                const sc = scoreAction(policyName, state, fc);
                if (!best || sc > best.score) {
                  best = { moveAction, action, score: sc };
                }
              }
            }
          }
        }

        if (best && best.score > 0) {
          if (best.moveAction) state = applyAction(state, best.moveAction).state;
          const res = applyAction(state, best.action);
          if (res.ok) {
            state = res.state;
            abilityCounts[best.action.ability] = (abilityCounts[best.action.ability] || 0) + 1;
          }
        } else {
          const targets = chooseApproachTargets(state);
          if (targets.length > 0 && !unit.moved) {
            const dest = reach
              .filter((r) => r.x !== unit.x || r.y !== unit.y)
              .map((d) => ({
                d,
                dist: Math.min(...targets.map((t) => manhattan(d, t))),
              }))
              .sort((a, b) => a.dist - b.dist)[0]?.d;
            if (dest) {
              const mv = applyAction(state, { type: 'move', unitId: unit.id, to: { x: dest.x, y: dest.y } });
              if (mv.ok) state = mv.state;
            }
          }
        }
      }
    }

    if (state.phase === 'player') {
      state = applyAction(state, { type: 'endTurn' }).state;
    }
  }

  const finalSquadHp = state.units
    .filter((u) => u.side === 'squad')
    .reduce((acc, u) => acc + u.hp, 0);
  squadDmgTaken = Math.max(0, initialSquadHp - finalSquadHp);

  return {
    missionId,
    policy: policyName,
    outcome: state.phase,
    turns: state.turn,
    squadDmgTaken,
    abilityCounts,
  };
}

export const POLICIES = ['greedyDamage', 'protector', 'lightBender', 'passive'];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const mId of ['m1', 'm2', 'm3', 'm4', 'm5']) {
    for (const p of POLICIES) {
      const r = runPolicy(mId, p);
      console.log(
        `${r.missionId.padEnd(3)} | ${r.policy.padEnd(13)} | ${r.outcome.padEnd(4)} | turns=${String(r.turns).padStart(2)} | sqDmg=${String(r.squadDmgTaken).padStart(2)} | abilities=${JSON.stringify(r.abilityCounts)}`,
      );
    }
  }
}
