// render.js — draws everything: the circuit, the cars, the rain, the HUD
// and every menu screen. Top-down camera follows the player car; the
// interface stays at the edges, off the road.
export function drawCarShape(ctx, car, isPlayer) {
  const body = car.def.body;
  const len = body === "van" ? 46 : body === "pickup" ? 44 : body === "open" ? 40 : 38;
  const wid = body === "van" ? 24 : body === "open" ? 18 : 20;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(-len / 2 + 3, -wid / 2 + 4, len, wid);
  ctx.fillStyle = car.def.color;
  ctx.beginPath();
  ctx.roundRect(-len / 2, -wid / 2, len, wid, 6);
  ctx.fill();
  ctx.fillStyle = "rgba(10,20,25,0.85)";
  if (body === "van" || body === "pickup") {
    ctx.fillRect(-len / 2 + 6, -wid / 2 + 4, len * 0.32, wid - 8);
    ctx.fillRect(len * 0.1, -wid / 2 + 4, len * 0.3, wid - 8);
  } else if (body === "open") {
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, 6.29); ctx.fill();
    ctx.fillStyle = car.def.color;
    ctx.fillRect(-len / 2, -wid / 2 - 3, 8, 4);
    ctx.fillRect(-len / 2, wid / 2 - 1, 8, 4);
    ctx.fillRect(len / 2 - 8, -wid / 2 - 3, 8, 4);
    ctx.fillRect(len / 2 - 8, wid / 2 - 1, 8, 4);
  } else {
    ctx.fillRect(-4, -wid / 2 + 3, len * 0.42, wid - 6);
  }
  ctx.fillStyle = "#fff";
  ctx.fillRect(len / 2 - 4, -wid / 2 + 2, 3, wid - 4);
  if (isPlayer) {
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-len / 2 - 4, -wid / 2 - 4, len + 8, wid + 8, 8); ctx.stroke();
  }
  ctx.restore();
}
// Draw the circuit: ground, runoff, asphalt ribbon with edge lines,
// centre dashes, corner braking markers, and the chequered start line.
export function drawTrack(ctx, track, cam) {
  const pts = track.pts;
  const view = { x: cam.x - 700, y: cam.y - 420, w: 1400, h: 840 };
  ctx.fillStyle = track.ground;
  ctx.fillRect(view.x, view.y, view.w, view.h);
  // Scattered ground texture: puddles and palms, deterministic per track.
  ctx.save();
  let seed = track.id.length * 7919 + 13;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 46; i++) {
    const x = view.x + rnd() * view.w, y = view.y + rnd() * view.h;
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.07)";
    ctx.beginPath(); ctx.ellipse(x, y, 10 + rnd() * 26, 6 + rnd() * 14, rnd() * 3, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  };
  // Gravel shoulder, then asphalt, then edge lines.
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  path(); ctx.strokeStyle = "#3a3a32"; ctx.lineWidth = track.width + 34; ctx.stroke();
  path(); ctx.strokeStyle = "#2e3438"; ctx.lineWidth = track.width; ctx.stroke();
  path(); ctx.strokeStyle = "#d8d8d8"; ctx.lineWidth = 3;
  ctx.setLineDash([26, 30]); ctx.stroke(); ctx.setLineDash([]);
  path(); ctx.strokeStyle = track.accent; ctx.lineWidth = 2;
  ctx.globalAlpha = 0.55; ctx.stroke(); ctx.globalAlpha = 1;
  // Start / finish line: chequered band across the ribbon at sample 0.
  const p0 = pts[0], p1 = pts[1];
  const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
  const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
  const half = track.width / 2;
  for (let r = -2; r < 2; r++) {
    for (let c = 0; c < 8; c++) {
      const along = r * 7;
      const lat = -half + c * (track.width / 8);
      ctx.fillStyle = (r + c) % 2 === 0 ? "#f5f5f5" : "#111111";
      ctx.fillRect(p0[0] + Math.cos(ang) * along + nx * lat - 3,
        p0[1] + Math.sin(ang) * along + ny * lat - 3, 7, track.width / 8 + 1);
    }
  }
  // Pit lane marker near the start line.
  ctx.fillStyle = track.accent;
  ctx.font = "bold 26px Trebuchet MS, sans-serif";
  ctx.fillText("PIT  •  press P near the line", p0[0] + nx * (half + 26), p0[1] + ny * (half + 26));
}
// Rain streaks + spray behind fast cars. Rain intensity comes from the
// circuit; the streaks move with the wind, not with the camera.
export function drawRain(ctx, cam, rain, time, drops) {
  if (rain <= 0.02) return;
  ctx.save();
  ctx.strokeStyle = "rgba(190,220,255,0.35)";
  ctx.lineWidth = 1.2;
  const n = Math.floor(rain * 160);
  for (let i = 0; i < n; i++) {
    const d = drops[i % drops.length];
    const x = cam.x - 640 + ((d.x + time * 340) % 1280);
    const y = cam.y - 360 + ((d.y + time * 620) % 720);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke();
  }
  ctx.restore();
}

