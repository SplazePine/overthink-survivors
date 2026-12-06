// Overthink Survivors slice 5.0: the MECHANIC REGISTRY + FIRST-TIME TALES (game-side glue; NOT a book block).
// Rule (Splaze, t378u): "game mechanics that show up for the 1st time should explain what the mechanic is to the player."
// One registry row per mechanic: id, name, when (a test on the decision signal), scope, priority, vignette (painted card art id), one in-world line (+ a short "also new" line).
// The tales listener watches the decision signal (offer / resolved / world). A match that is not yet seen becomes ONE storybook page (the main tale + up to 2 "also new" lines).
// Seen-flags live in the Save system (block 12: save.write / save.read). Tales are DISPLAY ONLY: they never change a rule, and the host never lets the page's key reach the game.
// SLICE 5.1 adds 2 rows (28 the dread scale, 29 the floor bump): 29 tales.
// Tales are off in the bot, the Turn Checker and the probe/live/shot test modes.

const has = (d, m) => (d.shows || []).includes(m);
// The 27 slice 1-4.1 mechanics (sketch section 4.3). Lines are bedtime-story calm; numbers match the rules as built (breath 6, shadow 6 steps back, takes 2, chains at 3 / 4, hold at most 2, steel every 6th turn, break +2 HP).
export const REGISTRY = [
  { id: "free-walk", n: 1, name: "Free walk", slice: 1, priority: 95, art: "push-on", pend: true,
    trigger: "world: the first frame of a run", when: (d) => d.phase === "world" && d.type === "run-start",
    line: "Walk where you like. The locker is quiet, until something comes close enough to touch your circle.", short: "Walk freely until something enters your circle." },
  { id: "freeze", n: 2, name: "The freeze", slice: 1, priority: 94, art: "hold-breath", pend: true,
    trigger: "world: the first freeze (FREE to TURN)", when: (d) => d.phase === "world" && d.type === "freeze",
    line: "When something steps too near, the whole room holds its breath. Now it is turns: one step for you, one for each of them.", short: "Too near, and it becomes turns." },
  { id: "breath", n: 3, name: "Breath", slice: 1, priority: 70, art: "deep-breath",
    trigger: "resolved: the first frozen turn with a step", when: (d) => d.phase === "resolved" && d.kind === "turn" && d.moved,
    line: "Every step costs a breath, and you only have six. Standing still or striking is free, and a quiet turn gives one back.", short: "Steps cost breath; a still turn gives one back." },
  { id: "intents", n: 4, name: "Shown plans", slice: 1, priority: 90, art: "bare-teeth", pend: true,
    trigger: "world: the first plan drawn", when: (d) => d.phase === "world" && d.type === "plan-shown",
    line: "Everything shows what it means to do next. The red striped blocks are where it will hurt you when the turn ends.", short: "Red striped blocks get hit when the turn ends." },
  { id: "strike", n: 5, name: "Target and strike", slice: 1, priority: 80, art: "strike-cleave",
    trigger: "offer: the first strike screen", when: (d) => d.phase === "offer" && d.kind === "strike",
    line: "Pick who, then pick how. Every blow is a choice.", short: "Pick who, then how." },
  { id: "counters", n: 6, name: "COUNTERS", slice: 1, priority: 78, art: "strike-skewer",
    trigger: "offer: the first strike card with COUNTERS", when: (d) => d.phase === "offer" && has(d, "counters"),
    line: "Some blows undo a plan. Hit it the right way and the thing it meant to do never happens.", short: "The right blow cancels its plan." },
  { id: "melee-only", n: 7, name: "Melee only", slice: 2, priority: 76, art: "lean-in", pend: true,
    trigger: "world: the first Q with nothing beside you", when: (d) => d.phase === "world" && d.type === "melee-only",
    line: "The cleaver only reaches what is right next to you. Walk closer. It will let you.", short: "The cleaver only reaches what is beside you." },
  { id: "trail", n: 8, name: "The trail", slice: 2, priority: 72, art: "cautious", pend: true,
    trigger: "world: the first shown plan that \"follows the trail\"", when: (d) => d.phase === "world" && d.type === "trail",
    line: "The blind mice cannot see you. They follow where you have been, one little nose at a time.", short: "Blind mice follow where you have been." },
  { id: "safe", n: 9, name: "SAFE blocks", slice: 3, priority: 60, art: "hide", pend: true,
    trigger: "world: the first SAFE block drawn", when: (d) => d.phase === "world" && d.type === "safe-shown",
    line: "A green ringed block is safe. Nothing can hurt you there. For now.", short: "Green SAFE blocks: nothing hits you there. For now." },
  { id: "loot", n: 10, name: "LOOT blocks", slice: 3, priority: 59, art: "cleaver-oil", pend: true,
    trigger: "world: the first LOOT block drawn", when: (d) => d.phase === "world" && d.type === "loot-shown",
    line: "Gold blocks hold something. Step on one and it asks you to choose.", short: "Gold LOOT blocks ask you to choose." },
  { id: "pick", n: 11, name: "The 3-card pick", slice: 3, priority: 88, art: "barter",
    trigger: "offer: the first 3-card pick", when: (d) => d.phase === "offer" && d.kind === "pick",
    line: "Three cards. Take one. Every card gives something and costs something. The other two go back in the dark.", short: "Take one card; each gives and costs." },
  { id: "stances", n: 12, name: "Stances", slice: 3, priority: 85, art: "steady",
    trigger: "offer: the first stance pick", when: (d) => d.phase === "offer" && d.type === "stance",
    line: "How do you face it? Each way bends the next stretch of the fight, and costs a little.", short: "A stance bends the next stretch of the fight." },
  { id: "gems", n: 13, name: "Gems and XP", slice: 3, priority: 64, art: "take-gems",
    trigger: "resolved: the first kill pick taken (not held)", when: (d) => d.phase === "resolved" && d.kind === "pick" && d.type === "kill",
    line: "Gems fall when it dies. Gems are how you grow: every one you take fills the bar, and the bar becomes a level.", short: "Gems you take fill the level bar." },
  { id: "level", n: 14, name: "Level up", slice: 3, priority: 74, art: "whetstone",
    trigger: "offer: the first level-up pick", when: (d) => d.phase === "offer" && d.type === "level",
    line: "You are more than you were. Choose what you become.", short: "Choose what you become." },
  { id: "seal", n: 15, name: "Threads (the little seals)", slice: 3, priority: 62, art: "twine",
    trigger: "offer: the first card wearing a thread seal", when: (d) => d.phase === "offer" && has(d, "seal"),
    line: "The little seal on a card is a thread. Pull the same thread again and again, and it tightens.", short: "A card's seal is a thread it pulls." },
  { id: "shadow", n: 16, name: "The shadow", slice: 3, priority: 84, art: "face", pend: true,
    trigger: "world: the shadow first steps closer, or the first shadow pick", when: (d) => (d.phase === "world" && d.type === "shadow-follows") || (d.phase === "offer" && d.type === "shadow"),
    line: "Something follows you, six steps back. Some choices bring it closer. When it reaches you, it takes two.", short: "It follows six steps back; at you, it takes two." },
  { id: "credit", n: 17, name: "Credit and locked cards", slice: 3, priority: 82, art: "salt-pouch",
    trigger: "offer: the first pick with a locked card while you owe", when: (d) => d.phase === "offer" && has(d, "credit-locked"),
    line: "You took what you could not pay for, so the best card on every pick is locked until you pay. It keeps count.", short: "You owe: the best card stays locked until you pay." },
  { id: "hold", n: 18, name: "Hold the Knife", slice: 3, priority: 68, art: "hold-knife",
    trigger: "offer: the first pick with Hold the Knife", when: (d) => d.phase === "offer" && has(d, "hold"),
    line: "Not yet. Put the pick off a turn. It comes back stronger, with one more card, and the shadow steps one closer. Twice at most.", short: "Put the pick off: it returns stronger. Twice at most." },
  { id: "gasp", n: 19, name: "Out of breath", slice: 3, priority: 86, art: "panic",
    trigger: "offer: the first gasp pick", when: (d) => d.phase === "offer" && d.type === "gasp",
    line: "You asked too much of your lungs. Everything has a price now. Choose how to pay it.", short: "Out of breath: choose how to pay." },
  { id: "steel", n: 20, name: "Steel yourself", slice: 3, priority: 79, art: "thick-apron",
    trigger: "offer: the first Steel yourself pick", when: (d) => d.phase === "offer" && d.type === "steel",
    line: "Every sixth frozen turn, the room asks how you face it again.", short: "Every 6th frozen turn: a new stance." },
  { id: "web", n: 21, name: "The web (M)", slice: 3, priority: 58, art: "lantern", pend: true,
    trigger: "world: the first live thread appears", when: (d) => d.phase === "world" && d.type === "thread-appears",
    line: "Something is tied to you now. Press M. Every thread tied to you hangs there, and it is all still yours.", short: "Press M to see every thread tied to you." },
  { id: "combo", n: 22, name: "Chains and combos", slice: 4, priority: 92, art: "combo-streak",
    trigger: "offer: the first pick with a COMBO card", when: (d) => d.phase === "offer" && has(d, "combo"),
    line: "Pull one thread three times and a combo joins your next pick. A fourth pull makes it bigger. Taking it unties the knot.", short: "3 pulls on a thread: a combo joins the pick." },
  { id: "rooms", n: 23, name: "Rooms and the carry", slice: 4, priority: 93, art: "bolt", pend: true,
    trigger: "resolved: the first room cleared", when: (d) => d.phase === "resolved" && d.kind === "room",
    line: "One room done. What you carry comes with you: your hurt, your debts, and whatever is behind you.", short: "Hurt, debts and the shadow all carry." },
  { id: "break", n: 24, name: "The wave break", slice: 4, priority: 91, art: "wave-break",
    trigger: "offer: the first wave-break pick", when: (d) => d.phase === "offer" && d.type === "break",
    line: "Between rooms the door gives you two hearts and a full breath, then asks for a bargain.", short: "The door heals 2, fills breath, then bargains." },
  { id: "hoard", n: 25, name: "Hoard's interest", slice: 4, priority: 77, art: "hoard", pend: true,
    trigger: "resolved: the first Hoard taken", when: (d) => d.phase === "resolved" && (d.taken || []).includes("hoard"),
    line: "What you hoard grows by half at the next break. So does what it costs.", short: "A hoard grows by half at the next break." },
  { id: "pause", n: 26, name: "The Long Pause", slice: 4, priority: 87, art: "combo-held",
    trigger: "offer: the first take-2 pick", when: (d) => d.phase === "offer" && has(d, "double"),
    line: "Not yet, not yet, now. This pick lets you take two.", short: "This pick lets you take two." },
  { id: "frenzy-bill", n: 27, name: "Frenzy's bill", slice: 4, priority: 75, art: "bite-tongue", pend: true,
    trigger: "world: the first breath tax after a frenzy", when: (d) => d.phase === "world" && d.type === "frenzy-bill",
    line: "The frenzy is over. You pay for it in breath, as promised.", short: "A frenzy is paid back in breath." },
  // slice 5.1: the DREAD DIAL
  { id: "dread-scale", n: 28, name: "The dread scale", slice: 5.1, priority: 89, art: "panic", pend: true,
    trigger: "resolved: the first decision that tips the dread scale down", when: (d) => d.phase === "resolved" && d.dreadDelta > 0,
    line: "The little scale on the wall weighs what you choose. Dark choices make it hang lower; time alone never moves it. The lower it hangs, the darker the world plays.", short: "The wall scale weighs your choices, never time." },
  { id: "dread-floor", n: 29, name: "The floor bump", slice: 5.1, priority: 88, art: "bolt", pend: true,
    trigger: "world: the first chapter floor (a door, or level 6)", when: (d) => d.phase === "world" && d.type === "dread-floor",
    line: "Some doors only open one way. Past this one, the scale cannot hang lighter than its red tick, however kind you are.", short: "The red tick: the lightest it can be now." },
];
export const SAVE_KEY = "overthink-survivors-tales-v1";
export const COOLDOWN_TICKS = 60;   // never two pages in a row: 1 s of game time after a page closes before the next can open (a new room starts fresh)

