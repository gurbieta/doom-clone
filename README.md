# HELLGATE '93

A 1993-style raycasting FPS built with HTML5 Canvas, procedural pixel-art textures/sprites, and Web Audio API sound effects & music.

## Features
- **Software Raycasting Engine**: `400x204` viewport with scanline floor/ceiling casting, distance fog, muzzle-flash illumination, recessed sliding doors, and Z-buffered billboard sprites.
- **3 Handcrafted Levels**: `E1M1: Hangar Breach`, `E1M2: Nuclear Processing`, and `E1M3: Hellgate Sanctum` with keycard doors, secret areas, explosive barrels, and animated molten lava.
- **5 Weapons**: Fist, Pistol, Shotgun, Chaingun, and Plasma Rifle.
- **5 Enemy Types**: Zombieman, Shotgun Guy, Imp, Pinky Demon, and Cacodemon.
- **Retro HUD & Automap**: Classic Doom-style status bar with animated face, keycards, kill counter, and toggleable automap (`Tab`).

## Running Locally
Because the project uses ES modules, serve the folder over HTTP:

```sh
python3 -m http.server 8765
```

Then open `http://localhost:8765/` in your browser.

## Controls
- **Move / Strafe**: `W A S D` or `Arrow Up/Down`
- **Turn**: `Mouse` (pointer lock) or `Q / E` / `Arrow Left/Right`
- **Fire**: `Left Click`, `Ctrl`, or `F`
- **Open Doors / Secrets / Exit**: `Space` or `Enter`
- **Weapons**: `1`–`5` | **Run**: `Shift` | **Automap**: `Tab` | **Mute**: `M` | **Pause**: `P`
