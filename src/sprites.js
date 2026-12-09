import { packRGBA, TEX_SIZE } from './textures.js';

// Helper canvas-free 64x64 pixel sprite painter
class SpriteCanvas {
  constructor(size = TEX_SIZE) {
    this.size = size;
    this.buf = new Uint32Array(size * size);
  }

  px(x, y, r, g, b) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.size || iy < 0 || iy >= this.size) return;
    this.buf[iy * this.size + ix] = packRGBA(r, g, b, 255);
  }

  rect(x, y, w, h, r, g, b) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = Math.ceil(x + w);
    const y1 = Math.ceil(y + h);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        this.px(px, py, r, g, b);
      }
    }
  }

  ellipse(cx, cy, rx, ry, r, g, b, shadeFn = null) {
    const x0 = Math.floor(cx - rx);
    const x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry);
    const y1 = Math.ceil(cy + ry);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d <= 1) {
          if (shadeFn) {
            const [sr, sg, sb] = shadeFn(dx, dy, d);
            this.px(x, y, sr, sg, sb);
          } else {
            this.px(x, y, r, g, b);
          }
        }
      }
    }
  }

  line(x0, y0, x1, y1, r, g, b, thickness = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      if (thickness <= 1) {
        this.px(x, y, r, g, b);
      } else {
        this.ellipse(x, y, thickness * 0.5, thickness * 0.5, r, g, b);
      }
    }
  }

  outline(r = 14, g = 10, b = 10) {
    const copy = new Uint32Array(this.buf);
    const col = packRGBA(r, g, b, 255);
    const s = this.size;
    for (let y = 1; y < s - 1; y++) {
      for (let x = 1; x < s - 1; x++) {
        if (copy[y * s + x] === 0) {
          if (
            copy[y * s + x - 1] !== 0 ||
            copy[y * s + x + 1] !== 0 ||
            copy[(y - 1) * s + x] !== 0 ||
            copy[(y + 1) * s + x] !== 0
          ) {
            this.buf[y * s + x] = col;
          }
        }
      }
    }
  }
}

function makeSprite(drawFn, addOutline = true) {
  const sc = new SpriteCanvas(TEX_SIZE);
  drawFn(sc);
  if (addOutline) sc.outline();
  return sc.buf;
}

function drawHumanoid(sc, { armor, pants, skin, hair, eyes, frame, weaponColor, isAttack, isPain, isDead }) {
  if (isDead) {
    sc.ellipse(32, 54, 18, 6, pants[0] * 0.7, pants[1] * 0.7, pants[2] * 0.7);
    sc.ellipse(26, 52, 12, 6, armor[0] * 0.8, armor[1] * 0.8, armor[2] * 0.8);
    sc.ellipse(18, 51, 5, 5, skin[0] * 0.85, skin[1] * 0.85, skin[2] * 0.85);
    sc.ellipse(33, 55, 11, 3, 165, 16, 16);
    sc.ellipse(23, 57, 7, 2, 145, 12, 12);
    return;
  }

  const bob = frame === 'walk2' ? -2 : 0;
  const legSpread = frame === 'walk1' ? -3 : frame === 'walk2' ? 3 : 0;
  const tint = isPain ? 1.45 : 1;
  const c = (arr, m = 1) => [
    Math.min(255, arr[0] * m * tint),
    Math.min(255, arr[1] * m * (isPain ? 0.55 : 1)),
    Math.min(255, arr[2] * m * (isPain ? 0.55 : 1)),
  ];

  // Legs + boots
  sc.rect(24, 38 + bob + Math.max(0, legSpread), 6, 17, ...c(pants));
  sc.rect(34, 38 + bob + Math.max(0, -legSpread), 6, 17, ...c(pants));
  sc.rect(23, 54 + bob + Math.max(0, legSpread), 7, 5, 42, 34, 28);
  sc.rect(34, 54 + bob + Math.max(0, -legSpread), 7, 5, 42, 34, 28);

  // Torso armor
  sc.rect(21, 22 + bob, 22, 18, ...c(armor));
  sc.rect(25, 25 + bob, 14, 10, ...c(armor, 1.2));
  // Belt
  sc.rect(21, 37 + bob, 22, 3, 58, 42, 32);

  // Arms
  if (isAttack) {
    sc.rect(15, 23 + bob, 6, 10, ...c(armor, 0.9));
    sc.rect(42, 24 + bob, 6, 9, ...c(armor, 0.9));
    // Gun pointing forward
    sc.rect(27, 26 + bob, 11, 5, ...weaponColor);
    sc.ellipse(32, 27 + bob, 5, 5, 255, 220, 95);
    sc.ellipse(32, 27 + bob, 2, 2, 255, 255, 235);
  } else {
    sc.rect(16, 23 + bob, 5, 13, ...c(armor, 0.85));
    sc.rect(43, 23 + bob, 5, 13, ...c(armor, 0.85));
    sc.rect(16, 35 + bob, 4, 4, ...c(skin));
    sc.rect(43, 35 + bob, 4, 4, ...c(skin));
    // Weapon held across chest
    sc.rect(26, 30 + bob, 16, 4, ...weaponColor);
  }

  // Head
  sc.ellipse(32, 14 + bob, 6, 7, ...c(skin));
  sc.rect(26, 7 + bob, 12, 4, ...c(hair));
  // Glowing undead eyes
  sc.px(29, 13 + bob, ...eyes);
  sc.px(35, 13 + bob, ...eyes);
  sc.rect(30, 17 + bob, 4, 2, 70, 18, 18);
}

