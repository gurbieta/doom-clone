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

## Level Format (`src/levels.js`)
Levels are defined in `LEVEL_DEFS` as rectangular **2D ASCII grids** (`grid`) paired with level metadata (`code`, `name`, `floorTex`, `ceilTex`, `fogColor`, `fogDist`, and `playerAngle`).

When `parseLevel` loads a grid:
- Every row must have the same width, with solid walls around the outer border.
- Wall and door characters populate `walls` (and `doors` for doors/secrets).
- Non-wall characters leave open walkable floor (`0`) and spawn an entity centered at `(col + 0.5, row + 0.5)` or override the floor tile (`~`).
- Adjacent `S` tiles are grouped into a single secret cluster—opening any tile in the cluster opens them all and counts as 1 secret.

### Character Legend

#### Walls
| Char | Texture | Behavior |
|---|---|---|
| `#` | `UAC_PANEL` | Solid UAC metal wall |
| `H` | `TECH_HAZARD` | Solid tech wall with hazard stripe trim |
| `B` | `STONE_BRICK` | Solid weathered stone brick wall |
| `M` | `HELL_BRICK` | Solid crimson brick with glowing mortar |
| `G` | `DEMON_MARBLE` | Solid dark marble with carved demon motif |
| `S` | `SECRET_STONE` | Hidden sliding secret door (looks like stone brick with a faint crack; stays open once triggered) |

#### Doors & Switches
| Char | Texture | Behavior |
|---|---|---|
| `D` | `DOOR_STEEL` | Standard sliding door (`Space`/`Enter` to open; auto-closes after 4.5s if clear) |
| `R` | `DOOR_RED` | Locked sliding door requiring the **Red Keycard** (`r`) |
| `Y` | `DOOR_YELLOW` | Locked sliding door requiring the **Yellow Keycard** (`y`) |
| `L` | `DOOR_BLUE` | Locked sliding door requiring the **Blue Keycard** (`b`) |
| `E` | `EXIT_DOOR` | Exit-labeled sliding door |
| `X` | `EXIT_SWITCH` | Level exit switch — press `Space`/`Enter` facing it to clear the level |

#### Floors
| Char | Meaning |
|---|---|
| `.` | Open space using the level's default `floorTex` |
| `~` | Animated self-lit **lava floor** (`FLOOR_TEX.LAVA`), dealing 6 base damage every `0.65s` while standing on it |

#### Player & Enemies
*(Enemy HP scales by `0.75x` on difficulty `0`, `1.0x` on `1`, and `1.25x` on `2`.)*

| Char | Meaning | Stats / Behavior |
|---|---|---|
| `P` | Player start | Spawns the player at `(col + 0.5, row + 0.5)` |
| `z` | Zombieman | 32 base HP, hitscan rifle, drops an ammo clip (`clip`) |
| `s` | Shotgun Guy | 50 base HP, hitscan shotgun, drops shotgun shells (`shells`) |
| `i` | Imp | 65 base HP, throws `fireball` projectiles |
| `d` | Pinky Demon | 115 base HP, fast melee charger |
| `c` | Cacodemon | 165 base HP, floating orb firing `caco_bolt` projectiles |

#### Pickups & Props
| Char | Meaning | Effect |
|---|---|---|
| `1` | Stimpack | `+15 HP` (up to 100) |
| `2` | Medikit | `+25 HP` (up to 100) |
| `3` | Armor Vest | `+50 Armor` (up to 100) |
| `a` | Ammo Clip | `+10 Bullets` (`1.5x` on easy) |
| `h` | Shell Box | `+8 Shells` (`1.5x` on easy) |
| `e` | Plasma Cells | `+20 Cells` (`1.5x` on easy) |
| `W` | Shotgun Pickup | Unlocks Shotgun + gives `8` shells |
| `C` | Chaingun Pickup | Unlocks Chaingun + gives `25` bullets |
| `Q` | Plasma Rifle Pickup | Unlocks Plasma Rifle + gives `35` cells |
| `r` | Red Keycard | Unlocks `R` doors |
| `y` | Yellow Keycard | Unlocks `Y` doors |
| `b` | Blue Keycard | Unlocks `L` doors |
| `o` | Explosive Barrel | `24 HP`; explodes on destruction for AoE splash damage and chain-reacts nearby barrels |
| `t` | Standing Torch | Animated 2-frame flame prop with flickering light |
| `\|` | Pillar | Solid decorative obstacle |
