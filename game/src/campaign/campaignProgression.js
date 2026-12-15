/**
 * Campaign progression, upgrade choices per mission (GAME_DESIGN §10),
 * and versioned localStorage persistence ('bronzegaze.save.v1').
 */

import { SAVE_KEY } from '../config.js';

export const UPGRADE_PAIRS = Object.freeze({
  m1: Object.freeze({
    afterMission: 1,
    options: Object.freeze([
      Object.freeze({
        id: 'heavyBash',
        hero: 'Ysolde',
        heroKind: 'shieldwright',
        name: 'Heavy Bash',
        diff: 'Bash Damage: 2 → 3',
        role: 'Single-Target Crusher',
        desc: 'Bash deals 3 base damage instead of 2.',
      }),
      Object.freeze({
        id: 'longBash',
        hero: 'Ysolde',
        heroKind: 'shieldwright',
        name: 'Long Bash',
        diff: 'Bash Push: 1 → 2 tiles',
        role: 'Displacement & Chasm Control',
        desc: 'Bash pushes target 2 tiles instead of 1 (stops at blocker).',
      }),
    ]),
  }),
  m2: Object.freeze({
    afterMission: 2,
    options: Object.freeze([
      Object.freeze({
        id: 'thirdPane',
        hero: 'Tamsin',
        heroKind: 'glasswright',
        name: 'Third Pane',
        diff: 'Set Glass: 2 → 3 charges',
        role: 'Extra Mirror Geometry',
        desc: 'Set Glass starts with 3 charges per mission instead of 2.',
      }),
      Object.freeze({
        id: 'farHand',
        hero: 'Tamsin',
        heroKind: 'glasswright',
        name: 'Far Hand',
        diff: 'Turn Glass Range: 3 → 5 tiles',
        role: 'Cross-Board Re-aiming',
        desc: 'Turn Glass range increases from 3 to 5 tiles.',
      }),
    ]),
  }),
  m3: Object.freeze({
    afterMission: 3,
    options: Object.freeze([
      Object.freeze({
        id: 'longHook',
        hero: 'Oduya',
        heroKind: 'hooklancer',
        name: 'Long Hook',
        diff: 'Hook Range: 2–4 → 2–6 tiles',
        role: 'Deep Backline Snatch',
        desc: 'Hook straight-line range increases from 2–4 to 2–6 tiles.',
      }),
      Object.freeze({
        id: 'trample',
        hero: 'Oduya',
        heroKind: 'hooklancer',
        name: 'Trample',
        diff: 'Charge Push: 1 → 2 tiles',
        role: 'Heavy Line Breaker',
        desc: 'Charge pushes struck units 2 tiles instead of 1.',
      }),
    ]),
  }),
  m4: Object.freeze({
    afterMission: 4,
    options: Object.freeze([
      Object.freeze({
        id: 'focusedLens',
        hero: 'Pell',
        heroKind: 'sunseer',
        name: 'Focused Lens',
        diff: 'Sunshot Damage: 2 → 3',
        role: 'Armor-Piercing Lance',
        desc: 'Sunshot beam deals 3 damage instead of 2.',
      }),
      Object.freeze({
        id: 'kindredLight',
        hero: 'Pell',
        heroKind: 'sunseer',
        name: 'Kindred Light',
        diff: 'Ally Fire: Hit → Safe Pass-Through',
        role: 'Unblocked Friendly Rays',
        desc: 'Sunshot passes through squad allies harmlessly.',
      }),
    ]),
  }),
});

const VALID_UPGRADE_IDS = new Set(
  Object.values(UPGRADE_PAIRS).flatMap((p) => p.options.map((o) => o.id)),
);

export function createFreshSave() {
  return {
    version: 1,
    unlocked: 1,
    completed: [],
    upgrades: [],
    seenIntro: false,
  };
}

function getDefaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadSave(storage = getDefaultStorage()) {
  if (!storage) return createFreshSave();
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return createFreshSave();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || typeof parsed.unlocked !== 'number') {
      return createFreshSave();
    }
    return {
      version: 1,
      unlocked: Math.max(1, Math.min(5, Math.floor(parsed.unlocked))),
      completed: Array.isArray(parsed.completed) ? [...new Set(parsed.completed)] : [],
      upgrades: Array.isArray(parsed.upgrades)
        ? [...new Set(parsed.upgrades.filter((id) => VALID_UPGRADE_IDS.has(id)))]
        : [],
      seenIntro: Boolean(parsed.seenIntro),
    };
  } catch {
    return createFreshSave();
  }
}

export function writeSave(save, storage = getDefaultStorage()) {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function resetSave(storage = getDefaultStorage()) {
  const fresh = createFreshSave();
  writeSave(fresh, storage);
  return fresh;
}

export function recordVictory(save, missionId, missionNumber, storage = getDefaultStorage()) {
  const nextCompleted = save.completed.includes(missionId)
    ? [...save.completed]
    : [...save.completed, missionId];
  const nextUnlocked = Math.min(5, Math.max(save.unlocked, missionNumber + 1));
  const next = {
    ...save,
    unlocked: nextUnlocked,
    completed: nextCompleted,
  };
  writeSave(next, storage);
  return next;
}

export function chooseUpgrade(save, missionId, upgradeId, storage = getDefaultStorage()) {
  const pair = UPGRADE_PAIRS[missionId];
  if (!pair) return save;
  const pairIds = new Set(pair.options.map((o) => o.id));
  if (!pairIds.has(upgradeId)) return save;
  const filtered = save.upgrades.filter((id) => !pairIds.has(id));
  const next = {
    ...save,
    upgrades: [...filtered, upgradeId],
  };
  writeSave(next, storage);
  return next;
}

export function getUpgradeInfo(upgradeId) {
  for (const pair of Object.values(UPGRADE_PAIRS)) {
    const found = pair.options.find((o) => o.id === upgradeId);
    if (found) return found;
  }
  return null;
}