export function drawSpray(ctx, car) {
  if (Math.abs(car.speed) < 18) return;
  ctx.save();
  ctx.fillStyle = "rgba(200,220,235,0.25)";
  for (let i = 0; i < 5; i++) {
    const a = car.angle + Math.PI + (Math.random() - 0.5) * 0.9;
    const r = 14 + Math.random() * 26;
    ctx.beginPath();
    ctx.arc(car.x + Math.cos(a) * r, car.y + Math.sin(a) * r, 2 + Math.random() * 3, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();
}

// Drift smoke + scrape sparks behind the player's car.
export function drawDriftFx(ctx, car) {
  if (car.drift > 0.25) {
    ctx.save();
    ctx.fillStyle = "rgba(230,230,230,0.4)";
    ctx.beginPath();
    ctx.arc(car.x - Math.cos(car.angle) * 20, car.y - Math.sin(car.angle) * 20,
      6 + car.drift * 10, 0, 6.29);
    ctx.fill();
    ctx.restore();
  }
  if (car.scrape > 0.3) {
    ctx.save();
    ctx.fillStyle = "#ffd54f";
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(car.x + (Math.random() - 0.5) * 30, car.y + (Math.random() - 0.5) * 30, 3, 3);
    }
    ctx.restore();
  }
}
// HUD: lap counter, speed, position, race timer, fuel / tyre / damage,
// mini-map, start lights, and race messages. Kept at the screen edges.
export function fmtTime(t) {
  if (!t || !isFinite(t)) return "--:--.---";
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ":" + (s < 10 ? "0" : "") + s.toFixed(3);
}

export function drawHud(ctx, G) {
  const W = 1280, H = 720;
  ctx.save();
  ctx.textBaseline = "top";
  // Top-left: lap counter + position + track name.
  ctx.fillStyle = "rgba(5,12,10,0.72)";
  ctx.fillRect(14, 14, 300, 96);
  ctx.fillStyle = "#fff"; ctx.font = "bold 30px Trebuchet MS, sans-serif";
  ctx.fillText("LAP " + Math.min(G.player.lap, G.track.laps) + "/" + G.track.laps, 28, 24);
  ctx.font = "bold 22px Trebuchet MS, sans-serif";
  ctx.fillStyle = G.track.accent;
  ctx.fillText("P" + G.position + " / 8", 190, 30);
  ctx.fillStyle = "#cfe8dd"; ctx.font = "16px Trebuchet MS, sans-serif";
  ctx.fillText(G.track.name + "  •  " + G.track.island, 28, 62);
  ctx.fillText("Time " + fmtTime(G.raceTime) + "   Best " + fmtTime(G.player.bestLap), 28, 84);
  // Top-right: speed readout, big and legible.
  const kmh = Math.round(Math.abs(G.player.speed) * 3.6);
  ctx.fillStyle = "rgba(5,12,10,0.72)";
  ctx.fillRect(W - 214, 14, 200, 96);
  ctx.fillStyle = "#fff"; ctx.font = "bold 52px Trebuchet MS, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(String(kmh), W - 66, 26);
  ctx.font = "bold 18px Trebuchet MS, sans-serif"; ctx.fillStyle = "#9fd8c2";
  ctx.fillText("km/h", W - 28, 44);
  ctx.textAlign = "left";
  // Bottom-left: fuel, tyres, damage bars.
  bar(ctx, 28, H - 96, "FUEL", G.player.fuel, "#4fc3f7");
  bar(ctx, 28, H - 66, "TYRES", G.player.tyre, "#ffd54f");
  bar(ctx, 28, H - 36, "DAMAGE", 100 - G.player.damage, G.player.damage > 70 ? "#ef5350" : "#8fd14f");
  // Bottom-right: mini-map.
  drawMinimap(ctx, G, W - 224, H - 164, 210, 150);
  // Start lights.
  if (G.phase === "countdown") {
    const lit = 3 - Math.floor(G.countdown);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < lit ? "#e53935" : "#3a3a3a";
      ctx.beginPath(); ctx.arc(W / 2 - 60 + i * 60, 130, 26, 0, 6.29); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.fillStyle = "#fff"; ctx.font = "bold 30px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(G.countdown > 0 ? "GET READY" : "GO!", W / 2, 180);
    ctx.textAlign = "left";
  }
  if (G.message) {
    ctx.fillStyle = "#fff"; ctx.font = "bold 26px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(G.message, W / 2, H - 130);
    ctx.textAlign = "left";
  }
  if (G.player.pitTimer > 0) {
    ctx.fillStyle = "#ffd54f"; ctx.font = "bold 30px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PIT STOP — " + G.player.pitTimer.toFixed(1) + "s", W / 2, H - 170);
    ctx.textAlign = "left";
  }
  ctx.restore();
}

