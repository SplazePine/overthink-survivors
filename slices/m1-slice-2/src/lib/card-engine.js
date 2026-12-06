// Card Engine v1.1 (card-engine-v1.1, 0.1.1-proposed). PROPOSED, not DONE. Upgrade of the sealed v1: adds a per-card level and level-evolve.
// Cards as DATA and RULES only (no screens). The game owns what an effect does; the engine owns
// pools, deck/hand/discard/owned, seeded offers + picks, strikeOffer with counter-intent tags,
// evolve / combo / chain / splinter rebuild, variants, the third-repeat swap, locked debts,
// changing-card hooks, dread tiers, a run log, and save/load. No Math.random, no clock.
// Defaults: v1 QUESTIONS.md 1-6 (Splaze 5:10 PM CST) and v1.1 QUESTIONS.md 1-6 (Splaze 5:36 PM CST), as written.
import { createEvents } from "./event-system.js";

export const NAME = "CardEngine";
export const VERSION = "0.1.1-proposed";
export const FORMAT = "card-engine/1.1";
export const FORMATS_READ = Object.freeze(["card-engine/1", "card-engine/1.1"]);
export const ZONES = Object.freeze(["deck", "hand", "discard", "owned"]);
export const EVENTS = Object.freeze(["offer", "pick", "play", "evolve", "combo", "swap", "lock", "unlock", "rebuild", "change"]);
export const RARITY = Object.freeze({ common: 10, uncommon: 5, rare: 2, legendary: 1 });
export const DEFAULTS = Object.freeze({ swapLimit: 2, splinterPieces: 3, chainLength: 4, logMax: 100000 });

