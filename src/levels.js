import { TEX, FLOOR_TEX } from './textures.js';

// Map ASCII Legend:
// Walls:
//   # = UAC_PANEL
//   H = TECH_HAZARD
//   B = STONE_BRICK
//   M = HELL_BRICK
//   G = DEMON_MARBLE
//   S = SECRET_STONE (pushable / opens like a secret door!)
// Doors / Switches:
//   D = Steel Door
//   R = Red Keycard Door
//   Y = Yellow Keycard Door
//   L = Blue Keycard Door
//   E = Exit Door
//   X = Exit Switch (press Space/E facing it to finish level)
// Floors:
//   . = standard floor
//   ~ = lava floor (damaging!)
// Entities (replaced with '.' floor on load):
//   P = Player Start (facing East or specified angle)
//   z = Zombieman
//   s = Shotgun Guy
//   i = Imp
//   d = Pinky Demon
//   c = Cacodemon
//   1 = Stimpack (+15 HP)
//   2 = Medikit (+25 HP)
//   3 = Armor Vest (+50 Armor)
//   a = Ammo Clip (+10 Bullets)
//   h = Shell Box (+8 Shells)
//   e = Plasma Cells (+20 Cells)
//   W = Shotgun Pickup
//   C = Chaingun Pickup
//   Q = Plasma Rifle Pickup
//   r = Red Keycard
//   y = Yellow Keycard
//   b = Blue Keycard
//   o = Explosive Barrel
//   t = Standing Torch
//   | = Pillar

export const LEVEL_DEFS = [
  {
    code: 'E1M1',
    name: 'HANGAR BREACH',
    floorTex: FLOOR_TEX.METAL,
    ceilTex: FLOOR_TEX.TECH_CEIL,
    fogColor: [10, 11, 14],
    fogDist: 13.5,
    playerAngle: 0,
    grid: [
      '################HHHH####',
      '#P..o..#...1..z#..a.3.s#',
      '#......D.......D.......#',
      '#..z...#..t.t..#..o....#',
      '###D#######D#######D####',
      '#..a..z....#....s..h...#',
      '#..W...o...|..i....o...#',
      '#..........D...........#',
      '#..1.......#..t.....2..#',
      '####SSS#####HDHH###R####',
      '#3.C.h.#..........#....#',
      '#..2...#..z..i..s.#.t..#',
      '########..o....o..#....#',
      '#r...s.#..........#.X..#',
      '#..h...D..........#....#',
      '########################',
    ],
  },
  {
    code: 'E1M2',
    name: 'NUCLEAR PROCESSING',
    floorTex: FLOOR_TEX.STONE,
    ceilTex: FLOOR_TEX.TECH_CEIL,
    fogColor: [14, 13, 10],
    fogDist: 12.5,
    playerAngle: 0,
    grid: [
      'BBBBBBBBBBBBBBBBBBBBBBBB',
      'BP.a.#1..s...#...y..d..B',
      'B..z.D...o...D..|...|..B',
      'B....#..i....#....s....B',
      'BBBDBBBBBBBBBBBBBBDBBBBB',
      'B..h....|....i..o...a..B',
      'B.W..z.....o......z..3.B',
      'B.......|....h.........B',
      'BBDBBBBBBBBBBBBBYBBBBBBB',
      'B.b.#..s...d..#..Q.e.2.B',
      'B.2.D..t...t..S........B',
      'B...#....i....#..e...c.B',
      'BBBBBBBBLBBBBBBBBBBBBBBB',
      'B..o..d....i...o..t....B',
      'B..h....s....d....2..X.B',
      'BBBBBBBBBBBBBBBBBBBBBBBB',
    ],
  },
  {
    code: 'E1M3',
    name: 'HELLGATE SANCTUM',
    floorTex: FLOOR_TEX.STONE,
    ceilTex: FLOOR_TEX.HELL_CEIL,
    fogColor: [24, 6, 6],
    fogDist: 12.0,
    playerAngle: 0,
    grid: [
      'MMMMMMMMMMMMMMMMMMMMMMMMMM',
      'MP..W..t.#.2..i...#.r.e.dM',
      'M..a.3...D...~~~..D..t...M',
      'M..s...t.#..i.c...#...c..M',
      'MMMMDMMMMMMGGGGGGGMMMMRMMM',
      'M..h..o.....t...t.....o..M',
      'M....d...~~~.....~~~..i..M',
      'M.C......~..|...|.~~....eM',
      'M..1..i..~~~.....~~~..d..M',
      'MMMMDMMMMMMSSSMMMMGGGGLMMM',
      'M.b...2.#..Q.c..d...#....M',
      'M...e...D..t.....t..D..2.M',
      'M..o....#..i..c..i..#.t..M',
      'MMMMMMMMMMGGGGGGGGGMMXMMMM',
    ],
  },
];

