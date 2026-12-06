// Turn & Tile Board v1 (turn-tile-board-v1, 0.1.0-proposed). PROPOSED, not DONE.
// A square tile board over a Level Format v1 arena (or a Level Maker v1.1 level's barriers grid).
// FREE mode: the hero walks in real time. FREEZE: the tick any creature is within range, everyone
// snaps to a tile and the board switches to TURN mode. TURN mode: one press = the hero steps one
// tile (or waits), then every creature takes at most one tile step, in id order. Nothing moves
// between presses. Deterministic: no random numbers, no clock; randomness comes from the game.
// Defaults are Toolman's QUESTIONS.md 1-6 as written (Splaze's go, 2026-12-05 4:17 PM CST).
import { createEvents } from "./event-system.js";
import { createLevel } from "./level-format.js";

export const NAME = "TurnTileBoard";
export const VERSION = "0.1.0-proposed";
export const TILE = Object.freeze({ FLOOR: "floor", WALL: "wall", SAFE: "safe", LOOT: "loot" });
export const EVENTS = Object.freeze(["freeze", "unfreeze", "outOfBreath", "enterTile", "betweenTurns"]);
export const DEFAULTS = Object.freeze({
  tileSize: 4, diagonal: false, rangeTiles: 3, breath: 10, speed: 8,
  heroNames: ["player", "hero"], creatureNames: ["enemy", "creature"],
  actions: { up: "up", down: "down", left: "left", right: "right", wait: "wait", target: "target" },
});
const DIRS = Object.freeze({
  up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0],
  "up-left": [-1, -1], "up-right": [1, -1], "down-left": [-1, 1], "down-right": [1, 1],
});
const STYLE = Object.freeze({
  grid: "rgba(255,255,255,0.18)", gridWidth: 1, wall: "#2a2a33", safe: "rgba(80,200,120,0.45)",
  loot: "rgba(240,200,60,0.5)", custom: null, reach: "rgba(120,190,255,0.35)", reachEdge: "rgba(160,215,255,0.9)",
  range: "rgba(255,210,120,0.95)", rangeFill: "rgba(255,210,120,0.08)", rangeWidth: 2, target: "#ff5050",
  hero: "#ffffff", creature: "#e05050", markers: false,
});

export class BoardError extends Error {
  constructor(code, message) { super(message); this.name = "BoardError"; this.code = code; }
}
const be = (c, m) => { throw new BoardError(c, m); };
const isFn = (f) => typeof f === "function";
const isNum = (n) => typeof n === "number" && Number.isFinite(n);
const isType = (t) => typeof t === "string" && t.length > 0 && t.length <= 64;
const validId = (id) => (typeof id === "string" && id.length > 0 && id.length <= 64) || (isNum(id) && Number.isInteger(id));
/** Fixed creature order: numbers (ascending) before strings (code-unit order). Ids are unique. */
export function compareIds(a, b) {
  const na = typeof a === "number", nb = typeof b === "number";
  if (na !== nb) return na ? -1 : 1;
  return a < b ? -1 : a > b ? 1 : 0;
}
/** FNV-1a 32-bit hash of a string, as 8 hex digits. */
export function fnv1a(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}

