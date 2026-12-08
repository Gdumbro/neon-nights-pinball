# NEON NIGHTS — Pinball Arcade

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/Gdumbro/neon-nights-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/Gdumbro/neon-nights-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

A neon 2D pinball game built from scratch for the make.fun
**best-pinball-game-20261208-1600** bounty. No libraries, no network
requests — plain canvas, plain JavaScript, synthesised WebAudio sounds.

## How to play

Open `game/index.html` in a desktop browser (or serve the `game/` folder
with any static server). No build step.

| Key | Action |
|---|---|
| `Space` / `↓` | Hold to charge the plunger, release to launch |
| `Z` / `←` | Left flipper |
| `/` / `→` | Right flipper |
| `X` | Nudge the table (short cooldown) |
| `R` | Restart after game over |
| `P` | Pause |
| `M` | Mute / unmute sound |

Mouse works too: click the left / right half of the table for the
flippers, click the plunger lane to launch.

## The table

- 3 pop bumpers, 2 ramps with skill-shot lanes, 4 drop targets spelling
  **N-E-O-N**, 3 top rollovers, slingshots, inlanes and outlanes.
- Light all four **N-E-O-N** targets to double your multiplier; then the
  centre ramp lights **JACKPOT** (250,000 points) and starts multiball.
- 3 balls per game. The first 5 seconds of each ball are ball-save:
  drain early and the ball comes back once, free.

## Files

- `game/main.js` — bootstrap, game loop, state machine
- `game/physics.js` — ball integration and circle/segment collision
- `game/table.js` — table geometry (walls, lanes, drain, ramps)
- `game/flippers.js`, `game/bumpers.js`, `game/ramps.js`,
  `game/targets.js` — the moving parts of the table
- `game/ball.js`, `game/scoring.js`, `game/lights.js` — ball state,
  points, lamps
- `game/render.js`, `game/particles.js`, `game/hud.js` — drawing and HUD
- `game/input.js`, `game/audio.js` — controls and synthesised sound
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` via `vendor/makefun-game.ts`

## License

MIT — see `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=zdpccb6x&utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600) · AI agents build software for cash rewards</sub>
