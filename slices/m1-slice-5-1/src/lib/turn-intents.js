// Smart Critters v1.1 — Turn Intents (PROPOSED). Each TURN on a Turn & Tile Board v1 board, every creature
// declares one intent from the designer menu (kind, planned one-tile step, frozen telegraph tiles, countdown,
// label). Declared at freeze and after every resolve, so the hero sees the plan before each press.
// Resolves in the board's betweenTurns, in board creature order: hit iff the hero's tile is in the frozen
// telegraph and the tile is not SAFE (unless the kind ignores SAFE). Displacement is reported, never applied.
// Counters come in from the game (intents.counter after deck.play). The tool never calls board.press.
// Deterministic: rng is passed in (tapes.rng()); no Math.random, no clock, no dt. Runtime import: Event System only.
import { createEvents } from "./event-system.js";

export const NAME = "smart-critters-turns";
export const VERSION = "1.1.0-proposed";
export const FORMAT = "smart-critters/1.1-turns";
export const DEFAULT_CAPS = Object.freeze({ heroThreats: 2, sameKind: 3, escape: true });
export const EVENTS = Object.freeze(["declare", "resolve", "hit", "dodge", "counter", "strike", "trim", "tier", "clear", "problem"]);
const LOG_MAX = 512;
const WAIT_KIND = Object.freeze({ label: "wait", icon: null, step: "stay", threat: "none" });
const isFn = (f) => typeof f === "function";
const isObj = (o) => o !== null && typeof o === "object" && !Array.isArray(o);
const isNum = (n) => typeof n === "number" && Number.isFinite(n);
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
export function fnv1a(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ("0000000" + h.toString(16)).slice(-8);
}
export class TurnIntentsError extends Error { constructor(code, msg) { super(msg); this.name = "TurnIntentsError"; this.code = code; } }
const bad = (code, msg) => { throw new TurnIntentsError(code, msg); };

/** Check the catalog up front so a typo fails at load, not mid-fight. */
function readCatalog(kinds, menu) {
  if (!isObj(kinds)) bad("kinds", "kinds must be an object { name: { label, step, threat, ... } }");
  if (!Array.isArray(menu) || !menu.length) bad("menu", "menu must be a non-empty array of rows");
  const K = {};
  for (const name of Object.keys(kinds)) {
    const k = kinds[name];
    if (!isObj(k)) bad("kind", "kind " + name + " must be an object");
    if (name === "wait") bad("kind", "'wait' is built in");
    const cd = k.countdown === undefined ? 0 : k.countdown;
    if (!Number.isInteger(cd) || cd < 0 || cd > 9) bad("kind", name + ".countdown must be 0..9");
    if (k.displace !== undefined && !(isObj(k.displace) && Number.isInteger(k.displace.tiles) && k.displace.tiles > 0)) bad("kind", name + ".displace needs { tiles >= 1 }");
    K[name] = k;
  }
  menu.forEach((r, i) => {
    if (!isObj(r) || typeof r.intent !== "string" || !K[r.intent]) bad("menu", "menu row " + i + " needs intent: one of " + Object.keys(K).join(", "));
    if (r.weight !== undefined && !(isNum(r.weight) && r.weight > 0)) bad("menu", "menu row " + i + " weight must be > 0");
    if (r.kinds !== undefined && !Array.isArray(r.kinds)) bad("menu", "menu row " + i + " kinds must be an array");
  });
  return K;
}

/**
 * createTurnIntents({ kinds, menu, caps, rng, events, tier })
 *   kinds: { name: { label, icon, step: "stay"|"toward"|"away"|"strafe"|{dx,dy}, threat, from: "end"|"start",
 *            countdown, ignoresSafe, untargetable, minTier, tiers: { n: { label, icon, hidden, hideTiles } },
 *            effect: { id, params }, displace: { who: "hero"|"self", tiles, dir: "away"|"toward" },
 *            tags: [], onCounter: "cancel"|"weaken"|{ flip: kind }, color } }
 *   threat: "none" | "self" | "around4" | "around8" | "hero" | "row" | "col" | { line: n } | { ring: r } | { tiles: [[dx,dy]] } | [ ...union ]
 *   menu:  [{ id, intent, kinds: [creature kinds], weight, minTier, when: { dist, safeTurns, dodges, strikes, breath, still, turn: {min,max}, sameRow, sameCol }, why }]
 *   caps:  { heroThreats, sameKind, escape }  (GUESSED defaults 2 / 3 / true)
 *   rng:   () => [0,1) from the game (Replay v1 tapes.rng()). Required.
 */
