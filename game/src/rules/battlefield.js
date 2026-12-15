/**
 * Pure grid definitions, terrain lookup table, ASCII map parsing, and spatial queries.
 */

export const DIRS = Object.freeze({
  N: Object.freeze({ dx: 0, dy: -1 }),
  E: Object.freeze({ dx: 1, dy: 0 }),
  S: Object.freeze({ dx: 0, dy: 1 }),
  W: Object.freeze({ dx: -1, dy: 0 }),
});

export const DIR_ORDER = Object.freeze(['N', 'E', 'S', 'W']);

const OPPOSITE_DIR = Object.freeze({ N: 'S', E: 'W', S: 'N', W: 'E' });

export const TERRAIN = Object.freeze({
  floor: Object.freeze({ moveCost: 1, blocksMove: false, blocksBeam: false, flyerWalkable: true, height: 0 }),
  rubble: Object.freeze({ moveCost: 2, blocksMove: false, blocksBeam: false, flyerWalkable: true, height: 0 }),
  terrace: Object.freeze({ moveCost: 1, blocksMove: false, blocksBeam: false, flyerWalkable: true, height: 1 }),
  pillar: Object.freeze({ moveCost: Infinity, blocksMove: true, blocksBeam: true, flyerWalkable: false, height: 1 }),
  chasm: Object.freeze({ moveCost: Infinity, blocksMove: true, blocksBeam: false, flyerWalkable: true, height: 0 }),
  bridge: Object.freeze({ moveCost: 1, blocksMove: false, blocksBeam: false, flyerWalkable: true, height: 0 }),
  mirror: Object.freeze({ moveCost: Infinity, blocksMove: true, blocksBeam: false, flyerWalkable: false, height: 0 }),
  prism: Object.freeze({ moveCost: Infinity, blocksMove: true, blocksBeam: false, flyerWalkable: false, height: 0 }),
  coil: Object.freeze({ moveCost: Infinity, blocksMove: true, blocksBeam: true, flyerWalkable: false, height: 0 }),
  colossus: Object.freeze({ moveCost: Infinity, blocksMove: true, blocksBeam: true, flyerWalkable: false, height: 1 }),
  eye: Object.freeze({ moveCost: Infinity, blocksMove: true, blocksBeam: true, flyerWalkable: false, height: 1 }),
});

/**
 * Returns the opposite cardinal direction.
 * @param {'N'|'E'|'S'|'W'} dir
 * @returns {'N'|'E'|'S'|'W'}
 */
export function oppositeDir(dir) {
  return OPPOSITE_DIR[dir];
}

/**
 * Returns a cardinal direction if (dx, dy) lies strictly on an axis, otherwise null.
 * @param {number} dx
 * @param {number} dy
 * @returns {'N'|'E'|'S'|'W'|null}
 */
export function dirFromDelta(dx, dy) {
  if (dx === 0 && dy < 0) return 'N';
  if (dx > 0 && dy === 0) return 'E';
  if (dx === 0 && dy > 0) return 'S';
  if (dx < 0 && dy === 0) return 'W';
  return null;
}

/**
 * Creates a plain serializable tile object.
 * @param {keyof typeof TERRAIN} t
 * @param {'/'|'\\'} [orient]
 */
export function createTile(t, orient) {
  const def = TERRAIN[t];
  if (!def) throw new Error(`Unknown terrain type: ${t}`);
  const tile = { t, h: def.height };
  if (t === 'mirror') tile.orient = orient === '\\' ? '\\' : '/';
  return tile;
}

/**
 * Parses an ASCII map into a Board and embedded structures (relays, pylons, eye).
 * @param {string[]} lines
 * @param {{ pylonDirs?: Array<'N'|'E'|'S'|'W'>, beamOnlyEye?: boolean }} [meta]
 */
