// Overthink Survivors (was Autistic Survivors) - Milestone 1, slice 3.1: POLISH on slice 3 CHOICES (PROPOSED, not DONE). Browser host: SplazeLoop (block 1) runs fixed 60 Hz
// logic, Input (block 5) + Replay v1 feed the slice (slice-game.js), and this file paints the meat locker.
// GAME-SIDE GLUE: the art (BIG chopping blocks, carcasses, SAFE + LOOT tiles, the Butcher, his hooded shadow, the Sausage Link, the blind mice),
// painted-style card art, the threads panel, lighting, banners, the end card.
// Slice 3.1 polish (all VISUAL ONLY: it reads the game's hud/state and never writes it, so turn timing and replays are unchanged):
//   title screen, card frames + flavor captions, card deal/flip + hover lift, hit flash, shake, damage numbers, wind-up poses,
//   freeze beat (desaturate pulse + FROZEN), gem sparkles, a breathing / flickering shadow, a weighted end card, lamp + rim + floor mist.
// No unseeded random: ambient motion is sin() of the tick or a fixed hash, no audio (HELD), no mesh / rig / image-to-3D.
import { createLoop } from "./lib/splazeloop.js";
import { createInput } from "./lib/input-system.js";
import { createReplay } from "./lib/replay-system.js";
import { makeSliceGame, carcassTiles, NUMBERS, SLICE_CONTROLS, NAMES, MICE, PICK_FLAVOR, PICKS } from "./slice-game.js";
import { createScreens } from "./lib/choice-meter-screens.js";

const canvas = document.getElementById("game");
const statusEl = document.getElementById("status");
const ctx = canvas.getContext("2d");
const DT = 1 / 60;
const errors = [];
const noteError = (where, err) => { errors.push({ where, message: err && err.message ? err.message : String(err) }); statusEl.textContent = "error: " + errors[errors.length - 1].message; };
window.addEventListener("error", (e) => noteError("window", e.error || e.message));
window.addEventListener("unhandledrejection", (e) => noteError("promise", e.reason));
const params = new URLSearchParams((location.hash || "").replace(/^#/, ""));
const SHOT = params.get("shot");            // free | turn | title
const PROBE = params.has("probe");
const LIVE = params.has("live");          // live-loop self-test: real KeyboardEvents on window, the real SplazeLoop
const FONT = "'Segoe UI', 'DejaVu Sans', system-ui, sans-serif";
let titleOn = SHOT === "title" || (!SHOT && !PROBE && !LIVE);   // the title screen shows first in normal play

// ------------------------------------------------------------------ size: the canvas matches the window (crisp at 1080p)
let W = 1280, H = 720, K = 1;
function fit() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = Math.max(640, Math.round(window.innerWidth * dpr)); H = Math.max(360, Math.round(window.innerHeight * dpr));
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  K = Math.min(W / 1280, H / 720);
}
fit();
window.addEventListener("resize", fit);

// ------------------------------------------------------------------ intent icons for Screens markers (Screens' own art hook)
function iconArt(c, icon, b, alpha) {
  const x = b.x, y = b.y, w = b.w, h = b.h;
  c.save(); c.globalAlpha *= alpha == null ? 1 : alpha; c.strokeStyle = "#fff4e6"; c.fillStyle = "#fff4e6"; c.lineWidth = Math.max(1.5, w / 9); c.lineCap = "round";
  if (icon === "whip") { c.beginPath(); c.moveTo(x + w * 0.1, y + h * 0.8); c.bezierCurveTo(x + w * 0.5, y + h * 0.1, x + w * 0.6, y + h * 1.0, x + w * 0.95, y + h * 0.2); c.stroke(); }
  else if (icon === "coil") { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 4, r = (i / 40) * w * 0.45; const px = x + w / 2 + Math.cos(a) * r, py = y + h / 2 + Math.sin(a) * r; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
  else if (icon === "feet") { for (const [fx, fy] of [[0.32, 0.62], [0.66, 0.36]]) { c.beginPath(); c.ellipse(x + w * fx, y + h * fy, w * 0.14, h * 0.2, -0.4, 0, Math.PI * 2); c.fill(); } }
  else if (icon === "trail") { for (const [fx, fy] of [[0.18, 0.7], [0.48, 0.5], [0.78, 0.3]]) { c.beginPath(); c.arc(x + w * fx, y + h * fy, w * 0.1, 0, Math.PI * 2); c.fill(); } }
  else if (icon === "tooth") { c.beginPath(); c.moveTo(x + w * 0.2, y + h * 0.15); c.lineTo(x + w * 0.8, y + h * 0.15); c.lineTo(x + w * 0.62, y + h * 0.9); c.lineTo(x + w * 0.5, y + h * 0.55); c.lineTo(x + w * 0.38, y + h * 0.9); c.closePath(); c.fill(); }
  else if (icon === "nose") { c.beginPath(); c.ellipse(x + w * 0.5, y + h * 0.55, w * 0.22, h * 0.17, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.moveTo(x + w * 0.2, y + h * 0.3); c.lineTo(x + w * 0.05, y + h * 0.2); c.moveTo(x + w * 0.8, y + h * 0.3); c.lineTo(x + w * 0.95, y + h * 0.2); c.stroke(); }
  else if (typeof icon === "string" && icon.startsWith("pick:") && PICK_FLAVOR[icon.slice(5)]) { c.restore(); return paintPick(c, icon.slice(5), b, alpha); }
  else if (CARD_ART[icon]) { c.restore(); return paintCard(c, icon, b, alpha); }
  else { c.restore(); return false; }
  c.restore(); return true;
}
// ---- painted-style card art (Canvas 2D: a lit backdrop, a soft glow and a glyph). Simple drawn art, no image files. ----
const CARD_ART = { lungs: ["#3d6f8f", "#9fd8ff"], blade: ["#7a2b2b", "#ff9a7a"], shield: ["#3c5a44", "#a8f0c0"], candle: ["#5a4a2a", "#ffd98a"], teeth: ["#6b2f3a", "#ffd1d9"],
  gem: ["#2f4f7a", "#8fd8ff"], heart: ["#7a2236", "#ff8fa8"], hood: ["#1b1d2a", "#8a8fb8"], bone: ["#5a4a3a", "#f3e6cf"], hook: ["#3a4450", "#cfe2f2"],
  stone: ["#3f4a52", "#d6e4ee"], jar: ["#3f5a3a", "#c8f0a8"], apron: ["#4a3a2a", "#f0d6b8"], hammer: ["#4a4038", "#e8cfa8"], fist: ["#6a3a2a", "#ffc49a"],
  oil: ["#5a4a1a", "#ffe28a"], salts: ["#3a4a6a", "#d0e0ff"], twine: ["#5a4a2a", "#f0d8a0"], lantern: ["#4a3a1a", "#ffd070"], saw: ["#3a3f48", "#e0e8f0"],
  salt: ["#4a4a52", "#ffffff"], spiral: ["#4a2a5a", "#e0b0ff"], feet: ["#3a3a3a", "#e8dcc8"], crate: ["#4a3a28", "#e0c090"], eye: ["#2a2a3a", "#fff0b0"],
  coin: ["#5a4a1a", "#ffd76a"], knife: ["#2a2f3a", "#e8f0ff"] };
function paintCard(c, key, b, alpha) {
  const [dark, light] = CARD_ART[key], x = b.x, y = b.y, w = b.w, h = b.h, m = Math.min(w, h);
  c.save(); c.globalAlpha *= alpha == null ? 1 : alpha;
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  const bg = c.createRadialGradient(x + w * 0.5, y + h * 0.42, m * 0.05, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.75);
  bg.addColorStop(0, light); bg.addColorStop(0.35, dark); bg.addColorStop(1, "#0b0a0d");
  c.globalAlpha *= 0.95; c.fillStyle = bg; c.fillRect(x, y, w, h);
  for (let i = 0; i < 7; i++) { c.fillStyle = "rgba(255,255,255," + (0.025 + 0.01 * (i % 3)) + ")"; c.beginPath(); c.ellipse(x + w * (0.1 + 0.13 * i), y + h * (0.2 + 0.09 * ((i * 5) % 7)), m * 0.22, m * 0.06, 0.6, 0, 7); c.fill(); }   // brush strokes
  const cx = x + w / 2, cy = y + h / 2, r = m * 0.34;
  c.strokeStyle = "rgba(255,248,236,0.92)"; c.fillStyle = "rgba(255,248,236,0.92)"; c.lineWidth = Math.max(2, m * 0.06); c.lineCap = "round"; c.lineJoin = "round";
  c.shadowColor = light; c.shadowBlur = m * 0.25;
  const P = (pts, close) => { c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(cx + px * r, cy + py * r) : c.moveTo(cx + px * r, cy + py * r))); if (close) c.closePath(); };
  switch (key) {
    case "lungs": c.beginPath(); c.ellipse(cx - r * 0.45, cy + r * 0.1, r * 0.38, r * 0.7, 0.15, 0, 7); c.ellipse(cx + r * 0.45, cy + r * 0.1, r * 0.38, r * 0.7, -0.15, 0, 7); c.fill(); P([[0, -1], [0, -0.3]]); c.stroke(); break;
    case "blade": case "knife": P([[-0.9, 0.9], [0.6, -0.6], [0.95, -0.95], [0.7, -0.3], [-0.6, 0.95]], true); c.fill(); break;
    case "shield": P([[0, -1], [0.8, -0.6], [0.7, 0.3], [0, 1], [-0.7, 0.3], [-0.8, -0.6]], true); c.fill(); break;
    case "candle": c.fillRect(cx - r * 0.25, cy - r * 0.2, r * 0.5, r * 1.1); c.beginPath(); c.ellipse(cx, cy - r * 0.55, r * 0.18, r * 0.32, 0, 0, 7); c.fill(); break;
    case "teeth": for (let i = -2; i <= 2; i++) { P([[i * 0.36 - 0.17, -0.4], [i * 0.36 + 0.17, -0.4], [i * 0.36, 0.5]], true); c.fill(); } break;
    case "gem": case "salts": P([[-0.7, -0.3], [-0.35, -0.75], [0.35, -0.75], [0.7, -0.3], [0, 0.9]], true); c.fill(); break;
    case "heart": c.beginPath(); c.moveTo(cx, cy + r * 0.9); c.bezierCurveTo(cx - r * 1.4, cy - r * 0.1, cx - r * 0.6, cy - r * 1.1, cx, cy - r * 0.4); c.bezierCurveTo(cx + r * 0.6, cy - r * 1.1, cx + r * 1.4, cy - r * 0.1, cx, cy + r * 0.9); c.fill(); break;
    case "hood": c.beginPath(); c.moveTo(cx - r * 0.8, cy + r); c.quadraticCurveTo(cx - r * 0.9, cy - r * 1.1, cx, cy - r); c.quadraticCurveTo(cx + r * 0.9, cy - r * 1.1, cx + r * 0.8, cy + r); c.closePath(); c.fill(); c.shadowBlur = 0; c.fillStyle = "#0b0a0d"; c.beginPath(); c.ellipse(cx, cy - r * 0.2, r * 0.38, r * 0.48, 0, 0, 7); c.fill(); c.fillStyle = light; c.fillRect(cx - r * 0.2, cy - r * 0.25, r * 0.1, r * 0.08); c.fillRect(cx + r * 0.1, cy - r * 0.25, r * 0.1, r * 0.08); break;
    case "bone": P([[-0.7, 0.7], [0.7, -0.7]]); c.lineWidth = m * 0.14; c.stroke(); for (const [a, bb] of [[-0.75, 0.75], [0.75, -0.75]]) { c.beginPath(); c.arc(cx + a * r - r * 0.15, cy + bb * r, r * 0.2, 0, 7); c.arc(cx + a * r + r * 0.15, cy + bb * r, r * 0.2, 0, 7); c.fill(); } break;
    case "hook": c.beginPath(); c.moveTo(cx, cy - r); c.lineTo(cx, cy + r * 0.2); c.arc(cx - r * 0.35, cy + r * 0.2, r * 0.35, 0, Math.PI * 0.9); c.stroke(); break;
    case "stone": c.beginPath(); c.ellipse(cx, cy, r, r * 0.45, -0.3, 0, 7); c.fill(); break;
    case "jar": c.fillRect(cx - r * 0.55, cy - r * 0.4, r * 1.1, r * 1.3); c.fillRect(cx - r * 0.4, cy - r * 0.75, r * 0.8, r * 0.3); break;
    case "apron": P([[-0.4, -0.9], [0.4, -0.9], [0.4, -0.4], [0.8, -0.2], [0.65, 0.95], [-0.65, 0.95], [-0.8, -0.2], [-0.4, -0.4]], true); c.fill(); break;
    case "hammer": c.fillRect(cx - r * 0.8, cy - r * 0.8, r * 1.6, r * 0.6); c.fillRect(cx - r * 0.12, cy - r * 0.3, r * 0.24, r * 1.3); break;
    case "fist": c.beginPath(); c.arc(cx, cy, r * 0.75, 0, 7); c.fill(); c.shadowBlur = 0; c.strokeStyle = dark; for (let i = -1; i <= 1; i++) { P([[i * 0.3, -0.7], [i * 0.3, -0.1]]); c.stroke(); } break;
    case "oil": c.beginPath(); c.moveTo(cx, cy - r); c.bezierCurveTo(cx + r * 0.9, cy, cx + r * 0.6, cy + r, cx, cy + r); c.bezierCurveTo(cx - r * 0.6, cy + r, cx - r * 0.9, cy, cx, cy - r); c.fill(); break;
    case "twine": for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(cx, cy, r * (0.9 - i * 0.25), r * (0.55 - i * 0.12), 0.3 * i, 0, 7); c.stroke(); } break;
    case "lantern": c.fillRect(cx - r * 0.45, cy - r * 0.5, r * 0.9, r * 1.2); c.beginPath(); c.arc(cx, cy - r * 0.6, r * 0.35, Math.PI, 0); c.stroke(); break;
    case "saw": P([[-0.9, -0.2], [0.9, -0.2], [0.9, 0.2]]); c.stroke(); for (let i = 0; i < 8; i++) { P([[-0.9 + i * 0.22, 0.2], [-0.79 + i * 0.22, 0.45], [-0.68 + i * 0.22, 0.2]], true); c.fill(); } break;
    case "salt": for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(cx + Math.cos(i * 2.4) * r * 0.7 * ((i % 3) / 3 + 0.3), cy + Math.sin(i * 2.4) * r * 0.7 * ((i % 3) / 3 + 0.3), r * 0.1, 0, 7); c.fill(); } break;
    case "spiral": c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 5, rr2 = (i / 60) * r; i ? c.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2) : c.moveTo(cx, cy); } c.stroke(); break;
    case "feet": for (const [fx, fy] of [[-0.35, 0.3], [0.35, -0.3]]) { c.beginPath(); c.ellipse(cx + fx * r, cy + fy * r, r * 0.28, r * 0.45, -0.3, 0, 7); c.fill(); } break;
    case "crate": c.strokeRect(cx - r * 0.8, cy - r * 0.7, r * 1.6, r * 1.4); P([[-0.8, -0.7], [0.8, 0.7]]); c.stroke(); break;
    case "eye": c.beginPath(); c.ellipse(cx, cy, r, r * 0.5, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(cx, cy, r * 0.28, 0, 7); c.fill(); break;
    case "coin": c.beginPath(); c.arc(cx, cy, r * 0.8, 0, 7); c.fill(); c.shadowBlur = 0; c.strokeStyle = dark; c.beginPath(); c.arc(cx, cy, r * 0.55, 0, 7); c.stroke(); break;
  }
  c.restore(); return true;
}
// a pick card's art: the painted glyph, then its one-line flavor (dark nursery-rhyme voice) as an italic caption over the bottom of the art
function wrapText(c, str, maxW, maxLines) {
  const out = []; let ln = "";
  for (const wd of String(str).split(" ")) { const t = ln ? ln + " " + wd : wd; if (c.measureText(t).width > maxW && ln) { out.push(ln); ln = wd; } else ln = t; }
  if (ln) out.push(ln);
  if (out.length > maxLines) { out.length = maxLines; out[maxLines - 1] = out[maxLines - 1].replace(/\s*\S*$/, "") + "\u2026"; }
  return out;
}
function paintPick(c, id, b, alpha) {
  const f = PICK_FLAVOR[id];
  paintCard(c, CARD_ART[f.art] ? f.art : "knife", b, alpha);
  if (!f.flavor) return true;
  c.save(); c.globalAlpha *= alpha == null ? 1 : alpha;
  c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip();
  const px = Math.max(9, Math.round(b.h * 0.115));
  c.font = "italic 500 " + px + "px Georgia, 'DejaVu Serif', serif";
  const lines = wrapText(c, f.flavor, b.w - px * 1.2, 2), lh = px * 1.22, hh = lines.length * lh + px * 0.7;
  const g = c.createLinearGradient(0, b.y + b.h - hh - px, 0, b.y + b.h); g.addColorStop(0, "rgba(8,6,6,0)"); g.addColorStop(0.45, "rgba(8,6,6,0.72)"); g.addColorStop(1, "rgba(8,6,6,0.9)");
  c.fillStyle = g; c.fillRect(b.x, b.y + b.h - hh - px, b.w, hh + px);
  c.textAlign = "center"; c.textBaseline = "top"; c.fillStyle = "rgba(255,236,214,0.92)";
  lines.forEach((l, i) => c.fillText(l, b.x + b.w / 2, b.y + b.h - hh + px * 0.3 + i * lh));
  c.restore(); return true;
}
// card frame (Screens' frame hook): dark lacquered card, a family-colored top band and inner hairline, a soft glow when chosen
const FAMC = { strike: "#ff7a59", upgrade: "#8fd8ff", stance: "#ffb36b", spoils: "#7fe0a8", loot: "#ffd166", gasp: "#ff9a7a", shadow: "#b9a6ff", refuse: "#e8f0ff", story: "#c7a6ff" };
function cardFrame(c, card, box, st) {
  const col = FAMC[card && card.family] || "#ffb36b", r = Math.max(8, Math.min(box.w, box.h) * 0.06);
  c.save();
  if (st && (st.selected || st.hover) && !(typeof anim !== "undefined" && anim.dealing)) { c.shadowColor = col; c.shadowBlur = Math.min(box.w, box.h) * (st.selected ? 0.16 : 0.08); }
  else { c.shadowColor = "rgba(0,0,0,0.6)"; c.shadowBlur = Math.min(box.w, box.h) * 0.08; c.shadowOffsetY = box.h * 0.02; }
  const g = c.createLinearGradient(0, box.y, 0, box.y + box.h); g.addColorStop(0, "#211915"); g.addColorStop(0.55, "#16110e"); g.addColorStop(1, "#0e0b09");
  rr(c, box.x, box.y, box.w, box.h, r); c.fillStyle = g; c.fill();
  c.shadowColor = "transparent"; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.save(); rr(c, box.x, box.y, box.w, box.h, r); c.clip();
  c.fillStyle = col; c.globalAlpha = 0.9; c.fillRect(box.x, box.y, box.w, Math.max(3, box.h * 0.012));
  const sh = c.createRadialGradient(box.x + box.w * 0.5, box.y, 0, box.x + box.w * 0.5, box.y, box.h * 0.7); sh.addColorStop(0, "rgba(255,220,180,0.07)"); sh.addColorStop(1, "rgba(255,220,180,0)");
  c.globalAlpha = 1; c.fillStyle = sh; c.fillRect(box.x, box.y, box.w, box.h);
  c.restore();
  c.lineWidth = st && st.selected ? Math.max(2, box.w * 0.014) : 1; c.strokeStyle = st && st.selected ? col : "rgba(255,226,196,0.16)";
  rr(c, box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1, r); c.stroke();
  c.strokeStyle = "rgba(255,226,196,0.06)"; c.lineWidth = 1; rr(c, box.x + 5, box.y + 5, box.w - 10, box.h - 10, r * 0.7); c.stroke();
  c.restore(); return true;
}

