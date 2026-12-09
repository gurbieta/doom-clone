// Weapon definitions and crisp pixel-art first-person viewmodel renderer

export const WEAPONS = {
  fist: {
    id: 'fist',
    slot: 1,
    name: 'FIST',
    ammoType: null,
    ammoPerShot: 0,
    cooldown: 0.34,
    damage: 22,
    range: 1.45,
    pellets: 1,
    spread: 0,
    isProjectile: false,
    muzzleLight: 0,
  },
  pistol: {
    id: 'pistol',
    slot: 2,
    name: 'PISTOL',
    ammoType: 'bullets',
    ammoPerShot: 1,
    cooldown: 0.32,
    damage: 18,
    range: 24,
    pellets: 1,
    spread: 0.018,
    isProjectile: false,
    muzzleLight: 0.45,
  },
  shotgun: {
    id: 'shotgun',
    slot: 3,
    name: 'SHOTGUN',
    ammoType: 'shells',
    ammoPerShot: 1,
    cooldown: 0.72,
    damage: 13,
    range: 18,
    pellets: 7,
    spread: 0.085,
    isProjectile: false,
    muzzleLight: 0.75,
  },
  chaingun: {
    id: 'chaingun',
    slot: 4,
    name: 'CHAINGUN',
    ammoType: 'bullets',
    ammoPerShot: 1,
    cooldown: 0.095,
    damage: 14,
    range: 24,
    pellets: 1,
    spread: 0.042,
    isProjectile: false,
    muzzleLight: 0.55,
  },
  plasma: {
    id: 'plasma',
    slot: 5,
    name: 'PLASMA RIFLE',
    ammoType: 'cells',
    ammoPerShot: 1,
    cooldown: 0.125,
    damage: 28,
    range: 28,
    pellets: 1,
    spread: 0.015,
    isProjectile: true,
    muzzleLight: 0.7,
  },
};

export const WEAPON_ORDER = ['fist', 'pistol', 'shotgun', 'chaingun', 'plasma'];

export function drawWeaponViewmodel(ctx, weaponId, bobPhase, bobAmp, recoil, flashTimer, viewH, viewW) {
  const cx = viewW * 0.5 + Math.cos(bobPhase * 0.5) * 8 * bobAmp;
  const baseY = viewH + Math.abs(Math.sin(bobPhase)) * 7 * bobAmp + recoil * 18;

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(baseY));

  const flashing = flashTimer > 0;

  if (weaponId === 'fist') {
    const punchY = -recoil * 36;
    const punchX = -recoil * 16;
    ctx.translate(punchX, punchY);
    // Forearm
    ctx.fillStyle = '#a87858';
    ctx.fillRect(10, -34, 24, 42);
    ctx.fillStyle = '#8b5e42';
    ctx.fillRect(10, -34, 6, 42);
    // Brass knuckles + fist
    ctx.fillStyle = '#c4906e';
    ctx.fillRect(4, -52, 32, 22);
    ctx.fillStyle = '#d4a638';
    ctx.fillRect(2, -55, 34, 8);
    ctx.fillStyle = '#8a6618';
    ctx.fillRect(6, -47, 5, 4);
    ctx.fillRect(14, -47, 5, 4);
    ctx.fillRect(22, -47, 5, 4);
    ctx.fillRect(30, -47, 4, 4);
  } else if (weaponId === 'pistol') {
    if (flashing) {
      drawMuzzleFlash(ctx, 0, -68, 22, '#ffdf6b', '#ff6d1c');
    }
    // Hand
    ctx.fillStyle = '#b48262';
    ctx.fillRect(-10, -28, 20, 32);
    // Grip & Slide
    ctx.fillStyle = '#33363d';
    ctx.fillRect(-7, -58, 14, 34);
    ctx.fillStyle = '#5a606c';
    ctx.fillRect(-5, -60, 10, 26);
    ctx.fillStyle = '#202226';
    ctx.fillRect(-3, -62, 6, 6);
    // Sight
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(-1, -61, 2, 3);
  } else if (weaponId === 'shotgun') {
    // Pump frame during mid-cooldown
    const pumpShift = recoil > 0.2 && recoil < 0.7 ? Math.sin(recoil * Math.PI) * 8 : 0;
    if (flashing) {
      drawMuzzleFlash(ctx, 0, -76, 30, '#fff29c', '#ff5914');
    }
    // Wood stock & pump
    ctx.fillStyle = '#7c4322';
    ctx.fillRect(-10, -36 + pumpShift, 20, 42);
    // Barrel
    ctx.fillStyle = '#3c4048';
    ctx.fillRect(-7, -72, 14, 42);
    ctx.fillStyle = '#68707d';
    ctx.fillRect(-4, -74, 8, 38);
    // Twin bore holes
    ctx.fillStyle = '#141518';
    ctx.fillRect(-4, -75, 3, 4);
    ctx.fillRect(1, -75, 3, 4);
    // Hand on pump
    ctx.fillStyle = '#b48262';
    ctx.fillRect(-9, -42 + pumpShift, 18, 12);
  } else if (weaponId === 'chaingun') {
    const spin = recoil > 0 ? Math.floor(performance.now() / 40) % 2 : 0;
    if (flashing) {
      drawMuzzleFlash(ctx, 0, -78, 28, '#fff29c', '#ff7b1c');
    }
    // Main housing
    ctx.fillStyle = '#32363e';
    ctx.fillRect(-20, -36, 40, 42);
    // Barrels
    ctx.fillStyle = '#585f6b';
    ctx.fillRect(-14 + spin * 2, -74, 6, 42);
    ctx.fillRect(-3, -76, 6, 44);
    ctx.fillRect(8 - spin * 2, -74, 6, 42);
    // Barrel clamp rings
    ctx.fillStyle = '#202228';
    ctx.fillRect(-16, -66, 32, 5);
    ctx.fillRect(-16, -48, 32, 5);
    // Ammo belt feed
    ctx.fillStyle = '#c89b32';
    ctx.fillRect(16, -30, 12, 18);
  } else if (weaponId === 'plasma') {
    if (flashing) {
      drawMuzzleFlash(ctx, 0, -72, 26, '#e6ffff', '#22d3ee');
    }
    // Body
    ctx.fillStyle = '#363f4f';
    ctx.fillRect(-18, -48, 36, 54);
    ctx.fillStyle = '#4e5c73';
    ctx.fillRect(-12, -64, 24, 26);
    // Glowing blue energy coils
    ctx.fillStyle = flashing ? '#a5f3fc' : '#0ea5e9';
    for (let y = -60; y <= -40; y += 6) {
      ctx.fillRect(-9, y, 18, 3);
    }
    // Muzzle prong
    ctx.fillStyle = '#1e2530';
    ctx.fillRect(-8, -70, 5, 10);
    ctx.fillRect(3, -70, 5, 10);
  }

  ctx.restore();
}

