/**
 * Campaign mission definitions (ASCII maps, initial rosters, objectives, biome palettes, spawn waves).
 */

export const MISSIONS = Object.freeze({
  m1: Object.freeze({
    id: 'm1',
    number: 1,
    name: 'The Lens Yard',
    palette: 'sandstoneNoon',
    objective: 'eliminate',
    objectiveText: 'Destroy all 5 Brasswork Choir automata',
    maxTurn: 20,
    ascii: [
      '..#.....',
      './..,.\\.',
      '...^^...',
      '#..^^..#',
      '....../.',
      '.\\.,....',
      '....#...',
      '........',
    ],
    units: [
      { id: 'ysolde', kind: 'shieldwright', x: 2, y: 6, facing: 'N' },
      { id: 'tamsin', kind: 'glasswright', x: 1, y: 7, facing: 'N' },
      { id: 'oduya', kind: 'hooklancer', x: 5, y: 6, facing: 'N' },
      { id: 'pell', kind: 'sunseer', x: 3, y: 7, facing: 'N' },
      { id: 'e1', kind: 'cogHound', x: 2, y: 3, facing: 'S' },
      { id: 'e2', kind: 'cogHound', x: 5, y: 4, facing: 'S' },
      { id: 'e3', kind: 'lensSentinel', x: 3, y: 1, facing: 'S' },
      { id: 'e4', kind: 'lensSentinel', x: 6, y: 0, facing: 'S' },
      { id: 'e5', kind: 'bellGolem', x: 4, y: 2, facing: 'S' },
    ],
  }),

  m2: Object.freeze({
    id: 'm2',
    number: 2,
    name: 'Hanging Bridges',
    palette: 'morningCliff',
    objective: 'defendRelays',
    objectiveText: 'Defend Solar Relays through end of turn 5',
    maxTurn: 5,
    ascii: [
      '.,..R....',
      '...#..,..',
      '~~=~~~=~~',
      '~~=~~~=~~',
      '...,..\\..',
      '.....#...',
      '.R.......',
      '.........',
    ],
    units: [
      { id: 'ysolde', kind: 'shieldwright', x: 3, y: 5, facing: 'N' },
      { id: 'tamsin', kind: 'glasswright', x: 1, y: 7, facing: 'N' },
      { id: 'oduya', kind: 'hooklancer', x: 5, y: 6, facing: 'N' },
      { id: 'pell', kind: 'sunseer', x: 2, y: 7, facing: 'N' },
      { id: 'e1', kind: 'sparkMoth', x: 1, y: 1, facing: 'S' },
      { id: 'e2', kind: 'sparkMoth', x: 7, y: 1, facing: 'S' },
      { id: 'e3', kind: 'cogHound', x: 1, y: 0, facing: 'S' },
      { id: 'e4', kind: 'lensSentinel', x: 6, y: 0, facing: 'S' },
      { id: 'e5', kind: 'cogHound', x: 4, y: 4, facing: 'S' },
    ],
    spawnWaves: [
      { turn: 2, spawns: [{ x: 0, y: 0, kind: 'sparkMoth' }] },
      { turn: 4, spawns: [{ x: 8, y: 0, kind: 'cogHound' }] },
    ],
  }),

  m3: Object.freeze({
    id: 'm3',
    number: 3,
    name: 'Coil Gallery',
    palette: 'verdigrisHall',
    objective: 'destroyPylons',
    objectiveText: 'Destroy both Choir Pylons (beam or coil only)',
    maxTurn: 20,
    meta: { pylonDirs: ['E', 'W'] },
    ascii: [
      '..#...#..',
      './....../',
      'P.......\\',
      '....c....',
      '..# c #..'.replace(/ /g, '.'),
      '....c....',
      '/.......P',
      '......\\..',
      '.........',
    ],
    units: [
      { id: 'ysolde', kind: 'shieldwright', x: 2, y: 7, facing: 'N' },
      { id: 'tamsin', kind: 'glasswright', x: 1, y: 8, facing: 'N' },
      { id: 'oduya', kind: 'hooklancer', x: 5, y: 7, facing: 'N' },
      { id: 'pell', kind: 'sunseer', x: 4, y: 8, facing: 'N' },
      { id: 'e1', kind: 'cogHound', x: 3, y: 3, facing: 'S' },
      { id: 'e2', kind: 'cogHound', x: 5, y: 4, facing: 'S' },
      { id: 'e3', kind: 'lensSentinel', x: 4, y: 1, facing: 'S' },
      { id: 'e4', kind: 'bellGolem', x: 5, y: 3, facing: 'S' },
    ],
  }),

  m4: Object.freeze({
    id: 'm4',
    number: 4,
    name: 'Broken Causeway',
    palette: 'sunsetCauseway',
    objective: 'killCaptain',
    objectiveText: 'Defeat the Bell Captain by end of turn 6',
    maxTurn: 6,
    ascii: [
      '......^^^',
      '....../^^',
      '.....~...',
      '....~=~..',
      '..\\~...~.',
      '..~=~....',
      '.~.......',
      '^^.......',
      '^^^......',
    ],
    units: [
      { id: 'ysolde', kind: 'shieldwright', x: 1, y: 7, facing: 'N' },
      { id: 'tamsin', kind: 'glasswright', x: 0, y: 8, facing: 'N' },
      { id: 'oduya', kind: 'hooklancer', x: 2, y: 6, facing: 'N' },
      { id: 'pell', kind: 'sunseer', x: 2, y: 8, facing: 'N' },
      { id: 'e1', kind: 'bellCaptain', x: 7, y: 1, facing: 'S' },
      { id: 'e2', kind: 'cogHound', x: 5, y: 3, facing: 'S' },
      { id: 'e3', kind: 'lensSentinel', x: 6, y: 0, facing: 'S' },
      { id: 'e4', kind: 'sparkMoth', x: 4, y: 2, facing: 'S' },
    ],
    spawnWaves: [
      { turn: 2, spawns: [{ x: 8, y: 2, kind: 'cogHound' }] },
      { turn: 3, spawns: [{ x: 5, y: 0, kind: 'sparkMoth' }] },
      { turn: 4, spawns: [{ x: 8, y: 3, kind: 'cogHound' }] },
      { turn: 5, spawns: [{ x: 4, y: 0, kind: 'sparkMoth' }] },
    ],
  }),
});

export const MISSION_ORDER = ['m1', 'm2', 'm3', 'm4', 'm5'];

export function getMission(id) {
  return MISSIONS[id] || null;
}
