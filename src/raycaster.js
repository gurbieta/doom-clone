import { TEX_SIZE, FLOOR_TEX } from './textures.js';

export const VIEW_W = 400;
export const VIEW_H = 204; // Leaves 46px at bottom for classic Doom status bar (total 250px)

export class Raycaster {
  constructor(textures, sprites) {
    this.textures = textures;
    this.sprites = sprites;
    this.imageData = new ImageData(VIEW_W, VIEW_H);
    this.pixels = new Uint32Array(this.imageData.data.buffer);
    this.zBuffer = new Float32Array(VIEW_W);
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = VIEW_W;
    this.offscreen.height = VIEW_H;
    this.offCtx = this.offscreen.getContext('2d');
  }

  render(targetCtx, level, player, entities, timeSec, muzzleLight = 0) {
    const posX = player.x;
    const posY = player.y;
    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);
    // FOV ~ 66 degrees (plane length = 0.66)
    const planeLen = 0.66;
    const planeX = -dirY * planeLen;
    const planeY = dirX * planeLen;

    const pitchOffset = Math.round(player.bobY || 0);
    const halfH = VIEW_H >> 1;
    const horizon = halfH + pitchOffset;

    const rayDirX0 = dirX - planeX;
    const rayDirY0 = dirY - planeY;
    const rayDirX1 = dirX + planeX;
    const rayDirY1 = dirY + planeY;

    const floorTexBuf = this.textures.flats[level.floorTex];
    const ceilTexBuf = this.textures.flats[level.ceilTex];
    const lavaTexBuf = this.textures.flats[FLOOR_TEX.LAVA];
    const fogR = level.fogColor[0];
    const fogG = level.fogColor[1];
    const fogB = level.fogColor[2];
    const invFogDist = 1 / level.fogDist;
    const lavaScroll = (timeSec * 12) | 0;

    const cols = level.cols;
    const rows = level.rows;
    const walls = level.walls;
    const floorOverrides = level.floorOverrides;
    const pixels = this.pixels;

    // 1. Floor & Ceiling scanline casting
    for (let y = 0; y < VIEW_H; y++) {
      const isFloor = y >= horizon;
      const p = isFloor ? y - horizon : horizon - y;
      const rowDist = p === 0 ? 100 : (0.5 * VIEW_H) / p;

      const stepX = (rowDist * (rayDirX1 - rayDirX0)) / VIEW_W;
      const stepY = (rowDist * (rayDirY1 - rayDirY0)) / VIEW_W;
      let floorX = posX + rowDist * rayDirX0;
      let floorY = posY + rowDist * rayDirY0;

      // Distance fog + muzzle illumination
      const lightBoost = muzzleLight * Math.max(0, 1 - rowDist * 0.2);
      const shade = Math.min(1.15, Math.max(0.08, 1 - rowDist * invFogDist + lightBoost));

      const rowOffset = y * VIEW_W;

      if (isFloor) {
        for (let x = 0; x < VIEW_W; x++) {
          const cx = floorX | 0;
          const cy = floorY | 0;
          const tx = ((floorX * TEX_SIZE) | 0) & 63;
          const ty = ((floorY * TEX_SIZE) | 0) & 63;

          let texel;
          let localShade = shade;
          if (cx >= 0 && cx < cols && cy >= 0 && cy < rows && floorOverrides[cy * cols + cx] === FLOOR_TEX.LAVA) {
            const ltx = (tx + lavaScroll) & 63;
            const lty = (ty + (lavaScroll >> 1)) & 63;
            texel = lavaTexBuf[(lty << 6) + ltx];
            localShade = Math.max(shade, 0.72); // Lava self-illuminates!
          } else {
            texel = floorTexBuf[(ty << 6) + tx];
          }

          pixels[rowOffset + x] = shadeColor(texel, localShade, fogR, fogG, fogB);
          floorX += stepX;
          floorY += stepY;
        }
      } else {
        for (let x = 0; x < VIEW_W; x++) {
          const tx = ((floorX * TEX_SIZE) | 0) & 63;
          const ty = ((floorY * TEX_SIZE) | 0) & 63;
          const texel = ceilTexBuf[(ty << 6) + tx];
          pixels[rowOffset + x] = shadeColor(texel, shade * 0.92, fogR, fogG, fogB);
          floorX += stepX;
          floorY += stepY;
        }
      }
    }

