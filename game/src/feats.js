// feats.js — 24 feats (achievements). Each has an id, a name, a story,
// and a check(stats) that the game runs after every race and every lap.
// stats: {wins, races, podiums, bestLap, topSpeedKmh, drifts, overtakes,
//  pits, damageFreeRaces, tracksWon:Set, carsDriven:Set, rainWins, ...}
export const FEATS = [
  { id: "first-lap", name: "First Lap", text: "Finish your first lap in the monsoon.",
    check: (s) => s.lapsDone >= 1 },
  { id: "first-win", name: "First Win", text: "Win your first race.",
    check: (s) => s.wins >= 1 },
  { id: "podium", name: "On the Podium", text: "Finish top 3 in any race.",
    check: (s) => s.podiums >= 1 },
  { id: "hat-trick", name: "Hat-Trick", text: "Win 3 races.",
    check: (s) => s.wins >= 3 },
  { id: "champion", name: "Monsoon Champion", text: "Win 9 races — one per circuit.",
    check: (s) => s.wins >= 9 },
  { id: "grand-tour", name: "Grand Tour", text: "Race on all 9 circuits.",
    check: (s) => s.tracksRaced.size >= 9 },
  { id: "sweep", name: "Island Sweep", text: "Win on all 9 circuits.",
    check: (s) => s.tracksWon.size >= 9 },
  { id: "collector", name: "Garage Collector", text: "Drive 10 different cars.",
    check: (s) => s.carsDriven.size >= 10 },
  { id: "full-garage", name: "Full Garage", text: "Drive all 20 cars.",
    check: (s) => s.carsDriven.size >= 20 },
  { id: "speed-300", name: "300 Club", text: "Hit 300 km/h on any straight.",
    check: (s) => s.topSpeedKmh >= 300 },
  { id: "speed-340", name: "340 Club", text: "Hit 340 km/h — the monsoon wall.",
    check: (s) => s.topSpeedKmh >= 340 },
  { id: "drifter", name: "Drift King", text: "Drift for 30 seconds total.",
    check: (s) => s.driftSeconds >= 30 },
  { id: "rain-dancer", name: "Rain Dancer", text: "Win a race in full monsoon (rain 0.9+).",
    check: (s) => s.rainWins >= 1 },
  { id: "clean-sheet", name: "Clean Sheet", text: "Win a race with under 5% damage.",
    check: (s) => s.cleanWins >= 1 },
  { id: "pit-master", name: "Pit Master", text: "Make 5 pit stops across your career.",
    check: (s) => s.pits >= 5 },
  { id: "no-pit-win", name: "No-Pit Gamble", text: "Win a 4+ lap race without pitting.",
    check: (s) => s.noPitWins >= 1 },
  { id: "overtaker", name: "Overtaker", text: "Overtake 50 rivals in total.",
    check: (s) => s.overtakes >= 50 },
  { id: "last-to-first", name: "Last to First", text: "Win after starting 8th.",
    check: (s) => s.lastToFirst >= 1 },
  { id: "photo-finish", name: "Photo Finish", text: "Win by less than 0.5 seconds.",
    check: (s) => s.photoFinishes >= 1 },
  { id: "lap-record", name: "Lap Record", text: "Set a best lap under 100 seconds.",
    check: (s) => s.bestLap > 0 && s.bestLap < 100 },
  { id: "marathon", name: "Marathon", text: "Race 20 races in your career.",
    check: (s) => s.races >= 20 },
  { id: "survivor", name: "Survivor", text: "Finish a race with 90%+ damage.",
    check: (s) => s.survivorFinishes >= 1 },
  { id: "rivalry", name: "Rivalry Settled", text: "Beat Dewi Kilat in a head-to-head finish.",
    check: (s) => s.beatDewi >= 1 },
  { id: "perfect-season", name: "Perfect Season", text: "Win 5 races in a row.",
    check: (s) => s.winStreak >= 5 },
];

export function checkFeats(stats, unlocked) {
  const fresh = [];
  for (const f of FEATS) {
    if (!unlocked.has(f.id)) {
      try { if (f.check(stats)) { unlocked.add(f.id); fresh.push(f); } } catch (e) { /* ignore */ }
    }
  }
  return fresh;
}