const WALL_CHAR_MAP = {
  '#': TEX.UAC_PANEL,
  H: TEX.TECH_HAZARD,
  B: TEX.STONE_BRICK,
  M: TEX.HELL_BRICK,
  G: TEX.DEMON_MARBLE,
  S: TEX.SECRET_STONE,
  D: TEX.DOOR_STEEL,
  R: TEX.DOOR_RED,
  Y: TEX.DOOR_YELLOW,
  L: TEX.DOOR_BLUE,
  E: TEX.EXIT_DOOR,
  X: TEX.EXIT_SWITCH,
};

const DOOR_CHARS = new Set(['D', 'R', 'Y', 'L', 'E', 'S']);

const DOOR_KEY_MAP = {
  R: 'red',
  Y: 'yellow',
  L: 'blue',
};

export function parseLevel(index, difficulty = 1) {
  const def = LEVEL_DEFS[index % LEVEL_DEFS.length];
  const rows = def.grid.length;
  const cols = def.grid[0].length;

  const walls = new Uint8Array(rows * cols);
  const floorOverrides = new Uint8Array(rows * cols);
  const doors = new Map();
  const entities = [];
  const lights = [];

  let playerStart = { x: 1.5, y: 1.5, angle: def.playerAngle || 0 };
  let totalKills = 0;
  let totalItems = 0;
  let totalSecrets = 0;

  // Difficulty multipliers
  const hpMult = difficulty === 0 ? 0.75 : difficulty === 2 ? 1.25 : 1.0;

  for (let r = 0; r < rows; r++) {
    const line = def.grid[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[c] || '#';
      const idx = r * cols + c;

      if (WALL_CHAR_MAP[ch]) {
        walls[idx] = WALL_CHAR_MAP[ch];
        if (DOOR_CHARS.has(ch)) {
          const isSecret = ch === 'S';
          doors.set(idx, {
            col: c,
            row: r,
            idx,
            tex: WALL_CHAR_MAP[ch],
            openAmount: 0,
            state: 'closed', // 'closed' | 'opening' | 'open' | 'closing'
            timer: 0,
            keyRequired: DOOR_KEY_MAP[ch] || null,
            isSecret,
            secretFound: false,
          });
        }
        continue;
      }

      if (ch === '~') {
        floorOverrides[idx] = FLOOR_TEX.LAVA;
        lights.push({ x: c + 0.5, y: r + 0.5, radius: 2.2, intensity: 0.45, flicker: true });
        continue;
      }

      const x = c + 0.5;
      const y = r + 0.5;

      switch (ch) {
        case 'P':
          playerStart = { x, y, angle: def.playerAngle || 0 };
          break;
        case 'z':
          entities.push(createEnemy('zombieman', x, y, hpMult, difficulty));
          totalKills++;
          break;
        case 's':
          entities.push(createEnemy('shotgunguy', x, y, hpMult, difficulty));
          totalKills++;
          break;
        case 'i':
          entities.push(createEnemy('imp', x, y, hpMult, difficulty));
          totalKills++;
          break;
        case 'd':
          entities.push(createEnemy('demon', x, y, hpMult, difficulty));
          totalKills++;
          break;
        case 'c':
          entities.push(createEnemy('caco', x, y, hpMult, difficulty));
          totalKills++;
          break;
        case '1':
          entities.push({ kind: 'pickup', itemType: 'stimpack', sprite: 'stimpack', x, y, radius: 0.35 });
          totalItems++;
          break;
        case '2':
          entities.push({ kind: 'pickup', itemType: 'medikit', sprite: 'medikit', x, y, radius: 0.35 });
          totalItems++;
          break;
        case '3':
          entities.push({ kind: 'pickup', itemType: 'armor', sprite: 'armor', x, y, radius: 0.35 });
          totalItems++;
          break;
        case 'a':
          entities.push({ kind: 'pickup', itemType: 'clip', sprite: 'clip', x, y, radius: 0.35 });
          totalItems++;
          break;
        case 'h':
          entities.push({ kind: 'pickup', itemType: 'shells', sprite: 'shells', x, y, radius: 0.35 });
          totalItems++;
          break;
        case 'e':
          entities.push({ kind: 'pickup', itemType: 'cells', sprite: 'cells', x, y, radius: 0.35 });
          totalItems++;
          break;
        case 'W':
          entities.push({ kind: 'pickup', itemType: 'shotgun', sprite: 'shotgun_pickup', x, y, radius: 0.38 });
          totalItems++;
          break;
        case 'C':
          entities.push({ kind: 'pickup', itemType: 'chaingun', sprite: 'chaingun_pickup', x, y, radius: 0.38 });
          totalItems++;
          break;
        case 'Q':
          entities.push({ kind: 'pickup', itemType: 'plasma', sprite: 'plasma_pickup', x, y, radius: 0.38 });
          totalItems++;
          break;
        case 'r':
          entities.push({ kind: 'pickup', itemType: 'key_red', sprite: 'key_red', x, y, radius: 0.35 });
          totalItems++;
          break;
        case 'y':
          entities.push({ kind: 'pickup', itemType: 'key_yellow', sprite: 'key_yellow', x, y, radius: 0.35 });
          totalItems++;
          break;
        case 'b':
          entities.push({ kind: 'pickup', itemType: 'key_blue', sprite: 'key_blue', x, y, radius: 0.35 });
          totalItems++;
          break;
        case 'o':
          entities.push({
            kind: 'barrel',
            sprite: 'barrel',
            x,
            y,
            radius: 0.32,
            hp: 24,
            alive: true,
          });
          break;
        case 't':
          entities.push({ kind: 'prop', sprite: 'torch', x, y, radius: 0.22, animated: true });
          lights.push({ x, y, radius: 3.4, intensity: 0.65, flicker: true });
          break;
        case '|':
          entities.push({ kind: 'prop', sprite: 'pillar', x, y, radius: 0.28, solid: true });
          break;
      }
    }
  }

  // Count contiguous secret door clusters as 1 secret each
  const visitedSecret = new Set();
  for (const door of doors.values()) {
    if (!door.isSecret || visitedSecret.has(door.idx)) continue;
    totalSecrets++;
    const stack = [door];
    visitedSecret.add(door.idx);
    while (stack.length > 0) {
      const cur = stack.pop();
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nIdx = (cur.row + dr) * cols + (cur.col + dc);
        const nd = doors.get(nIdx);
        if (nd && nd.isSecret && !visitedSecret.has(nIdx)) {
          visitedSecret.add(nIdx);
          stack.push(nd);
        }
      }
    }
  }

  return {
    code: def.code,
    name: def.name,
    cols,
    rows,
    walls,
    floorOverrides,
    floorTex: def.floorTex,
    ceilTex: def.ceilTex,
    fogColor: def.fogColor,
    fogDist: def.fogDist,
    doors,
    entities,
    lights,
    playerStart,
    discovered: new Uint8Array(rows * cols),
    stats: {
      totalKills,
      kills: 0,
      totalItems,
      items: 0,
      totalSecrets,
      secrets: 0,
    },
  };
}

