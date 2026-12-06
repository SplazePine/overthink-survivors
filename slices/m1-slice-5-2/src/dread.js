// Overthink Survivors slice 5.1: THE DREAD DIAL (game-side glue, NOT a book block). Data + pure functions only; slice-game.js applies them, main.js / the audio glue read them.
// One number, 0 to 10, moved ONLY by decisions (never by time). Floors by chapter (the door into Room 2 / Room 3, and level 6) and ceilings by room, from
// 01-design/SLICE-5-REBUILD-SKETCH.md section 2. Every number here is a Newmann proposal (placeholder, like NUMBERS.md). Content limits: gore implied only.
export const DREAD = Object.freeze({
  max: 10,
  ceiling: [2.5, 6.0, 9.5],   // Room 1 / 2 / 3: it can't rush
  floor: [0, 3.0, 6.0],       // the door into Room 1 / 2 / 3: it can't be dodged forever
  levelFloorAt: Infinity, levelFloor: 6.0,   // RETIRED in 5.2 (pending Splaze OK): with decision XP, level 6 comes in Room 1 and would pin Room 1 at 6. Was: levelFloorAt 6 (reaching level 6 meant at least 6.0)
  tiers: [0, 3.0, 6.0, 8.5],  // Storybook / Off / Spoiled / Dread
  hold: 0.1,                  // Hold the Knife ("not yet" is a small dark choice)
  chainReady: 0.2,            // a thread pulled to 3 (its combo is ready) (5.2: was 0.3; room 3 hit the 9.5 cap every run)
  combo: [0.4, 0.7],          // taking a combo card (T4): x3, x4 (5.2: was 0.6 / 1.0)
  comboShadow: 0.2,           // It Fights for You also feeds the shadow (5.2: was 0.4)
  payDebt: -0.3,              // a debt paid off to 0
  cleanRoom: -0.4,            // a room cleared without taking a hit
  nudgeBelow: [1.5, 4.5, 6.5],// (5.2: room 3 was 7.0) THE NUDGE: lagging under this after nudgeAfter picks in the room -> every pick deals one dark card
  nudgeAfter: 3,
  nudgeDark: 0.3,             // a card at or above this is "dark"
});
export const TIER_NAMES = ["Storybook", "Off", "Spoiled", "Dread"];
export const tierOf = (d) => (d >= DREAD.tiers[3] ? 3 : d >= DREAD.tiers[2] ? 2 : d >= DREAD.tiers[1] ? 1 : 0);
export const r2 = (x) => Math.round(x * 100) / 100;
// each card's own dread value (sketch 2.1: dark cards +0.1..+0.5, feeding / bargaining with the shadow +0.3, kind picks -0.2)
export const CARD_DREAD = {
  steady: 0.1, reckless: 0.3, cautious: 0, pray: 0.2, "bare-teeth": 0.3,
  "take-gems": 0.2, scrap: 0.1, "leave-it": -0.2, "eat-raw": 0.5, "hang-it": 0.3,
  whetstone: 0.2, salve: 0, "deep-breath": 0.1, "thick-apron": 0.3, tenderizer: 0.3, "lean-in": 0.1,
  "cleaver-oil": 0.1, "smelling-salts": 0, twine: 0.1, lantern: -0.1, "bone-saw": 0.3, "salt-pouch": 0.3,
  "push-on": 0, "hold-breath": 0.2, panic: 0.2, "bite-tongue": 0.2, "call-out": 0.4,
  run: 0, hide: 0.1, feed: 0.3, face: 0, bargain: 0.3,
  restock: 0.1, mend: -0.2, barter: 0.3, hoard: 0.3, whet: 0.1, bolt: 0.1,
  "combo-shadow": 0, "combo-credit": 0, "combo-streak": 0, "combo-held": 0, "hold-knife": 0,
  // slice 5.2 chains (settling one honestly also moves the dial SEEDN.settleDread inside the pick)
  "nag-ignore": 0.2, "mirror-lie": 0.2, "knows-smash": 0.3, "knows-louder": 0.4, "caught-curse": 0.1, "caught-gems": 0.1, "lend-xp": 0.2,
  "allon-bold": 0.3, "scary-knock": 0.2, "scary-step": 0.2, "scary-carry": 0.2, "stack-catch": 0.2, "fall-drop": 0.1, "loom-go": 0.2,
};
// card words by tier (sketch 2.2): Off = one word too many; Spoiled = whispers appear (and some names change); Dread = the card speaks back.
// [off, spoiled, dread]. The dread line is used when you TOOK the card before this run; if it was only dealt before, SKIPPED_LINE; if never seen, FIRST_LINE.
export const TIER_LINES = {
  steady: ["One for the knife, two for the floor, three for the thing behind the door, four.", "One for the knife, two for the floor... (it counts the third one for you)", "You counted to three last time. I counted to four."],
  reckless: ["Wipe your hands on it, love. It's red already. Redder.", "Wipe your hands on it, love. (It never dries.)", "You wore this last time. It remembers your shape."],
  cautious: ["Mind the cracks, or the cracks will mind you, mind you.", "Mind the cracks. (They have been minding you.)", "Small steps. I take them too, right behind yours."],
  pray: ["Say it soft and it won't come. Say it wrong and it will. It will.", "Say it soft... (it knows its name. It knows yours.)", "You said my name last time. Say it again. Slower."],
  "bare-teeth": ["Let them see the edge. Let it see you. All of you.", "Let them see the edge. (It is looking at your teeth.)", "Show me the cleaver again. I like to watch."],
  "take-gems": ["Little white gems, still warm. Still warm.", "Little white gems, still warm. (Count them. One is missing.)", "You pocketed these last time. Your pockets are heavy."],
  scrap: ["The ledger likes it sweet, and it likes it now, right now.", "The ledger likes it sweet. (It writes in a hand like yours.)", "You squared it last time. The ledger never closes."],
  "leave-it": ["Leave a crumb for the one who follows. Leave two.", "Leave a crumb. (It eats slower than it used to.)", "You fed me last time. I remember the taste of kindness."],
  "eat-raw": ["Waste not, want not. Chew. Chew.", "Waste not, want not. (Someone is chewing with you.)", "You ate it raw last time. You liked it. I watched."],
  "hang-it": ["One for the rail, for luck. The rail keeps count. Keeps it.", "One for the rail. (The rail is counting you too.)", "You hung one last time. The rail saved a hook."],
  whetstone: ["Kiss the stone until it sings. Something hears the song. Hums.", "Kiss the stone until it sings. (Something sings back.)", "You sharpened it last time. I know the tune by now."],
  salve: ["Rub it in. Hush now. Hush. Hush.", "Rub it in. (Something else says hush.)", "Hush. You said that last time too. It didn't help."],
  "deep-breath": ["Breathe the locker in. It breathes you back. Back.", "Breathe the locker in. (It breathes a little after you.)", "You breathed it in last time. We take turns now."],
  "thick-apron": ["Sharp now, pay later. Later always comes. Always.", "Sharp now, pay later. (Later is standing in the doorway.)", "You borrowed last time. Later is here."],
  tenderizer: ["Pound it soft, pound it sweet, pound it.", "Pound it soft. (Something pounds back through the wall.)", "You pounded it last time. I kept the beat."],
  "lean-in": ["Every swing a breath, every breath a swing, a swing.", "Every swing a breath. (Whose breath?)", "You leaned in last time. I leaned in closer."],
  "cleaver-oil": ["Slick as a lie, and twice as quick. Quicker.", "Slick as a lie. (It smells like the one you told.)", "You oiled it last time. The lie still shines."],
  "smelling-salts": ["Up you get. The night isn't done with you. Not done.", "Up you get. (The night has your name on a list.)", "You got up last time. You always get up. I always wait."],
  twine: ["Tie their tails, tie their tales, tie them.", "Tie their tails. (The knot pulls itself tighter.)", "You tied it last time. I kept the knot."],
  lantern: ["Light a little. See a little more than you wanted. More.", "Light a little. (Something in the light wears your coat.)", "You lit it last time. Look at me longer now."],
  "bone-saw": ["It doesn't cut. It argues, and it always wins. Always.", "It argues. (It is winning the argument with you.)", "You won the argument last time. It kept the receipt."],
  "salt-pouch": ["Write your name. Never mind the ink. Mind it.", "Write your name. (The ink is already your name.)", "You signed last time. The ink never dried."],
  "push-on": ["Legs of lead, heart of string. Keep moving. Keep.", "Legs of lead, heart of string. (Something keeps pace.)", "You pushed on last time. I pushed too. From behind."],
  "hold-breath": ["Quiet as a mouse. Quieter. It's listening. Still listening.", "Quiet as a mouse. (It holds its breath with you.)", "You held it last time. I heard your heart anyway."],
  panic: ["Round and round and round the butcher's block.", "Round and round the block. (One more set of footsteps.)", "You ran in circles last time. I ran the other way."],
  "bite-tongue": ["The locker lends. The locker always collects. Always.", "The locker lends. (It wrote down the breath you owe.)", "You borrowed a breath last time. I want it back."],
  "call-out": ["\"Hello? Is someone there? Hello?\" Someone is.", "\"Hello?\" (Someone answers in your voice.)", "You called last time. I came. I am still here."],
  run: ["Run, run, as fast as you can, can.", "Run, run, as fast as you can. (It knows the short way.)", "You ran last time. I was faster."],
  hide: ["Knees to chin. Don't breathe. Don't blink. Don't.", "Knees to chin. (It is under the block too.)", "You hid here last time. I know this block."],
  feed: ["Good dog. Good, good, good dog.", "Good dog. (It is not a dog.)", "You fed me last time. I'm hungrier now."],
  face: ["It has your face. It's wearing it better. Much better.", "It has your face. (It practiced in the mirror.)", "You faced me last time. We look the same now."],
  bargain: ["It doesn't want gems. It takes them anyway. Anyway.", "It doesn't want gems. (It wants what you'd never sell.)", "We made a bargain last time. You still owe."],
  restock: ["Fill the pockets, fill the lungs. Something fills the doorway. Fills it.", "Fill the pockets. (Something filled them first.)", "You restocked last time. I followed you to the stores."],
  mend: ["Needle and twine, needle and twine, and twine. Hold still, love.", "Needle and twine. (Whose hands are these?)", "I mended you last time. Stitches remember."],
  barter: ["The ledger takes meat as well as money. Mostly meat.", "The ledger takes meat. (It weighed you while you slept.)", "You bartered last time. The ledger kept the scale."],
  hoard: ["Count them twice. Count them in the dark. Thrice.", "Count them twice. (Someone else is counting.)", "You hoarded last time. I counted every one."],
  whet: ["One more edge for one more room. One more.", "One more edge. (The room is sharpening too.)", "You whetted it last time. The edge remembers."],
  bolt: ["Shoot the bolt. It was never the door it used. Never.", "Shoot the bolt. (It is already on this side.)", "You bolted it last time. I waited inside."],
  "combo-shadow": ["Good dog. Now bite. Bite.", "Good dog. Now bite. (It looks at you while it bites.)", "I fought for you last time. Who do I fight next?"],
  "combo-credit": ["The creditors don't knock. They swing. Twice.", "They swing. (They have your address.)", "You called the creditors last time. They stayed."],
  "combo-streak": ["Red to the elbow, red to the eyes, red.", "Red to the elbow. (It doesn't wash off.)", "Frenzy again? You looked happy last time."],
  "combo-held": ["Not yet. Not yet. Now. And again. Again.", "Not yet. Not yet. (It is waiting with you.)", "You paused last time. I didn't."],
  "hold-knife": ["Not yet. Not yet. Not yet. Not...", "Not yet. (It moves when you don't.)", "You held it last time. I came closer."],
};
export const SKIPPED_LINE = "You skipped this last time. It noticed.";
export const FIRST_LINE = "It has been waiting for you to pick it.";
// Spoiled and up: some names change (the numbers never do)
export const TIER_NAMES_T2 = { "take-gems": "Pocket Its Teeth", "leave-it": "Leave It for It", face: "Turn and Face Yourself", feed: "Feed Him", "call-out": "Call Out to Him", bargain: "Make Another Bargain", steady: "Count to Four", "eat-raw": "Eat It Rawer", hide: "Under the Block, Again" };
/** The flavor caption for a card at a tier. taken / seen: card ids taken / dealt earlier in this run. */
export function flavorFor(id, base, tier, taken, seen) {
  const L = TIER_LINES[id];
  if (!tier || !L) return base;
  if (tier < 3) return L[tier - 1];
  if (taken && taken.includes(id)) return L[2];
  return seen && seen.includes(id) ? SKIPPED_LINE : FIRST_LINE;
}
export const nameFor = (id, base, tier) => (tier >= 2 && TIER_NAMES_T2[id] ? TIER_NAMES_T2[id] : base);
// the music-box detune and drag by dial (sketch 2.2: Off +8 cents, Spoiled +25 cents + warble, Dread +60 cents and it winds down like a broken spring)
const lerpTable = (tab, d) => { if (d <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (d <= tab[i][0]) { const [a, va] = tab[i - 1], [b, vb] = tab[i]; return va + (vb - va) * (d - a) / (b - a); } return tab[tab.length - 1][1]; };
export const detuneCents = (d) => lerpTable([[0, 0], [2.5, 0], [3, 8], [6, 25], [8.5, 60], [10, 70]], d);
export const tempoDrag = (d) => lerpTable([[0, 1], [3, 1], [6, 0.97], [8.5, 0.91], [10, 0.86]], d);
export default DREAD;
