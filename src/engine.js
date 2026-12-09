import { audio } from './audio.js';
import { generateTextures, TEX, FLOOR_TEX } from './textures.js';
import { generateSprites } from './sprites.js';
import { Raycaster, VIEW_W, VIEW_H } from './raycaster.js';
import { WEAPONS, WEAPON_ORDER, drawWeaponViewmodel, drawDoomguyFace } from './weapons.js';
import { parseLevel, LEVEL_DEFS } from './levels.js';

export const CANVAS_W = 400;
export const CANVAS_H = 250;

export class GameEngine {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.callbacks = callbacks;

    this.textures = generateTextures();
    this.sprites = generateSprites();
    this.raycaster = new Raycaster(this.textures, this.sprites);

    this.difficulty = 1; // 0=easy, 1=normal, 2=hard
    this.levelIndex = 0;
    this.level = null;
    this.player = null;

    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'intermission' | 'dead' | 'victory'
    this.showMap = false;
    this.keysDown = new Set();
    this.mouseFire = false;
    this.fireQueued = false;

    this.timeSec = 0;
    this.levelElapsed = 0;
    this.hudMsg = '';
    this.hudMsgTimer = 0;
    this.hudMsgColor = '#ffd166';
    this.screenTint = { r: 0, g: 0, b: 0, a: 0 };
    this.muzzleLight = 0;

    this.faceLookDir = 0;
    this.faceLookTimer = 1.5;
    this.grinTimer = 0;
    this.lavaTick = 0;