// ------------------------------------------------------------------ one fight = one game from the slice adapter
const input = createInput(SLICE_CONTROLS + "\naction replay KeyR\n", { target: canvas });   // R: replay on the end card (browser only)
const makeGame = makeSliceGame({ art: iconArt });
let run = null;
function newRun(seed, code) {
  const tapes = createReplay({ input, seed });
  if (code) tapes.play(code); else tapes.record();
  const game = makeGame({ seed, input, tapes });
  game.screens.bind(input, { canvas });
  styleTools(game);
  const h0 = game.hud();
  const r = { seed, tapes, game, code: null, replaying: !!code, tick: 0, ended: 0, show: {}, face: 1, shake: 0, lastHp: h0.hp, lastCHp: null, toasts: [], logN: 0,
    // visual-only juice state (read from the hud each tick; never written back)
    fx: [], flash: {}, lastC: {}, hurtT: 0, freezeT: -1, prevMode: game.board.mode(), lastPurse: h0.purse, lastXp: h0.xp, lastShadow: h0.shadow, shadowPulse: 0, firstFreeze: true };
  const st = game.board.state();
  r.show.hero = { x: st.hero.x, y: st.hero.y };
  for (const cr of st.creatures) r.show[cr.id] = { x: cr.x, y: cr.y };
  return r;
}
function styleTools(game) {
  game.board.style({ wall: "rgba(0,0,0,0)", grid: "rgba(255,236,214,0.07)", reach: "rgba(255,206,140,0.15)", reachEdge: "rgba(255,214,160,0.55)",
    range: "rgba(255,190,120,0.55)", rangeFill: "rgba(255,190,120,0.045)", rangeWidth: 2, target: "#ffcf5a", safe: "rgba(120,220,170,0.3)" });
  game.screens.style({ font: FONT, panel: "#16120f", panel2: "#211a15", edge: "#5a4334", text: "#f6ede4", dim: "#c2b2a4", accent: "#ffb36b", target: "#ffcf5a",
    family: Object.assign({}, FAMC), frame: cardFrame, meterFill: "#ffb36b", meterBack: "#2b221c", meterEmpty: "#3e3129", veilLight: "rgba(8,10,16,0.22)" });
}
let seedNext = 1;
run = newRun(seedNext);

// ------------------------------------------------------------------ fixed-tick logic (SplazeLoop)
const loop = createLoop({ hz: 60, maxSteps: 8, seed: 7 });
function logic() {
  if (titleOn) { input.step(); if (input.pressed("cms-confirm") || input.pressed("wait")) { titleOn = false; run = newRun(seedNext); } return; }
  const g = run.game;
  if (!g.outcome()) {
    g.step(DT);
    run.tick++;
    const hud = g.hud();
    juice(g, hud);
    if (hud.log.length && hud.log[hud.log.length - 1] !== run.lastLog) { run.lastLog = hud.log[hud.log.length - 1]; run.toasts.push({ text: run.lastLog.text, t: 0 }); if (run.toasts.length > 3) run.toasts.shift(); }
    if (g.outcome() && !run.replaying) run.code = run.tapes.stop();
  } else {
    run.ended++;
    input.step();
    if (run.ended < 20) { /* let the last press settle */ }
    else if (input.pressed("cms-confirm") || input.pressed("wait")) { seedNext++; run = newRun(seedNext); }
    else if (run.code && input.pressed("replay")) { const code = run.code; const seed = run.seed; run = newRun(seed, code); run.code = code; }
  }
  for (const f of run.fx) f.t += DT;
  run.fx = run.fx.filter((f) => f.t < f.life);
  for (const id in run.flash) run.flash[id] = Math.max(0, run.flash[id] - DT);
  run.hurtT = Math.max(0, run.hurtT - DT);
  if (run.freezeT >= 0) run.freezeT += DT;
  run.shadowPulse = Math.max(0, run.shadowPulse - DT);
  for (const t of run.toasts) t.t += DT;
  run.toasts = run.toasts.filter((t) => t.t < 4.5);
  if (run.shake > 0) run.shake = Math.max(0, run.shake - DT);
}

// ------------------------------------------------------------------ juice: compare this tick's hud with the last one and spawn visual effects only
const fxHash = (n) => { let h = Math.imul(n ^ 0x9e3779b9, 2654435761) >>> 0; h ^= h >>> 15; return (h >>> 0) / 4294967296; };
function popText(x, y, str, color, big) { run.fx.push({ kind: "num", x, y, str, color, big: !!big, t: 0, life: 1.1 }); }
function sparkle(x, y, n, color) { for (let i = 0; i < n; i++) run.fx.push({ kind: "spark", x, y, a: fxHash(run.tick * 31 + i) * Math.PI * 2, v: 0.6 + fxHash(run.tick * 17 + i * 7) * 1.4, color, t: 0, life: 0.7 + fxHash(i * 13 + run.tick) * 0.4 }); }
function juice(g, hud) {
  const st = g.board.state(), ts = NUMBERS.tileSize, hx = st.hero.x / ts, hy = st.hero.y / ts;
  if (hud.hp < run.lastHp) { const d = run.lastHp - hud.hp; run.shake = Math.min(0.5, 0.22 + d * 0.08); run.hurtT = 0.45; popText(hx, hy - 0.55, "-" + d, "#ff6b5a", d >= 2); }
  else if (hud.hp > run.lastHp) popText(hx, hy - 0.55, "+" + (hud.hp - run.lastHp) + " HP", "#8ff0b0");
  run.lastHp = hud.hp;
  const alive = new Set();
  for (const c of st.creatures) {
    alive.add(c.id);
    const hp = hud.creatureHp[c.id], last = run.lastC[c.id];
    if (last && hp < last.hp) { const d = last.hp - hp; run.flash[c.id] = 0.2; run.shake = Math.max(run.shake, 0.14); popText(c.x / ts, c.y / ts - 0.5, "-" + d, "#ffd27a", d >= 2); }
    run.lastC[c.id] = { hp, x: c.x / ts, y: c.y / ts };
  }
  for (const id of Object.keys(run.lastC)) if (!alive.has(id)) { const c = run.lastC[id]; sparkle(c.x, c.y, 14, "#ff9a7a"); popText(c.x, c.y - 0.5, "DOWN", "#ffe2c2", true); run.shake = Math.max(run.shake, 0.2); delete run.lastC[id]; }
  if (hud.purse + hud.xp > run.lastPurse + run.lastXp && hud.xp >= run.lastXp) { const d = Math.max(hud.xp - run.lastXp, hud.purse - run.lastPurse); sparkle(hx, hy - 0.2, 10 + d * 2, "#9fe0ff"); popText(hx, hy - 0.9, "+" + d + " gem" + (d > 1 ? "s" : ""), "#9fe0ff"); }
  run.lastPurse = hud.purse; run.lastXp = hud.xp;
  if (hud.shadow < run.lastShadow) run.shadowPulse = 0.9;
  run.lastShadow = hud.shadow;
  const mode = g.board.mode();
  if (mode === "turn" && run.prevMode !== "turn") { run.freezeT = 0; run.firstFreezeBeat = run.firstFreeze; run.firstFreeze = false; }
  run.prevMode = mode;
}

