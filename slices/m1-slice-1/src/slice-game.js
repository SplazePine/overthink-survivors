// Autistic Survivors - Milestone 1, slice 1: the Butcher vs one Sausage Link in a small meat locker. PROPOSED, not DONE.
// GAME-SIDE GLUE (not an engine tool). It wires the book tools exactly the way their frozen examples do
// (TOOLS.md fences 14 board, 16 cards, 17 screens, 18 turn intents) and adds the slice's own rules:
// hero HP, the sausage's HP, strike damage, win / lose, breath back on a still turn, and the sausage's FREE creep.
// Every number lives in NUMBERS below and is a Newmann proposal (see NUMBERS.md). Splaze tunes them.
// makeSliceGame() returns makeGame({ seed, input, tapes }) -> { board, deck, intents, screens, view, step(dt), hud(), outcome() },
// the shape the Turn Checker Bot v1 (fence 19) expects, so the same code runs in Chrome and under the checker.
// Deterministic: no Math.random, no clock. Every random pick comes from tapes.rng() (Replay v1).
import { createLevel } from "./lib/level-format.js";
import { createBoard } from "./lib/turn-tile-board.js";
import { createCards } from "./lib/card-engine.js";
import { createScreens, CONTROLS } from "./lib/choice-meter-screens.js";
import { createTurnIntents } from "./lib/turn-intents.js";

// ---- NUMBERS (PROPOSED; mirrored in NUMBERS.md) ----
export const NUMBERS = Object.freeze({
  tileSize: 4,          // world units per chopping block
  range: 12,            // the Butcher's range circle, world units (3 blocks): freeze trigger AND strike reach
  freeSpeed: 8,         // Butcher walk speed in FREE, units/s (board default)
  maxBreath: 6,         // breath pips; each step in TURN costs 1, waiting / striking is free
  breathBack: 1,        // a turn spent not moving gives back this much breath (up to max)
  heroHp: 5,            // the Butcher
  sausageHp: 6,         // the Sausage Link
  creep: 1.5,           // sausage drift toward the Butcher in FREE, units/s
});

// ---- The meat locker. # = cold wall, C = hanging carcass (blocks like a wall), . = chopping-block floor ----
export const MAP = `
  ##############
  #P...........#
  #..C.....C...#
  #............#
  #.....CC.....#
  #............#
  #..C......s..#
  #............#
  ##############
`;
export const LEGEND = { "#": "wall", C: "wall", ".": "floor", P: "player", s: "sausage" };
/** Carcass tiles (art only; the board sees them as plain walls so every tool and the checker agree they block). */
export function carcassTiles() {
  const rows = MAP.split("\n").map((r) => r.trim()).filter((r) => r.length);
  const out = [];
  rows.forEach((r, ty) => { for (let tx = 0; tx < r.length; tx++) if (r[tx] === "C") out.push({ tx, ty }); });
  return out;
}

