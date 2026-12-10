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
  // Level 1 — Hangar Perimeter (24x16)
  {
    code: 'E1M1',
    name: 'HANGAR PERIMETER',
    floorTex: FLOOR_TEX.METAL,
    ceilTex: FLOOR_TEX.TECH_CEIL,
    fogColor: [12, 16, 20],
    fogDist: 18.0,
    playerAngle: 0,
    grid: [
      '################HHHH####',
      '#P...o..#..1..z#..a.3.s#',
      '#.......D......D.......#',
      '#...z...#..t...#..o....#',
      '###D#######D#######D####',
      '#..a..z....#....s..h.r.#',
      '#..W...o...#...i....o..#',
      '#..........D.....|.....#',
      '################R#######',
      '#3.C.h.#......z..i..s..#',
      '#..2...S......o.....o..#',
      '########...............#',
      '#..1...#......c..t.....#',
      '#..2...D......2.....X..#',
      '#..s...#...............#',
      '########################',
    ],
  },

  // Level 2 — Reactor Concourse (24x16)
  {
    code: 'E1M2',
    name: 'REACTOR CONCOURSE',
    floorTex: FLOOR_TEX.METAL,
    ceilTex: FLOOR_TEX.TECH_CEIL,
    fogColor: [14, 18, 22],
    fogDist: 17.5,
    playerAngle: 0,
    grid: [
      '####HHHH################',
      '#P.a...#..z..s.#..b..2.#',
      '#..o...D.......D.......#',
      '#..1...#..i....#..s..a.#',
      '###D#######D#######D####',
      '#..........o...........#',
      '#.W..z..|..i..|..s..h..#',
      '#......................#',
      '###L####################',
      '#..h..s#..3...#..C.e...#',
      '#..r...D..t...S..2.....#',
      '#..2...#..i.d.#........#',
      '################R#######',
      '#..o...s........i...t..#',
      '#..a......d.....2...X..#',
      '########################',
    ],
  },

  // Level 3 — Toxic Processing (26x16)
  {
    code: 'E1M3',
    name: 'TOXIC PROCESSING',
    floorTex: FLOOR_TEX.METAL,
    ceilTex: FLOOR_TEX.TECH_CEIL,
    fogColor: [18, 22, 14],
    fogDist: 16.5,
    playerAngle: 0,
    grid: [
      'HHHH##################HHHH',
      'HP.W..a.#..s..i..#..y..2.H',
      'H...o...D..~~~~..D.......H',
      'H..1..z.#..~~~~..#..d..h.H',
      'HHHH#D######D#######D#HHHH',
      '#...a...#...o....#...s...#',
      '#..C....D..i..d..D..o..3.#',
      '#...h...#...o....#...2...#',
      '############Y#############',
      '#..b..2.D..t..t..D..i..e.#',
      '#.......#...~~...#.......#',
      '#..d..s.#...~~...#..s..h.#',
      '####L#####################',
      '#3.Q.e..D..o....d..#..t..#',
      '#..2....S....i.....D..X..#',
      '##########################',
    ],
  },

  // Level 4 — Sunken Barracks (26x17)
  {
    code: 'E2M1',
    name: 'SUNKEN BARRACKS',
    floorTex: FLOOR_TEX.STONE,
    ceilTex: FLOOR_TEX.TECH_CEIL,
    fogColor: [18, 16, 14],
    fogDist: 16.0,
    playerAngle: 0,
    grid: [
      'BBBBBBBBBBBBBBBBBBBBBBBBBB',
      'BP..W..#...s...#..r..3...B',
      'B..a...D..|.|..D....o....B',
      'B..1.z.#...i...#..s...h..B',
      'BBBB#D#####D######D#BBBBBB',
      'B...h.....o.o.....d......B',
      'B..C...|..i.i..|.....2...B',
      'B.................s......B',
      'BBBB#######R##############',
      'B..y..2#...t...S..Q..e...B',
      'B......D..d.d..#....3....B',
      'B..i...#...s...#..e......B',
      '###########Y##############',
      'B..o....s.....i.....o....B',
      'B..h..|....d....|...t....B',
      'B..2.......i........X....B',
      'BBBBBBBBBBBBBBBBBBBBBBBBBB',
    ],
  },

  // Level 5 — Cistern of Echoes (28x17)
  {
    code: 'E2M2',
    name: 'CISTERN OF ECHOES',
    floorTex: FLOOR_TEX.STONE,
    ceilTex: FLOOR_TEX.STONE,
    fogColor: [20, 15, 15],
    fogDist: 15.5,
    playerAngle: 0,
    grid: [
      'BBBBBBBBBBBBBBBBBBBBBBBBBBBB',
      'BP.W.a.#..s...i..#..b..3...B',
      'B..1...D..|...|..D....d....B',
      'B..z...#...o.....#..h...2..B',
      'BBBB#D######D#######D#BBBBBB',
      'B...C....#..~~~~..#....s...B',
      'B..h..o..D..~~~~..D..o..i..B',
      'B...2....#..~c~~..#....a...B',
      '####L#######################',
      'B..y..e..#..t...t..S..Q..2.B',
      'B........D...d.i...#..3....B',
      'B..c..s..#..o...o..#..e..h.B',
      '####Y############R##########',
      'B..2.....#...r....#..c..o..B',
      'B..i..d..D...3....D..d..t..B',
      'B..h.....#..e..2..#..s..X..B',
      'BBBBBBBBBBBBBBBBBBBBBBBBBBBB',
    ],
  },

  // Level 6 — Obsidian Bastion (28x17)
  {
    code: 'E2M3',
    name: 'OBSIDIAN BASTION',
    floorTex: FLOOR_TEX.STONE,
    ceilTex: FLOOR_TEX.HELL_CEIL,
    fogColor: [22, 14, 18],
    fogDist: 15.0,
    playerAngle: 0,
    grid: [
      'GGGGGGGGGGGGGGGGGGGGGGGGGGGG',
      'GP.W.C.#..s..d..#..y..3....G',
      'G..a.h.D..|..|..D....c.....G',
      'G..1...#..i..o..#..h...2...G',
      'GGGG#D#####D######D#GGGGGGGG',
      'G...2....#..t.t..#....o....G',
      'G..d..i..D..c.c..D..s...d..G',
      'G...e....#..o.o..#....3....G',
      '####Y#######################',
      'G..r..2..#..~~~..S..Q..e...G',
      'G........D..~~~..#..3..2...G',
      'G..c..s..#..~i~..#..e..h...G',
      '####R############L##########',
      'G..b..h..#..d.d..#..c...o..G',
      'G........D..o.o..D..i...t..G',
      'G..2..s..#..3.e..#..d...X..G',
      'GGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    ],
  },

  // Level 7 — Brimstone Foundry (30x17)
  {
    code: 'E3M1',
    name: 'BRIMSTONE FOUNDRY',
    floorTex: FLOOR_TEX.STONE,
    ceilTex: FLOOR_TEX.HELL_CEIL,
    fogColor: [28, 12, 10],
    fogDist: 14.5,
    playerAngle: 0,
    grid: [
      'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMM',
      'MP.W.C.#..i..d..#..r..3...h..M',
      'M..a.h.D..~~~~..D....c.......M',
      'M..1.2.#..~o~~..#..s....i....M',
      'MMMM#D#####D#######D#MMMMMMMMM',
      'M...e....#...t...#.....d.....M',
      'M..c..s..D..i.c..D..o..~~..2.M',
      'M...3....#..o.o..#.....~~..e.M',
      '####R#########################',
      'M..b..2..#.......S..Q..e..3..M',
      'M........D..d|d..#..3..2.....M',
      'M..c..i..#.......#..h....c...M',
      '####L##############Y##########',
      'M..y..h..#..~~~..#..d..c..o..M',
      'M........D..~c~..D..i..2..t..M',
      'M..2..s..#..~~~..#..3.....X..M',
      'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMM',
    ],
  },

  // Level 8 — Cathedral of Ash (30x19)
  {
    code: 'E3M2',
    name: 'CATHEDRAL OF ASH',
    floorTex: FLOOR_TEX.STONE,
    ceilTex: FLOOR_TEX.HELL_CEIL,
    fogColor: [30, 10, 12],
    fogDist: 14.0,
    playerAngle: 0,
    grid: [
      'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
      'GP.W.C.Q.#..d..c..#..b..3....G',
      'G..a.h.e.D..|..|..D....c.....G',
      'G..2.....#..i..o..#..e...2...G',
      'GGGG#D#######D#######D#GGGGGGG',
      'G...3....#..t...t..#....o....G',
      'G..d..i..D.........D..s...d..G',
      'G.........|...c...|..........G',
      'G..c..o...|..i.i..|...o...c..G',
      'G.............d..............G',
      'GGGGGGGGGGGLGGGGGGGGGGGGGGGGGG',
      'G..r..2..D..~~~.~~~..S..3..e.G',
      'G........#..~c~.~c~..#..2..2.G',
      'G..c..d..#..~~~.~~~..#..h..i.G',
      'GGGGGGGGGGGRGGGGGGGGGGGGGGGGGG',
      'G..y..e..D...o...o...#..c..d.G',
      'G........#..d..c..d..D..i..o.G',
      'G..2..h..#...3...2...#..t..X.G',
      'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    ],
  },

  // Level 9 — Abyssal Sanctum (32x19)
  {
    code: 'E3M3',
    name: 'ABYSSAL SANCTUM',
    floorTex: FLOOR_TEX.METAL,
    ceilTex: FLOOR_TEX.HELL_CEIL,
    fogColor: [34, 10, 10],
    fogDist: 13.5,
    playerAngle: 0,
    grid: [
      'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM',
      'MP.W.C.Q.#..c..d..#..y..3...e..M',
      'M..a.h.e.D..~~~~..D....c.......M',
      'M..2..3..#..~o~~..#..h....i....M',
      'MMMM#D#######D#######D#MMMMMMMMM',
      'M...e....#..t...t..#.....d.....M',
      'M..c..d..D..|...|..D..o..~~..2.M',
      'M........#..c...c..#.....~~..e.M',
      'M..i..o..#..d...d..#..s..~~..3.M',
      'MMMMMMMMMMYMMMMMMMMMMMMMMMMMMMMM',
      'M..b..2..#..~~~.~~~..#..Q..e..3M',
      'M........D..~c~.~c~..S..3..2...M',
      'M..c..d..#..~~~.~~~..#..h....c.M',
      'MMMMMMMMMMLMMMMMMMMMMMMMMMMMMMMM',
      'M..r..h..#...o...o...#..d..c..oM',
      'M........D..c..d..c..#..i..2..tM',
      'M..2..e..#...3...2...R..3..c..XM',
      'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM',
      'MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM',
    ],
  },

  // Level 10 — Heart of Hellgate (34x21)
  {
    code: 'E3M4',
    name: 'HEART OF HELLGATE',
    floorTex: FLOOR_TEX.STONE,
    ceilTex: FLOOR_TEX.HELL_CEIL,
    fogColor: [38, 8, 8],
    fogDist: 13.0,
    playerAngle: 0,
    grid: [
      'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
      'GP.W.C.Q.#..c..d..c..#..r..3...e.G',
      'G..a.h.e.D..~~~~~~~..D....c......G',
      'G..2..3..#..~o~~~o~..#..h...i....G',
      'GGGG#D########D########D#GGGGGGGGG',
      'G...e....#...t.....t...#....d....G',
      'G..c..d..D...|.....|...D..o.~~.2.G',
      'G........#...c..d..c...#....~~.e.G',
      'G..i..o..#...d..c..d...#..s.~~.3.G',
      'G........#...|.....|...#.........G',
      'GGGGGGGGGGGRGGGGGGGGGGGGGGGGGGGGGG',
      'G..y..2..#..~~~~...~~~~..#..3..e.G',
      'G........D..~c~~...~~c~..S..2..2.G',
      'G..c..d..#..~~~~...~~~~..#..h..c.G',
      'GGGGGGGGGGGYGGGGGGGGGGGGGGGGGGGGGG',
      'G..b..h..#...o...t...o...#..d.c.oG',
      'G........D..c..d...d..c..#..i.2.tG',
      'G..2..e..#...3...2...3...#..c.d..G',
      'GGGGGGGGGGGLGGGGGGGGGGGGGGGGGGGGGG',
      'G..3..e..D..2...3...2..D..c..d..XG',
      'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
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
