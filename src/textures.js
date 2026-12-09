// Procedural 64x64 pixel textures stored as packed 32-bit RGBA integers

export const TEX_SIZE = 64;

export const TEX = {
  UAC_PANEL: 1,
  TECH_HAZARD: 2,
  STONE_BRICK: 3,
  DOOR_STEEL: 4,
  DOOR_RED: 5,
  DOOR_YELLOW: 6,
  DOOR_BLUE: 7,
  EXIT_DOOR: 8,
  EXIT_SWITCH: 9,
  HELL_BRICK: 10,
  DEMON_MARBLE: 11,
  SECRET_STONE: 12,
};

export const FLOOR_TEX = {
  METAL: 1,
  STONE: 2,
  LAVA: 3,
  TECH_CEIL: 4,
  HELL_CEIL: 5,
};

// Detect host endianness for Uint32Array <-> ImageData compatibility
const isLittleEndian = (() => {
  const buf = new ArrayBuffer(4);
  new Uint32Array(buf)[0] = 0x0a0b0c0d;
  return new Uint8ClampedArray(buf)[0] === 0x0d;
})();

export function packRGBA(r, g, b, a = 255) {
  const rr = r & 255;
  const gg = g & 255;
  const bb = b & 255;
  const aa = a & 255;
  if (isLittleEndian) {
    return ((aa << 24) | (bb << 16) | (gg << 8) | rr) >>> 0;
  }
  return ((rr << 24) | (gg << 16) | (bb << 8) | aa) >>> 0;
}

function hash2d(x, y, seed = 0) {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function createTexBuffer(fn) {
  const buf = new Uint32Array(TEX_SIZE * TEX_SIZE);
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const [r, g, b] = fn(x, y);
      buf[y * TEX_SIZE + x] = packRGBA(clampByte(r), clampByte(g), clampByte(b), 255);
    }
  }
  return buf;
}

function buildDoorTexture(stripeColor) {
  return createTexBuffer((x, y) => {
    const noise = (hash2d(x, y, 42) - 0.5) * 14;
    let r = 82 + noise;
    let g = 88 + noise;
    let b = 94 + noise;

    // Outer frame
    if (x < 4 || x >= 60 || y < 4 || y >= 60) {
      r = 48 + noise;
      g = 52 + noise;
      b = 58 + noise;
    }
    // Center seam
    if (x === 31 || x === 32) {
      r *= 0.45;
      g *= 0.45;
      b *= 0.45;
    }
    // Horizontal recessed grooves
    if (y === 16 || y === 47) {
      r *= 0.55;
      g *= 0.55;
      b *= 0.55;
    }
    // Rivets
    if ((x === 7 || x === 56) && (y % 12 === 6)) {
      r += 40;
      g += 40;
      b += 40;
    }
    // Lock / accent bar
    if (stripeColor && x >= 12 && x <= 51 && y >= 24 && y <= 39) {
      if (y === 24 || y === 39 || x === 12 || x === 51) {
        return [28, 28, 32];
      }
      const glow = 0.78 + 0.22 * Math.sin(x * 0.35);
      return [stripeColor[0] * glow, stripeColor[1] * glow, stripeColor[2] * glow];
    }
    // Standard steel caution chevrons on plain door
    if (!stripeColor && y >= 50 && y <= 57 && x >= 6 && x < 58) {
      const stripe = ((x + y) >> 2) & 1;
      return stripe ? [210, 165, 30] : [28, 28, 28];
    }
    return [r, g, b];
  });
}