function bar(ctx, x, y, label, pct, color) {
  ctx.fillStyle = "rgba(5,12,10,0.72)";
  ctx.fillRect(x - 8, y - 4, 220, 22);
  ctx.fillStyle = "#cfe8dd"; ctx.font = "bold 13px Trebuchet MS, sans-serif";
  ctx.fillText(label, x, y);
  ctx.fillStyle = "#223";
  ctx.fillRect(x + 74, y + 1, 130, 12);
  ctx.fillStyle = color;
  ctx.fillRect(x + 74, y + 1, 130 * Math.max(0, Math.min(1, pct / 100)), 12);
}
function drawMinimap(ctx, G, x, y, w, h) {
  ctx.fillStyle = "rgba(5,12,10,0.72)";
  ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
  const pts = G.track.pts;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of pts) {
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
    minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
  }
  const sx = w / (maxX - minX), sy = h / (maxY - minY);
  const s = Math.min(sx, sy) * 0.94;
  const ox = x + (w - (maxX - minX) * s) / 2, oy = y + (h - (maxY - minY) * s) / 2;
  const map = (px, py) => [ox + (px - minX) * s, oy + (py - minY) * s];
  ctx.strokeStyle = "#8fa89c"; ctx.lineWidth = 5; ctx.lineJoin = "round";
  ctx.beginPath();
  let m0 = map(pts[0][0], pts[0][1]); ctx.moveTo(m0[0], m0[1]);
  for (let i = 1; i < pts.length; i++) { const m = map(pts[i][0], pts[i][1]); ctx.lineTo(m[0], m[1]); }
  ctx.closePath(); ctx.stroke();
  for (const c of G.cars) {
    const m = map(c.x, c.y);
    ctx.fillStyle = c === G.player ? "#ffffff" : c.def.color;
    ctx.beginPath(); ctx.arc(m[0], m[1], c === G.player ? 5 : 3.5, 0, 6.29); ctx.fill();
  }
}
// Menu screens. All mouse-clickable; every button is a {x,y,w,h,action}
// rect the game loop hit-tests, so the menus work with keyboard too.
export function drawTitle(ctx, G) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, "#0a1f1a"); grad.addColorStop(1, "#06120f");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = "#ffb347"; ctx.font = "bold 26px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("NIGHT STREET CIRCUITS  •  TROPICAL ARCHIPELAGO  •  MONSOON SEASON", 640, 90);
  ctx.fillStyle = "#fff"; ctx.font = "bold 84px Trebuchet MS, sans-serif";
  ctx.fillText("MONSOON", 640, 200);
  ctx.fillStyle = "#4fc3f7"; ctx.font = "bold 84px Trebuchet MS, sans-serif";
  ctx.fillText("GRAND PRIX", 640, 290);
  ctx.fillStyle = "#cfe8dd"; ctx.font = "bold 30px Trebuchet MS, sans-serif";
  ctx.fillText("9 circuits  •  20 cars  •  24 feats  •  fuel, tyres, damage & pit stops", 640, 350);
  ctx.font = "20px Trebuchet MS, sans-serif";
  ctx.fillText("Arrows / WASD to drive  •  P pit stop  •  M mute  •  Esc menu", 640, 392);
  ctx.fillStyle = "#8fd14f";
  ctx.fillText("Career points: " + G.career.points + "   •   Feats unlocked: " +
    G.career.unlocked.size + "/24   •   Wins: " + G.career.stats.wins, 640, 428);
  menuButton(ctx, 490, 470, 300, 64, "RACE  →", "#ffb347");
  menuButton(ctx, 490, 550, 300, 56, "GARAGE — 20 CARS", "#1e88e5");
  menuButton(ctx, 490, 618, 300, 44, "FEATS — 24 TO EARN", "#5c6bc0");
  ctx.textAlign = "left";
  ctx.restore();
}

