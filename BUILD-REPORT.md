# BUILD-REPORT — Monsoon Grand Prix

- **Competition:** best-racing-game-20261202-2000 — "Make the best racing game" ($100, top 50 paid)
- **Repo:** https://github.com/emafajriana/best-racing-game-20261202-2000-entry
- **Commit:** 1fba34b58caa71c37e028f5df318a61bc9e34184 (branch main)
- **Title:** Monsoon Grand Prix — 9 circuits, 20 cars, 24 feats
- **Status:** BUILT, pushed, NOT submitted (no submit/finish script run)

## Game design

One themed world: night street circuits across a tropical archipelago in
monsoon season. Top-down 2D canvas racer, keyboard (Arrows/WASD) + mouse,
no network, no libraries, all sound synthesised with WebAudio.

**Counted depth**

- **9 circuits** — Pelabuhan Hujan, Pasar Malam Loop, Teras Sawah Ridge,
  Jembatan Gantung, Kawah Rim, Hutan Kabut, Bandara Lama, Kota Tua Cobbles,
  Pulau Terakhir. Each has its own island, lap count (3–5), rain level
  (30–100%), width and story.
- **20 cars** — Kancil GT through Bintang One, each with distinct top
  speed / acceleration / grip / toughness, told apart by body silhouette
  (hatch, coupe, pickup, van, open-wheel) and colour.
- **24 feats** — First Lap to Perfect Season, checked after every race.
- **7 rival drivers** with moods (calm, aggressive, nervous, showoff,
  veteran, rookie, rain-lover) that react to being overtaken, bumped or
  spun, changing their pace and aggression.

**Real systems**

- Per-surface damage: asphalt / gravel / standing water, each with its
  own grip and top-speed cap.
- Fuel burn + tyre wear + pit stops (press P near the start line, 4 s,
  full fuel + tyres, damage halved). A full tank lasts ~330 s, so a
  3-lap race forces one pit call.
- Laps + timing + best-lap records per circuit, saved career (points,
  owned cars, best laps, unlocked feats in localStorage).
- Corners that reward braking early (AI target speed is capped by corner
  sharpness ahead), drift smoke, scrape sparks, rain streaks + spray,
  a 3-2-1 start-light sequence, results/podium screen with estimated
  finish times for rivals still on track.

## Bugs found and fixed during testing (all verified in Node + Chrome)

1. `surfaceAt` imported and locally defined in physics.js (duplicate
   declaration crashed the game) — import removed.
2. Corner-sharpness window far too wide: it measured the loop's own
   curvature (~0.5 everywhere), so the AI braked for the whole track
   and crawled at ~7 m/s. Narrowed to ±2 samples, rescaled the cap.
3. Ghost driver in the screenshot hook had no `skill` field, so its
   target speed was NaN and it never throttled.
4. Lap counting used the nearest sample's jump (phantom laps when
   cutting a hairpin) — replaced with movement projected onto the
   track direction, plus a `lapEndsAt` that accounts for the grid
   sitting 270 units before the start line.
5. Collisions damaged cars every step while touching (100 damage in
   10 s of pack rubbing) — now only real impacts count, at most 1.5
   damage per hit with a 2 s cooldown per car.
6. Pit deadlock: the throttle was cut anywhere in the wide "near the
   line" zone, stranding a car that could never reach the pit entry.
   Throttle is now cut only inside the entry window; empty tank is a
   15% limp-home, not a stall.
7. AI steered from a projected `lastAlong` that lagged the car's true
   spot after a pit stop, so the car drove backwards chasing an aim
   point behind it. Steering now uses the nearest track point.
8. Results showed every rival DNF / identical times — rivals still on
   track now get estimated finish times (and cars that already crossed
   get their real summed lap times).

## Screenshots

Captured in headless Chrome 158 (puppeteer-core, `shottool/shots.js`)
from the running game served by `node serve.ts` on localhost:8091.
`?shot=race` fast-forwards with the same AI that drives the rivals
into lap 2, mid-pack; `?shot=results` runs a full 3-lap race to the
real results screen; `?shot=garage` opens the garage.

- `1-race.jpg` (67,331 B, 1280×760) — cover: LAP 2/3, P6/8, 81 km/h,
  best lap shown, player + 2 rivals on the track, chequered finish
  line + PIT marker, mini-map, fuel/tyres/damage bars, rain.
- `2-garage.jpg` (163,488 B) — all 20 cars with stats and prices.
- `3-track.jpg` (67,619 B) — Pulau Terakhir (5 laps, full monsoon),
  LAP 2/5, P6/8, 4 cars on track, finish line visible.
- `4-results.jpg` (94,043 B) — results screen with real standings
  (distinct times), best lap, points earned, new feats.

All 4 are ≤256 KiB, long side 1280, short side 760.

## Local test results

- Static serve + headless Chrome: game loads and plays; page requests
  are only the page, style.css and the 10 game modules, all from
  localhost (the single 404 is the browser's automatic favicon.ico
  request, unreferenced by the game). Zero console/page errors.
- Full-race simulation (Node, all 8 cars, AI driving): 3 laps complete
  in ~460 s with a pit stop; laps ~108–137 s; damage ends 0–42 across
  the field; rivals stay close (finish within ~1 lap of the player).
- `main.ts` run twice (`MAKEFUN_OUTPUT_DIR=out` / `out2`): exit 0
  both times, outputs byte-identical (`diff -r` clean), dossier.json
  593,724 bytes (< 1.5 MiB cap).
- Limits: game/ = 11 files, 66,203 bytes (≤993 entries, ≤48 MiB);
  index.html = 493 bytes (≤1 MiB); no symlinks; no external
  references (no http/https URLs in game code); no `eval`/`Function`.
- `main.ts` never removes /output itself — it only clears the
  directory's contents. vendor/makefun-game.ts copied unchanged from
  the kit.
- Secret scan: grep for keys/tokens/private keys across the repo —
  clean (one false positive: the word "Dusk" in a car blurb).
- GitHub About gate verified: description names make.fun, homepage
  https://make.fun/c/best-racing-game-20261202-2000, topics
  makefun + racing-game + html5-game. `.makefun/owner.json` holds the
  real wallet HTknx52YetizRSXWfi64DypZMZsQLcPzUWWq7M3TtdUZ. LICENSE is
  MIT with the SPDX-License-Identifier: MIT line. README badges use
  the server's exact per-repo badge URLs.

## Structure

- `game/src/tracks.js` — 9 circuits, Catmull-Rom centreline, sharpness
- `game/src/cars.js` — 20 cars, 7 rival drivers, moods
- `game/src/feats.js` — 24 feats
- `game/src/physics.js` — car physics, surfaces, laps, collisions, pits
- `game/src/ai.js` — rival drivers (look-ahead, early braking, lanes)
- `game/src/render.js` — track, cars, rain, HUD, all menus
- `game/src/audio.js` — synthesised engine/rain/beeps (WebAudio)
- `game/src/game.js` — state machine, race flow, career, results
- `game/src/main.js` — bootstrap, input, loop, screenshot hooks
- `main.ts` — copies game/ + screenshots/ to /output, writes dossier