// ------------------------------------------------------------------ painting
const CARCASS = carcassTiles();
const hash2 = (a, b) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h ^ (h >>> 16)) / 4294967296; };
function layout() {
  const st = run.game.board.state(), cols = run.game.board.cols, rows = run.game.board.rows, ts = NUMBERS.tileSize;
  // BIG tiles: the 9 x 6 board takes the whole middle of the screen (a steel frame of FR tiles is drawn around it)
  const T = Math.floor(Math.min((W * 0.86) / (cols + 0.7), (H - 168 * K) / (rows + 0.7)));
  const v = run.game.view;
  v.scale = T / ts; v.x = Math.round((W - cols * T) / 2); v.y = Math.round(78 * K + (H - 78 * K - 74 * K - rows * T) / 2); v.width = W; v.height = H;
  return { st, cols, rows, T, v };
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function drawFloor(L, time) {
  const { st, cols, rows, T, v } = L;
  // steel locker frame around the board (the board itself has no wall tiles)
  const fr = T * 0.32, fx = v.x - fr, fy = v.y - fr, fw = cols * T + 2 * fr, fh = rows * T + 2 * fr;
  const fg = ctx.createLinearGradient(fx, fy, fx, fy + fh); fg.addColorStop(0, "#2f3a48"); fg.addColorStop(1, "#18202a");
  rr(ctx, fx, fy, fw, fh, fr * 0.5); ctx.fillStyle = fg; ctx.fill();
  ctx.strokeStyle = "rgba(190,220,255,0.14)"; ctx.lineWidth = Math.max(1.5, T * 0.025); ctx.stroke();
  ctx.fillStyle = "rgba(210,235,255,0.25)";
  for (let i = 0; i <= cols * 2; i++) for (const yy of [fy + fr * 0.5, fy + fh - fr * 0.5]) { ctx.beginPath(); ctx.arc(fx + fr + i * T * 0.5, yy, T * 0.03, 0, 7); ctx.fill(); }
  for (let i = 0; i <= rows * 2; i++) for (const xx of [fx + fr * 0.5, fx + fw - fr * 0.5]) { ctx.beginPath(); ctx.arc(xx, fy + fr + i * T * 0.5, T * 0.03, 0, 7); ctx.fill(); }
  ctx.fillStyle = "rgba(220,240,255,0.07)"; ctx.fillRect(fx + fr * 0.4, fy + 2, fw - fr * 0.8, fr * 0.25);
  for (let ty = 0; ty < rows; ty++) for (let tx = 0; tx < cols; tx++) {
    const x = v.x + tx * T, y = v.y + ty * T;
    // chopping block: end-grain maple, a little gap, faint rings
    const k = hash2(tx, ty), pad = Math.max(1.5, T * 0.03);
    const g = ctx.createLinearGradient(x, y, x + T, y + T);
    const l1 = 40 + k * 6, l2 = 31 + k * 5;
    g.addColorStop(0, "hsl(" + (28 + k * 6) + ",42%," + l1 + "%)"); g.addColorStop(1, "hsl(" + (24 + k * 5) + ",40%," + l2 + "%)");
    ctx.fillStyle = "#120d0a"; ctx.fillRect(x, y, T, T);
    rr(ctx, x + pad, y + pad, T - 2 * pad, T - 2 * pad, T * 0.07); ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = "rgba(60,30,15,0.18)"; ctx.lineWidth = Math.max(1, T * 0.014);
    const cx = x + T * (0.2 + 0.6 * hash2(tx + 9, ty)), cy = y + T * (0.2 + 0.6 * hash2(tx, ty + 9));
    for (let i = 1; i < 10; i++) { ctx.beginPath(); ctx.arc(cx, cy, i * T * 0.085, 0, 7); ctx.stroke(); }
    // a few knife nicks
    ctx.strokeStyle = "rgba(40,20,10,0.22)"; ctx.lineWidth = Math.max(1, T * 0.012);
    for (let i = 0; i < 3; i++) { const a0 = hash2(tx * 5 + i, ty * 3 + 1), b0 = hash2(tx + 2, ty * 7 + i); ctx.beginPath(); ctx.moveTo(x + T * a0, y + T * b0); ctx.lineTo(x + T * (a0 + 0.2 * (b0 - 0.5)), y + T * (b0 + 0.18 * (a0 - 0.5))); ctx.stroke(); }
    ctx.fillStyle = "rgba(255,240,220,0.06)"; ctx.fillRect(x, y, T, T * 0.07);
    if (hash2(tx * 3, ty * 7) > 0.86) { ctx.fillStyle = "rgba(110,20,20,0.16)"; ctx.beginPath(); ctx.ellipse(x + T * 0.6, y + T * 0.55, T * 0.16, T * 0.1, k * 3, 0, 7); ctx.fill(); }
    ctx.restore();
  }
}
function drawCarcass(L, c, time) {
  const { T, v } = L, x = v.x + (c.tx + 0.5) * T, y = v.y + (c.ty + 0.5) * T;
  const sway = Math.sin(time * 0.9 + c.tx * 1.7 + c.ty) * 0.07 + Math.sin(time * 2.3 + c.tx) * 0.012;
  // floor shadow
  ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.beginPath(); ctx.ellipse(x + T * 0.08, y + T * 0.34, T * 0.38, T * 0.14, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x, y - T * 0.8); ctx.rotate(sway); ctx.scale(0.92, 0.92);
  // hook + chain from the rail
  ctx.strokeStyle = "#9fb0c0"; ctx.lineWidth = Math.max(1.5, T * 0.04);
  ctx.beginPath(); ctx.moveTo(0, -T * 0.25); ctx.lineTo(0, T * 0.12); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, T * 0.2, T * 0.08, -Math.PI / 2, Math.PI * 0.9); ctx.stroke();
  // the side of meat
  const body = new Path2D();
  body.moveTo(-T * 0.08, T * 0.26);
  body.bezierCurveTo(T * 0.38, T * 0.3, T * 0.42, T * 0.95, T * 0.2, T * 1.25);
  body.bezierCurveTo(T * 0.08, T * 1.38, -T * 0.16, T * 1.36, -T * 0.26, T * 1.2);
  body.bezierCurveTo(-T * 0.44, T * 0.86, -T * 0.36, T * 0.34, -T * 0.08, T * 0.26);
  const g = ctx.createLinearGradient(-T * 0.4, 0, T * 0.4, 0); g.addColorStop(0, "#7e2a2c"); g.addColorStop(0.45, "#b9494a"); g.addColorStop(1, "#6b2124");
  ctx.fillStyle = g; ctx.fill(body);
  ctx.save(); ctx.clip(body);
  ctx.strokeStyle = "rgba(255,226,206,0.55)"; ctx.lineWidth = T * 0.05;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-T * 0.4, T * (0.5 + i * 0.2)); ctx.quadraticCurveTo(0, T * (0.42 + i * 0.2), T * 0.42, T * (0.52 + i * 0.2)); ctx.stroke(); }
  ctx.fillStyle = "rgba(255,240,230,0.85)"; ctx.beginPath(); ctx.ellipse(T * 0.22, T * 0.75, T * 0.06, T * 0.3, -0.15, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(200,230,255,0.10)"; ctx.fillRect(-T * 0.5, T * 0.2, T, T * 0.25);
  ctx.restore();
  ctx.strokeStyle = "rgba(30,6,8,0.6)"; ctx.lineWidth = Math.max(1, T * 0.025); ctx.stroke(body);
  ctx.restore();
}
function drawButcher(L, p, time, moving, face, hurt) {
  const { T, v } = L, x = v.x + p.x * v.scale, y = v.y + p.y * v.scale;
  const bob = moving ? Math.abs(Math.sin(time * 10)) * T * 0.05 : Math.sin(time * 2) * T * 0.012;
  ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.ellipse(x, y + T * 0.32, T * 0.3, T * 0.11, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(face * 1.05, 1.05);
  if (hurt > 0) ctx.translate(Math.sin(time * 90) * T * 0.03, 0);
  // legs
  ctx.fillStyle = "#2a2f3a"; rr(ctx, -T * 0.16, T * 0.12, T * 0.12, T * 0.2, T * 0.04); ctx.fill(); rr(ctx, T * 0.04, T * 0.12, T * 0.12, T * 0.2, T * 0.04); ctx.fill();
  // body + apron
  ctx.fillStyle = "#3b5a7a"; rr(ctx, -T * 0.25, -T * 0.28, T * 0.5, T * 0.46, T * 0.16); ctx.fill();
  ctx.save(); ctx.strokeStyle = "rgba(160,205,255,0.55)"; ctx.lineWidth = Math.max(1.2, T * 0.018); ctx.beginPath(); ctx.moveTo(-T * 0.25, T * 0.1); ctx.lineTo(-T * 0.25, -T * 0.14); ctx.quadraticCurveTo(-T * 0.25, -T * 0.28, -T * 0.1, -T * 0.28); ctx.stroke(); ctx.restore();   // cold rim light
  ctx.fillStyle = "#f2ece2"; rr(ctx, -T * 0.19, -T * 0.18, T * 0.38, T * 0.38, T * 0.08); ctx.fill();
  ctx.fillStyle = "rgba(150,30,30,0.45)"; ctx.beginPath(); ctx.ellipse(T * 0.06, T * 0.06, T * 0.05, T * 0.035, 0.5, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(60,40,30,0.35)"; ctx.lineWidth = Math.max(1, T * 0.02); ctx.beginPath(); ctx.moveTo(-T * 0.19, -T * 0.02); ctx.lineTo(T * 0.19, -T * 0.02); ctx.stroke();
  // head
  ctx.fillStyle = "#f0c7a0"; ctx.beginPath(); ctx.arc(0, -T * 0.4, T * 0.17, 0, 7); ctx.fill();
  ctx.fillStyle = "#5a3a28"; ctx.beginPath(); ctx.ellipse(0, -T * 0.32, T * 0.12, T * 0.05, 0, 0, Math.PI); ctx.fill();   // moustache
  ctx.fillStyle = "#1b1410"; ctx.beginPath(); ctx.arc(T * 0.06, -T * 0.43, T * 0.022, 0, 7); ctx.arc(-T * 0.04, -T * 0.43, T * 0.022, 0, 7); ctx.fill();
  // paper cap
  ctx.fillStyle = "#fbf7f0"; rr(ctx, -T * 0.16, -T * 0.62, T * 0.32, T * 0.12, T * 0.04); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.strokeRect(-T * 0.16, -T * 0.56, T * 0.32, T * 0.02);
  // cleaver
  ctx.save(); ctx.translate(T * 0.27, -T * 0.06); ctx.rotate(-0.5 + (moving ? Math.sin(time * 10) * 0.12 : 0));
  ctx.fillStyle = "#5b3b22"; rr(ctx, -T * 0.025, -T * 0.02, T * 0.05, T * 0.16, T * 0.02); ctx.fill();
  const bg = ctx.createLinearGradient(0, -T * 0.24, T * 0.2, -T * 0.02); bg.addColorStop(0, "#e9f1f8"); bg.addColorStop(1, "#8696a6");
  ctx.fillStyle = bg; rr(ctx, -T * 0.04, -T * 0.25, T * 0.22, T * 0.22, T * 0.03); ctx.fill();
  ctx.fillStyle = "#26303a"; ctx.beginPath(); ctx.arc(T * 0.11, -T * 0.2, T * 0.025, 0, 7); ctx.fill();
  ctx.restore();
  if (run.hurtT > 0) { const a = Math.min(0.75, run.hurtT * 2.2); ctx.fillStyle = "rgba(255,70,50," + a + ")"; rr(ctx, -T * 0.25, -T * 0.28, T * 0.5, T * 0.46, T * 0.16); ctx.fill(); ctx.beginPath(); ctx.arc(0, -T * 0.4, T * 0.17, 0, 7); ctx.fill(); }
  ctx.restore();
}
// the Sausage Link: five plump links tied off with twine, so it reads as a chain of sausages. Wind-up: it rears its head end and glows.
function drawSausage(L, p, time, kind, hpFrac, flash, windup) {
  const maxHp = NUMBERS.sausageHp;
  const { T, v } = L, x = v.x + p.x * v.scale, y = v.y + p.y * v.scale;
  ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.ellipse(x, y + T * 0.3, T * 0.48, T * 0.13, 0, 0, 7); ctx.fill();
  const coiled = kind === "coil";
  const n = 5, segs = [], rear = windup ? 0.5 + 0.5 * Math.sin(time * 9) : 0;
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1);
    if (coiled) { const a = f * Math.PI * 1.7 + time * 1.5; segs.push([Math.cos(a) * T * 0.24, Math.sin(a) * T * 0.17 - T * 0.05]); }
    else segs.push([(f - 0.5) * T * 0.82 * (1 - rear * 0.12), Math.sin(time * 4 + f * 3.2) * T * 0.07 - T * 0.06 - (windup ? f * f * T * (0.22 + rear * 0.1) : 0)]);
  }
  ctx.save(); ctx.translate(x, y); ctx.scale(1.08, 1.08);
  if (windup || coiled) { const pu = 0.5 + 0.5 * Math.sin(time * 10); ctx.save(); ctx.shadowColor = "rgba(255,90,60,0.9)"; ctx.shadowBlur = T * (0.2 + pu * 0.2); ctx.strokeStyle = "rgba(255,120,80," + (0.35 + pu * 0.35) + ")"; ctx.lineWidth = T * 0.03; ctx.beginPath(); ctx.ellipse(0, -T * 0.08, T * 0.52, T * 0.32, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  for (let i = 0; i < n; i++) {
    const [sx, sy] = segs[i], nx = segs[Math.min(n - 1, i + 1)], px = segs[Math.max(0, i - 1)];
    const ang = Math.atan2(nx[1] - px[1], nx[0] - px[0]);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, -T * 0.12, 0, T * 0.12); g.addColorStop(0, "#e88a66"); g.addColorStop(0.45, "#b04a32"); g.addColorStop(1, "#5e2216");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, T * 0.115, T * 0.105, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(40,10,6,0.55)"; ctx.lineWidth = Math.max(1, T * 0.012); ctx.stroke();
    ctx.fillStyle = "rgba(255,240,226,0.55)"; ctx.beginPath(); ctx.ellipse(-T * 0.02, -T * 0.055, T * 0.06, T * 0.02, -0.2, 0, 7); ctx.fill();   // casing shine
    ctx.strokeStyle = "rgba(170,210,255,0.35)"; ctx.lineWidth = Math.max(1, T * 0.014); ctx.beginPath(); ctx.arc(0, 0, T * 0.1, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();   // cold rim
    if (flash > 0) { ctx.fillStyle = "rgba(255,255,255," + Math.min(0.85, flash * 5) + ")"; ctx.beginPath(); ctx.ellipse(0, 0, T * 0.115, T * 0.105, 0, 0, 7); ctx.fill(); }
    ctx.restore();
    if (i < n - 1) {   // the twist between links, tied with butcher's twine
      const mx = (sx + nx[0]) / 2, my = (sy + nx[1]) / 2;
      ctx.fillStyle = "#4a1a10"; ctx.beginPath(); ctx.ellipse(mx, my, T * 0.03, T * 0.05, ang, 0, 7); ctx.fill();
      ctx.strokeStyle = "#efe0bc"; ctx.lineWidth = Math.max(1, T * 0.016);
      ctx.beginPath(); ctx.moveTo(mx - T * 0.02, my - T * 0.05); ctx.lineTo(mx + T * 0.02, my + T * 0.05); ctx.moveTo(mx + T * 0.02, my - T * 0.05); ctx.lineTo(mx - T * 0.02, my + T * 0.05); ctx.stroke();
    }
  }
  // the head end: two worried eyes; in a wind-up they narrow and the brows come down
  const [hx, hy] = segs[n - 1];
  ctx.fillStyle = "#fff8ef"; ctx.beginPath(); ctx.arc(hx + T * 0.02, hy - T * 0.03, T * 0.042, 0, 7); ctx.arc(hx + T * 0.09, hy - T * 0.02, T * 0.037, 0, 7); ctx.fill();
  ctx.fillStyle = "#1a0f0c"; ctx.beginPath(); ctx.arc(hx + T * 0.035, hy - T * 0.025, T * 0.019, 0, 7); ctx.arc(hx + T * 0.1, hy - T * 0.015, T * 0.017, 0, 7); ctx.fill();
  if (windup) { ctx.strokeStyle = "#2a0d08"; ctx.lineWidth = Math.max(1.5, T * 0.02); ctx.beginPath(); ctx.moveTo(hx - T * 0.02, hy - T * 0.085); ctx.lineTo(hx + T * 0.055, hy - T * 0.055); ctx.moveTo(hx + T * 0.13, hy - T * 0.07); ctx.lineTo(hx + T * 0.07, hy - T * 0.05); ctx.stroke(); }
  ctx.restore();
  hpPips(x, y - T * 0.56, maxHp, hpFrac, T);
}
function hpPips(x, y, max, frac, T) {
  const left = Math.round(frac * max), pw = T * 0.1, gap = T * 0.025, tw = max * pw + (max - 1) * gap;
  ctx.fillStyle = "rgba(10,8,8,0.55)"; rr(ctx, x - tw / 2 - T * 0.03, y - T * 0.025, tw + T * 0.06, T * 0.115, T * 0.05); ctx.fill();
  for (let i = 0; i < max; i++) { ctx.fillStyle = i < left ? "#ff6b5a" : "rgba(255,255,255,0.14)"; rr(ctx, x - tw / 2 + i * (pw + gap), y, pw, T * 0.065, T * 0.03); ctx.fill(); }
}
// a blind mouse: tiny, round dark glasses, a white cane that taps ahead. Wind-up: it crouches, bares its teeth, and a "!" pops.
function drawMouse(L, p, time, kind, hpFrac, face, idx, flash, windup) {
  const { T, v } = L, x = v.x + p.x * v.scale, y = v.y + p.y * v.scale;
  const run_ = kind && kind.startsWith("scurry"), bite = kind === "nibble";
  const bob = run_ ? Math.abs(Math.sin(time * 14 + idx)) * T * 0.035 : Math.sin(time * 3 + idx * 2) * T * 0.008;
  const crouch = windup ? 0.5 + 0.5 * Math.sin(time * 12 + idx) : 0;
  ctx.fillStyle = "rgba(0,0,0,0.36)"; ctx.beginPath(); ctx.ellipse(x, y + T * 0.2, T * 0.2, T * 0.065, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x, y + T * 0.04 - bob); ctx.scale(face * 0.78, 0.78 * (1 - crouch * 0.12));
  // cane: taps the floor ahead
  const tap = Math.max(0, Math.sin(time * 5 + idx * 1.3)) * T * 0.05;
  ctx.strokeStyle = "#f4f1ea"; ctx.lineWidth = Math.max(1.5, T * 0.022); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(T * 0.2, T * 0.06); ctx.lineTo(T * 0.5, T * 0.2 - tap); ctx.stroke();
  ctx.strokeStyle = "#e34b4b"; ctx.beginPath(); ctx.moveTo(T * 0.46, T * 0.18 - tap); ctx.lineTo(T * 0.5, T * 0.2 - tap); ctx.stroke();
  // tail
  ctx.strokeStyle = "#d9a4a0"; ctx.lineWidth = Math.max(1.2, T * 0.02);
  ctx.beginPath(); ctx.moveTo(-T * 0.24, T * 0.08); ctx.bezierCurveTo(-T * 0.4, T * 0.16, -T * 0.34, -T * 0.06, -T * 0.46, T * 0.02 + Math.sin(time * 6 + idx) * T * 0.04); ctx.stroke();
  // body
  const g = ctx.createLinearGradient(0, -T * 0.2, 0, T * 0.2); g.addColorStop(0, "#c4bfba"); g.addColorStop(1, "#77726e");
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, T * 0.04, T * 0.26, T * 0.17, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(170,210,255,0.4)"; ctx.lineWidth = Math.max(1, T * 0.016); ctx.beginPath(); ctx.ellipse(0, T * 0.04, T * 0.26, T * 0.17, 0, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();   // cold rim
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(T * 0.22, -T * 0.01, T * 0.14, T * 0.11, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#e0b5b1"; ctx.beginPath(); ctx.arc(T * 0.15, -T * 0.14, T * 0.075, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(T * 0.05, -T * 0.11, T * 0.065, 0, 7); ctx.fill();
  // big round dark glasses: they're blind
  ctx.fillStyle = "#0e0c0b"; ctx.beginPath(); ctx.arc(T * 0.26, -T * 0.03, T * 0.05, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(T * 0.165, -T * 0.025, T * 0.045, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.arc(T * 0.25, -T * 0.045, T * 0.012, 0, 7); ctx.arc(T * 0.155, -T * 0.04, T * 0.01, 0, 7); ctx.fill();
  ctx.strokeStyle = "#0e0c0b"; ctx.lineWidth = Math.max(1, T * 0.012); ctx.beginPath(); ctx.moveTo(T * 0.205, -T * 0.03); ctx.lineTo(T * 0.215, -T * 0.032); ctx.stroke();
  ctx.fillStyle = "#e58a8a"; ctx.beginPath(); ctx.arc(T * 0.355, T * 0.0, T * 0.022, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = Math.max(1, T * 0.01); ctx.beginPath(); ctx.moveTo(T * 0.33, T * 0.02); ctx.lineTo(T * 0.43, T * 0.05); ctx.moveTo(T * 0.33, T * 0.01); ctx.lineTo(T * 0.43, -T * 0.02); ctx.stroke();
  if (bite || windup) { ctx.fillStyle = "#fffaf0"; ctx.fillRect(T * 0.32, T * 0.025, T * 0.022, T * 0.045); ctx.fillRect(T * 0.345, T * 0.025, T * 0.02, T * 0.04); }
  if (flash > 0) { ctx.fillStyle = "rgba(255,255,255," + Math.min(0.85, flash * 5) + ")"; ctx.beginPath(); ctx.ellipse(0, T * 0.04, T * 0.26, T * 0.17, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(T * 0.22, -T * 0.01, T * 0.14, T * 0.11, 0, 0, 7); ctx.fill(); }
  ctx.restore();
  if (windup) { const pop = 1 + 0.15 * Math.sin(time * 14 + idx); text("!", x, y - T * 0.6, T * 0.26 * pop, "#ffcf5a", { align: "center", weight: "900" }); }
  hpPips(x, y - T * 0.32, NUMBERS.mouseHp, hpFrac, T);
}
// SAFE (green chalk ring: no hit lands here) and LOOT (a gold-tied parcel: step on it for a 3-card loot pick)
function drawSpecialTiles(L, time) {
  const b = run.game.realBoard, T = L.T;
  for (let ty = 0; ty < L.rows; ty++) for (let tx = 0; tx < L.cols; tx++) {
    const t = b.tileType(tx, ty), x = L.v.x + tx * T, y = L.v.y + ty * T;
    if (t === "safe") {
      ctx.strokeStyle = "rgba(140,240,190,0.75)"; ctx.lineWidth = Math.max(2, T * 0.04); ctx.setLineDash([T * 0.08, T * 0.05]);
      ctx.beginPath(); ctx.arc(x + T / 2, y + T / 2, T * 0.36, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      text("SAFE", x + T / 2, y + T * 0.42, Math.max(10, T * 0.15), "rgba(190,255,220,0.85)", { align: "center", weight: "800" });
    } else if (t === "loot") {
      const bob = Math.sin(time * 3 + tx) * T * 0.03, cx = x + T / 2, cy = y + T / 2 + bob;
      const g = ctx.createRadialGradient(cx, cy, T * 0.05, cx, cy, T * 0.5); g.addColorStop(0, "rgba(255,215,110,0.45)"); g.addColorStop(1, "rgba(255,215,110,0)");
      ctx.fillStyle = g; ctx.fillRect(x, y, T, T);
      ctx.fillStyle = "#b9824a"; rr(ctx, cx - T * 0.22, cy - T * 0.16, T * 0.44, T * 0.34, T * 0.05); ctx.fill();
      ctx.fillStyle = "#ffd76a"; ctx.fillRect(cx - T * 0.03, cy - T * 0.16, T * 0.06, T * 0.34); ctx.fillRect(cx - T * 0.22, cy - T * 0.02, T * 0.44, T * 0.05);
      ctx.beginPath(); ctx.ellipse(cx - T * 0.06, cy - T * 0.2, T * 0.07, T * 0.04, -0.5, 0, 7); ctx.ellipse(cx + T * 0.06, cy - T * 0.2, T * 0.07, T * 0.04, 0.5, 0, 7); ctx.fill();
      text("LOOT", cx, y + T * 0.74, Math.max(10, T * 0.14), "rgba(255,230,160,0.9)", { align: "center", weight: "800" });
    }
  }
}
// the hooded shadow: it stands behind the Butcher (opposite the way he faces); the closer it is, the nearer and darker it gets
function drawShadow(L, p, time, face, hud) {
  const { T, v } = L, d = Math.max(0, hud.shadow), near = 1 - d / hud.shadowStart;   // 0 = far, 1 = on him
  const back = (0.55 + d * 0.32) * T, x = v.x + p.x * v.scale - face * back, y = v.y + p.y * v.scale - T * (0.1 + d * 0.04);
  const breathe = 1 + Math.sin(time * (1.4 + near * 4)) * (0.025 + near * 0.05), pulse = run.shadowPulse || 0;
  const flick = near > 0.45 && fxHash(Math.floor(time * 11) + 7) > 0.86 ? 0.45 : 1;   // it flickers as it nears (fixed hash of the clock, no random)
  const sway = Math.sin(time * 1.3) * T * 0.03, sc = (0.72 + near * 0.45) * breathe * (1 + pulse * 0.12), a = Math.min(0.95, (0.28 + near * 0.6) * flick + pulse * 0.2);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x + sway, y); ctx.scale(sc, sc * (2 - breathe));
  const g = ctx.createRadialGradient(0, T * 0.3, T * 0.05, 0, T * 0.3, T * 0.9); g.addColorStop(0, "rgba(0,0,0,0.55)"); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, T * 0.42, T * 0.5, T * 0.16, 0, 0, 7); ctx.fill();
  const cloak = ctx.createLinearGradient(0, -T * 0.8, 0, T * 0.5); cloak.addColorStop(0, "#1c1e2c"); cloak.addColorStop(1, "rgba(12,12,20,0.2)");
  ctx.fillStyle = cloak; ctx.beginPath(); ctx.moveTo(-T * 0.34, T * 0.45); ctx.quadraticCurveTo(-T * 0.42, -T * 0.55, 0, -T * 0.78); ctx.quadraticCurveTo(T * 0.42, -T * 0.55, T * 0.34, T * 0.45);
  for (let i = 0; i < 5; i++) ctx.lineTo(T * (0.34 - i * 0.17), T * (0.45 + (i % 2 ? 0.06 : -0.02) + Math.sin(time * 3 + i) * 0.02));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#05050a"; ctx.beginPath(); ctx.ellipse(0, -T * 0.42, T * 0.17, T * 0.21, 0, 0, 7); ctx.fill();
  ctx.shadowColor = "rgba(170,180,255,0.9)"; ctx.shadowBlur = T * (0.05 + near * 0.15 + pulse * 0.2);
  ctx.fillStyle = "rgba(205,215,255," + Math.min(1, 0.35 + near * 0.6 + pulse * 0.4) + ")"; ctx.beginPath(); ctx.arc(-T * 0.06, -T * 0.44, T * 0.024, 0, 7); ctx.arc(T * 0.06, -T * 0.44, T * 0.024, 0, 7); ctx.fill();
  ctx.restore();
}
// ------------------------------------------------------------------ HUD: one panel style, one type scale (sizes in px at 1280x720, times K)
const UI = { r: 12, bg: "rgba(12,10,9,0.74)", edge: "rgba(255,228,200,0.10)", h: 15, label: 13, small: 12, hint: 14, ink: "#f6ede4", dim: "#c2b2a4", faint: "rgba(194,178,164,0.62)" };
function panelBox(x, y, w, h, bg) { ctx.fillStyle = bg || UI.bg; rr(ctx, x, y, w, h, UI.r * K); ctx.fill(); ctx.strokeStyle = UI.edge; ctx.lineWidth = Math.max(1, K); ctx.stroke(); }
const THREAD_COL = { credit: "#ffd166", shadow: "#b9a6ff", held: "#e8f0ff", reckless: "#ff9a7a", thin: "#7fe0a8", echo: "#ffcf8a" };
const threadCol = (id) => THREAD_COL[id] || "#ff9a7a";
function threadDot(t, x, y, time) { ctx.save(); ctx.fillStyle = threadCol(t.id); ctx.shadowColor = threadCol(t.id); ctx.shadowBlur = 6 * K * (0.6 + 0.4 * Math.sin(time * 3)); ctx.beginPath(); ctx.arc(x, y, 4 * K, 0, 7); ctx.fill(); ctx.restore(); }
// left panel: level / XP, gems, credit, the shadow, and the THREADS list (M opens the web)
function drawPanel(hud, time) {
  const x = 26 * K, w = Math.min(250 * K, run.game.view.x - 46 * K); let y = 70 * K;
  if (w < 120 * K) return;
  const sc = hud.screen;
  if (run.game.screens.busy() && sc && (sc.kind === "cards" || sc.kind === "web")) {
    // a pick is open: a compact thread list in the top-left corner, clear of the cards
    const shown = hud.threads.slice(0, 3), n = Math.max(1, shown.length);
    panelBox(x - 10 * K, y - 8 * K, w + 20 * K, 30 * K + n * 34 * K - (shown.length ? 0 : 14 * K));
    text("THREADS  \u00b7  M: the web" + (hud.threads.length > 3 ? "  (+" + (hud.threads.length - 3) + ")" : ""), x, y, UI.small * K, "rgba(246,237,228,0.75)", { weight: "800" });
    y += 20 * K;
    if (!shown.length) { text("none yet", x, y, UI.small * K, UI.faint, { weight: "500" }); return; }
    for (const t of shown) {
      threadDot(t, x + 5 * K, y + 8 * K, time);
      text(t.name, x + 15 * K, y, UI.label * K, UI.ink, { weight: "700" });
      text(t.short || t.text, x + 15 * K, y + 16 * K, UI.small * K, "#d7c8ba", { weight: "500" });
      y += 34 * K;
    }
    return;
  }
  panelBox(x - 10 * K, y - 10 * K, w + 20 * K, 136 * K + Math.max(1, hud.threads.length) * 46 * K);
  text("LEVEL " + hud.level, x, y, UI.label * K + K, "#ffd6a8", { weight: "800" });
  const nx = hud.nextLevel, prev = hud.level ? [0].concat(NUMBERS.levels)[hud.level] : 0;
  text(nx ? "XP " + hud.xp + " / " + nx : "XP " + hud.xp + " (max)", x + w, y + K, UI.small * K, UI.dim, { align: "right", weight: "600" });
  y += 21 * K;
  ctx.fillStyle = "#2b221c"; rr(ctx, x, y, w, 8 * K, 4 * K); ctx.fill();
  const f = nx ? Math.max(0, Math.min(1, (hud.xp - prev) / (nx - prev))) : 1;
  const xg = ctx.createLinearGradient(x, 0, x + w, 0); xg.addColorStop(0, "#5fb8ff"); xg.addColorStop(1, "#b8ecff");
  ctx.fillStyle = xg; rr(ctx, x, y, Math.max(8 * K, w * f), 8 * K, 4 * K); ctx.fill();
  y += 18 * K;
  text("Gems " + hud.purse, x, y, UI.label * K, "#e9dccf", { weight: "700" });
  if (hud.debt) text("ON CREDIT: owe " + hud.debt, x + w, y, UI.small * K, "#ffd166", { align: "right", weight: "800" });
  y += 23 * K;
  text("Shadow", x, y, UI.label * K, "#b9a6ff", { weight: "700" });
  const pipX = x + 66 * K, pipW = Math.min(16 * K, (w - 66 * K - 64 * K) / Math.max(1, hud.shadowStart));
  for (let i = 0; i < hud.shadowStart; i++) { const on = i < hud.shadowStart - hud.shadow; ctx.fillStyle = on ? "rgba(185,166,255," + (0.65 + 0.35 * Math.sin(time * 4 + i)) + ")" : "rgba(185,166,255,0.18)"; ctx.beginPath(); ctx.arc(pipX + i * pipW + 5 * K, y + 8 * K, 5 * K, 0, 7); ctx.fill(); }
  text(hud.shadow + " behind", x + w, y + K, UI.small * K, UI.dim, { align: "right", weight: "600" });
  y += 29 * K;
  ctx.fillStyle = "rgba(255,228,200,0.08)"; ctx.fillRect(x, y - 7 * K, w, Math.max(1, K));
  text("THREADS  \u00b7  M: the web", x, y, UI.small * K, "rgba(246,237,228,0.7)", { weight: "800" });
  y += 20 * K;
  if (!hud.threads.length) { text("none yet: picks tie them", x, y, UI.small * K, UI.faint, { weight: "500" }); return; }
  for (const t of hud.threads) {
    threadDot(t, x + 5 * K, y + 8 * K, time);
    text(t.name, x + 16 * K, y, UI.label * K, UI.ink, { weight: "700" });
    ctx.font = "500 " + Math.round(UI.small * K) + "px " + FONT;
    const lines = wrapText(ctx, t.text, w - 16 * K, 2);
    lines.forEach((l, i) => text(l, x + 16 * K, y + 17 * K + i * 15 * K, UI.small * K, UI.dim, { weight: "500" }));
    y += 46 * K;
  }
}
function text(s, x, y, px, color, opt) {
  const o = opt || {};
  ctx.font = (o.italic ? "italic " : "") + (o.weight || "600") + " " + Math.round(px) + "px " + (o.font || FONT); ctx.textAlign = o.align || "left"; ctx.textBaseline = o.base || "top";
  if (o.spacing !== undefined && "letterSpacing" in ctx) ctx.letterSpacing = o.spacing + "px";
  if (o.shadow !== false) { ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillText(s, x + Math.max(1, px * 0.06), y + Math.max(1, px * 0.06)); }
  ctx.fillStyle = color; ctx.fillText(s, x, y);
  if (o.spacing !== undefined && "letterSpacing" in ctx) ctx.letterSpacing = "0px";
}
const ease3 = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
const clamp01 = (t) => Math.max(0, Math.min(1, t));

// ------------------------------------------------------------------ card deal / flip / hover lift: Screens draws into an offscreen canvas, then each card is composited
// with its own transform. Visual only: Screens still owns the picks, the keys and the clicks (hover never selects).
const scr = document.createElement("canvas"), sctx = scr.getContext("2d");
const anim = { f: 0, openId: null, openF: 0, delay: 0, hov: [] };
let mouse = null;
canvas.addEventListener("mousemove", (e) => { const r = canvas.getBoundingClientRect(); mouse = { x: (e.clientX - r.left) * W / Math.max(1, r.width), y: (e.clientY - r.top) * H / Math.max(1, r.height) }; });
canvas.addEventListener("mouseleave", () => { mouse = null; });
function cardBack(r) {
  const g = ctx.createLinearGradient(0, -r.h / 2, 0, r.h / 2); g.addColorStop(0, "#4a1612"); g.addColorStop(1, "#200907");
  rr(ctx, -r.w / 2, -r.h / 2, r.w, r.h, Math.min(r.w, r.h) * 0.06); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = "rgba(255,210,140,0.55)"; ctx.lineWidth = Math.max(1.5, r.w * 0.012); rr(ctx, -r.w / 2 + r.w * 0.06, -r.h / 2 + r.w * 0.06, r.w * 0.88, r.h - r.w * 0.12, Math.min(r.w, r.h) * 0.04); ctx.stroke();
  ctx.save(); ctx.rotate(-0.6); ctx.fillStyle = "rgba(255,226,180,0.8)"; ctx.beginPath(); ctx.moveTo(-r.w * 0.05, r.h * 0.18); ctx.lineTo(-r.w * 0.05, -r.h * 0.12); ctx.lineTo(r.w * 0.06, -r.h * 0.22); ctx.lineTo(r.w * 0.05, r.h * 0.18); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#6b3a1e"; ctx.fillRect(-r.w * 0.05, r.h * 0.18, r.w * 0.1, r.h * 0.1); ctx.restore();
  text("?", 0, -r.h * 0.36, r.w * 0.14, "rgba(255,226,180,0.5)", { align: "center", weight: "800", shadow: false });
}
function drawScreensJuiced(g, L) {
  const lay = g.screens.layout({ width: W, height: H, view: L.v });
  const list = lay.screens || [], top = list[list.length - 1];
  if (!top || top.kind !== "cards" || !top.slots || !top.slots.length) { g.screens.draw(ctx, { view: L.v }); anim.openId = top ? top.id : null; return; }
  if (anim.openId !== top.id) { anim.openId = top.id; anim.openF = anim.f; anim.delay = run.freezeT >= 0 && run.freezeT < 0.75 ? Math.round((0.75 - run.freezeT) * 60) : 0; anim.hov = []; }
  if (scr.width !== W) scr.width = W;
  if (scr.height !== H) scr.height = H;
  sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, W, H);
  anim.dealing = anim.f - anim.openF - anim.delay < (top.slots.length - 1) * 4 + 22;   // no selection glow until the cards have landed
  g.screens.draw(sctx, { view: L.v });
  anim.dealing = false;
  const up = 14 * K, n = top.slots.length;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H);
  for (const sl of top.slots) { const r = sl.rect; ctx.rect(r.x - 3, r.y - up, r.w + 6, r.h + up + 4); }
  ctx.clip("evenodd"); ctx.drawImage(scr, 0, 0); ctx.restore();
  ctx.fillStyle = top.veil || "rgba(6,8,14,0.66)";   // the veil under each card slot (the card itself is dealt in below)
  for (const sl of top.slots) { const r = sl.rect; ctx.fillRect(r.x - 3, r.y - up, r.w + 6, r.h + up + 4); }
  const el = anim.f - anim.openF - anim.delay;
  top.slots.forEach((sl, i) => {
    const r = sl.rect, t = clamp01((el - i * 4) / 22);
    if (t <= 0) return;
    const e = ease3(t), slide = (1 - e) * H * 0.4, p = clamp01((t - 0.3) / 0.55), sx = Math.max(0.03, Math.abs(Math.cos(p * Math.PI)));
    const over = mouse && t >= 1 && mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h;
    anim.hov[i] = (anim.hov[i] || 0) + ((over ? 1 : 0) - (anim.hov[i] || 0)) * 0.25;
    const hv = anim.hov[i], lift = -12 * K * hv, hs = 1 + 0.035 * hv, rot = (1 - e) * 0.18 * (i - (n - 1) / 2);
    ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2 + slide + lift); ctx.rotate(rot); ctx.scale(sx * hs, hs);
    if (hv > 0.02) { ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 26 * K * hv; ctx.shadowOffsetY = 14 * K * hv; ctx.fillStyle = "rgba(0,0,0,0.01)"; rr(ctx, -r.w / 2, -r.h / 2, r.w, r.h, 12 * K); ctx.fill(); ctx.restore(); }
    if (p < 0.5) cardBack(r);
    else ctx.drawImage(scr, r.x - 3, r.y - up, r.w + 6, r.h + up + 4, -r.w / 2 - 3, -r.h / 2 - up, r.w + 6, r.h + up + 4);
    ctx.restore();
  });
}

// ------------------------------------------------------------------ effects: damage numbers, sparkles, threat tiles, floor mist, the freeze beat
function drawFx(L) {
  const { T, v } = L;
  for (const f of run.fx) {
    const sx = v.x + f.x * T, sy = v.y + f.y * T, k = f.t / f.life;
    if (f.kind === "num") {
      const pop = f.t < 0.12 ? 1 + (1 - f.t / 0.12) * 0.6 : 1, a = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
      ctx.globalAlpha = a; text(f.str, sx, sy - ease3(k) * T * 0.6, (f.big ? 30 : 22) * K * pop, f.color, { align: "center", weight: "900" }); ctx.globalAlpha = 1;
    } else if (f.kind === "spark") {
      const d = ease3(k) * f.v * T * 0.7, px = sx + Math.cos(f.a) * d, py = sy + Math.sin(f.a) * d - k * T * 0.2, rad = Math.max(0.5, (1 - k) * T * 0.05);
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 1 - k; ctx.fillStyle = f.color;
      ctx.beginPath(); ctx.moveTo(px, py - rad * 2); ctx.lineTo(px + rad * 0.6, py); ctx.lineTo(px, py + rad * 2); ctx.lineTo(px - rad * 0.6, py); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
}
function drawThreats(L, it, time) {
  const { T, v } = L, pu = 0.5 + 0.5 * Math.sin(time * 6);
  for (const p of it) {
    if (p.countered || !p.tiles || !p.tiles.length) continue;
    const soon = p.left > 1;
    for (const [tx, ty] of p.tiles) {
      const x = v.x + tx * T, y = v.y + ty * T;
      ctx.save(); rr(ctx, x + T * 0.05, y + T * 0.05, T * 0.9, T * 0.9, T * 0.09); ctx.clip();
      ctx.fillStyle = soon ? "rgba(255,190,80," + (0.1 + 0.06 * pu) + ")" : "rgba(255,60,40," + (0.16 + 0.1 * pu) + ")"; ctx.fillRect(x, y, T, T);
      ctx.strokeStyle = soon ? "rgba(255,200,90,0.28)" : "rgba(255,90,70,0.35)"; ctx.lineWidth = Math.max(1, T * 0.03);
      for (let k = -T; k < T * 2; k += T * 0.18) { ctx.beginPath(); ctx.moveTo(x + k, y); ctx.lineTo(x + k - T, y + T); ctx.stroke(); }   // hazard hatching
      ctx.restore();
      ctx.strokeStyle = soon ? "rgba(255,205,110," + (0.5 + 0.3 * pu) + ")" : "rgba(255,95,75," + (0.6 + 0.35 * pu) + ")"; ctx.lineWidth = Math.max(2, T * 0.035);
      rr(ctx, x + T * 0.05, y + T * 0.05, T * 0.9, T * 0.9, T * 0.09); ctx.stroke();
    }
  }
}
function drawMist(L, time) {
  const { T, v, cols, rows } = L;
  ctx.save(); ctx.beginPath(); ctx.rect(v.x, v.y, cols * T, rows * T); ctx.clip();
  for (let i = 0; i < 7; i++) {
    const fx = v.x + ((i * 0.23 + time * (0.012 + i * 0.003)) % 1.3 - 0.15) * cols * T, fy = v.y + (0.15 + 0.13 * i) * rows * T + Math.sin(time * 0.4 + i) * T * 0.2;
    const fog = ctx.createRadialGradient(fx, fy, 0, fx, fy, T * 2.6); fog.addColorStop(0, "rgba(200,222,245,0.12)"); fog.addColorStop(1, "rgba(200,222,245,0)");
    ctx.save(); ctx.translate(fx, fy); ctx.scale(1.8, 0.55); ctx.translate(-fx, -fy); ctx.fillStyle = fog; ctx.fillRect(fx - T * 3, fy - T * 3, T * 6, T * 6); ctx.restore();
  }
  ctx.restore();
}
function drawFreezeBeat(L) {
  const t = run.freezeT; if (t < 0 || t > 1.3) return;
  const d = t < 0.12 ? t / 0.12 : Math.max(0, 1 - (t - 0.12) / 0.8);
  ctx.save();
  ctx.globalCompositeOperation = "saturation"; ctx.globalAlpha = 0.9 * d; ctx.fillStyle = "hsl(0,0%,50%)"; ctx.fillRect(0, 0, W, H);   // desaturate pulse
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 0.22 * d; ctx.fillStyle = "#9fc8ff"; ctx.fillRect(0, 0, W, H);
  const hx = L.v.x + run.show.hero.x * L.v.scale, hy = L.v.y + run.show.hero.y * L.v.scale, rad = ease3(t / 0.6) * Math.max(W, H) * 0.7;   // a cold ring leaves the Butcher
  ctx.globalAlpha = Math.max(0, 1 - t / 0.6) * 0.8; ctx.strokeStyle = "#d8ecff"; ctx.lineWidth = 6 * K; ctx.beginPath(); ctx.arc(hx, hy, rad, 0, 7); ctx.stroke();
  ctx.restore();
  const a = t < 0.1 ? t / 0.1 : t > 0.75 ? Math.max(0, 1 - (t - 0.75) / 0.4) : 1, sc = 1 + (1 - ease3(t / 0.22)) * 0.5;
  ctx.globalAlpha = a; text("FROZEN", W / 2, H * 0.42 - 34 * K * sc, 64 * K * sc, "#e6f2ff", { align: "center", weight: "900", spacing: 14 * K });
  if (run.firstFreezeBeat) text("Nothing moves until you do. Read their plans, then choose.", W / 2, H * 0.42 + 46 * K, 17 * K, "#cfe2ff", { align: "center", weight: "600" });
  ctx.globalAlpha = 1;
}
function drawEndCard(over, st, hud) {
  const a = ease3(run.ended / 40), won = over === "won";
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, H * 0.9);
  vg.addColorStop(0, won ? "rgba(26,16,8," + 0.7 * a + ")" : "rgba(34,4,4," + 0.74 * a + ")"); vg.addColorStop(1, "rgba(0,0,0," + 0.88 * a + ")");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  const bar = H * 0.11 * a; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);   // letterbox
  const ty = H * 0.33, sc = 1 + (1 - ease3(run.ended / 50)) * 0.25;
  ctx.globalAlpha = a;
  text(won ? "THE LOCKER GOES QUIET." : "THE BUTCHER FALLS.", W / 2, ty - 24 * K * (sc - 1), 52 * K * sc, won ? "#ffd6a8" : "#ff8f80", { align: "center", weight: "900", spacing: 4 * K });
  const rw = ease3((run.ended - 10) / 40) * 300 * K; ctx.fillStyle = won ? "rgba(255,214,168,0.6)" : "rgba(255,143,128,0.6)"; ctx.fillRect(W / 2 - rw, ty + 70 * K, rw * 2, Math.max(1, 2 * K));
  const b = ease3((run.ended - 25) / 35); ctx.globalAlpha = b;
  text(won ? "Rub-a-dub-dub, the locker is scrubbed." : "Down came the cleaver, and down went he.", W / 2, ty + 86 * K, 19 * K, "#e9dccf", { align: "center", italic: true, weight: "500", font: "Georgia, 'DejaVu Serif', serif" });
  const c = hud.count || {}, chips = [["TURNS", String(st.turn)], ["HP", hud.hp + " / " + hud.maxHp], ["PICKS", String(c.picks || 0) + (c.holds ? "  (" + c.holds + " held)" : "")], ["THREADS", String(hud.threads.length)], ["LEVEL", String(hud.level)]];
  const cw = 132 * K, gap = 14 * K, tw = chips.length * cw + (chips.length - 1) * gap; let cx = W / 2 - tw / 2;
  const c2 = ease3((run.ended - 40) / 30); ctx.globalAlpha = c2;
  for (const [k2, v2] of chips) { panelBox(cx, ty + 130 * K + (1 - c2) * 20 * K, cw, 58 * K, "rgba(20,16,13,0.85)"); text(k2, cx + cw / 2, ty + 140 * K + (1 - c2) * 20 * K, 11 * K, UI.faint, { align: "center", weight: "800", spacing: 2 * K }); text(v2, cx + cw / 2, ty + 158 * K + (1 - c2) * 20 * K, 18 * K, UI.ink, { align: "center", weight: "800" }); cx += cw + gap; }
  ctx.globalAlpha = clamp01((run.ended - 70) / 20) * (0.75 + 0.25 * Math.sin(run.ended / 9));
  text("Enter / Space: fight again (next seed)   \u00b7   R: watch the replay", W / 2, ty + 218 * K, 16 * K, "#e9dccf", { align: "center", weight: "700" });
  text("seed " + run.seed, W / 2, ty + 244 * K, 12 * K, UI.faint, { align: "center", weight: "500" });
  ctx.globalAlpha = 1;
}

function render() {
  fit();
  if (titleOn) { drawTitle(); return; }
  anim.f++;
  const time = run.tick / 60 + run.ended / 60;
  const L = layout(), g = run.game, st = L.st, hud = g.hud(), turn = st.mode === "turn";
  const over = g.outcome();
  // smoothing of shown positions (render only)
  const lerpTo = (s, tx, ty, k) => { s.x += (tx - s.x) * k; s.y += (ty - s.y) * k; };
  const kL = turn ? 0.28 : 1;
  lerpTo(run.show.hero, st.hero.x, st.hero.y, kL);
  const moving = Math.hypot(st.hero.x - run.show.hero.x, st.hero.y - run.show.hero.y) > 0.05 || (!turn && run.prevHero && Math.hypot(st.hero.x - run.prevHero.x, st.hero.y - run.prevHero.y) > 0.01);
  if (run.prevHero && Math.abs(st.hero.x - run.prevHero.x) > 0.001) run.face = st.hero.x > run.prevHero.x ? 1 : -1;
  else if (turn && st.creatures[0]) run.face = st.creatures[0].x >= st.hero.x ? 1 : -1;
  run.prevHero = { x: st.hero.x, y: st.hero.y };
  for (const c of st.creatures) { run.show[c.id] = run.show[c.id] || { x: c.x, y: c.y }; lerpTo(run.show[c.id], c.x, c.y, kL); }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // backdrop: cold locker air, a warm ceiling lamp over the middle
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.4, H * 0.1, W * 0.5, H * 0.5, H * 0.95);
  bg.addColorStop(0, "#1c2532"); bg.addColorStop(1, "#05070b");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.save();
  if (run.shake > 0) ctx.translate(Math.sin(run.tick * 2.3) * run.shake * 14 * K, Math.cos(run.tick * 1.7) * run.shake * 10 * K);
  drawFloor(L, time);
  if (turn) { ctx.fillStyle = "rgba(120,170,230,0.10)"; ctx.fillRect(L.v.x, L.v.y, L.cols * L.T, L.rows * L.T); }
  g.board.draw(ctx, L.v);
  drawSpecialTiles(L, time);
  const it = turn ? g.intents.intents() : [];
  if (turn && !over) drawThreats(L, it, time);
  drawMist(L, time);
  const items = [];
  for (const c of CARCASS) items.push({ y: c.ty + 0.5, draw: () => drawCarcass(L, c, time) });
  items.push({ y: run.show.hero.y / NUMBERS.tileSize - 0.01, draw: () => drawShadow(L, run.show.hero, time, run.face, hud) });
  items.push({ y: run.show.hero.y / NUMBERS.tileSize, draw: () => drawButcher(L, run.show.hero, time, moving && !over, run.face, run.shake) });
  const adjIds = turn && !over ? g.realBoard.creaturesAdjacent() : [];
  st.creatures.forEach((c, ci) => {
    const plan = it.find((p) => p.id === c.id);
    const hpF = (hud.creatureHp[c.id] || 0) / (hud.creatureMaxHp[c.id] || 1);
    const kind = plan && !plan.countered ? plan.kind : null;
    const windup = !!(turn && !over && plan && !plan.countered && plan.tiles && plan.tiles.length && plan.left <= 1);   // anticipation pose: it strikes when this turn ends
    const sh = run.show[c.id], fl = run.flash[c.id] || 0;
    const face = c.x >= st.hero.x ? 1 : -1;
    if (adjIds.includes(c.id) && !g.screens.busy()) {   // in melee reach: a soft pulsing ring on its block
      const rx = L.v.x + c.tx * L.T, ry = L.v.y + c.ty * L.T, pu = 0.5 + 0.5 * Math.sin(time * 6);
      ctx.strokeStyle = "rgba(255,207,90," + (0.35 + 0.35 * pu) + ")"; ctx.lineWidth = Math.max(2, L.T * 0.04); rr(ctx, rx + L.T * 0.06, ry + L.T * 0.06, L.T * 0.88, L.T * 0.88, L.T * 0.1); ctx.stroke();
    }
    if (MICE.includes(c.id)) items.push({ y: sh.y / NUMBERS.tileSize, draw: () => drawMouse(L, sh, time, kind, hpF, face, ci, fl, windup) });
    else items.push({ y: sh.y / NUMBERS.tileSize, draw: () => drawSausage(L, sh, time, kind, hpF, fl, windup) });
  });
  items.sort((a, b) => a.y - b.y);
  for (const i of items) i.draw();
  // light: the warm work lamp follows the Butcher, a hanging lamp warms the middle; cold blue everywhere else
  const hx = L.v.x + run.show.hero.x * L.v.scale, hy = L.v.y + run.show.hero.y * L.v.scale;
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  const lamp = ctx.createRadialGradient(hx, hy, L.T * 0.3, hx, hy, L.T * 4.2); lamp.addColorStop(0, "rgba(255,170,90,0.18)"); lamp.addColorStop(0.5, "rgba(255,150,80,0.05)"); lamp.addColorStop(1, "rgba(255,150,80,0)");
  ctx.fillStyle = lamp; ctx.fillRect(0, 0, W, H);
  const cx0 = L.v.x + L.cols * L.T / 2, cy0 = L.v.y + L.rows * L.T * 0.3, fl0 = 0.92 + 0.08 * Math.sin(time * 7.3) * Math.sin(time * 2.1);
  const ceil = ctx.createRadialGradient(cx0, cy0, L.T * 0.2, cx0, cy0, L.T * 5); ceil.addColorStop(0, "rgba(255,210,150," + 0.07 * fl0 + ")"); ceil.addColorStop(1, "rgba(255,210,150,0)");
  ctx.fillStyle = ceil; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  drawFx(L);
  ctx.restore();
  // frost haze drifting (sin of the tick), cold edges
  for (let i = 0; i < 5; i++) {
    const fx = W * (0.15 + 0.18 * i) + Math.sin(time * 0.12 + i) * W * 0.05, fy = H * (0.25 + 0.12 * ((i * 7) % 5));
    const fog = ctx.createRadialGradient(fx, fy, 0, fx, fy, H * 0.3); fog.addColorStop(0, "rgba(190,215,240,0.03)"); fog.addColorStop(1, "rgba(190,215,240,0)");
    ctx.fillStyle = fog; ctx.fillRect(0, 0, W, H);
  }
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.92); vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(2,6,14,0.62)");
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
  if (run.hurtT > 0) { const hv = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85); hv.addColorStop(0, "rgba(160,0,0,0)"); hv.addColorStop(1, "rgba(170,10,0," + Math.min(0.5, run.hurtT) + ")"); ctx.fillStyle = hv; ctx.fillRect(0, 0, W, H); }
  // Screens: telegraph highlights + intent markers, meters, the cards (dealt and flipped here)
  g.screens.markers(over ? { board: g.realBoard, target: null, intents: [], highlights: [] } : { board: g.realBoard, target: "auto", intents: g.intents.markers(L.v), highlights: g.intents.highlights(L.v) });
  drawScreensJuiced(g, L);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawFreezeBeat(L);
  // title + mode banner
  text("OVERTHINK SURVIVORS", 28 * K, 18 * K, UI.h * K, "rgba(246,237,228,0.7)", { weight: "800", spacing: 2 * K });
  text("The Butcher  \u00b7  Meat Locker  \u00b7  slice 3.1  \u00b7  17+", 28 * K, 39 * K, UI.small * K, "rgba(194,178,164,0.62)", { weight: "500" });
  drawPanel(hud, time);
  const modeTxt = turn ? "FROZEN  \u00b7  TURN " + (st.turn + 1) : "FREE WALK";
  const mw = (turn ? 230 : 170) * K, mx = W - mw - 26 * K, my = 18 * K;
  panelBox(mx, my, mw, 36 * K, turn ? "rgba(40,70,110,0.55)" : "rgba(60,40,20,0.55)");
  ctx.strokeStyle = turn ? "rgba(150,200,255,0.55)" : "rgba(255,200,140,0.4)"; ctx.lineWidth = Math.max(1, 1.5 * K); rr(ctx, mx, my, mw, 36 * K, UI.r * K); ctx.stroke();
  text(modeTxt, mx + mw / 2, my + 9 * K, UI.h * K, turn ? "#d8ebff" : "#ffe2c2", { align: "center", weight: "800", spacing: 1.5 * K });
  // hint bar (with the onboarding lines for the first pick and the first frozen turns)
  const cardsOpen = g.screens.busy() && hud.screen && hud.screen.kind === "cards";
  let hint;
  if (over) hint = "";
  else if (g.screens.busy() && hud.screen && hud.screen.kind === "web") hint = "The web: every thread tied to you   \u00b7   any key closes";
  else if (cardsOpen && hud.count.picks <= 1) hint = "First pick: every card gives something and costs something. Costs come back as THREADS (top left).   1-" + g.screens.top().n + " to choose";
  else if (cardsOpen) hint = "Pick a card:  1-" + g.screens.top().n + "  or  \u2190 \u2192 + Enter  or click   \u00b7   the last card holds the knife   \u00b7   locked cards can't be picked";
  else if (g.screens.busy()) hint = "Pick a strike:  1 / 2  or  \u2190 \u2192 + Enter  or click it   \u00b7   Esc / right-click: back";
  else if (turn && hud.count.turns < 2) hint = "Red striped tiles get hit when the turn ends. Step off them, or step beside a creature and press Q.";
  else if (turn && adjIds.length) hint = "Q: strike the creature beside you   \u00b7   Step: WASD / arrows   \u00b7   Wait: Space   \u00b7   M: the web";
  else if (turn) hint = "Melee only: step beside a creature, then Q   \u00b7   Step: WASD / arrows   \u00b7   Wait: Space   \u00b7   M: the web";
  else hint = "Walk with WASD / arrows. Get a creature inside your range circle.   \u00b7   Gold: LOOT   \u00b7   Green: SAFE";
  if (hint) {
    ctx.font = "600 " + Math.round(UI.hint * K) + "px " + FONT; const hw = Math.min(W - 40 * K, ctx.measureText(hint).width + 36 * K);
    panelBox((W - hw) / 2, H - 50 * K, hw, 34 * K);
    text(hint, W / 2, H - 41 * K, UI.hint * K, "#f1e6da", { align: "center", shadow: false });
  }
  let py = 64 * K;
  if (turn && !over && it.length && !cardsOpen) {
    const pw = 300 * K, ph = it.length * 21 * K + 14 * K;
    panelBox(W - 26 * K - pw, py - 6 * K, pw, ph, "rgba(12,10,9,0.6)");
    py += 2 * K;
    for (const p of it) {
      const nm = NAMES[p.id] || p.id;
      text(nm + ": " + p.label + (p.countered ? " (cancelled)" : p.left > 1 ? " \u2014 springs next turn!" : ""), W - 38 * K, py, UI.label * K, p.countered ? "#a7b0bc" : p.left > 1 ? "#ffcf7a" : p.tiles.length ? "#ffb4a3" : "#cdd6e2", { align: "right", weight: "600" });
      py += 21 * K;
    }
  }
  // fight log toasts (right side)
  let ty = Math.max(py, 90 * K) + 12 * K;
  for (const t of run.toasts) { const a = Math.min(1, (4.5 - t.t) / 0.8) * Math.min(1, t.t / 0.15); ctx.globalAlpha = a; text(t.text, W - 26 * K + (1 - Math.min(1, t.t / 0.2)) * 20 * K, ty, UI.small * K + K, "#e9dccf", { align: "right", weight: "500" }); ty += 20 * K; }
  ctx.globalAlpha = 1;
  if (run.replaying) text("REPLAY (same seed, same presses)", W / 2, 18 * K, 14 * K, "#9fd3ff", { align: "center", weight: "700" });
  if (over) drawEndCard(over, st, hud);
}