function createEnemy(type, x, y, hpMult, difficulty) {
  const speedBoost = difficulty === 2 ? 1.2 : 1.0;
  const specs = {
    zombieman: { hp: 32, speed: 1.55, radius: 0.32, attackRange: 10, melee: false, attackCd: 1.35, drop: 'clip' },
    shotgunguy: { hp: 50, speed: 1.65, radius: 0.34, attackRange: 8.5, melee: false, attackCd: 1.6, drop: 'shells' },
    imp: { hp: 65, speed: 1.9, radius: 0.34, attackRange: 11, melee: false, attackCd: 1.45, drop: null },
    demon: { hp: 115, speed: 2.85, radius: 0.38, attackRange: 1.25, melee: true, attackCd: 0.78, drop: null },
    caco: { hp: 165, speed: 1.75, radius: 0.42, attackRange: 12, melee: false, attackCd: 1.5, drop: null },
  };
  const s = specs[type];
  return {
    kind: 'enemy',
    type,
    x,
    y,
    radius: s.radius,
    hp: Math.round(s.hp * hpMult),
    maxHp: Math.round(s.hp * hpMult),
    speed: s.speed * speedBoost,
    attackRange: s.attackRange,
    melee: s.melee,
    attackCooldownBase: s.attackCd * (difficulty === 2 ? 0.8 : 1.0),
    attackTimer: 0.4 + Math.random() * 0.5,
    painTimer: 0,
    attackAnimTimer: 0,
    walkPhase: Math.random() * 6,
    alerted: false,
    alive: true,
    drop: s.drop,
    strafeDir: Math.random() < 0.5 ? -1 : 1,
  };
}