function readLevel(level, o) {
  const out = { cols: 0, rows: 0, types: [], hero: null, spawns: {}, blocked: [] };
  const addSpawn = (name, tx, ty) => { (out.spawns[name] = out.spawns[name] || []).push({ tx, ty }); };
  const fromGrid = (lv, barrier) => {
    out.cols = lv.width; out.rows = lv.height;
    for (let ty = 0; ty < lv.height; ty++) for (let tx = 0; tx < lv.width; tx++) {
      const n = lv.at(tx, ty);
      let t = n;
      if (n === "empty" || n === "floor") t = TILE.FLOOR;
      else if (n === "wall" || n === "blocked") t = TILE.WALL;
      else if (o.heroNames.includes(n)) { t = TILE.FLOOR; if (!out.hero) out.hero = { tx, ty }; addSpawn(n, tx, ty); }
      else if (o.creatureNames.includes(n)) { t = TILE.FLOOR; addSpawn(n, tx, ty); }
      else if (barrier && !out.blocked.includes(n)) out.blocked.push(n);
      out.types.push(t);
    }
  };
  if (level && isFn(level.at) && Number.isInteger(level.width) && Number.isInteger(level.height)) fromGrid(level, false);
  else if (level && typeof level.format === "string" && level.format.indexOf("level-maker/") === 0) {
    if (level.barriers && typeof level.barriers.text === "string") fromGrid(createLevel(level.barriers.text, level.barriers.legend), true);
    else if (o.size && Number.isInteger(o.size.cols) && Number.isInteger(o.size.rows)) return readLevel(o.size, o);
    else be("no-grid", "This Level Maker level has no barriers grid. Pass { size: { cols, rows } } or a Level Format v1 level.");
  } else if (level && Number.isInteger(level.cols) && Number.isInteger(level.rows)) {
    out.cols = level.cols; out.rows = level.rows;
    for (let i = 0; i < level.cols * level.rows; i++) out.types.push(TILE.FLOOR);
  } else be("bad-level", "createBoard needs a Level Format v1 level, a Level Maker v1.1 level, or { cols, rows }.");
  if (out.cols < 1 || out.rows < 1 || out.cols > 1024 || out.rows > 1024) be("bad-size", "Board must be 1..1024 tiles each way (got " + out.cols + " x " + out.rows + ").");
  return out;
}

/**
 * createBoard(level, { tileSize, diagonal, range, breath, speed, events, actions, size })
 * tileSize: world units per square (default 4). diagonal: 8-way steps (default false = 4-way).
 */
