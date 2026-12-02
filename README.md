# Monsoon Grand Prix — 9 circuits, 20 cars, 24 feats

[![Rank](https://make.fun/badge/best-racing-game-20261202-2000/emafajriana/best-racing-game-20261202-2000-entry/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![Reward](https://make.fun/badge/best-racing-game-20261202-2000/emafajriana/best-racing-game-20261202-2000-entry/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![Make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)

A complete original racing game for the [make.fun](https://make.fun/c/best-racing-game-20261202-2000) bounty **"Make the best racing game"** — night street circuits across a tropical archipelago in monsoon season. No network, no build step: static files under `game/`, played in desktop Chrome with keyboard + mouse.

## The game

- **9 circuits** — Pelabuhan Hujan, Pasar Malam Loop, Teras Sawah Ridge, Jembatan Gantung, Kawah Rim, Hutan Kabut, Bandara Lama, Kota Tua Cobbles, Pulau Terakhir. Each has its own island, rain level, width and story.
- **20 cars** — from the tiny Kancil GT to the championship Bintang One, each with distinct top speed, acceleration, grip and toughness, told apart by silhouette and colour.
- **24 feats** — from First Lap to Perfect Season, checked after every race.
- **Real systems** — per-surface damage (asphalt / gravel / standing water), fuel burn, tyre wear, pit stops (press P near the start line), 7 rival drivers with moods that react to being overtaken or bumped, laps + timing + best-lap records, and a career with points, a buyable garage and saved best laps.
- **Feel** — a 3-2-1 start-light sequence, corners that reward braking early, drift smoke and scrape sparks, rain streaks and spray, and a synthesised engine note (WebAudio, no audio files).

## How to play

Serve `game/` statically (`node serve.ts`, then open http://localhost:8080) or open `game/index.html` from any static server. Pick a circuit (click or press 1–9), pick a car in the garage, and race 3–5 laps against 7 rivals. **Arrows / WASD** drive, **P** pits, **M** mutes, **Esc** goes back to the menu.

## Structure

- `game/index.html` + `game/style.css` — page shell and styling.
- `game/src/tracks.js` — the 9 circuits (control points, Catmull-Rom centreline, corner sharpness).
- `game/src/cars.js` — the 20 cars and the 7 rival drivers with moods.
- `game/src/feats.js` — the 24 feats and their checks.
- `game/src/physics.js` — car physics, surfaces, lap/checkpoint logic, collisions, pit stops.
- `game/src/ai.js` — rival drivers: look-ahead, early braking, mood-based pace.
- `game/src/render.js` — track, cars, rain, HUD (lap counter, speed, position, fuel/tyres/damage, mini-map) and all menus.
- `game/src/audio.js` — synthesised engine, rain and beeps (WebAudio, no files).
- `game/src/game.js` — state machine, race flow, career and results.
- `game/src/main.js` — bootstrap, keyboard/mouse input, render loop, screenshot hooks (`?shot=race|results|garage|tracks`).
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.

## Verify locally

```sh
node serve.ts            # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

Screenshots in `screenshots/` are real renders of this game's own code, captured in headless Chrome from the running game (`?shot=race` fast-forwards into lap 2; the first file by name is the cover).