export function menuButton(ctx, x, y, w, h, label, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.fillStyle = "#0a1210"; ctx.font = "bold 24px Trebuchet MS, sans-serif";
  ctx.textAlign = "center"; ctx.fillText(label, x + w / 2, y + h / 2 + 8);
  ctx.textAlign = "left";
}
export function drawTrackSelect(ctx, G) {
  ctx.save();
  ctx.fillStyle = "#0a1f1a"; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = "#fff"; ctx.font = "bold 44px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CHOOSE YOUR CIRCUIT — 9 TRACKS", 640, 70);
  ctx.textAlign = "left";
  G.tracks.forEach((t, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 60 + col * 410, y = 110 + row * 180;
    const sel = G.selTrack === i;
    ctx.fillStyle = sel ? t.accent : "#12261f";
    ctx.beginPath(); ctx.roundRect(x, y, 380, 160, 12); ctx.fill();
    ctx.fillStyle = sel ? "#0a1210" : "#fff";
    ctx.font = "bold 24px Trebuchet MS, sans-serif";
    ctx.fillText((i + 1) + ". " + t.name, x + 16, y + 34);
    ctx.font = "17px Trebuchet MS, sans-serif";
    ctx.fillText(t.island + "  •  " + t.laps + " laps  •  rain " +
      Math.round(t.rain * 100) + "%", x + 16, y + 66);
    ctx.font = "15px Trebuchet MS, sans-serif";
    wrapText(ctx, t.blurb, x + 16, y + 92, 348, 20);
    const best = G.career.bestLaps[t.id];
    ctx.font = "bold 15px Trebuchet MS, sans-serif";
    ctx.fillText(best ? "Best lap " + fmtTime(best) : "No lap set yet", x + 16, y + 138);
  });
  ctx.fillStyle = "#9fd8c2"; ctx.font = "18px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Click a circuit, or press 1–9.  Esc goes back.", 640, 690);
  ctx.textAlign = "left";
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(" ");
  let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW) { ctx.fillText(line, x, yy); line = ""; yy += lh; }
    line += w + " ";
  }
  ctx.fillText(line, x, yy);
}
export function drawGarage(ctx, G) {
  ctx.save();
  ctx.fillStyle = "#0a1f1a"; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = "#fff"; ctx.font = "bold 44px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("GARAGE — 20 CARS", 640, 64);
  ctx.font = "20px Trebuchet MS, sans-serif"; ctx.fillStyle = "#9fd8c2";
  ctx.fillText("Career points: " + G.career.points + "  •  click a car to buy / select it", 640, 96);
  ctx.textAlign = "left";
  G.carsList.forEach((c, i) => {
    const col = i % 5, row = Math.floor(i / 5);
    const x = 40 + col * 250, y = 120 + row * 138;
    const owned = G.career.owned.has(c.id);
    const sel = G.career.carId === c.id;
    ctx.fillStyle = sel ? c.color : "#12261f";
    ctx.beginPath(); ctx.roundRect(x, y, 230, 122, 10); ctx.fill();
    ctx.fillStyle = sel ? "#0a1210" : "#fff";
    ctx.font = "bold 19px Trebuchet MS, sans-serif";
    ctx.fillText(c.name, x + 12, y + 28);
    ctx.font = "15px Trebuchet MS, sans-serif";
    ctx.fillText("SPD " + c.top + "  ACC " + c.acc + "  GRP " + c.grip + "  ARM " + c.tough, x + 12, y + 54);
    wrapText(ctx, c.blurb, x + 12, y + 78, 206, 17);
    ctx.font = "bold 15px Trebuchet MS, sans-serif";
    ctx.fillText(owned ? (sel ? "SELECTED" : "OWNED") : c.price + " pts", x + 12, y + 114);
  });
  ctx.fillStyle = "#9fd8c2"; ctx.font = "18px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Win races to earn points. Esc goes back.", 640, 690);
  ctx.textAlign = "left";
  ctx.restore();
}