export function createBoard(level, options) {
  const o = Object.assign({}, DEFAULTS, options || {});
  if (!isNum(o.tileSize) || o.tileSize <= 0) be("bad-tile-size", "tileSize must be a number above 0.");
  const ts = o.tileSize, diag = !!o.diagonal;
  const g = readLevel(level, o);
  const W = g.cols, H = g.rows;
  const types = g.types.slice();
  const blocked = new Set([TILE.WALL].concat(g.blocked));
  const costs = new Map();
  const bus = o.events && isFn(o.events.on) && isFn(o.events.emit) ? o.events : createEvents();
  const actions = Object.assign({}, DEFAULTS.actions, o.actions || {});
  const style = Object.assign({}, STYLE);
  const S = {
    mode: "free", tick: 0, turn: 0,
    range: isNum(o.range) && o.range >= 0 ? o.range : DEFAULTS.rangeTiles * ts,
    breath: (isNum(o.breath) && o.breath >= 0) || o.breath === Infinity ? o.breath : DEFAULTS.breath,
    speed: isNum(o.speed) && o.speed >= 0 ? o.speed : DEFAULTS.speed,
    hero: null, target: null, phase: "idle",
  };
  const bodies = new Map(); // id -> { id, x, y, tx, ty, data }
  let chooseStep = null, freeMove = null;
  const problems = [];
  const note = (code, msg) => { if (problems.length < 64) problems.push({ code, message: msg, turn: S.turn }); };

  const inB = (tx, ty) => Number.isInteger(tx) && Number.isInteger(ty) && tx >= 0 && ty >= 0 && tx < W && ty < H;
  const typeAt = (tx, ty) => (inB(tx, ty) ? types[ty * W + tx] : null);
  const isBlocked = (tx, ty) => !inB(tx, ty) || blocked.has(types[ty * W + tx]);
  const cx = (tx) => (tx + 0.5) * ts;
  const tileOf = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(v / ts)));
  const order = () => Array.from(bodies.keys()).sort(compareIds).map((id) => bodies.get(id));
  const occupant = (tx, ty, skip) => {
    if (S.hero && skip !== "hero" && S.hero.tx === tx && S.hero.ty === ty) return "hero";
    for (const b of bodies.values()) if (b.id !== skip && b.tx === tx && b.ty === ty) return b.id;
    return null;
  };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const inRange = (b) => dist(S.hero, b) <= S.range;
  const view = (b) => Object.freeze({ id: b.id, x: b.x, y: b.y, tx: b.tx, ty: b.ty, data: b.data });
  const emit = (name, payload) => { bus.emit(name, payload); };

  /** Nearest tile centre (Euclidean); ties to lower ty, then lower tx; skips blocked and taken tiles. */
  function nearestFree(x, y, taken) {
    let best = null, bd = Infinity;
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      if (blocked.has(types[ty * W + tx]) || taken.has(ty * W + tx)) continue;
      const dx = cx(tx) - x, dy = cx(ty) - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = { tx, ty }; }
    }
    return best;
  }
  function snapAll() {
    const taken = new Set();
    const put = (b) => {
      const t = nearestFree(b.x, b.y, taken);
      if (!t) { note("no-free-tile", "no free tile for " + (b.id === undefined ? "hero" : b.id)); return; }
      b.tx = t.tx; b.ty = t.ty; b.x = cx(t.tx); b.y = cx(t.ty); taken.add(t.ty * W + t.tx);
    };
    put(S.hero);
    for (const b of order()) put(b);
  }
  function setHeroAt(x, y) { S.hero = { x, y, tx: tileOf(x, W), ty: tileOf(y, H) }; }
  if (o.hero && isNum(o.hero.tx) && isNum(o.hero.ty)) setHeroAt(cx(o.hero.tx), cx(o.hero.ty));
  else if (o.hero && isNum(o.hero.x) && isNum(o.hero.y)) setHeroAt(o.hero.x, o.hero.y);
  else if (g.hero) setHeroAt(cx(g.hero.tx), cx(g.hero.ty));
  else { const t = nearestFree(0, 0, new Set()); if (!t) be("no-floor", "The board has no open tile for the hero."); setHeroAt(cx(t.tx), cx(t.ty)); }

  function doFreeze(reason) {
    snapAll();
    S.mode = "turn";
    emit("freeze", { reason, tick: S.tick, turn: S.turn, inRange: api.creaturesInRange(), hero: { tx: S.hero.tx, ty: S.hero.ty } });
  }
  function doUnfreeze(reason) {
    S.mode = "free"; S.target = null;
    emit("unfreeze", { reason, tick: S.tick, turn: S.turn });
  }
  const anyInRange = () => { for (const b of bodies.values()) if (inRange(b)) return true; return false; };
  const costOf = (tx, ty) => { const c = costs.get(typeAt(tx, ty)); return c === undefined ? 1 : c; };
  /** Can a body standing at (fx, fy) step by (dx, dy)? Returns a reason string, or "" when it can. */
  function stepProblem(fx, fy, dx, dy, who) {
    if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) > 1 || Math.abs(dy) > 1 || (!dx && !dy)) return "bad-step";
    if (dx && dy && !diag) return "no-diagonal";
    const nx = fx + dx, ny = fy + dy;
    if (isBlocked(nx, ny)) return "blocked";
    if (dx && dy && (isBlocked(fx + dx, fy) || isBlocked(fx, fy + dy))) return "corner";
    if (occupant(nx, ny, who) !== null) return "occupied";
    return "";
  }
  function parseAction(a) {
    if (a === "wait" || a === "skip" || a === actions.wait) return { wait: true };
    if (typeof a === "string" && DIRS[a]) return { dx: DIRS[a][0], dy: DIRS[a][1] };
    if (a && typeof a === "object" && Number.isInteger(a.dx) && Number.isInteger(a.dy)) return (a.dx || a.dy) ? { dx: a.dx, dy: a.dy } : { wait: true };
    return null;
  }
  function creatureChoice(b) {
    if (!chooseStep) return null;
    let r;
    try { r = chooseStep(view(b), api); } catch (e) { note("chooseStep-threw", String(e && e.message || e)); return null; }
    const p = parseAction(r);
    return p && !p.wait ? p : null;
  }
  function press(action) {
    if (S.phase !== "idle") return { ok: false, turn: false, reason: "busy" };
    if (S.mode !== "turn") return { ok: false, turn: false, reason: "free" };
    const a = parseAction(action);
    if (!a) return { ok: false, turn: false, reason: "bad-action" };
    if (!a.wait) {
      const why = stepProblem(S.hero.tx, S.hero.ty, a.dx, a.dy, "hero");
      if (why) return { ok: false, turn: false, reason: why };
      const nx = S.hero.tx + a.dx, ny = S.hero.ty + a.dy, cost = costOf(nx, ny);
      if (S.breath < cost) {
        emit("outOfBreath", { reason: "blocked", breath: S.breath, cost, tick: S.tick, turn: S.turn });
        return { ok: false, turn: false, reason: "out-of-breath" };
      }
      S.phase = "hero";
      S.hero.tx = nx; S.hero.ty = ny; S.hero.x = cx(nx); S.hero.y = cx(ny);
      S.breath -= cost;
      emit("enterTile", { who: "hero", id: "hero", tx: nx, ty: ny, type: typeAt(nx, ny), turn: S.turn });
      if (S.breath <= 0 && cost > 0) emit("outOfBreath", { reason: "empty", breath: S.breath, cost, tick: S.tick, turn: S.turn });
    }
    S.phase = "creatures";
    for (const b of order()) {
      if (!bodies.has(b.id)) continue;
      const c = creatureChoice(b);
      if (!c || stepProblem(b.tx, b.ty, c.dx, c.dy, b.id)) continue;
      b.tx += c.dx; b.ty += c.dy; b.x = cx(b.tx); b.y = cx(b.ty);
      emit("enterTile", { who: "creature", id: b.id, tx: b.tx, ty: b.ty, type: typeAt(b.tx, b.ty), turn: S.turn });
    }
    S.turn++;
    S.phase = "between";
    emit("betweenTurns", { turn: S.turn, tick: S.tick });
    S.phase = "idle";
    if (S.mode === "turn" && !anyInRange()) doUnfreeze("clear");
    return { ok: true, turn: true, action: a.wait ? "wait" : "step", turnNumber: S.turn };
  }
  function padAction(pad) {
    const P = (n) => !!(pad && isFn(pad.pressed) && pad.pressed(n));
    const D = (n) => !!(pad && isFn(pad.down) && pad.down(n));
    let dx = (P(actions.right) ? 1 : 0) - (P(actions.left) ? 1 : 0);
    let dy = (P(actions.down) ? 1 : 0) - (P(actions.up) ? 1 : 0);
    if (!dx && !dy) return P(actions.wait) ? "wait" : null;
    if (diag) {
      if (!dx) dx = (D(actions.right) ? 1 : 0) - (D(actions.left) ? 1 : 0);
      if (!dy) dy = (D(actions.down) ? 1 : 0) - (D(actions.up) ? 1 : 0);
    } else if (dx && dy) dy = 0;
    return { dx, dy };
  }
  function freeTick(dt, pad) {
    let mx = 0, my = 0;
    if (pad && isFn(pad.dir)) {
      const d = pad.dir() || {};
      mx = isNum(d.x) ? d.x : 0; my = isNum(d.y) ? -d.y : 0; // Input is world Y-up; the board is y-down
      const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    }
    const h = S.hero, step = S.speed * (isNum(dt) && dt > 0 ? dt : 0);
    if (mx) { const nx = h.x + mx * step; if (!isBlocked(Math.floor(nx / ts), h.ty) && nx >= 0) { h.x = nx; h.tx = tileOf(nx, W); } }
    if (my) { const ny = h.y + my * step; if (!isBlocked(h.tx, Math.floor(ny / ts)) && ny >= 0) { h.y = ny; h.ty = tileOf(ny, H); } }
    if (freeMove) for (const b of order()) {
      let r;
      try { r = freeMove(view(b), api, dt); } catch (e) { note("freeMove-threw", String(e && e.message || e)); continue; }
      if (!r || !isNum(r.x) || !isNum(r.y) || r.x < 0 || r.y < 0 || isBlocked(Math.floor(r.x / ts), Math.floor(r.y / ts))) continue;
      b.x = r.x; b.y = r.y; b.tx = tileOf(r.x, W); b.ty = tileOf(r.y, H);
    }
  }

  const api = {
    NAME, VERSION,
    get tileSize() { return ts; }, get cols() { return W; }, get rows() { return H; }, get diagonal() { return diag; },
    mode: () => S.mode,
    turn: () => S.turn,
    tick: () => S.tick,
    /** One host tick. FREE: walk with pad.dir(), then the range test. TURN: at most one press; nothing else moves. */
    step(dt, pad) {
      if (S.phase !== "idle") return null;
      S.tick++;
      if (pad && isFn(pad.pressed) && pad.pressed(actions.target)) api.cycleTarget();
      if (S.mode === "free") {
        freeTick(dt, pad);
        if (anyInRange()) doFreeze("range");
        return null;
      }
      const a = padAction(pad);
      return a ? press(a) : null;
    },
    press,
    freeze() { if (S.mode !== "free" || S.phase !== "idle") return false; doFreeze("game"); return true; },
    unfreeze() { if (S.mode !== "turn" || (S.phase !== "idle" && S.phase !== "between")) return false; doUnfreeze("game"); return true; },
    on: (name, fn) => bus.on(name, fn),
    setChooseStep(fn) { chooseStep = isFn(fn) ? fn : null; return api; },
    setFreeMove(fn) { freeMove = isFn(fn) ? fn : null; return api; },
    range: () => S.range,
    setRange(r) { if (!isNum(r) || r < 0) return false; S.range = r; return true; },
    breath: () => S.breath,
    setBreath(n) { if (!((isNum(n) && n >= 0) || n === Infinity)) return false; S.breath = n; return true; },
    addBreath(n) { return isNum(n) ? api.setBreath(Math.max(0, S.breath + n)) : false; },
    setStepCost(type, n) { if (!isType(type) || !isNum(n) || n < 0) return false; costs.set(type, n); return true; },
    stepCost: (tx, ty) => (inB(tx, ty) ? costOf(tx, ty) : null),
    tileType: (tx, ty) => typeAt(tx, ty),
    setTileType(tx, ty, type) { if (!inB(tx, ty) || !isType(type)) return false; types[ty * W + tx] = type; return true; },
    setBlocked(type, on) { if (!isType(type)) return false; if (on) blocked.add(type); else blocked.delete(type); return true; },
    isBlocked: (tx, ty) => isBlocked(tx, ty),
    spawns: (name) => (g.spawns[name] || []).map((s) => ({ tx: s.tx, ty: s.ty })),
    hero: () => view(Object.assign({ id: "hero", data: null }, S.hero)),
    placeHero(x, y) {
      if (S.mode !== "free" || S.phase !== "idle" || !isNum(x) || !isNum(y) || isBlocked(Math.floor(x / ts), Math.floor(y / ts)) || x < 0 || y < 0) return false;
      setHeroAt(x, y); return true;
    },
    addCreature(spec, data) {
      if (!spec || !validId(spec.id) || bodies.has(spec.id) || spec.id === "hero" || S.phase === "creatures") return null;
      let x, y;
      if (Number.isInteger(spec.tx) && Number.isInteger(spec.ty)) { x = cx(spec.tx); y = cx(spec.ty); }
      else if (isNum(spec.x) && isNum(spec.y)) { x = spec.x; y = spec.y; }
      else return null;
      const b = { id: spec.id, x, y, tx: tileOf(x, W), ty: tileOf(y, H), data: data === undefined ? null : data };
      if (S.mode === "turn" || isBlocked(Math.floor(x / ts), Math.floor(y / ts)) || x < 0 || y < 0) {
        const taken = new Set([S.hero.ty * W + S.hero.tx]);
        for (const o2 of bodies.values()) taken.add(o2.ty * W + o2.tx);
        const t = nearestFree(x, y, taken);
        if (!t) return null;
        b.tx = t.tx; b.ty = t.ty; b.x = cx(t.tx); b.y = cx(t.ty);
      }
      bodies.set(b.id, b);
      return view(b);
    },
    removeCreature(id) { if (S.phase === "creatures") return false; if (S.target === id) S.target = null; return bodies.delete(id); },
    place(id, x, y) {
      const b = bodies.get(id);
      if (!b || S.mode !== "free" || S.phase !== "idle" || !isNum(x) || !isNum(y) || x < 0 || y < 0 || isBlocked(Math.floor(x / ts), Math.floor(y / ts))) return false;
      b.x = x; b.y = y; b.tx = tileOf(x, W); b.ty = tileOf(y, H); return true;
    },
    creature: (id) => (bodies.has(id) ? view(bodies.get(id)) : null),
    creatures: () => order().map(view),
    creatureAt(tx, ty) { for (const b of order()) if (b.tx === tx && b.ty === ty) return b.id; return null; },
    creaturesInRange: () => order().filter(inRange).map((b) => b.id),
    creaturesAdjacent() {
      const h = S.hero;
      return order().filter((b) => { const dx = Math.abs(b.tx - h.tx), dy = Math.abs(b.ty - h.ty); return diag ? Math.max(dx, dy) === 1 : dx + dy === 1; }).map((b) => b.id);
    },
    target: () => (S.target !== null && bodies.has(S.target) ? S.target : null),
    cycleTarget() {
      const list = api.creaturesInRange();
      if (!list.length) { S.target = null; return null; }
      const i = list.indexOf(S.target);
      S.target = list[(i + 1) % list.length];
      return S.target;
    },
    clickTarget(x, y) {
      if (!isNum(x) || !isNum(y)) return null;
      const tx = Math.floor(x / ts), ty = Math.floor(y / ts), id = api.creatureAt(tx, ty);
      if (id === null) return null;
      if (!api.creaturesInRange().includes(id) && !api.creaturesAdjacent().includes(id)) return null;
      S.target = id; return id;
    },
    /** Tiles the hero can enter with one press right now (TURN only). */
    reachable() {
      if (S.mode !== "turn") return [];
      const out = [], h = S.hero;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (stepProblem(h.tx, h.ty, dx, dy, "hero")) continue;
        if (S.breath < costOf(h.tx + dx, h.ty + dy)) continue;
        out.push({ tx: h.tx + dx, ty: h.ty + dy });
      }
      return out;
    },
    problems: () => problems.slice(),
    /** Plain-data snapshot. Same seed + same presses = same bytes of JSON.stringify(state()). */
    state() {
      return {
        v: 1, mode: S.mode, tick: S.tick, turn: S.turn, range: S.range, breath: S.breath === Infinity ? "inf" : S.breath,
        hero: { x: S.hero.x, y: S.hero.y, tx: S.hero.tx, ty: S.hero.ty },
        creatures: order().map((b) => ({ id: b.id, x: b.x, y: b.y, tx: b.tx, ty: b.ty })),
        target: api.target(), tiles: types.join(","),
      };
    },
    hash: () => fnv1a(JSON.stringify(api.state())),
    style(s) { if (s && typeof s === "object") for (const k of Object.keys(s)) if (k in STYLE) style[k] = s[k]; return Object.assign({}, style); },
    /** Canvas 2D overlay: tile types, grid, reachable tiles (TURN), range circle, target ring. view: { x, y, scale, width, height }. */
    draw(ctx, v) {
      if (!ctx) return;
      const sc = v && isNum(v.scale) && v.scale > 0 ? v.scale : 1, ox = v && isNum(v.x) ? v.x : 0, oy = v && isNum(v.y) ? v.y : 0;
      const T = ts * sc;
      let x0 = 0, y0 = 0, x1 = W - 1, y1 = H - 1;
      if (v && isNum(v.width) && isNum(v.height)) {
        x0 = Math.max(0, Math.floor(-ox / T)); y0 = Math.max(0, Math.floor(-oy / T));
        x1 = Math.min(W - 1, Math.floor((v.width - ox) / T)); y1 = Math.min(H - 1, Math.floor((v.height - oy) / T));
      }
      ctx.save();
      const byType = new Map();
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        const t = types[ty * W + tx]; if (t === TILE.FLOOR) continue;
        let a = byType.get(t); if (!a) byType.set(t, (a = [])); a.push(tx, ty);
      }
      for (const [t, a] of byType) {
        ctx.fillStyle = t === TILE.WALL ? style.wall : t === TILE.SAFE ? style.safe : t === TILE.LOOT ? style.loot
          : (style.custom && style.custom[t]) || (blocked.has(t) ? style.wall : "hsla(" + (parseInt(fnv1a(t).slice(0, 4), 16) % 360) + ",55%,55%,0.45)");
        for (let i = 0; i < a.length; i += 2) ctx.fillRect(ox + a[i] * T, oy + a[i + 1] * T, T, T);
      }
      if (S.mode === "turn") {
        ctx.fillStyle = style.reach;
        const r = api.reachable();
        for (const p of r) ctx.fillRect(ox + p.tx * T, oy + p.ty * T, T, T);
        ctx.strokeStyle = style.reachEdge; ctx.lineWidth = 1;
        for (const p of r) ctx.strokeRect(ox + p.tx * T + 1, oy + p.ty * T + 1, T - 2, T - 2);
      }
      ctx.strokeStyle = style.grid; ctx.lineWidth = style.gridWidth;
      ctx.beginPath();
      for (let tx = x0; tx <= x1 + 1; tx++) { ctx.moveTo(ox + tx * T, oy + y0 * T); ctx.lineTo(ox + tx * T, oy + (y1 + 1) * T); }
      for (let ty = y0; ty <= y1 + 1; ty++) { ctx.moveTo(ox + x0 * T, oy + ty * T); ctx.lineTo(ox + (x1 + 1) * T, oy + ty * T); }
      ctx.stroke();
      const hx = ox + S.hero.x * sc, hy = oy + S.hero.y * sc;
      ctx.beginPath(); ctx.arc(hx, hy, S.range * sc, 0, Math.PI * 2);
      ctx.fillStyle = style.rangeFill; ctx.fill();
      ctx.strokeStyle = style.range; ctx.lineWidth = style.rangeWidth; ctx.stroke();
      if (style.markers) {
        ctx.fillStyle = style.hero; ctx.beginPath(); ctx.arc(hx, hy, T * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = style.creature;
        for (const b of order()) { ctx.beginPath(); ctx.arc(ox + b.x * sc, oy + b.y * sc, T * 0.28, 0, Math.PI * 2); ctx.fill(); }
      }
      const tg = api.target();
      if (tg !== null) {
        const b = bodies.get(tg);
        ctx.strokeStyle = style.target; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ox + b.x * sc, oy + b.y * sc, T * 0.45, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    },
  };
  return api;
}

export default { createBoard, compareIds, fnv1a, BoardError, TILE, EVENTS, DEFAULTS, NAME, VERSION };
