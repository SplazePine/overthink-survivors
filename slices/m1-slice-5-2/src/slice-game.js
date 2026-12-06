// Overthink Survivors - Milestone 1, slice 5.1: DREAD COMES ALIVE (PROPOSED, not DONE). Slice 4's rules + the DREAD DIAL (dread.js): one number 0-10 moved only by
// decisions, chapter floors / ceilings, the nudge, and the shadow's behavior by tier (Spoiled: it moves on its own after a held pick;
// Dread: it wants a pick at 2 and every combo but The Shadow's brings it 1 closer). Card names / words by tier are display. Everything else below is slice 4, unchanged.
// Was: Overthink Survivors - Milestone 1, slice 4: THE RUN (3 rooms, wave breaks, thread combos) on slice 3.2. Each room is one makeGame (one fight,
// one Replay code) built from the last room's carry-over (carryOut()); see ROOMS, BREAK and COMBO below. Slice 3 header follows.
// Autistic Survivors - Milestone 1, slice 3: CHOICES. The slice 2 fight (the Butcher vs a Sausage Link and the Three Blind Mice,
// big tiles, melee only) plus a survivors-style 3-CARD PICK that comes up at many moments, and THREADS that come back later.
// PROPOSED, not DONE. Every trigger, card and thread is a Newmann proposal (see NUMBERS.md); the shadow and credit threads are
// Newmann's own takes inspired by Splaze's depth examples (t335u), not his features; HOLD THE KNIFE is a Newmann original (t337u).
// GAME-SIDE GLUE (not an engine tool). It wires the book tools the way their frozen examples do (TOOLS.md fences 14 board,
// 16 cards, 17 screens, 18 turn intents) and adds the slice's own rules: HP, damage, win / lose, breath back on a still turn,
// MELEE-ONLY strikes (adjacent tile, 4-way), the sausage's and the mice's FREE creep, and the mice's TRAIL rule.
// Every number lives in NUMBERS below and is a Newmann proposal (see NUMBERS.md). Splaze tunes them.
// makeSliceGame() returns makeGame({ seed, input, tapes }) -> { board, deck, intents, screens, view, step(dt), hud(), outcome() },
// the shape the Turn Checker Bot v1 (fence 19) expects, so the same code runs in Chrome and under the checker.
// Deterministic: no unseeded random, no clock. Every random pick comes from tapes.rng() (Replay v1).
import { createLevel } from "./lib/level-format.js";
import { createBoard } from "./lib/turn-tile-board.js";
import { createCards } from "./lib/card-engine.js";
import { createScreens, CONTROLS } from "./lib/choice-meter-screens.js";
import { createTurnIntents } from "./lib/turn-intents.js";
import { DREAD, CARD_DREAD, tierOf, r2, nameFor } from "./dread.js";
import { SEEDN, coinP, whoYouveBeen, seedRng, ROLLBACK_FIELDS, MATERIALS, decisionWeight, decisionXp } from "./seeds.js";

// ---- NUMBERS (PROPOSED; mirrored in NUMBERS.md) ----
export const NUMBERS = Object.freeze({
  tileSize: 4,          // world units per chopping block
  range: 10,            // the Butcher's range circle, world units (2.5 blocks): the FREE -> TURN freeze trigger ONLY (strikes are melee)
  freeSpeed: 6,         // Butcher walk speed in FREE, units/s (1.5 blocks/s)
  maxBreath: 6,         // breath pips; each step in TURN costs 1, waiting / striking is free
  breathBack: 1,        // a turn spent not moving gives back this much breath (up to max)
  heroHp: 6,            // the Butcher
  sausageHp: 6,         // the Sausage Link
  mouseHp: 2,           // each Blind Mouse
  creep: 1.5,           // sausage drift toward the Butcher in FREE, units/s
  mouseCreep: 2,        // a mouse's drift toward the Butcher's trail in FREE, units/s
  nibble: 2,            // a mouse bite (slice 2: 1; raised because the pro bot was never hit)
  gemsMouse: 2,         // gems a dead mouse drops
  gemsSausage: 4,       // gems the dead Sausage Link drops
  levels: [3, 7, 11, 15, 19, 30, 45, 64, 86, 110, 132, 155, 178, 200, 228, 260],   // (t407u: level 6 is usually the free LEVEL UP FOR LEVELING UP, so the XP for 6+ is one notch steeper)   // total XP for level 1..16 (the XP bar carries across the 3-room run). 5.2 (Splaze t405u: "hit 6 at least in room 1"): a flat early curve, then steeper; was 4 9 15 22 30 40 (6 levels, gems only)
  shadowStart: 6,       // the hooded shadow starts this many steps behind
  shadowTouch: 2,       // HP it takes if it ever reaches you; then it drops back to shadowReset
  shadowReset: 3,
  stakeCap: 2,          // HOLD THE KNIFE: a pick can be held at most this many times (stakes +1 and one more card each time)
  steelEvery: 6,        // every 6th frozen turn: "Steel yourself" (another stance pick)
  chain: 3,             // slice 4: pulls on one thread that make a COMBO card join your next pick
  chainBig: 4,          // a 4th pull before you take it makes the bigger x4 combo
  rooms: 3,             // the run: 3 meat locker rooms with a wave break before rooms 2 and 3
  killXp: 2,            // every kill fills the XP bar by 2 on its own (the kill pick's gems still add on top). 5.2 (t405u): was 1
  roomXp: 2,            // clearing a room: +2 XP at the door
  breakHeal: 2,         // the door between rooms: +2 HP and a full breath before the wave break pick (HP still carries)
});

// ---- The meat locker: 9 x 6 big chopping blocks, no wall tiles (the steel frame is drawn around the board). C = hanging carcass (blocks like a wall) ----
export const MAP = `
  .......s.
  ...C..L..
  .P.......
  ..S..C...
  .C....m.m
  L...S.mm.
`;
// S = SAFE tile (Turn Intents: no hit lands on it), L = LOOT tile (step on it: a 3-card loot pick; then it's a plain block)
// slice 4: THE RUN. Room 1 is the slice 3 locker; rooms 2-3 escalate (5 mice, then a second Sausage Link) on new layouts (all Level Format text).
export const ROOMS = [
  { name: "The Cold Room", map: MAP },
  { name: "The Hanging Hall", map: `
  m......m.
  ...C..L..
  .S.......
  P...C..s.
  ..C...S..
  L.....mmm
` },
  { name: "The Butcher's Block", map: `
  .s.....m.
  ...C.L...
  P.S...C..
  .....S...
  .C..L...s
  m....m.mm
` },
];
export const roomSeed = (runSeed, room) => (runSeed >>> 0) + 1000 * (room - 1);
export const LEGEND = { C: "wall", ".": "floor", P: "player", s: "sausage", m: "mouse", S: "safe", L: "loot" };
export const CREATURE_KINDS = ["sausage", "mouse"];
// Creature ids are their on-screen names (Screens prints the id: "Mouse 1 plans: nibble").
export const SAUSAGE = "Sausage Link", SAUSAGES = ["Sausage Link", "Sausage Link 2"], MICE = ["Mouse 1", "Mouse 2", "Mouse 3", "Mouse 4", "Mouse 5"];   // Mouse 4: the one the rhyme forgot (slice 3 tweak: the pro was never hit)
export const NAMES = {};
export const MAX_HP = { [SAUSAGE]: NUMBERS.sausageHp, "Sausage Link 2": NUMBERS.sausageHp, "Mouse 1": NUMBERS.mouseHp, "Mouse 2": NUMBERS.mouseHp, "Mouse 3": NUMBERS.mouseHp, "Mouse 4": NUMBERS.mouseHp, "Mouse 5": NUMBERS.mouseHp };
const isMouse = (id) => MICE.includes(id);
export const isSausage = (id) => SAUSAGES.includes(id);
/** Carcass tiles (art only; the board sees them as plain walls so every tool and the checker agree they block). */
export function carcassTiles(room) {
  const rows = ROOMS[Math.max(0, Math.min(ROOMS.length - 1, (room || 1) - 1))].map.split("\n").map((r) => r.trim()).filter((r) => r.length);
  const out = [];
  rows.forEach((r, ty) => { for (let tx = 0; tx < r.length; tx++) if (r[tx] === "C") out.push({ tx, ty }); });
  return out;
}

// ---- Intents (Turn Intents data, fence 18 format) ----
// Sausage: lash / coil snap / wobble. Mice: one "scurry" per direction (a mouse's planned step is fixed per intent kind, so the game
// picks the mouse's creature kind each turn: mouseN/E/S/W = "the trail is that way"), plus nibble (next to him) and snooze (no trail).
export const KINDS = {
  lash:    { label: "link lash", icon: "whip", step: "toward", threat: { line: 2 }, effect: { id: "hit", params: { dmg: 1 } } },
  // coil snaps THIS turn (no wind-up): Turn Intents' escape cap trims any 2-turn countdown that could reach the Butcher (see GAPS.md)
  coil:    { label: "coil snap", icon: "coil", step: "stay", threat: "around4", effect: { id: "hit", params: { dmg: 2 } } },
  wobble:  { label: "wobbles closer", icon: "feet", step: "toward", threat: "none" },
  scurryN: { label: "follows the trail", icon: "trail", step: { dx: 0, dy: -1 }, threat: "none" },
  scurryE: { label: "follows the trail", icon: "trail", step: { dx: 1, dy: 0 }, threat: "none" },
  scurryS: { label: "follows the trail", icon: "trail", step: { dx: 0, dy: 1 }, threat: "none" },
  scurryW: { label: "follows the trail", icon: "trail", step: { dx: -1, dy: 0 }, threat: "none" },
  nibble:  { label: "nibble", icon: "tooth", step: "stay", threat: "around4", effect: { id: "hit", params: { dmg: NUMBERS.nibble } } },
  slither: { label: "slithers around", icon: "feet", step: "strafe", threat: "none" },
  snooze:  { label: "sniffs around", icon: "nose", step: "stay", threat: "none" },
};
export const MENU = [
  { intent: "lash", kinds: ["sausage"], weight: 3, when: { dist: { max: 3 } } },
  { intent: "coil", kinds: ["sausage"], weight: 2, when: { dist: { max: 1 } } },
  { intent: "wobble", kinds: ["sausage"], weight: 1 },
  { intent: "slither", kinds: ["sausageStuck"], weight: 1 },
  { intent: "scurryN", kinds: ["mouseN"], weight: 1 },
  { intent: "scurryE", kinds: ["mouseE"], weight: 1 },
  { intent: "scurryS", kinds: ["mouseS"], weight: 1 },
  { intent: "scurryW", kinds: ["mouseW"], weight: 1 },
  { intent: "nibble", kinds: ["mouseBite"], weight: 1 },
  { intent: "snooze", kinds: ["mouseSnooze"], weight: 1 },
];
// ---- The Butcher's strike cards (Card Engine v1.1 data, fence 16 format) ----
export const STRIKES = [
  { id: "cleave", name: "Cleave", family: "strike", counters: ["lash"], text: "Chop through the lash. Hit for 2.", effect: { id: "hit", params: { dmg: 2 } } },
  { id: "skewer", name: "Skewer", family: "strike", counters: ["coil", "nibble"], text: "Pin it before it springs. Hit for 1.", effect: { id: "hit", params: { dmg: 1 } } },
];
export const GAME_KEYS = `
action up     ArrowUp    KeyW
action down   ArrowDown  KeyS
action left   ArrowLeft  KeyA
action right  ArrowRight KeyD
action wait   Space
action target KeyQ
action web    KeyM
axis x left right
axis y down up
`;
export const SLICE_CONTROLS = CONTROLS + GAME_KEYS;
const clone = (v) => JSON.parse(JSON.stringify(v));
const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };


