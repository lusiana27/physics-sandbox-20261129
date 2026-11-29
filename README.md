[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/lusiana27/physics-sandbox-20261129/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/lusiana27/physics-sandbox-20261129/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# TUMBLEWORKS — Physics Sandbox

An original 2D physics sandbox game for the [make.fun "Make the best physics sandbox game" bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300). Build structures from balls, crates, planks, wheels and balloons, pin them in place, blow them up with bombs — and beat three challenges: topple the tower, bridge the pit, reach the star.

## Play

Serve `game/` with any static server and open it in desktop Chrome:

```sh
node serve.ts
# → http://localhost:8080
```

No build step, no network requests, no external assets — every script, style and sound is a file in this repo (sounds are synthesised with WebAudio).

## Controls

| Input | Action |
| --- | --- |
| Click | Spawn the selected part at the cursor |
| Drag (Plank) | Lay a plank at any angle |
| Drag (Grab) | Pick up and fling bodies |
| Scroll wheel | Grow / shrink what you spawn |
| Keys 1–9 | Switch tools |
| Space | Pause · G flip gravity · C clear all |

## Tools

Steel Ball, Wood Crate, Plank, Wheel, Balloon, Bomb, Grab, Pin/Nail, Eraser — in five materials (wood, steel, rubber, ice, stone) with different density, bounce and friction.

## Challenges

- **Topple the Tower** — knock every red target crate off its platform.
- **Bridge the Gap** — span the pit, then roll the steel ball to the flag.
- **Reach the Star** — build a tower tall enough to touch the golden star.

Score comes from toppled targets, completed challenges and the chaos of hard impacts.

## How it is built

- `game/src/physics.js` — a from-scratch impulse-based 2D rigid-body engine (circles + oriented boxes, SAT collision, friction, restitution).
- `game/src/materials.js` — material definitions (density, bounce, friction, look).
- `game/src/tools.js` — the nine toolbar tools.
- `game/src/challenges.js` — the three goals and their progress tracking.
- `game/src/scenes.js` — preset scenes for each challenge and the screenshot demos.
- `game/src/render.js` — canvas drawing: sky, hills, ground, bodies, particles.
- `game/src/particles.js` — impact sparks, explosion rings, screen shake.
- `game/src/audio.js` — synthesised WebAudio sound effects, no audio files.
- `game/src/input.js` — mouse + keyboard input.
- `game/src/main.js` — game loop, HUD wiring, spawning, scoring.
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.

## Entry

Built for make.fun competition `best-physics-sandbox-game-20261129-0300`. Referral: https://make.fun/r/j11vkafs