// ------------------------------------------------------------------ title screen: OVERTHINK SURVIVORS, 17+, a tagline, Press Enter, the controls, and the Butcher in the tub
let titleT = 0;
function drawTub(cx, cy, s, time) {
  // the shadow waits behind the tub
  ctx.save(); ctx.globalAlpha = 0.35 + 0.1 * Math.sin(time * 1.6); ctx.translate(cx + s * 1.25, cy - s * 0.55); ctx.scale(s / 90, s / 90);
  const cloak = ctx.createLinearGradient(0, -80, 0, 60); cloak.addColorStop(0, "#1c1e2c"); cloak.addColorStop(1, "rgba(12,12,20,0)");
  ctx.fillStyle = cloak; ctx.beginPath(); ctx.moveTo(-34, 60); ctx.quadraticCurveTo(-42, -55, 0, -78); ctx.quadraticCurveTo(42, -55, 34, 60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#05050a"; ctx.beginPath(); ctx.ellipse(0, -42, 17, 21, 0, 0, 7); ctx.fill();
  ctx.shadowColor = "#aab4ff"; ctx.shadowBlur = 10; ctx.fillStyle = "rgba(205,215,255,0.9)"; ctx.beginPath(); ctx.arc(-6, -44, 2.4, 0, 7); ctx.arc(6, -44, 2.4, 0, 7); ctx.fill();
  ctx.restore();
  const bob = Math.sin(time * 1.4) * s * 0.03, tilt = Math.sin(time * 1.1) * 0.03;
  ctx.save(); ctx.translate(cx, cy + bob); ctx.rotate(tilt);
  // water ring on the floor
  ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath(); ctx.ellipse(0, s * 0.62, s * 1.15, s * 0.2, 0, 0, 7); ctx.fill();
  // back rim + water
  ctx.fillStyle = "#5a3820"; ctx.beginPath(); ctx.ellipse(0, -s * 0.1, s, s * 0.26, 0, 0, 7); ctx.fill();
  const wg = ctx.createLinearGradient(0, -s * 0.3, 0, s * 0.1); wg.addColorStop(0, "#9fc4d8"); wg.addColorStop(1, "#35566a");
  ctx.fillStyle = wg; ctx.beginPath(); ctx.ellipse(0, -s * 0.08, s * 0.9, s * 0.2, 0, 0, 7); ctx.fill();
  // the Butcher, up to his chest in it, cleaver raised
  ctx.save(); ctx.translate(-s * 0.1, -s * 0.2);
  ctx.fillStyle = "#3b5a7a"; rr(ctx, -s * 0.32, -s * 0.22, s * 0.64, s * 0.34, s * 0.16); ctx.fill();
  ctx.fillStyle = "#f2ece2"; rr(ctx, -s * 0.22, -s * 0.14, s * 0.44, s * 0.28, s * 0.08); ctx.fill();
  ctx.fillStyle = "rgba(150,30,30,0.5)"; ctx.beginPath(); ctx.ellipse(s * 0.06, -s * 0.02, s * 0.06, s * 0.04, 0.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#f0c7a0"; ctx.beginPath(); ctx.arc(0, -s * 0.4, s * 0.21, 0, 7); ctx.fill();
  ctx.fillStyle = "#5a3a28"; ctx.beginPath(); ctx.ellipse(0, -s * 0.3, s * 0.15, s * 0.06, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = "#1b1410"; ctx.beginPath(); ctx.arc(s * 0.08, -s * 0.44, s * 0.026, 0, 7); ctx.arc(-s * 0.06, -s * 0.44, s * 0.026, 0, 7); ctx.fill();
  ctx.fillStyle = "#fbf7f0"; rr(ctx, -s * 0.2, -s * 0.68, s * 0.4, s * 0.14, s * 0.05); ctx.fill();
  ctx.save(); ctx.translate(s * 0.3, -s * 0.12); ctx.rotate(0.45 + Math.sin(time * 2) * 0.06);
  ctx.fillStyle = "#3b5a7a"; rr(ctx, -s * 0.05, -s * 0.3, s * 0.1, s * 0.32, s * 0.05); ctx.fill();
  ctx.fillStyle = "#5b3b22"; rr(ctx, -s * 0.03, -s * 0.48, s * 0.06, s * 0.2, s * 0.02); ctx.fill();
  const bl = ctx.createLinearGradient(0, -s * 0.75, s * 0.25, -s * 0.5); bl.addColorStop(0, "#f4f8fc"); bl.addColorStop(1, "#8a9aaa");
  ctx.fillStyle = bl; rr(ctx, -s * 0.05, -s * 0.76, s * 0.3, s * 0.3, s * 0.03); ctx.fill();
  ctx.restore();
  ctx.restore();
  // water line in front of him, ripples, bubbles
  ctx.fillStyle = "rgba(120,170,200,0.65)"; ctx.beginPath(); ctx.ellipse(0, -s * 0.02, s * 0.9, s * 0.13, 0, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = "rgba(220,240,255,0.5)"; ctx.lineWidth = Math.max(1, s * 0.012);
  for (let i = 0; i < 3; i++) { const k = (time * 0.5 + i / 3) % 1; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(-s * 0.1, -s * 0.06, s * (0.35 + k * 0.5), s * (0.06 + k * 0.08), 0, 0, 7); ctx.stroke(); }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 5; i++) { const k = (time * 0.35 + i * 0.21) % 1; ctx.strokeStyle = "rgba(230,245,255," + (1 - k) * 0.7 + ")"; ctx.beginPath(); ctx.arc(-s * 0.6 + i * s * 0.28, -s * 0.12 - k * s * 0.5, s * (0.02 + 0.015 * (i % 2)), 0, 7); ctx.stroke(); }
  // the tub: staves + iron bands
  ctx.save(); ctx.beginPath(); ctx.moveTo(-s, -s * 0.1); ctx.lineTo(-s * 0.82, s * 0.55); ctx.quadraticCurveTo(0, s * 0.78, s * 0.82, s * 0.55); ctx.lineTo(s, -s * 0.1); ctx.quadraticCurveTo(0, s * 0.18, -s, -s * 0.1); ctx.closePath();
  const tg = ctx.createLinearGradient(-s, 0, s, 0); tg.addColorStop(0, "#4a2c18"); tg.addColorStop(0.35, "#9a6438"); tg.addColorStop(0.7, "#7a4a28"); tg.addColorStop(1, "#3a2010");
  ctx.fillStyle = tg; ctx.fill(); ctx.clip();
  ctx.strokeStyle = "rgba(30,15,8,0.55)"; ctx.lineWidth = Math.max(1, s * 0.012);
  for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.16, -s * 0.2); ctx.lineTo(i * s * 0.14, s * 0.8); ctx.stroke(); }
  for (const yb of [0.08, 0.42]) { ctx.fillStyle = "#3a3f46"; ctx.fillRect(-s, s * yb, s * 2, s * 0.06); ctx.fillStyle = "rgba(200,220,240,0.25)"; ctx.fillRect(-s, s * yb, s * 2, s * 0.012); }
  ctx.restore();
  ctx.strokeStyle = "rgba(160,205,255,0.4)"; ctx.lineWidth = Math.max(1.5, s * 0.015); ctx.beginPath(); ctx.ellipse(0, -s * 0.1, s, s * 0.26, 0, Math.PI * 0.95, Math.PI * 1.6); ctx.stroke();   // cold rim
  ctx.restore();
}
function drawTitle() {
  titleT += 1 / 60;
  const time = titleT;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const bg = ctx.createRadialGradient(W * 0.32, H * 0.42, H * 0.05, W * 0.5, H * 0.5, H * 1.0); bg.addColorStop(0, "#2a2a30"); bg.addColorStop(0.5, "#11151d"); bg.addColorStop(1, "#040508");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // floor tiles in perspective and the hanging lamp
  ctx.save(); ctx.globalAlpha = 0.22; ctx.strokeStyle = "#8a6a50"; ctx.lineWidth = Math.max(1, K);
  for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(W * 0.32 + i * 30 * K, H * 0.66); ctx.lineTo(W * 0.32 + i * 140 * K, H); ctx.stroke(); }
  for (let j = 0; j < 6; j++) { const yy = H * 0.66 + Math.pow(j / 6, 1.6) * H * 0.34; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); }
  ctx.restore();
  const lx = W * 0.32, fl = 0.9 + 0.1 * Math.sin(time * 9) * Math.sin(time * 2.7);
  ctx.strokeStyle = "rgba(160,170,180,0.5)"; ctx.lineWidth = Math.max(1, 2 * K); ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, H * 0.12); ctx.stroke();
  ctx.fillStyle = "#2a2d33"; ctx.beginPath(); ctx.moveTo(lx - 30 * K, H * 0.15); ctx.lineTo(lx + 30 * K, H * 0.15); ctx.lineTo(lx + 12 * K, H * 0.115); ctx.lineTo(lx - 12 * K, H * 0.115); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  const cone = ctx.createLinearGradient(0, H * 0.15, 0, H * 0.75); cone.addColorStop(0, "rgba(255,200,130," + 0.22 * fl + ")"); cone.addColorStop(1, "rgba(255,200,130,0)");
  ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(lx - 30 * K, H * 0.15); ctx.lineTo(lx + 30 * K, H * 0.15); ctx.lineTo(lx + 260 * K, H * 0.78); ctx.lineTo(lx - 260 * K, H * 0.78); ctx.closePath(); ctx.fill();
  const pool = ctx.createRadialGradient(lx, H * 0.7, 10 * K, lx, H * 0.7, 300 * K); pool.addColorStop(0, "rgba(255,190,120," + 0.18 * fl + ")"); pool.addColorStop(1, "rgba(255,190,120,0)");
  ctx.fillStyle = pool; ctx.fillRect(0, 0, W, H); ctx.restore();
  drawTub(lx, H * 0.64, 150 * K, time);
  // mist along the floor
  for (let i = 0; i < 6; i++) { const fx = ((i * 0.2 + time * 0.02) % 1.2 - 0.1) * W, fy = H * (0.78 + 0.04 * (i % 3)); const fog = ctx.createRadialGradient(fx, fy, 0, fx, fy, 260 * K); fog.addColorStop(0, "rgba(200,222,245,0.07)"); fog.addColorStop(1, "rgba(200,222,245,0)"); ctx.fillStyle = fog; ctx.fillRect(0, 0, W, H); }
  // title block (right)
  const tx = W * 0.56, a = ease3(time / 1.2);
  ctx.globalAlpha = a;
  ctx.font = "900 " + Math.round(100 * K) + "px " + FONT; if ("letterSpacing" in ctx) ctx.letterSpacing = (6 * K) + "px";
  const tsz = Math.min(76 * K, 100 * K * (W - tx - 40 * K) / Math.max(1, ctx.measureText("OVERTHINK").width)); if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  text("OVERTHINK", tx, H * 0.17, tsz, "#f6ede4", { weight: "900", spacing: 6 * K });
  text("SURVIVORS", tx, H * 0.17 + tsz * 1.05, tsz, "#ff9a6b", { weight: "900", spacing: 6 * K });
  panelBox(tx, H * 0.17 + 190 * K, 54 * K, 30 * K, "rgba(150,30,25,0.85)"); text("17+", tx + 27 * K, H * 0.17 + 196 * K, 15 * K, "#fff2e8", { align: "center", weight: "900" });
  text("Parody. Dark nursery rhymes, cartoon gore.", tx + 66 * K, H * 0.17 + 197 * K, 14 * K, UI.dim, { weight: "500" });
  text("Pick a card. Any card. It will remember.", tx, H * 0.17 + 236 * K, 24 * K, "#e9dccf", { italic: true, weight: "500", font: "Georgia, 'DejaVu Serif', serif" });
  // controls card
  const cy = H * 0.17 + 288 * K, cw = 380 * K, rows = [["WASD / arrows", "walk; in a freeze, step 1 block"], ["Space", "wait a turn (+1 breath)"], ["Q", "target the creature beside you"], ["1-6 / Enter", "pick a card"], ["M", "the web: every thread you tied"], ["Esc  \u00b7  R", "back  \u00b7  replay a finished fight"]];
  panelBox(tx, cy, cw, 20 * K + rows.length * 26 * K + 12 * K);
  rows.forEach(([k2, v2], i) => { const yy = cy + 16 * K + i * 26 * K; ctx.font = "800 " + Math.round(13 * K) + "px " + FONT; const kw = ctx.measureText(k2).width + 16 * K; ctx.fillStyle = "rgba(255,226,196,0.12)"; rr(ctx, tx + 16 * K, yy - 3 * K, kw, 22 * K, 6 * K); ctx.fill(); text(k2, tx + 24 * K, yy, 13 * K, "#ffe2c2", { weight: "800", shadow: false }); text(v2, tx + 150 * K, yy, 13 * K, UI.dim, { weight: "500" }); });
  ctx.globalAlpha = clamp01((time - 0.8) / 0.5) * (0.6 + 0.4 * Math.sin(time * 3.2));
  text("PRESS ENTER", tx + cw / 2, H * 0.88, 26 * K, "#fff2e8", { align: "center", weight: "900", spacing: 6 * K });
  ctx.globalAlpha = 1;
  text("Splazetown  \u00b7  Milestone 1, slice 3.1  \u00b7  built by Grok Bot (Newmann)", 28 * K, H - 30 * K, 12 * K, UI.faint, { weight: "500" });
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95); vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(0,0,0,0.6)"); ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}