// ---- THE 3-CARD PICKS (Card Engine v1.1 data; Choice & Meter Screens openCards shows them). All Newmann proposals. ----
// Every pick card has a gain AND a cost, and many costs tangle into later picks (the shadow, the credit, the locks).
// `s` = the stake (0, 1, 2): HOLD THE KNIFE raises it. Text and effect both read s, so what the card says is what it does.
// worth = how good the card is (ON CREDIT locks the best card on every pick until the debt is paid).
export const PICKS = {
  // ON FREEZE ("How do you face it?") and every 6th frozen turn ("Steel yourself")
  steady:      { pool: "stance", name: "Count to Three", art: "lungs", worth: 2, tag: "shadow", flavor: "One for the knife, two for the floor, three for the thing behind the door.",
                 text: (s) => "+" + (2 + s) + " breath. Cost: it counts with you. The shadow steps 1 closer." },
  reckless:    { pool: "stance", name: "Red Apron", art: "blade", worth: 3, tag: "streak", flavor: "Wipe your hands on it, love. It's red already.",
                 text: (s) => "Next strike +" + (1 + s) + ". Cost: 1 HP, and Small Steps is locked at your next stance." },
  cautious:    { pool: "stance", name: "Small Steps", art: "shield", worth: 3, tag: "next kill", flavor: "Mind the cracks, or the cracks will mind you.",
                 text: (s) => "Next hit: " + (1 + s) + " less. Cost: 1 breath, 1 gem next kill." },
  pray:        { pool: "stance", name: "Say Its Name", art: "candle", worth: 2, tag: "shadow", flavor: "Say it soft and it won't come. Say it wrong and it will.",
                 text: (s) => "The shadow backs off " + (2 + s) + ". Cost: 1 breath, and it remembers: its next step is a double." },
  "bare-teeth":{ pool: "stance", name: "Show the Cleaver", art: "teeth", worth: 4, tag: "shadow", flavor: "Let them see the edge. Let it see you.",
                 text: (s) => "Next strike +" + (2 + s) + ". Cost: 1 HP, and the shadow saw the steel: 1 closer." },
  // ON KILL (the creature drops gems)
  "take-gems": { pool: "kill", name: "Pocket the Teeth", art: "gem", worth: 3, tag: "shadow", flavor: "Little white gems, still warm.",
                 text: (s, c) => "+" + Math.max(0, c.gems + s) + " gems (XP" + (c.debt ? ", debt first" : "") + "). Cost: the shadow smells your pocket: 1 closer." },
  scrap:       { pool: "kill", name: "Square the Ledger", art: "coin", worth: 2, tag: "credit", flavor: "The ledger likes it sweet, and it likes it now.",
                 text: (s, c) => (c.debt ? "Its gems pay your debt twice over (" + 2 * Math.max(0, c.gems + s) + ")." : "+" + Math.max(0, c.gems + s) + " gems to spend.") + " Cost: no XP from this kill." },
  "leave-it":  { pool: "kill", name: "Leave It for Him", art: "hood", worth: 2, tag: "shadow", flavor: "Leave a crumb for the one who follows.",
                 text: (s) => "The shadow stops to feed: back " + (2 + s) + ". Cost: the gems are his, not yours." },
  "eat-raw":   { pool: "kill", name: "Eat It Raw", art: "bone", worth: 3, tag: "shadow", flavor: "Waste not, want not. Chew.",
                 text: (s) => "+" + (2 + s) + " HP. Cost: no gems, and the shadow likes how you eat: 2 closer." },
  "hang-it":   { pool: "kill", name: "Hang It on the Rail", art: "hook", worth: 3, tag: "", flavor: "One for the rail, for luck. The rail keeps count.",
                 text: (s) => "Max HP +" + (1 + s) + " and heal " + (1 + s) + ". Cost: no gems, and 1 breath to lift it." },
  // LEVEL UP (gems fill the XP bar). salve / whetstone / deep-breath keep their ids: the Turn Checker Bot's pro knows them by name.
  whetstone:   { pool: "level", name: "Whetstone", art: "stone", worth: 4, tag: "shadow", flavor: "Kiss the stone until it sings. Something hears the song.",
                 text: (s) => "Strikes +" + (1 + s) + " for the run. Cost: the shadow follows the singing: 1 closer." },
  salve:       { pool: "level", name: "Lard and Lavender", art: "jar", worth: 3, tag: "", flavor: "Rub it in. Hush now. Hush.",
                 text: (s) => "Heal " + (3 + s) + ". Cost: max breath -1 (it sits heavy on the chest)." },
  "deep-breath":{ pool: "level", name: "Cold Lungs", art: "lungs", worth: 3, tag: "", flavor: "Breathe the locker in. It breathes you back.",
                 text: (s) => "Max breath +" + (2 + s) + " and refill. Cost: max HP -1." },
  "thick-apron":{ pool: "level", name: "Borrowed Edge", art: "saw", worth: 5, tag: "credit", flavor: "Sharp now, pay later. Later always comes.",
                 text: (s) => "Strikes +" + (2 + s) + " for the run. Cost: 4 gems ON CREDIT (the best cards lock until paid)." },
  tenderizer:  { pool: "level", name: "Tenderizer", art: "hammer", worth: 3, tag: "shadow", flavor: "Pound it soft, pound it sweet.",
                 text: (s) => "Every kill drops +" + (1 + s) + " gem. Cost: the pounding carries: the shadow 1 closer." },
  "lean-in":   { pool: "level", name: "Second Wind", art: "fist", worth: 3, tag: "", flavor: "Every swing a breath, every breath a swing.",
                 text: (s) => "Each strike gives +" + (1 + s) + " breath. Cost: 1 HP now." },
  // LOOT tile (prices in gems; if you can't pay, you take it ON CREDIT)
  "cleaver-oil":{ pool: "loot", name: "Cleaver Oil", art: "oil", worth: 3, price: 3, tag: "credit", flavor: "Slick as a lie, and twice as quick.",
                 text: (s) => "Next 3 strikes +" + (1 + s) + "." },
  "smelling-salts":{ pool: "loot", name: "Smelling Salts", art: "salts", worth: 2, price: 2, tag: "credit", flavor: "Up you get. The night isn't done with you.",
                 text: (s) => "Refill breath, max breath +" + (1 + s) + ". The shadow hates it: back 1." },
  twine:       { pool: "loot", name: "Butcher's Twine", art: "twine", worth: 3, price: 3, tag: "credit", flavor: "Tie their tails, tie their tales.",
                 text: (s) => "Mouse bites -" + (1 + s) + " this run (never below 1)." },
  lantern:     { pool: "loot", name: "Hooded Lantern", art: "lantern", worth: 3, price: 2, tag: "credit", flavor: "Light a little. See a little more than you wanted.",
                 text: (s) => "The shadow backs off " + (3 + s) + "." },
  "bone-saw":  { pool: "loot", name: "Bone Saw", art: "saw", worth: 5, price: 5, tag: "credit", flavor: "It doesn't cut. It argues, and it always wins.",
                 text: (s) => "Strikes +" + (1 + s) + " for the run." },
  "salt-pouch":{ pool: "loot", name: "Sign the Ledger", art: "coin", worth: 1, price: 0, tag: "credit", flavor: "Write your name. Never mind the ink.",
                 text: (s) => "+" + (3 + s) + " gems now. Cost: you owe 5 ON CREDIT (the best cards lock)." },
  // OUT OF BREATH (a gasp)
  "push-on":   { pool: "gasp", name: "Push On", art: "fist", worth: 3, tag: "", flavor: "Legs of lead, heart of string. Keep moving.",
                 text: (s) => "+" + (2 + s) + " breath. Cost: 1 HP." },
  "hold-breath":{ pool: "gasp", name: "Hold It In", art: "lungs", worth: 2, tag: "shadow", flavor: "Quiet as a mouse. Quieter. It's listening.",
                 text: (s) => "+" + (2 + s) + " breath. Cost: you went still, and it came 1 closer." },
  panic:       { pool: "gasp", name: "Panic", art: "spiral", worth: 2, tag: "dice", flavor: "Round and round the butcher's block.",
                 text: (s) => "+" + (3 + s) + " breath. Cost: one of these at random: 1 HP, the shadow 2 closer, or 2 gems." },
  "bite-tongue":{ pool: "gasp", name: "Borrow a Breath", art: "coin", worth: 3, tag: "credit", flavor: "The locker lends. The locker always collects.",
                 text: (s) => "+" + (3 + s) + " breath. Cost: 2 gems ON CREDIT (the best cards lock)." },
  "call-out":  { pool: "gasp", name: "Call Out to It", art: "hood", worth: 3, tag: "shadow", flavor: "\"Hello? Is someone there?\" Someone is.",
                 text: (s) => "+" + (3 + s) + " breath. Cost: it heard you. The shadow steps 2 closer." },
  // SOMETHING IS BEHIND YOU (the shadow is 1 step away). Newmann's take, inspired by Splaze's "something is following you" example.
  run:         { pool: "shadow", name: "Run", art: "feet", worth: 3, tag: "", flavor: "Run, run, as fast as you can.",
                 text: (s) => "It falls back " + (2 + s) + ". Cost: 2 breath (HP if you have none)." },
  hide:        { pool: "shadow", name: "Under the Block", art: "crate", worth: 2, tag: "next strike", flavor: "Knees to chin. Don't breathe. Don't blink.",
                 text: (s) => "It falls back " + (2 + s) + ". Cost: cramped. Your next strike hits 1 less." },
  feed:        { pool: "shadow", name: "Feed It", art: "gem", worth: 3, tag: "credit", flavor: "Good dog. Good, good dog.",
                 text: (s, c) => "It falls back " + (3 + s) + ". Cost: 3 gems" + (c.purse < 3 ? " (you have " + c.purse + ": ON CREDIT)" : "") + "." },
  face:        { pool: "shadow", name: "Turn and Face It", art: "eye", worth: 4, tag: "", flavor: "It has your face. It's wearing it better.",
                 text: (s) => "It goes back to the far end. Cost: " + Math.max(1, 2 - s) + " HP." },
  bargain:     { pool: "shadow", name: "Make a Bargain", art: "coin", worth: 3, tag: "", flavor: "It doesn't want gems. It takes them anyway.",
                 text: (s) => "It falls back " + (4 + s) + ". Cost: all your gems and 1 max HP." },
  // slice 4 WAVE BREAK (between rooms): a 3-card bargain pick. No Hold the Knife here (there is no next turn to come back on).
  restock:     { pool: "break", name: "Restock", art: "gem", worth: 3, tag: "shadow", flavor: "Fill the pockets, fill the lungs. Something fills the doorway.",
                 text: () => "Refill breath, +3 gems to spend. Cost: the shadow 1 closer." },
  mend:        { pool: "break", name: "Mend", art: "jar", worth: 4, tag: "credit", flavor: "Needle and twine, needle and twine. Hold still, love.",
                 text: (s, c) => "Heal 3 HP. Cost: 2 gems" + (c.purse < 2 ? " (you have " + c.purse + ": ON CREDIT)" : "") + "." },
  barter:      { pool: "break", name: "Barter", art: "coin", worth: 3, tag: "", flavor: "The ledger takes meat as well as money.",
                 text: (s, c) => (c.debt ? "Wipe your debt (" + c.debt + " gems)." : "+4 gems to spend.") + " Cost: max HP -1 for the run." },
  hoard:       { pool: "break", name: "Hoard", art: "coin", worth: 3, tag: "shadow", flavor: "Count them twice. Count them in the dark.",
                 text: () => "+2 gems, and half again at the next break. Cost: the shadow 2 closer." },
  whet:        { pool: "break", name: "Whet the Blade", art: "stone", worth: 4, tag: "credit", flavor: "One more edge for one more room.",
                 text: (s, c) => "Strikes +1 for the run. Cost: 3 gems" + (c.purse < 3 ? " (you have " + c.purse + ": ON CREDIT)" : "") + "." },
  bolt:        { pool: "break", name: "Bolt the Door", art: "crate", worth: 3, tag: "", flavor: "Shoot the bolt. It was never the door it used.",
                 text: () => "The shadow goes back to the far end. Cost: 1 HP." },
  // slice 4 COMBO CARDS: pull the same thread 3 times and its combo joins your next pick (x4: a 4th pull first makes it bigger). Newmann proposals.
  "combo-shadow":{ pool: "combo", chain: "shadow", name: "It Fights for You", art: "hood", worth: 9, tag: "shadow", flavor: "Good dog. Now bite.",
                 text: (s, c) => (c.combo >= 4 ? "Shadow hits 2 nearest for 3." : "Shadow hits the nearest for 2.") + " Cost: back at " + (c.combo >= 4 ? 1 : 2) + ", hungrier." },
  "combo-credit":{ pool: "combo", chain: "credit", name: "Debt Collector", art: "coin", worth: 9, tag: "credit", flavor: "The creditors don't knock. They swing.",
                 text: (s, c) => (c.combo >= 4 ? "Creditors smash the 2 toughest for 4." : "Creditors smash the toughest for 4.") + " Cost: debt doubles (min " + (c.combo >= 4 ? 4 : 3) + ")." },
  "combo-streak":{ pool: "combo", chain: "streak", name: "Butcher's Frenzy", art: "blade", worth: 9, tag: "streak", flavor: "Red to the elbow, red to the eyes.",
                 text: (s, c) => (c.combo >= 4 ? "Next 2 strikes land twice." : "Next strike lands twice.") + " Cost: the turn after, -" + (c.combo >= 4 ? 3 : 2) + " breath." },
  "combo-held":{ pool: "combo", chain: "held", name: "The Long Pause", art: "knife", worth: 9, tag: "held", flavor: "Not yet. Not yet. Now. And again.",
                 text: (s, c) => "Next pick: take 2" + (c.combo >= 4 ? " at stakes +1" : " cards") + ". Cost: the shadow " + (c.combo >= 4 ? 3 : 2) + " closer." },
  // ---- slice 5.2: SEEDS COME BACK AROUND (seeds.js has every number). A chain's screen shows ALL its choices (no deal, no lock, no Hold the Knife). ----
  // THE NAG (Splaze t391u): a kazoo creature keeps reminding you of a pick. Pay to shut it up, or let it toot (it comes back louder, then rots into a curse).
  "nag-xp":    { pool: "nag", name: "Pay It in XP", art: "spiral", worth: 2, tag: "", flavor: "Toot. Toot. Toooot.", text: (s, c) => "Pay " + D(c).xp + " XP. It stops tooting. (Hook rust)" },
  "nag-hp":    { pool: "nag", name: "Pay It in Blood", art: "spiral", worth: 2, tag: "", flavor: "It wants a little of you.", text: (s, c) => "Pay " + D(c).hp + " HP (never below 1). It stops. (Hook rust)" },
  "nag-gems":  { pool: "nag", name: "Pay a Supply", art: "spiral", worth: 2, tag: "", flavor: "Shiny things shut it up.", text: (s, c) => "Pay " + D(c).gems + " gems" + (c.purse < D(c).gems ? " (you have " + c.purse + ": 1 max breath instead)" : "") + ". It stops. (Hook rust)" },
  "nag-ignore":{ pool: "nag", name: "Let It Toot", art: "spiral", worth: 1, tag: "", flavor: "It has a very small kazoo and a very long memory.", text: (s, c) => (D(c).returns >= SEEDN.nag.maxReturns ? "It has had enough of you: it rots into a curse (max breath -1 until the door)." : "It follows you and comes back in " + SEEDN.nag.dueTurns + " turns, louder: every price +" + SEEDN.nag.louder + ".") },
  // THE MIRROR / THE RECKONING: it reads your last picks off the receipt and asks who you've been. Lie, and THE MIRROR KNOWS.
  "mirror-true":{ pool: "mirror", name: "Tell the Truth", art: "eye", worth: 3, tag: "", flavor: "It nods. It already knew.", text: (s, c) => "\"I have been " + (D(c).word || "Careful") + ".\" Settled honestly: dread -0.2, a quiet tooth." },
  "mirror-lie": { pool: "mirror", name: "Tell It Otherwise", art: "eye", worth: 3, tag: "", flavor: "Careful is how I live.", text: (s, c) => "\"" + (D(c).lieWord || "Careful") + " is how I live.\" (Your receipt says " + (D(c).word || "otherwise") + ".)" },
  "knows-admit":{ pool: "knows", name: "Admit It", art: "eye", worth: 3, tag: "", flavor: "The glass fogs, then clears.", text: () => "Admit it after all: " + SEEDN.mirror.knowsHp + " HP (never below 1), dread -0.1, a quiet tooth." },
  "knows-smash":{ pool: "knows", name: "Smash It", art: "hammer", worth: 3, tag: "", flavor: "Seven years of something.", text: () => "Smash the mirror: a curse (max breath -1 until the door). Marrow." },
  "knows-louder":{ pool: "knows", name: "Lie Louder", art: "teeth", worth: 1, tag: "", flavor: "CAREFUL IS HOW I LIVE.", text: () => "Exposed: -" + SEEDN.mirror.louderHp + " HP (never below 1), dread +0.4, a curse. The Nag remembers. Ash." },
  // SOMETHING FOLLOWS YOU (the shadow, now a thread): at 0 steps it catches you, and you choose what it takes.
  "caught-hp":  { pool: "caught", name: "Let It Take Blood", art: "hood", worth: 2, tag: "", flavor: "Cold fingers, warm price.", text: () => "It takes " + SEEDN.follower.catchHp + " HP (never below 1), then drops back " + NUMBERS.shadowReset + "." },
  "caught-curse":{ pool: "caught", name: "Let It Mark You", art: "candle", worth: 2, tag: "", flavor: "It leaves a thumbprint of frost.", text: () => "A curse instead (max breath -1 until the door). It drops back " + NUMBERS.shadowReset + "." },
  "caught-gems":{ pool: "caught", name: "Throw It Gems", art: "gem", worth: 2, tag: "", flavor: "It likes the shiny ones.", text: (s, c) => "Throw it " + SEEDN.follower.catchGems + " gems (you have " + c.purse + "). It drops back " + NUMBERS.shadowReset + "." },
  // THE LENDER and THE COLLECTOR (debt as a thread): loans grow 25% a wave; after 3 waves the collector comes.
  "lend-xp":    { pool: "break", name: "The Lender", art: "coin", worth: 3, tag: "credit", flavor: "Sign here. And here. And here.", text: () => "+" + SEEDN.debt.xpLoan + " XP now. Cost: an XP loan, +25% a wave; the collector comes in 3 waves (about " + Math.round(SEEDN.debt.xpLoan * Math.pow(SEEDN.debt.growth, SEEDN.debt.collectorWaves)) + " XP)." },
  "col-kind":   { pool: "collector", name: "Pay What You Owe", art: "coin", worth: 3, tag: "", flavor: "The ledger opens itself.", text: (s, c) => D(c).loan === "xp" ? "Pay " + D(c).owed + " XP (you have " + D(c).xp + "); what you can't pay leaves a curse." : "Pay " + D(c).owed + " gems (you have " + c.purse + "); what you can't pay becomes XP debt." },
  "col-xp":     { pool: "collector", name: "Pay It in XP", art: "stone", worth: 2, tag: "", flavor: "Experience is a currency too.", text: (s, c) => "Pay the " + D(c).owed + " gems as " + D(c).owed + " XP (XP never goes below 0)." },
  "col-hp":     { pool: "collector", name: "Pay in Blood", art: "jar", worth: 2, tag: "", flavor: "It weighs you by the pint.", text: (s, c) => "Pay up to " + SEEDN.debt.hpCap + " HP (never below 1); each HP pays " + SEEDN.debt.hpWorth + ". The rest becomes XP debt." },
  // IT'S ALL ON YOU: one pick decides it for everyone (math: bold 2.5x at 40% = break-even)
  "allon-safe": { pool: "allon", name: "Hold the Gate Shut Yourself", art: "crate", worth: 3, tag: "", flavor: "Your shoulder, the door, the night.", text: () => "A sure +" + SEEDN.allOnYou.safe + " gems." },
  "allon-bold": { pool: "allon", name: "Open the Old Spillway", art: "spiral", worth: 3, tag: "", flavor: "Nobody's tried it. Nobody came back to say.", text: (s, c) => Math.round(100 * allonP(c.luck)) + "% for +" + SEEDN.allOnYou.bold + " gems. Lose: -" + SEEDN.allOnYou.loseHp + " HP (never below 1) and a curse." },
  // SCARY CARDS (dealt into a LOOT pick at Off and darker): a luck coin, 50% +-10% a luck point, 15-85%
  "scary-knock":{ pool: "scary", name: "Knock on It", art: "crate", worth: 3, tag: "", flavor: "Knock knock. Who's there? Don't.", text: (s, c) => coinTxt(c) + " Heads: +4 gems. Tails: a curse." },
  "scary-step": { pool: "scary", name: "Step on It", art: "feet", worth: 3, tag: "", flavor: "It squelched. It shouldn't squelch.", text: (s, c) => coinTxt(c) + " Heads: next strike +2. Tails: bound (no Hold the Knife for " + SEEDN.bound.picks + " picks)." },
  "scary-carry":{ pool: "scary", name: "Carry It", art: "hood", worth: 3, tag: "", flavor: "It is lighter than it looks. It is looking.", text: (s, c) => coinTxt(c) + " Heads: max HP +2. Tails: a curse, and it rides along (dread +0.3)." },
  // THE FALL (from level 4) and THE STACK TOPPLES: the bad thing comes, you choose how it lands
  "fall-brace": { pool: "fall", name: "Brace", art: "shield", worth: 2, tag: "", flavor: "Knees soft. Teeth together.", text: () => "Your next " + SEEDN.fall.braceStrikes + " strikes hit 1 less. Marrow." },
  "fall-catch": { pool: "fall", name: "Catch the Edge", art: "fist", worth: 2, tag: "", flavor: "The block bites your fingers.", text: () => "-" + SEEDN.fall.catchHp + " HP (never below 1). Hook rust." },
  "fall-drop":  { pool: "fall", name: "Drop the Gems to Climb", art: "gem", worth: 2, tag: "", flavor: "Lighter pockets, lighter fall.", text: (s, c) => "-" + SEEDN.fall.dropGems + " gems (you have " + c.purse + ")." },
  "stack-drop": { pool: "stack", name: "Let It Fall", art: "coin", worth: 2, tag: "", flavor: "Gems everywhere. Under everything.", text: (s, c) => "Lose half your gems (" + Math.floor(c.purse / 2) + "). Marrow." },
  "stack-catch":{ pool: "stack", name: "Catch It", art: "crate", worth: 2, tag: "", flavor: "All of it. On you.", text: () => "Keep every gem: -" + SEEDN.stack.hp + " HP (never below 1) and a curse. Rendered fat." },
  // GOOD SEEDS: a kind pick plants one; a mouse you spared comes back carrying something
  "gift-hp":    { pool: "gift", name: "A Scrap of Salve", art: "jar", worth: 3, tag: "", flavor: "It sets it down and backs away.", text: () => "+" + SEEDN.gift.hp + " HP. A quiet tooth." },
  "gift-edge":  { pool: "gift", name: "A Whetstone Chip", art: "stone", worth: 3, tag: "", flavor: "Small, gritty, perfect.", text: () => "Your next " + SEEDN.gift.edgeStrikes + " strikes +" + SEEDN.gift.edge + ". A quiet tooth." },
  "gift-loom":  { pool: "gift", name: "To the Loom", art: "twine", worth: 3, tag: "", flavor: "It tugs your apron string.", text: () => "2 hits in 3: focus, +" + SEEDN.loom.winXp + " XP, a legend. Lose: " + SEEDN.loom.rollback + " picks undo." },
  // THE LOOM (minigame, t393u): an entry card at the wave break, and the prize pick
  "loom-go":    { pool: "loomcard", name: "Thread the Loom", art: "twine", worth: 3, tag: "", flavor: "A shuttle, a bar, a gold knot.", text: () => "2 hits in 3: focus, +" + SEEDN.loom.winXp + " XP, a legend. Lose: " + SEEDN.loom.rollback + " picks undo." },
  "legend-cleaver":{ pool: "legend", name: "Grandmother's Cleaver", art: "blade", worth: 6, tag: "", flavor: "It has done this before.", text: () => "Strikes +2 for the run." },
  "legend-hog": { pool: "legend", name: "The Whole Hog", art: "bone", worth: 6, tag: "", flavor: "Nothing wasted. Nothing.", text: () => "Max HP +3 and heal 3." },
  "legend-hook":{ pool: "legend", name: "The Golden Hook", art: "hook", worth: 6, tag: "", flavor: "It catches luck by the ear.", text: () => "Luck +2 (coins favor you), and the shadow goes back to the far end." },
  // THE SECOND GUESS (Newmann): after a T3+ pick, 3 seconds to swap it (the faces copy the cards' own art)
  "sg-keep":    { pool: "special", name: "Keep It", art: "knife", worth: 0, tag: "", flavor: "It's fine. It's fine.", text: () => "Keep your pick." },
  "sg-swap":    { pool: "special", name: "Swap It", art: "spiral", worth: 0, tag: "", flavor: "Or was it...", text: () => "Swap (dread +" + SEEDN.second.dread + "; the Nag remembers)." },
  // HOLD THE KNIFE: a last option on every pick (Newmann original)
  "hold-knife":{ pool: "none", name: "Hold the Knife", art: "knife", worth: 0, tag: "held", flavor: "Not yet. Not yet. Not...",
                 text: () => "Back next turn: every number +1, one more card. Cost: the shadow 1 closer." },
};
const D = (c) => (c && c.d) || {};
const allonP = (luck) => Math.max(SEEDN.luck.min, Math.min(SEEDN.luck.max, SEEDN.allOnYou.boldWin + SEEDN.luck.per * (luck || 0)));
const coinTxt = (c) => "Coin " + Math.round(100 * coinP(c.luck)) + "%" + ((c.luck || 0) > SEEDN.luck.useful ? " (capped: luck past +" + SEEDN.luck.useful + " is wasted)" : "") + ".";
export const PICK_TITLES = { stance: "How do you face it?", steel: "Steel yourself", kill: "It drops gems", level: "Level up", loot: "Loot", gasp: "Out of breath", shadow: "Something is behind you", break: "Wave break: bargain before the next room",
  nag: "The Nag", mirror: "The Mirror", knows: "THE MIRROR KNOWS", caught: "It caught you", collector: "The Collector", allon: "It's All on You", fall: "The Fall", stack: "The stack topples", gift: "A mouse you spared comes back", legend: "The Loom's prize: a legendary card" };