export function generateTextures() {
  const walls = {};
  const flats = {};

  // 1: UAC Metal Panel
  walls[TEX.UAC_PANEL] = createTexBuffer((x, y) => {
    const n = (hash2d(x, y, 1) - 0.5) * 12;
    let r = 92 + n;
    let g = 96 + n;
    let b = 104 + n;
    // Panel borders
    if (x === 0 || x === 31 || x === 63 || y === 0 || y === 31 || y === 63) {
      r *= 0.55;
      g *= 0.55;
      b *= 0.55;
    } else if (x === 1 || x === 32 || y === 1 || y === 32) {
      r += 24;
      g += 24;
      b += 24;
    }
    // Corner bolts
    if ((x % 32 === 4 || x % 32 === 27) && (y % 32 === 4 || y % 32 === 27)) {
      return [155, 160, 168];
    }
    // Vent slots on upper-right quadrant
    if (x >= 38 && x <= 57 && y >= 8 && y <= 23 && y % 3 === 0) {
      return [30, 34, 38];
    }
    // Glowing green UAC status light
    if (x >= 10 && x <= 14 && y >= 10 && y <= 13) {
      return [50, 235, 95];
    }
    return [r, g, b];
  });

  // 2: Tech Hazard Trim
  walls[TEX.TECH_HAZARD] = createTexBuffer((x, y) => {
    const n = (hash2d(x, y, 2) - 0.5) * 14;
    if (y >= 48) {
      const diag = ((x + y) >> 3) & 1;
      return diag ? [215, 160, 28] : [30, 28, 26];
    }
    if (y === 46 || y === 47) return [32, 32, 34];
    let r = 74 + n;
    let g = 78 + n;
    let b = 82 + n;
    if (x % 16 === 0) {
      r *= 0.6;
      g *= 0.6;
      b *= 0.6;
    }
    // Vertical pipe rib
    if (x >= 26 && x <= 37 && y < 46) {
      const shade = 1 - Math.abs(x - 31.5) / 8;
      return [75 + shade * 65, 65 + shade * 50, 58 + shade * 40];
    }
    return [r, g, b];
  });

  // 3: Classic Weathered Stone Brick
  const stoneGen = (seed) =>
    createTexBuffer((x, y) => {
      const row = y >> 4;
      const offset = (row & 1) * 16;
      const bx = (x + offset) & 31;
      const by = y & 15;
      const n = (hash2d(x, y, seed) - 0.5) * 20;
      const brickTint = (hash2d((x + offset) >> 5, row, seed + 5) - 0.5) * 24;

      if (by === 0 || bx === 0) {
        return [42 + n * 0.4, 38 + n * 0.4, 35 + n * 0.4];
      }
      let r = 104 + brickTint + n;
      let g = 96 + brickTint + n;
      let b = 88 + brickTint + n;
      if (by === 1 || bx === 1) {
        r += 16;
        g += 15;
        b += 14;
      }
      // Subtle grime near bottom
      if (y > 46) {
        const grime = (y - 46) / 18;
        g += grime * 14;
        r -= grime * 14;
        b -= grime * 16;
      }
      return [r, g, b];
    });

  walls[TEX.STONE_BRICK] = stoneGen(10);
  // Secret wall looks almost identical to stone brick with a tiny crack
  walls[TEX.SECRET_STONE] = createTexBuffer((x, y) => {
    const packed = walls[TEX.STONE_BRICK][y * TEX_SIZE + x];
    let r = packed & 255;
    let g = (packed >> 8) & 255;
    let b = (packed >> 16) & 255;
    if (x >= 29 && x <= 32 && y >= 18 && y <= 44 && (x + y) % 5 === 0) {
      r *= 0.72;
      g *= 0.72;
      b *= 0.72;
    }
    return [r, g, b];
  });

  // 4-7: Doors
  walls[TEX.DOOR_STEEL] = buildDoorTexture(null);
  walls[TEX.DOOR_RED] = buildDoorTexture([235, 42, 38]);
  walls[TEX.DOOR_YELLOW] = buildDoorTexture([242, 205, 40]);
  walls[TEX.DOOR_BLUE] = buildDoorTexture([52, 130, 245]);

  // 8: Exit Door
  walls[TEX.EXIT_DOOR] = createTexBuffer((x, y) => {
    const packed = walls[TEX.DOOR_STEEL][y * TEX_SIZE + x];
    let r = packed & 255;
    let g = (packed >> 8) & 255;
    let b = (packed >> 16) & 255;
    if (x >= 14 && x <= 49 && y >= 18 && y <= 34) {
      if (x === 14 || x === 49 || y === 18 || y === 34) return [20, 20, 20];
      // Simple pixel "EXIT" bar
      const lx = x - 18;
      const ly = y - 21;
      let lit = false;
      if (ly >= 0 && ly < 10) {
        // E
        if (lx >= 0 && lx < 5 && (lx === 0 || ly === 0 || ly === 4 || ly === 9)) lit = true;
        // X
        if (lx >= 7 && lx < 13 && (Math.abs((lx - 7) - Math.floor(ly / 2)) <= 1 || Math.abs((12 - lx) - Math.floor(ly / 2)) <= 1)) lit = true;
        // I
        if (lx >= 15 && lx < 18 && (lx === 16 || ly === 0 || ly === 9)) lit = true;
        // T
        if (lx >= 20 && lx < 26 && (ly === 0 || lx === 22 || lx === 23)) lit = true;
      }
      return lit ? [255, 65, 50] : [45, 12, 10];
    }
    return [r, g, b];
  });

  // 9: Exit Switch Wall
  walls[TEX.EXIT_SWITCH] = createTexBuffer((x, y) => {
    const packed = walls[TEX.UAC_PANEL][y * TEX_SIZE + x];
    let r = packed & 255;
    let g = (packed >> 8) & 255;
    let b = (packed >> 16) & 255;
    if (x >= 20 && x <= 43 && y >= 18 && y <= 46) {
      if (x === 20 || x === 43 || y === 18 || y === 46) return [24, 24, 28];
      if (x >= 26 && x <= 37 && y >= 24 && y <= 36) {
        return y < 30 ? [240, 48, 36] : [55, 245, 95];
      }
      return [54, 56, 62];
    }
    return [r, g, b];
  });

  // 10: Hell Brick
  walls[TEX.HELL_BRICK] = createTexBuffer((x, y) => {
    const row = y >> 4;
    const offset = (row & 1) * 16;
    const bx = (x + offset) & 31;
    const by = y & 15;
    const n = (hash2d(x, y, 77) - 0.5) * 22;
    if (by === 0 || bx === 0) {
      // Glowing magma mortar lines
      const pulse = 0.7 + 0.3 * Math.sin(x * 0.25 + y * 0.2);
      return [225 * pulse, 68 * pulse, 18 * pulse];
    }
    const tint = (hash2d((x + offset) >> 5, row, 88) - 0.5) * 25;
    return [102 + tint + n, 34 + tint * 0.4 + n * 0.5, 28 + tint * 0.3 + n * 0.5];
  });

  // 11: Demon Marble
  walls[TEX.DEMON_MARBLE] = createTexBuffer((x, y) => {
    const vein = Math.sin(x * 0.14 + Math.sin(y * 0.12) * 2.2) * 16;
    const n = (hash2d(x, y, 99) - 0.5) * 12;
    let r = 42 + vein + n;
    let g = 64 + vein + n;
    let b = 46 + vein + n;

    // Carved demon eyes + horns silhouette in center
    const dx = x - 32;
    const dy = y - 30;
    const dist = Math.hypot(dx, dy);
    if (dist < 16 && dist > 13) {
      return [110, 40, 35];
    }
    if ((Math.abs(dx - -6) <= 2 || Math.abs(dx - 6) <= 2) && Math.abs(dy + 2) <= 2) {
      return [255, 70, 30];
    }
    if (Math.abs(dx) <= 6 && dy >= 5 && dy <= 9 && (x % 2 === 0)) {
      return [165, 145, 120];
    }
    return [r, g, b];
  });

  // Floor & Ceiling Flats
  flats[FLOOR_TEX.METAL] = createTexBuffer((x, y) => {
    const n = (hash2d(x, y, 200) - 0.5) * 10;
    const tx = x & 31;
    const ty = y & 31;
    if (tx === 0 || ty === 0) return [32, 36, 40];
    if ((x & 7) === 3 && (y & 7) === 3) return [42, 46, 52];
    return [62 + n, 66 + n, 72 + n];
  });

  flats[FLOOR_TEX.STONE] = createTexBuffer((x, y) => {
    const n = (hash2d(x, y, 201) - 0.5) * 18;
    const tx = x & 15;
    const ty = y & 15;
    if (tx === 0 || ty === 0) return [35, 32, 30];
    return [68 + n, 62 + n, 56 + n];
  });

  flats[FLOOR_TEX.LAVA] = createTexBuffer((x, y) => {
    const wave = Math.sin(x * 0.22 + y * 0.14) + Math.cos(y * 0.25 - x * 0.1);
    const n = (hash2d(x, y, 202) - 0.5) * 28;
    return [185 + wave * 35 + n, 52 + wave * 28 + n * 0.5, 10 + Math.max(0, wave) * 15];
  });

  flats[FLOOR_TEX.TECH_CEIL] = createTexBuffer((x, y) => {
    const n = (hash2d(x, y, 203) - 0.5) * 8;
    if (x >= 22 && x <= 41 && y >= 22 && y <= 41) {
      return [165, 175, 185]; // Recessed ceiling light panel
    }
    if ((x & 15) === 0 || (y & 15) === 0) return [24, 26, 30];
    return [44 + n, 46 + n, 52 + n];
  });

  flats[FLOOR_TEX.HELL_CEIL] = createTexBuffer((x, y) => {
    const n = (hash2d(x, y, 204) - 0.5) * 14;
    const wave = Math.sin(x * 0.12) * Math.cos(y * 0.12) * 12;
    return [42 + wave + n, 20 + n * 0.4, 18 + n * 0.4];
  });

  return { walls, flats };
}
