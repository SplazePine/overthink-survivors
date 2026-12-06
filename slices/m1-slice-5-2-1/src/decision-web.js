// Overthink Survivors slice 5.0: the DECISION WEB + the DECISION SIGNAL (game-side glue; NOT a book block, NOT a 19th block).
// It WATCHES one game (Screens open / pick events + the hud each tick) and keeps the web table: every decision (type, weight T1-T5, offered / taken / skipped,
// threads born / pulled / settled) and every live thread (kind, tag, due, born-by). Each decision is announced once on the Event system (block 13):
//   events.emit("decision", payload)   phases: "offer" (a screen opened), "resolved" (the game already applied the choice), "world" (a teaching moment, not a choice).
// Listeners (fanfare, pops, first-time tales, tests) can only show or sound it. The game never reads the web, so rules and Replay are exactly slice 4's.
// SLICE 5.1: the DREAD DIAL is live (slice-game.js + dread.js). dreadAfter = the game's dial (0-10, hud.dread), dreadDelta = how far it moved since the last resolved decision,
// tier = 0 Storybook / 1 Off / 2 Spoiled / 3 Dread; a chapter-floor bump is a "world" moment (type dread-floor). Read-only, as before.
// Was (5.0): no dread dial. dreadAfter = slice 4.1's dread NUMBER (the audio glue's 0..1, read-only, via o.dread) when the host passes it; dreadDelta 0 and tier 0 are placeholders for 5.1; no threads coming due (5.2), no pouch (5.6).

// weight of a 3-card pick by its trigger (sketch section 1.1); combos are T4, a room clear T5, a frozen-turn press / strike T1
// slice 5.2: the REACTION HOOK. Every resolved pick carries reaction = "good" / "bad" / null (seeds.js reactionOf) with its weight (T1-T5) and dread tier;
// a listener (audio-glue.js) may voice a short line. Display / sound only.
import { reactionOf } from "./seeds.js";
import { PICK_WEIGHT, decisionWeight, decisionXp } from "./seeds.js";   // 5.2: the tier table lives in seeds.js (the game's decision XP reads the same one)
export { PICK_WEIGHT };
export const WEIGHT_NAMES = { 1: "tiny", 2: "small", 3: "medium", 4: "big", 5: "huge" };
// slice 1-4 threads (the hud's live list, keyed by name) as web threads: kind, chain tag, and when it is due (the rule as built)
export const THREAD_INFO = {
  "Something follows you": { kind: "follower", tag: "shadow", due: "when it reaches you (you choose what it takes)" },
  "The Nag":          { kind: "seed",     tag: "nag",    due: "in 3 turns (a pick you made)" },
  "It's All on You":  { kind: "seed",     tag: "fate",   due: "in 2 turns" },
  "A mouse comes back": { kind: "seed",   tag: "gift",   due: "in 3 turns (a kind pick)" },
  "The Lender's loan": { kind: "debt",    tag: "credit", due: "the collector, after 3 waves" },
  "Cursed":           { kind: "curse",    tag: "curse",  due: "the next room door" },
  "The stack wobbles": { kind: "seed",    tag: "stack",  due: "topples after 6 turns over 8 gems" },
  "Bound":            { kind: "lock",     tag: "bound",  due: "your next picks" },
  "It remembers":     { kind: "follower", tag: "shadow", due: "the shadow's next step" },
  "On credit":        { kind: "debt",     tag: "credit", due: "until gems pay it off" },
  "Thin pickings":    { kind: "debt",     tag: "next kill", due: "your next kill" },
  "Red streak":       { kind: "lock",     tag: "streak", due: "your next stance" },
  "Held knife":       { kind: "promise",  tag: "held",   due: "next turn" },
  "Butcher's frenzy": { kind: "promise",  tag: "streak", due: "your next strikes" },
  "Frenzy's bill":    { kind: "debt",     tag: "streak", due: "next turn" },
  "The long pause":   { kind: "promise",  tag: "held",   due: "your next pick" },
  "The hoard":        { kind: "promise",  tag: "credit", due: "the next wave break" },
};
const SEAL_TAGS = { shadow: 1, credit: 1, streak: 1, "next kill": 1, held: 1 };   // a card with one of these tags wears a thread seal (main.js THREAD_OF)

