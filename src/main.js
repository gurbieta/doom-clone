import { GameEngine, CANVAS_W, CANVAS_H } from './engine.js';
import { audio } from './audio.js';

const canvas = document.getElementById('game-canvas');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const menuOverlay = document.getElementById('menu-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const intermissionOverlay = document.getElementById('intermission-overlay');

const diffButtons = Array.from(document.querySelectorAll('.diff-btn'));
const startBtn = document.getElementById('start-btn');
const resumeBtn = document.getElementById('resume-btn');
const restartLevelBtn = document.getElementById('restart-level-btn');
const quitMenuBtn = document.getElementById('quit-menu-btn');

const intermissionHeader = document.getElementById('intermission-header');
const intermissionTitle = document.getElementById('intermission-title');
const statKills = document.getElementById('stat-kills');
const statItems = document.getElementById('stat-items');
const statSecrets = document.getElementById('stat-secrets');
const statTime = document.getElementById('stat-time');
const intermissionBtn = document.getElementById('intermission-btn');

const levelBadge = document.getElementById('level-badge');
const muteBtn = document.getElementById('mute-btn');
const mapBtn = document.getElementById('map-btn');
const pauseBtn = document.getElementById('pause-btn');

let selectedDifficulty = 1;

diffButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    diffButtons.forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
    selectedDifficulty = Number(btn.dataset.diff);
  });
});

function showOnlyOverlay(el) {
  menuOverlay.classList.remove('active');
  pauseOverlay.classList.remove('active');
  intermissionOverlay.classList.remove('active');
  if (el) el.classList.add('active');
}

function formatTime(sec) {
  const s = Math.floor(sec);
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const rem = String(s % 60).padStart(2, '0');
  return `${mins}:${rem}`;
}

function pct(val, total) {
  if (!total) return '100%';
  return `${Math.round((val / total) * 100)}%`;
}

const engine = new GameEngine(canvas, {
  onLevelChange(level) {
    levelBadge.textContent = level.code;
  },
  onLevelComplete(level, elapsed, isFinal) {
    if (document.pointerLockElement === canvas) {
      document.exitPointerLock();
    }
    intermissionHeader.textContent = isFinal ? 'HELLGATE SEALED — VICTORY!' : 'SECTOR CLEARED';
    intermissionTitle.textContent = `${level.code}: ${level.name}`;
    statKills.textContent = `${level.stats.kills}/${level.stats.totalKills} (${pct(level.stats.kills, level.stats.totalKills)})`;
    statItems.textContent = `${level.stats.items}/${level.stats.totalItems} (${pct(level.stats.items, level.stats.totalItems)})`;
    statSecrets.textContent = `${level.stats.secrets}/${level.stats.totalSecrets} (${pct(level.stats.secrets, level.stats.totalSecrets)})`;
    statTime.textContent = formatTime(elapsed);
    intermissionBtn.textContent = isFinal ? 'PLAY AGAIN' : 'NEXT SECTOR';
    intermissionBtn.dataset.mode = isFinal ? 'victory' : 'next';
    showOnlyOverlay(intermissionOverlay);
  },
  onPlayerDead(level, elapsed) {
    if (document.pointerLockElement === canvas) {
      document.exitPointerLock();
    }
    intermissionHeader.textContent = 'YOU DIED';
    intermissionTitle.textContent = `${level.code}: ${level.name}`;
    statKills.textContent = `${level.stats.kills}/${level.stats.totalKills} (${pct(level.stats.kills, level.stats.totalKills)})`;
    statItems.textContent = `${level.stats.items}/${level.stats.totalItems} (${pct(level.stats.items, level.stats.totalItems)})`;
    statSecrets.textContent = `${level.stats.secrets}/${level.stats.totalSecrets} (${pct(level.stats.secrets, level.stats.totalSecrets)})`;
    statTime.textContent = formatTime(elapsed);
    intermissionBtn.textContent = 'RESTART SECTOR';
    intermissionBtn.dataset.mode = 'dead';
    showOnlyOverlay(intermissionOverlay);
  },
  onReturnToMenu() {
    audio.stopMusic();
    showOnlyOverlay(menuOverlay);
  },
});

