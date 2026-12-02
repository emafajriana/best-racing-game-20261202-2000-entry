// cars.js — the 20 cars of the Monsoon Grand Prix garage.
// Stats are 1..10: topSpeed, accel, grip, tough (damage resistance).
// Silhouettes differ by body (hatch, coupe, pickup, van, open-wheel) and
// colour, so rivals are told apart at a glance on track.
export const CARS = [
  { id: "kancil", name: "Kancil GT", body: "hatch", color: "#ffd54f", top: 7, acc: 9, grip: 8, tough: 5, price: 0, blurb: "Tiny, furious, loves the wet." },
  { id: "badak", name: "Badak Turbo", body: "pickup", color: "#8d6e63", top: 8, acc: 6, grip: 6, tough: 10, price: 400, blurb: "A battering ram with a turbo." },
  { id: "elang", name: "Elang S", body: "coupe", color: "#e53935", top: 10, acc: 8, grip: 7, tough: 5, price: 1200, blurb: "Fastest in a straight line, nervous in rain." },
  { id: "penyu", name: "Penyu Cruiser", body: "van", color: "#43a047", top: 5, acc: 5, grip: 9, tough: 9, price: 250, blurb: "Slow, steady, impossible to spin." },
  { id: "ombak", name: "Ombak R", body: "coupe", color: "#1e88e5", top: 9, acc: 9, grip: 6, tough: 6, price: 1500, blurb: "A wave that only goes forward." },
  { id: "kunang", name: "Kunang Firefly", body: "open", color: "#fdd835", top: 8, acc: 10, grip: 7, tough: 3, price: 900, blurb: "Featherweight rocket, paper body." },
  { id: "gajah", name: "Gajah Hauler", body: "pickup", color: "#78909c", top: 6, acc: 5, grip: 7, tough: 10, price: 600, blurb: "Hauls through anything, including rivals." },
  { id: "melati", name: "Melati GT", body: "hatch", color: "#ec407a", top: 7, acc: 8, grip: 9, tough: 6, price: 700, blurb: "Grips like it is glued to the wet road." },
  { id: "petir", name: "Petir X", body: "open", color: "#7e57c2", top: 10, acc: 7, grip: 8, tough: 4, price: 2000, blurb: "Lightning on slicks. Bring spare parts." },
  { id: "bambu", name: "Bambu Special", body: "hatch", color: "#9ccc65", top: 6, acc: 7, grip: 8, tough: 7, price: 350, blurb: "Light, bendy, forgiving in the corners." },
  { id: "naga", name: "Naga Drift", body: "coupe", color: "#26a69a", top: 8, acc: 8, grip: 5, tough: 6, price: 1100, blurb: "Built to slide — drift is its native language." },
  { id: "merak", name: "Merak Royale", body: "coupe", color: "#5c6bc0", top: 9, acc: 6, grip: 8, tough: 7, price: 1600, blurb: "A peacock: beautiful, quick, unbothered." },
  { id: "sagu", name: "Sagu Runner", body: "van", color: "#ffa726", top: 6, acc: 6, grip: 7, tough: 8, price: 300, blurb: "The island taxi that refuses to lose." },
  { id: "cendrawasih", name: "Cendrawasih", body: "open", color: "#ff7043", top: 9, acc: 9, grip: 7, tough: 5, price: 1800, blurb: "Bird of paradise, wings out in the rain." },
  { id: "komodo", name: "Komodo V8", body: "pickup", color: "#558b2f", top: 9, acc: 5, grip: 6, tough: 9, price: 1300, blurb: "A lizard with a V8. Do not poke it." },
  { id: "laut", name: "Laut Biru", body: "hatch", color: "#29b6f6", top: 7, acc: 7, grip: 9, tough: 6, price: 650, blurb: "Sea-blue, happiest when the road is a river." },
  { id: "api", name: "Api Kecil", body: "hatch", color: "#ef5350", top: 8, acc: 9, grip: 6, tough: 4, price: 800, blurb: "Little fire — burns bright, burns out fast." },
  { id: "senja", name: "Senja Sunset", body: "coupe", color: "#ab47bc", top: 8, acc: 7, grip: 8, tough: 6, price: 1000, blurb: "Dusk-coloured, calm, deceptively quick." },
  { id: "rawa", name: "Rawa Swampfox", body: "van", color: "#8d6e63", top: 5, acc: 6, grip: 8, tough: 10, price: 450, blurb: "Swamp-proof. Flood-proof. Almost." },
  { id: "bintang", name: "Bintang One", body: "open", color: "#ffee58", top: 10, acc: 10, grip: 9, tough: 5, price: 3000, blurb: "The championship car. Earn it, then keep it." },
];

export function carById(id) {
  return CARS.find((c) => c.id === id) || CARS[0];
}
// Rival drivers: 7 personalities with a mood that reacts to race events.
// Moods shift their pace and their aggression, so the field feels alive.
export const RIVALS = [
  { name: "Dewi Kilat", car: "elang", skill: 0.92, mood: "calm",
    line: "Rain is just weather. Drive through it." },
  { name: "Bimo Garang", car: "badak", skill: 0.86, mood: "aggressive",
    line: "Move, or I will move you." },
  { name: "Sari Pelan", car: "penyu", skill: 0.8, mood: "nervous",
    line: "Please nobody hit me. Please." },
  { name: "Raka Pamer", car: "ombak", skill: 0.88, mood: "showoff",
    line: "Watch this corner. Actually, watch all of them." },
  { name: "Pak Tua", car: "sagu", skill: 0.9, mood: "veteran",
    line: "I have raced this island since before you were born." },
  { name: "Lia Baru", car: "kunang", skill: 0.78, mood: "rookie",
    line: "First season! I read the manual twice!" },
  { name: "Ujan Man", car: "laut", skill: 0.94, mood: "rainlover",
    line: "The wetter the road, the faster I go." },
];

// Mood effects: pace multiplier and aggression (overtake boldness).
export const MOODS = {
  calm: { pace: 1.0, aggro: 0.4, note: "steady, unbothered" },
  aggressive: { pace: 1.03, aggro: 0.95, note: "dives for every gap" },
  nervous: { pace: 0.94, aggro: 0.2, note: "brakes early, yields" },
  showoff: { pace: 1.01, aggro: 0.7, note: "drifts wide for the crowd" },
  veteran: { pace: 1.02, aggro: 0.5, note: "never wastes a move" },
  rookie: { pace: 0.9, aggro: 0.55, note: "brave, then suddenly not" },
  rainlover: { pace: 1.06, aggro: 0.6, note: "fastest when it pours" },
};

// A rival's mood reacts to what just happened to them.
export function reactToEvent(rival, event) {
  if (event === "overtaken") {
    if (rival.mood === "calm") rival.mood = "aggressive";
    else if (rival.mood === "nervous") rival.mood = "rookie";
    else if (rival.mood === "showoff") rival.mood = "aggressive";
    rival.moodTimer = 12;
  } else if (event === "bumped") {
    if (rival.mood !== "veteran") rival.mood = "aggressive";
    rival.moodTimer = 8;
  } else if (event === "spun") {
    rival.mood = "nervous";
    rival.moodTimer = 10;
  } else if (event === "led") {
    if (rival.mood === "showoff") rival.mood = "calm";
    rival.moodTimer = 6;
  }
}
