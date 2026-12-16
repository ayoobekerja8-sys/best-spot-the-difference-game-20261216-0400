# Pasar Malam Kembar — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/ayoobekerja8-sys/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/ayoobekerja8-sys/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A browser-based spot-the-difference game set in twin Indonesian night markets. Find all the subtle differences between two nearly identical scenes before time runs out. Built for the make.fun bounty [Best Spot the Difference Game](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400).

## How to Play

1. **Compare** — Two night market panels sit side by side. The left is the original; the right hides small changes.
2. **Click** — Click a difference on *either* panel. A pulsing gold ring marks it on both panels and a chime plays. Wrong clicks cost 5 seconds + screen shake.
3. **Clear** — Find all differences to win. Earn stars based on time remaining. Three hints per level (H key) highlight a region around a remaining difference for 1.5 seconds, but cost 10 seconds.

## Controls

| Input | Action |
|-------|--------|
| Mouse click / Tap | Mark a difference on either panel |
| Arrow keys / WASD | Move crosshair cursor (wraps across both panels) |
| Enter / Space | Mark at crosshair position |
| H | Use hint (costs 10s, 3 per level) |
| P / Escape | Pause / Resume |
| R | Restart current level |
| N | Next level (on win screen) |
| Tab | Jump crosshair to other panel center |

## Levels

| Level | Name | Differences | Time | Difficulty |
|-------|------|-------------|------|------------|
| 1 | Malam Tenang | 8 | 150s | Calm scene, larger hit radii |
| 2 | Malam Ramai | 10 | 180s | Busier, medium radii |
| 3 | Malam Puncak | 12 | 210s | Busiest, smallest radii |

## Run Locally

```bash
# Serve the game at http://localhost:8080
node serve.ts

# Or build the handoff package (requires Node 22)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Project Structure

```
.
├── main.ts                    # Hand-in program: copies game/ + screenshots/ → output/, writes dossier.json
├── shots.json                 # Screenshot definitions (4 shots for judging)
├── vendor/makefun-game.ts     # Vendored make.fun library (DO NOT MODIFY)
├── game/
│   ├── index.html             # Page shell, canvas, CSS, loads ./src/main.js
│   └── src/
│       ├── scenes.js          # Night market scene drawing (parameterized by level + variants)
│       ├── differences.js     # Difference definitions per level (id, x, y, radius, label, variant key)
│       ├── levels.js          # Level configs (count, time, hints, scoring)
│       ├── render.js          # Panel rendering, markers, particles, hint glow, crosshair
│       ├── input.js           # Mouse/touch/keyboard handling
│       ├── timer.js           # Countdown timer + time bar state
│       ├── audio.js           # WebAudio synth sounds (ting, miss, win, lose, click)
│       ├── ui.js              # HUD, start/win/over/pause screens, level cards
│       └── main.js            # Game state machine, shot-mode staging, wiring
└── screenshots/               # Output screenshots (added later by judge)
```

## Technical Notes

- **Offline-first**: No network requests, no external libraries, no CDN. Pure vanilla Canvas 2D + WebAudio.
- **Deterministic screenshots**: URL queries `?shot=cover|level2|hint|complete` render exact states instantly with a fixed seed, timer frozen.
- **Resolution**: Designed for 1280×480 screenshots. Internal panel coords are 600×330 logical units, scaled via `devicePixelRatio`.
- **Procedural art**: All scene elements drawn with canvas paths (no images) — stalls, lanterns, food cart, price boards, cat, balloons, string lights, stars, moon, buildings, crates, jars, signpost, ferris wheel, ground reflections.
- **Warm night palette**: Deep indigo sky, amber/teal lanterns, golden accents.