export function parseAsciiBoard(lines, meta = {}) {
  const h = lines.length;
  const w = h > 0 ? lines[0].length : 0;
  const tiles = [];
  const structures = [];
  let relayCount = 0;
  let pylonCount = 0;

  for (let y = 0; y < h; y++) {
    const row = lines[y];
    let eyeStart = -1;
    for (let x = 0; x < w; x++) {
      const ch = row[x] || '.';
      if (ch === 'E') {
        if (eyeStart === -1) eyeStart = x;
        tiles.push(createTile('eye'));
        if (x === w - 1 || row[x + 1] !== 'E') {
          structures.push({
            id: 'eye',
            kind: 'eye',
            name: 'Colossus Eye',
            x: eyeStart,
            y,
            w: x - eyeStart + 1,
            hp: 16,
            maxHp: 16,
            beamOnly: meta.beamOnlyEye ?? true,
          });
          eyeStart = -1;
        }
        continue;
      }

      switch (ch) {
        case '.':
          tiles.push(createTile('floor'));
          break;
        case ',':
          tiles.push(createTile('rubble'));
          break;
        case '^':
          tiles.push(createTile('terrace'));
          break;
        case '#':
          tiles.push(createTile('pillar'));
          break;
        case '~':
          tiles.push(createTile('chasm'));
          break;
        case '=':
          tiles.push(createTile('bridge'));
          break;
        case '/':
          tiles.push(createTile('mirror', '/'));
          break;
        case '\\':
          tiles.push(createTile('mirror', '\\'));
          break;
        case '*':
          tiles.push(createTile('prism'));
          break;
        case 'c':
          tiles.push(createTile('coil'));
          break;
        case 'B':
          tiles.push(createTile('colossus'));
          break;
        case 'R':
          tiles.push(createTile('floor'));
          relayCount += 1;
          structures.push({
            id: `relay${relayCount}`,
            kind: 'relay',
            name: `Solar Relay ${relayCount}`,
            x,
            y,
            hp: 3,
            maxHp: 3,
            beamOnly: false,
          });
          break;
        case 'P': {
          tiles.push(createTile('floor'));
          const dir = meta.pylonDirs?.[pylonCount] ?? 'S';
          pylonCount += 1;
          structures.push({
            id: `pylon${pylonCount}`,
            kind: 'pylon',
            name: `Choir Pylon ${pylonCount}`,
            x,
            y,
            hp: 3,
            maxHp: 3,
            beamOnly: true,
            dir,
          });
          break;
        }
        default:
          throw new Error(`Unknown ASCII map symbol '${ch}' at (${x},${y})`);
      }
    }
  }

  return { board: { w, h, tiles }, structures };
}

/**
 * @param {{ w: number, h: number }} board
 * @param {number} x
 * @param {number} y
 */
export function inBounds(board, x, y) {
  return x >= 0 && y >= 0 && x < board.w && y < board.h;
}

/**
 * @param {{ w: number, h: number, tiles: any[] }} board
 * @param {number} x
 * @param {number} y
 */
export function tileAt(board, x, y) {
  if (!inBounds(board, x, y)) return null;
  return board.tiles[y * board.w + x];
}

/**
 * Replaces the tile at (x, y) in place.
 * @param {{ w: number, h: number, tiles: any[] }} board
 * @param {number} x
 * @param {number} y
 * @param {any} tile
 */
export function setTile(board, x, y, tile) {
  if (!inBounds(board, x, y)) return false;
  board.tiles[y * board.w + x] = tile;
  return true;
}

/**
 * True if a unit with the given flying flag can enter tile (x, y) ignoring occupancy.
 * @param {any} board
 * @param {number} x
 * @param {number} y
 * @param {boolean} [flying]
 */
export function isWalkable(board, x, y, flying = false) {
  const tile = tileAt(board, x, y);
  if (!tile) return false;
  const def = TERRAIN[tile.t];
  return flying ? def.flyerWalkable : !def.blocksMove;
}

/**
 * Movement cost to step from (fromX, fromY) onto (toX, toY).
 * Climbing from height 0 to height 1 costs 2; level or descending uses base terrain cost.
 */
export function moveStepCost(board, fromX, fromY, toX, toY, flying = false) {
  if (!isWalkable(board, toX, toY, flying)) return Infinity;
  const fromTile = tileAt(board, fromX, fromY);
  const toTile = tileAt(board, toX, toY);
  if (flying && toTile.t === 'chasm') return 1;
  if (toTile.h > fromTile.h) return 2;
  return TERRAIN[toTile.t].moveCost;
}

/**
 * True if the tile stops a beam outright (excluding mirrors/prisms which redirect/split).
 * @param {{ t: string } | null} tile
 */
export function blocksBeam(tile) {
  if (!tile) return true;
  return TERRAIN[tile.t].blocksBeam;
}

/**
 * Orthogonal in-bounds neighbours in deterministic N, E, S, W order.
 * @param {any} board
 * @param {number} x
 * @param {number} y
 */
export function neighbors(board, x, y) {
  const out = [];
  for (const dir of DIR_ORDER) {
    const { dx, dy } = DIRS[dir];
    const nx = x + dx;
    const ny = y + dy;
    if (inBounds(board, nx, ny)) out.push({ x: nx, y: ny, dir });
  }
  return out;
}

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/**
 * Returns the living unit at (x, y) or null.
 */
export function unitAt(state, x, y) {
  for (const u of state.units) {
    if (u.hp > 0 && u.alive !== false && u.x === x && u.y === y) return u;
  }
  return null;
}

/**
 * Returns the living structure covering (x, y) or null.
 */
export function structureAt(state, x, y) {
  for (const s of state.structures) {
    if (s.hp <= 0) continue;
    const width = s.w || 1;
    if (y === s.y && x >= s.x && x < s.x + width) return s;
  }
  return null;
}

export function isOccupied(state, x, y) {
  return Boolean(unitAt(state, x, y) || structureAt(state, x, y));
}