export const CHAIN_KINDS = ["nag", "mirror", "knows", "caught", "collector", "allon", "fall", "stack", "gift"];   // 5.2: fixed screens (every choice shown)
// slice 4 threads that chain into combos, which card ids pull each one, and the combo each makes
export const CHAINS = { shadow: { name: "The Shadow", combo: "combo-shadow" }, credit: { name: "On Credit", combo: "combo-credit" }, streak: { name: "Red Streak", combo: "combo-streak" }, held: { name: "Held Knife", combo: "combo-held" } };
export const STREAK_IDS = ["reckless", "bare-teeth", "lean-in"];
export function pullsOf(id) { if (id === "hold-knife") return ["held"]; const c = PICKS[id]; if (!c || c.pool === "combo") return []; const out = []; if (c.tag === "shadow") out.push("shadow"); if (c.tag === "credit") out.push("credit"); if (STREAK_IDS.includes(id)) out.push("streak"); return out; }
const POOL_IDS = {};
for (const [id, c] of Object.entries(PICKS)) if (c.pool !== "none" && c.pool !== "special") (POOL_IDS[c.pool] = POOL_IDS[c.pool] || []).push(id);
const FAMILY = { stance: "stance", kill: "spoils", level: "upgrade", loot: "loot", gasp: "gasp", shadow: "shadow", none: "refuse", break: "bargain", combo: "combo",
  nag: "reckoning", mirror: "reckoning", knows: "reckoning", caught: "shadow", collector: "debt", allon: "fate", scary: "fate", fall: "fate", stack: "fate", gift: "gift", loomcard: "loom", legend: "legend", special: "second" };
export const PICK_CARDS = Object.entries(PICKS).map(([id, c]) => ({ id, name: c.name, family: FAMILY[c.pool], art: c.art, text: c.text(0, { gems: 2, purse: 9, debt: 0, combo: 3 }) }));
export const PICK_FLAVOR = Object.fromEntries(Object.entries(PICKS).map(([id, c]) => [id, { art: c.art, flavor: c.flavor }]));
export const DEBT_FLAG = "your debt is paid", CALM_FLAG = "a calm stance";