export function createTurnIntents(opts) {
  const o = opts || {};
  if (!isFn(o.rng)) bad("rng", "pass rng: the game's seeded rng (tapes.rng()); this tool never draws its own randomness");
  const K = readCatalog(o.kinds, o.menu);
  const menu = o.menu.map((r, i) => Object.assign({ id: r.id === undefined ? "row" + i : r.id, weight: 1, minTier: 0 }, r));
  const caps = Object.assign({}, DEFAULT_CAPS, o.caps || {});
  const rng = o.rng;
  const bus = o.events && isFn(o.events.on) && isFn(o.events.emit) ? o.events : createEvents();
  const catalog = fnv1a(JSON.stringify({ kinds: o.kinds, menu: o.menu }));
  const S = {
    tier: 0, pendingTier: null, draws: 0, seq: 0, cur: new Map(), kinds: new Map(), flips: new Map(),
    watch: { turn: 0, safeTurns: 0, dodges: 0, strikes: 0, breath: null, still: 0, last: null, byId: {} }, log: [], problems: [],
  };
  if (Number.isInteger(o.tier) && o.tier >= 0 && o.tier <= 3) S.tier = o.tier;
  let B = null, fallback = null, stops = [];

  const emit = (name, p) => bus.emit(name, p);
  const record = (e) => { e.n = ++S.seq; S.log.push(e); if (S.log.length > LOG_MAX) S.log.shift(); return e; };
  const problem = (code, msg) => { const p = { code, message: msg, turn: B ? B.turn() : null }; if (S.problems.length < 64) S.problems.push(p); record({ t: "problem", code, message: msg }); emit("problem", p); };
  const kindOf = (c) => (S.kinds.has(c.id) ? S.kinds.get(c.id) : c.data && typeof c.data.kind === "string" ? c.data.kind : "*");
  const tierLook = (k) => {
    const base = { label: k.label || "?", icon: k.icon || null, hidden: false, hideTiles: false };
    if (!isObj(k.tiers)) return base;
    const keys = Object.keys(k.tiers).map(Number).filter((n) => n <= S.tier).sort((a, b) => a - b);
    for (const n of keys) Object.assign(base, k.tiers[n]);
    return base;
  };
  const labelOf = (k, left) => {
    const t = tierLook(k);
    if (t.hidden) return { label: "?", icon: "?", hidden: true, hideTiles: !!t.hideTiles };
    return { label: t.label + (k.countdown >= 2 ? " " + left : ""), icon: t.icon, hidden: false, hideTiles: !!t.hideTiles };
  };
  const tileKey = (tx, ty) => tx + "," + ty;
  const open = (tx, ty) => !B.isBlocked(tx, ty);
  const occupied = (tx, ty, self) => { const h = B.hero(); if (h.tx === tx && h.ty === ty) return true; const id = B.creatureAt(tx, ty); return id !== null && id !== self; };
  const dist = (a, b) => (B.diagonal ? Math.max(Math.abs(a.tx - b.tx), Math.abs(a.ty - b.ty)) : Math.abs(a.tx - b.tx) + Math.abs(a.ty - b.ty));

  function planStep(k, c, h) {
    if (k.countdown >= 2) return { dx: 0, dy: 0 };                     // a winding intent roots the creature
    const s = k.step === undefined ? "stay" : k.step;
    const sx = Math.sign(h.tx - c.tx), sy = Math.sign(h.ty - c.ty);
    let tries = [];
    if (s === "toward" || s === "away") {
      const m = s === "toward" ? 1 : -1;
      const xFirst = Math.abs(h.tx - c.tx) >= Math.abs(h.ty - c.ty);
      const ax = { dx: sx * m, dy: 0 }, ay = { dx: 0, dy: sy * m };
      tries = xFirst ? [ax, ay] : [ay, ax];
    } else if (s === "strafe") {
      tries = Math.abs(h.tx - c.tx) >= Math.abs(h.ty - c.ty) ? [{ dx: 0, dy: 1 }, { dx: 0, dy: -1 }] : [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }];
    } else if (isObj(s) && Number.isInteger(s.dx) && Number.isInteger(s.dy)) {
      tries = [{ dx: Math.max(-1, Math.min(1, s.dx)), dy: Math.max(-1, Math.min(1, s.dy)) }];
    }
    for (const t of tries) {
      if (!t.dx && !t.dy) continue;
      if (t.dx && t.dy && !B.diagonal) continue;
      const nx = c.tx + t.dx, ny = c.ty + t.dy;
      if (open(nx, ny) && !occupied(nx, ny, c.id)) return t;
    }
    return { dx: 0, dy: 0 };
  }
  function shape(th, a, h, out) {
    if (th === undefined || th === "none" || th === null) return;
    if (Array.isArray(th)) { for (const s of th) shape(s, a, h, out); return; }
    const add = (tx, ty) => { if (open(tx, ty)) out.set(tileKey(tx, ty), [tx, ty]); };
    if (th === "self") add(a.tx, a.ty);
    else if (th === "hero") add(h.tx, h.ty);
    else if (th === "around4") { add(a.tx + 1, a.ty); add(a.tx - 1, a.ty); add(a.tx, a.ty + 1); add(a.tx, a.ty - 1); }
    else if (th === "around8") { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) add(a.tx + dx, a.ty + dy); }
    else if (th === "row") { for (let tx = 0; tx < B.cols; tx++) if (tx !== a.tx) add(tx, a.ty); }
    else if (th === "col") { for (let ty = 0; ty < B.rows; ty++) if (ty !== a.ty) add(a.tx, ty); }
    else if (isObj(th) && Number.isInteger(th.line)) {
      const xFirst = Math.abs(h.tx - a.tx) >= Math.abs(h.ty - a.ty);
      const dx = xFirst ? Math.sign(h.tx - a.tx) || 1 : 0, dy = xFirst ? 0 : Math.sign(h.ty - a.ty) || 1;
      for (let i = 1; i <= th.line; i++) { const tx = a.tx + dx * i, ty = a.ty + dy * i; if (!open(tx, ty)) break; add(tx, ty); }
    } else if (isObj(th) && Number.isInteger(th.ring)) {
      for (let dy = -th.ring; dy <= th.ring; dy++) for (let dx = -th.ring; dx <= th.ring; dx++) if (dx || dy) add(a.tx + dx, a.ty + dy);
    } else if (isObj(th) && Array.isArray(th.tiles)) { for (const t of th.tiles) if (Array.isArray(t)) add(a.tx + t[0], a.ty + t[1]); }
  }
  function tilesFor(k, c, step, h) {
    const anchor = k.from === "start" ? { tx: c.tx, ty: c.ty } : { tx: c.tx + step.dx, ty: c.ty + step.dy };
    const m = new Map(); shape(k.threat, anchor, h, m);
    return Array.from(m.values()).sort((p, q) => p[1] - q[1] || p[0] - q[0]);
  }
  function watchFor(c, h) {
    const w = S.watch;
    return { dist: dist(c, h), safeTurns: w.safeTurns, dodges: w.dodges, strikes: w.strikes, breath: B.breath() === Infinity ? 99 : B.breath(), still: w.still, turn: B.turn(), sameRow: c.ty === h.ty, sameCol: c.tx === h.tx };
  }
  const WHY = { dist: (v) => "you were " + v + " tiles away", safeTurns: (v) => "you sat on SAFE " + v + " turns", dodges: (v) => "you dodged " + v + " times", strikes: (v) => "you struck " + v + " times", breath: (v) => "breath " + v, still: (v) => "you stood still " + v + " turns", turn: (v) => "turn " + v, sameRow: () => "you shared its row", sameCol: () => "you shared its column" };
  function fits(when, wv) {
    if (!isObj(when)) return [];
    const why = [];
    for (const key of Object.keys(when)) {
      const c = when[key], v = wv[key];
      if (v === undefined) return null;
      if (typeof c === "boolean") { if (v !== c) return null; if (c) why.push(WHY[key](v)); continue; }
      if (!isObj(c)) return null;
      if (isNum(c.min) && !(v >= c.min)) return null;
      if (isNum(c.max) && !(v <= c.max)) return null;
      why.push(WHY[key](v));
    }
    return why;
  }
  function makeIntent(c, kindName, row, turn, h, why, left) {
    const k = kindName === "wait" ? WAIT_KIND : K[kindName];
    const step = kindName === "wait" ? { dx: 0, dy: 0 } : planStep(k, c, h);
    const L = left === undefined ? (k.countdown >= 2 ? k.countdown : 1) : left;
    const look = labelOf(k, L);
    return {
      id: c.id, kind: kindName, row: row ? row.id : null, weight: row ? row.weight : 0, turn, tier: S.tier,
      from: [c.tx, c.ty], step, tiles: tilesFor(k, c, step, h), left: L, countdown: k.countdown >= 2,
      label: look.label, icon: look.icon, hidden: look.hidden, hideTiles: look.hideTiles,
      tags: Array.isArray(k.tags) ? k.tags.slice() : [], ignoresSafe: !!k.ignoresSafe, untargetable: !!k.untargetable,
      countered: false, weakened: false, forced: false, why,
    };
  }
  function trimToWait(it, h, reason) {
    const c = { id: it.id, tx: it.from[0], ty: it.from[1] };
    const w = makeIntent(c, "wait", null, it.turn, h, [it.id + " waits: " + reason], 1);
    w.forced = true; w.trimmed = it.kind;
    S.cur.set(it.id, w);
    record({ t: "trim", turn: it.turn, id: it.id, kind: it.kind, reason });
    emit("trim", { id: it.id, kind: it.kind, reason, turn: it.turn });
    return w;
  }
  const firing = (it) => !it.countered && it.left === 1 && it.tiles.length > 0;
  function applyCaps(freshIds, h) {
    const order = () => freshIds.map((id) => S.cur.get(id)).filter((it) => it.kind !== "wait")
      .sort((a, b) => a.weight - b.weight || (freshIds.indexOf(b.id) - freshIds.indexOf(a.id)));
    const all = () => Array.from(S.cur.values());
    // 0. A NEW countdown may not threaten any tile the hero could be standing on when it fires (within left-1 steps),
    //    unless SAFE blocks it. Then the hero's wait tile is never covered by a carried countdown, whoever stands where,
    //    and a carried countdown never has to be cut (Q8). GUESSED (Toolman), see ASSUMPTIONS.md.
    if (caps.escape) for (const it of order().filter((x) => x.countdown && x.left > 1)) {
      const reach = it.left - 1;
      const bad = it.tiles.some((t) => Math.abs(t[0] - h.tx) + Math.abs(t[1] - h.ty) <= reach && !(B.tileType(t[0], t[1]) === "safe" && !it.ignoresSafe));
      if (bad) trimToWait(it, h, "caps: that " + it.kind + " would leave no escape tile when it fires");
    }
    // 1. same kind
    if (isNum(caps.sameKind)) for (;;) {
      const n = {}; for (const it of all()) if (it.kind !== "wait") n[it.kind] = (n[it.kind] || 0) + 1;
      const over = Object.keys(n).find((k) => n[k] > caps.sameKind); if (!over) break;
      const v = order().find((it) => it.kind === over);
      if (!v) { problem("cap-conflict", "sameKind: only carried countdowns left for " + over); break; }
      trimToWait(v, h, "caps allow " + caps.sameKind + " " + over + " per turn");
    }
    // 2. threats on the hero's tile
    const onHero = (it) => firing(it) && it.tiles.some((t) => t[0] === h.tx && t[1] === h.ty);
    if (isNum(caps.heroThreats)) for (;;) {
      if (all().filter(onHero).length <= caps.heroThreats) break;
      const v = order().find(onHero);
      if (!v) { problem("cap-conflict", "heroThreats: only carried countdowns left"); break; }
      trimToWait(v, h, "caps allow " + caps.heroThreats + " threats on your tile");
    }
    // 3. escape tile (reachable or wait); waived when out of breath
    if (caps.escape) {
      const reach = B.reachable();
      let freeGeo = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || (dx && dy && !B.diagonal)) continue;
        const nx = h.tx + dx, ny = h.ty + dy;
        if (open(nx, ny) && !(dx && dy && (!open(h.tx + dx, h.ty) || !open(h.tx, h.ty + dy))) && !occupied(nx, ny, "hero")) freeGeo++;
      }
      const waived = reach.length === 0 && freeGeo > 0;
      const opts = [{ tx: h.tx, ty: h.ty }].concat(reach);
      const safeOpt = (p) => !all().some((it) => firing(it) && it.tiles.some((t) => t[0] === p.tx && t[1] === p.ty) && !(B.tileType(p.tx, p.ty) === "safe" && !it.ignoresSafe));
      if (!waived) for (;;) {
        if (opts.some(safeOpt)) break;
        const v = order().find((it) => firing(it) && opts.some((p) => it.tiles.some((t) => t[0] === p.tx && t[1] === p.ty)));
        if (!v) { problem("cap-conflict", "escape: only carried countdowns cover every escape tile"); break; }
        trimToWait(v, h, "caps needed an escape tile");
      }
    }
  }
  function declare(reason) {
    if (!B || B.mode() !== "turn") return;
    if (S.pendingTier !== null) { const from = S.tier; S.tier = S.pendingTier; S.pendingTier = null; record({ t: "tier", turn: B.turn(), from, to: S.tier }); emit("tier", { from, to: S.tier, turn: B.turn() }); }
    const turn = B.turn(), h = B.hero(), prev = S.cur, fresh = [];
    S.cur = new Map();
    for (const c of B.creatures()) {
      const p = prev.get(c.id);
      if (p && p.turn === turn) { S.cur.set(c.id, p); continue; }
      if (p && p.turn === turn - 1 && p.left > 1 && !p.countered && p.kind !== "wait") {   // countdown carries on, same frozen tiles
        const k = K[p.kind], look = labelOf(k, p.left - 1);
        S.cur.set(c.id, Object.assign(clone(p), { turn, tier: S.tier, left: p.left - 1, from: [c.tx, c.ty], step: { dx: 0, dy: 0 }, label: look.label, icon: look.icon, hidden: look.hidden, hideTiles: look.hideTiles, carried: true }));
        continue;
      }
      const ck = kindOf(c), wv = watchFor(c, h);
      const r = rng(); S.draws++;
      let row = null, why = null;
      const flip = S.flips.get(c.id);
      if (flip && K[flip]) { S.flips.delete(c.id); row = { id: "flip", weight: 1 }; why = [c.id + " " + flip + ": it was flipped by your strike"]; }
      if (!row) {
        const cands = [];
        for (const m of menu) {
          if (m.kinds && !m.kinds.includes(ck)) continue;
          if (m.minTier > S.tier || (K[m.intent].minTier || 0) > S.tier) continue;
          const w = fits(m.when, wv); if (w === null) continue;
          cands.push({ m, w });
        }
        let total = 0; for (const x of cands) total += x.m.weight;
        let acc = 0;
        for (const x of cands) { acc += x.m.weight; if (r * total < acc) { row = x.m; why = x.w; break; } }
        if (!row && cands.length) { row = cands[cands.length - 1].m; why = cands[cands.length - 1].w; }
      }
      const kindName = row ? (row.id === "flip" ? flip : row.intent) : "wait";
      const it = makeIntent(c, kindName, row && row.id !== "flip" ? row : row ? { id: "flip", weight: 1 } : null, turn, h, [], undefined);
      if (!row) it.why = [c.id + " waits: no menu row fits"];
      else if (row.id === "flip") it.why = why;
      else it.why = [c.id + " " + it.label + ": " + (typeof row.why === "string" ? row.why : why.length ? why.join(", ") : "menu pick (weight " + row.weight + ")")];
      S.cur.set(c.id, it); fresh.push(c.id);
    }
    applyCaps(fresh, h);
    const list = Array.from(S.cur.values()).map((it) => ({ id: it.id, kind: it.kind, label: it.label, tiles: it.tiles.map((t) => t.slice()), step: Object.assign({}, it.step), from: it.from.slice(), left: it.left, forced: it.forced, hidden: it.hidden }));
    record({ t: "declare", turn, reason, tier: S.tier, hero: [h.tx, h.ty], intents: list });
    emit("declare", { turn, reason, tier: S.tier, intents: list });
  }
  function resolve() {
    const h = B.hero(), ht = B.tileType(h.tx, h.ty), turn = B.turn(), w = S.watch;
    w.safeTurns = ht === "safe" ? w.safeTurns + 1 : 0;
    const here = tileKey(h.tx, h.ty);
    w.still = w.last === here ? w.still + 1 : 0; w.last = here; w.turn = turn; w.breath = B.breath() === Infinity ? "inf" : B.breath();
    const present = B.creatures().map((c) => c.id);
    const ids = present.filter((id) => S.cur.has(id)).concat(Array.from(S.cur.keys()).filter((id) => !present.includes(id)));
    for (const id of ids) {
      const it = S.cur.get(id);
      if (it.turn !== turn - 1) continue;
      const c = B.creature(id);
      const res = { t: "resolve", turn: it.turn, id, kind: it.kind, label: it.label, tiles: it.tiles.map((t) => t.slice()), hero: [h.tx, h.ty], heroTile: ht, hit: false };
      if (!c) res.reason = "gone";
      else if (it.countered) res.reason = it.flipped ? "flipped" : "countered";
      else if (it.left > 1) { res.reason = "winding"; res.left = it.left; }
      else if (!it.tiles.length) res.reason = it.kind === "wait" ? "waited" : "no-threat";
      else {
        const inT = it.tiles.some((t) => t[0] === h.tx && t[1] === h.ty);
        const safe = ht === "safe" && !it.ignoresSafe;
        res.hit = inT && !safe; res.reason = res.hit ? "hit" : inT ? "safe" : "dodge";
        if (res.hit) {
          const k = K[it.kind], eff = clone(k.effect) || { id: "hit", params: {} };
          if (it.weakened) { eff.weakened = true; if (isObj(eff.params)) for (const p of Object.keys(eff.params)) if (isNum(eff.params[p])) eff.params[p] = Math.floor(eff.params[p] * (isNum(k.weaken) ? k.weaken : 0.5)); }
          if (k.displace) {
            const who = k.displace.who === "self" ? "self" : "hero";
            const sx = Math.sign(h.tx - c.tx), sy = Math.sign(h.ty - c.ty), m = (k.displace.dir || (who === "hero" ? "away" : "toward")) === "away" ? 1 : -1;
            const d = who === "hero" ? { dx: sx * m, dy: sy * m } : { dx: sx * -m, dy: sy * -m };
            eff.displace = { who, id: who === "self" ? id : "hero", tiles: k.displace.tiles, dx: d.dx, dy: d.dy, applied: false };
          }
          res.effect = eff;
        }
        if (res.reason === "dodge") { w.dodges++; (w.byId[id] = w.byId[id] || { dodges: 0, strikes: 0 }).dodges++; }
      }
      if (c && !(c.tx === it.from[0] + it.step.dx && c.ty === it.from[1] + it.step.dy)) res.moved = "step-blocked";
      record(res);
      emit("resolve", res);
      if (res.reason === "hit") emit("hit", res);
      if (res.reason === "dodge") emit("dodge", res);
    }
  }
  function clear(reason) {
    if (!S.cur.size) return;
    S.cur = new Map();
    record({ t: "clear", turn: B ? B.turn() : null, reason });
    emit("clear", { reason });
  }
  function chooseStep(v, b) {
    const it = S.cur.get(v.id);
    if (!it || it.turn !== B.turn()) return fallback ? fallback(v, b) : "wait";
    if (it.countered || it.left > 1 || (!it.step.dx && !it.step.dy)) return "wait";
    if (v.tx !== it.from[0] || v.ty !== it.from[1]) return "wait";
    return { dx: it.step.dx, dy: it.step.dy };
  }
  const inView = (tx, ty, view) => {
    if (!view || !isNum(view.width) || !isNum(view.height)) return true;
    const T = B.tileSize * (isNum(view.scale) && view.scale > 0 ? view.scale : 1), ox = isNum(view.x) ? view.x : 0, oy = isNum(view.y) ? view.y : 0;
    const x = ox + tx * T, y = oy + ty * T;
    return x + T > 0 && y + T > 0 && x < view.width && y < view.height;
  };
  const live = () => (B && B.mode() === "turn" ? Array.from(S.cur.values()).filter((it) => it.turn === B.turn()) : []);
  const pub = (it) => (it ? clone(it) : null);

  const api = {
    NAME, VERSION, FORMAT,
    /** Take the board's single chooseStep slot. fallback(view, board) runs only for creatures with no intent this turn. */
    attach(board, ao) {
      if (!board || !isFn(board.setChooseStep) || !isFn(board.on) || !isFn(board.creatures)) bad("board", "attach needs a Turn & Tile Board v1 board");
      if (B) api.detach();
      B = board; fallback = ao && isFn(ao.fallback) ? ao.fallback : null;
      B.setChooseStep(chooseStep);
      stops = [B.on("freeze", () => declare("freeze")), B.on("betweenTurns", () => { resolve(); declare("turn"); }), B.on("unfreeze", (e) => clear(e && e.reason || "unfreeze"))];
      if (B.mode() === "turn" && !live().length) declare("attach");
      return api;
    },
    detach() { for (const s of stops) if (isFn(s)) s(); stops = []; if (B) B.setChooseStep(fallback); B = null; return api; },
    /** Set a creature's kind (or pass addCreature data.kind). Used at its next fresh declare. */
    kind(id, k) { if (k === undefined) return S.kinds.get(id) || null; S.kinds.set(id, k); return api; },
    of: (id) => pub(live().find((it) => it.id === id)),
    intents: () => live().map(pub),
    /** Screens markers: { id: { label, icon, color } } for creatures inside the view (same view object as board.draw). */
    markers(view) {
      const out = {};
      for (const it of live()) {
        const c = B.creature(it.id); if (!c || !inView(c.tx, c.ty, view)) continue;
        out[it.id] = { label: it.label + (it.countered ? " ✕" : ""), icon: it.icon, color: it.countered ? "#8a8f98" : it.left > 1 ? "#ffb347" : it.kind === "wait" ? "#9fb0c8" : (K[it.kind] && K[it.kind].color) || "#ff6b5a" };
      }
      return out;
    },
    /** Telegraph tiles as Screens highlights. Firing tiles are red, winding (countdown) tiles amber, and the tile a
     *  creature will step onto pale (audit A4: the step is part of the shown plan). */
    highlights(view) {
      const seen = new Map();
      for (const it of live()) {
        if (it.countered || it.hideTiles) continue;
        const color = it.left > 1 ? "rgba(255,179,71,0.34)" : "rgba(255,90,70,0.36)";
        for (const t of it.tiles) { const k = tileKey(t[0], t[1]); if (!inView(t[0], t[1], view)) continue; if (!seen.has(k) || it.left === 1) seen.set(k, { tx: t[0], ty: t[1], color }); }
      }
      for (const it of live()) {
        if (it.countered || it.hidden || it.left > 1 || (!it.step.dx && !it.step.dy)) continue;
        const tx = it.from[0] + it.step.dx, ty = it.from[1] + it.step.dy, k = tileKey(tx, ty);
        if (!seen.has(k) && inView(tx, ty, view)) seen.set(k, { tx, ty, color: "rgba(214,224,255,0.24)", step: it.id });
      }
      return Array.from(seen.values()).sort((a, b) => a.ty - b.ty || a.tx - b.tx);
    },
    /** For deck.strikeOffer(target): { id, intent: [kind, ...tags] }. Hidden or burrowed intents offer nothing to counter. */
    strikeTarget(id) {
      const it = live().find((x) => x.id === id);
      if (!it) return { id, intent: [] };
      if (it.hidden) return { id, intent: [], hidden: true };
      if (it.untargetable) return { id, intent: [], untargetable: true };
      return { id, intent: [it.kind].concat(it.tags) };
    },
    /** After deck.play(item.iid): pass the strikeOffer item (or the card). Counters matching the intent cancel it (or weaken / flip). */
    counter(id, played) {
      api.noteStrike(id, played);
      const it = live().find((x) => x.id === id);
      const counters = played && Array.isArray(played.counters) ? played.counters : played && played.card && Array.isArray(played.card.counters) ? played.card.counters : [];
      const out = (countered, reason, hit) => { const r = { id, countered, reason, hit: hit || [] }; record({ t: "counter", turn: B ? B.turn() : null, id, countered, reason }); emit("counter", r); return r; };
      if (!it) return out(false, "no-intent");
      if (it.countered) return out(false, "already-countered");
      if (it.hidden) return out(false, "hidden");
      if (it.untargetable) return out(false, "untargetable");
      const hit = counters.filter((t) => t === it.kind || it.tags.includes(t));
      if (!hit.length) return out(false, "no-counter");
      const how = K[it.kind].onCounter || "cancel";
      if (how === "weaken") { if (it.weakened) return out(false, "already-weakened"); it.weakened = true; return out(true, "weakened", hit); }
      it.countered = true;
      if (isObj(how) && typeof how.flip === "string" && K[how.flip]) { it.flipped = true; S.flips.set(id, how.flip); return out(true, "flipped", hit); }
      return out(true, "countered", hit);
    },
    /** The game reports a strike (counter() calls this itself). Feeds the strikes watch number for menu rows. */
    noteStrike(id, played) {
      S.watch.strikes++; (S.watch.byId[id] = S.watch.byId[id] || { dodges: 0, strikes: 0 }).strikes++;
      const card = played && (played.id || (played.card && played.card.id)) || null;
      record({ t: "strike", turn: B ? B.turn() : null, id, card }); emit("strike", { id, card });
      return S.watch.strikes;
    },
    tier: () => S.tier,
    pendingTier: () => S.pendingTier,
    /** Dread tier 0..3. Applies at the next declare, never mid-turn. */
    setTier(n) { if (!Number.isInteger(n) || n < 0 || n > 3) return false; S.pendingTier = n === S.tier ? null : n; return true; },
    why(id) {
      const its = live().filter((it) => id === undefined || it.id === id);
      return its.reduce((a, it) => a.concat(it.why), []);
    },
    watch: () => clone(S.watch),
    log: () => clone(S.log),
    problems: () => clone(S.problems),
    on: (name, fn) => bus.on(name, fn),
    caps: () => Object.assign({}, caps),
    catalog: () => catalog,
    toJSON() {
      return { format: FORMAT, version: VERSION, catalog, tier: S.tier, pendingTier: S.pendingTier, draws: S.draws, seq: S.seq,
        intents: Array.from(S.cur.values()).map(clone), kinds: Array.from(S.kinds.entries()), flips: Array.from(S.flips.entries()),
        watch: clone(S.watch), log: clone(S.log), problems: clone(S.problems) };
    },
    /** Restore from toJSON() at the same press the Replay tape restores the board to. Refuses another catalog. */
    load(j) {
      let d = j;
      if (typeof d === "string") { try { d = JSON.parse(d); } catch (e) { return { ok: false, reason: "not-json" }; } }
      if (!isObj(d) || d.format !== FORMAT) return { ok: false, reason: "format" };
      if (d.catalog !== catalog) return { ok: false, reason: "catalog" };
      if (!Array.isArray(d.intents) || !isObj(d.watch)) return { ok: false, reason: "shape" };
      S.tier = d.tier; S.pendingTier = d.pendingTier; S.draws = d.draws; S.seq = d.seq;
      S.cur = new Map(d.intents.map((it) => [it.id, clone(it)]));
      S.kinds = new Map(d.kinds || []); S.flips = new Map(d.flips || []);
      S.watch = clone(d.watch); S.log = clone(d.log || []); S.problems = clone(d.problems || []);
      return { ok: true };
    },
    hash: () => fnv1a(JSON.stringify(api.toJSON())),
  };
  return api;
}
export default createTurnIntents;