function drawImp(sc, frame, isAttack, isPain, isDead) {
  if (isDead) {
    sc.ellipse(32, 54, 17, 6, 110, 58, 36);
    sc.ellipse(22, 52, 7, 5, 95, 48, 30);
    sc.ellipse(35, 55, 10, 3, 150, 18, 15);
    return;
  }
  const bob = frame === 'walk2' ? -2 : 0;
  const spread = frame === 'walk1' ? -3 : frame === 'walk2' ? 3 : 0;
  const rMul = isPain ? 1.5 : 1;
  const gbMul = isPain ? 0.5 : 1;

  // Legs
  sc.line(26, 38 + bob, 23, 56 + spread, 125 * rMul, 68 * gbMul, 42 * gbMul, 5);
  sc.line(38, 38 + bob, 41, 56 - spread, 125 * rMul, 68 * gbMul, 42 * gbMul, 5);

  // Muscular torso
  sc.ellipse(32, 29 + bob, 11, 12, 138 * rMul, 74 * gbMul, 44 * gbMul, (dx, dy) => {
    const shade = 1 - Math.abs(dx) * 0.35 - dy * 0.15;
    return [145 * shade * rMul, 76 * shade * gbMul, 45 * shade * gbMul];
  });
  // Chest spikes
  sc.px(29, 25 + bob, 210, 180, 145);
  sc.px(35, 25 + bob, 210, 180, 145);
  sc.px(32, 30 + bob, 210, 180, 145);

  // Arms + claws
  if (isAttack) {
    sc.line(22, 24 + bob, 11, 20 + bob, 130 * rMul, 70 * gbMul, 42 * gbMul, 4);
    sc.line(42, 24 + bob, 51, 22 + bob, 130 * rMul, 70 * gbMul, 42 * gbMul, 4);
    sc.ellipse(10, 19 + bob, 4, 4, 255, 145, 30);
    sc.ellipse(10, 19 + bob, 2, 2, 255, 240, 140);
  } else {
    sc.line(22, 24 + bob, 15, 36 + bob, 125 * rMul, 66 * gbMul, 40 * gbMul, 4);
    sc.line(42, 24 + bob, 49, 36 + bob, 125 * rMul, 66 * gbMul, 40 * gbMul, 4);
    sc.rect(13, 36 + bob, 3, 3, 215, 195, 165);
    sc.rect(48, 36 + bob, 3, 3, 215, 195, 165);
  }

  // Head + Horns
  sc.ellipse(32, 14 + bob, 7, 7, 142 * rMul, 74 * gbMul, 44 * gbMul);
  sc.line(27, 9 + bob, 23, 3 + bob, 195, 175, 140, 2);
  sc.line(37, 9 + bob, 41, 3 + bob, 195, 175, 140, 2);
  // Red eyes & fangs
  sc.rect(28, 12 + bob, 2, 2, 255, 45, 30);
  sc.rect(34, 12 + bob, 2, 2, 255, 45, 30);
  sc.rect(29, 17 + bob, 6, 2, 235, 225, 200);
}

