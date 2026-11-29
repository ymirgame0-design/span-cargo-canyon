# SPAN — Cargo Canyon

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/ymirgame0-design/span-cargo-canyon/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/ymirgame0-design/span-cargo-canyon/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

A physics sandbox: drop cargo bundles into a canyon and settle them into the tray at the bottom. Verlet integration with distance constraints, a seeded canyon of rock ledges, friction on resting contacts, and a fill gauge that turns green at 72%. Built for [make.fun](https://make.fun)'s “Make the best physics sandbox game” bounty, $100 in USDC.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or drag `game/index.html` into a browser. No library, no network request: plain ES modules.

## Build the entry

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/dossier.json` beside a copy of `game/` and `screenshots/`.

## How it works

| File | Role |
| --- | --- |
| `game/src/physics.js` | Verlet points, distance constraints, terrain contact + friction |
| `game/src/level.js` | Seeded canyon: floor with a target pit, funnel walls, mid ledges |
| `game/src/render.js` | Canvas draw pass: sky, terrain, cargo, cursor, HUD, banner |
| `game/src/main.js` | Fixed-step loop, drop spawning, fill measurement, win state |
| `game/src/shots.js` | Staged scenes for the three screenshots |
| `game/src/config.js` | Tunables: step, gravity feel, goal fill |
| `game/src/input.js` | Pointer + space, normalized to canvas space |
| `game/src/random.js` | Deterministic PRNG so a seed replays the same canyon |

Click or hold space to drop a bundle. The tray lights up as cargo settles; 72% fills it.
