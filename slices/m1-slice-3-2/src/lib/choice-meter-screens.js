// Choice & Meter Screens v1 (choice-meter-screens-v1, 0.1.0-proposed). PROPOSED, not DONE.
// What the player SEES and CLICKS for Autistic Survivors: a 1-6 card pick, a cancelable "HOW DO YOU HIT IT"
// strike prompt, a 2-6 option choice prompt, meters (pips, bar, scale/needle, dial + a number), and board
// markers (target, intent icons + labels, tile highlights) over Turn & Tile Board v1. Canvas 2D only.
// Rules stay in Card Engine v1.1 and the board: this tool only reports what was picked.
// Focus: the top open screen owns input; gate(pad) hides board actions while one is open (and on the
// tick one closes). Picks are Input actions (cms-1..cms-6, arrows, Enter, Escape / right-click), so
// Replay v1 records and replays them. Hover is visual only and never changes a pick.
// Deterministic: no Math.random, no clock; every animation is driven by step(dt).
// Runtime import: Event System (block 13) only. Every unspecified choice is Toolman's proposal.
import { createEvents } from "./event-system.js";

export const VERSION = "0.1.0-proposed";
export const NAME = "ChoiceMeterScreens";
export const BASE = Object.freeze({ width: 1280, height: 720 });
export const MIN_TEXT = 14;
const SLOTS = ["cms-1", "cms-2", "cms-3", "cms-4", "cms-5", "cms-6"];
export const ACTIONS = Object.freeze({ slots: SLOTS, prev: ["cms-left", "cms-up"], next: ["cms-right", "cms-down"], confirm: "cms-confirm", cancel: "cms-cancel" });
/** Input System manifest lines for the screen actions (a key may also drive a board action: Input allows that). */
export const CONTROLS = [
  "action cms-1 Digit1", "action cms-2 Digit2", "action cms-3 Digit3", "action cms-4 Digit4", "action cms-5 Digit5", "action cms-6 Digit6",
  "action cms-left ArrowLeft", "action cms-right ArrowRight", "action cms-up ArrowUp", "action cms-down ArrowDown",
  "action cms-confirm Enter", "action cms-cancel Escape Mouse2",
].join("\n");
export const THEME = Object.freeze({
  font: "'DejaVu Sans', 'Segoe UI', system-ui, sans-serif",
  veil: "rgba(6,8,14,0.66)", veilLight: "rgba(6,8,14,0.30)",
  panel: "#151a24", panel2: "#1d2432", edge: "#33405a", text: "#eef2f8", dim: "#a9b3c4", ink: "#0d1118",
  accent: "#7cc4ff", good: "#6fe3a1", warn: "#ffcf5a", bad: "#ff7b7b", locked: "#c3b1e0", lockedTint: "rgba(18,14,28,0.62)",
  shadow: "rgba(0,0,0,0.45)", radius: 12,
  family: { strike: "#ff7a59", upgrade: "#7cc4ff", story: "#c7a6ff", twist: "#ffd166" },
  rarity: { common: "#a9b3c4", uncommon: "#6fe3a1", rare: "#7cc4ff", epic: "#c7a6ff", legendary: "#ffcf5a" },
  meterFill: "#7cc4ff", meterBack: "#2a3244", meterEmpty: "#3b465c", meterOver: "#ff7b7b",
  target: "#ffcf5a", highlight: "rgba(124,196,255,0.30)",
  frame: null,   // optional (ctx, card, box, state) => true: paint your own (painted) card frame
});
// Base text sizes at 1280x720 (px). Scaled by min(w/1280, h/720), never below MIN_TEXT.
const PX = { title: 26, prompt: 24, head: 18, name: 18, body: 16, text: 15, number: 16, label: 13, small: 12 };
const DUR = { open: 0.18, meter: 0.25, deny: 0.35, sel: 0.12 };
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const isObj = (v) => v !== null && typeof v === "object";
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (t) => 1 - (1 - t) * (1 - t) * (1 - t);
const R = (v) => Math.round(v);
export const overlaps = (a, b) => !!(a && b) && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inflate = (r, g) => ({ x: r.x - g, y: r.y - g, w: r.w + 2 * g, h: r.h + 2 * g });
const fmtNum = (v) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100));

/** Sprite System v2 art drawer: blits a sheet's frame into a box (whole-number scale when it fits, smoothing off). Pass a Sprite System used only for screen art. */
export function spriteArt(sprites) {
  const made = new Map();
  return (ctx, key, box, alpha) => {
    if (!key || !sprites || typeof sprites.has !== "function" || !sprites.has(key)) return false;
    let s = made.get(key);
    if (!s) { s = sprites.add({ sheet: key, x: 0, y: 0, visible: false }); made.set(key, s); }
    s.scale(1); s.x = 0; s.y = 0;
    const b0 = s.bounds(); if (!(b0.w > 0 && b0.h > 0)) return false;
    const f = Math.min(box.w / b0.w, box.h / b0.h), k = f >= 1 ? Math.floor(f) : f;
    s.scale(k);
    const b = s.bounds();
    s.x = R(box.x + (box.w - b.w) / 2 - b.x); s.y = R(box.y + (box.h - b.h) / 2 - b.y);
    s.alpha = clamp(isNum(alpha) ? alpha : 1, 0, 1);
    s.visible = true; sprites.draw(); s.visible = false;
    return true;
  };
}

/** Unlock hint for a locked Card Engine instance ({ picks } / { flag } / { owns } / { level }). */
function unlockHint(u) {
  if (!isObj(u)) return "locked debt";
  if (isNum(u.picks)) return "unlocks after " + u.picks + " pick" + (u.picks === 1 ? "" : "s");
  if (typeof u.flag === "string") return "unlocks on " + u.flag;
  if (typeof u.owns === "string") return "unlocks when you own " + u.owns;
  if (isNum(u.level)) return "unlocks at level " + u.level;
  return "locked debt";
}

/** Normalise an offer() card, a strikeOffer() item, or a plain card into one slot. */
function slotOf(item, intent) {
  if (!isObj(item)) throw new TypeError("a card must be an object");
  const card = isObj(item.card) ? item.card : item;
  const counters = Array.isArray(item.counters) ? item.counters : Array.isArray(card.counters) ? card.counters : [];
  const intents = intent == null ? [] : [].concat(intent);
  // Audit A1: strikeOffer() gives countersIntent as true/false and the matched tags as `countered`.
  const hit = Array.isArray(item.countered) ? item.countered : counters.filter((t) => intents.includes(t));
  return {
    key: item.iid !== undefined ? item.iid : card.id, id: card.id, iid: item.iid, card,
    name: String(card.name || card.id || "?"), text: String(card.text || ""), family: card.family || "", tags: Array.isArray(card.tags) ? card.tags : [],
    rarity: typeof card.rarity === "string" ? card.rarity : "", art: card.art || null,
    locked: !!(item.locked || card.locked), unlock: item.unlock || card.unlock || null,
    counters: counters.slice(), countersIntent: hit.slice(), item,
  };
}

/**
 * createScreens({ events, art, sprites, hud, theme, width, height })
 * art: (ctx, key, box, alpha) => drew? (or pass `sprites`, a Sprite System for screen art). hud: a HUD v2 (its layout() is kept clear).
 */