function drawDemon(sc, frame, isAttack, isPain, isDead) {
  if (isDead) {
    sc.ellipse(32, 53, 21, 7, 170, 68, 86);
    sc.ellipse(22, 51, 10, 6, 150, 52, 70);
    sc.ellipse(36, 55, 12, 3, 155, 16, 20);
    return;
  }
  const bob = frame === 'walk2' ? -2 : 0;
  const spread = frame === 'walk1' ? -3 : frame === 'walk2' ? 3 : 0;
  const rMul = isPain ? 1.4 : 1;

  // Heavy hind legs
  sc.line(23, 38 + bob, 20, 57 + spread, 175 * rMul, 74, 92, 7);
  sc.line(41, 38 + bob, 44, 57 - spread, 175 * rMul, 74, 92, 7);

  // Bulky pink/crimson body
  sc.ellipse(32, 29 + bob, 15, 13, 195 * rMul, 85, 105, (dx, dy) => {
    const shade = 1 - Math.abs(dx) * 0.35;
    return [210 * shade * rMul, 88 * shade, 108 * shade];
  });

  // Big horned head & jaws
  sc.ellipse(32, 18 + bob, 11, 9, 205 * rMul, 92, 112);
  sc.line(22, 13 + bob, 16, 6 + bob, 225, 205, 180, 3);
  sc.line(42, 13 + bob, 48, 6 + bob, 225, 205, 180, 3);
  // Eyes
  sc.rect(26, 14 + bob, 3, 3, 255, 225, 45);
  sc.rect(35, 14 + bob, 3, 3, 255, 225, 45);

  // Chomp mouth
  const jawOpen = isAttack ? 5 : 2;
  sc.rect(25, 20 + bob, 14, jawOpen + 2, 48, 12, 18);
  for (let tx = 26; tx <= 38; tx += 3) {
    sc.px(tx, 20 + bob, 245, 235, 220);
    sc.px(tx + 1, 21 + jawOpen + bob, 245, 235, 220);
  }
}

function drawCacodemon(sc, frame, isAttack, isPain, isDead) {
  if (isDead) {
    sc.ellipse(32, 52, 19, 8, 150, 26, 28);
    sc.ellipse(32, 50, 10, 5, 40, 115, 165);
    sc.ellipse(36, 56, 11, 3, 120, 18, 22);
    return;
  }
  const floatY = frame === 'walk2' ? -3 : 0;
  const rMul = isPain ? 1.35 : 1;

  // Floating spherical red body
  sc.ellipse(32, 28 + floatY, 19, 18, 195 * rMul, 32, 32, (dx, dy, d) => {
    const shade = 1.1 - d * 0.45 - dy * 0.2;
    return [Math.min(255, 210 * shade * rMul), 36 * shade, 38 * shade];
  });

  // Crown horns
  sc.line(20, 14 + floatY, 15, 5 + floatY, 190, 160, 130, 3);
  sc.line(44, 14 + floatY, 49, 5 + floatY, 190, 160, 130, 3);
  sc.line(32, 11 + floatY, 32, 4 + floatY, 190, 160, 130, 2);
  sc.line(23, 44 + floatY, 20, 50 + floatY, 160, 135, 115, 2);
  sc.line(41, 44 + floatY, 44, 50 + floatY, 160, 135, 115, 2);

  // Single glowing green/cyan eye
  sc.ellipse(32, 22 + floatY, 6, 5, 45, 235, 120);
  sc.ellipse(32, 22 + floatY, 2, 3, 220, 255, 240);

  // Wide grinning fang maw
  const mawH = isAttack ? 8 : 5;
  sc.ellipse(32, 35 + floatY, 11, mawH, 30, 28, 85);
  if (isAttack) {
    sc.ellipse(32, 35 + floatY, 5, 4, 255, 110, 220);
  }
  for (let tx = 23; tx <= 41; tx += 4) {
    sc.rect(tx, 31 + floatY, 2, 3, 240, 235, 220);
  }
}