    // 2. DDA Wall & Sliding Door Raycasting
    for (let x = 0; x < VIEW_W; x++) {
      const cameraX = (2 * x) / VIEW_W - 1;
      const rayDirX = dirX + planeX * cameraX;
      const rayDirY = dirY + planeY * cameraX;

      let mapX = posX | 0;
      let mapY = posY | 0;

      const deltaDistX = rayDirX === 0 ? 1e30 : Math.abs(1 / rayDirX);
      const deltaDistY = rayDirY === 0 ? 1e30 : Math.abs(1 / rayDirY);

      let stepX, stepY, sideDistX, sideDistY;
      if (rayDirX < 0) {
        stepX = -1;
        sideDistX = (posX - mapX) * deltaDistX;
      } else {
        stepX = 1;
        sideDistX = (mapX + 1.0 - posX) * deltaDistX;
      }
      if (rayDirY < 0) {
        stepY = -1;
        sideDistY = (posY - mapY) * deltaDistY;
      } else {
        stepY = 1;
        sideDistY = (mapY + 1.0 - posY) * deltaDistY;
      }

      let hit = false;
      let side = 0;
      let wallTexId = 1;
      let perpWallDist = 100;
      let texU = 0;

      for (let iter = 0; iter < 64; iter++) {
        if (sideDistX < sideDistY) {
          sideDistX += deltaDistX;
          mapX += stepX;
          side = 0;
        } else {
          sideDistY += deltaDistY;
          mapY += stepY;
          side = 1;
        }

        if (mapX < 0 || mapX >= cols || mapY < 0 || mapY >= rows) {
          wallTexId = 1;
          perpWallDist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
          hit = true;
          break;
        }

        const idx = mapY * cols + mapX;
        const cell = walls[idx];
        if (cell === 0) continue;

        // Mark wall cell as discovered for automap
        level.discovered[idx] = 1;

        const door = level.doors.get(idx);
        if (door) {
          if (door.openAmount >= 0.99) continue;
          const entryDist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
          const doorDist = entryDist + 0.5 * (side === 0 ? deltaDistX : deltaDistY);
          const nextLimit = side === 0 ? sideDistY : sideDistX;
          if (doorDist <= nextLimit) {
            const hitCoord = side === 0 ? posY + doorDist * rayDirY : posX + doorDist * rayDirX;
            const wallX = hitCoord - Math.floor(hitCoord);
            if (wallX >= door.openAmount) {
              wallTexId = door.tex;
              perpWallDist = Math.max(0.05, doorDist);
              texU = wallX - door.openAmount;
              hit = true;
              break;
            }
          }
          continue;
        }

        wallTexId = cell;
        perpWallDist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
        if (perpWallDist < 0.05) perpWallDist = 0.05;
        let wallX = side === 0 ? posY + perpWallDist * rayDirY : posX + perpWallDist * rayDirX;
        texU = wallX - Math.floor(wallX);
        hit = true;
        break;
      }

      if (!hit) {
        this.zBuffer[x] = 100;
        continue;
      }

      this.zBuffer[x] = perpWallDist;

      const lineHeight = Math.floor(VIEW_H / perpWallDist);
      let drawStart = Math.floor(-lineHeight / 2 + horizon);
      let drawEnd = Math.floor(lineHeight / 2 + horizon);
      if (drawStart < 0) drawStart = 0;
      if (drawEnd >= VIEW_H) drawEnd = VIEW_H - 1;

      let texX = Math.floor(texU * TEX_SIZE) & 63;
      if ((side === 0 && rayDirX > 0) || (side === 1 && rayDirY < 0)) {
        texX = TEX_SIZE - texX - 1;
      }

      const texBuf = this.textures.walls[wallTexId] || this.textures.walls[1];
      const step = TEX_SIZE / lineHeight;
      let texPos = (drawStart - horizon + lineHeight / 2) * step;

      const sideShade = side === 1 ? 0.78 : 1.0;
      const lightBoost = muzzleLight * Math.max(0, 1 - perpWallDist * 0.22);
      const shade = Math.min(1.18, Math.max(0.08, (1 - perpWallDist * invFogDist) * sideShade + lightBoost));

      for (let y = drawStart; y <= drawEnd; y++) {
        const texY = (texPos | 0) & 63;
        texPos += step;
        const texel = texBuf[(texY << 6) + texX];
        pixels[y * VIEW_W + x] = shadeColor(texel, shade, fogR, fogG, fogB);
      }
    }

    // 3. Z-Buffered Billboard Sprites
    const invDet = 1.0 / (planeX * dirY - dirX * planeY);
    const sorted = [];

    for (let i = 0; i < entities.length; i++) {
      const ent = entities[i];
      if (ent.removed) continue;
      const dx = ent.x - posX;
      const dy = ent.y - posY;
      const distSq = dx * dx + dy * dy;
      if (distSq > 0.02) {
        sorted.push({ ent, distSq, dx, dy });
      }
    }
    sorted.sort((a, b) => b.distSq - a.distSq);

