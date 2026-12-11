# Astral Vanguard

**Astral Vanguard** is an arcade-style browser space shooter built with HTML5 Canvas, CSS3, and vanilla JavaScript. Pilot an experimental starfighter through escalating deep-space sectors, switch between four distinct weapon modes on the fly, command a growing fleet of friendly wingmen and gunships, and defeat multi-phase sector Dreadnoughts.

## Features

- **4 Switchable Shoot Options (Upgradable MK I – MK III)**:
  - **Pulse Laser (`1`)**: Rapid twin/triple/quad precision plasma bolts.
  - **Spread Vulcan (`2`)**: Wide multi-arc fan shot (3 → 5 → 7 projectiles) for clearing swarms.
  - **Seeker Pods (`3`)**: Auto-locking homing missiles with live target-lock reticles and area splash damage.
  - **Plasma Lance (`4`)**: High-velocity piercing rail beams that slice through multiple enemies in a line.
- **Level-by-Level Enemy Escalation**:
  - Increasing wave counts, spawn density, enemy HP, movement speed, and fire rates every sector.
  - Progressive enemy classes: **Scouts**, **Drones**, **Interceptors**, **Strikers**, **Asteroids**, **Cruisers**, **Laser Snipers**, **Drone Carriers**, and multi-phase **Dreadnought Bosses** (Sector 5 and every 3 sectors thereafter).
- **Growing Allied Escort Fleet**:
  - Starts with **1 Wingman** in Sector 1 and scales up to a **6-ship squadron** (4 Wingmen + 2 Heavy Gunships) as you advance through sectors or collect **`ALLY+`** drops.
  - Allied ships fly in escort formation around you, automatically lock onto enemies, and receive Overdrive fire-rate boosts.
- **Deep-Space Visuals & Combat Effects**:
  - Multi-layer parallax twinkling starfield with warp-speed streaks during sector jumps, Phase Dash, and Overdrive.
  - Procedural shifting nebulae, pulsing pulsar star, ringed planet with orbiting moon, wingtip contrails, muzzle flashes, hull-shard explosions, shockwave rings, and low-HP danger vignette.
- **Synthesized Web Audio Engine**:
  - Built-in procedural sound effects and toggleable synthwave background pulse—zero external audio files required.
- **Instant Browser Play**:
  - Works offline by opening `index.html` directly or via any static HTTP server, with persistent `localStorage` high scores and mobile touch drag support.

## Controls

| Input | Action |
| :--- | :--- |
| `W` `A` `S` `D` or `↑` `←` `↓` `→` | Move starfighter (touch drag supported on mobile) |
| `Space` or `Left Click` | Fire active weapon |
| `F` | Toggle Auto-Fire on/off |
| `1` `2` `3` `4` | Switch weapon mode directly |
| `Q` / `E` or `Mouse Wheel` | Cycle previous / next weapon |
| `Shift` | Phase Dash (burst speed + brief invulnerability) |
| `X` or `B` | Detonate Nova Bomb (clears enemy bullets + radial shockwave) |
| `P` or `Esc` | Pause / Resume mission |
| `M` | Mute / Unmute audio |

## Power-Up Drops

| Badge | Effect |
| :--- | :--- |
| `WPN+` | Upgrades weapon tier (`MK I` → `MK II` → `MK III`), or awards `+400` score at max tier |
| `SHLD` | Restores `+28` Hull / Shield |
| `ALLY+` | Repairs all active allied ships and deploys an extra escort ship (up to 6) |
| `OVER` | Activates **Overdrive** for `10s` (faster fire rate + increased weapon damage) |
| `NOVA` | Adds `+1` Nova Bomb (max 4), or awards `+350` score when full |

## How to Play

1. **Direct Open**: Open [`index.html`](index.html) in any modern browser (Chrome, Edge, Firefox, or Safari).
2. **Local Server (Optional)**:
   ```bash
   python -m http.server 8080
   ```
   Then visit `http://localhost:8080`.

## Project Structure

```text
space-shooter/
├── index.html       # Game canvas, sci-fi HUD, and modal overlays
├── styles.css       # Glassmorphic HUD, weapon dock, and responsive layout
├── README.md        # Project documentation
└── js/
    ├── audio.js     # Web Audio API procedural SFX & synth soundtrack
    ├── weapons.js   # 4 switchable weapon modes and MK I-III firing logic
    ├── levels.js    # Sector themes, wave choreography, and scaling formulas
    ├── entities.js  # Player, allied ships, enemy specs, and power-up factories
    ├── renderer.js  # Parallax space backdrop, ships, FX, and HUD canvas visuals
    └── game.js      # Main game loop, input handling, collisions, and state machine
```
