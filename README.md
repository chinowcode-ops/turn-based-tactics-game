# turn-based-tactics-game

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/chinowcode-ops/turn-based-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/chinowcode-ops/turn-based-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Taktik Senja — Perang Kampung**: a turn-based tactics game set in a kampung at dusk. Lead six fighters — two Pendekar (swordsmen), two Pemanah (archers), two Dukun (healers) — against Tikus Got, Begundal Pasar, and Siluman Bambu across three maps that each end when every enemy falls. One unit acts at a time in initiative order, shown in the turn-order panel; a unit moves once and strikes (or heals a friend) once per turn, with blue move tiles, red attack targets, and green heal targets drawn on the grid. Keyboard (arrows + Enter, Space to end turn) and mouse (click to select, move, attack, heal), R restart, P pause, M mute, synthesized WebAudio sound, no assets, no network.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or open `game/index.html` from any static server.

## Controls

- Mouse click: select your unit · click a blue tile to move · click a red-outlined enemy to attack · click a green-outlined friend to heal (Dukun)
- Arrow keys: move the cursor · Enter: select / act on the cursor tile
- Space: end the current unit's turn (or start / continue)
- R: restart level · P: pause · M: mute · Esc: cancel selection

## Files

- `game/index.html` — the page; loads `game/src/main.js` as a module
- `game/src/config.js` — every tuning number (units, levels, colours, layout)
- `game/src/random.js` — seeded random source (mulberry32); `?seed=` fixes a run
- `game/src/tactics.js` — grid maths: BFS movement, shortest paths, attack rings
- `game/src/world.js` — the rules: turn order, move / attack / heal, the enemy brain, levels, score
- `game/src/render.js` — all drawing: dusk sky, board, range overlays, fighters, turn-order panel, screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized WebAudio: plucks, slashes, twangs, chimes, fanfares
- `game/src/shots.js` — screenshot scenes (`?shot=battle|duel|heal|victory`): each plays the real rules forward with the autopilot, so a screenshot is a real game
- `game/src/main.js` — the fixed-step game loop
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `screenshots/` — 4 screenshots, real renders of the game's own code (seed 7): `1-battle.jpg` (level 1 mid-battle, a Dukun selected with move + attack range showing), `2-duel.jpg` (level 2, a Pemanah at range), `3-heal.jpg` (a Dukun healing a wounded Pemanah), `4-victory.jpg` (campaign won)

---

<sub>Entered on [make.fun](https://make.fun/?ref=s495m45w&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