// ------------------------------------------------------------------ modes: live, #shot=free|turn (fixed frames for screenshots), #probe (self-checks)
window.__SLICE__ = { get run() { return run; }, get title() { return titleOn; }, errors, NUMBERS };
function runScripted(seed, script) {
  // a separate Input fed directly (no listeners) + a fresh Replay tape: plays a key script, returns hashes + the Replay code
  const inp = createInput(SLICE_CONTROLS);
  const tapes = createReplay({ input: inp, seed });
  tapes.record();
  const game = makeGame({ seed, input: inp, tapes });
  for (const keys of script) { for (const k of keys.down || []) inp.feed({ type: "keydown", code: k }); for (const k of keys.up || []) inp.feed({ type: "keyup", code: k }); game.step(DT); if (game.outcome()) break; }
  const code = tapes.stop();
  return { code, hash: game.board.hash() + "|" + game.intents.hash() + "|" + JSON.stringify(game.deck.toJSON()) + "|" + JSON.stringify(game.hud()), outcome: game.outcome(), turn: game.board.turn() };
}
function replayCode(seed, code) {
  const inp = createInput(SLICE_CONTROLS);
  const tapes = createReplay({ input: inp, seed });
  tapes.play(code);
  const game = makeGame({ seed, input: inp, tapes });
  for (let i = 0; i < 20000 && !game.outcome(); i++) game.step(DT);
  return { hash: game.board.hash() + "|" + game.intents.hash() + "|" + JSON.stringify(game.deck.toJSON()) + "|" + JSON.stringify(game.hud()), outcome: game.outcome(), turn: game.board.turn() };
}
/** A fixed press script: walk right/down until frozen, then Q + strike 1, else wait; repeats. */
function demoScript() {
  const s = [];
  for (let i = 0; i < 260; i++) s.push(i === 0 ? { down: ["ArrowRight", "ArrowDown"] } : {});
  s.push({ up: ["ArrowRight", "ArrowDown"] });
  for (let r = 0; r < 40; r++) { s.push({ down: ["KeyQ"] }, { up: ["KeyQ"] }, { down: ["Digit1"] }, { up: ["Digit1"] }, {}, {}, { down: ["Space"] }, { up: ["Space"] }, {}); }
  return s;
}

