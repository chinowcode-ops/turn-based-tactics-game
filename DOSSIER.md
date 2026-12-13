# Dossier — Taktik Senja: Perang Kampung

A complete, original turn-based tactics game for the make.fun bounty
"Make the best turn-based tactics game" (best-turn-based-tactics-game-20261213-1600).
It runs in a desktop browser from static files under `game/` — no build step,
no network request, no vendored library. All art is drawn on canvas, all sound
is synthesized with WebAudio, all names are invented for this game.

## The game

**Taktik Senja — Perang Kampung**: dusk falls on the kampung and a gang of
siluman raids the market. You lead six fighters across three maps that each
end when every enemy falls:

- **Pasar Senja** — 6 enemies among bamboo, stones, and a kampung house.
- **Tepi Sawah** — 7 enemies along the rice-field paths.
- **Rumpun Bambu** — 6 enemies in the bamboo grove, the siluman's nest.

Clear the third map and the kampung is at peace; lose all six fighters and
the kampung falls.

- **Three fighter kinds, each with its own silhouette and stats**:
  Pendekar (HP 28, move 4, range 1, damage 6 — a sword up close), Pemanah
  (HP 18, move 3, range 3, damage 5 — arrows from afar), Dukun (HP 20,
  move 3, range 2, damage 3, heals a friend for 8). Two of each, six in all.
- **Three enemy kinds with a simple brain**: Tikus Got (HP 10, damage 3),
  Begundal Pasar (HP 18, damage 5), Siluman Bambu (HP 22, range 2,
  damage 7). Each enemy turn walks up to the nearest fighter and hits the
  weakest one in reach (BFS pathfinding).
- **The turn order you can read**: every living unit acts once per round in
  initiative order, and the side panel lists them all — who is walking now,
  who is next, and every unit's HP bar. A unit moves once and acts once per
  turn; Space (or the button) ends its turn early.
- **Ranges you can see**: selecting your unit paints its blue move tiles,
  the orange ring of its attack reach, red outlines on enemies it can hit,
  and green outlines on friends a Dukun can heal. Click a tile to move,
  an enemy to attack, a friend to heal.
- **The map that ends**: each map is won only when every enemy is gone;
  the score counts damage, kills, level bonuses, and survivors.
- **Playing it**: mouse click to select / move / attack / heal, arrow keys
  move a cursor and Enter acts on it, Space ends the turn, R restarts the
  level, P pauses, M mutes, Esc cancels the selection. Damage numbers float
  up from the wounded; a battle log keeps the last blows.

## How it was checked

- 45 headless checks in Node (no browser): the three levels, the turn
  order, BFS movement and attack rings, move / attack / heal rules, the
  enemy brain, level clear / victory / defeat, a full autopilot campaign
  won with score 2750 (seed 7, deterministic across runs), and all four
  screenshot scenes staging the frames the bounty asks for.
- Screenshots rendered in real Chromium from the game's own code (seed 7),
  1280x720 each, every one under 256 KiB.
- The hand-in program runs locally (`MAKEFUN_OUTPUT_DIR=/tmp/out-test
  node main.ts`) and is verified in a grader simulation (read-only copy,
  run as user 65534, cwd `/`) until it exits 0 and two runs agree byte
  for byte.

## Files

- `game/index.html` — the page; loads `game/src/main.js` as a module
- `game/src/config.js` — every tuning number (units, levels, colours, layout)
- `game/src/random.js` — seeded random source (mulberry32); `?seed=` fixes a run
- `game/src/tactics.js` — grid maths: BFS movement, shortest paths, attack rings
- `game/src/world.js` — the rules: turn order, move / attack / heal, the enemy brain, levels, score
- `game/src/render.js` — all drawing: dusk sky, board, range overlays, fighters, turn-order panel, screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized WebAudio: plucks, slashes, twangs, chimes, fanfares
- `game/src/shots.js` — screenshot scenes (`?shot=battle|duel|heal|victory`): each
  plays the real rules forward with the autopilot, so a screenshot is a real game
- `game/src/main.js` — the fixed-step game loop
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `screenshots/` — 4 screenshots, real renders of the game's own code (seed 7):
  `1-battle.jpg` (level 1 mid-battle, a Dukun selected with move + attack range showing),
  `2-duel.jpg` (level 2, a Pemanah at range),
  `3-heal.jpg` (a Dukun healing a wounded Pemanah),
  `4-victory.jpg` (campaign won)
