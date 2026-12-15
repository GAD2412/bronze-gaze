/**
 * Campaign mission definitions (ASCII maps, initial rosters, objectives, biome palettes).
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
});

export function getMission(id) {
  return MISSIONS[id] || null;
}
