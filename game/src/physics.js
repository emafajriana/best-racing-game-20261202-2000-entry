// physics.js — one car, one step. Top-down arcade model: throttle, brake,
// steering that bites harder at low speed, grip that falls with rain and
// worn tyres, and surfaces that punish you differently off the racing line.
export function makeCar(def, x, y, angle) {
  const topMs = 48 + def.top * 5.0; // ~ 53..98 m/s top speed (190..353 km/h)
  return {
    def, x, y, angle, speed: 0,
    topMs, accel: 26 + def.acc * 2.4,
    grip: 0.62 + def.grip * 0.045,
    tough: def.tough,
    fuel: 100, tyre: 100, damage: 0,
    offTrack: false, drift: 0, scrape: 0,
    lap: 1, progress: 0, lastAlong: 0, totalAlong: 0,
    checkpoints: 0, finished: false, finishTime: 0,
    lapStart: 0, lapTimes: [], bestLap: 0,
    pitTimer: 0, inPit: false, bumpCd: 0,
    lapEndsAt: Infinity, // set by the race setup from the grid position
  };
}

// Surface under a car: asphalt (on the ribbon), gravel shoulder, water.
export function surfaceAt(track, x, y) {
  const n = nearestOnTrack(track, x, y);
  const half = track.width / 2;
  if (n.dist <= half) return { kind: "asphalt", grip: 1.0, n };
  if (n.dist <= half + 46) return { kind: "gravel", grip: 0.55, n };
  return { kind: "water", grip: 0.32, n };
}
import { nearestOnTrack, pointAt } from "./tracks.js";

// Advance one car by dt seconds. Input: {up, down, left, right}.
// rain 0..1 scales grip down; weather is the monsoon, not a decoration.
export function stepCar(car, input, track, rain, dt) {
  if (car.bumpCd > 0) car.bumpCd -= dt;
  if (car.finished || car.pitTimer > 0) {
    if (car.pitTimer > 0) car.pitTimer = Math.max(0, car.pitTimer - dt);
    return;
  }
  const surf = surfaceAt(track, car.x, car.y);
  car.offTrack = surf.kind !== "asphalt";
  const wet = 1 - rain * 0.35;
  const tyreGrip = 0.55 + (car.tyre / 100) * 0.45;
  const dmgGrip = 1 - (car.damage / 100) * 0.3;
  const grip = car.grip * surf.grip * wet * tyreGrip * dmgGrip;
  // Standing water and gravel cap the top speed hard — off the road you
  // crawl, so the racing line matters.
  const surfTop = surf.kind === "asphalt" ? 1 : surf.kind === "gravel" ? 0.6 : 0.45;
  const top = car.topMs * (0.55 + 0.45 * grip) * surfTop * (car.fuel <= 0 ? 0.6 : 1);
  // Empty tank is a limp home, not a death sentence: the car crawls at
  // 15% power so it can still reach the pits (found in testing — a car
  // on zero fuel stranded mid-track ends the race for everyone near it).
  const power = car.fuel > 0 ? 1 : 0.15;
  if (input.up) car.speed += car.accel * power * dt * (1 - car.speed / (top * 1.15));
  if (input.down) car.speed -= car.accel * 1.6 * dt;
  if (!input.up) car.speed -= car.speed * 0.25 * dt; // drag
  if (car.offTrack) car.speed -= car.speed * 0.5 * dt; // scrub speed off road
  if (car.speed < 0) car.speed = Math.max(car.speed, -8);
  if (car.speed > top) car.speed = top;

  // Steering: sharper when slow, lazier when fast; drift when grip is low.
  // Steering keeps a floor off the road — a car in the gravel must still
  // be able to turn back onto the track.
  const steerRate = 2.6 * (1 - Math.min(Math.abs(car.speed) / top, 0.75)) + 0.5;
  const dir = car.speed >= 0 ? 1 : -1;
  let steer = 0;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;
  const slip = Math.abs(steer) > 0 && Math.abs(car.speed) > top * 0.55 && grip < 0.85;
  const steerGrip = 0.45 + 0.55 * grip;
  car.angle += steer * steerRate * steerGrip * dir * dt * (slip ? 1.35 : 1);
  car.drift = slip ? Math.min(1, car.drift + dt * 3) : Math.max(0, car.drift - dt * 4);

  const vx = Math.cos(car.angle) * car.speed;
  const vy = Math.sin(car.angle) * car.speed;
  car.x += vx * dt;
  car.y += vy * dt;

  // Wear: fuel burns with throttle, tyres wear with speed + drift + rain.
  // A full tank lasts ~330 s of racing, so a 3-lap race needs one pit
  // stop — fuel and tyre strategy is the point, not an accident.
  // Tyres only wear while the car is actually moving.
  if (input.up && car.fuel > 0) car.fuel = Math.max(0, car.fuel - dt * 0.30);
  if (Math.abs(car.speed) > 1) {
    car.tyre = Math.max(0, car.tyre - dt * (0.06 + Math.abs(car.speed) / top * 0.22 + car.drift * 0.7 + rain * 0.06));
  }
  if (car.offTrack && Math.abs(car.speed) > 12) {
    // Off-road damage is a steady tax (2.5/s, 4/s in standing water),
    // not a death sentence — a few seconds off costs ~10%, not the car.
    car.damage = Math.min(100, car.damage + dt * 2.5 * (surf.kind === "water" ? 1.6 : 1));
    car.scrape = Math.min(1, car.scrape + dt * 4);
  } else {
    car.scrape = Math.max(0, car.scrape - dt * 3);
  }
}
// Lap / checkpoint bookkeeping: 4 gates around the loop plus the start
// line. Progress is the car's own movement projected onto the track
// direction — never the nearest sample's jump, which invents phantom
// laps when a car cuts a hairpin (the nearest sample leaps forward).
export function updateProgress(car, track, raceTime, dt = 1 / 60) {
  if (car.px === undefined) { car.px = car.x; car.py = car.y; }
  const dx = car.x - car.px, dy = car.y - car.py;
  car.px = car.x; car.py = car.y;
  const p = pointAt(track, car.lastAlong);
  const tx = Math.cos(p.angle), ty = Math.sin(p.angle);
  let d = dx * tx + dy * ty;
  // Guard: one step cannot advance more than speed allows plus slack.
  const maxStep = Math.abs(car.speed) * dt + 20;
  if (Math.abs(d) > maxStep) d = Math.sign(d) * maxStep;
  car.totalAlong += d;
  car.progress = car.totalAlong / track.length;
  car.lastAlong = ((car.lastAlong + d) % track.length + track.length) % track.length;
  const gate = Math.floor(((car.lastAlong / track.length) * 4 + 0.5) % 4);
  if (gate !== car.checkpoints % 4 && car.progress > car.checkpoints * 0.25) {
    car.checkpoints++;
  }
  if (car.totalAlong >= car.lapEndsAt && car.checkpoints >= 3) {
    const lapTime = raceTime - car.lapStart;
    car.lapTimes.push(lapTime);
    if (!car.bestLap || lapTime < car.bestLap) car.bestLap = lapTime;
    car.lap++;
    car.lapStart = raceTime;
    car.lapEndsAt += track.length;
    car.checkpoints = 0;
    return true; // crossed the line
  }
  return false;
}

