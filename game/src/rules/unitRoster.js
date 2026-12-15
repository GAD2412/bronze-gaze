/**
 * Squad, Brasswork Choir, and structure definitions plus factory helpers.
 */

export const SQUAD_DEFS = Object.freeze({
  shieldwright: Object.freeze({
    id: 'ysolde',
    name: 'Ysolde',
    title: 'Shieldwright',
    side: 'squad',
    kind: 'shieldwright',
    maxHp: 7,
    mov: 3,
    armor: 0,
    flying: false,
    abilities: ['bash', 'bulwark'],
  }),
  glasswright: Object.freeze({
    id: 'tamsin',
    name: 'Tamsin',
    title: 'Glasswright',
    side: 'squad',
    kind: 'glasswright',
    maxHp: 5,
    mov: 3,
    armor: 0,
    flying: false,
    abilities: ['turnGlass', 'setGlass'],
    charges: Object.freeze({ setGlass: 2 }),
  }),
  hooklancer: Object.freeze({
    id: 'oduya',
    name: 'Oduya',
    title: 'Hooklancer',
    side: 'squad',
    kind: 'hooklancer',
    maxHp: 6,
    mov: 4,
    armor: 0,
    flying: false,
    abilities: ['charge', 'hook'],
  }),
  sunseer: Object.freeze({
    id: 'pell',
    name: 'Pell',
    title: 'Sunseer',
    side: 'squad',
    kind: 'sunseer',
    maxHp: 5,
    mov: 3,
    armor: 0,
    flying: false,
    abilities: ['sunshot', 'swap'],
  }),
});

export const CHOIR_DEFS = Object.freeze({
  cogHound: Object.freeze({
    name: 'Cog Hound',
    side: 'choir',
    kind: 'cogHound',
    maxHp: 3,
    mov: 4,
    armor: 0,
    flying: false,
    archetype: 'rusher',
    intentKind: 'bite',
    intentDamage: 2,
  }),
  lensSentinel: Object.freeze({
    name: 'Lens Sentinel',
    side: 'choir',
    kind: 'lensSentinel',
    maxHp: 3,
    mov: 2,
    armor: 0,
    flying: false,
    archetype: 'ranged',
    intentKind: 'beam',
    intentDamage: 2,
  }),
  bellGolem: Object.freeze({
    name: 'Bell Golem',
    side: 'choir',
    kind: 'bellGolem',
    maxHp: 5,
    mov: 2,
    armor: 1,
    flying: false,
    archetype: 'bodyguard',
    intentKind: 'toll',
    intentDamage: 3,
  }),
  sparkMoth: Object.freeze({
    name: 'Spark Moth',
    side: 'choir',
    kind: 'sparkMoth',
    maxHp: 2,
    mov: 3,
    armor: 0,
    flying: true,
    archetype: 'objectiveHunter',
    intentKind: 'spark',
    intentDamage: 2,
  }),
  bellCaptain: Object.freeze({
    name: 'Bell Captain',
    side: 'choir',
    kind: 'bellCaptain',
    maxHp: 8,
    mov: 2,
    armor: 1,
    flying: false,
    archetype: 'captain',
    intentKind: 'toll',
    intentDamage: 3,
  }),
});

export const STRUCTURE_DEFS = Object.freeze({
  relay: Object.freeze({ kind: 'relay', name: 'Solar Relay', maxHp: 3, beamOnly: false }),
  pylon: Object.freeze({ kind: 'pylon', name: 'Choir Pylon', maxHp: 3, beamOnly: true }),
  hand: Object.freeze({ kind: 'hand', name: 'Colossus Hand', maxHp: 6, beamOnly: false }),
  eye: Object.freeze({ kind: 'eye', name: 'Colossus Eye', maxHp: 16, beamOnly: true, w: 4 }),
});

/**
 * Checks whether an upgrade id is active on the battle state.
 * @param {any} state
 * @param {string} upgradeId
 */
export function hasUpgrade(state, upgradeId) {
  return Array.isArray(state?.upgrades) && state.upgrades.includes(upgradeId);
}

/**
 * Creates a plain serializable Unit object from squad or Choir definitions.
 * @param {string} kind
 * @param {any} [opts]
 */
export function createUnit(kind, opts = {}) {
  const def = SQUAD_DEFS[kind] || CHOIR_DEFS[kind];
  if (!def) throw new Error(`Unknown unit kind: ${kind}`);

  const maxHp = opts.maxHp ?? def.maxHp;
  const hp = opts.hp ?? maxHp;
  const unit = {
    id: opts.id ?? def.id ?? kind,
    name: opts.name ?? def.name,
    side: opts.side ?? def.side,
    kind: def.kind,
    x: opts.x ?? 0,
    y: opts.y ?? 0,
    hp,
    maxHp,
    alive: opts.alive ?? hp > 0,
    mov: opts.mov ?? def.mov,
    armor: opts.armor ?? def.armor,
    flying: opts.flying ?? def.flying,
    acted: opts.acted ?? false,
    moved: opts.moved ?? false,
    bulwark: opts.bulwark ?? false,
    facing: opts.facing ?? (def.side === 'squad' ? 'N' : 'S'),
  };

  if (def.charges || opts.charges) {
    unit.charges = { ...(def.charges || {}), ...(opts.charges || {}) };
  }
  if (opts.upgrades && kind === 'glasswright' && opts.upgrades.includes('thirdPane')) {
    unit.charges = { ...(unit.charges || {}), setGlass: 3 };
  }

  return unit;
}

/**
 * Creates a plain serializable Structure object.
 * @param {'relay'|'pylon'|'hand'|'eye'} kind
 * @param {any} [opts]
 */
export function createStructure(kind, opts = {}) {
  const def = STRUCTURE_DEFS[kind];
  if (!def) throw new Error(`Unknown structure kind: ${kind}`);
  const maxHp = opts.maxHp ?? def.maxHp;
  const struct = {
    id: opts.id ?? kind,
    kind: def.kind,
    name: opts.name ?? def.name,
    x: opts.x ?? 0,
    y: opts.y ?? 0,
    hp: opts.hp ?? maxHp,
    maxHp,
    beamOnly: opts.beamOnly ?? def.beamOnly,
  };
  if (def.w || opts.w) struct.w = opts.w ?? def.w;
  if (opts.dir) struct.dir = opts.dir;
  return struct;
}