/** A tiny scripted "player" for the self-tests and screenshots: strike when something is beside him, else step toward the nearest creature. */
const PREFER = ["take-gems", "whetstone", "reckless", "deep-breath", "cleaver-oil", "run", "push-on"];
function cardKey(g) {
  const sc = g.hud().screen;
  if (!sc || sc.kind !== "cards") return "Digit1";
  for (const id of PREFER) { const i = sc.cards.findIndex((c) => c.id === id); if (i >= 0) return "Digit" + (i + 1); }
  return "Digit1";
}
function nextKey(g) {
  const st = g.board.state(), h = st.hero;
  if (g.screens.busy()) return cardKey(g);
  // red tiles under him? step to a reachable tile no plan hits this turn (closest to a creature), if there is one
  const hot = new Set(); for (const p of g.intents.intents()) if (!p.countered && p.left <= 1) for (const [x, y] of p.tiles || []) hot.add(x + "," + y);
  if (hot.has(h.tx + "," + h.ty)) {
    let bk = null, bd = 1e9;
    for (const [k, dx, dy] of [["ArrowUp", 0, -1], ["ArrowRight", 1, 0], ["ArrowDown", 0, 1], ["ArrowLeft", -1, 0]]) {
      const tx = h.tx + dx, ty = h.ty + dy;
      if (!g.board.reachable().some((r) => r.tx === tx && r.ty === ty) || hot.has(tx + "," + ty)) continue;
      const d = Math.min(...st.creatures.map((c) => Math.abs(c.tx - tx) + Math.abs(c.ty - ty)));
      if (d < bd) { bd = d; bk = k; }
    }
    if (bk) return bk;
  }
  if (g.realBoard.creaturesAdjacent().length) return "KeyQ";
  if (!st.creatures.length) return "Space";
  let best = null, bd = 1e9;
  for (const c of st.creatures) { const d = Math.abs(c.tx - h.tx) + Math.abs(c.ty - h.ty); if (d < bd) { bd = d; best = c; } }
  const reach = g.board.reachable();
  let bk = null, bs = bd;
  for (const [k, dx, dy] of [["ArrowUp", 0, -1], ["ArrowRight", 1, 0], ["ArrowDown", 0, 1], ["ArrowLeft", -1, 0]]) {
    if (!reach.some((r) => r.tx === h.tx + dx && r.ty === h.ty + dy)) continue;
    const d = Math.abs(best.tx - (h.tx + dx)) + Math.abs(best.ty - (h.ty + dy));
    if (d < bs) { bs = d; bk = k; }
  }
  return bk || "Space";
}
function stepShot(kind) {
  // drive the live game with fed presses, deterministically, then freeze the picture
  const g = () => run.game;
  if (kind === "title") { titleOn = true; for (let j = 0; j < 150; j++) render(); return; }
  if (kind === "freeze" || kind === "end") {   // extra frames for the README: the freeze beat, and the end card
    const press = (k) => { input.feed({ type: "keydown", code: k }); logic(); input.feed({ type: "keyup", code: k }); for (let j = 0; j < 20; j++) logic(); };
    input.feed({ type: "keydown", code: "ArrowRight" }); input.feed({ type: "keydown", code: "ArrowDown" });
    let i = 0; while (g().board.mode() !== "turn" && i++ < 3000) logic();
    input.feed({ type: "keyup", code: "ArrowRight" }); input.feed({ type: "keyup", code: "ArrowDown" });
    if (kind === "freeze") { for (let j = 0; j < 14; j++) logic(); for (let j = 0; j < 4; j++) render(); return; }
    for (let n = 0; n < 200 && !g().outcome(); n++) press(nextKey(g()));
    for (let j = 0; j < 110; j++) logic();
    for (let j = 0; j < 10; j++) render(); return;
  }
  if (kind === "free") {
    input.feed({ type: "keydown", code: "ArrowRight" });
    for (let i = 0; i < 80; i++) logic();
    input.feed({ type: "keyup", code: "ArrowRight" });
  } else {
    input.feed({ type: "keydown", code: "ArrowRight" }); input.feed({ type: "keydown", code: "ArrowDown" });
    let i = 0;
    while (g().board.mode() !== "turn" && i++ < 3000) logic();
    input.feed({ type: "keyup", code: "ArrowRight" }); input.feed({ type: "keyup", code: "ArrowDown" });
    for (let j = 0; j < 30; j++) logic();
    // the freeze opens "How do you face it?": take Reckless if it's offered (a thread), else the first card
    const press = (k) => { input.feed({ type: "keydown", code: k }); logic(); input.feed({ type: "keyup", code: k }); for (let j = 0; j < 20; j++) logic(); };
    const sc = () => g().hud().screen;
    const isPick = () => g().screens.busy() && sc() && sc().kind === "cards";
    if (isPick()) { const i = sc().cards.findIndex((c) => c.id === "reckless"); press("Digit" + (i >= 0 ? i + 1 : 1)); }
    // fight on (step toward the nearest creature, strike when beside one) until the next 3-card pick comes up
    for (let n = 0; n < 60 && !g().outcome() && !isPick(); n++) press(g().screens.busy() ? "Digit1" : nextKey(g()));
    // HOLD THE KNIFE on it (the last live card), wait one turn, and it comes back bigger: that's the picture
    if (isPick()) press("Digit" + sc().cards.length);
    for (let n = 0; n < 6 && !g().outcome() && !isPick(); n++) press("Space");
  }
  for (let j = 0; j < 70; j++) render();
}