// Simple circle collision between two cars: push apart, and only a
// real hit (closing speed) costs damage or speed — cars merely running
// side by side must not grind each other to scrap every step.
export function collideCars(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = 34;
  if (d >= min || d === 0) return false;
  const nx = dx / d, ny = dy / d;
  const push = (min - d) / 2;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  const avx = Math.cos(a.angle) * a.speed, avy = Math.sin(a.angle) * a.speed;
  const bvx = Math.cos(b.angle) * b.speed, bvy = Math.sin(b.angle) * b.speed;
  const closing = Math.abs((bvx - avx) * nx + (bvy - avy) * ny);
  // Bumps are a slow tax, not a race-ender: at most 1.5 damage per hit,
  // and a car cannot take another hit for 2 seconds (a pack that rubs
  // every step would otherwise total itself in ten seconds).
  if (closing > 2 && a.bumpCd <= 0 && b.bumpCd <= 0) {
    const avg = (a.speed + b.speed) / 2;
    a.speed = avg * 0.92; b.speed = avg * 0.92;
    const hit = Math.min(1.5, closing * 0.1);
    a.damage = Math.min(100, a.damage + hit);
    b.damage = Math.min(100, b.damage + hit);
    a.bumpCd = 2.0; b.bumpCd = 2.0;
  }
  return true;
}

// Pit stop: press P near the start line. 4 seconds, full fuel + tyres,
// damage halved. Costs time — the classic trade-off.
export function tryPit(car, track) {
  const n = nearestOnTrack(track, car.x, car.y);
  const nearStart = n.along < 260 || n.along > track.length - 260;
  if (!nearStart || car.speed > 18 || car.pitTimer > 0) return false;
  car.pitTimer = 4;
  car.inPit = true;
  car.fuel = 100; car.tyre = 100;
  car.damage = Math.max(0, car.damage - 50);
  car.speed = 0;
  return true;
}
