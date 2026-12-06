// Overthink Survivors slice 5.2: SEEDS AND THREADS (game-side glue, NOT a book block). Data + pure helpers only; slice-game.js runs the rules.
// "Your decisions come back for you": a decision plants a SEED; a seed sprouts into a new decision opportunity later (bad: the Nag, It's All on You, the Stack;
// good: a spared mouse comes back with a gift). Standing threads (the Shadow, On Credit / the Lender's loans) come due the same way.
// Rules: a punishment is always a choice (never flat damage); settling a chain honestly lowers dread a little; punishments and gifts pay out MATERIALS
// (shown in the run and on the end screen; carry-over and the pouch wait for 5.6); random sprouts grow likelier with dread; at most SEEDN.badLive bad chains live.
// Every number is in SEEDN (one table, mirrored in NUMBERS.md). "math" = checked by SplazeMath 2026-12-06; everything else is a Newmann placeholder.
export const SEEDN = Object.freeze({
  badLive: 3,                 // at most 3 bad chains live at once (random sprouts wait)
  settleDread: -0.2,          // settling a chain honestly
  sproutBase: 0.35, sproutTier: 0.15,   // a random bad sprout: 35% + 15% per dread tier
  nag: { xp: 6, hp: 2, gems: 3, dueTurns: 3, louder: 1, maxReturns: 2 },   // Splaze t391u: pay 6 exp, 2 hp or a supply
  mirror: { last: 6, knowsHp: 1, louderHp: 2, louderGems: 3 },
  follower: { catchHp: 2, catchGems: 4 },
  debt: { growth: 1.25, collectorWaves: 3, hpCap: 3, hpWorth: 2, xpLoan: 6, waveEvery: 6 },   // math: 1.25^3 = 1.953x; 6 XP -> 12; HP capped at 3, never below 1, the rest -> XP debt
  allOnYou: { safe: 4, bold: 10, boldWin: 0.40, loseHp: 4, sproutBase: 0.5, guaranteeTurn: 4 },   // math: bold 2.5x at 40% = break-even vs a sure 1x (p = safe / 2.5)
  luck: { base: 0.5, per: 0.10, min: 0.15, max: 0.85, useful: 4 },   // math: 50% coin, +-10% a luck point, capped 15-85% (luck past +4 is wasted)
  scary: { base: 0.30, perTier: 0.15, minTier: 1 },
  fall: { level: 4, braceStrikes: 3, catchHp: 2, dropGems: 4 },
  stack: { pile: 8, warnTurns: 3, turns: 6, hp: 3 },           // Splaze: -3 hp and a curse
  gift: { dueTurns: 3, hp: 2, edge: 1, edgeStrikes: 2, chance: 0.5 },   // a kind pick plants a gift half the time (one gift live at a time)
  curse: { max: 3 },          // each curse: max breath -1 until the next room door (then it lifts and leaves ledger ash)
  bound: { picks: 2 },        // bound: no Hold the Knife on your next 2 picks
  second: { ticks: 180, dread: 0.3 },   // the Second Guess: a 3 s window after a T3+ pick
  loom: { throws: 3, need: 2, knot: [0.2, 0.15, 0.1], period: 96, rollback: 25, winXp: 4, winFocus: 1, showTicks: 50,
          skill: { average: [0.65, 0.55, 0.4], pro: [0.7, 0.55, 0.4], rookie: [0.5, 0.4, 0.3], idle: [0, 0, 0] } },   // math: P(win) = p1p2 + p1p3 + p2p3 - 2p1p2p3: 55.2% / 57.7% / 35%
  // DECISION XP (Splaze t404u: "the player should not only level up from exp gems, but also get exp from making decisions"). By the decision's tier (T1-T5, the
  // same weight the decision signal carries), +2 for settling a thread / chain honestly, +3 for winning the Loom. Level-ups never pile up: at most one a turn.
  // LEVEL UP FOR LEVELING UP (Splaze t407u: "they should get a lvl up for leveling up at 5"): reaching level 5 grants one free level, once a run, as its own T4 pick on the next turn
  levelShadowBack: 1,   // each XP level-up pushes the Shadow back 1 step (5.2 power curve; GAPS.md)
  levelBonus: { at: 5, title: "LEVEL UP FOR LEVELING UP!" },
  dxp: { byTier: [0, 0, 2, 3, 4, 5], hold: 0, settle: 2, loomWin: 3, onePerTurn: true },   // t405u raised it from T2 +1 / T3 +2 / T4 +3, settle +1, Loom +2
  ripple: { breaks: [0.15, 0.25, 0.45, 0.55, 0.7] },   // math (NOT BUILT in 5.2): EV 1.70 2.55 2.81 2.52 1.52; all 5 = 32x at about 4.7%
});
export const MATH_CHECKED = ["debt", "allOnYou", "luck", "loom", "ripple"];
export const loomWinP = (p) => p[0] * p[1] + p[0] * p[2] + p[1] * p[2] - 2 * p[0] * p[1] * p[2];
export const coinP = (luck) => Math.max(SEEDN.luck.min, Math.min(SEEDN.luck.max, SEEDN.luck.base + SEEDN.luck.per * (luck || 0)));
// the eight reagents (sketch 5.2). In 5.2 they are PROMISED in the run and listed at the end; the pouch, stamping and carry wait for 5.6.
export const MATERIALS = {
  marrow: { name: "Marrow", line: "The soft inside of a cut you made and let go." },
  salt: { name: "Coarse salt", line: "The good salt from a debt paid. It keeps." },
  fat: { name: "Rendered fat", line: "What drips off a messy, dark choice." },
  knuckle: { name: "A lucky knuckle", line: "A small bone charm from a chance you took." },
  rust: { name: "Hook rust", line: "Red dust from a hook you used. It stains the fingers." },
  lint: { name: "Shadow lint", line: "The pale fluff off the hood when you faced it." },
  ash: { name: "Ledger ash", line: "What is left of a bill that rotted, or a curse that lifted." },
  tooth: { name: "A quiet tooth", line: "From a kind or honest pick. It does not rattle." },
};
// THE REACTION HOOK (t394u -> t402u): every pick is tagged GOOD (good or brave) or BAD (greedy, cowardly, bad), with its tier (decision-web weight).
// A reaction slot will play a short spoken clip later ("Good job!", "Nice pick, mate!" / "Oh no, why would you pick that?", "You're gonna regret that");
// the phrase list and the voices wait for Splaze's approval, so in 5.2 the slot is SILENT (no audio file, no voice call). Everything else: no reaction.
export const REACTION = {
  good: ["face", "bare-teeth", "bolt", "whetstone", "leave-it", "mend", "lantern", "hang-it", "smelling-salts", "push-on", "mirror-true", "knows-admit", "nag-xp", "nag-hp", "nag-gems",
    "col-kind", "col-hp", "col-xp", "allon-bold", "scary-knock", "scary-step", "scary-carry", "fall-catch", "caught-hp", "gift-hp", "gift-edge", "gift-loom", "loom-go",
    "legend-cleaver", "legend-hog", "legend-hook", "combo-shadow", "combo-streak", "sg-keep"],
  bad: ["eat-raw", "take-gems", "salt-pouch", "thick-apron", "bite-tongue", "hoard", "feed", "bargain", "hide", "run", "call-out", "panic", "scrap", "barter", "lend-xp",
    "mirror-lie", "knows-louder", "knows-smash", "nag-ignore", "allon-safe", "stack-catch", "caught-curse", "caught-gems", "combo-credit", "sg-swap"],
};
export const reactionOf = (id) => (REACTION.good.includes(id) ? "good" : REACTION.bad.includes(id) || /^sg-swap/.test(id) ? "bad" : null);
export const REACTION_CLIPS = { good: [], bad: [] };   // EMPTY on purpose (silent slot): approved clips drop in here later, by tier
// who you've been (the Mirror), from your real picks: the biggest pile wins (ties: cruel, greedy, careful, bold)
export const MIRROR_KINDS = {
  cruel: { word: "Cruel", ids: ["eat-raw", "bare-teeth", "reckless", "hang-it", "call-out", "feed", "tenderizer", "bone-saw", "salt-pouch"] },
  greedy: { word: "Greedy", ids: ["take-gems", "scrap", "hoard", "salt-pouch", "thick-apron", "bite-tongue", "barter", "restock", "lend-xp", "allon-safe"] },
  careful: { word: "Careful", ids: ["cautious", "steady", "salve", "deep-breath", "hide", "run", "mend", "leave-it", "lantern", "hold-breath", "smelling-salts", "push-on", "hold-knife"] },
  bold: { word: "Bold", ids: ["face", "bolt", "whetstone", "lean-in", "whet", "cleaver-oil", "twine", "allon-bold", "pray", "panic", "loom-go"] },
};
export function whoYouveBeen(ids) {
  const sc = {}; for (const k in MIRROR_KINDS) sc[k] = ids.filter((id) => MIRROR_KINDS[k].ids.includes(id)).length;
  let best = "careful", bv = -1; for (const k of ["cruel", "greedy", "careful", "bold"]) if (sc[k] > bv) { bv = sc[k]; best = k; }
  const lie = best === "careful" ? "bold" : "careful";
  return { truth: best, word: MIRROR_KINDS[best].word, lie, lieWord: MIRROR_KINDS[lie].word, score: sc };
}
// a tiny seeded stream that does NOT touch the game's Replay rng (so turn intents keep their own draws): seeds, coins, headless loom throws
export function seedRng(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// the run-state the Loom's loss rolls back (the board, HP, the dread, curses and what came back for you stay: "the thread remembers")
export const ROLLBACK_FIELDS = ["xp", "level", "purse", "debt", "debtF", "debtAge", "xpLoan", "maxHp", "maxBreath", "strikeBonus", "nextStrike", "oil", "oilBonus", "guard", "tender", "leanIn", "twine",
  "chains", "ready", "pulls", "shadow", "luck", "focus", "edge"];
export default SEEDN;

// slice 5.2: THE DECISION TIER, shared by the decision signal (decision-web.js) and the game's decision XP (slice-game.js), so both always agree.
export const PICK_WEIGHT = { stance: 2, steel: 2, kill: 2, loot: 2, gasp: 2, shadow: 2, level: 3, break: 3,
  // a chain that came back for you is a medium decision; It's All on You and the Loom's prize are big; the Second Guess re-decides a T3+ pick
  nag: 3, mirror: 3, knows: 3, caught: 3, collector: 3, fall: 3, stack: 3, gift: 3, allon: 4, legend: 4, second: 3, "level-bonus": 4 };
export function decisionWeight(trigger, id, pool) {
  if (id === "hold-knife") return 2;
  if (trigger === "level-bonus") return 4;
  if (pool === "combo") return 4;
  if (trigger === "level" || trigger === "break") return 3;
  return PICK_WEIGHT[trigger] || 2;
}
export const decisionXp = (weight) => SEEDN.dxp.byTier[weight] || 0;
