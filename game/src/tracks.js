// tracks.js — the 9 circuits of the Monsoon Grand Prix.
// One themed world: night street circuits across a tropical archipelago
// in monsoon season. Every circuit is a closed loop of control points;
// catmullRom samples it into a smooth centreline the physics reads.
export function catmullRom(points, samplesPerSeg) {
  const pts = points;
  const n = pts.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg;
      const t2 = t * t, t3 = t2 * t;
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  return out;
}

export function trackLength(pts) {
  let L = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    L += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return L;
}

// Cumulative distances along a sampled centreline, for lap progress.
export function cumulative(pts) {
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1], b = pts[i % pts.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return cum;
}
// Each circuit: id, name, island, laps, rain 0..1, width, ground theme,
// a short story line, and control points (world units, ~4200 x 3000).
export const TRACKS = [
  {
    id: "harbour", name: "Pelabuhan Hujan", island: "Pulau Tanjung",
    laps: 3, rain: 0.85, width: 92, ground: "#12303a", accent: "#ffb347",
    blurb: "Dockside cranes, container walls and standing water on the quay.",
    points: [[700, 900], [1500, 620], [2500, 640], [3300, 900], [3500, 1600],
      [3100, 2300], [2200, 2500], [1200, 2350], [650, 1700]],
  },
  {
    id: "market", name: "Pasar Malam Loop", island: "Kota Pelita",
    laps: 3, rain: 0.55, width: 84, ground: "#241a2e", accent: "#ff5d8f",
    blurb: "Night-market stalls, lantern strings and a hairpin by the food court.",
    points: [[900, 1000], [1800, 700], [2900, 800], [3400, 1500], [2900, 2200],
      [1900, 2000], [1500, 2500], [800, 2100], [700, 1500]],
  },
  {
    id: "terraces", name: "Teras Sawah Ridge", island: "Lembah Hijau",
    laps: 4, rain: 0.7, width: 88, ground: "#1d3320", accent: "#8fd14f",
    blurb: "Rice-terrace switchbacks — brake early or swim in the paddies.",
    points: [[800, 800], [2000, 600], [3200, 900], [3600, 1700], [3000, 2400],
      [1800, 2600], [900, 2200], [600, 1500]],
  },
  {
    id: "bridge", name: "Jembatan Gantung", island: "Selat Biru",
    laps: 3, rain: 0.95, width: 76, ground: "#0f2a3d", accent: "#4fc3f7",
    blurb: "A suspension bridge in a storm — narrow, slick, no runoff at all.",
    points: [[1000, 1200], [2100, 800], [3300, 1100], [3500, 1900],
      [2400, 2400], [1300, 2300], [800, 1800]],
  },
  {
    id: "crater", name: "Kawah Rim", island: "Gunung Api",
    laps: 4, rain: 0.3, width: 96, ground: "#33241c", accent: "#ff7043",
    blurb: "Volcanic gravel and steam vents around the crater rim.",
    points: [[1200, 900], [2400, 650], [3400, 1100], [3300, 2000],
      [2200, 2500], [1100, 2300], [800, 1600]],
  },
  {
    id: "forest", name: "Hutan Kabut", island: "Pulau Kabut",
    laps: 4, rain: 0.6, width: 86, ground: "#16281f", accent: "#aed581",
    blurb: "Mist forest — visibility drops, the road hides its corners.",
    points: [[900, 1100], [1900, 700], [3000, 900], [3400, 1700],
      [2600, 2400], [1500, 2500], [700, 1900]],
  },
  {
    id: "airfield", name: "Bandara Lama", island: "Pulau Angin",
    laps: 3, rain: 0.4, width: 110, ground: "#2b2b30", accent: "#ffd54f",
    blurb: "An abandoned runway — wide, fast, and full of crosswinds.",
    points: [[700, 1000], [2100, 750], [3400, 1000], [3500, 2000],
      [2100, 2400], [800, 2100]],
  },
  {
    id: "oldtown", name: "Kota Tua Cobbles", island: "Kota Pelita",
    laps: 4, rain: 0.75, width: 80, ground: "#2e2620", accent: "#ffca28",
    blurb: "Old-town cobbles, tram rails and a square that floods first.",
    points: [[1000, 900], [2200, 650], [3300, 1000], [3400, 1800],
      [2500, 2400], [1400, 2500], [700, 1800]],
  },
  {
    id: "lastisland", name: "Pulau Terakhir", island: "Ujung Timur",
    laps: 5, rain: 1.0, width: 90, ground: "#10262e", accent: "#00e5ff",
    blurb: "The championship closer: full monsoon, cliff edge, no mercy.",
    points: [[900, 800], [2100, 600], [3300, 900], [3600, 1600],
      [3100, 2400], [1900, 2600], [900, 2300], [650, 1500]],
  },
];
// Build a race-ready circuit: sampled centreline, cumulative distances,
// total length, and corner sharpness per sample (for braking cues + AI).
export function buildTrack(def) {
  // Scale the world down so a lap runs ~95 s instead of ~135 s.
  const scaled = def.points.map(([x, y]) => [x * 0.72, y * 0.72]);
  const pts = catmullRom(scaled, 10);
  const cum = cumulative(pts);
  const length = cum[cum.length - 1];
  const sharp = new Float32Array(pts.length);
  for (let i = 0; i < pts.length; i++) {
    // Corner sharpness over a SHORT window (±2 samples, ~350 units):
    // a gentle sweeper reads ~0.1, a hairpin ~0.9. (A wide window just
    // measures the loop's own curvature and reads ~0.5 everywhere.)
    const a = pts[(i - 2 + pts.length) % pts.length];
    const b = pts[i];
    const c = pts[(i + 2) % pts.length];
    const v1 = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const v2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
    let d = v2 - v1;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    sharp[i] = Math.abs(d);
  }
  return { ...def, pts, cum, length, sharp };
}

// Nearest centreline sample to (x, y): returns {index, dist, along}.
export function nearestOnTrack(track, x, y) {
  let best = 0, bestD = Infinity;
  const pts = track.pts;
  for (let i = 0; i < pts.length; i++) {
    const dx = pts[i][0] - x, dy = pts[i][1] - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD), along: track.cum[best] };
}

// Point on the centreline at distance `along` (wraps around the loop).
export function pointAt(track, along) {
  const L = track.length;
  let a = ((along % L) + L) % L;
  const cum = track.cum, pts = track.pts;
  let lo = 0, hi = cum.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= a) lo = mid; else hi = mid;
  }
  const seg = cum[lo + 1] - cum[lo] || 1;
  const t = (a - cum[lo]) / seg;
  const p = pts[lo], q = pts[(lo + 1) % pts.length];
  return { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t,
    angle: Math.atan2(q[1] - p[1], q[0] - p[0]), index: lo };
}
