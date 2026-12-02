// game.js — the state machine: title, track select, garage, feats,
// countdown, racing, results. Owns the career (points, owned cars,
// best laps, stats, unlocked feats) and the race simulation step.
import { TRACKS, buildTrack, pointAt, nearestOnTrack } from "./tracks.js";
import { CARS, RIVALS, carById, reactToEvent } from "./cars.js";
import { FEATS, checkFeats } from "./feats.js";
import { makeCar, stepCar, updateProgress, collideCars, tryPit } from "./physics.js";
import { makeRival, aiInput } from "./ai.js";

export const SAVE_KEY = "monsoon-gp-save-v1";

export function loadCareer() {
  const fresh = {
    points: 600, carId: "kancil", owned: new Set(["kancil"]),
    bestLaps: {}, unlocked: new Set(),
    stats: { wins: 0, races: 0, podiums: 0, lapsDone: 0, topSpeedKmh: 0,
      driftSeconds: 0, rainWins: 0, cleanWins: 0, pits: 0, noPitWins: 0,
      overtakes: 0, lastToFirst: 0, photoFinishes: 0, bestLap: 0,
      survivorFinishes: 0, beatDewi: 0, winStreak: 0,
      tracksRaced: new Set(), tracksWon: new Set(), carsDriven: new Set(["kancil"]) },
  };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return fresh;
    const s = JSON.parse(raw);
    fresh.points = s.points ?? fresh.points;
    fresh.carId = s.carId ?? fresh.carId;
    fresh.owned = new Set(s.owned || ["kancil"]);
    fresh.bestLaps = s.bestLaps || {};
    fresh.unlocked = new Set(s.unlocked || []);
    Object.assign(fresh.stats, s.stats || {});
    fresh.stats.tracksRaced = new Set(s.stats?.tracksRaced || []);
    fresh.stats.tracksWon = new Set(s.stats?.tracksWon || []);
    fresh.stats.carsDriven = new Set(s.stats?.carsDriven || ["kancil"]);
    return fresh;
  } catch (e) { return fresh; }
}

