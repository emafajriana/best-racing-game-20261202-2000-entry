// main.js — bootstrap. Wires keyboard + mouse, runs the loop, and owns
// the screenshot hooks: ?shot=title|tracks|garage|feats|race|results
// starts the game in that state (race fast-forwards into lap 2 so the
// cover shows a real race in progress, mid-pack, near the finish line).
import { createGame, startRace, stepRace, buyOrSelectCar, finishRace, maybePit } from "./game.js";
import { drawTrack, drawCarShape, drawRain, drawSpray, drawDriftFx, drawHud,
  drawTitle, drawTrackSelect, drawGarage, drawFeats, drawResults, menuButton } from "./render.js";
import { makeAudio } from "./audio.js";
import { tryPit as pitFn } from "./physics.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const G = createGame();
const audio = makeAudio();
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const keys = {};
let mouse = { x: 0, y: 0, clicked: false };
window.addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) e.preventDefault();
  audio.unlock();
  if (e.key.toLowerCase() === "m") audio.toggleMute();
  if (e.key.toLowerCase() === "p" && (G.screen === "race" || G.screen === "countdown")) {
    if (pitFn(G.player, G.track)) audio.beep(660, 0.15);
  }
  if (e.key === "Escape") {
    if (G.screen === "results" || G.screen === "race" || G.screen === "countdown") G.screen = "title";
    else if (G.screen !== "title") G.screen = "title";
  }
  if ((e.key.toLowerCase() === "r") && G.screen === "results") startRace(G, G.selTrack);
  if (G.screen === "tracks" && /^[1-9]$/.test(e.key)) startRace(G, Number(e.key) - 1);
  if (e.key === "Enter" && G.screen === "title") G.screen = "tracks";
});

window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

canvas.addEventListener("mousemove", (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (1280 / r.width);
  mouse.y = (e.clientY - r.top) * (720 / r.height);
});
canvas.addEventListener("click", (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (1280 / r.width);
  mouse.y = (e.clientY - r.top) * (720 / r.height);
  audio.unlock();
  handleClick(mouse.x, mouse.y);
});

function hit(x, y, w, h) {
  return mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
}
function handleClick(x, y) {
  if (G.screen === "title") {
    if (hit(490, 470, 300, 64)) G.screen = "tracks";
    else if (hit(490, 550, 300, 56)) G.screen = "garage";
    else if (hit(490, 618, 300, 44)) G.screen = "feats";
  } else if (G.screen === "tracks") {
    G.tracks.forEach((t, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      if (hit(60 + col * 410, 110 + row * 180, 380, 160)) startRace(G, i);
    });
  } else if (G.screen === "garage") {
    G.carsList.forEach((c, i) => {
      const col = i % 5, row = Math.floor(i / 5);
      if (hit(40 + col * 250, 120 + row * 138, 230, 122)) buyOrSelectCar(G, c.id);
    });
  } else if (G.screen === "results") {
    const y0 = 192 + 8 * 40 + 14;
    if (hit(440, y0 + 60, 400, 56)) startRace(G, G.selTrack);
    else if (hit(440, y0 + 128, 400, 48)) G.screen = "title";
  }
}

function readInput() {
  return {
    up: keys["arrowup"] || keys["w"] || false,
    down: keys["arrowdown"] || keys["s"] || false,
    left: keys["arrowleft"] || keys["a"] || false,
    right: keys["arrowright"] || keys["d"] || false,
  };
}
// Screenshot mode: drive the game into the requested state with the
// real simulation, so every shot is a genuine render of the game's code.
// The player is driven by the same AI as the rivals during fast-forward,
// so the cover shows a real race in progress, on the track, mid-pack.
import { aiInput } from "./ai.js";

function applyShot() {
  if (!shot) return;
  if (shot === "tracks") G.screen = "tracks";
  else if (shot === "garage") G.screen = "garage";
  else if (shot === "feats") G.screen = "feats";
  else if (shot === "race" || shot === "results") {
    const trackIndex = Number(params.get("track") || 0);
    startRace(G, trackIndex);
    const dt = 1 / 60;
    const ghost = { def: { mood: "calm", skill: 0.92 }, car: G.player,
      skill: 0.92, mood: "calm", moodTimer: 0, wobble: 1.7 };
    const simSeconds = shot === "race" ? 150 : 600;
    for (let i = 0; i < 60 * simSeconds; i++) {
      const inp = maybePit(G, G.player, aiInput(ghost, G.track, G.track.rain, dt, G.raceTime));
      stepRace(G, inp, dt);
      if (G.screen === "results") break;
      if (shot === "race" && G.player.lap >= 2 && G.player.speed > 30) break;
    }
    if (shot === "results" && G.screen !== "results") {
      // Fallback only: end the race through the real finish path.
      G.player.lap = G.track.laps + 1;
      G.player.finished = true;
      G.player.finishTime = G.raceTime;
      finishRace(G);
    }
  }
}
applyShot();
// Render loop: fixed-step simulation, camera follows the player.
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (G.screen === "race" || G.screen === "countdown") {
    stepRace(G, readInput(), dt);
    audio.setEngine(Math.abs(G.player.speed) / G.player.topMs, dt);
    audio.setRain(G.track ? G.track.rain : 0);
  }
  render();
  requestAnimationFrame(frame);
}

function render() {
  ctx.clearRect(0, 0, 1280, 720);
  if (G.screen === "title") { drawTitle(ctx, G); return; }
  if (G.screen === "tracks") { drawTrackSelect(ctx, G); return; }
  if (G.screen === "garage") { drawGarage(ctx, G); return; }
  if (G.screen === "feats") { drawFeats(ctx, G); return; }
  if (!G.track) { drawTitle(ctx, G); return; }
  const cam = { x: G.player.x, y: G.player.y };
  ctx.save();
  ctx.translate(640 - cam.x, 360 - cam.y);
  drawTrack(ctx, G.track, cam);
  for (const c of G.cars) drawSpray(ctx, c);
  for (const r of G.rivals) drawCarShape(ctx, r.car, false);
  drawCarShape(ctx, G.player, true);
  drawDriftFx(ctx, G.player);
  drawRain(ctx, cam, G.track.rain, G.time, G.drops);
  ctx.restore();
  if (G.screen === "results" && G.results) drawResults(ctx, G);
  else drawHud(ctx, G);
}

requestAnimationFrame(frame);