export function createScreens(opts) {
  const o = isObj(opts) ? opts : {};
  const bus = o.events && typeof o.events.on === "function" && typeof o.events.emit === "function" ? o.events : createEvents();
  const art = typeof o.art === "function" ? o.art : o.sprites ? spriteArt(o.sprites) : null;
  const hud = o.hud && typeof o.hud.layout === "function" ? o.hud : null;
  const theme = JSON.parse(JSON.stringify(Object.assign({}, THEME, { frame: null })));
  theme.frame = null;
  const problems = [];
  const S = { W: isNum(o.width) ? o.width : BASE.width, H: isNum(o.height) ? o.height : BASE.height, view: null, board: null,
    stack: [], next: 1, steps: 0, closedTick: false, time: 0, log: [], meters: [], markerTarget: "auto", intents: new Map(), highlights: [], hover: null };
  let measureCtx = null, memo = { key: "", plan: null }, styleVer = 0;
  const emit = (n, info) => { bus.emit(n, info); };
  const record = (t, d) => { const e = Object.assign({ n: S.log.length, t }, d); S.log.push(e); return e; };
  const bad = (code, msg) => { problems.push({ code, msg }); throw new TypeError(msg); };

  // ---------- text ----------
  const fontOf = (px, w) => (w || "normal") + " " + px + "px " + theme.font;
  const measure = (text, px, w) => {
    if (measureCtx && typeof measureCtx.measureText === "function") { measureCtx.font = fontOf(px, w); const m = measureCtx.measureText(text); if (m && isNum(m.width)) return m.width; }
    return text.length * px * (w === "bold" ? 0.64 : 0.6);   // headless estimate (no canvas)
  };
  const lh = (px) => R(px * 1.25);
  function wrap(text, maxW, px, w, maxLines) {
    const words = String(text).split(/\s+/).filter(Boolean), lines = [];
    let cur = "", clipped = false;
    const push = (s) => { lines.push(s); };
    for (let word of words) {
      while (measure(word, px, w) > maxW && word.length > 1) {      // break a word that cannot fit
        let i = word.length - 1; while (i > 1 && measure(word.slice(0, i), px, w) > maxW) i--;
        if (cur) { push(cur); cur = ""; }
        push(word.slice(0, i)); word = word.slice(i);
      }
      const t = cur ? cur + " " + word : word;
      if (measure(t, px, w) <= maxW) cur = t; else { push(cur); cur = word; }
    }
    if (cur) push(cur);
    if (isNum(maxLines) && lines.length > maxLines) {
      clipped = true; lines.length = Math.max(1, maxLines);
      let last = lines[lines.length - 1] + "…";
      while (last.length > 1 && measure(last, px, w) > maxW) last = last.slice(0, -2) + "…";
      lines[lines.length - 1] = last;
    }
    return { lines, clipped };
  }

  // ---------- layout (one plan; draw and layout() both use it) ----------
  function sizes(W, H) {
    const k = Math.min(W / BASE.width, H / BASE.height);
    const px = {}; for (const n of Object.keys(PX)) px[n] = Math.max(MIN_TEXT, R(PX[n] * k));
    return { k, px, m: R(16 * k), gap: R(8 * k) };
  }
  function reservedRects(W, H, k) {
    const out = [];
    if (hud) {
      let L = null; try { L = hud.layout({ width: W, height: H }); } catch (e) { L = null; }
      for (const w of ["score", "lives"]) if (L && L[w] && L[w].rect) out.push(inflate(L[w].rect, R(8 * Math.max(1, k))));
    } else {
      const s = Math.max(1, Math.floor(Math.min(W / 320, H / 240)));
      out.push({ x: 0, y: 0, w: 8 * s + 72 * s + 8, h: 8 * s + 20 * s + 8 }, { x: W - (8 * s + 72 * s + 8), y: 0, w: 8 * s + 72 * s + 8, h: 8 * s + 20 * s + 8 });
    }
    return out;
  }
  function tileRect(c, v) {
    const sc = v && isNum(v.scale) && v.scale > 0 ? v.scale : 1, ox = v && isNum(v.x) ? v.x : 0, oy = v && isNum(v.y) ? v.y : 0;
    const T = S.board.tileSize * sc;
    return { x: ox + c.tx * T, y: oy + c.ty * T, w: T, h: T, cx: ox + c.x * sc, cy: oy + c.y * sc };
  }

  function meterBox(m, z) {
    const { k, px } = z, pad = R(10 * k), label = m.label || m.id, num = m.format ? String(m.format(m.value, m.max)) : fmtNum(m.value) + "/" + fmtNum(m.max);
    const lw = measure(label, px.label, "bold"), nw = measure(num, px.number, "bold"), tH = Math.max(lh(px.label), lh(px.number));
    let w, h, g = {};
    if (m.style === "pips") {
      const n = Math.min(24, Math.max(1, R(m.max))), d = R(14 * k), sp = R(6 * k);
      w = Math.max(lw + R(12 * k) + nw, n * d + (n - 1) * sp); h = tH + R(6 * k) + d; g = { n, d, sp };
    } else if (m.style === "bar") {
      w = Math.max(R(260 * k), lw + R(12 * k) + nw); h = tH + R(6 * k) + R(12 * k); g = { bh: R(12 * k) };
    } else if (m.style === "scale") {
      const r = R(54 * k); w = Math.max(2 * r + R(20 * k), lw + R(12 * k) + nw); h = tH + R(6 * k) + r + R(8 * k); g = { r };
    } else {   // dial
      const r = R(26 * k); w = 2 * r + R(12 * k) + Math.max(lw, nw); h = Math.max(2 * r, lh(px.label) + lh(px.number)); g = { r };
    }
    return { w: R(w + 2 * pad), h: R(h + 2 * pad), pad, label, num, g };
  }

  function plan(W, H) {
    const key = W + "x" + H + "|" + (measureCtx ? 1 : 0) + "|" + styleVer + "|" + S.next + "|" + S.stack.map((s) => s.id).join(",") + "|" + S.meters.map((m) => m.id + ":" + m.label + ":" + m.value + ":" + m.max + ":" + m.anchor).join(",") + "|" + markerKey();
    if (memo.key === key && memo.plan) return memo.plan;
    const z = sizes(W, H), { k, px, m, gap } = z;
    const P = { W, H, k, px, m, reserved: reservedRects(W, H, k), meters: [], markers: [], screens: [], texts: [], clipped: [] };
    const T = (text, x, y, size, opt) => { const w = measure(text, size, opt && opt.weight); const t = { text, x: R(x), y: R(y), px: size, w: Math.ceil(w), h: lh(size), weight: (opt && opt.weight) || "normal", color: (opt && opt.color) || theme.text, group: (opt && opt.group) || "" }; P.texts.push(t); return t; };
    // meters by anchor (stack; never overlap each other)
    const topStart = (side) => { let y = m; for (const r of P.reserved) if ((side === "left" && r.x < W / 2) || (side === "right" && r.x + r.w > W / 2)) y = Math.max(y, r.y + r.h + gap); return y; };
    const cursor = { "top-left": topStart("left"), "top-right": topStart("right"), "top-center": m, "bottom-left": H - m, "bottom-center": H - m, "bottom-right": H - m };
    for (const mt of S.meters) {
      const b = meterBox(mt, z), a = cursor[mt.anchor] !== undefined ? mt.anchor : "bottom-left";
      let x = a.endsWith("left") ? m : a.endsWith("right") ? W - m - b.w : R((W - b.w) / 2), y;
      if (a.startsWith("top")) {
        y = cursor[a];
        if (a === "top-center") for (const r of P.reserved) if (overlaps({ x, y, w: b.w, h: b.h }, r)) y = Math.max(y, r.y + r.h + gap);
        cursor[a] = y + b.h + gap;
      } else { y = cursor[a] - b.h; cursor[a] = y - gap; }
      P.meters.push(Object.assign({ id: mt.id, style: mt.style, rect: { x, y, w: b.w, h: b.h } }, b));
    }
    let top = m, bottom = H - m;
    for (const r of P.reserved) top = Math.max(top, r.y + r.h + gap);
    for (const mm of P.meters) { if (mm.rect.y + mm.rect.h / 2 < H / 2) top = Math.max(top, mm.rect.y + mm.rect.h + gap); else bottom = Math.min(bottom, mm.rect.y - gap); }
    P.region = { x: m, y: top, w: W - 2 * m, h: Math.max(0, bottom - top) };
    if (S.board) planMarkers(P, z);
    for (const s of S.stack) P.screens.push(s.kind === "cards" ? planCards(s, P, z, T) : s.kind === "strike" ? planStrike(s, P, z, T) : planChoice(s, P, z, T));
    for (const mm of P.meters) {
      const r = mm.rect, pad = mm.pad;
      if (mm.style === "dial") { const tx = r.x + pad + 2 * mm.g.r + R(12 * k); T(mm.label, tx, r.y + pad, px.label, { weight: "bold", color: theme.dim, group: "meter" }); T(mm.num, tx, r.y + pad + lh(px.label), px.number, { weight: "bold", group: "meter" }); }
      else { T(mm.label, r.x + pad, r.y + pad, px.label, { weight: "bold", color: theme.dim, group: "meter" }); const nw = measure(mm.num, px.number, "bold"); T(mm.num, r.x + r.w - pad - nw, r.y + pad - R((lh(px.number) - lh(px.label)) / 2), px.number, { weight: "bold", group: "meter" }); }
    }
    memo = { key, plan: P };
    return P;
  }

  function markerKey() {
    if (!S.board) return "";
    let s = ""; for (const c of S.board.creatures()) s += c.id + "@" + c.x + "," + c.y + ";";
    const v = S.view || {};
    return s + "|" + v.x + "," + v.y + "," + v.scale + "|" + JSON.stringify(currentTarget()) + "|" + JSON.stringify([...S.intents]) + "|" + JSON.stringify(S.highlights);
  }
  function currentTarget() {
    let t = S.markerTarget;
    if (t === "auto") { t = S.board ? S.board.target() : null; }
    if (isObj(t)) t = t.id;
    return t === undefined ? null : t;
  }
  function planMarkers(P, z) {
    const { k, px, m } = z, v = S.view || {};
    const tgt = currentTarget(), placed = [];
    const sc = isNum(v.scale) && v.scale > 0 ? v.scale : 1, ox = isNum(v.x) ? v.x : 0, oy = isNum(v.y) ? v.y : 0, T = S.board.tileSize * sc;
    for (const h of S.highlights) P.markers.push({ kind: "tile", tx: h.tx, ty: h.ty, color: h.color || theme.highlight, rect: { x: ox + h.tx * T, y: oy + h.ty * T, w: T, h: T } });
    for (const c of S.board.creatures()) {
      const tr = tileRect(c, v);
      if (tgt !== null && c.id === tgt) { const g = R(3 * k); P.markers.push({ kind: "target", id: c.id, tx: c.tx, ty: c.ty, cx: tr.cx, cy: tr.cy, rect: { x: tr.cx - T / 2 - g, y: tr.cy - T / 2 - g, w: T + 2 * g, h: T + 2 * g } }); }
      const it = S.intents.get(c.id);
      if (!it) continue;
      const icon = R(18 * k), pad = R(6 * k), label = String(it.label || ""), lw = measure(label, px.label, "bold");
      const w = R(pad + icon + (label ? R(6 * k) + lw : 0) + pad), h = R(Math.max(icon, lh(px.label)) + 2 * R(4 * k));
      const ax = tr.cx, ay = tr.cy - T / 2 - R(4 * k);
      const r = { x: clamp(R(ax - w / 2), m, P.W - m - w), y: clamp(R(ay - h), m, P.H - m - h), w, h };
      // keep clear of the HUD corners, the meters and other pills: below things at the top, above things at the bottom
      let dir = -1;
      for (let guard = 0; guard < 24; guard++) {
        const hitR = P.reserved.find((q) => overlaps(q, r)), hitM = P.meters.find((q) => overlaps(q.rect, r)), hitP = placed.find((q) => overlaps(q, r));
        if (hitR) { r.y = R(hitR.y + hitR.h + 1); dir = 1; }
        else if (hitM) { if (hitM.rect.y + hitM.rect.h / 2 < P.H / 2) { r.y = R(hitM.rect.y + hitM.rect.h + R(3 * k)); dir = 1; } else { r.y = R(hitM.rect.y - h - R(3 * k)); dir = -1; } }
        else if (hitP) r.y = dir < 0 ? R(hitP.y - h - R(3 * k)) : R(hitP.y + hitP.h + R(3 * k));
        else break;
        if (r.y < m) { r.y = m; dir = 1; } else if (r.y > P.H - m - h) { r.y = P.H - m - h; dir = -1; }
      }
      placed.push(r);
      P.markers.push({ kind: "intent", id: c.id, tx: c.tx, ty: c.ty, anchor: { x: ax, y: ay }, icon: it.icon || null, color: it.color || theme.warn, label, rect: r, iconBox: { x: r.x + pad, y: r.y + R((h - icon) / 2), w: icon, h: icon }, labelAt: { x: r.x + pad + icon + R(6 * k), y: r.y + R((h - lh(px.label)) / 2) } });
    }
    for (const mk of P.markers) if (mk.kind === "intent" && mk.label) P.texts.push({ text: mk.label, x: R(mk.labelAt.x), y: R(mk.labelAt.y), px: px.label, w: Math.ceil(measure(mk.label, px.label, "bold")), h: lh(px.label), weight: "bold", color: theme.text, group: "marker" });
  }

  function header(s, P, z, T, x, y, w, size, sub) {
    const t1 = T(s.title, x + (w - measure(s.title, size, "bold")) / 2, y, size, { weight: "bold", group: "screen" + s.id });
    let yy = y + t1.h;
    if (sub) { const t2 = T(sub, x + (w - measure(sub, z.px.small)) / 2, yy + R(4 * z.k), z.px.small, { color: theme.dim, group: "screen" + s.id }); yy = t2.y + t2.h; }
    return yy;
  }
  function cardContents(s, sl, r, z, T, compact) {
    const { k, px } = z, p = R((compact ? 10 : 14) * k), g = "screen" + s.id, out = { art: null, pills: [] };
    const badge = { x: r.x + p, y: r.y + p + R(4 * k), w: R(24 * k), h: R(24 * k) };
    out.badge = badge;
    T(String(sl.index + 1), badge.x + (badge.w - measure(String(sl.index + 1), px.small, "bold")) / 2, badge.y + (badge.h - lh(px.small)) / 2, px.small, { weight: "bold", color: theme.ink, group: g });
    let y = badge.y + badge.h + R(8 * k);
    if (!compact && sl.rarity) T(sl.rarity, r.x + r.w - p - measure(sl.rarity, px.small, "bold"), badge.y + (badge.h - lh(px.small)) / 2, px.small, { weight: "bold", color: theme.rarity[sl.rarity] || theme.dim, group: g });
    const inner = r.w - 2 * p;
    if (compact) {
      const nx = badge.x + badge.w + R(8 * k), nw = r.x + r.w - p - nx;
      const nm = wrap(sl.name, nw, px.head, "bold", 2); if (nm.clipped) s.clipped = true;
      nm.lines.forEach((ln, i) => T(ln, nx, badge.y + i * lh(px.head), px.head, { weight: "bold", group: g }));
      y = Math.max(y, badge.y + nm.lines.length * lh(px.head) + R(6 * k));
    } else {
      out.art = { x: r.x + p, y, w: inner, h: R(r.h * 0.34) }; y += out.art.h + R(10 * k);
      const nm = wrap(sl.name, inner, px.name, "bold", 2); if (nm.clipped) s.clipped = true;
      for (const ln of nm.lines) { T(ln, r.x + p, y, px.name, { weight: "bold", group: g }); y += lh(px.name); }
      const sub = [sl.family].concat(sl.tags.slice(0, 3)).filter(Boolean).join(" · ");
      if (sub) { const sw = wrap(sub, inner, px.small, "normal", 1); T(sw.lines[0], r.x + p, y, px.small, { color: theme.family[sl.family] || theme.dim, group: g }); y += lh(px.small) + R(4 * k); }
    }
    const pillH = lh(px.small) + R(8 * k);
    const pills = [];
    if (sl.locked) pills.push({ text: "LOCKED · " + unlockHint(sl.unlock), kind: "locked" });
    if (sl.counters.length) pills.push(sl.countersIntent.length ? { text: "COUNTERS " + sl.countersIntent.join(", "), kind: "hit" } : { text: "counters " + sl.counters.join(", "), kind: "soft" });
    for (const pl of pills) { pl.wr = wrap(pl.text, inner - R(16 * k), px.small, "bold", compact ? 1 : 2); pl.h = pillH + (pl.wr.lines.length - 1) * lh(px.small); }
    const pillsH = pills.reduce((a, pl) => a + pl.h + R(6 * k), 0);
    const textBottom = r.y + r.h - p - pillsH;
    if (!compact && sl.text) {
      const lines = Math.max(1, Math.floor((textBottom - y) / lh(px.text)));
      const tw = wrap(sl.text, inner, px.text, "normal", lines); if (tw.clipped) s.clipped = true;
      for (const ln of tw.lines) { if (y + lh(px.text) > textBottom + 1) break; T(ln, r.x + p, y, px.text, { color: theme.dim, group: g }); y += lh(px.text); }
    }
    let py = r.y + r.h - p - pillsH + R(6 * k);
    for (const pl of pills) {
      const pw = pl.wr, tw = Math.max(...pw.lines.map((ln) => measure(ln, px.small, "bold")));
      const rr = { x: r.x + p, y: py, w: R(Math.min(inner, tw + R(16 * k))), h: pl.h };
      pw.lines.forEach((ln, i) => T(ln, rr.x + R(8 * k), rr.y + R(4 * k) + i * lh(px.small), px.small, { weight: "bold", color: pl.kind === "soft" ? theme.dim : theme.ink, group: g }));
      out.pills.push({ rect: rr, text: pl.text, kind: pl.kind }); py += pl.h + R(6 * k);
    }
    return out;
  }
  function planCards(s, P, z, T) {
    const { k, px, m } = z, reg = P.region, n = s.slots.length, gap = R(24 * k);
    let cw = R(220 * k), ch = R(316 * k), rows = 1;
    const sub = n ? "Pick one: 1-" + n + ", arrows + Enter, or click" + (s.cancelable ? " · Esc to back out" : "") : "Nothing to offer · Enter to continue";
    const headH = lh(s.titlePx = px.title) + R(4 * k) + lh(px.small) + R(16 * k);
    if (n * cw + (n - 1) * gap > reg.w) cw = Math.floor((reg.w - (n - 1) * gap) / Math.max(1, n));
    if (cw < R(150 * k)) { rows = 2; cw = Math.min(R(220 * k), Math.floor((reg.w - (Math.ceil(n / 2) - 1) * gap) / Math.ceil(n / 2))); }
    const avail = reg.h - headH - (rows - 1) * gap;
    ch = Math.max(R(200 * k), Math.min(ch, Math.floor(avail / rows)));
    const per = rows === 1 ? n : Math.ceil(n / 2);
    const headW = Math.max(measure(s.title, px.title, "bold"), measure(sub, px.small));
    const totalW = per * cw + (per - 1) * gap, totalH = headH + rows * ch + (rows - 1) * gap;
    const x0 = R(reg.x + (reg.w - totalW) / 2), y0 = R(reg.y + Math.max(0, (reg.h - totalH) / 2));
    const side = Math.min(R(16 * k), m), pw = Math.min(P.W, Math.max(totalW, Math.ceil(headW)) + 2 * side);
    const panel = { x: Math.max(0, R(reg.x + (reg.w - pw) / 2)), y: y0 - R(12 * k), w: pw, h: totalH + R(24 * k) };
    const out = { id: s.id, kind: s.kind, panel, slots: [], veil: theme.veil };
    header(s, P, z, T, x0, y0, totalW, px.title, sub);
    s.slots.forEach((sl, i) => {
      const row = rows === 1 ? 0 : Math.floor(i / per), col = rows === 1 ? i : i % per;
      const rowN = rows === 1 ? n : (row === 0 ? per : n - per);
      const rx = R(reg.x + (reg.w - (rowN * cw + (rowN - 1) * gap)) / 2) + col * (cw + gap);
      const r = { x: rx, y: y0 + headH + row * (ch + gap), w: cw, h: ch };
      out.slots.push(Object.assign({ index: i, rect: r, live: !sl.locked }, cardContents(s, Object.assign({ index: i }, sl), r, z, T, false)));
    });
    return out;
  }
  function planStrike(s, P, z, T) {
    const { k, px, gap } = z, n = s.slots.length, ip = R(12 * k), sg = R(10 * k), reg = P.region, sub = s.sub;
    const pills = Math.max(1, ...s.slots.map((sl) => (sl.locked ? 1 : 0) + (sl.counters.length ? 1 : 0)));
    const ch = R(104 * k) + (pills - 1) * (lh(px.small) + R(14 * k));
    const headW = Math.max(measure(s.title, px.head, "bold"), measure(sub, px.small)), headH = lh(px.head) + R(4 * k) + lh(px.small) + R(10 * k);
    const shape = (rows) => {
      const per = Math.ceil(n / rows); let cw = R(176 * k);
      let w = Math.max(per * cw + (per - 1) * sg, headW) + 2 * ip;
      if (w > reg.w) { cw = Math.floor((reg.w - 2 * ip - (per - 1) * sg) / Math.max(1, per)); w = reg.w; }
      return { rows, per, cw, w: R(w), h: R(ip + headH + rows * ch + (rows - 1) * sg + ip) };
    };
    let tr = null;
    if (S.board && s.target != null) {
      const c = S.board.creatures().find((cc) => cc.id === s.target);
      if (c) tr = tileRect(c, S.view || {});
      else if (isObj(s.target) && isNum(s.target.tx) && isNum(s.target.ty)) { const ts = S.board.tileSize; tr = tileRect({ tx: s.target.tx, ty: s.target.ty, x: (s.target.tx + 0.5) * ts, y: (s.target.ty + 0.5) * ts }, S.view || {}); }
    }
    // Audit A3 (seen in the look shots): the prompt covered the target's intent icon. Keep clear of the tile AND its icon.
    const tile = tr;
    if (tr) { const ip0 = P.markers.find((mk) => mk.kind === "intent" && mk.id === s.target); if (ip0) { const a = ip0.rect, x0 = Math.min(tr.x, a.x), y0 = Math.min(tr.y, a.y); tr = { x: x0, y: y0, w: Math.max(tr.x + tr.w, a.x + a.w) - x0, h: Math.max(tr.y + tr.h, a.y + a.h) - y0, cx: tr.cx, cy: tr.cy }; } }
    let sh = shape(1), x, y, side = "center";
    const fitsV = (h) => tr && (tr.y - gap - h >= reg.y || tr.y + tr.h + gap + h <= reg.y + reg.h);
    const fitsH = (q) => tr && q.h <= reg.h && (tr.x + tr.w + gap + q.w <= reg.x + reg.w || tr.x - gap - q.w >= reg.x);
    if (tr && !fitsV(sh.h) && !fitsH(sh) && n > 1) { const two = shape(2); if (fitsV(two.h) || fitsH(two)) sh = two; }
    if (tr) {
      if (tr.y - gap - sh.h >= reg.y) { side = "above"; y = R(tr.y - gap - sh.h); x = R(tr.cx - sh.w / 2); }
      else if (tr.y + tr.h + gap + sh.h <= reg.y + reg.h) { side = "below"; y = R(tr.y + tr.h + gap); x = R(tr.cx - sh.w / 2); }
      else if (fitsH(sh)) { y = R(tr.cy - sh.h / 2); if (tr.x + tr.w + gap + sh.w <= reg.x + reg.w) { side = "right"; x = R(tr.x + tr.w + gap); } else { side = "left"; x = R(tr.x - gap - sh.w); } }
      else {      // no clean spot: the roomier side, pinned to the play area (reported in problems())
        const up = tr.y - reg.y, down = reg.y + reg.h - (tr.y + tr.h);
        side = up >= down ? "above" : "below"; y = side === "above" ? R(tr.y - gap - sh.h) : R(tr.y + tr.h + gap); x = R(tr.cx - sh.w / 2);
        problems.push({ code: "strike-cramped", msg: "the strike prompt could not sit clear of its target at " + P.W + "x" + P.H });
      }
    } else { x = R(reg.x + (reg.w - sh.w) / 2); y = R(reg.y + (reg.h - sh.h) / 2); }
    x = clamp(x, reg.x, reg.x + reg.w - sh.w); y = clamp(y, reg.y, Math.max(reg.y, reg.y + reg.h - sh.h));
    const panel = { x, y, w: sh.w, h: sh.h };
    const out = { id: s.id, kind: s.kind, panel, slots: [], side, target: s.target, targetRect: tile ? { x: tile.x, y: tile.y, w: tile.w, h: tile.h } : null, clearOf: tr ? { x: tr.x, y: tr.y, w: tr.w, h: tr.h } : null, veil: theme.veilLight };
    header(s, P, z, T, x, y + ip, sh.w, px.head, sub);
    const cy = y + ip + headH;
    s.slots.forEach((sl, i) => {
      const row = Math.floor(i / sh.per), col = i % sh.per, rowN = Math.min(sh.per, n - row * sh.per);
      const cx0 = R(x + (sh.w - (rowN * sh.cw + (rowN - 1) * sg)) / 2);
      const r = { x: cx0 + col * (sh.cw + sg), y: cy + row * (ch + sg), w: sh.cw, h: ch };
      out.slots.push(Object.assign({ index: i, rect: r, live: !sl.locked }, cardContents(s, Object.assign({ index: i }, sl), r, z, T, true)));
    });
    return out;
  }
  function planChoice(s, P, z, T) {
    const { k, px } = z, reg = P.region, pad = R(20 * k), w = Math.min(R(600 * k), reg.w), inner = w - 2 * pad, g = "screen" + s.id;
    const title = wrap(s.title, inner, px.prompt, "bold", 2), rowGap = R(8 * k), keyW = R(24 * k);
    const rows = s.options.map((op) => {
      const costW = op.cost ? measure(op.cost, px.small, "bold") + R(12 * k) : 0;
      const lab = wrap(op.label, inner - keyW - R(24 * k) - costW, px.body, "bold", 1);
      const rs = op.disabled && op.reason ? wrap("Can't: " + op.reason, inner - keyW - R(24 * k), px.small, "normal", 2) : null;
      return { op, lab, rs, costW, h: R(Math.max(R(44 * k), lh(px.body) + R(16 * k) + (rs ? rs.lines.length * lh(px.small) + R(2 * k) : 0))) };
    });
    const optsH = rows.reduce((a, r) => a + r.h, 0) + (rows.length - 1) * rowGap;
    const foot = "1-" + s.options.length + " or arrows + Enter" + (s.cancelable ? " · Esc to back out" : "");
    const fixed = pad + title.lines.length * lh(px.prompt) + R(10 * k) + R(14 * k) + optsH + R(12 * k) + lh(px.small) + pad;
    const bodyLines = Math.max(0, Math.min(6, Math.floor((reg.h - fixed) / lh(px.body))));
    const body = s.body ? wrap(s.body, inner, px.body, "normal", Math.max(1, bodyLines)) : { lines: [], clipped: false };
    if (body.clipped || title.clipped) s.clipped = true;
    const h = fixed + body.lines.length * lh(px.body);
    const x = R(reg.x + (reg.w - w) / 2), y = R(reg.y + Math.max(0, (reg.h - h) / 2));
    const panel = { x, y, w, h: R(h) }, out = { id: s.id, kind: s.kind, panel, slots: [], veil: theme.veil };
    let yy = y + pad;
    for (const ln of title.lines) { T(ln, x + pad, yy, px.prompt, { weight: "bold", group: g }); yy += lh(px.prompt); }
    yy += R(10 * k);
    for (const ln of body.lines) { T(ln, x + pad, yy, px.body, { color: theme.dim, group: g }); yy += lh(px.body); }
    yy += R(14 * k);
    rows.forEach((row, i) => {
      const r = { x: x + pad, y: yy, w: inner, h: row.h }, kb = { x: r.x + R(10 * k), y: r.y + R(8 * k) + R((lh(px.body) - R(24 * k)) / 2), w: keyW, h: R(24 * k) };
      T(String(i + 1), kb.x + (kb.w - measure(String(i + 1), px.small, "bold")) / 2, kb.y + (kb.h - lh(px.small)) / 2, px.small, { weight: "bold", color: theme.ink, group: g });
      T(row.lab.lines[0], kb.x + kb.w + R(12 * k), r.y + R(8 * k), px.body, { weight: "bold", color: row.op.disabled ? theme.dim : theme.text, group: g });
      if (row.op.cost) T(row.op.cost, r.x + r.w - R(12 * k) - measure(row.op.cost, px.small, "bold"), r.y + R(8 * k) + R((lh(px.body) - lh(px.small)) / 2), px.small, { weight: "bold", color: theme.warn, group: g });
      let ry = r.y + R(8 * k) + lh(px.body) + R(2 * k);
      if (row.rs) for (const ln of row.rs.lines) { T(ln, kb.x + kb.w + R(12 * k), ry, px.small, { color: theme.bad, group: g }); ry += lh(px.small); }
      out.slots.push({ index: i, rect: r, badge: kb, live: !row.op.disabled, disabled: !!row.op.disabled });
      yy += row.h + rowGap;
    });
    yy += R(12 * k) - rowGap;
    T(foot, x + (w - measure(foot, px.small)) / 2, yy, px.small, { color: theme.dim, group: g });
    return out;
  }

  // ---------- screens ----------
  function push(kind, data) {
    const s = Object.assign({ id: S.next++, kind, sel: 0, selShown: 0, openT: 0, deny: null, clipped: false, cancelable: false }, data);
    s.sel = firstLive(s); s.selShown = s.sel;
    S.stack.push(s); S.hover = null; memo.key = "";
    record("open", { id: s.id, kind, count: count(s) });
    emit("open", { id: s.id, kind, count: count(s), title: s.title });
    return s.id;
  }
  const count = (s) => (s.kind === "choice" ? s.options.length : s.slots.length);
  const live = (s, i) => (s.kind === "choice" ? !s.options[i].disabled : !s.slots[i].locked);
  const firstLive = (s) => { for (let i = 0; i < count(s); i++) if (live(s, i)) return i; return 0; };
  function pop(s, reason) {
    const i = S.stack.indexOf(s); if (i < 0) return;
    S.stack.splice(i, 1); S.closedTick = true; S.hover = null; memo.key = "";
    record("close", { id: s.id, kind: s.kind, reason });
    emit("close", { id: s.id, kind: s.kind, reason });
  }
  function pickInfo(s, i) {
    if (s.kind === "choice") { const op = s.options[i]; return { id: s.id, kind: s.kind, index: i, option: op.id, value: op }; }
    const sl = s.slots[i];
    return { id: s.id, kind: s.kind, index: i, card: sl.id, iid: sl.iid, key: sl.key, value: sl.item, target: s.target };
  }
  function tryPick(s, i, how) {
    if (!(i >= 0 && i < count(s))) return false;                     // a key past a short offer does nothing
    if (!live(s, i)) {                                                 // locked card / disabled option: deny, no pick
      s.deny = { index: i, t: DUR.deny }; if (s.kind === "choice") s.sel = i;
      record("deny", { id: s.id, kind: s.kind, index: i, how });
      emit("deny", { id: s.id, kind: s.kind, index: i, how });
      return false;
    }
    const info = pickInfo(s, i);
    pop(s, "pick");
    record("pick", { id: s.id, kind: s.kind, index: i, card: info.card !== undefined ? info.card : null, option: info.option !== undefined ? info.option : null, how });
    emit("pick", Object.assign({ how }, info));
    return true;
  }
  function cancel(s, how) {
    if (!s.cancelable) return false;
    pop(s, "cancel");
    record("cancel", { id: s.id, kind: s.kind, how });
    emit("cancel", { id: s.id, kind: s.kind, how, target: s.target });
    return true;
  }
  function move(s, d) {
    const n = count(s); if (!n) return;
    let i = s.sel;
    for (let t = 0; t < n; t++) { i = (i + d + n) % n; if (s.kind === "choice" || live(s, i)) { s.sel = i; return; } }
  }
  function handle(s, pad) {
    const pr = (a) => !!(pad && typeof pad.pressed === "function" && pad.pressed(a));
    if (pr(ACTIONS.cancel) && cancel(s, "cancel")) return;            // cancel wins over a pick on the same tick
    for (let i = 0; i < SLOTS.length; i++) if (pr(SLOTS[i])) { tryPick(s, i, "slot"); return; }
    for (const a of ACTIONS.prev) if (pr(a)) move(s, -1);
    for (const a of ACTIONS.next) if (pr(a)) move(s, +1);
    if (pr(ACTIONS.confirm)) { if (count(s) === 0) { pop(s, "empty"); record("cancel", { id: s.id, kind: s.kind, how: "empty" }); emit("cancel", { id: s.id, kind: s.kind, how: "empty" }); } else tryPick(s, s.sel, "confirm"); }
  }
  const fixTitle = (t, d) => (typeof t === "string" && t ? t : d);

  const api = {
    VERSION, NAME, events: bus,
    on: (n, fn) => bus.on(n, fn),
    /** Card pick (1-6 cards from offer(), or plain cards). Reports the pick; never calls deck.pick. */
    openCards(cards, op) {
      if (!Array.isArray(cards) || cards.length > 6) bad("bad-cards", "openCards needs an array of 0-6 cards");
      const p = isObj(op) ? op : {};
      return push("cards", { title: fixTitle(p.title, "Pick a card"), slots: cards.map((c) => slotOf(c, p.intent)), cancelable: !!p.cancel });
    },
    /** "HOW DO YOU HIT IT": strikeOffer() items, opened near the target creature (board + view). Always cancelable. */
    openStrike(items, op) {
      if (!Array.isArray(items) || items.length < 1 || items.length > 6) bad("bad-strikes", "openStrike needs 1-6 strike cards");
      const p = isObj(op) ? op : {};
      let target = p.target; if (isObj(target) && target.id !== undefined) target = target.id;
      if (target === undefined && S.board) target = currentTarget();
      const who = p.name || (target != null ? String(target) : "target");
      const intent = p.intent != null ? [].concat(p.intent) : [];
      return push("strike", { title: fixTitle(p.title, "How do you hit it?"), sub: intent.length ? who + " plans: " + intent.join(", ") : "Pick a strike · Esc to back out", target: target === undefined ? null : target, slots: items.map((c) => slotOf(c, intent)), cancelable: true });
    },
    /** General prompt: title, body, 2-6 options { id, label, cost?, disabled?, reason? }. */
    openChoice(op) {
      const p = isObj(op) ? op : {};
      if (!Array.isArray(p.options) || p.options.length < 2 || p.options.length > 6) bad("bad-options", "openChoice needs 2-6 options");
      const options = p.options.map((x, i) => { if (!isObj(x)) bad("bad-option", "an option must be an object"); return { id: x.id !== undefined ? x.id : i, label: String(x.label || x.id || "?"), cost: x.cost ? String(x.cost) : "", disabled: !!x.disabled, reason: x.reason ? String(x.reason) : "" }; });
      return push("choice", { title: fixTitle(p.title, "Choose"), body: p.body ? String(p.body) : "", options, cancelable: !!p.cancel });
    },
    close(id) { const s = id === undefined ? S.stack[S.stack.length - 1] : S.stack.find((x) => x.id === id); if (!s) return false; pop(s, "closed"); return true; },
    busy: () => S.stack.length > 0,
    top: () => { const s = S.stack[S.stack.length - 1]; return s ? { id: s.id, kind: s.kind, sel: s.sel, n: count(s) } : null; },
    /** A pad for the board: all actions read as not pressed while a screen is open, and on the tick one closes. */
    gate(pad) {
      const blocked = () => S.stack.length > 0 || S.closedTick;
      return {
        get tick() { return pad && pad.tick; },
        pressed: (n) => (blocked() ? false : !!(pad && pad.pressed(n))),
        down: (n) => (blocked() ? false : !!(pad && pad.down && pad.down(n))),
        released: (n) => (blocked() ? false : !!(pad && pad.released && pad.released(n))),
        dir: () => (blocked() || !pad || !pad.dir ? { x: 0, y: 0 } : pad.dir()),
      };
    },
    /** One tick: animations from dt, then the top screen reads its actions from pad (Input, or Replay tapes.step()). */
    step(dt, pad) {
      const d = isNum(dt) && dt > 0 ? Math.min(dt, 0.25) : 0;
      S.closedTick = false;
      S.steps++;
      S.time += d;
      for (const s of S.stack) { s.openT = Math.min(DUR.open, s.openT + d); s.selShown += (s.sel - s.selShown) * Math.min(1, d / DUR.sel); if (Math.abs(s.sel - s.selShown) < 0.01) s.selShown = s.sel; if (s.deny) { s.deny.t -= d; if (s.deny.t <= 0) s.deny = null; } }
      for (const m of S.meters) { m.t = Math.min(DUR.meter, m.t + d); m.shown = m.from + (m.value - m.from) * ease(m.t / DUR.meter); if (m.t >= DUR.meter) m.shown = m.value; m.pulse = Math.max(0, m.pulse - d / DUR.meter); }
      const top = S.stack[S.stack.length - 1];
      if (top && pad) handle(top, pad);
      return api;
    },
    /** Pointer position (canvas pixels) for hover looks. Visual only: never selects, never recorded. */
    pointer(x, y) {
      const s = S.stack[S.stack.length - 1]; if (!s) { S.hover = null; return null; }
      const i = api.slotAt(x, y);
      const h = i === null ? null : { id: s.id, index: i };
      if (JSON.stringify(h) !== JSON.stringify(S.hover)) { S.hover = h; if (h) emit("hover", { id: s.id, kind: s.kind, index: i }); }
      return i;
    },
    /** Which slot (0-5) of the top screen is under canvas point (x, y), or null. */
    slotAt(x, y) {
      const s = S.stack[S.stack.length - 1]; if (!s) return null;
      const P = plan(S.W, S.H), sp = P.screens.find((q) => q.id === s.id); if (!sp) return null;
      for (const sl of sp.slots) { const r = sl.rect; if (x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h) return sl.index; }
      return null;
    },
    /** Hook Input: a click on slot N presses action cms-N (the same action as key N), so Replay records clicks. */
    bind(input, op) {
      const p = isObj(op) ? op : {}, cv = p.canvas || null;
      const ratio = () => (cv && cv.clientWidth > 0 ? { x: cv.width / cv.clientWidth, y: cv.height / cv.clientHeight } : { x: 1, y: 1 });
      SLOTS.forEach((a, i) => input.hit(a, (x, y) => { const r = ratio(); return S.stack.length > 0 && api.slotAt(x * r.x, y * r.y) === i; }));
      if (cv && typeof cv.addEventListener === "function") {
        cv.addEventListener("pointermove", (e) => { const r = ratio(); api.pointer(e.offsetX * r.x, e.offsetY * r.y); });
        // Audit A2: Input v1 empties its queue on "contextmenu". Chrome on Linux/macOS fires it right after a right-button
        // pointerdown, before the next frame, so the Mouse2 press was lost and right-click never cancelled. Put back one
        // Mouse2 edge, through Input (so Replay records it), only if no step has seen that press yet (Windows sends
        // contextmenu after mouseup, when the press was already handled: no second cancel).
        let rightAt = -1;
        cv.addEventListener("pointerdown", (e) => { if (e && e.button === 2) rightAt = S.steps; });
        cv.addEventListener("contextmenu", () => {
          if (rightAt === S.steps && typeof input.feed === "function") { input.feed({ type: "keydown", code: "Mouse2" }); input.feed({ type: "keyup", code: "Mouse2" }); }
          rightAt = -1;
        });
      }
      return api;
    },
    // ---------- meters ----------
    meter(id, op) {
      const p = isObj(op) ? op : {};
      const style = ["pips", "bar", "scale", "dial"].includes(p.style) ? p.style : bad("bad-meter", "meter style must be pips, bar, scale or dial");
      if (!isNum(p.max) || p.max <= 0) bad("bad-meter", "meter max must be a number above 0");
      const value = isNum(p.value) ? p.value : 0;
      const m = { id: String(id), style, label: p.label ? String(p.label) : String(id), anchor: p.anchor || ({ pips: "bottom-left", bar: "top-center", scale: "bottom-right", dial: "bottom-center" })[style], max: p.max, value, shown: value, from: value, t: DUR.meter, pulse: 0, color: p.color || null, format: typeof p.format === "function" ? p.format : null };
      const i = S.meters.findIndex((x) => x.id === m.id);
      if (i >= 0) S.meters[i] = m; else S.meters.push(m);
      memo.key = "";
      return api;
    },
    setMeter(id, value, max) {
      const m = S.meters.find((x) => x.id === String(id));
      if (!m || !isNum(value)) return false;
      if (isNum(max) && max > 0) m.max = max;
      if (value === m.value) return true;
      m.from = m.shown;                  // carry on from what is on screen: no jump when it changes mid-animation
      m.pulse = 1; m.dir = value > m.value ? 1 : -1;
      m.value = value; m.t = 0;
      return true;
    },
    removeMeter(id) { const i = S.meters.findIndex((x) => x.id === String(id)); if (i < 0) return false; S.meters.splice(i, 1); memo.key = ""; return true; },
    meters: () => S.meters.map((m) => ({ id: m.id, style: m.style, value: m.value, max: m.max, shown: m.shown })),
    // ---------- markers ----------
    /** markers({ board, target, intents: { id: { label, icon } } | [{ id, label, icon }], highlights: [{ tx, ty, color }] }) */
    markers(op) {
      const p = isObj(op) ? op : {};
      if (p.board !== undefined) S.board = p.board && typeof p.board.creatures === "function" ? p.board : null;
      if (p.target !== undefined) S.markerTarget = p.target === null ? null : p.target;
      if (p.intents !== undefined) { S.intents = new Map(); const list = Array.isArray(p.intents) ? p.intents : Object.keys(p.intents || {}).map((k) => Object.assign({ id: isNaN(+k) ? k : +k }, p.intents[k])); for (const it of list) if (isObj(it)) S.intents.set(it.id, { label: it.label || "", icon: it.icon || null, color: it.color || null }); }
      if (p.highlights !== undefined) S.highlights = (p.highlights || []).filter((h) => isObj(h) && isNum(h.tx) && isNum(h.ty)).map((h) => ({ tx: h.tx, ty: h.ty, color: h.color || null }));
      memo.key = "";
      return api;
    },
    setIntent(id, it) { if (it === null) S.intents.delete(id); else S.intents.set(id, { label: (it && it.label) || "", icon: (it && it.icon) || null, color: (it && it.color) || null }); memo.key = ""; return api; },
    // ---------- look ----------
    style(s) { if (isObj(s)) { for (const k of Object.keys(s)) if (k in theme || k === "frame") { if (isObj(theme[k]) && isObj(s[k])) Object.assign(theme[k], s[k]); else theme[k] = s[k]; } styleVer++; memo.key = ""; } return Object.assign({}, theme); },
    resize(w, h) { if (isNum(w) && isNum(h) && w > 0 && h > 0) { S.W = w; S.H = h; } return api; },
    /** Every rectangle and text line drawn at this size (the same plan draw() paints). */
    layout(size) {
      const z = isObj(size) ? size : {};
      if (isNum(z.width) && isNum(z.height)) { S.W = z.width; S.H = z.height; }
      if (z.view !== undefined) S.view = z.view;
      const P = plan(S.W, S.H);
      return JSON.parse(JSON.stringify({ width: P.W, height: P.H, k: P.k, px: P.px, reserved: P.reserved, region: P.region, meters: P.meters.map((m) => ({ id: m.id, style: m.style, rect: m.rect })), markers: P.markers.map((m) => ({ kind: m.kind, id: m.id, tx: m.tx, ty: m.ty, rect: m.rect, anchor: m.anchor, cx: m.cx, cy: m.cy })), screens: P.screens.map((s) => ({ id: s.id, kind: s.kind, panel: s.panel, side: s.side, target: s.target, targetRect: s.targetRect, clearOf: s.clearOf, slots: s.slots.map((q) => ({ index: q.index, rect: q.rect, live: q.live })) })), texts: P.texts }));
    },
    /** Draw: board markers, a veil under an open screen, meters, then the screens (call after board.draw, before hud.draw). */
    draw(ctx, op) {
      if (!ctx) return api;
      const p = isObj(op) ? op : {};
      measureCtx = ctx;
      const W = isNum(p.width) ? p.width : ctx.canvas && ctx.canvas.width > 0 ? ctx.canvas.width : S.W;
      const H = isNum(p.height) ? p.height : ctx.canvas && ctx.canvas.height > 0 ? ctx.canvas.height : S.H;
      S.W = W; S.H = H; if (p.view !== undefined) S.view = p.view;
      const P = plan(W, H);
      ctx.save();
      if (typeof ctx.setTransform === "function") ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1; ctx.textBaseline = "top"; ctx.textAlign = "left";
      paintMarkers(ctx, P);
      const top = S.stack[S.stack.length - 1], topPlan = top && P.screens.find((q) => q.id === top.id);
      if (topPlan) { ctx.fillStyle = topPlan.veil; ctx.globalAlpha = ease(top.openT / DUR.open); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      paintMeters(ctx, P);
      for (const sp of P.screens) paintScreen(ctx, P, sp, S.stack.find((s) => s.id === sp.id));
      ctx.restore();
      return api;
    },
    state() {
      return {
        stack: S.stack.map((s) => ({ id: s.id, kind: s.kind, n: count(s), sel: s.sel })),
        log: S.log.map((e) => Object.assign({}, e)),
        meters: S.meters.map((m) => ({ id: m.id, value: m.value, max: m.max, shown: m.shown })),
        target: S.board ? currentTarget() : null, intents: [...S.intents].map(([id, it]) => ({ id, label: it.label })),
      };
    },
    problems: () => problems.map((p) => Object.assign({}, p)),
  };

  // ---------- paint ----------
  function rr(ctx, r, rad) {
    const x = r.x, y = r.y, w = r.w, h = r.h, q = Math.max(0, Math.min(rad, w / 2, h / 2));
    ctx.beginPath(); ctx.moveTo(x + q, y); ctx.lineTo(x + w - q, y); ctx.arcTo(x + w, y, x + w, y + q, q); ctx.lineTo(x + w, y + h - q); ctx.arcTo(x + w, y + h, x + w - q, y + h, q);
    ctx.lineTo(x + q, y + h); ctx.arcTo(x, y + h, x, y + h - q, q); ctx.lineTo(x, y + q); ctx.arcTo(x, y, x + q, y, q); ctx.closePath();
  }
  function text(ctx, t, color) { ctx.font = fontOf(t.px, t.weight); ctx.fillStyle = color || t.color; ctx.fillText(t.text, t.x, t.y); }
  function paintTexts(ctx, P, group, alpha) { ctx.globalAlpha = alpha; for (const t of P.texts) if (t.group === group) text(ctx, t); ctx.globalAlpha = 1; }
  function paintMarkers(ctx, P) {
    const k = P.k, pulse = 0.65 + 0.35 * Math.sin(S.time * 6);
    for (const mk of P.markers) {
      if (mk.kind === "tile") { ctx.fillStyle = mk.color; ctx.fillRect(mk.rect.x, mk.rect.y, mk.rect.w, mk.rect.h); }
      else if (mk.kind === "target") {
        const r = mk.rect, L = Math.max(6, R(r.w * 0.3));
        ctx.strokeStyle = theme.target; ctx.lineWidth = Math.max(2, R(3 * k)); ctx.globalAlpha = pulse; ctx.beginPath();
        for (const [cx, cy, sx, sy] of [[r.x, r.y, 1, 1], [r.x + r.w, r.y, -1, 1], [r.x, r.y + r.h, 1, -1], [r.x + r.w, r.y + r.h, -1, -1]]) { ctx.moveTo(cx + sx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * L); }
        ctx.stroke(); ctx.globalAlpha = 1;
      } else if (mk.kind === "intent") {
        ctx.fillStyle = "rgba(10,13,20,0.88)"; rr(ctx, mk.rect, R(mk.rect.h / 2)); ctx.fill();
        ctx.strokeStyle = mk.color; ctx.lineWidth = Math.max(1, R(2 * k)); ctx.stroke();
        // anchor tick toward the creature
        ctx.beginPath(); ctx.moveTo(mk.anchor.x, mk.rect.y + mk.rect.h); ctx.lineTo(mk.anchor.x, Math.max(mk.rect.y + mk.rect.h, mk.anchor.y)); ctx.stroke();
        const b = mk.iconBox;
        if (!(art && mk.icon && art(ctx, mk.icon, b, 1))) { ctx.fillStyle = mk.color; ctx.beginPath(); ctx.moveTo(b.x + b.w / 2, b.y); ctx.lineTo(b.x + b.w, b.y + b.h / 2); ctx.lineTo(b.x + b.w / 2, b.y + b.h); ctx.lineTo(b.x, b.y + b.h / 2); ctx.closePath(); ctx.fill(); }
      }
    }
    paintTexts(ctx, P, "marker", 1);
  }
  function paintMeters(ctx, P) {
    const k = P.k;
    for (const mm of P.meters) {
      const m = S.meters.find((x) => x.id === mm.id); if (!m) continue;
      const r = mm.rect, pad = mm.pad, col = m.color || theme.meterFill;
      ctx.fillStyle = "rgba(12,15,22,0.82)"; rr(ctx, r, R(10 * k)); ctx.fill();
      ctx.strokeStyle = m.pulse > 0 ? (m.dir > 0 ? theme.good : theme.bad) : theme.edge; ctx.lineWidth = Math.max(1, R((1 + m.pulse * 2) * k)); ctx.stroke();
      const frac = clamp(m.shown / m.max, 0, 1), gy = r.y + pad + Math.max(lh(P.px.label), lh(P.px.number)) + R(6 * k);
      if (mm.style === "pips") {
        const { n, d, sp } = mm.g, full = m.shown;
        for (let i = 0; i < n; i++) {
          const cx = r.x + pad + i * (d + sp) + d / 2, cy = gy + d / 2, f = clamp(full - i, 0, 1);
          ctx.fillStyle = theme.meterEmpty; ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, Math.PI * 2); ctx.fill();
          if (f > 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, (d / 2) * (0.35 + 0.65 * f), 0, Math.PI * 2); ctx.fill(); }
        }
      } else if (mm.style === "bar") {
        const b = { x: r.x + pad, y: gy, w: r.w - 2 * pad, h: mm.g.bh };
        ctx.fillStyle = theme.meterBack; rr(ctx, b, b.h / 2); ctx.fill();
        if (frac > 0) { ctx.fillStyle = col; rr(ctx, { x: b.x, y: b.y, w: Math.max(b.h, b.w * frac), h: b.h }, b.h / 2); ctx.fill(); }
      } else if (mm.style === "scale") {
        const rad = mm.g.r, cx = r.x + r.w / 2, cy = gy + rad, over = m.shown > m.max;
        ctx.lineWidth = Math.max(3, R(8 * k)); ctx.lineCap = "round";
        ctx.strokeStyle = theme.meterBack; ctx.beginPath(); ctx.arc(cx, cy, rad - ctx.lineWidth, Math.PI, 2 * Math.PI); ctx.stroke();
        ctx.strokeStyle = over ? theme.meterOver : col; ctx.beginPath(); ctx.arc(cx, cy, rad - ctx.lineWidth, Math.PI, Math.PI + Math.PI * frac); ctx.stroke();
        const a = Math.PI + Math.PI * clamp(m.shown / m.max, 0, 1.12);
        ctx.strokeStyle = theme.text; ctx.lineWidth = Math.max(2, R(3 * k)); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (rad - R(4 * k)), cy + Math.sin(a) * (rad - R(4 * k))); ctx.stroke();
        ctx.fillStyle = theme.text; ctx.beginPath(); ctx.arc(cx, cy, Math.max(3, R(5 * k)), 0, Math.PI * 2); ctx.fill(); ctx.lineCap = "butt";
      } else {
        const rad = mm.g.r, cx = r.x + pad + rad, cy = r.y + r.h / 2;
        ctx.fillStyle = theme.meterBack; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
        if (frac > 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, rad - R(3 * k), -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * frac); ctx.closePath(); ctx.fill(); }
        ctx.strokeStyle = theme.edge; ctx.lineWidth = Math.max(1, R(2 * k)); ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      }
    }
    paintTexts(ctx, P, "meter", 1);
  }
  function lockIcon(ctx, x, y, s, color) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = Math.max(2, s / 7);
    ctx.beginPath(); ctx.arc(x + s / 2, y + s * 0.42, s * 0.26, Math.PI, 2 * Math.PI); ctx.stroke();
    rr(ctx, { x: x + s * 0.16, y: y + s * 0.42, w: s * 0.68, h: s * 0.5 }, s * 0.08); ctx.fill();
  }
  function paintScreen(ctx, P, sp, s) {
    if (!s) return;
    const k = P.k, isTop = s === S.stack[S.stack.length - 1], a = isTop ? ease(s.openT / DUR.open) : 0.55, lift = R((1 - a) * 16 * k);
    ctx.save();
    if (lift && typeof ctx.translate === "function") ctx.translate(0, lift);
    ctx.globalAlpha = a;
    if (s.kind !== "cards") { ctx.fillStyle = theme.shadow; rr(ctx, { x: sp.panel.x + 4, y: sp.panel.y + 6, w: sp.panel.w, h: sp.panel.h }, theme.radius); ctx.fill(); ctx.fillStyle = theme.panel; rr(ctx, sp.panel, theme.radius); ctx.fill(); ctx.strokeStyle = theme.edge; ctx.lineWidth = Math.max(1, R(k)); ctx.stroke(); }
    if (s.kind === "strike" && sp.targetRect && isTop) {     // a thin leader from the panel to the target
      const t = sp.targetRect, px0 = clamp(t.x + t.w / 2, sp.panel.x + 8, sp.panel.x + sp.panel.w - 8);
      const py0 = sp.side === "below" ? sp.panel.y : sp.side === "above" ? sp.panel.y + sp.panel.h : clamp(t.y + t.h / 2, sp.panel.y, sp.panel.y + sp.panel.h);
      ctx.strokeStyle = theme.target; ctx.lineWidth = Math.max(1, R(2 * k)); ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(t.x + t.w / 2, sp.side === "below" ? t.y + t.h : sp.side === "above" ? t.y : t.y + t.h / 2); ctx.stroke();
    }
    for (const sl of sp.slots) {
      const r = sl.rect, sel = isTop && s.sel === sl.index, hov = isTop && S.hover && S.hover.index === sl.index, denied = s.deny && s.deny.index === sl.index;
      const lifted = sel && s.kind !== "choice" ? R(-8 * k) : 0, box = { x: r.x, y: r.y + lifted, w: r.w, h: r.h };
      if (s.kind === "choice") {
        ctx.fillStyle = sel ? theme.panel2 : "rgba(255,255,255,0.03)"; rr(ctx, box, R(8 * k)); ctx.fill();
        ctx.strokeStyle = denied ? theme.bad : sel ? theme.accent : hov ? theme.dim : theme.edge; ctx.lineWidth = Math.max(1, R((sel || denied ? 2 : 1) * k)); ctx.stroke();
        const b = sl.badge; ctx.fillStyle = sl.disabled ? theme.meterEmpty : theme.accent; rr(ctx, b, R(6 * k)); ctx.fill();
        continue;
      }
      const slot = s.slots[sl.index], fam = theme.family[slot.family] || theme.accent;
      ctx.fillStyle = theme.shadow; rr(ctx, { x: box.x + 3, y: box.y + 6, w: box.w, h: box.h }, theme.radius); ctx.fill();
      if (!(typeof theme.frame === "function" && theme.frame(ctx, slot.card, box, { selected: sel, hover: hov, locked: slot.locked }))) {
        ctx.fillStyle = theme.panel; rr(ctx, box, theme.radius); ctx.fill();
        ctx.fillStyle = fam; rr(ctx, { x: box.x, y: box.y, w: box.w, h: R(6 * k) }, R(3 * k)); ctx.fill();
      }
      ctx.strokeStyle = denied ? theme.bad : sel ? theme.accent : hov ? theme.text : theme.edge; ctx.lineWidth = Math.max(1, R((sel || denied ? 3 : hov ? 2 : 1) * k)); rr(ctx, box, theme.radius); ctx.stroke();
      const b = sl.badge; ctx.fillStyle = slot.locked ? theme.locked : fam; ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.y + lifted + b.h / 2, b.w / 2, 0, Math.PI * 2); ctx.fill();
      if (sl.art) {
        const ab = { x: sl.art.x, y: sl.art.y + lifted, w: sl.art.w, h: sl.art.h };
        ctx.fillStyle = theme.ink; rr(ctx, ab, R(8 * k)); ctx.fill();
        if (!(art && slot.art && art(ctx, slot.art, { x: ab.x + 4, y: ab.y + 4, w: ab.w - 8, h: ab.h - 8 }, a))) { ctx.strokeStyle = theme.edge; ctx.lineWidth = 1; ctx.setLineDash && ctx.setLineDash([4, 4]); rr(ctx, ab, R(8 * k)); ctx.stroke(); ctx.setLineDash && ctx.setLineDash([]); }
        ctx.globalAlpha = a;
      }
      for (const pl of sl.pills) { const q = { x: pl.rect.x, y: pl.rect.y + lifted, w: pl.rect.w, h: pl.rect.h }; ctx.fillStyle = pl.kind === "hit" ? theme.good : pl.kind === "locked" ? theme.locked : "rgba(255,255,255,0.08)"; rr(ctx, q, Math.min(q.h / 2, 12 * P.k)); ctx.fill(); }
      if (lifted && typeof ctx.translate === "function") { ctx.save(); ctx.translate(0, lifted); paintSlotTexts(ctx, P, s, sl, a); ctx.restore(); } else paintSlotTexts(ctx, P, s, sl, a);
      if (slot.locked) { ctx.fillStyle = theme.lockedTint; rr(ctx, box, theme.radius); ctx.fill(); const ls = R(40 * k); lockIcon(ctx, box.x + box.w / 2 - ls / 2, (sl.art ? sl.art.y + lifted + sl.art.h / 2 : box.y + box.h / 2) - ls / 2, ls, theme.locked); }
    }
    if (s.kind === "choice") paintTexts(ctx, P, "screen" + s.id, a);
    else for (const t of P.texts) if (t.group === "screen" + s.id && !sp.slots.some((q) => inside(t, q.rect))) { ctx.globalAlpha = a; text(ctx, t); }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  const inside = (t, r) => t.x >= r.x && t.y >= r.y && t.x < r.x + r.w && t.y < r.y + r.h;
  function paintSlotTexts(ctx, P, s, sl, a) { ctx.globalAlpha = a; for (const t of P.texts) if (t.group === "screen" + s.id && inside(t, sl.rect)) text(ctx, t); ctx.globalAlpha = 1; }

  return api;
}

export default { createScreens, spriteArt, overlaps, VERSION, NAME, BASE, MIN_TEXT, ACTIONS, CONTROLS, THEME };