export function drawFeats(ctx, G) {
  ctx.save();
  ctx.fillStyle = "#0a1f1a"; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = "#fff"; ctx.font = "bold 44px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FEATS — " + G.career.unlocked.size + " / 24 UNLOCKED", 640, 64);
  ctx.textAlign = "left";
  G.featsList.forEach((f, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 60 + col * 410, y = 100 + row * 72;
    const got = G.career.unlocked.has(f.id);
    ctx.fillStyle = got ? "#1d4d33" : "#12261f";
    ctx.beginPath(); ctx.roundRect(x, y, 380, 60, 8); ctx.fill();
    ctx.fillStyle = got ? "#8fd14f" : "#7fa89a";
    ctx.font = "bold 18px Trebuchet MS, sans-serif";
    ctx.fillText((got ? "★ " : "☆ ") + f.name, x + 12, y + 24);
    ctx.fillStyle = got ? "#cfe8dd" : "#5f7a6e";
    ctx.font = "14px Trebuchet MS, sans-serif";
    ctx.fillText(f.text, x + 12, y + 46);
  });
  ctx.fillStyle = "#9fd8c2"; ctx.font = "18px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Esc goes back.", 640, 700);
  ctx.textAlign = "left";
  ctx.restore();
}
export function drawResults(ctx, G) {
  ctx.save();
  ctx.fillStyle = "rgba(4,10,8,0.88)"; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = "#fff"; ctx.font = "bold 52px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(G.results.pos === 1 ? "🏆  YOU WIN!" : "RACE OVER — P" + G.results.pos, 640, 110);
  ctx.font = "24px Trebuchet MS, sans-serif"; ctx.fillStyle = "#cfe8dd";
  ctx.fillText(G.track.name + "  •  " + G.track.laps + " laps  •  " +
    fmtTime(G.results.totalTime), 640, 152);
  ctx.textAlign = "left";
  G.results.standings.forEach((s, i) => {
    const y = 192 + i * 40;
    const isPlayer = s.isPlayer;
    ctx.fillStyle = isPlayer ? "#ffb347" : "#12261f";
    ctx.beginPath(); ctx.roundRect(340, y, 600, 36, 8); ctx.fill();
    ctx.fillStyle = isPlayer ? "#0a1210" : "#fff";
    ctx.font = "bold 20px Trebuchet MS, sans-serif";
    ctx.fillText((i + 1) + ".  " + s.name + "  —  " + s.carName, 360, y + 25);
    ctx.textAlign = "right";
    ctx.fillText(s.time ? fmtTime(s.time) : "DNF", 920, y + 25);
    ctx.textAlign = "left";
  });
  let y = 192 + 8 * 40 + 14;
  ctx.fillStyle = "#8fd14f"; ctx.font = "bold 22px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Best lap " + fmtTime(G.player.bestLap) +
    "   •   Points earned +" + G.results.pointsEarned, 640, y);
  if (G.results.newFeats.length) {
    ctx.fillStyle = "#ffd54f";
    ctx.fillText("New feats: " + G.results.newFeats.map((f) => f.name).join(", "), 640, y + 34);
  }
  menuButton(ctx, 440, y + 60, 400, 56, "RACE AGAIN  (R)", "#ffb347");
  menuButton(ctx, 440, y + 128, 400, 48, "BACK TO MENU  (Esc)", "#1e88e5");
  ctx.textAlign = "left";
  ctx.restore();
}