export function createDecisionWeb(o = {}) {
  const { events, PICKS = {}, NUMBERS = { rooms: 3, shadowStart: 6 }, PICK_TITLES = {} } = o;
  const W = { n: 0, tick: 0, table: null, room: 1, log: [], keep: o.keep !== undefined ? o.keep : 6000 };
  const fresh = () => ({ decisions: [], threads: [], tally: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, offers: 0, worlds: {} });
  W.table = fresh();
  let game = null, open = null, P = null, endedFor = null, lastDecision = null;
  W.lastDread = 0;

  function emit(phase, f) {
    const g = game, hud = f.hud || (g ? g.hud() : null);
    const d = {
      id: ++W.n, phase, kind: f.kind, type: f.type, weight: f.weight || 0, hero: "butcher",
      room: W.room, level: hud ? hud.level : 0, turn: g ? g.board.turn() : 0,
      offered: f.offered || [], taken: f.taken || [], skipped: f.skipped || [], shows: f.shows || [],
      threads: f.threads || { born: [], pulled: [], settled: [], rotted: [], due: [] },
      dreadDelta: 0, dreadAfter: hud && typeof hud.dread === "number" ? hud.dread : o.dread ? Math.round(o.dread() * 1000) / 1000 : null, tier: hud && hud.dreadTier ? hud.dreadTier : 0,   // 5.1: the game's dial (0-10) and its tier
      tags: f.tags || [], stake: f.stake || 0, pouch: null, opportunity: null,   // 5.6 fills the pouch
      reaction: f.reaction !== undefined ? f.reaction : phase === "resolved" && (f.taken || []).length ? reactionOf(f.taken[0]) : null,   // 5.2: the reaction hook (good / bad / null)
      tick: W.tick, xp: f.xp || 0, why: f.why || "", trigger: f.trigger || null, moved: !!f.moved, quiet: !!f.quiet, text: f.text || null,
    };
    if (hud && typeof hud.dread === "number" && (phase === "resolved" || f.type === "dread-floor")) { d.dreadDelta = Math.round((hud.dread - W.lastDread) * 100) / 100; W.lastDread = hud.dread; }
    if (phase === "resolved" && d.weight) { W.table.tally[d.weight]++; lastDecision = d.id; }
    if (phase === "offer") W.table.offers++;
    if (phase === "world") W.table.worlds[d.type] = (W.table.worlds[d.type] || 0) + 1;
    const rec = { id: d.id, phase, kind: d.kind, type: d.type, weight: d.weight, room: d.room, turn: d.turn, tick: d.tick, offered: d.offered, taken: d.taken, skipped: d.skipped, shows: d.shows, threads: d.threads, tags: d.tags, stake: d.stake, reaction: d.reaction, tier: d.tier };
    if (W.table.decisions.length < W.keep) W.table.decisions.push(rec);
    if (W.log.length < W.keep) W.log.push(rec);
    if (events) events.emit("decision", d);
    return d;
  }
  W.emit = emit;

  // ---- the web's thread table, synced from the hud's live list (born / settled are attributed to the decision that changed them)
  const keyOf = (t) => t.name;
  function syncThreads(hud, by) {
    const now = new Map(); for (const t of hud.threads || []) if (!now.has(keyOf(t))) now.set(keyOf(t), t);
    const born = [], settled = [];
    for (const th of W.table.threads) if (th.state === "live" && !now.has(th.name)) { th.state = "settled"; th.settledBy = by; settled.push(th.name); }
    for (const [name, t] of now) {
      const live = W.table.threads.find((x) => x.name === name && x.state === "live");
      if (live) { live.short = t.short; continue; }
      const info = THREAD_INFO[name] || { kind: "memory", tag: t.id, due: "later" };
      W.table.threads.push({ name, id: t.id, kind: info.kind, tag: info.tag, due: info.due, short: t.short, state: "live", bornBy: by, room: W.room, turn: game ? game.board.turn() : 0 });
      born.push(name);
    }
    if (W.table.threads.length > 400) W.table.threads = W.table.threads.filter((x) => x.state === "live");
    return { born, settled };
  }
  const chainPulls = (hud) => { const o = {}; for (const c of hud.chains || []) o[c.id] = c.pulls; return o; };
  function pulledBetween(a, b) { const out = []; for (const k in b) if ((b[k] || 0) > (a[k] || 0)) out.push(k); return out; }

  function showsFor(sc) {
    const shows = [], ids = (sc.cards || []).map((c) => c.id);
    if (sc.kind === "strike") { shows.push("strike"); if ((sc.cards || []).some((c) => c.countersIntent)) shows.push("counters"); return shows; }
    shows.push("pick");
    if (sc.locked && sc.locked.length) { shows.push("locked"); if (sc.debt > 0) shows.push("credit-locked"); }
    if (ids.includes("hold-knife")) shows.push("hold");
    if (ids.some((id) => PICKS[id] && PICKS[id].pool === "combo")) shows.push("combo");
    if (ids.concat(sc.locked || []).some((id) => id === "pray" || (PICKS[id] && SEAL_TAGS[PICKS[id].tag]))) shows.push("seal");
    if (/Long Pause: take 2/.test(sc.fullTitle || "")) shows.push("double");
    if (ids.some((id) => /^scary-/.test(id))) shows.push("scary");
    if (ids.includes("loom-go")) shows.push("loom-card");
    if (ids.includes("lend-xp")) shows.push("lender");
    if (sc.chain) shows.push("chain");
    if (ids.concat(sc.locked || []).some((id) => PICKS[id] && PICKS[id].tag === "shadow")) shows.push("shadow-card");   // 5.2.1: a card that brings the shadow closer is on offer (the Shadow tale's first-sight trigger)
    return shows;
  }

  // ---- one game (one room). A new run (room 1, no carry) starts a fresh web; later rooms keep it (the web is the mid-run carry).
  W.attach = (g, opt = {}) => {
    game = g; open = null; P = null; endedFor = null; W.room = opt.room || 1; W.lastDread = (g.hud && typeof g.hud().dread === "number") ? g.hud().dread : 0;
    if (opt.newRun) { W.table = fresh(); W.tick = 0; }
    const s = g.screens; if (!s || !s.on) return;
    s.on("open", (e) => {
      if (game !== g) return;
      const hud = g.hud(), sc = hud.screen;
      if (!sc || sc.kind === "web") { open = null; return; }
      if (sc.kind === "strike") {
        open = { kind: "strike", type: "strike", offered: sc.cards.map((c) => c.id) };
        emit("offer", { hud, kind: "strike", type: "strike", weight: 1, offered: open.offered, shows: showsFor(sc), text: sc.target || null });
        return;
      }
      const type = sc.trigger === "stance" && sc.title === PICK_TITLES.steel ? "steel" : sc.trigger === "level" && /^LEVEL UP FOR LEVELING UP/.test(sc.title || "") ? "level-bonus" : sc.trigger;   // 5.2 t407u
      const offered = sc.cards.map((c) => c.id), locked = sc.locked || [];
      const fullTitle = e.title || "";
      open = { kind: "pick", type, trigger: sc.trigger, offered, locked, stake: sc.stake || 0 };
      emit("offer", { hud, kind: "pick", type, trigger: sc.trigger, weight: offered.some((id) => PICKS[id] && PICKS[id].pool === "combo") ? 4 : PICK_WEIGHT[type] || 2,
        offered: offered.concat(locked), shows: showsFor(Object.assign({}, sc, { fullTitle, debt: hud.debt })), stake: sc.stake || 0, text: fullTitle });
    });
    s.on("pick", (e) => {
      if (game !== g) return;
      if (e.target != null) {   // a strike card: the micro choice
        const hud = g.hud();
        emit("resolved", { hud, kind: "strike", type: "strike", weight: 1, why: "strike chosen", offered: open && open.kind === "strike" ? open.offered : [], taken: [e.card], text: e.target });
        open = null; return;
      }
      if (e.kind !== "cards" || !open || open.kind !== "pick") { open = null; return; }   // closing the M web is not a decision
      const id = e.card, hud = g.hud(), op = open; open = null;
      const before = P ? P.chains : {}, after = chainPulls(hud), pulled = pulledBetween(before, after);
      const th = syncThreads(hud, W.n + 1);
      if (P) P.chains = after;
      const skipped = op.offered.filter((x) => x !== id);
      const base = { hud, offered: op.offered.concat(op.locked), taken: [id], skipped, stake: op.stake, trigger: op.trigger, threads: { born: th.born, pulled, settled: th.settled, rotted: [], due: [] } };
      if (id === "hold-knife") { emit("resolved", Object.assign(base, { kind: "hold", type: op.type, weight: 2, why: "hold the knife", tags: ["held"] })); return; }
      const pool = PICKS[id] && PICKS[id].pool, tag = PICKS[id] && PICKS[id].tag;
      const weight = decisionWeight(op.type === "level-bonus" ? op.type : op.trigger || op.type, id, pool), why = pool === "combo" ? "combo " + id : (op.trigger || "pick") + " pick: " + id;
      emit("resolved", Object.assign(base, { kind: pool === "combo" ? "combo" : "pick", type: pool === "combo" ? "combo" : op.type, weight, why, tags: tag ? [tag] : [], xp: decisionXp(weight) }));   // 5.2: xp = the decision XP the game paid for it
    });
  };

  // ---- every logic tick (after the game stepped): world moments + the frozen-turn press (T1)
  W.observe = (g, hud) => {
    if (g !== game) return;
    W.tick++;
    const mode = g.board.mode(), st = g.board.state();
    const cur = { mode, turns: hud.count ? hud.count.turns : 0, shadow: hud.shadow, nThreads: (hud.threads || []).length, logKeys: hud.log.map((l) => l.turn + "|" + l.text), htx: st.hero.tx, hty: st.hero.ty, chains: chainPulls(hud) };
    if (!P) {
      P = Object.assign({}, cur, { once: {}, turnTx: st.hero.tx, turnTy: st.hero.ty });
      syncThreads(hud, W.n);
      if (W.room === 1 && W.table.decisions.length === 0) emit("world", { hud, kind: "world", type: "run-start" });
      emit("world", { hud, kind: "world", type: "room-start", text: hud.roomName });
      const b = g.realBoard || g.board; let safe = 0, loot = 0;
      for (let ty = 0; ty < b.rows; ty++) for (let tx = 0; tx < b.cols; tx++) { const t = b.tileType(tx, ty); if (t === "safe") safe++; else if (t === "loot") loot++; }
      if (safe) emit("world", { hud, kind: "world", type: "safe-shown", text: String(safe) });
      if (loot) emit("world", { hud, kind: "world", type: "loot-shown", text: String(loot) });
      P.bumpSeq = hud.bump ? hud.bump.seq : null;
      if (hud.bump) { W.lastDread = hud.bump.from; emit("world", { hud, kind: "world", type: "dread-floor", text: hud.bump.why }); }
      return;
    }
    const once = (k) => { if (P.once[k]) return false; P.once[k] = true; return true; };
    if (mode === "turn" && P.mode !== "turn") emit("world", { hud, kind: "world", type: "freeze" });
    if (mode === "turn" && g.intents && g.intents.intents().some((p) => !p.countered && p.tiles && p.tiles.length) && once("plan")) emit("world", { hud, kind: "world", type: "plan-shown" });
    if (mode === "turn" && g.intents && g.intents.intents().some((p) => !p.countered && /follows the trail/.test(p.label || "")) && once("trail")) emit("world", { hud, kind: "world", type: "trail" });   // a mouse's shown plan: "follows the trail"
    if (cur.shadow < (hud.shadowStart || NUMBERS.shadowStart) && P.shadow >= (hud.shadowStart || NUMBERS.shadowStart)) emit("world", { hud, kind: "world", type: "shadow-follows", text: String(cur.shadow) });
    if (hud.bump && hud.bump.seq !== P.bumpSeq) { P.bumpSeq = hud.bump.seq; W.lastDread = hud.bump.from; emit("world", { hud, kind: "world", type: "dread-floor", text: hud.bump.why }); }   // 5.1: a chapter floor came up under the dial
    if (cur.nThreads > 0 && P.nThreads === 0) emit("world", { hud, kind: "world", type: "thread-appears", text: hud.threads[0].name });
    const fresh = cur.logKeys.filter((k) => !P.logKeys.includes(k));
    for (const k of fresh) {
      const text = k.slice(k.indexOf("|") + 1);
      if (/^Nothing next to you\./.test(text)) emit("world", { hud, kind: "world", type: "melee-only", text });
      else if (/^The frenzy's bill/.test(text)) emit("world", { hud, kind: "world", type: "frenzy-bill", text });
      else if (/^The hoard grew/.test(text)) emit("world", { hud, kind: "world", type: "hoard-interest", text });
      else if (/joins your next pick\./.test(text)) emit("world", { hud, kind: "world", type: "combo-ready", text });
    }
    // slice 5.2: the Loom (start / result), the rollback, the luck coin, curses, bound, materials, the second guess timing out
    if (hud.loomSeq !== undefined) {
      if (P.loomSeq === undefined) { P.loomSeq = hud.loomSeq; P.loomDone = hud.loomLog ? hud.loomLog.length : 0; P.rb = (hud.rollbacks || []).length; P.coin = hud.lastCoin ? hud.lastCoin.seq : 0; P.curses = (hud.curses || []).length; P.mats = Object.keys(hud.mats || {}).length; P.bound = hud.bound || 0; }
      if (hud.loomSeq > P.loomSeq) { P.loomSeq = hud.loomSeq; emit("world", { hud, kind: "world", type: "loom-start", text: hud.loom ? hud.loom.from : "" }); }
      const ld = (hud.loomLog || []).length; if (ld > P.loomDone) { P.loomDone = ld; const L = hud.loomLog[ld - 1]; emit("resolved", { hud, kind: "loom", type: L.result === "win" ? "loom-win" : "loom-loss", weight: 4, why: "the Loom: " + L.result, reaction: L.result === "win" ? "good" : "bad", text: L.hits + " hits" }); }
      const nr = (hud.rollbacks || []).length; if (nr > P.rb) { P.rb = nr; emit("world", { hud, kind: "world", type: "rollback", text: String(hud.rollback.back) }); }
      if (hud.lastCoin && hud.lastCoin.seq !== P.coin) { P.coin = hud.lastCoin.seq; emit("world", { hud, kind: "world", type: "coin", text: (hud.lastCoin.win ? "heads " : "tails ") + Math.round(hud.lastCoin.p * 100) + "%" }); }
      const nc = (hud.curses || []).length; if (nc > P.curses) emit("world", { hud, kind: "world", type: "curse", text: hud.curses[nc - 1].why }); P.curses = nc;
      const nm = Object.keys(hud.mats || {}).length; if (nm > P.mats) emit("world", { hud, kind: "world", type: "material", text: Object.keys(hud.mats).slice(-1)[0] }); P.mats = nm;
      if ((hud.bound || 0) > P.bound) emit("world", { hud, kind: "world", type: "bound" }); P.bound = hud.bound || 0;
    }
    // threads that change between decisions (a kill pays the debt, the held knife returns...) are settled / born here, credited to the last decision
    syncThreads(hud, lastDecision);
    P.chains = cur.chains;
    if (cur.turns > P.turns) {   // every frozen-turn press is a T1 decision. quiet = the press opened a card screen or woke the world, so that moment speaks instead (slice 4.1 played no tick there)
      const moved = st.hero.tx !== P.turnTx || st.hero.ty !== P.turnTy;
      emit("resolved", { hud, kind: "turn", type: moved ? "step" : "stay", weight: 1, why: "frozen turn " + cur.turns, moved, quiet: mode !== "turn" });
    }
    if (cur.turns !== P.turns) { P.turnTx = st.hero.tx; P.turnTy = st.hero.ty; }
    P.mode = mode; P.turns = cur.turns; P.shadow = cur.shadow; P.nThreads = cur.nThreads; P.logKeys = cur.logKeys; P.htx = cur.htx; P.hty = cur.hty;
  };

  // ---- a room ends: won = the T5 decision (room cleared, or the run won); lost = a world moment
  W.ended = (outcome, hud, key) => {
    if (endedFor === key) return; endedFor = key;
    if (outcome === "won") {
      const final = hud.room >= (hud.rooms || NUMBERS.rooms);
      emit("resolved", { hud, kind: "room", type: final ? "run-won" : "room-clear", weight: 5, why: final ? "run won" : "room cleared" });
    } else emit("world", { hud, kind: "world", type: "death" });
  };
  W.summary = () => ({ tally: Object.assign({}, W.table.tally), offers: W.table.offers, live: W.table.threads.filter((t) => t.state === "live").map((t) => t.name), decisions: W.table.decisions.length });
  return W;
}
export default createDecisionWeb;