function drawMuzzleFlash(ctx, x, y, radius, innerCol, outerCol) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = outerCol;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (performance.now() * 0.02);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.22) * radius * 0.45, Math.sin(a - 0.22) * radius * 0.45);
    ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    ctx.lineTo(Math.cos(a + 0.22) * radius * 0.45, Math.sin(a + 0.22) * radius * 0.45);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = innerCol;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawDoomguyFace(ctx, x, y, size, hp, hurtTimer, grinTimer, lookDir) {
  ctx.save();
  ctx.translate(x, y);

  // Recessed dark frame
  ctx.fillStyle = '#242224';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, size - 1, size - 1);

  const cx = size * 0.5;
  const cy = size * 0.52;
  const dead = hp <= 0;

  // Skin tone shifts paler / bloodier as HP drops
  const damageRatio = Math.max(0, Math.min(1, 1 - hp / 100));
  ctx.fillStyle = hurtTimer > 0 ? '#e39884' : dead ? '#8d7a72' : '#d2a282';
  ctx.fillRect(cx - 10, cy - 10, 20, 21);

  // Hair
  ctx.fillStyle = '#4c3222';
  ctx.fillRect(cx - 10, cy - 12, 20, 5);
  ctx.fillRect(cx - 11, cy - 10, 3, 6);
  ctx.fillRect(cx + 8, cy - 10, 3, 6);

  // Blood bruises based on damage
  if (damageRatio > 0.25) {
    ctx.fillStyle = '#9b1c1c';
    ctx.fillRect(cx - 8, cy + 2, 4, 3);
  }
  if (damageRatio > 0.55) {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(cx + 4, cy - 6, 4, 4);
    ctx.fillRect(cx - 2, cy + 7, 5, 3);
  }

  // Eyes
  const eyeShift = hurtTimer > 0 || grinTimer > 0 ? 0 : lookDir * 2;
  if (dead) {
    ctx.fillStyle = '#1b1111';
    ctx.fillRect(cx - 7, cy - 4, 5, 2);
    ctx.fillRect(cx + 2, cy - 4, 5, 2);
  } else {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 7, cy - 5, 5, 4);
    ctx.fillRect(cx + 2, cy - 5, 5, 4);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(cx - 5 + eyeShift, cy - 4, 2, 2);
    ctx.fillRect(cx + 4 + eyeShift, cy - 4, 2, 2);
  }

  // Nose
  ctx.fillStyle = '#9e6e52';
  ctx.fillRect(cx - 1, cy - 1, 2, 4);

  // Mouth
  if (grinTimer > 0) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 5, cy + 5, 10, 3);
  } else if (hurtTimer > 0) {
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(cx - 4, cy + 5, 8, 4);
  } else {
    ctx.fillStyle = '#4c261d';
    ctx.fillRect(cx - 4, cy + 6, 8, 2);
  }

  ctx.restore();
}