function lockPointer() {
  if (canvas.requestPointerLock) {
    try {
      const res = canvas.requestPointerLock();
      if (res && typeof res.catch === 'function') {
        res.catch(() => {});
      }
    } catch {
      // Pointer lock may be unavailable in embedded frames; keyboard turning remains active
    }
  }
}

startBtn.addEventListener('click', () => {
  showOnlyOverlay(null);
  engine.startNewGame(selectedDifficulty);
  lockPointer();
});

resumeBtn.addEventListener('click', () => {
  showOnlyOverlay(null);
  engine.setPaused(false);
  lockPointer();
});

restartLevelBtn.addEventListener('click', () => {
  showOnlyOverlay(null);
  engine.restartCurrentLevel();
  lockPointer();
});

quitMenuBtn.addEventListener('click', () => {
  engine.state = 'menu';
  audio.stopMusic();
  showOnlyOverlay(menuOverlay);
});

intermissionBtn.addEventListener('click', () => {
  const mode = intermissionBtn.dataset.mode;
  showOnlyOverlay(null);
  if (mode === 'dead') {
    engine.restartCurrentLevel();
  } else if (mode === 'victory') {
    engine.startNewGame(selectedDifficulty);
  } else {
    engine.nextLevel();
  }
  lockPointer();
});

muteBtn.addEventListener('click', () => {
  const muted = audio.toggleMute();
  muteBtn.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
});

mapBtn.addEventListener('click', () => {
  if (engine.state === 'playing') {
    engine.showMap = !engine.showMap;
  }
});

pauseBtn.addEventListener('click', () => {
  if (engine.state === 'playing') {
    engine.setPaused(true);
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    showOnlyOverlay(pauseOverlay);
  } else if (engine.state === 'paused') {
    showOnlyOverlay(null);
    engine.setPaused(false);
    lockPointer();
  }
});

// Canvas mouse click for pointer lock + firing
canvas.addEventListener('mousedown', (e) => {
  if (engine.state !== 'playing') return;
  audio.init();
  if (document.pointerLockElement !== canvas) {
    lockPointer();
  }
  if (e.button === 0) {
    engine.mouseFire = true;
    engine.fireQueued = true;
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) engine.mouseFire = false;
});

document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === canvas && engine.state === 'playing') {
    engine.handleMouseMove(e.movementX);
  }
});

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
    e.preventDefault();
  }

  if (e.code === 'KeyM') {
    const muted = audio.toggleMute();
    muteBtn.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
    return;
  }

  if (e.code === 'KeyP') {
    pauseBtn.click();
    return;
  }

  if (engine.state !== 'playing') return;

  if (e.code === 'Tab') {
    engine.showMap = !engine.showMap;
    return;
  }

  if (e.code === 'Space' || e.code === 'Enter') {
    engine.interact();
    return;
  }

  if (e.code >= 'Digit1' && e.code <= 'Digit5') {
    engine.switchWeapon(Number(e.code.replace('Digit', '')));
    return;
  }

  engine.keysDown.add(e.code);
});

window.addEventListener('keyup', (e) => {
  engine.keysDown.delete(e.code);
});

// Render a preview backdrop frame on initial load
engine.player = {
  x: 1.5,
  y: 1.5,
  angle: 0,
  radius: 0.28,
  hp: 100,
  armor: 0,
  weapon: 'pistol',
  ownedWeapons: new Set(['fist', 'pistol']),
  ammo: { bullets: 50, shells: 0, cells: 0 },
  keys: { red: false, yellow: false, blue: false },
  recoil: 0,
  flashTimer: 0,
  hurtTimer: 0,
  bobPhase: 0,
  bobAmp: 0,
  bobY: 0,
};
engine._loadLevel(0, false);
engine.state = 'menu';
engine.render();
