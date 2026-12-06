// Autistic Survivors - Milestone 1, slice 2: the Butcher vs a Sausage Link and the Three Blind Mice, in a small meat locker
// with BIG tiles. PROPOSED, not DONE.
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
});

// ---- The meat locker: 9 x 6 big chopping blocks, no wall tiles (the steel frame is drawn around the board). C = hanging carcass (blocks like a wall) ----
export const MAP = `
  .......s.
  ...C.....
  .P.......
  .....C...
  .C....m.m
  .......m.
`;
export const LEGEND = { C: "wall", ".": "floor", P: "player", s: "sausage", m: "mouse" };
export const CREATURE_KINDS = ["sausage", "mouse"];
// Creature ids are their on-screen names (Screens prints the id: "Mouse 1 plans: nibble").
export const SAUSAGE = "Sausage Link", MICE = ["Mouse 1", "Mouse 2", "Mouse 3"];
export const NAMES = {};
export const MAX_HP = { [SAUSAGE]: NUMBERS.sausageHp, "Mouse 1": NUMBERS.mouseHp, "Mouse 2": NUMBERS.mouseHp, "Mouse 3": NUMBERS.mouseHp };
const isMouse = (id) => MICE.includes(id);
/** Carcass tiles (art only; the board sees them as plain walls so every tool and the checker agree they block). */
export function carcassTiles() {
  const rows = MAP.split("\n").map((r) => r.trim()).filter((r) => r.length);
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
  nibble:  { label: "nibble", icon: "tooth", step: "stay", threat: "around4", effect: { id: "hit", params: { dmg: 1 } } },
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
axis x left right
axis y down up
`;
export const SLICE_CONTROLS = CONTROLS + GAME_KEYS;
const clone = (v) => JSON.parse(JSON.stringify(v));
const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };

export function makeSliceGame(opts) {
  const o = Object.assign({ width: 1280, height: 720 }, opts || {});
  function makeGame(env) {
    const { tapes } = env;
    const N = NUMBERS;
    // 1. Board (fence 14 / 18 wiring).
    const level = createLevel(MAP, LEGEND);
    const board = createBoard(level, { tileSize: N.tileSize, diagonal: false, speed: N.freeSpeed, creatureNames: CREATURE_KINDS });
    board.setRange(N.range);
    board.setBreath(N.maxBreath);
    const hpOf = new Map();
    for (const at of board.spawns("sausage")) { board.addCreature({ id: SAUSAGE, ...at }, { kind: "sausage" }); hpOf.set(SAUSAGE, N.sausageHp); }
    board.spawns("mouse").forEach((at, i) => { const id = MICE[i]; board.addCreature({ id, ...at }, { kind: "mouseSnooze" }); hpOf.set(id, N.mouseHp); });
    const S = { hp: N.heroHp, maxHp: N.heroHp, kills: 0, moved: false, screen: null, log: [] };
    const note = (s) => { const last = S.log[S.log.length - 1]; if (last && last.text === s && last.turn === board.turn()) return; S.log.push({ turn: board.turn(), text: s }); if (S.log.length > 6) S.log.shift(); };
    // ---- the TRAIL (glue): the tile the Butcher just left. Blind mice follow it, one step behind him. ----
    const trail = { cur: null, left: null };
    const noteHero = () => {
      const h = board.hero();
      if (trail.cur && (trail.cur.tx !== h.tx || trail.cur.ty !== h.ty)) trail.left = { tx: trail.cur.tx, ty: trail.cur.ty };
      trail.cur = { tx: h.tx, ty: h.ty };
    };
    noteHero();
    const man = (a, b) => Math.abs(a.tx - b.tx) + Math.abs(a.ty - b.ty);
    const free = (tx, ty, self) => { if (board.isBlocked(tx, ty)) return false; const h = board.hero(); if (h.tx === tx && h.ty === ty) return false; const id = board.creatureAt(tx, ty); return id === null || id === self; };
    /** Which creature kind a mouse is this turn: bites if next to him, else heads for the trail tile, else snoozes. */
    function mouseKind(c) {
      const h = board.hero();
      if (man(c, h) === 1) return "mouseBite";
      const t = trail.left;
      if (!t || (t.tx === c.tx && t.ty === c.ty)) return "mouseSnooze";
      const dx = t.tx - c.tx, dy = t.ty - c.ty;
      const xFirst = Math.abs(dx) >= Math.abs(dy);
      const tries = xFirst ? [["x", dx], ["y", dy]] : [["y", dy], ["x", dx]];
      for (const [axis, d] of tries) {
        if (!d) continue;
        const dir = axis === "x" ? (d > 0 ? "E" : "W") : (d > 0 ? "S" : "N");
        const [sx, sy] = DIRS[dir];
        if (free(c.tx + sx, c.ty + sy, c.id)) return "mouse" + dir;
      }
      return "mouseSnooze";
    }
    // Registered BEFORE intents.attach, so they run before Turn Intents' own freeze / betweenTurns declare.
    /** Turn Intents' "toward" step has no pathfinding: a sausage straight behind a carcass would wait forever, so it slithers sideways instead. */
    function sausageKind(c) {
      const h = board.hero(), dx = Math.sign(h.tx - c.tx), dy = Math.sign(h.ty - c.ty);
      const stepsOk = [[dx, 0], [0, dy]].filter(([x, y]) => x || y).some(([x, y]) => free(c.tx + x, c.ty + y, c.id));
      return stepsOk ? "sausage" : "sausageStuck";
    }
    const setMouseKinds = () => { for (const c of board.creatures()) { if (isMouse(c.id)) intents.kind(c.id, mouseKind(c)); else if (c.id === SAUSAGE) intents.kind(c.id, sausageKind(c)); } };
    board.on("enterTile", (e) => { if (e.who === "hero") { S.moved = true; noteHero(); } });
    // Breath back first, so Turn Intents' escape cap (declared in the same betweenTurns) sees this turn's breath.
    board.on("betweenTurns", () => { if (!S.moved && board.breath() < N.maxBreath) board.addBreath(N.breathBack); S.moved = false; setMouseKinds(); });
    board.on("freeze", () => { noteHero(); setMouseKinds(); });
    // 2. Turn Intents (fence 18): it takes the board's one chooseStep slot.
    const intents = createTurnIntents({ kinds: clone(KINDS), menu: clone(MENU), rng: () => tapes.rng(), tier: 0 });
    // (the three handlers above call `intents`, which exists by the time any of them fires)
    intents.attach(board, { fallback: () => "wait" });
    intents.on("hit", (e) => {
      const d = e.effect && e.effect.params && typeof e.effect.params.dmg === "number" ? e.effect.params.dmg : 1;
      S.hp = Math.max(0, S.hp - d); note((NAMES[e.id] || e.id) + "'s " + (KINDS[e.kind] ? KINDS[e.kind].label : e.kind) + " hits you for " + d + ".");
    });
    intents.on("dodge", (e) => note("You slip the " + (NAMES[e.id] || e.id) + "'s " + (KINDS[e.kind] ? KINDS[e.kind].label : e.kind) + "."));
    // FREE: the sausage drifts toward the Butcher; the blind mice drift toward his trail (glue; board.setFreeMove is the board's own hook).
    const drift = (c, b, dt, tx, ty, speed) => {
      const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), s = speed * dt;
      if (d < 1e-9) return null;
      const mx = (dx / d) * s, my = (dy / d) * s, ok = (x, y) => !b.isBlocked(Math.floor(x / b.tileSize), Math.floor(y / b.tileSize));
      for (const [x, y] of [[c.x + mx, c.y + my], [c.x + (mx ? Math.sign(mx) * s : 0), c.y], [c.x, c.y + (my ? Math.sign(my) * s : 0)]]) if (ok(x, y)) return { x, y };
      return null;
    };
    board.setFreeMove((c, b, dt) => {
      if (isMouse(c.id)) {
        if (!trail.left) return null;                                        // blind and asleep until the Butcher has walked somewhere
        return drift(c, b, dt, (trail.left.tx + 0.5) * b.tileSize, (trail.left.ty + 0.5) * b.tileSize, N.mouseCreep);
      }
      const h = b.hero();
      return drift(c, b, dt, h.x, h.y, N.creep);
    });
    // 3. Cards (fence 16): strikes in the hand.
    const deck = createCards({ seed: 7, cards: clone(STRIKES), swapLimit: 99 });
    for (const c of STRIKES) deck.add("hand", c.id);
    // 4. Screens (fence 17).
    const view = { x: 0, y: 0, scale: 16, width: o.width, height: o.height };
    const screens = createScreens({ width: o.width, height: o.height, art: o.art || undefined });
    screens.meter("breath", { style: "pips", value: board.breath(), max: N.maxBreath, label: "Breath" });
    screens.meter("hp", { style: "bar", value: S.hp, max: S.maxHp, label: "Butcher" });
    let offer = [];
    const won = () => board.creatures().length === 0;
    screens.on("close", () => { S.screen = null; });
    screens.on("pick", (e) => {
      if (e.kind !== "strike") return;
      const item = offer.find((s) => s.iid === e.iid);
      const played = deck.play(e.iid);                       // the game applies the card's effect
      const c = intents.counter(e.target, item);             // a matching counter cancels the shown plan
      deck.add("hand", e.card);
      const eff = played && played.effect;
      const dmg = eff && eff.id === "hit" ? (eff.params && typeof eff.params.dmg === "number" ? eff.params.dmg : 1) : 0;
      if (dmg > 0 && hpOf.has(e.target) && board.creature(e.target)) {
        hpOf.set(e.target, hpOf.get(e.target) - dmg);
        note((played.name || e.card) + " hits the " + (NAMES[e.target] || e.target) + " for " + dmg + (c.countered ? " and cancels its " + c.hit.join(", ") : "") + ".");
        if (hpOf.get(e.target) <= 0) { board.removeCreature(e.target); hpOf.delete(e.target); S.kills++; note("The " + (NAMES[e.target] || e.target) + " is done."); }
      }
      board.press("wait");                                   // a strike spends the hero's turn; intents resolve
    });
    function openStrike() {
      const t = board.target();
      offer = deck.strikeOffer(intents.strikeTarget(t));     // COUNTERS lights from the declared intent
      if (!offer.length) return;
      const it = intents.of(t);
      S.screen = { kind: "strike", target: t, cards: offer.map((s) => ({ id: s.id, counters: s.counters.slice(), countersIntent: s.countersIntent })) };
      screens.openStrike(offer, { target: t, intent: it ? it.label : undefined });
    }
    // MELEE ONLY (glue): Q picks a creature on an ADJACENT tile (4-way). The board's one range number only decides the freeze, and
    // its Q cycles every creature in range, so after the board's own Q the game walks the target on to the next adjacent one.
    function strikeFromQ() {
      const adj = board.creaturesAdjacent();
      if (!adj.length) { note("Nothing next to you. Step beside a creature to strike (melee only)."); return; }
      let t = board.target(), n = 0;
      while ((t === null || !adj.includes(t)) && n++ < 8) t = board.cycleTarget();
      if (t !== null && adj.includes(t)) openStrike();
    }
    // The checker adapter's view of the board: identical, except creaturesInRange() answers STRIKE REACH (adjacent creatures).
    // (The real board, passed to Screens and Turn Intents, still freezes on the range circle.)
    const reachBoard = Object.create(board);
    reachBoard.creaturesInRange = () => board.creaturesAdjacent();
    const game = {
      board: reachBoard, realBoard: board, deck, intents, screens, view, label: "m1-slice-2-blind-mice",
      step(dt) {
        if (game.outcome()) return;                          // the fight is over: the board stops
        const pad = tapes.step();
        screens.step(dt, pad);
        const gp = screens.gate(pad);
        board.step(dt, gp);
        if (board.mode() === "free") noteHero();
        if (gp.pressed("target") && board.mode() === "turn" && !screens.busy()) strikeFromQ();
        screens.setMeter("breath", board.breath());
        screens.setMeter("hp", S.hp);
      },
      hud() {
        const creatureHp = {};
        for (const c of board.creatures()) creatureHp[c.id] = hpOf.has(c.id) ? hpOf.get(c.id) : 0;
        return { hp: S.hp, maxHp: S.maxHp, level: 0, kills: S.kills, sharp: 0, maxBreath: N.maxBreath, creatureHp, creatureMaxHp: clone(MAX_HP), screen: S.screen ? clone(S.screen) : null, log: clone(S.log), trail: trail.left ? clone(trail.left) : null };
      },
      outcome() { if (S.hp <= 0) return "lost"; return won() ? "won" : null; },
    };
    return game;
  }
  makeGame.controls = SLICE_CONTROLS;
  makeGame.label = "m1-slice-2-blind-mice";
  makeGame.disclosure = "SLICE 2 placeholder numbers (NUMBERS.md, PROPOSED): Butcher " + NUMBERS.heroHp + " HP, Sausage Link " + NUMBERS.sausageHp + " HP, 3 Blind Mice " + NUMBERS.mouseHp + " HP each, lash 1, coil snap 2, nibble 1, Cleave 2, Skewer 1, melee-only strikes";
  return makeGame;
}
export default makeSliceGame;