export class CardError extends Error {
  constructor(code, message) { super(message); this.name = "CardError"; this.code = code; }
}
const ce = (c, m) => { throw new CardError(c, m); };
const isStr = (s) => typeof s === "string" && s.length > 0 && s.length <= 128;
const isInt = (n) => Number.isInteger(n);
const isFn = (f) => typeof f === "function";
const arr = (a) => (Array.isArray(a) ? a.slice() : []);
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const deepFreeze = (o) => { if (o && typeof o === "object" && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) deepFreeze(o[k]); } return o; };
/** Seeded 32-bit generator; its whole state is one integer (saved with the run). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  const rng = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  rng.state = () => a >>> 0;
  rng.setState = (s) => { a = s >>> 0; };
  return rng;
}
export function fnv1a(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}

function readCards(list, rules, rarityTable) {
  if (!Array.isArray(list) || !list.length) ce("no-cards", "createCards needs { cards: [ ... ] } with at least one card.");
  const cat = new Map();
  const put = (c, where) => {
    if (!c || typeof c !== "object") ce("bad-card", where + " is not an object.");
    if (!isStr(c.id)) ce("bad-card", where + " needs an id (text).");
    if (cat.has(c.id)) ce("dup-card", "Card id " + JSON.stringify(c.id) + " is used twice.");
    const tier = c.tier === undefined ? 0 : c.tier;
    if (!isInt(tier) || tier < 0 || tier > 3) ce("bad-card", c.id + ": tier must be 0..3.");
    if (c.tierMax !== undefined && (!isInt(c.tierMax) || c.tierMax < tier || c.tierMax > 3)) ce("bad-card", c.id + ": tierMax must be tier..3.");
    const w = typeof c.rarity === "number" ? c.rarity : rarityTable[c.rarity === undefined ? "common" : c.rarity];
    if (!(typeof w === "number" && w > 0 && Number.isFinite(w))) ce("bad-card", c.id + ": rarity must be a weight above 0 or one of " + Object.keys(rarityTable).join(", ") + ".");
    const card = {
      id: c.id, name: isStr(c.name) ? c.name : c.id, family: isStr(c.family) ? c.family : "upgrade",
      tags: arr(c.tags).filter(isStr), tier, tierMax: c.tierMax === undefined ? 3 : c.tierMax, rarity: c.rarity === undefined ? "common" : c.rarity,
      art: typeof c.art === "string" ? c.art : null, text: typeof c.text === "string" ? c.text : "",
      effect: c.effect && isStr(c.effect.id) ? { id: c.effect.id, params: clone(c.effect.params) || {} } : null,
      counters: arr(c.counters).filter(isStr), variantOf: isStr(c.variantOf) ? c.variantOf : null,
      shifting: !!c.shifting, fractal: !!c.fractal, reversible: c.reversible !== false,
      splinterOf: isStr(c.splinterOf) ? c.splinterOf : null, piece: isInt(c.piece) ? c.piece : null,
    };
    card.weight = w;
    cat.set(card.id, deepFreeze(card));
  };
  list.forEach((c, i) => put(c, "cards[" + i + "]"));
  // Splinter rules register their piece cards: base~1 .. base~N (same family / tier / rarity as the base).
  for (const r of rules.splinter) {
    const base = cat.get(r.base);
    for (let k = 1; k <= r.pieces; k++) {
      const id = r.base + "~" + k;
      if (cat.has(id)) continue;
      put({ id, name: base.name + " (piece " + k + "/" + r.pieces + ")", family: base.family, tags: base.tags.concat(["splinter"]), tier: base.tier,
        tierMax: base.tierMax, rarity: base.rarity, art: base.art, text: "One of " + r.pieces + " pieces of " + base.name + ".", effect: null, splinterOf: r.base, piece: k }, id);
    }
  }
  return cat;
}
function readRules(r, known) {
  const R = r || {};
  const need = (id, where) => { if (!known.has(id)) ce("bad-rule", where + " uses unknown card " + JSON.stringify(id) + "."); return id; };
  const out = { evolve: [], combo: [], chain: [], splinter: [] };
  arr(R.splinter).forEach((s, i) => {
    const w = "rules.splinter[" + i + "]";
    need(s.base, w); need(s.result, w);
    const n = s.pieces === undefined ? DEFAULTS.splinterPieces : s.pieces;
    if (!isInt(n) || n < 2 || n > 12) ce("bad-rule", w + ": pieces must be 2..12.");
    out.splinter.push({ base: s.base, result: s.result, pieces: n });
  });
  return { out, R, need };
}
function finishRules(pre, cat) {
  const { out, R } = pre;
  const need = (id, where) => { if (!cat.has(id)) ce("bad-rule", where + " uses unknown card " + JSON.stringify(id) + "."); return id; };
  arr(R.evolve).forEach((e, i) => {
    const w = "rules.evolve[" + i + "]";
    need(e.from, w); need(e.to, w);
    // v1.1: by "copies" (count) or by "level" (atLevel). A v1 rule has no "by": it means copies, count = atLevel.
    const by = e.by === undefined ? "copies" : e.by;
    if (by !== "copies" && by !== "level") ce("bad-rule", w + ': by must be "copies" or "level".');
    if (by === "level" && e.atLevel === undefined) ce("bad-rule", w + ": a level rule needs atLevel.");
    const raw = by === "copies" ? (e.count !== undefined ? e.count : e.atLevel) : e.atLevel;
    const lv = raw === undefined ? 1 : raw;
    if (!isInt(lv) || lv < 1 || lv > 99) ce("bad-rule", w + ": " + (by === "copies" ? "count (copies owned)" : "atLevel") + " must be 1..99.");
    const rest = { requires: arr(e.requires).map((x) => need(x, w)), runLevel: isInt(e.runLevel) ? e.runLevel : null, flag: isStr(e.flag) ? e.flag : null };
    out.evolve.push(by === "copies" ? Object.assign({ from: e.from, to: e.to, by, count: lv }, rest) : Object.assign({ from: e.from, to: e.to, by, atLevel: lv }, rest));
  });
  arr(R.combo).forEach((c, i) => {
    const w = "rules.combo[" + i + "]";
    const parts = arr(c.parts).map((x) => need(x, w));
    if (parts.length < 2) ce("bad-rule", w + ": a combo needs 2 or more parts.");
    out.combo.push({ parts, result: need(c.result, w), consume: c.consume !== false });
  });
  arr(R.chain).forEach((c, i) => {
    const w = "rules.chain[" + i + "]";
    const len = c.length === undefined ? DEFAULTS.chainLength : c.length;
    if (!isInt(len) || len < 2 || len > 32) ce("bad-rule", w + ": length must be 2..32.");
    out.chain.push({ length: len, result: need(c.result, w) });
  });
  return out;
}

/**
 * createCards({ seed, cards, rules, pools, events, swapLimit, rarity, tier, level, flags })
 * seed: whole number (required). cards: catalog. rules: { evolve, combo, chain, splinter }.
 */