export function generateSprites() {
  const sprites = {};

  // Enemies: 5 frames each (idle, walk1, walk2, attack, pain, dead)
  const humanCfg = {
    zombieman: { armor: [135, 128, 92], pants: [84, 78, 56], skin: [145, 162, 118], hair: [65, 50, 38], eyes: [255, 65, 45], weaponColor: [72, 74, 78] },
    shotgunguy: { armor: [148, 38, 34], pants: [52, 52, 58], skin: [175, 145, 130], hair: [32, 30, 30], eyes: [255, 75, 45], weaponColor: [58, 60, 68] },
  };

  for (const [key, cfg] of Object.entries(humanCfg)) {
    sprites[`${key}_idle`] = makeSprite((sc) => drawHumanoid(sc, { ...cfg, frame: 'idle' }));
    sprites[`${key}_walk1`] = makeSprite((sc) => drawHumanoid(sc, { ...cfg, frame: 'walk1' }));
    sprites[`${key}_walk2`] = makeSprite((sc) => drawHumanoid(sc, { ...cfg, frame: 'walk2' }));
    sprites[`${key}_attack`] = makeSprite((sc) => drawHumanoid(sc, { ...cfg, frame: 'idle', isAttack: true }));
    sprites[`${key}_pain`] = makeSprite((sc) => drawHumanoid(sc, { ...cfg, frame: 'idle', isPain: true }));
    sprites[`${key}_dead`] = makeSprite((sc) => drawHumanoid(sc, { ...cfg, isDead: true }));
  }

  for (const [key, fn] of [
    ['imp', drawImp],
    ['demon', drawDemon],
    ['caco', drawCacodemon],
  ]) {
    sprites[`${key}_idle`] = makeSprite((sc) => fn(sc, 'idle', false, false, false));
    sprites[`${key}_walk1`] = makeSprite((sc) => fn(sc, 'walk1', false, false, false));
    sprites[`${key}_walk2`] = makeSprite((sc) => fn(sc, 'walk2', false, false, false));
    sprites[`${key}_attack`] = makeSprite((sc) => fn(sc, 'idle', true, false, false));
    sprites[`${key}_pain`] = makeSprite((sc) => fn(sc, 'idle', false, true, false));
    sprites[`${key}_dead`] = makeSprite((sc) => fn(sc, 'idle', false, false, true));
  }

  // Pickups
  sprites.stimpack = makeSprite((sc) => {
    sc.rect(22, 38, 20, 16, 225, 225, 230);
    sc.rect(22, 38, 20, 3, 180, 185, 195);
    sc.rect(30, 42, 4, 10, 220, 28, 28);
    sc.rect(27, 45, 10, 4, 220, 28, 28);
  });

  sprites.medikit = makeSprite((sc) => {
    sc.rect(18, 34, 28, 20, 232, 232, 238);
    sc.rect(26, 30, 12, 4, 120, 125, 132);
    sc.rect(29, 38, 6, 12, 225, 26, 26);
    sc.rect(26, 41, 12, 6, 225, 26, 26);
  });

  sprites.armor = makeSprite((sc) => {
    sc.rect(19, 26, 26, 28, 45, 155, 65);
    sc.rect(23, 30, 18, 18, 68, 195, 88);
    sc.rect(27, 24, 10, 6, 28, 95, 42);
    sc.rect(28, 35, 8, 6, 210, 235, 195);
  });

  sprites.clip = makeSprite((sc) => {
    sc.rect(25, 36, 14, 18, 95, 100, 108);
    sc.rect(27, 32, 3, 5, 215, 175, 60);
    sc.rect(31, 32, 3, 5, 215, 175, 60);
    sc.rect(35, 32, 3, 5, 215, 175, 60);
  });

  sprites.shells = makeSprite((sc) => {
    sc.rect(20, 38, 24, 16, 175, 36, 32);
    sc.rect(22, 40, 20, 4, 235, 190, 50);
    sc.rect(23, 34, 4, 5, 215, 45, 38);
    sc.rect(29, 34, 4, 5, 215, 45, 38);
    sc.rect(35, 34, 4, 5, 215, 45, 38);
  });

  sprites.cells = makeSprite((sc) => {
    sc.rect(21, 34, 22, 20, 58, 66, 78);
    sc.rect(24, 38, 16, 12, 35, 205, 235);
    sc.rect(26, 30, 12, 4, 120, 130, 145);
  });

  sprites.shotgun_pickup = makeSprite((sc) => {
    sc.rect(14, 42, 36, 5, 92, 96, 104);
    sc.rect(10, 44, 10, 7, 128, 72, 38);
    sc.rect(28, 46, 12, 4, 118, 66, 32);
  });

  sprites.chaingun_pickup = makeSprite((sc) => {
    sc.rect(16, 38, 32, 12, 85, 88, 96);
    sc.rect(32, 39, 20, 3, 145, 150, 160);
    sc.rect(32, 44, 20, 3, 145, 150, 160);
    sc.rect(22, 48, 10, 6, 195, 155, 42);
  });

  sprites.plasma_pickup = makeSprite((sc) => {
    sc.rect(14, 39, 34, 11, 76, 86, 104);
    sc.rect(24, 37, 16, 6, 48, 225, 250);
    sc.rect(12, 44, 8, 8, 48, 52, 60);
  });

  const makeKey = (rgb) =>
    makeSprite((sc) => {
      sc.rect(21, 32, 22, 14, 32, 34, 40);
      sc.rect(23, 34, 18, 10, ...rgb);
      sc.rect(25, 36, 8, 6, 245, 245, 245);
      sc.rect(35, 36, 4, 6, 25, 25, 30);
    });

  sprites.key_red = makeKey([235, 38, 38]);
  sprites.key_yellow = makeKey([245, 210, 35]);
  sprites.key_blue = makeKey([48, 130, 245]);

  // Explosive Barrel
  sprites.barrel = makeSprite((sc) => {
    sc.rect(20, 26, 24, 32, 72, 88, 76);
    sc.rect(23, 28, 18, 28, 92, 112, 96);
    sc.rect(19, 33, 26, 3, 45, 48, 52);
    sc.rect(19, 48, 26, 3, 45, 48, 52);
    // Glowing green toxic ooze top + hazard band
    sc.ellipse(32, 26, 11, 3, 65, 225, 55);
    sc.rect(25, 38, 14, 7, 225, 180, 35);
    sc.rect(29, 39, 6, 5, 30, 30, 30);
  });

  // Standing Torch (animated 2 frames)
  for (let f = 0; f < 2; f++) {
    sprites[`torch_${f}`] = makeSprite((sc) => {
      sc.rect(29, 26, 6, 32, 95, 72, 52);
      sc.rect(26, 54, 12, 5, 70, 56, 44);
      sc.rect(25, 23, 14, 5, 82, 84, 92);
      const shift = f === 0 ? -1 : 1;
      sc.ellipse(32 + shift, 17, 6, 7, 245, 110, 20);
      sc.ellipse(32 - shift, 19, 4, 5, 255, 215, 55);
      sc.ellipse(32, 20, 2, 3, 255, 255, 210);
    });
  }

  // Pillar
  sprites.pillar = makeSprite((sc) => {
    sc.rect(21, 6, 22, 54, 74, 76, 82);
    sc.rect(25, 6, 14, 54, 98, 102, 108);
    sc.rect(18, 4, 28, 6, 54, 56, 62);
    sc.rect(18, 54, 28, 6, 54, 56, 62);
  });

  // Projectiles & FX (no dark outline so they glow cleanly)
  sprites.fireball = makeSprite((sc) => {
    sc.ellipse(32, 32, 10, 10, 235, 80, 15);
    sc.ellipse(32, 32, 6, 6, 255, 175, 40);
    sc.ellipse(32, 32, 3, 3, 255, 245, 190);
  }, false);

  sprites.plasma_bolt = makeSprite((sc) => {
    sc.ellipse(32, 32, 9, 9, 25, 145, 245);
    sc.ellipse(32, 32, 5, 5, 110, 235, 255);
    sc.ellipse(32, 32, 2, 2, 240, 255, 255);
  }, false);

  sprites.caco_bolt = makeSprite((sc) => {
    sc.ellipse(32, 32, 10, 10, 225, 35, 175);
    sc.ellipse(32, 32, 5, 5, 255, 140, 235);
    sc.ellipse(32, 32, 2, 2, 255, 235, 255);
  }, false);

  sprites.puff = makeSprite((sc) => {
    sc.ellipse(32, 32, 5, 5, 255, 225, 130);
    sc.ellipse(30, 30, 2, 2, 255, 255, 240);
  }, false);

  sprites.blood = makeSprite((sc) => {
    sc.ellipse(32, 32, 6, 6, 195, 18, 18);
    sc.ellipse(27, 35, 3, 3, 155, 12, 12);
    sc.ellipse(37, 29, 3, 3, 225, 25, 25);
  }, false);

  for (let f = 0; f < 3; f++) {
    sprites[`explosion_${f}`] = makeSprite((sc) => {
      const r = 14 + f * 6;
      sc.ellipse(32, 32, r, r, 230 - f * 30, 75 - f * 15, 15);
      sc.ellipse(32, 32, r * 0.65, r * 0.65, 255, 175 - f * 35, 30);
      if (f < 2) sc.ellipse(32, 32, r * 0.3, r * 0.3, 255, 245, 185);
    }, false);
  }

  return sprites;
}