    for (let i = 0; i < sorted.length; i++) {
      const { ent, distSq, dx, dy } = sorted[i];
      const transformX = invDet * (dirY * dx - dirX * dy);
      const transformY = invDet * (-planeY * dx + planeX * dy);

      if (transformY <= 0.14) continue;

      const spriteScreenX = Math.floor((VIEW_W / 2) * (1 + transformX / transformY));
      const scale = ent.scale || 1.0;
      const vMove = ent.kind === 'enemy' && ent.type === 'caco' && ent.alive ? Math.sin(timeSec * 3.5 + ent.x) * 8 : 0;
      const spriteHeight = Math.abs(Math.floor((VIEW_H / transformY) * scale));
      const spriteWidth = spriteHeight;

      let drawStartY = Math.floor(-spriteHeight / 2 + horizon + vMove / transformY);
      let drawEndY = Math.floor(spriteHeight / 2 + horizon + vMove / transformY);
      const rawStartY = Math.floor(-spriteHeight / 2 + horizon + vMove / transformY);
      if (drawStartY < 0) drawStartY = 0;
      if (drawEndY >= VIEW_H) drawEndY = VIEW_H - 1;

      let drawStartX = Math.floor(-spriteWidth / 2 + spriteScreenX);
      let drawEndX = Math.floor(spriteWidth / 2 + spriteScreenX);
      const rawStartX = drawStartX;
      if (drawStartX < 0) drawStartX = 0;
      if (drawEndX >= VIEW_W) drawEndX = VIEW_W - 1;

      const spriteKey = resolveSpriteKey(ent, timeSec);
      const sprBuf = this.sprites[spriteKey];
      if (!sprBuf) continue;

      const dist = Math.sqrt(distSq);
      const fullbright = ent.fullbright || (ent.kind === 'enemy' && ent.attackAnimTimer > 0);
      const lightBoost = muzzleLight * Math.max(0, 1 - dist * 0.22);
      const shade = fullbright
        ? 1.05
        : Math.min(1.15, Math.max(0.1, 1 - dist * invFogDist + lightBoost));

      for (let stripe = drawStartX; stripe <= drawEndX; stripe++) {
        if (transformY >= this.zBuffer[stripe]) continue;
        const texX = Math.floor(((stripe - rawStartX) * TEX_SIZE) / spriteWidth);
        if (texX < 0 || texX >= TEX_SIZE) continue;

        for (let y = drawStartY; y <= drawEndY; y++) {
          const d = y - rawStartY;
          const texY = Math.floor((d * TEX_SIZE) / spriteHeight);
          if (texY < 0 || texY >= TEX_SIZE) continue;
          const texel = sprBuf[(texY << 6) + texX];
          if (texel === 0) continue; // Transparent
          pixels[y * VIEW_W + stripe] = fullbright
            ? texel
            : shadeColor(texel, shade, fogR, fogG, fogB);
        }
      }
    }

    this.offCtx.putImageData(this.imageData, 0, 0);
    targetCtx.drawImage(this.offscreen, 0, 0);
  }
}

function resolveSpriteKey(ent, timeSec) {
  if (ent.kind === 'enemy') {
    if (!ent.alive) return `${ent.type}_dead`;
    if (ent.painTimer > 0) return `${ent.type}_pain`;
    if (ent.attackAnimTimer > 0) return `${ent.type}_attack`;
    if (ent.moving) {
      const f = Math.floor(ent.walkPhase) % 2 === 0 ? 'walk1' : 'walk2';
      return `${ent.type}_${f}`;
    }
    return `${ent.type}_idle`;
  }
  if (ent.kind === 'prop' && ent.animated) {
    return `${ent.sprite}_${Math.floor(timeSec * 8) % 2}`;
  }
  if (ent.kind === 'fx' && ent.sprite === 'explosion') {
    return `explosion_${Math.min(2, Math.floor((1 - ent.life / ent.maxLife) * 3))}`;
  }
  return ent.sprite;
}

// Fast packed-pixel fog/light shader (little-endian ABGR layout)
function shadeColor(packed, shade, fogR, fogG, fogB) {
  const r = packed & 255;
  const g = (packed >> 8) & 255;
  const b = (packed >> 16) & 255;

  const s = shade > 1 ? shade : shade;
  const inv = shade < 1 ? 1 - shade : 0;
  let nr = r * s + fogR * inv;
  let ng = g * s + fogG * inv;
  let nb = b * s + fogB * inv;
  if (nr > 255) nr = 255;
  if (ng > 255) ng = 255;
  if (nb > 255) nb = 255;

  return ((255 << 24) | ((nb | 0) << 16) | ((ng | 0) << 8) | (nr | 0)) >>> 0;
}