export function saveCareer(career) {
  try {
    const s = { ...career, owned: [...career.owned], unlocked: [...career.unlocked],
      stats: { ...career.stats, tracksRaced: [...career.stats.tracksRaced],
        tracksWon: [...career.stats.tracksWon], carsDriven: [...career.stats.carsDriven] } };
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch (e) { /* storage unavailable: career just lives for the session */ }
}
export function createGame() {
  const G = {
    screen: "title", // title | tracks | garage | feats | countdown | race | results
    career: loadCareer(),
    tracks: TRACKS.map(buildTrack),
    carsList: CARS,
    featsList: FEATS,
    selTrack: 0,
    track: null, player: null, rivals: [], cars: [],
    raceTime: 0, countdown: 3, phase: "title",
    position: 8, message: "", messageTimer: 0,
    results: null, time: 0, drops: [],
    startedLast: false,
  };
  for (let i = 0; i < 220; i++) G.drops.push({ x: Math.random() * 1280, y: Math.random() * 720 });
  return G;
}

export function startRace(G, trackIndex) {
  const track = G.tracks[trackIndex];
  G.track = track;
  G.selTrack = trackIndex;
  const carDef = carById(G.career.carId);
  G.career.stats.carsDriven.add(carDef.id);
  G.career.stats.tracksRaced.add(track.id);
  // Grid: player starts 8th (last), rivals ahead in two columns.
  const grid = [];
  for (let i = 0; i < 8; i++) {
    const along = track.length - 60 - Math.floor(i / 2) * 70;
    const lateral = (i % 2 === 0 ? -1 : 1) * 26;
    grid.push({ along, lateral });
  }
  const p0 = pointAt(track, grid[7].along);
  const player = makeCar(carDef,
    p0.x + Math.cos(p0.angle + Math.PI / 2) * grid[7].lateral,
    p0.y + Math.sin(p0.angle + Math.PI / 2) * grid[7].lateral, p0.angle);
  player.lastAlong = grid[7].along;
  player.totalAlong = 0;
  // Lap 1 ends one full loop after the start line, which the grid sits
  // just before: (distance to the line) + one lap.
  player.lapEndsAt = (track.length - grid[7].along) + track.length;
  player.lapStart = 0;
  G.player = player;
  G.startedLast = true;
  G.rivals = RIVALS.map((r, i) => {
    const rc = makeCar(carById(r.car), 0, 0, 0);
    return makeRival(r, rc, grid[i].along, grid[i].lateral, track);
  });
  G.cars = [player, ...G.rivals.map((r) => r.car)];
  G.raceTime = 0; G.countdown = 3.2; G.phase = "countdown";
  G.screen = "countdown"; G.position = 8;
  G.message = ""; G.results = null; G.pitsThisRace = 0;
}
// One simulation step (dt seconds) while racing.
export function stepRace(G, input, dt) {
  G.time += dt;
  if (G.phase === "countdown") {
    G.countdown -= dt;
    if (G.countdown <= 0) { G.phase = "race"; G.screen = "race"; G.raceTime = 0; }
    return;
  }
  if (G.phase !== "race") return;
  G.raceTime += dt;
  if (G.messageTimer > 0) { G.messageTimer -= dt; if (G.messageTimer <= 0) G.message = ""; }
  const track = G.track, rain = track.rain;
  const prevPos = G.position;
  stepCar(G.player, input, track, rain, dt);
  if (updateProgress(G.player, track, G.raceTime, dt)) {
    G.career.stats.lapsDone++;
    showMessage(G, "LAP " + G.player.lap + "  •  " + fmtLap(G.player.lapTimes[G.player.lapTimes.length - 1]));
  }
  if (G.player.drift > 0.25) G.career.stats.driftSeconds += dt;
  const kmh = Math.abs(G.player.speed) * 3.6;
  if (kmh > G.career.stats.topSpeedKmh) G.career.stats.topSpeedKmh = kmh;
  for (const r of G.rivals) {
    const inp = maybePit(G, r.car, aiInput(r, track, rain, dt, G.raceTime));
    stepCar(r.car, inp, track, rain, dt);
    updateProgress(r.car, track, G.raceTime, dt);
  }
  // Collisions: player vs each rival.
  for (const r of G.rivals) {
    if (collideCars(G.player, r.car)) {
      reactToEvent(r, "bumped");
      showMessage(G, r.def.name + " is furious!");
    }
  }
  for (let i = 0; i < G.rivals.length; i++) {
    for (let j = i + 1; j < G.rivals.length; j++) collideCars(G.rivals[i].car, G.rivals[j].car);
  }
  // Position = rank by (lap, total progress).
  const rank = [...G.cars].sort((a, b) =>
    (b.lap - a.lap) || (b.totalAlong - a.totalAlong));
  G.position = rank.indexOf(G.player) + 1;
  if (G.position < prevPos) {
    G.career.stats.overtakes += prevPos - G.position;
    const ahead = rank[G.position - 2];
    const rival = G.rivals.find((r) => r.car === ahead);
    if (rival) reactToEvent(rival, "overtaken");
  }
  // Rival moods: leader shows off, spinner goes nervous.
  for (const r of G.rivals) {
    if (r.car === rank[0]) reactToEvent(r, "led");
    if (r.car.damage > 60 && r.mood !== "nervous") reactToEvent(r, "spun");
  }
  if (G.player.pitTimer > 0 && G.player.inPit) {
    G.player.inPit = false;
    G.career.stats.pits++;
    G.pitsThisRace++;
    showMessage(G, "Pit done — fresh tyres, full tank!");
  }
  if (G.player.lap > track.laps && !G.player.finished) {
    G.player.finished = true;
    G.player.finishTime = G.raceTime;
    finishRace(G);
  }
  // Rivals finish on their own clock once the player is done.
  if (G.phase === "race" && G.player.finished) {
    for (const r of G.rivals) {
      if (!r.car.finished && r.car.lap > track.laps) {
        r.car.finished = true;
        r.car.finishTime = G.raceTime + 2 + Math.random() * 6;
      }
    }
  }
}

// Pit strategy for AI cars (and the screenshot ghost): when fuel or
// tyres run low, slow for the pit entry near the start line and pit.
// A pit costs ~4 seconds but refills everything — the race's key call.
// The throttle is only cut inside the pit-entry window itself: cutting
// it anywhere in the wider "near the line" zone strands a car that can
// never reach the entry (a deadlock found in testing).
export function maybePit(G, car, input) {
  if (car.pitTimer > 0 || car.finished) return input;
  if (car.fuel >= 35 && car.tyre >= 30) return input;
  const n = nearestOnTrack(G.track, car.x, car.y);
  const inWindow = n.along < 260 || n.along > G.track.length - 260;
  if (!inWindow) return input;
  input.up = false;
  input.down = car.speed > 12;
  input.left = false; input.right = false;
  tryPit(car, G.track);
  return input;
}

function fmtLap(t) {
  if (!t) return "";
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ":" + (s < 10 ? "0" : "") + s.toFixed(2);
}

export function showMessage(G, text) {
  G.message = text; G.messageTimer = 2.5;
}
// Finish: standings, points, career stats, feat checks, save.
export function finishRace(G) {
  const track = G.track;
  const st = G.career.stats;
  st.races++;
  const estTime = (c) => {
    if (c.finished) return c.finishTime;
    // A car that already crossed the line for its final lap finished at
    // the end of its last recorded lap, even if the flag never caught it
    // (the fallback force-finish in the screenshot path skips that step).
    if (c.lap > track.laps) return c.lapTimes.reduce((a, b) => a + b, 0);
    const remaining = (c.lapEndsAt - c.totalAlong) + track.length * (track.laps - c.lap);
    return G.player.finishTime + Math.max(0, remaining) / Math.max(5, Math.abs(c.speed));
  };
  const ordered = [...G.cars].sort((a, b) => estTime(a) - estTime(b));
  const pos = ordered.indexOf(G.player) + 1;
  const dewi = G.rivals.find((r) => r.def.name === "Dewi Kilat");
  const dewiPos = ordered.indexOf(dewi.car) + 1;
  if (pos < dewiPos) st.beatDewi++;
  if (pos === 1) {
    st.wins++; st.winStreak++;
    st.tracksWon.add(track.id);
    if (track.rain >= 0.9) st.rainWins++;
    if (G.player.damage < 5) st.cleanWins++;
    if (G.pitsThisRace === 0 && track.laps >= 4) st.noPitWins++;
    if (G.startedLast) st.lastToFirst++;
    if (ordered.length > 1) {
      const gap = estTime(ordered[1]) - G.player.finishTime;
      if (gap > 0 && gap < 0.5) st.photoFinishes++;
    }
  } else {
    st.winStreak = 0;
  }
  if (pos <= 3) st.podiums++;
  if (G.player.damage >= 90) st.survivorFinishes++;
  if (G.player.bestLap > 0 && (!st.bestLap || G.player.bestLap < st.bestLap)) st.bestLap = G.player.bestLap;
  const prevBest = G.career.bestLaps[track.id];
  if (G.player.bestLap > 0 && (!prevBest || G.player.bestLap < prevBest)) {
    G.career.bestLaps[track.id] = G.player.bestLap;
  }
  const pointsEarned = pos === 1 ? 500 : pos === 2 ? 300 : pos === 3 ? 200 : 100;
  G.career.points += pointsEarned;
  const standings = ordered.map((c) => {
    const rival = G.rivals.find((r) => r.car === c);
    return {
      name: rival ? rival.def.name : "YOU",
      carName: c.def.name,
      time: estTime(c),
      isPlayer: c === G.player,
    };
  });
  const newFeats = checkFeats(st, G.career.unlocked);
  G.results = { pos, totalTime: G.player.finishTime, standings, pointsEarned, newFeats };
  G.phase = "results";
  G.screen = "results";
  saveCareer(G.career);
}

export function buyOrSelectCar(G, carId) {
  const car = carById(carId);
  if (G.career.owned.has(carId)) { G.career.carId = carId; }
  else if (G.career.points >= car.price) {
    G.career.points -= car.price;
    G.career.owned.add(carId);
    G.career.carId = carId;
  }
  saveCareer(G.career);
}