export function createCards(options) {
  const o = options || {};
  if (!isInt(o.seed)) ce("no-seed", "createCards needs a whole-number seed (the engine never uses an unseeded random or a clock).");
  const rarityTable = Object.assign({}, RARITY, o.rarity || {});
  const pre = readRules(o.rules, new Map(arr(o.cards).filter((c) => c && isStr(c.id)).map((c) => [c.id, 1])));
  const cat = readCards(o.cards, pre.out, rarityTable);
  const rules = finishRules(pre, cat);
  const swapLimit = o.swapLimit === undefined ? DEFAULTS.swapLimit : o.swapLimit;
  if (!isInt(swapLimit) || swapLimit < 1 || swapLimit > 99) ce("bad-swap", "swapLimit must be 1..99 (a card may be shown that many times).");
  const bus = o.events && isFn(o.events.on) && isFn(o.events.emit) ? o.events : createEvents();
  // The fingerprint keeps v1's exact shape for v1-style (copies) rules, so a v1 save still matches (v1.1 compat).
  const printRules = Object.assign({}, rules, { evolve: rules.evolve.map((r) => (r.by === "copies"
    ? { from: r.from, to: r.to, atLevel: r.count, requires: r.requires, runLevel: r.runLevel, flag: r.flag }
    : { from: r.from, to: r.to, by: "level", atLevel: r.atLevel, requires: r.requires, runLevel: r.runLevel, flag: r.flag })) });
  const catalogPrint = fnv1a(JSON.stringify([...cat.values()]) + JSON.stringify(printRules) + "|" + swapLimit);
  const hooks = { shift: null, fractal: null, strikeValid: null };

  const S = {
    seed: o.seed >>> 0, tier: isInt(o.tier) ? Math.max(0, Math.min(3, o.tier)) : 0, level: isInt(o.level) ? o.level : 0,
    flags: {}, levels: {}, nextIid: 1, zones: { deck: [], hand: [], discard: [], owned: [] }, pools: {}, shown: {},
    lastOffer: null, picks: 0, chainCount: rules.chain.map(() => 0), fired: [], log: [],
  };
  const rng = mulberry32(S.seed);
  for (const [k, v] of Object.entries(o.flags || {})) S.flags[k] = clone(v);
  for (const [name, ids] of Object.entries(o.pools || {})) setPool(name, ids);

  function setPool(name, ids) {
    if (!isStr(name) || !Array.isArray(ids)) return false;
    const list = [];
    for (const id of ids) if (cat.has(id) && !list.includes(id)) list.push(id);
    S.pools[name] = list;
    return true;
  }
  const record = (type, payload) => {
    const e = Object.assign({ i: S.log.length, type }, clone(payload));
    if (S.log.length < DEFAULTS.logMax) S.log.push(e);
    if (EVENTS.includes(type)) bus.emit(type, deepFreeze(clone(e)));
    return e;
  };
  const find = (iid) => { for (const z of ZONES) { const i = S.zones[z].findIndex((c) => c.iid === iid); if (i >= 0) return { z, i, c: S.zones[z][i] }; } return null; };
  const faceOf = (inst) => cat.get(inst.face || inst.id);
  const ownedUnlocked = (id) => S.zones.owned.filter((c) => c.id === id && !c.locked);
  const lockedIds = () => { const s = new Set(); for (const z of ZONES) for (const c of S.zones[z]) if (c.locked) s.add(c.id); return s; };
  const inTier = (card) => card.tier <= S.tier && S.tier <= card.tierMax;
  const view = (inst) => deepFreeze({ iid: inst.iid, id: inst.id, face: inst.face || inst.id, locked: !!inst.locked, unlock: clone(inst.unlock) || null, card: faceOf(inst) });
  function newInst(id, extra) { const c = Object.assign({ iid: "c" + S.nextIid++, id }, extra || {}); return c; }
  function addTo(zone, id, opts) {
    if (!ZONES.includes(zone) || !cat.has(id)) return null;
    const p = opts || {};
    const inst = newInst(id);
    if (p.locked) { inst.locked = true; inst.unlock = clone(p.unlock) || {}; if (inst.unlock.picks !== undefined) inst.unlock.atPick = S.picks + inst.unlock.picks; }
    if (p.top) S.zones[zone].unshift(inst); else S.zones[zone].push(inst);
    if (inst.locked) record("lock", { iid: inst.iid, id, zone, unlock: inst.unlock });
    return inst;
  }
  const takeOwned = (id, count) => { const out = []; for (let k = 0; k < count; k++) { const i = S.zones.owned.findIndex((c) => c.id === id && !c.locked); if (i < 0) break; out.push(S.zones.owned.splice(i, 1)[0].iid); } return out; };

  function weightOf(card, filter) {
    const t = filter && filter.weights;
    if (t && typeof t === "object") { const w = typeof card.rarity === "string" ? t[card.rarity] : undefined; if (typeof w === "number") return w > 0 ? w : 0; }
    return card.weight;
  }
  function weightedPick(ids, filter) {
    let total = 0; const ws = ids.map((id) => { const w = weightOf(cat.get(id), filter); total += w; return w; });
    if (!(total > 0)) return null;
    let r = rng() * total;
    for (let i = 0; i < ids.length; i++) { r -= ws[i]; if (r < 0) return ids[i]; }
    return ids[ids.length - 1];
  }
  function passes(card, filter) {
    const f = filter || {};
    if (!inTier(card)) return false;
    if (isStr(f.family) && card.family !== f.family) return false;
    if (Array.isArray(f.families) && !f.families.includes(card.family)) return false;
    if (Array.isArray(f.tags) && !f.tags.every((t) => card.tags.includes(t))) return false;
    if (Array.isArray(f.anyTags) && f.anyTags.length && !f.anyTags.some((t) => card.tags.includes(t))) return false;
    if (Array.isArray(f.notTags) && f.notTags.some((t) => card.tags.includes(t))) return false;
    if (isFn(f.test)) { let ok = false; try { ok = !!f.test(card, api); } catch { ok = false; } if (!ok) return false; }
    return weightOf(card, f) > 0;
  }
  const baseOf = (card) => card.variantOf || card.id;

  /** offer(pool, n, filter): up to n distinct cards; never a showing past swapLimit; short when too few are legal. */
  function offer(pool, n, filter) {
    const want = isInt(n) && n > 0 ? Math.min(n, 64) : 0;
    const list = S.pools[pool];
    if (!list || !want) { S.lastOffer = { pool, ids: [], picked: false }; record("short-offer", { pool, have: 0, want, reason: list ? "n" : "no-pool" }); record("offer", { pool, n: want, ids: [], short: true, reason: list ? "n" : "no-pool" }); return []; }
    const locked = lockedIds();
    const cands = list.filter((id) => !locked.has(id) && passes(cat.get(id), filter));
    const chosen = [], swaps = [];
    let exhausted = false;
    while (chosen.length < want) {
      const usedBases = new Set(chosen.map((id) => baseOf(cat.get(id))));
      let pool1 = cands.filter((id) => !chosen.includes(id));
      if (!pool1.length) break;
      const fresh = pool1.filter((id) => !usedBases.has(baseOf(cat.get(id))));
      if (fresh.length) pool1 = fresh;                        // prefer a different base face in one offer
      let c = weightedPick(pool1, filter);
      if (c === null) break;
      // Variant preference: a face already shown gives way to an unshown sibling of the same base.
      if ((S.shown[c] || 0) > 0) {
        const sib = pool1.filter((id) => id !== c && baseOf(cat.get(id)) === baseOf(cat.get(c)) && !(S.shown[id] > 0));
        if (sib.length) c = weightedPick(sib, filter);
      }
      // Third-repeat swap: a face shown swapLimit times is swapped for another legal card.
      if ((S.shown[c] || 0) >= swapLimit) {
        const alt = pool1.filter((id) => id !== c && (S.shown[id] || 0) < swapLimit);
        const alt2 = alt.length ? alt : cands.filter((id) => !chosen.includes(id) && id !== c && (S.shown[id] || 0) < swapLimit);
        if (!alt2.length) { exhausted = true; break; }
        const to = weightedPick(alt2, filter);
        swaps.push({ from: c, to }); c = to;
      }
      chosen.push(c);
    }
    // Audit A1: count the showings BEFORE any event goes out, so a listener that offers again sees them.
    for (const id of chosen) S.shown[id] = (S.shown[id] || 0) + 1;
    S.lastOffer = { pool, ids: chosen.slice(), picked: false };
    const tierNow = S.tier;
    for (const s of swaps) record("swap", { pool, from: s.from, to: s.to });
    if (exhausted) record("swap-exhausted", { pool, have: chosen.length, want });
    if (chosen.length < want) record("short-offer", { pool, have: chosen.length, want });
    record("offer", { pool, n: want, ids: chosen, short: chosen.length < want, tier: tierNow });
    return chosen.map((id) => cat.get(id));
  }

  function checkUnlocks(cause) {
    const out = [];
    for (const z of ZONES) for (const c of S.zones[z]) {
      if (!c.locked) continue;
      const u = c.unlock || {};
      let ok = false;
      if (u.atPick !== undefined && S.picks >= u.atPick) ok = true;
      if (isStr(u.flag) && S.flags[u.flag]) ok = true;
      if (isStr(u.owns) && ownedUnlocked(u.owns).length > 0 && u.owns !== c.id) ok = true;
      if (isInt(u.level) && S.level >= u.level) ok = true;
      if (ok) { c.locked = false; delete c.unlock; out.push(record("unlock", { iid: c.iid, id: c.id, zone: z, cause })); }
    }
    return out;
  }
  const keepLevel = (id) => { if (!(S.levels[id] > 0)) S.levels[id] = 1; };
  const gates = (r) => r.requires.every((id) => ownedUnlocked(id).length > 0) && !(r.runLevel !== null && S.level < r.runLevel) && !(r.flag && !S.flags[r.flag]);
  /** Evolve step. Copies-merge rules first (rule order), then level rules (rule order); each sees the one before. */
  function runEvolve() {
    const out = [];
    for (const kind of ["copies", "level"]) for (const r of rules.evolve) {
      if (r.by !== kind) continue;
      if (kind === "copies") {
        const have = ownedUnlocked(r.from).length;
        if (have < r.count) continue;
        if (!gates(r)) continue;
        const used = takeOwned(r.from, have);
        const inst = addTo("owned", r.to);
        delete S.levels[r.from];                      // a merge resets the old card's level
        keepLevel(r.to);
        out.push(record("evolve", { from: r.from, to: r.to, by: "copies", level: have, consumed: used, iid: inst.iid }));
      } else {
        if ((S.levels[r.from] || 0) < r.atLevel) continue;
        if (!ownedUnlocked(r.from).length) continue;  // a locked card never evolves
        if (!gates(r)) continue;
        const lv = S.levels[r.from];
        const used = takeOwned(r.from, 1);
        const inst = addTo("owned", r.to);
        if (!S.zones.owned.some((c) => c.id === r.from)) delete S.levels[r.from];
        keepLevel(r.to);                              // the new card starts at 1 (no leftover carried)
        out.push(record("evolve", { from: r.from, to: r.to, by: "level", level: lv, atLevel: r.atLevel, consumed: used, iid: inst.iid }));
      }
    }
    return out;
  }
  function runRebuild() {
    const out = [];
    for (const r of rules.splinter) {
      const ids = []; for (let k = 1; k <= r.pieces; k++) ids.push(r.base + "~" + k);
      if (!ids.every((id) => ownedUnlocked(id).length > 0)) continue;
      const used = []; for (const id of ids) used.push(...takeOwned(id, 1));
      const inst = addTo("owned", r.result);
      out.push(record("rebuild", { base: r.base, result: r.result, pieces: r.pieces, consumed: used, iid: inst.iid }));
    }
    return out;
  }
  function runCombo() {
    const out = [];
    rules.combo.forEach((r, k) => {
      if (!r.consume && S.fired.includes("combo:" + k)) return;
      if (!r.parts.every((id) => ownedUnlocked(id).length >= r.parts.filter((x) => x === id).length)) return;
      const used = r.consume ? r.parts.flatMap((id) => takeOwned(id, 1)) : [];
      if (!r.consume) S.fired.push("combo:" + k);
      const inst = addTo("owned", r.result);
      out.push(record("combo", { kind: "combo", parts: r.parts, result: r.result, consumed: used, iid: inst.iid }));
    });
    return out;
  }
  function runChain() {
    const out = [];
    rules.chain.forEach((r, k) => {
      S.chainCount[k]++;
      if (S.chainCount[k] < r.length) return;
      S.chainCount[k] = 0;
      const inst = addTo("owned", r.result);
      out.push(record("combo", { kind: "chain", length: r.length, result: r.result, picks: S.picks, iid: inst.iid }));
    });
    return out;
  }

  /** After an unlock that came from outside a pick (flag, run level, the game): the rules that may now be ready run once. */
  const settle = (unlocked) => (unlocked.length ? [].concat(runEvolve(), runRebuild(), runCombo()) : []);

  /** pick(card): a card from the last offer goes to owned, then unlock, evolve, rebuild, combo (+ chain). */
  function pick(card) {
    const id = card && typeof card === "object" ? card.id : card;
    const L = S.lastOffer;
    if (!L || L.picked || !L.ids.includes(id)) return null;
    if (lockedIds().has(id)) return null;
    L.picked = true;
    S.picks++;
    const inst = addTo("owned", id);
    S.levels[id] = (S.levels[id] || 0) + 1;           // every pick raises the card's own level by 1
    record("pick", { pool: L.pool, id, iid: inst.iid, pick: S.picks });
    const results = [].concat(checkUnlocks("pick"), runEvolve(), runRebuild(), runCombo(), runChain());
    return { iid: inst.iid, id, results: results.map((e) => e.type) };
  }
  function play(iid, context) {
    const f = find(iid);
    if (!f || f.z !== "hand" || f.c.locked) return null;
    S.zones.hand.splice(f.i, 1); S.zones.discard.push(f.c);
    const card = faceOf(f.c);
    const reversed = !!S.flags.oppositeDay && card.reversible;
    const e = record("play", { iid, id: f.c.id, face: card.id, effect: card.effect, reversed });
    if (card.fractal && isFn(hooks.fractal)) {
      let ids = null; try { ids = hooks.fractal(view(f.c), api, context); } catch { ids = null; }
      const made = [];
      for (const nid of arr(ids).slice(0, 8)) { const x = addTo("hand", nid); if (x) made.push(x.iid); }
      if (made.length) record("change", { kind: "fractal", iid, id: f.c.id, made });
    }
    return deepFreeze({ iid, id: f.c.id, face: card.id, effect: clone(card.effect), reversed, log: e.i });
  }
  function strikeOffer(target, context) {
    const cx = context || {};
    const valid = isFn(cx.valid) ? cx.valid : hooks.strikeValid;
    const intents = arr(cx.intent !== undefined ? [].concat(cx.intent) : target && target.intent !== undefined ? [].concat(target.intent) : []);
    const out = [];
    for (const c of S.zones.hand) {
      if (c.locked) continue;
      const card = faceOf(c);
      if (card.family !== "strike") continue;
      if (isFn(valid)) { let ok = false; try { ok = !!valid(card, target, api); } catch { ok = false; } if (!ok) continue; }
      const hit = card.counters.filter((t) => intents.includes(t));
      out.push(deepFreeze({ iid: c.iid, id: c.id, face: card.id, card, counters: card.counters.slice(), countersIntent: hit.length > 0, countered: hit }));
    }
    record("strike-offer", { target: target && target.id !== undefined ? target.id : null, intent: intents, ids: out.map((s) => s.iid), counters: out.filter((s) => s.countersIntent).map((s) => s.iid) });
    return out;
  }
  function turn() {
    if (!isFn(hooks.shift)) return 0;
    let n = 0;
    for (const c of S.zones.hand) {
      if (c.locked || !faceOf(c).shifting) continue;
      let to = null; try { to = hooks.shift(view(c), api); } catch { to = null; }
      if (!isStr(to) || !cat.has(to) || to === (c.face || c.id)) continue;
      const from = c.face || c.id; c.face = to === c.id ? undefined : to; if (c.face === undefined) delete c.face; n++;
      record("change", { kind: "shift", iid: c.iid, id: c.id, from, to });
    }
    return n;
  }
  function state() {
    return {
      format: FORMAT, catalog: catalogPrint, seed: S.seed, rng: rng.state(), swapLimit, tier: S.tier, level: S.level,
      flags: clone(S.flags), nextIid: S.nextIid, zones: clone(S.zones), pools: clone(S.pools), shown: clone(S.shown),
      lastOffer: clone(S.lastOffer), picks: S.picks, chainCount: S.chainCount.slice(), fired: S.fired.slice(), log: clone(S.log),
      levels: clone(S.levels),
    };
  }
  function checkSave(j) {
    const bad = (what) => ce("bad-save", "Save is damaged: " + what + ".");
    const obj = (v) => v && typeof v === "object" && !Array.isArray(v);
    for (const k of ["seed", "rng", "tier", "level", "nextIid", "picks"]) if (!isInt(j[k]) || j[k] < 0) bad(k);
    if (j.tier > 3) bad("tier");
    for (const k of ["flags", "zones", "pools", "shown"]) if (!obj(j[k])) bad(k);
    for (const z of ZONES) {
      if (!Array.isArray(j.zones[z])) bad("zone " + z);
      for (const c of j.zones[z]) if (!obj(c) || !isStr(c.iid) || !cat.has(c.id) || (c.face !== undefined && !cat.has(c.face))) bad("a card in " + z);
    }
    for (const [k, v] of Object.entries(j.pools)) if (!Array.isArray(v) || !v.every((id) => cat.has(id))) bad("pool " + k);
    for (const v of Object.values(j.shown)) if (!isInt(v) || v < 0) bad("shown");
    if (j.lastOffer !== null && !(obj(j.lastOffer) && Array.isArray(j.lastOffer.ids) && typeof j.lastOffer.picked === "boolean")) bad("lastOffer");
    if (!Array.isArray(j.chainCount) || j.chainCount.length !== rules.chain.length || !j.chainCount.every(isInt)) bad("chainCount");
    if (!Array.isArray(j.fired) || !Array.isArray(j.log)) bad("fired/log");
    if (j.format === FORMAT) { // a v1 save has no levels; a v1.1 save must have a sound map
      if (!obj(j.levels)) bad("levels");
      for (const [k, v] of Object.entries(j.levels)) if (!cat.has(k) || !isInt(v) || v < 1) bad("levels");
    }
  }
  function load(json) {
    const j = typeof json === "string" ? JSON.parse(json) : json;
    if (!j || !FORMATS_READ.includes(j.format)) ce("bad-save", "Not a " + FORMATS_READ.join(" or ") + " save.");
    if (j.catalog !== catalogPrint) ce("catalog-mismatch", "This save was made with different cards, rules or swapLimit.");
    checkSave(j); // Audit A2: check every part first, so a bad save changes nothing
    S.seed = j.seed >>> 0; rng.setState(j.rng); S.tier = j.tier; S.level = j.level; S.flags = clone(j.flags) || {};
    S.nextIid = j.nextIid; S.zones = clone(j.zones); S.pools = clone(j.pools); S.shown = clone(j.shown); S.lastOffer = clone(j.lastOffer);
    S.picks = j.picks; S.chainCount = j.chainCount.slice(); S.fired = j.fired.slice(); S.log = clone(j.log);
    S.levels = {};
    if (j.format === FORMAT) S.levels = clone(j.levels);
    else for (const c of S.zones.owned) if (!c.locked) S.levels[c.id] = 1;   // v1 save: level 1 for each card already owned unlocked, else 0
    return api;
  }

  const api = {
    NAME, VERSION,
    card: (id) => cat.get(id) || null,
    catalog: () => [...cat.values()],
    pieces: (base) => { const r = rules.splinter.find((s) => s.base === base); if (!r) return []; const o2 = []; for (let k = 1; k <= r.pieces; k++) o2.push(base + "~" + k); return o2; },
    setPool, pool: (name) => (S.pools[name] ? S.pools[name].slice() : null),
    add: (zone, id, opts) => { const i = addTo(zone, id, opts); return i ? i.iid : null; },
    addLocked: (zone, id, unlock) => { const i = addTo(zone, id, { locked: true, unlock }); return i ? i.iid : null; },
    remove(iid) { const f = find(iid); if (!f) return false; S.zones[f.z].splice(f.i, 1); return true; },
    move(iid, zone, top) { const f = find(iid); if (!f || !ZONES.includes(zone)) return false; S.zones[f.z].splice(f.i, 1); if (top) S.zones[zone].unshift(f.c); else S.zones[zone].push(f.c); return true; },
    shuffle(zone) { const z = S.zones[zone]; if (!z) return false; for (let i = z.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = z[i]; z[i] = z[j]; z[j] = t; } return true; },
    draw(n) { const out = []; for (let k = 0; k < (isInt(n) ? n : 1) && S.zones.deck.length; k++) { const c = S.zones.deck.shift(); S.zones.hand.push(c); out.push(c.iid); } return out; },
    zone: (name) => (S.zones[name] ? S.zones[name].map(view) : null),
    instance: (iid) => { const f = find(iid); return f ? Object.assign({ zone: f.z }, view(f.c)) : null; },
    unlock(iid) { const f = find(iid); if (!f || !f.c.locked) return false; f.c.locked = false; delete f.c.unlock; record("unlock", { iid, id: f.c.id, zone: f.z, cause: "game" }); settle([iid]); return true; },
    offer, pick, play, strikeOffer, turn,
    lastOffer: () => (S.lastOffer ? clone(S.lastOffer) : null),
    shown: (id) => S.shown[id] || 0,
    levelOf: (id) => S.levels[id] || 0,
    levels: () => clone(S.levels),
    /** The game raises a card's own level by n (n >= 1); works even if every copy is locked. Then unlock, evolve, rebuild, combo run. */
    raiseLevel(id, n) {
      if (!cat.has(id) || !isInt(n) || n < 1 || n > 999) return false;
      S.levels[id] = (S.levels[id] || 0) + n;
      record("change", { kind: "level", id, level: S.levels[id], raised: n });
      const results = [].concat(checkUnlocks("raise"), runEvolve(), runRebuild(), runCombo());
      return { id, level: S.levels[id], results: results.map((e) => e.type) };
    },
    tier: () => S.tier,
    setTier(t) { if (!isInt(t) || t < 0 || t > 3) return false; S.tier = t; return true; },
    level: () => S.level,
    setLevel(n) { if (!isInt(n) || n < 0) return false; S.level = n; settle(checkUnlocks("level")); return true; },
    flag: (name) => (name in S.flags ? clone(S.flags[name]) : undefined),
    setFlag(name, value) { if (!isStr(name)) return false; S.flags[name] = clone(value); record("change", { kind: "flag", flag: name, value: clone(value) }); settle(checkUnlocks("flag")); return true; },
    effectOf(iid) { const f = find(iid); if (!f) return null; const card = faceOf(f.c); return deepFreeze({ id: card.id, effect: clone(card.effect), reversed: !!S.flags.oppositeDay && card.reversible }); },
    setHook(name, fn) { if (!(name in hooks)) return false; hooks[name] = isFn(fn) ? fn : null; return true; },
    on: (name, fn) => bus.on(name, fn),
    log: () => clone(S.log),
    state, toJSON: state, load,
    hash: () => fnv1a(JSON.stringify(state())),
  };
  return api;
}

export default { createCards, mulberry32, fnv1a, CardError, ZONES, EVENTS, RARITY, DEFAULTS, FORMAT, FORMATS_READ, NAME, VERSION };