// createTales({ save, enabled, now }): save = a Save system instance (block 12); enabled = false for bots / tests.
export function createTales(o = {}) {
  const save = o.save || null, rows = o.registry || REGISTRY;
  const T = { enabled: o.enabled !== false, page: null, shown: [], cand: [], pend: [], lastClose: -1e9, escRun: 0, gameTick: 0, rows };
  let st = { seen: {}, off: false };
  try { const s = save && save.read(SAVE_KEY); if (s && typeof s === "object") st = { seen: Object.assign({}, s.seen || {}), off: !!s.off }; } catch (e) { /* defaults */ }
  const persist = () => { try { save && save.write(SAVE_KEY, { seen: st.seen, off: st.off }); } catch (e) { /* ignore */ } };
  T.state = () => ({ seen: Object.assign({}, st.seen), off: st.off, count: Object.keys(st.seen).length, total: rows.length });
  T.isOff = () => st.off;
  T.active = () => T.enabled && !st.off;
  // the signal listener: collect unseen matches (the host shows them at the end of the tick)
  T.onSignal = (d) => {
    if (!T.active() || T.page) return;
    for (const r of rows) {
      if (st.seen[r.id] || T.cand.some((c) => c.row === r) || T.pend.some((c) => c.row === r)) continue;
      let ok = false; try { ok = !!r.when(d); } catch (e) { ok = false; }
      if (ok) T.cand.push({ row: r, sig: { id: d.id, phase: d.phase, kind: d.kind, type: d.type, tick: d.tick, room: d.room, turn: d.turn, shows: (d.shows || []).slice(), moved: !!d.moved, taken: (d.taken || []).slice(), dreadDelta: d.dreadDelta, dreadAfter: d.dreadAfter } });
    }
  };
  // end of a logic tick: maybe open ONE page (main + up to 2 "also new")
  T.endTick = (gameTick) => {
    T.gameTick = gameTick;
    if (!T.active()) { T.cand = []; T.pend = []; return null; }
    if (T.page) return T.page;
    const cool = gameTick - T.lastClose < COOLDOWN_TICKS;
    let pool = T.cand; T.cand = [];
    if (cool) { for (const c of pool) if (c.row.pend) T.pend.push(c); return null; }   // world moments wait for the cooldown; offers wait for their next match
    pool = pool.concat(T.pend); T.pend = [];
    if (!pool.length) return null;
    pool.sort((a, b) => b.row.priority - a.row.priority || a.row.n - b.row.n);
    const main = pool[0], also = pool.slice(1, 3), rest = pool.slice(3);
    for (const c of rest) if (c.row.pend) T.pend.push(c);
    for (const c of [main].concat(also)) st.seen[c.row.id] = true;
    persist();
    T.page = { id: main.row.id, row: main.row, sig: main.sig, also: also.map((c) => ({ id: c.row.id, row: c.row, sig: c.sig })), openTick: gameTick, shownAt: o.now ? o.now() : 0, n: Object.keys(st.seen).length };
    T.shown.push({ id: main.row.id, main: true, sig: main.sig, page: T.shown.filter((x) => x.main).length + 1 });
    for (const a of also) T.shown.push({ id: a.row.id, main: false, sig: a.sig, page: T.shown.filter((x) => x.main).length });
    return T.page;
  };
  // the page is turned (any key / click) or skipped (Esc). Esc twice in one run sets Tales: off for the profile.
  T.dismiss = (how) => {
    if (!T.page) return false;
    T.page = null; T.lastClose = T.gameTick;
    if (how === "esc") { T.escRun++; if (T.escRun >= 2) { st.off = true; persist(); T.justTurnedOff = true; } }
    return true;
  };
  T.newRoom = () => { T.lastClose = -1e9; };   // going through a door is a new scene: the cooldown does not carry
  T.newRun = () => { T.escRun = 0; T.cand = []; T.pend = []; };
  T.reset = () => { st = { seen: {}, off: false }; persist(); T.page = null; T.cand = []; T.pend = []; T.escRun = 0; };
  T.onlyUnseen = (ids) => { st = { seen: {}, off: false }; for (const r of rows) if (!ids.includes(r.id)) st.seen[r.id] = true; persist(); T.page = null; T.cand = []; T.pend = []; };   // shots: only these tales can show
  T.setOff = (v) => { st.off = !!v; persist(); if (st.off) T.page = null; };
  return T;
}
export default createTales;