export function makeSliceGame(opts) {
  const o = Object.assign({ width: 1280, height: 720 }, opts || {});
  function makeGame(env) {
    const { tapes } = env;
    const N = NUMBERS;
    // 1. Board (fence 14 / 18 wiring).
    // slice 4: which room of the run this game is, and what the last room handed over (null = a fresh run)
    const ROOM = Math.max(1, Math.min(N.rooms, env.room || o.room || 1)), CARRY = env.carry || o.carry || null;
    const level = createLevel(ROOMS[ROOM - 1].map, LEGEND);
    const board = createBoard(level, { tileSize: N.tileSize, diagonal: false, speed: N.freeSpeed, creatureNames: CREATURE_KINDS });
    board.setRange(N.range);
    board.setBreath(N.maxBreath);
    const hpOf = new Map();
    board.spawns("sausage").forEach((at, i) => { const id = SAUSAGES[i]; board.addCreature({ id, ...at }, { kind: "sausage" }); hpOf.set(id, N.sausageHp); });
    board.spawns("mouse").forEach((at, i) => { const id = MICE[i]; board.addCreature({ id, ...at }, { kind: "mouseSnooze" }); hpOf.set(id, N.mouseHp); });
    const S = {
      hp: N.heroHp, maxHp: N.heroHp, maxBreath: N.maxBreath, kills: 0, moved: false, screen: null, log: [],
      xp: 0, level: 0, purse: 0, debt: 0, shadow: N.shadowStart,
      strikeBonus: 0, nextStrike: 0, oil: 0, oilBonus: 0, guard: 0, tender: 0, leanIn: 0, twine: 0, reckless: false, thin: 0, echo: false,
      queue: [], open: null, held: null, web: false,
      count: { picks: 0, holds: 0, turns: 0, strikes: 0, byTrigger: {} },
      // slice 4: thread chains (pulls toward a combo), ready combos (3 or 4), the combos' running effects, and run totals
      chains: { shadow: 0, credit: 0, streak: 0, held: 0 }, ready: {}, frenzy: 0, tax: 0, taxWait: 0, pause: 0, hoard: 0,
      combos: [], pulls: { shadow: 0, credit: 0, streak: 0, held: 0 }, room: ROOM,
      // slice 5.1: the dread dial (0..10), its move log, the last floor bump, what was taken / dealt this run (card words speak back), room picks (the nudge)
      dread: 0, dreadSeq: 0, dreadLog: [], bump: null, taken: [], seen: [], roomPicks: 0, nudges: 0, hitTaken: false, cleanDone: false,
      // slice 5.2: seeds (decisions that come back as picks), curses, luck, focus, materials (promised), the receipt, the rollback ring, the Loom, the Second Guess
      seeds: [], seedN: 0, curses: [], curseSeq: 0, bound: 0, luck: 0, focus: 0, edge: 0, brace: 0, mats: {}, picksLog: [], receipt: [], receipts: [], swaps: 0, rb: [], decN: 0, rollbacks: [],
      dxp: 0, dxpSeq: 0, dxpLast: null, lvlKey: null, bonusLvl: 0, gemXp: 0, debtF: 0, debtAge: 0, debtLast: 0, xpLoan: null, stackT: 0, fallDone: false, allonDone: false, allonPlanted: false, loom: null, loomSeq: 0, loomLog: [], loomLast: null,
      sg: null, sgSeq: 0, settled: 0, waves: 0, lastCoin: null, coinSeq: 0, chainLog: [],
    };
    // the run so far (room 1: zeros). Every number that carries is copied in here; the room's own counts start at 0 and add on top.
    const RUN0 = CARRY ? clone(CARRY.run) : { picks: 0, holds: 0, turns: 0, strikes: 0, kills: 0, byTrigger: {}, rooms: [] };
    if (CARRY) {
      for (const k of ["hp", "maxHp", "maxBreath", "xp", "level", "purse", "debt", "shadow", "strikeBonus", "tender", "leanIn", "twine", "reckless", "thin", "echo", "frenzy", "pause", "hoard"]) if (CARRY[k] !== undefined) S[k] = clone(CARRY[k]);
      S.chains = clone(CARRY.chains); S.ready = clone(CARRY.ready); S.combos = clone(CARRY.combos); S.pulls = clone(CARRY.pulls);
      S.dread = CARRY.dread || 0; S.taken = clone(CARRY.taken || []); S.seen = clone(CARRY.seen || []);
      board.setBreath(Math.min(S.maxBreath, CARRY.breath !== undefined ? CARRY.breath : S.maxBreath));
      for (const k of ["seeds", "seedN", "curses", "curseSeq", "bound", "luck", "focus", "edge", "brace", "mats", "picksLog", "receipts", "swaps", "rb", "decN", "rollbacks", "debtF", "debtAge", "xpLoan",
        "stackT", "fallDone", "allonDone", "allonPlanted", "loomSeq", "loomLog", "settled", "waves", "coinSeq", "chainLog", "dxp", "dxpSeq", "gemXp", "bonusLvl"]) if (CARRY[k] !== undefined) S[k] = clone(CARRY[k]);
      S.debtLast = S.debt; if (S.debt > 0 && !(S.debtF >= S.debt)) S.debtF = S.debt;   // a carry from before 5.2 (or a hand-edited one) has no growth fraction
    }
    const note = (s) => { const last = S.log[S.log.length - 1]; if (last && last.text === s && last.turn === board.turn()) return; S.log.push({ turn: board.turn(), text: s }); if (S.log.length > 6) S.log.shift(); };
    // ---- slice 5.1: THE DREAD DIAL. Moved only by decisions (a card taken, a hold, a combo, a thread pulled tight, a debt paid, a clean room);
    // clamped to this room's ceiling; it never falls below the chapter floor (the door into this room, or level 6). A floor bump is a visible beat (S.bump).
    const dreadTier = () => tierOf(S.dread);
    const dreadFloor = () => Math.max(DREAD.floor[ROOM - 1], S.level >= DREAD.levelFloorAt ? DREAD.levelFloor : 0);
    const dreadCeil = () => Math.max(DREAD.ceiling[ROOM - 1], dreadFloor());
    function dreadLogPush(e) { S.dreadSeq++; e.seq = S.dreadSeq; e.turn = board ? board.turn() : 0; S.dreadLog.push(e); if (S.dreadLog.length > 8) S.dreadLog.shift(); if (o.trace) o.trace.push(Object.assign({ room: ROOM }, e)); }
    function dreadMove(delta, why) {
      if (!delta) return 0;
      const was = S.dread, v = r2(Math.max(dreadFloor(), Math.min(dreadCeil(), was + delta)));
      if (v === was) { dreadLogPush({ from: was, to: v, delta: 0, want: delta, why, capped: true }); return 0; }
      S.dread = v; dreadLogPush({ from: was, to: v, delta: r2(v - was), want: delta, why });
      return v - was;
    }
    function dreadBump(to, why) {
      if (S.dread >= to) return;
      const was = S.dread; S.dread = r2(to);
      dreadLogPush({ from: was, to: S.dread, delta: r2(S.dread - was), why, bump: true });
      S.bump = { seq: S.dreadSeq, from: was, to: S.dread, why };
      note("The dread can't stay below " + S.dread.toFixed(1) + " now (" + why + ").");
    }
    const nudgeOn = () => S.roomPicks > DREAD.nudgeAfter && S.dread < DREAD.nudgeBelow[ROOM - 1];
    const shadowWantsAt = () => (dreadTier() >= 3 ? 2 : 1);   // Dread tier: at 2 steps it already wants a pick (tuned: at Spoiled it cost the rookie a run, see NUMBERS.md)
    // ---- the TRAIL (glue, slice 2): the tile the Butcher just left. Blind mice follow it, one step behind him. ----
    const trail = { cur: null, left: null };
    const noteHero = () => {
      const h = board.hero();
      if (trail.cur && (trail.cur.tx !== h.tx || trail.cur.ty !== h.ty)) trail.left = { tx: trail.cur.tx, ty: trail.cur.ty };
      trail.cur = { tx: h.tx, ty: h.ty };
    };
    noteHero();
    const man = (a, b) => Math.abs(a.tx - b.tx) + Math.abs(a.ty - b.ty);
    const free = (tx, ty, self) => { if (board.isBlocked(tx, ty)) return false; const h = board.hero(); if (h.tx === tx && h.ty === ty) return false; const id = board.creatureAt(tx, ty); return id === null || id === self; };
    function mouseKind(c) {
      const h = board.hero();
      if (man(c, h) === 1) return "mouseBite";
      const t = trail.left;
      if (!t || (t.tx === c.tx && t.ty === c.ty)) return "mouseSnooze";
      const dx = t.tx - c.tx, dy = t.ty - c.ty;
      const tries = Math.abs(dx) >= Math.abs(dy) ? [["x", dx], ["y", dy]] : [["y", dy], ["x", dx]];
      for (const [axis, d] of tries) {
        if (!d) continue;
        const dir = axis === "x" ? (d > 0 ? "E" : "W") : (d > 0 ? "S" : "N");
        const [sx, sy] = DIRS[dir];
        if (free(c.tx + sx, c.ty + sy, c.id)) return "mouse" + dir;
      }
      return "mouseSnooze";
    }
    function sausageKind(c) {
      const h = board.hero(), dx = Math.sign(h.tx - c.tx), dy = Math.sign(h.ty - c.ty);
      const stepsOk = [[dx, 0], [0, dy]].filter(([x, y]) => x || y).some(([x, y]) => free(c.tx + x, c.ty + y, c.id));
      return stepsOk ? "sausage" : "sausageStuck";
    }
    const setMouseKinds = () => { for (const c of board.creatures()) { if (isMouse(c.id)) intents.kind(c.id, mouseKind(c)); else if (c.id === SAUSAGE) intents.kind(c.id, sausageKind(c)); } };

    // ---- 3-card picks: a second Card Engine (seeded from the fight seed) holds the pick cards and deals the offers ----
    const seedNum = typeof env.seed === "number" ? env.seed : 1;
    const picks = createCards({ seed: 1000 + (seedNum >>> 0), cards: clone(PICK_CARDS), pools: clone(POOL_IDS), swapLimit: 99 });
    if (CARRY) { picks.setFlag(DEBT_FLAG, S.debt === 0); picks.setFlag(CALM_FLAG, !S.reckless); }
    const won = () => board.creatures().length === 0;
    const queued = (kind) => S.queue.some((q) => q.kind === kind) || (S.open && S.open.p.kind === kind) || (S.held && S.held.p.kind === kind);
    function trigger(kind, data, title) {
      if (won() || S.hp <= 0) return;
      S.queue.push({ kind, stake: 0, title: title || PICK_TITLES[kind], data: data || {} });
    }
    // THE SHADOW (thread): some picks bring it closer; at 1 step it gets its own pick; at 0 it touches you.
    function shadowCloser(n, why) {
      if (n <= 0) return;
      if (S.echo) { S.echo = false; n += 1; why += ", and it remembered its name"; }
      S.shadow -= n;
      note("The shadow steps " + n + " closer (" + why + ").");
      if (S.shadow <= 0) {   // slice 5.2: SOMETHING FOLLOWS YOU: it catches you, and you choose what it takes (caught-hp is the old 2 HP)
        S.shadow = N.shadowReset;
        note("It caught you. Choose what it takes.");
        trigger("caught", {}, "It caught you: \"Something for my trouble.\"");
      } else if (S.shadow <= shadowWantsAt() && !queued("shadow")) trigger("shadow");
    }
    const shadowBack = (n) => { S.shadow = Math.min(N.shadowStart, S.shadow + n); };
    // gems: they pay the credit first, then go to the purse; every gem taken counts as XP
    function gainGems(g) {
      S.xp += g; S.gemXp += g;
      let left = g;
      if (S.debt > 0) { const pay = Math.min(S.debt, left); S.debt -= pay; left -= pay; note("You pay " + pay + " gems off your credit."); if (S.debt === 0) { picks.setFlag(DEBT_FLAG, true); note("Debt paid. The best cards unlock."); dreadMove(DREAD.payDebt, "a debt paid"); } }
      S.purse += left;
      levelCheck();
    }
    // XP only (slice 4: kills and room clears). A level reached on a room's last kill waits for the next door (levelCheck at room start).
    function gainXp(n) { S.xp += n; levelCheck(); }
    // DECISION XP (5.2, Splaze t404u): a resolved decision pays XP by its tier (the signal's weight), +1 for settling honestly, +2 for winning the Loom
    function decXp(n, why) { if (!(n > 0)) return; S.xp += n; S.dxp += n; S.dxpLast = { n, why, seq: ++S.dxpSeq, room: ROOM, turn: board.turn() }; levelCheck(); }
    // a level-up at most once a turn (5.2): the next waits for the next turn (betweenTurns) or the next door
    const lvlKeyNow = () => ROOM + ":" + S.count.turns;   // a frozen turn = one count (betweenTurns counts it first)
    function levelCheck() {
      // LEVEL UP FOR LEVELING UP (t407u): level 5 earns one free level (no XP), once a run, on a later turn than level 5 itself
      if (S.bonusLvl === 1 && !won() && S.hp > 0 && S.lvlKey !== lvlKeyNow() && S.level < N.levels.length) { S.bonusLvl = 2; S.level++; S.lvlKey = lvlKeyNow(); note("You leveled up so hard you leveled up again: level " + S.level + "."); rec("LEVEL UP FOR LEVELING UP: level " + S.level);
        trigger("level", { level: S.level, bonus: true }, SEEDN.levelBonus.title); }
      while (!won() && S.hp > 0 && S.level < N.levels.length && S.xp >= N.levels[S.level] && !(SEEDN.dxp.onePerTurn && S.lvlKey === lvlKeyNow())) { S.level++; S.lvlKey = lvlKeyNow(); trigger("level", { level: S.level }); if (S.level === SEEDN.levelBonus.at && !S.bonusLvl) S.bonusLvl = 1; shadowBack(SEEDN.levelShadowBack);   // 5.2: you grew, it lost your scent (the power curve: 3x the picks would otherwise walk the Shadow in) if (S.level >= DREAD.levelFloorAt) dreadBump(DREAD.levelFloor, "level " + S.level);
      if (S.level >= SEEDN.fall.level && !S.fallDone) { S.fallDone = true; trigger("fall", {}, "The Fall: the floor gives way under level " + S.level); } } }
    // gems a kill pick is worth (Small Steps thins the next kill by 1); spending the kill's gems clears the thinning
    function killGems(p) { const g = Math.max(0, (p.data.gems || 0) - S.thin); S.thin = 0; return g; }
    function payDebt(g) { const pay = Math.min(S.debt, g); S.debt -= pay; S.purse += g - pay; note("You pay " + pay + " gems off your credit."); if (S.debt === 0) { picks.setFlag(DEBT_FLAG, true); note("Debt paid. The best cards unlock."); dreadMove(DREAD.payDebt, "a debt paid"); } }
    function credit(n, what) { if (S.debt === 0) picks.setFlag(DEBT_FLAG, false); S.debt += n; note(what + " ON CREDIT: you owe " + S.debt + " gems. The best card on every pick is locked until you pay."); }
    function payOrCredit(price, what) {
      if (S.purse >= price) { S.purse -= price; note("You pay " + price + " gems for " + what + "."); return; }
      if (S.debt === 0) picks.setFlag(DEBT_FLAG, false);
      S.debt += price; note(what + " ON CREDIT: you owe " + S.debt + " gems. The best card on every pick is locked until you pay.");
    }
    const heal = (n) => { S.hp = Math.min(S.maxHp, S.hp + n); };
    const hurt = (n) => { S.hp = Math.max(0, S.hp - n); };
    const setMaxBreath = (m) => { S.maxBreath = Math.max(2, m); if (board.breath() > S.maxBreath) board.setBreath(S.maxBreath); screens.meter("breath", { style: "pips", value: board.breath(), max: S.maxBreath, label: "Breath" }); };
    const setMaxHp = (m) => { S.maxHp = Math.max(2, m); S.hp = Math.min(S.hp, S.maxHp); screens.meter("hp", { style: "bar", value: S.hp, max: S.maxHp, label: "Butcher" }); };
    const breath = (n) => board.setBreath(Math.min(S.maxBreath, Math.max(0, board.breath() + n)));

    // ================= slice 5.2: SEEDS AND THREADS (numbers: seeds.js SEEDN) =================
    // A seeded stream of its own (seeds, coins, headless Loom throws), so the fight's Replay rng and the pick deals are untouched by it.
    const T = o.test || env.test || {};
    const srng = seedRng(7000 + (seedNum >>> 0) * 31 + ROOM * 977 + S.decN);
    const SEED_NAME = { nag: "The Nag", allon: "It's All on You", gift: "A mouse comes back" };
    const rec = (text) => { S.receipt.push({ turn: board.turn(), text }); if (S.receipt.length > 40) S.receipt.shift(); };
    const chainLog = (kind, card, out) => { S.chainLog.push({ room: ROOM, turn: board.turn(), kind, card, out }); if (S.chainLog.length > 60) S.chainLog.shift(); };
    function mat(kind, why) {
      if (S.mats[kind]) return;
      S.mats[kind] = { why, room: ROOM, turn: board.turn() };
      note("Material promised: " + MATERIALS[kind].name + " (" + why + ")."); rec("material: " + MATERIALS[kind].name);
    }
    function settle(why) { dreadMove(SEEDN.settleDread, why); S.settled++; decXp(SEEDN.dxp.settle, "settled: " + why); }
    // CURSES (small, clear): each one is max breath -1 until the next room door; at most 3 (a 4th bites for 1 HP instead, never below 1)
    function curse(why) {
      if (S.curses.length >= SEEDN.curse.max) { const h = Math.max(0, Math.min(1, S.hp - 1)); hurt(h); note("No room for another curse: it bites instead (-" + h + " HP)."); rec("a curse with no room: -" + h + " HP"); return; }
      const was = S.maxBreath; setMaxBreath(S.maxBreath - 1);
      S.curses.push({ why, room: ROOM, cost: was - S.maxBreath, seq: ++S.curseSeq });
      note("CURSED (" + why + "): max breath -1 until the next door."); rec("cursed: " + why);
    }
    function addLuck(n, why) { S.luck += n; note("Luck +" + n + " (" + why + "): coins land your way " + Math.round(100 * coinP(S.luck)) + "%" + (S.luck > SEEDN.luck.useful ? " (capped: luck past +" + SEEDN.luck.useful + " is wasted)" : "") + "."); }
    function flip(p, what) {
      const forced = T.coins && T.coins.length ? T.coins.shift() : null;
      const win = forced !== null ? !!forced : srng() < p;
      S.lastCoin = { seq: ++S.coinSeq, p: r2(p), win, what, luck: S.luck };
      note("The coin (" + Math.round(100 * p) + "%): " + (win ? "HEADS." : "TAILS."));
      return win;
    }
    // bad chains live now: bad seeds + a debt + a loan + a wobbling stack (a random bad sprout waits while 3 are live)
    const badCount = () => S.seeds.filter((x) => x.bad).length + (S.debt > 0 ? 1 : 0) + (S.xpLoan ? 1 : 0) + (S.stackT >= SEEDN.stack.warnTurns ? 1 : 0);
    const sproutP = (base) => Math.min(0.95, (base === undefined ? SEEDN.sproutBase : base) + SEEDN.sproutTier * dreadTier());
    function plant(kind, data, why) {
      const bad = kind !== "gift";
      if (bad && badCount() >= SEEDN.badLive) return null;
      if (!bad && S.seeds.some((x) => x.kind === "gift")) return null;
      const due = kind === "allon" ? 2 : kind === "gift" ? SEEDN.gift.dueTurns : SEEDN.nag.dueTurns;
      const sd = { id: ++S.seedN, kind, bad, due, data: data || {}, room: ROOM, turn: board.turn(), returns: 0, sprouted: false, why };
      S.seeds.push(sd); rec("planted: " + SEED_NAME[kind] + " (" + why + ")");
      return sd;
    }
    function nagRemember(about) {
      const n = S.seeds.find((x) => x.kind === "nag" && !x.sprouted);
      if (n) { n.data.about = about; return n; }
      return plant("nag", { about }, about);
    }
    const seedOf = (p) => S.seeds.find((x) => x.id === (p.data && p.data.seed));
    const dropSeed = (sd) => { if (sd) S.seeds = S.seeds.filter((x) => x !== sd); };
    function sprout(sd) {
      if (won() || S.hp <= 0) return;
      sd.sprouted = true;
      const title = sd.kind === "gift" ? "A mouse you spared comes back, carrying something" : sd.kind === "allon" ? "It's All on You: the gate holds, or it doesn't" : PICK_TITLES[sd.kind];
      trigger(sd.kind, { seed: sd.id }, title);
    }
    // ON CREDIT / THE LENDER: a float under the whole-gem debt; +25% a wave; 3 waves and the collector comes
    function syncDebt() {
      if (S.debt === S.debtLast) return;
      if (S.debt === 0) { if (S.debtLast > 0 && !S.collecting) mat("salt", "a debt paid before the collector came"); S.debtF = 0; S.debtAge = 0; }
      else if (S.debt > S.debtLast) { if (S.debtLast === 0) S.debtAge = 0; S.debtF += S.debt - S.debtLast; }
      else S.debtF = Math.max(S.debt, S.debtF - (S.debtLast - S.debt));
      S.debtLast = S.debt;
    }
    function addXpLoan(n, why) { if (S.xpLoan) S.xpLoan.f += n; else S.xpLoan = { f: n, age: 0, why }; note("XP LOAN (" + why + "): you owe " + Math.round(S.xpLoan.f) + " XP. +25% a wave; the collector comes in " + (SEEDN.debt.collectorWaves - S.xpLoan.age) + " waves."); }
    const collectorQueued = (loan) => S.queue.some((q) => q.kind === "collector" && q.data.loan === loan) || (S.open && S.open.p.kind === "collector" && S.open.p.data.loan === loan);
    function wave(why) {
      S.waves++; syncDebt();
      const G = SEEDN.debt.growth, W = SEEDN.debt.collectorWaves;
      if (S.debt > 0) { S.debtF *= G; S.debt = Math.round(S.debtF); S.debtLast = S.debt; S.debtAge++; note("The debt grows 25% (" + why + "): you owe " + S.debt + " gems (wave " + S.debtAge + " of " + W + ")."); }
      if (S.xpLoan) { S.xpLoan.f *= G; S.xpLoan.age++; note("The loan grows 25%: you owe " + Math.round(S.xpLoan.f) + " XP (wave " + S.xpLoan.age + " of " + W + ")."); }
      if (S.debt > 0 && S.debtAge >= W && !collectorQueued("gems")) trigger("collector", { loan: "gems" }, "The Collector: \"Three waves. Pay up.\"");
      if (S.xpLoan && S.xpLoan.age >= W && !collectorQueued("xp")) trigger("collector", { loan: "xp" }, "The Collector: \"The Lender sends his regards.\"");
    }
    function collect(p, how) {
      const d = p.data, H = SEEDN.debt; let owed = d.owed; S.collecting = true;
      const hpPay = () => { const h = Math.max(0, Math.min(H.hpCap, S.hp - 1)); hurt(h); owed = Math.max(0, owed - h * H.hpWorth); return h; };
      let out;
      if (d.loan === "gems") {
        if (how === "kind") { const pay = Math.min(S.purse, owed); S.purse -= pay; owed -= pay; out = "paid " + pay + " gems"; settle("you paid the collector"); }
        else if (how === "xp") { const pay = Math.min(S.xp, owed); S.xp -= pay; owed -= pay; out = "paid " + pay + " XP"; }
        else out = "paid " + hpPay() + " HP";
        S.debt = 0; S.debtF = 0; S.debtAge = 0; S.debtLast = 0; picks.setFlag(DEBT_FLAG, true);
        if (owed > 0) addXpLoan(owed, "what the collector couldn't take");
      } else {
        if (how === "kind") { const pay = Math.min(S.xp, owed); S.xp -= pay; owed -= pay; out = "paid " + pay + " XP"; settle("you paid the collector"); }
        else { out = "paid " + hpPay() + " HP"; if (owed > 0) { const pay = Math.min(S.xp, owed); S.xp -= pay; owed -= pay; out += " and " + pay + " XP"; } }
        S.xpLoan = null;
        if (owed > 0) curse("the collector marked what you couldn't pay");
      }
      S.collecting = false;
      mat("ash", "the collector's ledger"); note("The Collector: " + out + "." + (owed > 0 ? " " + owed + " left over." : "")); rec("the collector: " + out);
      return out;
    }
    // THE LOOM (minigame): a shuttle crosses a bar; throw into the gold knot. 3 throws, 2 hits wins; the knot shrinks each throw.
    // Live (a person, main.js passes loomLive): Space throws. Headless (bots, tests): each throw rolls the profile's hit rate on srng.
    function startLoom(from) {
      const L = SEEDN.loom;
      const knots = L.knot.map((w) => ({ c: r2(0.08 + w / 2 + srng() * (0.84 - w)), w }));
      S.loomSeq++;
      S.loom = { seq: S.loomSeq, from, mode: o.loomLive ? "live" : "auto", t: 0, i: 0, hits: 0, misses: 0, throws: [], knots, x: 0, done: null, showT: 0, skill: o.loomSkill || "average" };
      note("The Loom (" + from + "): 3 throws at the gold knot. 2 hits wins."); rec("the Loom (" + from + ")");
      if (S.loom.mode === "auto") {
        const sk = L.skill[S.loom.skill] || L.skill.average, forced = T.loomHits ? T.loomHits[S.loomSeq - 1] : null;
        while (S.loom && !S.loom.done) { const i = S.loom.i; loomThrow(forced ? !!forced[i] : srng() < sk[i], null); }
        if (S.loom) finishLoom();
      }
    }
    function loomThrow(hit, x) {
      const L = S.loom, k = L.knots[L.i];
      L.throws.push({ hit, x: x === null ? null : r2(x), c: k.c, w: k.w }); L.i++;
      if (hit) L.hits++; else L.misses++;
      if (L.hits >= SEEDN.loom.need) L.done = "win"; else if (L.misses > SEEDN.loom.throws - SEEDN.loom.need) L.done = "loss";
      if (L.done) L.showT = SEEDN.loom.showTicks;
    }
    function finishLoom() {
      const L = S.loom; S.loom = null;
      const entry = { seq: L.seq, from: L.from, result: L.done, hits: L.hits, throws: L.throws, mode: L.mode, skill: L.skill, room: ROOM, turn: board.turn() };
      if (L.done === "win") {
        note("The Loom: " + L.hits + " hits. You win: focus +1, +" + SEEDN.loom.winXp + " XP, and a legendary pick."); rec("the Loom: WON");
        S.focus += SEEDN.loom.winFocus; gainXp(SEEDN.loom.winXp); decXp(SEEDN.dxp.loomWin, "you won the Loom");
        S.queue.unshift({ kind: "legend", stake: 0, title: PICK_TITLES.legend, data: {} });
      } else { rec("the Loom: LOST"); entry.rollback = rollback("the Loom: you missed the knot"); }
      S.loomLog.push(entry); S.loomLast = entry;
    }
    // THE ROLLBACK: before every decision (a pick, a strike, a turn) the run-state fields are saved in a ring; a Loom loss restores the one 25 decisions back.
    // The board, HP, the dread, curses, seeds and materials stay (the thread remembers): see GAPS.md.
    function snapshot(why) {
      S.decN++;
      const sv = {}; for (const k of ROLLBACK_FIELDS) sv[k] = S[k] === undefined ? undefined : clone(S[k]);
      sv.maxBreath = S.maxBreath + S.curses.reduce((t, c) => t + c.cost, 0);   // saved curse-free: curses stay through a rollback (and lift at their door)
      S.rb.push({ n: S.decN, why, room: ROOM, s: sv });
      if (S.rb.length > SEEDN.loom.rollback + 1) S.rb.shift();
    }
    function rollback(why) {
      const want = S.decN - SEEDN.loom.rollback;
      let snap = null; for (const r of S.rb) if (r.n <= want) snap = r;
      if (!snap) snap = S.rb[0];
      if (!snap) return null;
      const keys = ["xp", "level", "purse", "debt", "maxHp", "maxBreath", "strikeBonus", "luck", "shadow"];
      const before = {}; for (const k of keys) before[k] = S[k];
      for (const k of ROLLBACK_FIELDS) if (snap.s[k] !== undefined) S[k] = clone(snap.s[k]);
      S.maxBreath -= S.curses.reduce((t, c) => t + c.cost, 0);   // the curses live now still cost their breath
      S.debtLast = S.debt; picks.setFlag(DEBT_FLAG, S.debt === 0);
      setMaxHp(S.maxHp); setMaxBreath(S.maxBreath);
      const after = {}; for (const k of keys) after[k] = S[k];
      const rb = { seq: S.rollbacks.length + 1, from: S.decN, to: snap.n, back: S.decN - snap.n, room: ROOM, snapRoom: snap.room, why, before, after };
      S.rollbacks.push(rb); S.rb = S.rb.filter((r) => r.n <= snap.n);
      note("The Loom unravels " + rb.back + " decisions: XP " + before.xp + " -> " + after.xp + ", level " + before.level + " -> " + after.level + ", gems " + before.purse + " -> " + after.purse + ".");
      rec("rolled back " + rb.back + " decisions");
      return rb;
    }
    // THE SECOND GUESS (Newmann): after a T3+ pick (a level, a wave break, a legendary, a combo), 3 seconds to swap it; a swap costs dread and the Nag remembers
    const secondOk = (op, id) => !T.noSecond && !op.p.double && !op.p.only && id !== "loom-go" && (["level", "break", "legend"].includes(op.p.kind) || PICKS[id].pool === "combo");
    function openSecond(op, id) {
      const alts = op.items.filter((it) => !it.locked && it.card.id !== id && it.card.id !== "hold-knife" && it.card.id !== "loom-go").map((it) => it.card.id).slice(0, 3);
      if (!alts.length) return false;
      const ct = { gems: op.p.data.gems || 0, purse: S.purse, debt: S.debt, combo: 3, luck: S.luck };
      const cards = [{ id: "sg-keep", name: "Keep: " + PICKS[id].name, family: "second", art: "pick:" + id, tags: [], dread: 0, text: "Keep it: " + PICKS[id].text(op.p.stake, ct) }]
        .concat(alts.map((a, i) => ({ id: "sg-swap-" + (i + 1), name: "Swap: " + PICKS[a].name, family: "second", art: "pick:" + a, tags: [], dread: SEEDN.second.dread, text: PICKS[a].text(op.p.stake, ct) })));
      S.sg = { p: op.p, id, alts, ticks: SEEDN.second.ticks, total: SEEDN.second.ticks, seq: ++S.sgSeq };
      S.open = { p: { kind: "second", stake: 0, title: "Second guess?", data: {} }, items: cards.map((c) => ({ card: c, locked: false, unlock: null, worth: 0 })) };
      S.screen = { kind: "cards", trigger: "second", stake: 0, title: "Second guess? You took " + PICKS[id].name, cards: cards.map((c) => ({ id: c.id })), locked: [], second: { id, alts: alts.slice(), ticks: S.sg.ticks, total: S.sg.total } };
      screens.openCards(cards.map((c) => ({ card: c, locked: false, unlock: null })), { title: "Second guess? You took " + PICKS[id].name + "  (3 seconds, then it's kept)" });
      return true;
    }
    function resolveSecond(cardId, timeout) {
      const sg = S.sg; S.sg = null; if (!sg) return;
      if (!cardId || cardId === "sg-keep") { if (timeout) note("You let it ride: " + PICKS[sg.id].name + "."); applyPick(sg.p, sg.id); return; }
      const alt = sg.alts[Number(cardId.slice(8)) - 1] || sg.id;
      S.swaps++; dreadMove(SEEDN.second.dread, "a second guess");
      note("You swap " + PICKS[sg.id].name + " for " + PICKS[alt].name + ". Somewhere, a kazoo clears its throat.");
      rec("swapped " + PICKS[sg.id].name + " -> " + PICKS[alt].name);
      S.lastSwap = { from: sg.id, to: alt, seq: S.sgSeq };
      nagRemember("you swapped " + PICKS[sg.id].name + " for " + PICKS[alt].name);
      applyPick(sg.p, alt);
    }
    // the fixed chain screens: every choice is shown (no deal, no nudge, no combos, no credit lock, no Hold the Knife). The honest / safe card is always first.
    function chainIds(p) {
      switch (p.kind) {
        case "nag": return ["nag-xp", "nag-hp", "nag-gems", "nag-ignore"];
        case "mirror": return ["mirror-true", "mirror-lie"];
        case "knows": return ["knows-admit", "knows-smash", "knows-louder"];
        case "caught": return S.purse >= SEEDN.follower.catchGems ? ["caught-hp", "caught-curse", "caught-gems"] : ["caught-hp", "caught-curse"];
        case "collector": return p.data.loan === "xp" ? ["col-kind", "col-hp"] : ["col-kind", "col-xp", "col-hp"];
        case "allon": return ["allon-safe", "allon-bold"];
        case "fall": return S.purse >= SEEDN.fall.dropGems ? ["fall-brace", "fall-catch", "fall-drop"] : ["fall-brace", "fall-catch"];
        case "stack": return ["stack-drop", "stack-catch"];
        case "gift": return ["gift-hp", "gift-edge", "gift-loom"];
      }
      return [];
    }
    function openChain(p) {
      const d = p.data;
      if (p.kind === "nag") {
        const sd = seedOf(p), r = sd ? sd.returns : 0, L = SEEDN.nag.louder * r;
        Object.assign(d, { about: sd ? sd.data.about : "something", xp: SEEDN.nag.xp + L, hp: SEEDN.nag.hp + L, gems: SEEDN.nag.gems + L, returns: r });
        p.title = "The Nag" + (r ? " (louder x" + (r + 1) + ")" : "") + ": \"Toot! Remember " + d.about + "?\"";
      }
      if (p.kind === "collector") { d.owed = d.loan === "xp" ? Math.round(S.xpLoan ? S.xpLoan.f : 0) : S.debt; d.xp = S.xp; }
      const ids = chainIds(p), ctxt = { gems: 0, purse: S.purse, debt: S.debt, luck: S.luck, d };
      const items = ids.map((id) => ({ card: { id, name: PICKS[id].name, family: FAMILY[PICKS[id].pool], art: "pick:" + id, tags: [], dread: CARD_DREAD[id] || 0, text: PICKS[id].text(0, ctxt) }, locked: false, unlock: null, worth: PICKS[id].worth }));
      S.open = { p, items };
      S.count.picks++; S.count.byTrigger[p.kind] = (S.count.byTrigger[p.kind] || 0) + 1;
      for (const it of items) if (!S.seen.includes(it.card.id)) { S.seen.push(it.card.id); it.card.fresh = true; }
      S.screen = { kind: "cards", trigger: p.kind, stake: 0, title: p.title, cards: ids.map((id) => ({ id })), locked: [], chain: p.kind, data: clone(d) };
      screens.openCards(items.map((it) => ({ card: it.card, locked: false, unlock: null })), { title: p.title });
    }
    // the test hook (tests/chains.mjs): force chains at the room's start
    function forceChain(k) {
      switch (k) {
        case "nag": { const sd = plant("nag", { about: "Eat It Raw" }, "test") || nagRemember("Eat It Raw"); sd.due = 0; sprout(sd); break; }
        case "mirror": trigger("mirror", whoYouveBeen(S.picksLog.length >= 3 ? S.picksLog.slice(-SEEDN.mirror.last) : ["eat-raw", "take-gems", "eat-raw", "hoard"]), "The Mirror: \"Who have you been?\""); break;
        case "caught": trigger("caught"); break;
        case "collector": credit(6, "a test loan"); syncDebt(); S.debtAge = SEEDN.debt.collectorWaves - 1; wave("test"); break;
        case "lender": addXpLoan(SEEDN.debt.xpLoan, "a test loan"); S.xpLoan.age = SEEDN.debt.collectorWaves - 1; wave("test"); break;
        case "allon": trigger("allon", {}, "It's All on You: the gate holds, or it doesn't"); break;
        case "scary": trigger("loot", { scary: true }); break;
        case "fall": trigger("fall", {}, "The Fall: the floor gives way"); break;
        case "stack": S.purse = Math.max(S.purse, SEEDN.stack.pile); S.stackT = SEEDN.stack.turns; trigger("stack"); break;
        case "gift": { const sd = plant("gift", {}, "test"); if (sd) { sd.due = 0; sprout(sd); } break; }
        case "loom": startLoom("a test"); break;
        case "level": trigger("level", { level: S.level }); break;
        case "break": trigger("break", {}, "Wave break (test)"); break;
        case "curse": curse("a test"); break;
        case "knows": trigger("knows", whoYouveBeen(["eat-raw", "take-gems", "eat-raw", "hoard"]), "THE MIRROR KNOWS (test)"); break;
        case "bound": S.bound = SEEDN.bound.picks; break;
        case "bonus": if (!S.bonusLvl) { S.bonusLvl = 1; levelCheck(); } break;   // README frame: the level-up for leveling up, forced
      }
    }

    /** Open the next pick: Card Engine offer() deals 3 (+1 per held stake) seeded cards; the game adds locks, the held card and HOLD THE KNIFE. */
    function openPick(p) {
      if (CHAIN_KINDS.includes(p.kind)) return openChain(p);
      const ctxt = { gems: Math.max(0, (p.data.gems || 0) - (p.kind === "kill" ? S.thin : 0)), purse: S.purse, debt: S.debt, luck: S.luck };
      // THE LONG PAUSE (combo): the next pick lets you take 2; the second take reopens on what was left (p.only)
      if (S.pause && !p.only && p.kind !== "combo") { p.double = S.pause; p.stake += S.pause >= 4 ? 1 : 0; S.pause = 0; }
      const focus = !p.only && S.focus > 0 ? 1 : 0; if (focus) { S.focus--; note("Focus: this pick deals 1 more card."); }
      const ids = p.only ? p.only.slice() : picks.offer(p.kind, Math.min(POOL_IDS[p.kind].length, 3 + p.stake + focus)).map((c) => c.id);
      const tierNow = dreadTier();
      const face = (id) => PICKS[id].pool === "combo" ? ({ id, name: PICKS[id].name + (S.ready[PICKS[id].chain] >= N.chainBig ? " x4" : " x3"), family: "combo", art: "pick:" + id, tags: [PICKS[id].tag], dread: r2(DREAD.combo[S.ready[PICKS[id].chain] >= N.chainBig ? 1 : 0] + (id === "combo-shadow" ? DREAD.comboShadow : 0)),
        text: PICKS[id].text(0, Object.assign({}, ctxt, { combo: S.ready[PICKS[id].chain] })) }) : ({ id, name: nameFor(id, PICKS[id].name, tierNow) + (p.stake ? " +" + p.stake : ""), family: FAMILY[PICKS[id].pool], art: "pick:" + id, tags: PICKS[id].tag ? [PICKS[id].tag] : [], dread: id === "hold-knife" ? DREAD.hold : CARD_DREAD[id] || 0,
        text: PICKS[id].text(p.stake, ctxt) + (PICKS[id].price ? (S.purse >= PICKS[id].price ? " Price " + PICKS[id].price + " gems." : " Price " + PICKS[id].price + ": ON CREDIT.") : "") });
      let items = ids.map((id) => ({ card: face(id), locked: false, unlock: null, worth: PICKS[id].worth }));
      // slice 5.2 SCARY CARDS: a loot pick at Off or darker may deal one (a luck coin decides it); it takes the last slot
      if (p.kind === "loot" && !p.only && items.length && (p.data.scary || (dreadTier() >= SEEDN.scary.minTier && srng() < SEEDN.scary.base + SEEDN.scary.perTier * dreadTier()))) {
        const sid = POOL_IDS.scary[Math.floor(srng() * POOL_IDS.scary.length)]; const c = face(sid); c.scary = true;
        items[items.length - 1] = { card: c, locked: false, unlock: null, worth: PICKS[sid].worth };
      }
      // COMBOS (slice 4): a ready combo takes the slot of the last card dealt (the table stays at 5 cards or fewer; at least 1 regular card stays)
      const readyT = p.only ? [] : Object.keys(CHAINS).filter((t) => S.ready[t]).slice(0, Math.max(0, items.length - 1));
      if (readyT.length) items = items.slice(0, items.length - readyT.length);
      // slice 5.1 THE NUDGE: played so kindly that the dial lags? Then the deal always carries one dark card, honestly labeled (DARK on the card).
      if (!p.only && items.length >= 2 && nudgeOn() && !items.some((it) => (CARD_DREAD[it.card.id] || 0) >= DREAD.nudgeDark)) {
        const dealt = items.map((it) => it.card.id), pool = POOL_IDS[p.kind] || [];
        let best = null; for (const id of pool) if (!dealt.includes(id) && (CARD_DREAD[id] || 0) >= DREAD.nudgeDark && (!best || CARD_DREAD[id] > CARD_DREAD[best])) best = id;
        if (best) { const c = face(best); c.dark = true; items[items.length - 1] = { card: c, locked: false, unlock: null, worth: PICKS[best].worth, nudged: true }; S.nudges++; }
      }
      // RED STREAK (thread): the stance after Red Apron (id reckless) has Small Steps (id cautious) locked
      if ((p.kind === "stance") && S.reckless) for (const it of items) if (it.card.id === "cautious") { it.locked = true; it.unlock = { flag: CALM_FLAG }; }
      // ON CREDIT (thread): while you owe gems, the best live card on every pick is locked
      if (S.debt > 0) {
        const live = items.filter((it) => !it.locked);
        if (live.length > 1) { let best = live[0]; for (const it of live) if (it.worth > best.worth) best = it; best.locked = true; best.unlock = { flag: DEBT_FLAG }; best.credit = true; }
      }
      // combos go first on the table (never locked by credit) and stay ready until you take one
      const combos = readyT.map((t) => ({ card: face(CHAINS[t].combo), locked: false, unlock: null, worth: PICKS[CHAINS[t].combo].worth }));
      // order: combos, live cards, then HOLD THE KNIFE (until the cap; never at a wave break or a Long Pause second take), then locked cards
      const live = combos.concat(items.filter((it) => !it.locked)), dead = items.filter((it) => it.locked);
      const bound = S.bound > 0 && !p.only; if (bound) { S.bound--; note("Bound: no Hold the Knife on this pick."); }
      const hold = p.stake < N.stakeCap && p.kind !== "break" && p.kind !== "legend" && !p.only && !bound ? [{ card: face("hold-knife"), locked: false, unlock: null, worth: 0 }] : [];
      if (hold.length) hold[0].card.name = "Hold the Knife";
      // slice 5.2 THE LOOM, entry 1: the wave break always offers a throw at the Loom (instead of a bargain)
      const loomCard = p.kind === "break" && !p.only ? [{ card: face("loom-go"), locked: false, unlock: null, worth: PICKS["loom-go"].worth }] : [];
      // test harness only (tests / the room-3 dread measure): a "careful" player = the pinned bot with the live cards ordered lightest dread first
      if (T.careful) live.sort((x, y) => (PICKS[x.card.id].pool === "combo" ? -9 : x.card.dread || 0) - (PICKS[y.card.id].pool === "combo" ? -9 : y.card.dread || 0));   // combos still first (a careful player still cashes a ready combo)
      items = live.concat(loomCard, hold, dead);
      S.open = { p, items };
      S.count.picks++; S.count.byTrigger[p.kind] = (S.count.byTrigger[p.kind] || 0) + 1; S.roomPicks++;
      for (const it of items) if (it.card.id !== "hold-knife" && !S.seen.includes(it.card.id)) { S.seen.push(it.card.id); it.card.fresh = true; }   // fresh: first time you ever see it (display: the Dread words)
      // the fair view lists the cards a player can pick (locked ones sit at the right and cannot be picked)
      S.screen = { kind: "cards", trigger: p.kind, stake: p.stake, title: p.title, cards: items.filter((it) => !it.locked).map((it) => ({ id: it.card.id })), locked: dead.map((it) => it.card.id) };
      screens.openCards(items.map((it) => ({ card: it.card, locked: it.locked, unlock: it.unlock })), { title: p.title + (p.stake ? "  (held " + p.stake + "x: stakes +" + p.stake + ")" : "") + (p.double ? "  (The Long Pause: take 2)" : "") + (p.only ? "  (The Long Pause: your 2nd card)" : "") });
    }
    /** What each card does (the same numbers its text shows). */
    function applyPick(p, id) {
      const s = p.stake, tier0 = dreadTier();
      picks.pick(id);
      switch (id) {
        case "steady": breath(2 + s); shadowCloser(1, "it counted with you"); break;
        case "reckless": S.nextStrike += 1 + s; hurt(1); S.reckless = true; break;
        case "cautious": S.guard += 1 + s; breath(-1); S.thin += 1; break;
        case "pray": shadowBack(2 + s); breath(-1); S.echo = true; note("You say its name. It backs off, and it remembers."); break;
        case "bare-teeth": S.nextStrike += 2 + s; hurt(1); shadowCloser(1, "it saw the steel"); break;
        case "take-gems": gainGems(killGems(p) + s); shadowCloser(1, "it smelled your pocket"); break;
        case "scrap": { const g = Math.max(0, killGems(p) + s); if (S.debt > 0) payDebt(2 * g); else { S.purse += g; note("+" + g + " gems to spend (no XP)."); } break; }
        case "leave-it": killGems(p); shadowBack(2 + s); note("You leave the gems. The shadow stops to feed."); break;
        case "eat-raw": killGems(p); heal(2 + s); shadowCloser(2, "it liked how you eat"); break;
        case "hang-it": killGems(p); setMaxHp(S.maxHp + 1 + s); heal(1 + s); breath(-1); break;
        case "whetstone": S.strikeBonus += 1 + s; shadowCloser(1, "it followed the singing"); break;
        case "salve": heal(3 + s); setMaxBreath(S.maxBreath - 1); break;
        case "deep-breath": setMaxBreath(S.maxBreath + 2 + s); board.setBreath(S.maxBreath); setMaxHp(S.maxHp - 1); break;
        case "thick-apron": S.strikeBonus += 2 + s; credit(4, "the Borrowed Edge"); break;
        case "tenderizer": S.tender += 1 + s; shadowCloser(1, "the pounding carried"); break;
        case "lean-in": S.leanIn += 1 + s; hurt(1); break;
        case "cleaver-oil": payOrCredit(PICKS[id].price, "Cleaver Oil"); S.oil = 3; S.oilBonus = 1 + s; break;
        case "smelling-salts": payOrCredit(PICKS[id].price, "Smelling Salts"); setMaxBreath(S.maxBreath + 1 + s); board.setBreath(S.maxBreath); shadowBack(1); break;
        case "twine": payOrCredit(PICKS[id].price, "Butcher's Twine"); S.twine += 1 + s; break;
        case "lantern": payOrCredit(PICKS[id].price, "the Hooded Lantern"); shadowBack(3 + s); break;
        case "bone-saw": payOrCredit(PICKS[id].price, "the Bone Saw"); S.strikeBonus += 1 + s; break;
        case "salt-pouch": S.purse += 3 + s; credit(5, "the ledger"); break;
        case "push-on": breath(2 + s); hurt(1); break;
        case "hold-breath": breath(2 + s); shadowCloser(1, "you went still"); break;
        case "panic": { breath(3 + s); const r = Math.min(2, Math.floor(tapes.rng() * 3)); if (r === 0) { hurt(1); note("Panic costs you 1 HP."); } else if (r === 1) shadowCloser(2, "you panicked"); else { const g = Math.min(2, S.purse); S.purse -= g; note("Panic: you drop " + g + " gems."); } break; }
        case "bite-tongue": breath(3 + s); credit(2, "a borrowed breath"); break;
        case "call-out": breath(3 + s); shadowCloser(2, "it heard you"); break;
        case "run": if (board.breath() >= 2) breath(-2); else hurt(2); shadowBack(2 + s); break;
        case "hide": shadowBack(2 + s); S.nextStrike -= 1; break;
        case "feed": payOrCredit(3, "feeding the shadow"); shadowBack(3 + s); break;
        case "face": hurt(Math.max(1, 2 - s)); S.shadow = N.shadowStart; note("You turn and face it. It slinks to the far end."); break;
        case "bargain": S.purse = 0; setMaxHp(S.maxHp - 1); shadowBack(4 + s); break;
        // wave break (slice 4)
        case "restock": board.setBreath(S.maxBreath); S.purse += 3; shadowCloser(1, "it followed you to the stores"); break;
        case "mend": heal(3); payOrCredit(2, "Mend"); break;
        case "barter": if (S.debt > 0) { note("You barter meat for the ledger: " + S.debt + " gems of debt wiped."); S.debt = 0; picks.setFlag(DEBT_FLAG, true); dreadMove(DREAD.payDebt, "a debt paid"); } else S.purse += 4; setMaxHp(S.maxHp - 1); break;
        case "hoard": S.purse += 2; S.hoard = 1; shadowCloser(2, "it smelled the hoard"); break;
        case "whet": S.strikeBonus += 1; payOrCredit(3, "Whet the Blade"); break;
        case "bolt": hurt(1); S.shadow = N.shadowStart; note("You bolt the door. The shadow is at the far end, for now."); break;
        // combos (slice 4): the twist feeds the web
        case "combo-shadow": { const big = S.ready.shadow >= N.chainBig; const h = board.hero();
          const near = board.creatures().slice().sort((a, b) => man(a, h) - man(b, h) || (a.id < b.id ? -1 : 1)).slice(0, big ? 2 : 1);
          for (const c of near) hitCreature(c.id, big ? 3 : 2, "The shadow");
          S.shadow = big ? 1 : 2; if (S.shadow <= shadowWantsAt() && !queued("shadow")) trigger("shadow"); S.echo = true; note("It fights for you. Then it comes back, hungrier: " + S.shadow + " steps behind, next step a double."); break; }
        case "combo-credit": { const big = S.ready.credit >= N.chainBig;
          const tough = board.creatures().slice().sort((a, b) => (hpOf.get(b.id) || 0) - (hpOf.get(a.id) || 0) || (a.id < b.id ? -1 : 1)).slice(0, big ? 2 : 1);
          for (const c of tough) hitCreature(c.id, 4, "The creditors");
          const was = S.debt; if (S.debt === 0) picks.setFlag(DEBT_FLAG, false); S.debt = Math.max(big ? 4 : 3, 2 * S.debt); note("Debt Collector: your debt goes " + was + " -> " + S.debt + "."); break; }
        case "combo-streak": { const big = S.ready.streak >= N.chainBig; S.frenzy += big ? 2 : 1; S.taxN = big ? 3 : 2; note("Butcher's Frenzy: your next " + (big ? "2 strikes land" : "strike lands") + " twice."); break; }
        case "combo-held": { const big = S.ready.held >= N.chainBig; S.pause = big ? 4 : 3; shadowCloser(big ? 3 : 2, "it waited with you"); break; }
        // ---- slice 5.2 chains ----
        case "nag-xp": { const v = Math.min(S.xp, p.data.xp); S.xp -= v; nagPaid(p, v + " XP"); break; }
        case "nag-hp": { const v = Math.max(0, Math.min(p.data.hp, S.hp - 1)); hurt(v); nagPaid(p, v + " HP"); break; }
        case "nag-gems": if (S.purse >= p.data.gems) { S.purse -= p.data.gems; nagPaid(p, p.data.gems + " gems"); } else { setMaxBreath(S.maxBreath - 1); nagPaid(p, "1 max breath"); } break;
        case "nag-ignore": { const sd = seedOf(p); if (!sd) break;
          if (sd.returns >= SEEDN.nag.maxReturns) { dropSeed(sd); curse("the Nag rotted into a curse"); mat("ash", "the Nag rotted"); chainLog("nag", id, "rotted into a curse"); }
          else { sd.returns++; sd.due = SEEDN.nag.dueTurns; sd.sprouted = false; note("You let it toot. It follows you, louder."); chainLog("nag", id, "comes back louder"); } break; }
        case "mirror-true": settle("you told the mirror the truth"); mat("tooth", "the truth, to the mirror"); chainLog("mirror", id, "admitted: " + p.data.word); break;
        case "mirror-lie": S.queue.unshift({ kind: "knows", stake: 0, title: "THE MIRROR KNOWS: \"You have been " + p.data.word + ". I have your receipt.\"", data: clone(p.data) }); note("The glass laughs."); chainLog("mirror", id, "lied: " + p.data.lieWord); break;
        case "knows-admit": { const v = Math.max(0, Math.min(SEEDN.mirror.knowsHp, S.hp - 1)); hurt(v); dreadMove(-0.1, "you admitted it after all"); mat("tooth", "the truth, late"); chainLog("knows", id, "-" + v + " HP"); break; }
        case "knows-smash": curse("you smashed the mirror"); mat("marrow", "the mirror's frame"); chainLog("knows", id, "a curse"); break;
        case "knows-louder": { const v = Math.max(0, Math.min(SEEDN.mirror.louderHp, S.hp - 1)); hurt(v); curse("exposed by the mirror"); mat("ash", "exposed by the mirror"); nagRemember("your lie to the mirror"); chainLog("knows", id, "exposed: -" + v + " HP, a curse"); break; }
        case "caught-hp": { const v = Math.max(0, Math.min(SEEDN.follower.catchHp, S.hp - 1)); hurt(v); S.hitTaken = true; note("It takes " + v + " HP and drops back " + N.shadowReset + "."); chainLog("caught", id, "-" + v + " HP"); break; }   // never below 1, like every chain's HP price (5.2 fix: the bots died to it)
        case "caught-curse": curse("the shadow marked you"); chainLog("caught", id, "a curse"); break;
        case "caught-gems": S.purse = Math.max(0, S.purse - SEEDN.follower.catchGems); note("It takes the gems and drops back."); chainLog("caught", id, "-4 gems"); break;
        case "lend-xp": gainXp(SEEDN.debt.xpLoan); addXpLoan(SEEDN.debt.xpLoan, "the Lender"); break;
        case "col-kind": chainLog("collector", id, collect(p, "kind")); break;
        case "col-xp": chainLog("collector", id, collect(p, "xp")); break;
        case "col-hp": chainLog("collector", id, collect(p, "hp")); break;
        case "allon-safe": S.purse += SEEDN.allOnYou.safe; S.allonDone = true; dropSeed(seedOf(p)); note("You hold the gate yourself: +" + SEEDN.allOnYou.safe + " gems."); chainLog("allon", id, "+4 gems"); break;
        case "allon-bold": { S.allonDone = true; dropSeed(seedOf(p));
          if (flip(allonP(S.luck), "the spillway")) { S.purse += SEEDN.allOnYou.bold; mat("knuckle", "the spillway held"); chainLog("allon", id, "WON +10 gems"); }
          else { const v = Math.max(0, Math.min(SEEDN.allOnYou.loseHp, S.hp - 1)); hurt(v); curse("it was all on you, and it fell"); mat("fat", "the spillway broke"); chainLog("allon", id, "LOST -" + v + " HP, a curse"); }
          addLuck(1, "you were brave"); break; }
        case "scary-knock": if (flip(coinP(S.luck), "the knock")) { S.purse += 4; mat("knuckle", "a lucky knock"); chainLog("scary", id, "heads +4 gems"); } else { curse("it knocked back"); mat("fat", "it knocked back"); chainLog("scary", id, "tails: a curse"); } break;
        case "scary-step": if (flip(coinP(S.luck), "the step")) { S.nextStrike += 2; mat("knuckle", "a lucky step"); chainLog("scary", id, "heads: next strike +2"); } else { S.bound = SEEDN.bound.picks; note("BOUND: no Hold the Knife on your next " + SEEDN.bound.picks + " picks."); rec("bound"); mat("fat", "it squelched"); chainLog("scary", id, "tails: bound"); } break;
        case "scary-carry": if (flip(coinP(S.luck), "the carry")) { setMaxHp(S.maxHp + 2); heal(2); mat("knuckle", "a lucky carry"); chainLog("scary", id, "heads: max HP +2"); } else { curse("it rides along"); dreadMove(0.3, "it rides along"); mat("fat", "it rides along"); chainLog("scary", id, "tails: a curse"); } break;
        case "fall-brace": S.brace = SEEDN.fall.braceStrikes; mat("marrow", "the fall, braced"); chainLog("fall", id, "next 3 strikes -1"); break;
        case "fall-catch": { const v = Math.max(0, Math.min(SEEDN.fall.catchHp, S.hp - 1)); hurt(v); mat("rust", "the edge you caught"); chainLog("fall", id, "-" + v + " HP"); break; }
        case "fall-drop": S.purse = Math.max(0, S.purse - SEEDN.fall.dropGems); chainLog("fall", id, "-4 gems"); break;
        case "stack-drop": { const g = Math.floor(S.purse / 2); S.purse -= g; S.stackT = 0; mat("marrow", "the toppled stack"); note("The stack falls: -" + g + " gems."); chainLog("stack", id, "-" + g + " gems"); break; }
        case "stack-catch": { const v = Math.max(0, Math.min(SEEDN.stack.hp, S.hp - 1)); hurt(v); curse("you caught the whole stack"); S.stackT = 0; mat("fat", "the stack you caught"); chainLog("stack", id, "-" + v + " HP, a curse"); break; }
        case "gift-hp": heal(SEEDN.gift.hp); giftDone(p, id); break;
        case "gift-edge": S.edge += SEEDN.gift.edgeStrikes; giftDone(p, id); break;
        case "gift-loom": giftDone(p, id); startLoom("a mouse's gift"); break;
        case "loom-go": startLoom("the wave break"); break;
        case "legend-cleaver": S.strikeBonus += 2; break;
        case "legend-hog": setMaxHp(S.maxHp + 3); heal(3); break;
        case "legend-hook": S.luck += 2; S.shadow = N.shadowStart; note("The Golden Hook: luck +2, and the shadow is at the far end."); break;
      }
      // slice 5.1: the card's own dread value; a combo (T4) weighs more; at Dread every T4+ decision brings the shadow 1 closer
      if (PICKS[id].pool === "combo") { const big = S.ready[PICKS[id].chain] >= N.chainBig; dreadMove(DREAD.combo[big ? 1 : 0] + (id === "combo-shadow" ? DREAD.comboShadow : 0), PICKS[id].name); if (tier0 >= 3 && id !== "combo-shadow") shadowCloser(1, "it follows the big ones"); }
      else dreadMove(CARD_DREAD[id] || 0, PICKS[id].name);
      if (!S.taken.includes(id)) S.taken.push(id);
      // slice 4 chains: each pull on a thread counts toward its combo (3 = ready, a 4th before you take it = the x4)
      if (PICKS[id].pool === "combo") { const t = PICKS[id].chain; S.combos.push({ id, name: PICKS[id].name, size: S.ready[t], room: ROOM, turn: board.turn() }); delete S.ready[t]; S.chains[t] = 0; }
      else for (const t of pullsOf(id)) pull(t);
      if (p.kind === "stance" && id !== "reckless") { if (S.reckless) picks.setFlag(CALM_FLAG, true); S.reckless = false; }
      if (p.kind === "stance" && id === "reckless") picks.setFlag(CALM_FLAG, false);
      note("You pick " + PICKS[id].name + (s ? " +" + s : "") + ".");
      // slice 5.2: the receipt, the mirror's record, and the seeds this pick plants
      rec((CHAIN_KINDS.includes(p.kind) ? PICK_TITLES[p.kind] + ": " : "") + PICKS[id].name + (s ? " +" + s : ""));
      if (!CHAIN_KINDS.includes(p.kind)) {
        S.picksLog.push(id); if (S.picksLog.length > 30) S.picksLog.shift();
        const dv = CARD_DREAD[id] || 0;
        if (dv >= 0.3 && p.kind !== "legend" && srng() < sproutP()) plant("nag", { about: PICKS[id].name }, PICKS[id].name);
        if ((dv < 0 || id === "mirror-true") && srng() < SEEDN.gift.chance) plant("gift", { about: PICKS[id].name }, PICKS[id].name);
        if (PICKS[id].pool === "combo" && !S.allonDone && !S.allonPlanted && srng() < sproutP(SEEDN.allOnYou.sproutBase)) { if (plant("allon", {}, PICKS[id].name)) S.allonPlanted = true; }
        if (id === "face" || id === "bolt") addLuck(1, "you faced it");
      }
      decXp(decisionXp(decisionWeight(p.data && p.data.bonus ? "level-bonus" : p.kind, id, PICKS[id].pool)), (PICK_TITLES[p.kind] || p.kind) + ": " + PICKS[id].name);   // 5.2 decision XP: T2 +1, T3 +2, T4 +3
    }
    function nagPaid(p, what) { dropSeed(seedOf(p)); settle("you paid the Nag"); mat("rust", "you shut the Nag up"); note("You pay " + what + ". The kazoo goes quiet."); chainLog("nag", "paid", what); }
    function giftDone(p, id) { dropSeed(seedOf(p)); mat("tooth", "a mouse came back"); chainLog("gift", id, "a gift"); }
    function pull(t) {
      S.pulls[t]++;
      S.chains[t] = Math.min(N.chainBig, S.chains[t] + 1);
      if (S.chains[t] >= N.chain && (S.ready[t] || 0) < S.chains[t]) { if (!S.ready[t]) dreadMove(DREAD.chainReady, CHAINS[t].name + " pulled tight"); S.ready[t] = S.chains[t]; note(CHAINS[t].name + " x" + S.chains[t] + ": " + PICKS[CHAINS[t].combo].name + " joins your next pick."); }
    }
    // a hit that is not a strike (combos): the same kill path as a strike, so kills still drop gems
    function hitCreature(id, dmg, who) {
      if (!hpOf.has(id) || !board.creature(id)) return;
      hpOf.set(id, hpOf.get(id) - dmg);
      note(who + " hits the " + (NAMES[id] || id) + " for " + dmg + ".");
      if (hpOf.get(id) <= 0) {
        board.removeCreature(id); hpOf.delete(id); S.kills++; note("The " + (NAMES[id] || id) + " is done."); gainXp(N.killXp);
        trigger("kill", { gems: (isMouse(id) ? N.gemsMouse : N.gemsSausage) + S.tender, who: id });
      }
    }
    // ---- input from the Screens tool: picks and the M "web" screen ----
    const view = { x: 0, y: 0, scale: 16, width: o.width, height: o.height };
    const screens = createScreens({ width: o.width, height: o.height, art: o.art || undefined });
    screens.meter("breath", { style: "pips", value: board.breath(), max: S.maxBreath, label: "Breath" });   // slice 4: max breath may carry in
    screens.meter("hp", { style: "bar", value: S.hp, max: S.maxHp, label: "Butcher" });
    screens.on("pick", (e) => {
      if (e.kind !== "cards") return;
      if (S.web) { S.web = false; S.screen = null; return; }
      const op = S.open; S.open = null; S.screen = null;
      if (!op) return;
      if (op.p.kind === "second") { resolveSecond(e.card, false); return; }
      snapshot("pick");
      if (op.p.double && e.card !== "hold-knife") {   // The Long Pause: the rest of this offer comes straight back for a 2nd card
        const rest = op.items.filter((it) => !it.locked && it.card.id !== e.card && it.card.id !== "hold-knife" && PICKS[it.card.id].pool !== "combo").map((it) => it.card.id);
        if (rest.length) S.queue.unshift({ kind: op.p.kind, stake: op.p.stake, title: op.p.title, data: op.p.data, only: rest });
      }
      if (e.card === "hold-knife") {
        S.count.holds++; pull("held");
        S.held = { p: { kind: op.p.kind, stake: op.p.stake + 1, title: op.p.title, data: op.p.data, double: op.p.double }, turn: board.turn(), tick: 0 };
        dreadMove(DREAD.hold, "you held the knife");
        note("You hold the knife. " + op.p.title + " comes back next turn, bigger.");
        shadowCloser(1, "you held the knife");
        rec("held the knife on " + op.p.title);
        return;
      }
      if (secondOk(op, e.card) && openSecond(op, e.card)) return;
      applyPick(op.p, e.card);
    });
    screens.on("cancel", () => { if (S.web) { S.web = false; S.screen = null; } });
    function threads() {
      const out = [];
      if (S.shadow < N.shadowStart) out.push({ id: "shadow", name: "Something follows you", short: S.shadow + " step" + (S.shadow === 1 ? "" : "s") + " behind you", text: S.shadow + " step" + (S.shadow === 1 ? "" : "s") + " behind you" + (S.shadow <= shadowWantsAt() ? ". It wants a pick." : ".") + " At 0 it catches you, and you choose what it takes.", art: "hood" });
      if (S.debt > 0) out.push({ id: "credit", name: "On credit", short: "owe " + S.debt + ", wave " + S.debtAge + "/" + SEEDN.debt.collectorWaves + ": best cards locked", text: "you owe " + S.debt + " gems (+25% a wave; the collector comes after " + SEEDN.debt.collectorWaves + " waves, this is wave " + S.debtAge + "). The best card on every pick is locked.", art: "coin" });
      for (const sd of S.seeds) out.push({ id: "seed-" + sd.kind, name: SEED_NAME[sd.kind], short: sd.sprouted ? "here now" : "back in " + sd.due + " turn" + (sd.due === 1 ? "" : "s"), text: SEED_NAME[sd.kind] + (sd.kind === "nag" ? " remembers " + sd.data.about : sd.kind === "gift" ? " (you spared it: " + (sd.data.about || "a kind pick") + ")" : "") + ": back in " + sd.due + " turns.", art: sd.kind === "gift" ? "jar" : sd.kind === "nag" ? "spiral" : "crate", bad: sd.bad });
      if (S.xpLoan) out.push({ id: "loan", name: "The Lender's loan", short: "owe " + Math.round(S.xpLoan.f) + " XP, wave " + S.xpLoan.age + "/" + SEEDN.debt.collectorWaves, text: "You owe the Lender " + Math.round(S.xpLoan.f) + " XP (+25% a wave). The collector comes after " + SEEDN.debt.collectorWaves + " waves.", art: "coin", bad: true });
      if (S.curses.length) out.push({ id: "curse", name: "Cursed", short: "x" + S.curses.length + ": max breath -" + S.curses.length + " until the door", text: S.curses.map((c) => c.why).join("; ") + ". Each: max breath -1 until the next room door.", art: "candle", bad: true });
      if (S.stackT >= SEEDN.stack.warnTurns) out.push({ id: "stack", name: "The stack wobbles", short: "topples in " + Math.max(0, SEEDN.stack.turns - S.stackT) + " turns", text: S.purse + " gems in one pile. Spend below " + SEEDN.stack.pile + " or it topples.", art: "gem", bad: true });
      if (S.bound) out.push({ id: "bound", name: "Bound", short: "no Hold the Knife: " + S.bound + " pick" + (S.bound > 1 ? "s" : ""), text: "No Hold the Knife on your next " + S.bound + " picks.", art: "twine", bad: true });
      if (S.reckless) out.push({ id: "reckless", name: "Red streak", short: "Small Steps locked next stance", text: "You wore the Red Apron. Small Steps is locked at your next stance.", art: "blade" });
      if (S.thin > 0) out.push({ id: "thin", name: "Thin pickings", short: "next kill drops " + S.thin + " fewer gem" + (S.thin > 1 ? "s" : ""), text: "You took Small Steps. Your next kill drops " + S.thin + " fewer gem" + (S.thin > 1 ? "s" : "") + ".", art: "gem" });
      if (S.echo) out.push({ id: "echo", name: "It remembers", short: "its next step is a double", text: "You said its name. The next time the shadow steps closer, it steps 1 more.", art: "candle" });
      if (S.held) out.push({ id: "held", name: "Held knife", short: "returns next turn, stakes +" + S.held.p.stake, text: S.held.p.title + " comes back next turn, stakes +" + S.held.p.stake + ".", art: "knife" });
      if (S.frenzy) out.push({ id: "reckless", name: "Butcher's frenzy", short: "next " + (S.frenzy > 1 ? S.frenzy + " strikes land" : "strike lands") + " twice", text: "Your next " + (S.frenzy > 1 ? S.frenzy + " strikes land" : "strike lands") + " twice. Then -" + (S.taxN || 2) + " breath.", art: "blade" });
      if (S.tax) out.push({ id: "reckless", name: "Frenzy's bill", short: "-" + S.tax + " breath next turn", text: "The frenzy is over. Next turn: -" + S.tax + " breath.", art: "blade" });
      if (S.pause) out.push({ id: "held", name: "The long pause", short: "next pick: take 2", text: "Your next pick lets you take 2 cards" + (S.pause >= 4 ? " at stakes +1" : "") + ".", art: "knife" });
      if (S.hoard) out.push({ id: "credit", name: "The hoard", short: "purse grows by half at the break", text: "At the next wave break your purse grows by half.", art: "coin" });
      if (!S.held && S.open && S.open.p.stake) out.push({ id: "held", name: "Held knife", short: "this pick: stakes +" + S.open.p.stake, text: "this pick is held " + S.open.p.stake + "x: stakes +" + S.open.p.stake + ".", art: "knife" });
      return out;
    }
    // slice 4: the chain progress per thread (what the HUD and the M web draw as a ripple map)
    function chainView() {
      return Object.keys(CHAINS).map((t) => ({ id: t, name: CHAINS[t].name, pulls: S.chains[t], need: N.chain, big: N.chainBig, ready: S.ready[t] || 0, combo: PICKS[CHAINS[t].combo].name, comboId: CHAINS[t].combo }));
    }
    function openWeb() {
      const th = threads();
      // the web (slice 4): one card per chain (its ripple map is painted in the art window), then the live threads that don't chain
      const chainCards = chainView().map((c) => ({ id: "chain-" + c.id, name: c.name + "  " + Math.min(c.pulls, c.need) + "/" + c.need, family: "story", art: "chain:" + c.id + ":" + c.pulls + ":" + c.ready,
        text: c.ready ? c.combo + " x" + c.ready + " is in your next pick." : "Pulled " + c.pulls + " of " + c.need + ". At " + c.need + ": " + c.combo + " joins your next pick (x" + c.big + " if you pull once more first)." }));
      const other = th.filter((t) => !["shadow", "credit", "reckless", "held"].includes(t.id) || /frenzy|bill|pause|hoard/.test(t.name)).slice(0, 2);
      const live = th.filter((t) => ["shadow", "credit", "reckless", "held"].includes(t.id) && !/frenzy|bill|pause|hoard/.test(t.name));
      for (const cc of chainCards) { const t = live.find((x) => x.id === (cc.id === "chain-streak" ? "reckless" : cc.id.slice(6))); if (t) cc.text = "Now: " + t.short + ". " + cc.text; }
      const cards = chainCards.concat(other.map((t) => ({ id: "thread-" + t.id, name: t.name, text: t.text, family: "story", art: t.art })));
      S.web = true; S.screen = { kind: "web", cards: [] };
      screens.openCards(cards, { title: "The web: threads and chains  (any key closes)", cancel: true });
    }

    board.on("enterTile", (e) => {
      if (e.who !== "hero") return;
      S.moved = true; noteHero();
      if (e.type === "loot") { board.setTileType(e.tx, e.ty, "floor"); trigger("loot"); }
    });
    board.on("betweenTurns", () => {
      if (!S.moved && board.breath() < S.maxBreath) board.addBreath(N.breathBack);
      S.moved = false; setMouseKinds(); S.count.turns++;
      if (S.tax) { if (S.taxWait > 0) S.taxWait--; else { breath(-S.tax); note("The frenzy's bill: -" + S.tax + " breath."); S.tax = 0; } }
      if (board.mode() === "turn" && board.turn() % N.steelEvery === 0) trigger("stance", {}, PICK_TITLES.steel);
      // slice 5.2: a turn is a decision (the rollback ring); seeds count down; every 6th frozen turn is a wave (loans grow); a big stack wobbles
      snapshot("turn"); levelCheck();   // 5.2: a level held back by the one-a-turn rule lands now
      for (const sd of S.seeds.slice()) if (!sd.sprouted && --sd.due <= 0) sprout(sd);
      if (board.mode() === "turn" && board.turn() % SEEDN.debt.waveEvery === 0) wave("a wave");
      if (S.purse >= SEEDN.stack.pile) { S.stackT++; if (S.stackT === SEEDN.stack.warnTurns) note("Your stack of gems wobbles. Spend some, or it topples in " + (SEEDN.stack.turns - SEEDN.stack.warnTurns) + " turns.");
        if (S.stackT >= SEEDN.stack.turns && !queued("stack")) trigger("stack", {}, "The stack topples: " + S.purse + " gems, all at once"); } else S.stackT = 0;
      if (ROOM === N.rooms && board.mode() === "turn" && board.turn() === SEEDN.allOnYou.guaranteeTurn && !S.allonDone && !queued("allon") && !S.seeds.some((x) => x.kind === "allon")) trigger("allon", {}, "It's All on You: the gate holds, or it doesn't");
    });
    board.on("freeze", () => { noteHero(); setMouseKinds(); if (!queued("stance")) trigger("stance"); });
    board.on("outOfBreath", () => { if (board.mode() === "turn" && board.breath() <= 0 && !queued("gasp")) trigger("gasp"); });
    // 2. Turn Intents (fence 18): it takes the board's one chooseStep slot.
    const intents = createTurnIntents({ kinds: clone(KINDS), menu: clone(MENU), rng: () => tapes.rng(), tier: 0 });
    intents.attach(board, { fallback: () => "wait" });
    intents.on("hit", (e) => {
      let d = e.effect && e.effect.params && typeof e.effect.params.dmg === "number" ? e.effect.params.dmg : 1;
      if (isMouse(e.id) && S.twine) d = Math.max(1, d - S.twine);
      let g = "";
      if (S.guard > 0) { const cut = Math.min(S.guard, d); d -= cut; S.guard = 0; g = " (Small Steps took " + cut + ")"; }
      if (d > 0) S.hitTaken = true;
      hurt(d); note((NAMES[e.id] || e.id) + "'s " + (KINDS[e.kind] ? KINDS[e.kind].label : e.kind) + " hits you for " + d + g + ".");
    });
    intents.on("dodge", (e) => note("You slip the " + (NAMES[e.id] || e.id) + "'s " + (KINDS[e.kind] ? KINDS[e.kind].label : e.kind) + "."));
    const drift = (c, b, dt, tx, ty, speed) => {
      const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), s = speed * dt;
      if (d < 1e-9) return null;
      const mx = (dx / d) * s, my = (dy / d) * s, ok = (x, y) => !b.isBlocked(Math.floor(x / b.tileSize), Math.floor(y / b.tileSize));
      for (const [x, y] of [[c.x + mx, c.y + my], [c.x + (mx ? Math.sign(mx) * s : 0), c.y], [c.x, c.y + (my ? Math.sign(my) * s : 0)]]) if (ok(x, y)) return { x, y };
      return null;
    };
    board.setFreeMove((c, b, dt) => {
      if (isMouse(c.id)) {
        if (!trail.left) return null;
        return drift(c, b, dt, (trail.left.tx + 0.5) * b.tileSize, (trail.left.ty + 0.5) * b.tileSize, N.mouseCreep);
      }
      const h = b.hero();
      return drift(c, b, dt, h.x, h.y, N.creep);
    });
    // 3. Cards (fence 16): strikes in the hand.
    const deck = createCards({ seed: 7, cards: clone(STRIKES), swapLimit: 99 });
    for (const c of STRIKES) deck.add("hand", c.id);
    let offer = [];
    screens.on("close", (e) => { if (e.kind === "strike") S.screen = null; });
    screens.on("pick", (e) => {
      if (e.kind !== "strike") return;
      S.screen = null;
      const item = offer.find((s) => s.iid === e.iid);
      const played = deck.play(e.iid);
      const c = intents.counter(e.target, item);
      deck.add("hand", e.card);
      const eff = played && played.effect;
      let dmg = eff && eff.id === "hit" ? (eff.params && typeof eff.params.dmg === "number" ? eff.params.dmg : 1) : 0;
      S.count.strikes++; snapshot("strike");
      if (dmg > 0) { dmg = Math.max(0, dmg + S.strikeBonus + S.nextStrike + (S.oil > 0 ? S.oilBonus : 0)); S.nextStrike = 0; if (S.oil > 0) S.oil--;
        if (S.edge > 0) { dmg += SEEDN.gift.edge; S.edge--; } if (S.brace > 0) { dmg = Math.max(1, dmg - 1); S.brace--; } }
      let fr = false;
      if (dmg > 0 && S.frenzy > 0) { dmg *= 2; fr = true; S.frenzy--; if (!S.frenzy) { S.tax = S.taxN || 2; S.taxWait = 1; } }
      if (S.leanIn) breath(S.leanIn);
      if (dmg > 0 && hpOf.has(e.target) && board.creature(e.target)) {
        hpOf.set(e.target, hpOf.get(e.target) - dmg);
        note((played.name || e.card) + " hits the " + (NAMES[e.target] || e.target) + " for " + dmg + (fr ? " (FRENZY: twice)" : "") + (c.countered ? " and cancels its " + c.hit.join(", ") : "") + ".");
        if (hpOf.get(e.target) <= 0) {
          board.removeCreature(e.target); hpOf.delete(e.target); S.kills++; note("The " + (NAMES[e.target] || e.target) + " is done."); gainXp(N.killXp);
          trigger("kill", { gems: (isMouse(e.target) ? N.gemsMouse : N.gemsSausage) + S.tender, who: e.target });
        }
      }
      board.press("wait");
    });
    function openStrike() {
      const t = board.target();
      offer = deck.strikeOffer(intents.strikeTarget(t));
      if (!offer.length) return;
      const it = intents.of(t);
      S.screen = { kind: "strike", target: t, cards: offer.map((s) => ({ id: s.id, counters: s.counters.slice(), countersIntent: s.countersIntent })) };
      screens.openStrike(offer, { target: t, intent: it ? it.label : undefined });
    }
    function strikeFromQ() {
      const adj = board.creaturesAdjacent();
      if (!adj.length) { note("Nothing next to you. Step beside a creature to strike (melee only)."); return; }
      let t = board.target(), n = 0;
      while ((t === null || !adj.includes(t)) && n++ < 8) t = board.cycleTarget();
      if (t !== null && adj.includes(t)) openStrike();
    }
    // slice 4: a room after the first opens on the WAVE BREAK pick; a hoard pays its interest first; a knife held at the end of the last room comes back after it
    if (ROOM > 1) {
      // slice 5.2: curses lift at the door (ledger ash); the door is a wave (loans grow); a seed that sprouted as the last room ended comes back next turn
      if (S.curses.length) { const n = S.curses.length; for (const c of S.curses) S.maxBreath += c.cost; setMaxBreath(S.maxBreath); S.curses = []; note(n + " curse" + (n > 1 ? "s lift" : " lifts") + " at the door."); mat("ash", "a curse lifted at the door"); }
      for (const sd of S.seeds) if (sd.sprouted) { sd.sprouted = false; sd.due = 1; }
      { const was = S.hp; heal(N.breakHeal); board.setBreath(S.maxBreath); if (S.hp > was) note("You catch your breath at the door: +" + (S.hp - was) + " HP."); }
      if (S.hoard) { const g = Math.floor(S.purse / 2); S.purse += g; S.hoard = 0; note("The hoard grew in the dark: +" + g + " gems."); }
      S.queue.push({ kind: "break", stake: 0, title: "Wave break: bargain before Room " + ROOM + " of " + N.rooms, data: {} });
      // THE MIRROR (rooms 2 and 3): it reads your last 6 picks off the receipt
      if (S.picksLog.length >= 3 && !T.noMirror) S.queue.push({ kind: "mirror", stake: 0, title: "The Mirror: \"Who have you been?\"", data: whoYouveBeen(S.picksLog.slice(-SEEDN.mirror.last)) });
      if (CARRY && CARRY.held) S.queue.push(clone(CARRY.held));
      S.xp += N.roomXp; note("Room cleared: +" + N.roomXp + " XP."); levelCheck();
      note("Room " + ROOM + " of " + N.rooms + ": " + ROOMS[ROOM - 1].name + ".");
      dreadBump(dreadFloor(), S.level >= DREAD.levelFloorAt && DREAD.levelFloor > DREAD.floor[ROOM - 1] ? "level " + S.level : "the door into Room " + ROOM);
      wave("the door");
    }
    rec("Room " + ROOM + ": " + ROOMS[ROOM - 1].name);
    // TEST OPTIONS: forced chains open after 20 ticks (so the room-start page, the signal and its watchers have seen the room first)
    let forceWait = T.force && T.force.length && (!T.forceRoom || T.forceRoom === ROOM) ? 20 : 0;
    const reachBoard = Object.create(board);
    reachBoard.creaturesInRange = () => board.creaturesAdjacent();
        const game = {
      board: reachBoard, realBoard: board, deck, picks, intents, screens, view, label: "m1-slice-4-run-room-" + ROOM, room: ROOM,
      step(dt) {
        if (game.outcome()) return;
        if (forceWait && --forceWait === 0) for (const k of T.force) forceChain(k);
        const pad = tapes.step();
        screens.step(dt, pad);
        const gp = screens.gate(pad);
        // slice 5.2 THE LOOM (live): the board waits; Space throws the shuttle
        if (S.loom) {
          const L = S.loom, P = SEEDN.loom.period;
          if (L.done) { if (--L.showT <= 0) finishLoom(); }
          else { L.t++; const ph = (L.t % P) / P; L.x = r2(ph < 0.5 ? ph * 2 : 2 - ph * 2); if (gp.pressed("wait")) { const k = L.knots[L.i]; loomThrow(Math.abs(L.x - k.c) <= k.w / 2, L.x); } }
          screens.setMeter("hp", S.hp); return;
        }
        // THE SECOND GUESS: 3 seconds, then the first pick is kept
        if (S.sg && S.open && S.open.p.kind === "second") { S.sg.ticks--; if (S.screen && S.screen.second) S.screen.second.ticks = S.sg.ticks; if (S.sg.ticks <= 0) { screens.close(); S.open = null; S.screen = null; resolveSecond("sg-keep", true); } }
        const pausedFree = board.mode() === "free" && screens.busy();
        if (!pausedFree) board.step(dt, gp);
        if (board.mode() === "free") {
          noteHero();
          const h = board.hero();
          if (board.tileType(h.tx, h.ty) === "loot") { board.setTileType(h.tx, h.ty, "floor"); trigger("loot"); }
        }
        if (gp.pressed("target") && board.mode() === "turn" && !screens.busy()) strikeFromQ();
        if (gp.pressed("web") && !screens.busy()) openWeb();
        // HOLD THE KNIFE: a held pick returns after the next turn (or after 1.5 s of free walking)
        if (S.held) { S.held.tick++; if (board.turn() > S.held.turn || (board.mode() === "free" && S.held.tick > 90)) { S.queue.unshift(S.held.p); S.held = null; if (dreadTier() >= 2) shadowCloser(1, "it moved on its own while you held"); } }
        if (!screens.busy() && !S.loom && S.queue.length && !game.outcome()) openPick(S.queue.shift());
        syncDebt();
        screens.setMeter("breath", board.breath());
        screens.setMeter("hp", S.hp);
        if (won() && !S.cleanDone) { S.cleanDone = true; if (!S.hitTaken) dreadMove(DREAD.cleanRoom, "a clean room"); }
      },
      hud() {
        const creatureHp = {};
        for (const c of board.creatures()) creatureHp[c.id] = hpOf.has(c.id) ? hpOf.get(c.id) : 0;
        return {
          hp: S.hp, maxHp: S.maxHp, level: S.level, kills: S.kills, sharp: S.strikeBonus + S.nextStrike + (S.oil > 0 ? S.oilBonus : 0), maxBreath: S.maxBreath, creatureHp, creatureMaxHp: clone(MAX_HP),
          screen: S.screen ? clone(S.screen) : null, log: clone(S.log), trail: trail.left ? clone(trail.left) : null,
          xp: S.xp, nextLevel: S.level < N.levels.length ? N.levels[S.level] : null, purse: S.purse, debt: S.debt, shadow: S.shadow, shadowStart: N.shadowStart,
          guard: S.guard, threads: threads(), queue: S.queue.map((q) => q.kind), held: S.held ? S.held.p.kind : null, count: clone(S.count),
          room: ROOM, rooms: N.rooms, roomName: ROOMS[ROOM - 1].name, chains: chainView(), combos: clone(S.combos), run: game.runTotals(),
          dread: S.dread, dreadTier: dreadTier(), dreadSeq: S.dreadSeq, dreadLog: clone(S.dreadLog), bump: S.bump ? clone(S.bump) : null, dreadFloor: dreadFloor(), dreadCeil: dreadCeil(),
          nudge: nudgeOn(), nudges: S.nudges, shadowWants: shadowWantsAt(), taken: clone(S.taken), seen: clone(S.seen),
          // slice 5.2
          seeds: clone(S.seeds), curses: clone(S.curses), bound: S.bound, luck: S.luck, luckP: coinP(S.luck), luckUseful: SEEDN.luck.useful, focus: S.focus, edge: S.edge, brace: S.brace,
          mats: clone(S.mats), receipt: clone(S.receipt), receipts: clone(S.receipts), swaps: S.swaps, rollbacks: clone(S.rollbacks), rollback: S.rollbacks.length ? clone(S.rollbacks[S.rollbacks.length - 1]) : null, decN: S.decN,
          loom: S.loom ? clone(S.loom) : null, loomSeq: S.loomSeq, loomLast: S.loomLast ? clone(S.loomLast) : null, loomLog: clone(S.loomLog), second: S.sg ? { id: S.sg.id, alts: S.sg.alts.slice(), ticks: S.sg.ticks, total: S.sg.total, seq: S.sg.seq } : null,
          lastSwap: S.lastSwap ? clone(S.lastSwap) : null, xpLoan: S.xpLoan ? { owe: Math.round(S.xpLoan.f), age: S.xpLoan.age } : null, debtAge: S.debtAge, bad: badCount(), badCap: SEEDN.badLive, waves: S.waves,
          dxp: S.dxp, lvlKey: S.lvlKey, bonusLvl: S.bonusLvl, gemXp: S.gemXp, dxpLast: S.dxpLast ? clone(S.dxpLast) : null, lastCoin: S.lastCoin ? clone(S.lastCoin) : null, stackT: S.stackT, settled: S.settled, chainLog: clone(S.chainLog),
        };
      },
      /** slice 4: the run so far, this room included. decisions = every pick + every strike + every frozen-turn press. */
      runTotals() {
        const r = clone(RUN0), c = S.count;
        r.picks += c.picks; r.holds += c.holds; r.turns += c.turns; r.strikes += c.strikes; r.kills += S.kills;
        for (const k in c.byTrigger) r.byTrigger[k] = (r.byTrigger[k] || 0) + c.byTrigger[k];
        r.pulls = clone(S.pulls); r.combos = S.combos.length; r.decisions = r.picks + r.strikes + r.turns; r.room = ROOM;
        r.swaps = S.swaps; r.rollbacks = S.rollbacks.length; r.looms = S.loomLog.length; r.mats = Object.keys(S.mats).length; r.curses = S.curseSeq;
        return r;
      },
      /** slice 4: what the next room starts with (call after this room is won). */
      carryOut() {
        const run = game.runTotals(); run.rooms = run.rooms.concat([{ room: ROOM, turns: S.count.turns, picks: S.count.picks, strikes: S.count.strikes, hpLeft: S.hp }]);
        const held = S.held ? clone(S.held.p) : null;
        return clone({ hp: S.hp, maxHp: S.maxHp, maxBreath: S.maxBreath, breath: board.breath(), xp: S.xp, level: S.level, purse: S.purse, debt: S.debt, shadow: S.shadow,
          strikeBonus: S.strikeBonus, tender: S.tender, leanIn: S.leanIn, twine: S.twine, reckless: S.reckless, thin: S.thin, echo: S.echo, frenzy: S.frenzy, pause: S.pause, hoard: S.hoard,
          chains: S.chains, ready: S.ready, combos: S.combos, pulls: S.pulls, held, run, room: ROOM, dread: S.dread, taken: S.taken, seen: S.seen,
          seeds: S.seeds, seedN: S.seedN, curses: S.curses, curseSeq: S.curseSeq, bound: S.bound, luck: S.luck, focus: S.focus, edge: S.edge, brace: S.brace, mats: S.mats, picksLog: S.picksLog,
          receipts: S.receipts.concat([{ room: ROOM, lines: S.receipt }]), swaps: S.swaps, rb: S.rb, decN: S.decN, rollbacks: S.rollbacks, debtF: S.debtF, debtAge: S.debtAge, xpLoan: S.xpLoan, dxp: S.dxp, dxpSeq: S.dxpSeq, gemXp: S.gemXp, bonusLvl: S.bonusLvl,
          stackT: S.stackT, fallDone: S.fallDone, allonDone: S.allonDone, allonPlanted: S.allonPlanted, loomSeq: S.loomSeq, loomLog: S.loomLog, settled: S.settled, waves: S.waves, coinSeq: S.coinSeq, chainLog: S.chainLog });
      },
      outcome() { if (S.hp <= 0) return "lost"; return won() ? "won" : null; },
    };
    return game;
  }
  makeGame.controls = SLICE_CONTROLS;
  makeGame.label = "m1-slice-5-2";
  makeGame.disclosure = "SLICE 5.2 (seeds and threads: the Nag, the Mirror, Something Follows You, debt waves and the collector, It's All on You, scary cards and the luck coin, the Fall, the Stack, curses, good seeds, the Second Guess, the Receipt, the Loom and its 25-decision rollback; numbers in seeds.js) on SLICE 5.1 (dread dial 0-10 moved by decisions, chapter floors 3 / 6, ceilings 2.5 / 6 / 9.5, the nudge, shadow by tier) on SLICE 4 (3-room run: room 2 adds a 5th mouse, room 3 a second Sausage Link; wave break pick before rooms 2-3; thread combos at 3/4 pulls) on SLICE 3.2 placeholder numbers (NUMBERS.md, PROPOSED): Butcher " + NUMBERS.heroHp + " HP, Sausage Link " + NUMBERS.sausageHp + " HP, " + MICE.length + " blind mice (the 4th: the one the rhyme forgot) " + NUMBERS.mouseHp + " HP each, lash 1, coil snap 2, nibble " + NUMBERS.nibble + ", Cleave 2, Skewer 1, melee-only strikes, 3-card picks at freeze / kill / level / loot / gasp / shadow, hold the knife (cap " + NUMBERS.stakeCap + ")";
  return makeGame;
}
export default makeSliceGame;