if (SHOT) {
  stepShot(SHOT);
  document.title = "SHOT " + SHOT + " " + JSON.stringify({ mode: run.game.board.mode(), busy: run.game.screens.busy(), errors: errors.length, errorList: errors.slice(0, 2) });
} else if (PROBE) {
  const out = { errors: 0 };
  try {
    const a = runScripted(1, demoScript()), b = runScripted(1, demoScript());
    out.sameTwice = a.hash === b.hash; out.outcome = a.outcome; out.turns = a.turn;
    const p = replayCode(1, a.code);
    out.replaySame = p.hash === a.hash; out.codeLen = a.code.length;
    const c = runScripted(2, demoScript()); out.otherSeedDiffers = c.hash !== a.hash;
    // live loop smoke: 120 logic ticks + render, walk into the freeze, open the strike card
    stepShot("turn");
    out.liveMode = run.game.board.mode(); out.strikeOpen = run.game.screens.busy(); { const h = run.game.hud(); out.pickOpen = !!(h.screen && h.screen.kind === "cards" && h.screen.cards.length >= 3); out.threads = h.threads.length; }
    out.intent = (run.game.intents.intents()[0] || {}).label || null;
    out.screenProblems = run.game.screens.problems().length; out.boardProblems = run.game.board.problems().length;
    // every pick card's text fits (no "…" trim) at 1280x720 with 3, 4 or 5 cards and stakes 0-2 (the real canvas measures the text)
    out.clipped = [];
    for (const n of [3, 4, 5]) for (const sk of [0, 1, 2]) for (const id of Object.keys(PICKS)) {
      const sc = createScreens({ width: 1280, height: 720, art: iconArt }); sc.style({ font: FONT });
      const c = PICKS[id], card = { id, name: c.name + (sk ? " +" + sk : ""), family: "stance", tags: c.tag ? [c.tag] : [], art: "pick:" + id, text: c.text(sk, { gems: 4, purse: 0, debt: 3 }) + (c.price ? " Price " + c.price + ": ON CREDIT." : "") };
      const items = [{ card }]; for (let i = 1; i < n; i++) items.push({ card: { id: "x" + i, name: "Hold the Knife", family: "refuse", text: "x", art: "pick:hold-knife" } });
      sc.openCards(items, { title: "It drops gems  (held 2x: stakes +2)" });
      const cv = document.createElement("canvas"); cv.width = 1280; cv.height = 720; sc.draw(cv.getContext("2d"), {});
      const lay = sc.layout({ width: 1280, height: 720 });
      if ((lay.texts || []).some((t) => /\u2026/.test(t.text || t.s || ""))) out.clipped.push(n + "/" + sk + "/" + id);
    }
  } catch (e) { noteError("probe", e); }
  out.errors = errors.length; out.errorList = errors.slice(0, 3);
  document.title = "PROBE " + JSON.stringify(out);
} else {
  if (LIVE) {
    // press like a player through window KeyboardEvents (the same listeners a real keyboard reaches)
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    const out = { phases: [], strikes: 0 };
    let step = 0, held = false;
    const tick = () => {
      const g = run.game, mode = g.board.mode();
      if (g.outcome()) {
        if (!out.outcome) { out.outcome = g.outcome(); out.turns = g.board.turn(); out.hash = g.board.hash() + g.intents.hash(); const c = g.hud().count; out.triggers = c.byTrigger; out.picks = c.picks; out.holds = c.holds; }
        if (!out.replayed && run.ended > 30) { key("keydown", "KeyR"); setTimeout(() => key("keyup", "KeyR"), 50); out.replayed = true; }
        else if (out.replayed && run.replaying && !out.restarted && run.ended > 30) {
          out.replaySame = g.board.hash() + g.intents.hash() === out.hash && g.outcome() === out.outcome;
          key("keydown", "Enter"); setTimeout(() => key("keyup", "Enter"), 50); out.restarted = true;
        }
      } else if (out.restarted && !run.replaying) {
        out.newSeed = run.seed; out.newMode = g.board.mode(); out.errors = errors.length;
        document.title = "LIVE " + JSON.stringify(out); return;
      } else if (run.replaying) { /* the replay plays itself */
      } else if (mode === "free") { if (!held) { key("keydown", "ArrowRight"); held = true; out.phases.push("free"); } }
      else {
        if (held) { key("keyup", "ArrowRight"); held = false; out.phases.push("turn"); }
        const sc = g.hud().screen;
        if (sc && sc.kind === "web") out.web = true;
        let k = nextKey(g);
        // this live player detours for the LOOT parcel first (so the run also hits the loot pick)
        if (!g.screens.busy() && !g.realBoard.creaturesAdjacent().length && g.realBoard.tileType(6, 1) === "loot") {
          const h = g.board.hero(), reach = g.board.reachable(); let bs = Math.abs(6 - h.tx) + Math.abs(1 - h.ty);
          for (const [kk, dx, dy] of [["ArrowUp", 0, -1], ["ArrowRight", 1, 0], ["ArrowDown", 0, 1], ["ArrowLeft", -1, 0]]) { if (!reach.some((r) => r.tx === h.tx + dx && r.ty === h.ty + dy)) continue; const d = Math.abs(6 - h.tx - dx) + Math.abs(1 - h.ty - dy); if (d < bs) { bs = d; k = kk; } }
        }
        if (!out.webTried && !g.screens.busy() && g.board.turn() >= 2) { k = "KeyM"; out.webTried = true; }
        if (g.screens.busy() && sc && sc.kind === "strike") out.strikes++;
        key("keydown", k); setTimeout(() => key("keyup", k), 40);
      }
      setTimeout(tick, 150);
    };
    setTimeout(tick, 300);
  }
  loop.on("logic", logic);
  loop.on("render", render);
  loop.start();
  canvas.focus();
}