    this.lastTime = 0;
    this.rafId = null;
  }

  startNewGame(difficulty = 1) {
    this.difficulty = difficulty;
    this.levelIndex = 0;
    this.player = this._createFreshPlayer();
    this._loadLevel(0, false);
    this.state = 'playing';
    audio.startMusic();
    this._startLoop();
  }

  restartCurrentLevel() {
    this._loadLevel(this.levelIndex, true);
    this.state = 'playing';
    audio.startMusic();
  }

  nextLevel() {
    if (this.levelIndex + 1 < LEVEL_DEFS.length) {
      this.levelIndex++;
      this._loadLevel(this.levelIndex, false);
      this.state = 'playing';
      audio.startMusic();
    } else {
      this.state = 'menu';
      this.callbacks.onReturnToMenu();
    }
  }

  _createFreshPlayer() {
    const startBullets = this.difficulty === 0 ? 80 : 50;
    return {
      x: 1.5,
      y: 1.5,
      angle: 0,
      radius: 0.28,
      hp: 100,
      maxHp: 100,
      armor: 0,
      maxArmor: 100,
      weapon: 'pistol',
      ownedWeapons: new Set(['fist', 'pistol']),
      ammo: {
        bullets: startBullets,
        shells: 0,
        cells: 0,
      },
      keys: {
        red: false,
        yellow: false,
        blue: false,
      },
      fireCooldown: 0,
      recoil: 0,
      flashTimer: 0,
      hurtTimer: 0,
      bobPhase: 0,
      bobAmp: 0,
      bobY: 0,
    };
  }

  _loadLevel(index, resetLoadout) {
    this.level = parseLevel(index, this.difficulty);
    if (resetLoadout || !this.player) {
      this.player = this._createFreshPlayer();
    } else {
      // Carry over weapons/ammo/health (at least 100 if below 50? Keep classic Doom carry-over, reset keys)
      this.player.hp = Math.max(this.player.hp, 65);
      this.player.keys = { red: false, yellow: false, blue: false };
      this.player.fireCooldown = 0;
      this.player.recoil = 0;
      this.player.flashTimer = 0;
      this.player.hurtTimer = 0;
    }
    this.player.x = this.level.playerStart.x;
    this.player.y = this.level.playerStart.y;
    this.player.angle = this.level.playerStart.angle;
    this.levelElapsed = 0;
    this.showMap = false;
    this.screenTint = { r: 0, g: 0, b: 0, a: 0 };
    this.showMessage(`${this.level.code}: ${this.level.name}`, '#f59e0b', 2.8);
    this.callbacks.onLevelChange(this.level);
  }

  _startLoop() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      if (this.state === 'playing') {
        this.update(dt);
        this.render();
      } else if (this.state === 'paused' || this.state === 'dead') {
        this.render();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  showMessage(text, color = '#ffd166', duration = 2.2) {
    this.hudMsg = text;
    this.hudMsgColor = color;
    this.hudMsgTimer = duration;
  }

  flashScreen(r, g, b, alpha) {
    this.screenTint = { r, g, b, a: Math.max(this.screenTint.a, alpha) };
  }

  setPaused(paused) {
    if (this.state === 'playing' && paused) {
      this.state = 'paused';
      this.keysDown.clear();
      this.mouseFire = false;
    } else if (this.state === 'paused' && !paused) {
      this.state = 'playing';
      this.lastTime = performance.now();
    }
  }

  handleMouseMove(dx) {
    if (this.state !== 'playing') return;
    this.player.angle += dx * 0.0028;
  }

  switchWeapon(slotNum) {
    const id = WEAPON_ORDER[slotNum - 1];
    if (!id || !this.player.ownedWeapons.has(id)) return;
    if (this.player.weapon !== id) {
      this.player.weapon = id;
      this.player.fireCooldown = 0.16;
      this.showMessage(WEAPONS[id].name, '#e2e8f0', 1.1);
    }
  }

  interact() {
    if (this.state !== 'playing') return;
    const target = this._probeFrontCell();
    if (!target) return;

    if (target.tex === TEX.EXIT_SWITCH) {
      audio.playSwitch();
      this.state = 'intermission';
      this.keysDown.clear();
      this.mouseFire = false;
      const isFinal = this.levelIndex + 1 >= LEVEL_DEFS.length;
      this.callbacks.onLevelComplete(this.level, this.levelElapsed, isFinal);
      return;
    }

    const door = this.level.doors.get(target.idx);
    if (!door) return;

    if (door.keyRequired && !this.player.keys[door.keyRequired]) {
      audio.playLocked();
      const label = door.keyRequired.toUpperCase();
      this.showMessage(`NEED ${label} KEYCARD`, '#f87171', 1.8);
      return;
    }

    if (door.state === 'closed' || door.state === 'closing') {
      if (door.isSecret) {
        // Open contiguous secret wall tiles together
        let newlyFound = false;
        const stack = [door];
        const seen = new Set([door.idx]);
        while (stack.length > 0) {
          const cur = stack.pop();
          cur.state = 'opening';
          cur.timer = 0;
          if (!cur.secretFound) {
            cur.secretFound = true;
            newlyFound = true;
          }
          for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nIdx = (cur.row + dr) * this.level.cols + (cur.col + dc);
            const nd = this.level.doors.get(nIdx);
            if (nd && nd.isSecret && !seen.has(nIdx)) {
              seen.add(nIdx);
              stack.push(nd);
            }
          }
        }
        audio.playDoor();
        if (newlyFound) {
          this.level.stats.secrets++;
          this.showMessage('SECRET AREA DISCOVERED!', '#fbbf24', 2.6);
          this.grinTimer = 1.0;
        }
      } else {
        door.state = 'opening';
        door.timer = 0;
        audio.playDoor();
      }
    }
  }

  _probeFrontCell() {
    const cos = Math.cos(this.player.angle);
    const sin = Math.sin(this.player.angle);
    for (let dist = 0.45; dist <= 1.45; dist += 0.15) {
      const cx = (this.player.x + cos * dist) | 0;
      const cy = (this.player.y + sin * dist) | 0;
      if (cx < 0 || cx >= this.level.cols || cy < 0 || cy >= this.level.rows) continue;
      const idx = cy * this.level.cols + cx;
      const tex = this.level.walls[idx];
      if (tex !== 0) {
        return { cx, cy, idx, tex };
      }
    }
    return null;
  }

  update(dt) {
    this.timeSec += dt;
    this.levelElapsed += dt;

    if (this.hudMsgTimer > 0) this.hudMsgTimer -= dt;
    if (this.screenTint.a > 0) this.screenTint.a = Math.max(0, this.screenTint.a - dt * 1.4);
    if (this.muzzleLight > 0) this.muzzleLight = Math.max(0, this.muzzleLight - dt * 6);
    if (this.grinTimer > 0) this.grinTimer -= dt;

    this.faceLookTimer -= dt;
    if (this.faceLookTimer <= 0) {
      this.faceLookTimer = 1.0 + Math.random() * 1.6;
      this.faceLookDir = Math.floor(Math.random() * 3) - 1;
    }

    this._updatePlayer(dt);
    this._updateDoors(dt);
    this._updateEntities(dt);
  }

  _updatePlayer(dt) {
    const p = this.player;
    if (p.fireCooldown > 0) p.fireCooldown -= dt;
    if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 4.5);
    if (p.flashTimer > 0) p.flashTimer -= dt;
    if (p.hurtTimer > 0) p.hurtTimer -= dt;

    // Turning via keyboard (ArrowLeft/Right or Q/E)
    let turn = 0;
    if (this.keysDown.has('ArrowLeft') || this.keysDown.has('KeyQ')) turn -= 1;
    if (this.keysDown.has('ArrowRight') || this.keysDown.has('KeyE')) turn += 1;
    p.angle += turn * 2.5 * dt;

    // Movement vector
    let forward = 0;
    let strafe = 0;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) forward += 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) forward -= 1;
    if (this.keysDown.has('KeyA')) strafe -= 1;
    if (this.keysDown.has('KeyD')) strafe += 1;

    const running = this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight');
    const moveSpeed = running ? 5.2 : 3.45;

    const len = Math.hypot(forward, strafe);
    if (len > 0) {
      const nf = forward / len;
      const ns = strafe / len;
      const cos = Math.cos(p.angle);
      const sin = Math.sin(p.angle);
      const vx = (cos * nf - sin * ns) * moveSpeed * dt;
      const vy = (sin * nf + cos * ns) * moveSpeed * dt;
      this._moveCircle(p, vx, vy, true);

      p.bobPhase += dt * (running ? 13 : 9.5);
      p.bobAmp = Math.min(1, p.bobAmp + dt * 6);
    } else {
      p.bobAmp = Math.max(0, p.bobAmp - dt * 6);
    }
    p.bobY = Math.sin(p.bobPhase) * 3.2 * p.bobAmp;

    // Lava floor hazard check
    const cellIdx = (p.y | 0) * this.level.cols + (p.x | 0);
    if (this.level.floorOverrides[cellIdx] === FLOOR_TEX.LAVA) {
      this.lavaTick -= dt;
      if (this.lavaTick <= 0) {
        this.lavaTick = 0.65;
        this.damagePlayer(6, 'FLOOR IS MOLTEN!');
      }
    } else {
      this.lavaTick = 0.15;
    }

    // Firing
    const wantsFire =
      this.mouseFire ||
      this.fireQueued ||
      this.keysDown.has('ControlLeft') ||
      this.keysDown.has('ControlRight') ||
      this.keysDown.has('KeyF');
    this.fireQueued = false;
    if (wantsFire && p.fireCooldown <= 0) {
      this._fireWeapon();
    }
  }

  _fireWeapon() {
    const p = this.player;
    const w = WEAPONS[p.weapon];
    if (w.ammoType && p.ammo[w.ammoType] < w.ammoPerShot) {
      // Auto-fallback to another available weapon with ammo or fist
      const fallback = ['chaingun', 'shotgun', 'plasma', 'pistol', 'fist'].find((id) => {
        if (!p.ownedWeapons.has(id)) return false;
        const fw = WEAPONS[id];
        return !fw.ammoType || p.ammo[fw.ammoType] >= fw.ammoPerShot;
      });
      if (fallback) {
        p.weapon = fallback;
        this.showMessage(`OUT OF AMMO - SWITCHED TO ${WEAPONS[fallback].name}`, '#f87171', 1.6);
      }
      return;
    }

    if (w.ammoType) p.ammo[w.ammoType] -= w.ammoPerShot;
    p.fireCooldown = w.cooldown;
    p.recoil = 1;
    if (w.muzzleLight > 0) {
      p.flashTimer = 0.065;
      this.muzzleLight = w.muzzleLight;
    }
    audio.playWeapon(w.id);

    // Alert nearby enemies on gunshot
    if (w.id !== 'fist') {
      for (const ent of this.level.entities) {
        if (ent.kind === 'enemy' && ent.alive && !ent.alerted) {
          if (Math.hypot(ent.x - p.x, ent.y - p.y) < 11) {
            ent.alerted = true;
          }
        }
      }
    }

    if (w.isProjectile) {
      const spreadAngle = p.angle + (Math.random() - 0.5) * w.spread;
      this.level.entities.push({
        kind: 'projectile',
        owner: 'player',
        sprite: 'plasma_bolt',
        x: p.x + Math.cos(spreadAngle) * 0.35,
        y: p.y + Math.sin(spreadAngle) * 0.35,
        vx: Math.cos(spreadAngle) * 14,
        vy: Math.sin(spreadAngle) * 14,
        damage: w.damage,
        radius: 0.18,
        scale: 0.55,
        fullbright: true,
        life: 2.5,
      });
      return;
    }

    // Hitscan pellets / punch
    for (let i = 0; i < w.pellets; i++) {
      const shotAngle = p.angle + (Math.random() - 0.5) * w.spread;
      const hit = this._castHitscan(p.x, p.y, shotAngle, w.range, true);
      if (!hit) continue;

      if (hit.type === 'wall') {
        this._spawnFX('puff', hit.x, hit.y, 0.32, 0.2, true);
      } else if (hit.type === 'enemy') {
        this._damageEnemy(hit.entity, w.damage, hit.x, hit.y);
      } else if (hit.type === 'barrel') {
        this._damageBarrel(hit.entity, w.damage);
      }
    }
  }

  _castHitscan(ox, oy, angle, maxRange, hitEnemies) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const wallHit = this._rayWallDist(ox, oy, dx, dy, maxRange);
    let bestDist = wallHit.dist;
    let bestResult = wallHit.hit ? { type: 'wall', dist: bestDist, x: ox + dx * (bestDist - 0.05), y: oy + dy * (bestDist - 0.05) } : null;

    for (const ent of this.level.entities) {
      if (ent.removed) continue;
      if (hitEnemies && ent.kind !== 'enemy' && ent.kind !== 'barrel') continue;
      if (!hitEnemies && ent.kind !== 'barrel') continue;
      if (!ent.alive) continue;

      const ex = ent.x - ox;
      const ey = ent.y - oy;
      const proj = ex * dx + ey * dy;
      if (proj <= 0.1 || proj >= bestDist) continue;
      const perpSq = ex * ex + ey * ey - proj * proj;
      const r = ent.radius * 1.15;
      if (perpSq <= r * r) {
        bestDist = proj;
        bestResult = {
          type: ent.kind,
          entity: ent,
          dist: proj,
          x: ox + dx * Math.max(0.1, proj - ent.radius * 0.5),
          y: oy + dy * Math.max(0.1, proj - ent.radius * 0.5),
        };
      }
    }
    return bestResult;
  }

  _rayWallDist(ox, oy, dx, dy, maxRange) {
    const stepSize = 0.08;
    const steps = Math.ceil(maxRange / stepSize);
    for (let i = 1; i <= steps; i++) {
      const dist = i * stepSize;
      const x = ox + dx * dist;
      const y = oy + dy * dist;
      if (this._isPointBlocked(x, y, true)) {
        return { hit: true, dist };
      }
    }
    return { hit: false, dist: maxRange };
  }

  _damageEnemy(enemy, dmg, hx, hy) {
    if (!enemy.alive) return;
    enemy.hp -= dmg;
    enemy.alerted = true;
    this._spawnFX('blood', hx, hy, 0.42, 0.25, false);

    if (enemy.hp <= 0) {
      enemy.alive = false;
      enemy.painTimer = 0;
      enemy.attackAnimTimer = 0;
      this.level.stats.kills++;
      audio.playEnemyDeath(enemy.type);

      if (enemy.drop) {
        this.level.entities.push({
          kind: 'pickup',
          itemType: enemy.drop,
          sprite: enemy.drop,
          x: enemy.x,
          y: enemy.y,
          radius: 0.35,
          dropped: true,
        });
      }
    } else {
      enemy.painTimer = 0.16;
      audio.playEnemyPain();
    }
  }

  _damageBarrel(barrel, dmg) {
    if (!barrel.alive) return;
    barrel.hp -= dmg;
    if (barrel.hp <= 0) {
      barrel.alive = false;
      barrel.removed = true;
      audio.playExplosion();
      this._spawnFX('explosion', barrel.x, barrel.y, 1.35, 0.36, true);
      this.flashScreen(255, 160, 40, 0.22);

      // AoE blast
      const radius = 2.8;
      for (const ent of this.level.entities) {
        if (ent === barrel || ent.removed) continue;
        const d = Math.hypot(ent.x - barrel.x, ent.y - barrel.y);
        if (d < radius) {
          const splash = Math.round(95 * (1 - d / radius));
          if (ent.kind === 'enemy' && ent.alive) {
            this._damageEnemy(ent, splash, ent.x, ent.y);
          } else if (ent.kind === 'barrel' && ent.alive) {
            // Delay chain reaction slightly by setting hp to 1 or instant cascade
            this._damageBarrel(ent, splash);
          }
        }
      }
      const pd = Math.hypot(this.player.x - barrel.x, this.player.y - barrel.y);
      if (pd < radius) {
        const splash = Math.round(60 * (1 - pd / radius));
        if (splash > 0) this.damagePlayer(splash);
      }
    }
  }

  _spawnFX(sprite, x, y, scale, life, fullbright) {
    this.level.entities.push({
      kind: 'fx',
      sprite,
      x,
      y,
      scale,
      life,
      maxLife: life,
      fullbright,
    });
  }

  damagePlayer(amount, customMsg = null) {
    if (this.state !== 'playing') return;
    const diffMult = this.difficulty === 0 ? 0.5 : this.difficulty === 2 ? 1.45 : 1.0;
    let dmg = Math.max(1, Math.round(amount * diffMult));

    // Armor absorbs 45% of damage
    if (this.player.armor > 0) {
      const absorbed = Math.min(this.player.armor, Math.ceil(dmg * 0.45));
      this.player.armor -= absorbed;
      dmg -= absorbed;
    }

    this.player.hp = Math.max(0, this.player.hp - dmg);
    this.player.hurtTimer = 0.32;
    this.flashScreen(220, 15, 15, 0.42);
    audio.playPlayerHurt();
    if (customMsg) this.showMessage(customMsg, '#f87171', 1.2);

    if (this.player.hp <= 0) {
      this.state = 'dead';
      this.keysDown.clear();
      this.mouseFire = false;
      this.callbacks.onPlayerDead(this.level, this.levelElapsed);
    }
  }

  _updateDoors(dt) {
    for (const door of this.level.doors.values()) {
      if (door.state === 'opening') {
        door.openAmount += dt * 1.8;
        if (door.openAmount >= 1) {
          door.openAmount = 1;
          door.state = 'open';
          door.timer = 4.5;
        }
      } else if (door.state === 'open') {
        door.timer -= dt;
        if (door.timer <= 0 && !door.isSecret) {
          if (!this._isDoorOccupied(door)) {
            door.state = 'closing';
            audio.playDoor();
          } else {
            door.timer = 1.0;
          }
        }
      } else if (door.state === 'closing') {
        if (this._isDoorOccupied(door)) {
          door.state = 'opening';
        } else {
          door.openAmount -= dt * 1.6;
          if (door.openAmount <= 0) {
            door.openAmount = 0;
            door.state = 'closed';
          }
        }
      }
    }
  }

  _isDoorOccupied(door) {
    const cx = door.col + 0.5;
    const cy = door.row + 0.5;
    if (Math.hypot(this.player.x - cx, this.player.y - cy) < 0.72) return true;
    for (const ent of this.level.entities) {
      if (ent.kind === 'enemy' && ent.alive && Math.hypot(ent.x - cx, ent.y - cy) < 0.75) {
        return true;
      }
    }
    return false;
  }

  _updateEntities(dt) {
    const p = this.player;
    const ents = this.level.entities;

    for (let i = 0; i < ents.length; i++) {
      const ent = ents[i];
      if (ent.removed) continue;

      if (ent.kind === 'fx') {
        ent.life -= dt;
        if (ent.life <= 0) ent.removed = true;
        continue;
      }

      if (ent.kind === 'pickup') {
        if (Math.hypot(ent.x - p.x, ent.y - p.y) < p.radius + ent.radius) {
          this._collectPickup(ent);
        }
        continue;
      }

      if (ent.kind === 'projectile') {
        this._updateProjectile(ent, dt);
        continue;
      }

      if (ent.kind === 'enemy' && ent.alive) {
        this._updateEnemy(ent, dt);
      }
    }

    // Prune removed entities periodically
    if (ents.length > 260) {
      this.level.entities = ents.filter((e) => !e.removed);
    }
  }

  _collectPickup(ent) {
    const p = this.player;
    const mult = this.difficulty === 0 ? 1.5 : 1;
    let picked = false;
    let msg = '';
    let soundKind = 'item';

    switch (ent.itemType) {
      case 'stimpack':
        if (p.hp < p.maxHp) {
          p.hp = Math.min(p.maxHp, p.hp + 15);
          picked = true;
          msg = 'PICKED UP A STIMPACK (+15 HP)';
        }
        break;
      case 'medikit':
        if (p.hp < p.maxHp) {
          p.hp = Math.min(p.maxHp, p.hp + 25);
          picked = true;
          msg = 'PICKED UP A MEDIKIT (+25 HP)';
        }
        break;
      case 'armor':
        if (p.armor < p.maxArmor) {
          p.armor = Math.min(p.maxArmor, p.armor + 50);
          picked = true;
          msg = 'PICKED UP ARMOR VEST (+50)';
        }
        break;
      case 'clip':
        if (p.ammo.bullets < 200) {
          p.ammo.bullets = Math.min(200, p.ammo.bullets + Math.round(10 * mult));
          picked = true;
          msg = 'PICKED UP AN AMMO CLIP';
        }
        break;
      case 'shells':
        if (p.ammo.shells < 50) {
          p.ammo.shells = Math.min(50, p.ammo.shells + Math.round(8 * mult));
          picked = true;
          msg = 'PICKED UP SHOTGUN SHELLS';
        }
        break;
      case 'cells':
        if (p.ammo.cells < 200) {
          p.ammo.cells = Math.min(200, p.ammo.cells + Math.round(20 * mult));
          picked = true;
          msg = 'PICKED UP PLASMA CELLS';
        }
        break;
      case 'shotgun':
        picked = true;
        soundKind = 'weapon';
        p.ownedWeapons.add('shotgun');
        p.ammo.shells = Math.min(50, p.ammo.shells + Math.round(8 * mult));
        p.weapon = 'shotgun';
        this.grinTimer = 0.9;
        msg = 'YOU GOT THE SHOTGUN!';
        break;
      case 'chaingun':
        picked = true;
        soundKind = 'weapon';
        p.ownedWeapons.add('chaingun');
        p.ammo.bullets = Math.min(200, p.ammo.bullets + Math.round(25 * mult));
        p.weapon = 'chaingun';
        this.grinTimer = 0.9;
        msg = 'YOU GOT THE CHAINGUN!';
        break;
      case 'plasma':
        picked = true;
        soundKind = 'weapon';
        p.ownedWeapons.add('plasma');
        p.ammo.cells = Math.min(200, p.ammo.cells + Math.round(35 * mult));
        p.weapon = 'plasma';
        this.grinTimer = 0.9;
        msg = 'YOU GOT THE PLASMA RIFLE!';
        break;
      case 'key_red':
        picked = true;
        soundKind = 'key';
        p.keys.red = true;
        msg = 'PICKED UP THE RED KEYCARD!';
        break;
      case 'key_yellow':
        picked = true;
        soundKind = 'key';
        p.keys.yellow = true;
        msg = 'PICKED UP THE YELLOW KEYCARD!';
        break;
      case 'key_blue':
        picked = true;
        soundKind = 'key';
        p.keys.blue = true;
        msg = 'PICKED UP THE BLUE KEYCARD!';
        break;
    }

    if (picked) {
      ent.removed = true;
      if (!ent.dropped) this.level.stats.items++;
      audio.playPickup(soundKind);
      this.flashScreen(255, 220, 90, 0.18);
      this.showMessage(msg, '#fde047', 2.0);
    }
  }

  _updateProjectile(proj, dt) {
    proj.life -= dt;
    if (proj.life <= 0) {
      proj.removed = true;
      return;
    }
    const nx = proj.x + proj.vx * dt;
    const ny = proj.y + proj.vy * dt;

    if (this._isPointBlocked(nx, ny, true)) {
      proj.removed = true;
      this._spawnFX('puff', proj.x, proj.y, 0.45, 0.18, true);
      return;
    }

    proj.x = nx;
    proj.y = ny;

    if (proj.owner === 'player') {
      for (const ent of this.level.entities) {
        if (ent.removed || !ent.alive) continue;
        if (ent.kind === 'enemy' && Math.hypot(ent.x - proj.x, ent.y - proj.y) < ent.radius + proj.radius) {
          proj.removed = true;
          this._damageEnemy(ent, proj.damage, proj.x, proj.y);
          return;
        }
        if (ent.kind === 'barrel' && Math.hypot(ent.x - proj.x, ent.y - proj.y) < ent.radius + proj.radius) {
          proj.removed = true;
          this._damageBarrel(ent, proj.damage);
          return;
        }
      }
    } else {
      if (Math.hypot(this.player.x - proj.x, this.player.y - proj.y) < this.player.radius + proj.radius) {
        proj.removed = true;
        this.damagePlayer(proj.damage);
      }
    }
  }

  _updateEnemy(ent, dt) {
    if (ent.painTimer > 0) {
      ent.painTimer -= dt;
      ent.moving = false;
      return;
    }
    if (ent.attackAnimTimer > 0) ent.attackAnimTimer -= dt;

    const p = this.player;
    const dx = p.x - ent.x;
    const dy = p.y - ent.y;
    const dist = Math.hypot(dx, dy);
    const hasLOS = dist < 15 && this._hasLineOfSight(ent.x, ent.y, p.x, p.y);

    if (!ent.alerted) {
      if (hasLOS && dist < 12) {
        ent.alerted = true;
      } else {
        ent.moving = false;
        return;
      }
    }

    ent.attackTimer -= dt;

    // Attack if in range & LOS
    if (hasLOS && dist <= ent.attackRange && ent.attackTimer <= 0) {
      ent.attackTimer = ent.attackCooldownBase * (0.85 + Math.random() * 0.35);
      ent.attackAnimTimer = 0.25;
      ent.moving = false;

      if (ent.melee) {
        if (dist <= 1.35) {
          this.damagePlayer(14 + Math.floor(Math.random() * 8));
        }
      } else if (ent.type === 'imp') {
        audio.playFireball();
        const a = Math.atan2(dy, dx);
        this.level.entities.push({
          kind: 'projectile',
          owner: 'enemy',
          sprite: 'fireball',
          x: ent.x + Math.cos(a) * 0.4,
          y: ent.y + Math.sin(a) * 0.4,
          vx: Math.cos(a) * 6.8,
          vy: Math.sin(a) * 6.8,
          damage: 14,
          radius: 0.2,
          scale: 0.55,
          fullbright: true,
          life: 3.5,
        });
      } else if (ent.type === 'caco') {
        audio.playFireball();
        const a = Math.atan2(dy, dx);
        this.level.entities.push({
          kind: 'projectile',
          owner: 'enemy',
          sprite: 'caco_bolt',
          x: ent.x + Math.cos(a) * 0.45,
          y: ent.y + Math.sin(a) * 0.45,
          vx: Math.cos(a) * 7.6,
          vy: Math.sin(a) * 7.6,
          damage: 18,
          radius: 0.22,
          scale: 0.65,
          fullbright: true,
          life: 3.5,
        });
      } else {
        // Zombieman / Shotgunguy hitscan
        audio.playWeapon(ent.type === 'shotgunguy' ? 'shotgun' : 'pistol');
        const accuracy = Math.max(0.2, 1 - dist / 14);
        if (Math.random() < accuracy * 0.72) {
          const dmg = ent.type === 'shotgunguy' ? 11 + Math.floor(Math.random() * 9) : 6 + Math.floor(Math.random() * 6);
          this.damagePlayer(dmg);
        }
      }
      return;
    }

    // Move toward player (or strafe slightly if ranged and close)
    const dirX = dx / Math.max(0.001, dist);
    const dirY = dy / Math.max(0.001, dist);
    let moveX = dirX;
    let moveY = dirY;

    if (!ent.melee && hasLOS && dist < 4.0) {
      // Strafe laterally while keeping comfortable range
      moveX = -dirY * ent.strafeDir;
      moveY = dirX * ent.strafeDir;
      if (Math.random() < dt * 0.6) ent.strafeDir *= -1;
    }

    const step = ent.speed * dt;
    const moved = this._moveCircle(ent, moveX * step, moveY * step, false);
    if (!moved && Math.random() < 0.2) {
      ent.strafeDir *= -1;
    }
    ent.moving = moved;
    if (moved) ent.walkPhase += dt * 7;
  }

  _hasLineOfSight(x0, y0, x1, y1) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dist = Math.hypot(dx, dy);
    const steps = Math.ceil(dist / 0.2);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this._isPointBlocked(x0 + dx * t, y0 + dy * t, true)) return false;
    }
    return true;
  }

  _isPointBlocked(x, y, forProjectile = false) {
    const cx = x | 0;
    const cy = y | 0;
    if (cx < 0 || cx >= this.level.cols || cy < 0 || cy >= this.level.rows) return true;
    const idx = cy * this.level.cols + cx;
    const wall = this.level.walls[idx];
    if (wall === 0) return false;
    const door = this.level.doors.get(idx);
    if (door) {
      return door.openAmount < (forProjectile ? 0.65 : 0.72);
    }
    return true;
  }

  _moveCircle(mover, vx, vy, isPlayer) {
    const r = mover.radius;
    const startX = mover.x;
    const startY = mover.y;

    const canStand = (tx, ty) => {
      // Check 4 corners of bounding box against wall grid
      const pts = [
        [tx - r, ty - r],
        [tx + r, ty - r],
        [tx - r, ty + r],
        [tx + r, ty + r],
      ];
      for (const [px, py] of pts) {
        if (this._isPointBlocked(px, py, false)) return false;
      }

      // Check solid entities
      for (const ent of this.level.entities) {
        if (ent === mover || ent.removed) continue;
        const solid =
          (ent.kind === 'enemy' && ent.alive) ||
          (ent.kind === 'barrel' && ent.alive) ||
          (ent.kind === 'prop' && ent.solid);
        if (!solid) continue;
        if (Math.hypot(tx - ent.x, ty - ent.y) < r + ent.radius * 0.85) return false;
      }

      if (!isPlayer) {
        if (Math.hypot(tx - this.player.x, ty - this.player.y) < r + this.player.radius * 0.9) {
          return false;
        }
      }
      return true;
    };

    if (canStand(mover.x + vx, mover.y)) mover.x += vx;
    if (canStand(mover.x, mover.y + vy)) mover.y += vy;

    return Math.hypot(mover.x - startX, mover.y - startY) > 0.0005;
  }

  render() {
    const ctx = this.ctx;
    const p = this.player;

    // 1. Raycast 3D view
    this.raycaster.render(ctx, this.level, p, this.level.entities, this.timeSec, this.muzzleLight);

    // 2. First-person Weapon Viewmodel
    if (p.hp > 0) {
      drawWeaponViewmodel(ctx, p.weapon, p.bobPhase, p.bobAmp, p.recoil, p.flashTimer, VIEW_H, VIEW_W);
    }

    // 3. Crosshair
    if (p.hp > 0 && !this.showMap) {
      const cx = VIEW_W >> 1;
      const cy = VIEW_H >> 1;
      ctx.fillStyle = 'rgba(255, 235, 180, 0.85)';
      ctx.fillRect(cx - 4, cy, 3, 1);
      ctx.fillRect(cx + 2, cy, 3, 1);
      ctx.fillRect(cx, cy - 4, 1, 3);
      ctx.fillRect(cx, cy + 2, 1, 3);
    }

    // 4. Screen Damage / Pickup Tint
    if (this.screenTint.a > 0.01) {
      ctx.fillStyle = `rgba(${this.screenTint.r},${this.screenTint.g},${this.screenTint.b},${this.screenTint.a.toFixed(2)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // 5. Automap overlay
    if (this.showMap) {
      this._renderAutomap(ctx);
    }

    // 6. Top-left HUD message + Interaction prompt
    if (this.hudMsgTimer > 0 && this.hudMsg) {
      const msgY = this.showMap ? 18 : 6;
      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      const w = ctx.measureText(this.hudMsg).width + 8;
      ctx.fillRect(6, msgY, w, 14);
      ctx.fillStyle = this.hudMsgColor;
      ctx.fillText(this.hudMsg, 10, msgY + 10);
    }

    if (p.hp > 0) {
      const front = this._probeFrontCell();
      if (front) {
        let prompt = '';
        if (front.tex === TEX.EXIT_SWITCH) prompt = '[SPACE] ACTIVATE EXIT';
        else {
          const door = this.level.doors.get(front.idx);
          if (door && door.state === 'closed') {
            prompt = door.keyRequired
              ? `[SPACE] OPEN (${door.keyRequired.toUpperCase()} KEY)`
              : door.isSecret
                ? ''
                : '[SPACE] OPEN DOOR';
          }
        }
        if (prompt) {
          ctx.font = 'bold 9px "Courier New", monospace';
          const tw = ctx.measureText(prompt).width + 10;
          ctx.fillStyle = 'rgba(10, 8, 8, 0.78)';
          ctx.fillRect((VIEW_W - tw) / 2, VIEW_H - 18, tw, 13);
          ctx.fillStyle = '#fde68a';
          ctx.fillText(prompt, (VIEW_W - tw) / 2 + 5, VIEW_H - 9);
        }
      }
    }

    // 7. Classic Doom Status Bar
    this._renderStatusBar(ctx);
  }

  _renderAutomap(ctx) {
    ctx.fillStyle = 'rgba(8, 10, 14, 0.86)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const cell = Math.min(Math.floor((VIEW_W - 24) / this.level.cols), Math.floor((VIEW_H - 28) / this.level.rows));
    const ox = Math.floor((VIEW_W - this.level.cols * cell) / 2);
    const oy = Math.floor((VIEW_H - this.level.rows * cell) / 2) + 4;

    ctx.font = 'bold 9px "Courier New", monospace';
    ctx.fillStyle = '#d97706';
    ctx.fillText(`AUTOMAP — ${this.level.code}: ${this.level.name}`, 8, 12);

    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const idx = r * this.level.cols + c;
        if (!this.level.discovered[idx]) continue;
        const wall = this.level.walls[idx];
        if (!wall) continue;

        const door = this.level.doors.get(idx);
        if (door) {
          if (door.openAmount > 0.7) continue;
          ctx.fillStyle =
            door.keyRequired === 'red'
              ? '#ef4444'
              : door.keyRequired === 'yellow'
                ? '#eab308'
                : door.keyRequired === 'blue'
                  ? '#3b82f6'
                  : door.isSecret
                    ? '#9ca3af'
                    : '#f59e0b';
        } else if (wall === TEX.EXIT_SWITCH) {
          ctx.fillStyle = '#22c55e';
        } else {
          ctx.fillStyle = '#9ca3af';
        }
        ctx.fillRect(ox + c * cell, oy + r * cell, cell - 1, cell - 1);
      }
    }

    // Player arrow
    const px = ox + this.player.x * cell;
    const py = oy + this.player.y * cell;
    const cos = Math.cos(this.player.angle);
    const sin = Math.sin(this.player.angle);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px + cos * 5, py + sin * 5);
    ctx.lineTo(px - cos * 3 + sin * 3, py - sin * 3 - cos * 3);
    ctx.lineTo(px - cos * 3 - sin * 3, py - sin * 3 + cos * 3);
    ctx.closePath();
    ctx.stroke();
  }

  _renderStatusBar(ctx) {
    const p = this.player;
    const y = VIEW_H;
    const h = CANVAS_H - VIEW_H;

    // Brushed metallic Doom HUD bar
    ctx.fillStyle = '#33343a';
    ctx.fillRect(0, y, CANVAS_W, h);
    ctx.fillStyle = '#4e5058';
    ctx.fillRect(0, y, CANVAS_W, 2);
    ctx.fillStyle = '#1d1e22';
    ctx.fillRect(0, y + h - 2, CANVAS_W, 2);

    const drawBox = (bx, bw) => {
      ctx.fillStyle = '#25262b';
      ctx.fillRect(bx, y + 3, bw, h - 6);
      ctx.strokeStyle = '#18181b';
      ctx.strokeRect(bx + 0.5, y + 3.5, bw - 1, h - 7);
    };

    // Ammo box
    drawBox(4, 62);
    const w = WEAPONS[p.weapon];
    const ammoVal = w.ammoType ? p.ammo[w.ammoType] : '--';
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillStyle = '#e11d48';
    ctx.textAlign = 'center';
    ctx.fillText(String(ammoVal), 35, y + 25);
    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('AMMO', 35, y + 38);

    // Health box
    drawBox(70, 66);
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillStyle = p.hp <= 25 ? '#ef4444' : '#e11d48';
    ctx.fillText(`${p.hp}%`, 103, y + 25);
    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('HEALTH', 103, y + 38);

    // Weapon slots (1..5)
    drawBox(140, 42);
    ctx.font = 'bold 9px "Courier New", monospace';
    for (let s = 1; s <= 5; s++) {
      const id = WEAPON_ORDER[s - 1];
      const owned = p.ownedWeapons.has(id);
      const active = p.weapon === id;
      const sx = 145 + ((s - 1) % 3) * 12;
      const sy = y + 16 + Math.floor((s - 1) / 3) * 16;
      ctx.fillStyle = active ? '#fde047' : owned ? '#94a3b8' : '#3f3f46';
      ctx.fillText(String(s), sx + 4, sy);
    }
    ctx.font = 'bold 7px "Courier New", monospace';
    ctx.fillStyle = '#9ca3af';
    ctx.fillText('ARMS', 161, y + 39);

    // Center Doomguy Face
    drawDoomguyFace(ctx, 185, y + 5, 36, p.hp, p.hurtTimer, this.grinTimer, this.faceLookDir);

    // Armor box
    drawBox(225, 66);
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillStyle = '#e11d48';
    ctx.fillText(`${p.armor}%`, 258, y + 25);
    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('ARMOR', 258, y + 38);

    // Keycards box
    drawBox(295, 34);
    const keySlots = [
      { key: 'red', col: '#ef4444', ky: y + 8 },
      { key: 'yellow', col: '#facc15', ky: y + 19 },
      { key: 'blue', col: '#3b82f6', ky: y + 30 },
    ];
    for (const ks of keySlots) {
      ctx.fillStyle = p.keys[ks.key] ? ks.col : '#18181b';
      ctx.fillRect(302, ks.ky, 20, 7);
      if (p.keys[ks.key]) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(305, ks.ky + 2, 5, 3);
      }
    }

    // Kills box
    drawBox(333, 63);
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`${this.level.stats.kills}/${this.level.stats.totalKills}`, 364, y + 23);
    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('KILLS', 364, y + 38);

    ctx.textAlign = 'left';
  }
}