// ---- The Sausage Link's intents (Turn Intents data, fence 18 format) ----
export const KINDS = {
  lash:   { label: "link lash", icon: "whip", step: "toward", threat: { line: 2 }, effect: { id: "hit", params: { dmg: 1 } } },
  // coil snaps THIS turn (no wind-up): Turn Intents' escape cap trims any 2-turn countdown that could reach the Butcher (see GAPS.md)
  coil:   { label: "coil snap", icon: "coil", step: "stay", threat: "around4", effect: { id: "hit", params: { dmg: 2 } } },
  wobble: { label: "wobbles closer", icon: "feet", step: "toward", threat: "none" },
};
export const MENU = [
  { intent: "lash", kinds: ["sausage"], weight: 3, when: { dist: { max: 3 } } },
  { intent: "coil", kinds: ["sausage"], weight: 2, when: { dist: { max: 1 } } },
  { intent: "wobble", kinds: ["sausage"], weight: 1 },
];
// ---- The Butcher's strike cards (Card Engine v1.1 data, fence 16 format) ----
export const STRIKES = [
  { id: "cleave", name: "Cleave", family: "strike", counters: ["lash"], text: "Chop through the lash. Hit for 2.", effect: { id: "hit", params: { dmg: 2 } } },
  { id: "skewer", name: "Skewer", family: "strike", counters: ["coil"], text: "Pin it before it springs. Hit for 1.", effect: { id: "hit", params: { dmg: 1 } } },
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

export function makeSliceGame(opts) {
  const o = Object.assign({ width: 1280, height: 720 }, opts || {});
  function makeGame(env) {
    const { tapes } = env;
    const N = NUMBERS;
    // 1. Board (fence 14 / 18 wiring).
    const level = createLevel(MAP, LEGEND);
    const board = createBoard(level, { tileSize: N.tileSize, diagonal: false, speed: N.freeSpeed, creatureNames: ["sausage"] });
    board.setRange(N.range);
    board.setBreath(N.maxBreath);
    const hpOf = new Map();
    for (const at of board.spawns("sausage")) { board.addCreature({ id: "sausage", ...at }, { kind: "sausage" }); hpOf.set("sausage", N.sausageHp); }
    const S = { hp: N.heroHp, maxHp: N.heroHp, kills: 0, moved: false, screen: null, log: [] };
    const note = (s) => { S.log.push({ turn: board.turn(), text: s }); if (S.log.length > 6) S.log.shift(); };
    // Breath back first, so Turn Intents' escape cap (declared in the same betweenTurns) sees this turn's breath.
    board.on("enterTile", (e) => { if (e.who === "hero") S.moved = true; });
    board.on("betweenTurns", () => { if (!S.moved && board.breath() < N.maxBreath) board.addBreath(N.breathBack); S.moved = false; });
    // 2. Turn Intents (fence 18): it takes the board's one chooseStep slot.
    const intents = createTurnIntents({ kinds: clone(KINDS), menu: clone(MENU), rng: () => tapes.rng(), tier: 0 });
    intents.attach(board, { fallback: () => "wait" });
    intents.on("hit", (e) => {
      const d = e.effect && e.effect.params && typeof e.effect.params.dmg === "number" ? e.effect.params.dmg : 1;
      S.hp = Math.max(0, S.hp - d); note("The sausage's " + (KINDS[e.kind] ? KINDS[e.kind].label : e.kind) + " hits you for " + d + ".");
    });
    intents.on("dodge", (e) => note("You slip the " + (KINDS[e.kind] ? KINDS[e.kind].label : e.kind) + "."));
    // FREE: the sausage drifts toward the Butcher (glue; board.setFreeMove is the board's own hook).
    board.setFreeMove((c, b, dt) => {
      const h = b.hero(), dx = h.x - c.x, dy = h.y - c.y, d = Math.hypot(dx, dy), s = N.creep * dt;
      if (d < 1e-9) return null;
      const mx = (dx / d) * s, my = (dy / d) * s, ok = (x, y) => !b.isBlocked(Math.floor(x / b.tileSize), Math.floor(y / b.tileSize));
      for (const [x, y] of [[c.x + mx, c.y + my], [c.x + (mx ? Math.sign(mx) * s : 0), c.y], [c.x, c.y + (my ? Math.sign(my) * s : 0)]]) if (ok(x, y)) return { x, y };
      return null;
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
        note((played.name || e.card) + " hits the sausage for " + dmg + (c.countered ? " and cancels its " + c.hit.join(", ") : "") + ".");
        if (hpOf.get(e.target) <= 0) { board.removeCreature(e.target); hpOf.delete(e.target); S.kills++; note("The Sausage Link is done."); }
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
    const game = {
      board, deck, intents, screens, view, label: "m1-slice-1-butcher-vs-sausage",
      step(dt) {
        if (game.outcome()) return;                          // the fight is over: the board stops
        const pad = tapes.step();
        screens.step(dt, pad);
        const gp = screens.gate(pad);
        board.step(dt, gp);
        if (gp.pressed("target") && board.target() != null && !screens.busy()) openStrike();
        screens.setMeter("breath", board.breath());
        screens.setMeter("hp", S.hp);
      },
      hud() {
        const creatureHp = {};
        for (const c of board.creatures()) creatureHp[c.id] = hpOf.has(c.id) ? hpOf.get(c.id) : 0;
        return { hp: S.hp, maxHp: S.maxHp, level: 0, kills: S.kills, sharp: 0, maxBreath: N.maxBreath, creatureHp, creatureMaxHp: N.sausageHp, screen: S.screen ? clone(S.screen) : null, log: clone(S.log) };
      },
      outcome() { if (S.hp <= 0) return "lost"; return won() ? "won" : null; },
    };
    return game;
  }
  makeGame.controls = SLICE_CONTROLS;
  makeGame.label = "m1-slice-1-butcher-vs-sausage";
  makeGame.disclosure = "SLICE 1 placeholder numbers (NUMBERS.md, PROPOSED): Butcher " + NUMBERS.heroHp + " HP, Sausage Link " + NUMBERS.sausageHp + " HP, lash 1, coil snap 2, Cleave 2, Skewer 1";
  return makeGame;
}
export default makeSliceGame;
