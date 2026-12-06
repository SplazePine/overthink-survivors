// Autistic Survivors - Milestone 1, slice 3: CHOICES (3-card picks + threads) on the slice 2 fight (PROPOSED, not DONE). Browser host: SplazeLoop (block 1) runs fixed 60 Hz
// logic, Input (block 5) + Replay v1 feed the slice (slice-game.js), and this file paints the meat locker.
// GAME-SIDE GLUE: the art (BIG chopping blocks, carcasses, SAFE + LOOT tiles, the Butcher, his hooded shadow, the Sausage Link, the blind mice),
// painted-style card art, the threads panel, lighting, banners, the end card.
// No unseeded random: ambient motion is sin() of the tick, no audio (HELD), no mesh / rig / image-to-3D.
import { createLoop } from "./lib/splazeloop.js";
import { createInput } from "./lib/input-system.js";
import { createReplay } from "./lib/replay-system.js";
import { makeSliceGame, carcassTiles, NUMBERS, SLICE_CONTROLS, NAMES, MICE } from "./slice-game.js";

const canvas = document.getElementById("game");
const statusEl = document.getElementById("status");
const ctx = canvas.getContext("2d");
const DT = 1 / 60;
const errors = [];
const noteError = (where, err) => { errors.push({ where, message: err && err.message ? err.message : String(err) }); statusEl.textContent = "error: " + errors[errors.length - 1].message; };
window.addEventListener("error", (e) => noteError("window", e.error || e.message));
window.addEventListener("unhandledrejection", (e) => noteError("promise", e.reason));
const params = new URLSearchParams((location.hash || "").replace(/^#/, ""));
const SHOT = params.get("shot");            // free | turn
const PROBE = params.has("probe");
const LIVE = params.has("live");          // live-loop self-test: real KeyboardEvents on window, the real SplazeLoop
const FONT = "'Segoe UI', 'DejaVu Sans', system-ui, sans-serif";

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
  const r = { seed, tapes, game, code: null, replaying: !!code, tick: 0, ended: 0, show: {}, face: 1, shake: 0, lastHp: game.hud().hp, lastCHp: null, toasts: [], logN: 0 };
  const st = game.board.state();
  r.show.hero = { x: st.hero.x, y: st.hero.y };
  for (const cr of st.creatures) r.show[cr.id] = { x: cr.x, y: cr.y };
  return r;
}
function styleTools(game) {
  game.board.style({ wall: "rgba(0,0,0,0)", grid: "rgba(255,236,214,0.07)", reach: "rgba(255,206,140,0.15)", reachEdge: "rgba(255,214,160,0.55)",
    range: "rgba(255,190,120,0.55)", rangeFill: "rgba(255,190,120,0.045)", rangeWidth: 2, target: "#ffcf5a", safe: "rgba(120,220,170,0.3)" });
  game.screens.style({ font: FONT, panel: "#16120f", panel2: "#211a15", edge: "#5a4334", text: "#f6ede4", dim: "#c2b2a4", accent: "#ffb36b", target: "#ffcf5a",
    family: { strike: "#ff7a59", upgrade: "#8fd8ff", stance: "#ffb36b", spoils: "#7fe0a8", loot: "#ffd166", gasp: "#ff9a7a", shadow: "#b9a6ff", refuse: "#e8f0ff" }, meterFill: "#ffb36b", meterBack: "#2b221c", meterEmpty: "#3e3129", veilLight: "rgba(8,10,16,0.22)" });
}
let seedNext = 1;
run = newRun(seedNext);

// ------------------------------------------------------------------ fixed-tick logic (SplazeLoop)
const loop = createLoop({ hz: 60, maxSteps: 8, seed: 7 });
function logic() {
  const g = run.game;
  if (!g.outcome()) {
    g.step(DT);
    run.tick++;
    const hud = g.hud();
    if (hud.hp < run.lastHp) run.shake = 0.35;
    run.lastHp = hud.hp;
    if (hud.log.length && hud.log[hud.log.length - 1] !== run.lastLog) { run.lastLog = hud.log[hud.log.length - 1]; run.toasts.push({ text: run.lastLog.text, t: 0 }); if (run.toasts.length > 3) run.toasts.shift(); }
    if (g.outcome() && !run.replaying) run.code = run.tapes.stop();
  } else {
    run.ended++;
    input.step();
    if (run.ended < 20) { /* let the last press settle */ }
    else if (input.pressed("cms-confirm") || input.pressed("wait")) { seedNext++; run = newRun(seedNext); }
    else if (run.code && input.pressed("replay")) { const code = run.code; const seed = run.seed; run = newRun(seed, code); run.code = code; }
  }
  for (const t of run.toasts) t.t += DT;
  run.toasts = run.toasts.filter((t) => t.t < 4.5);
  if (run.shake > 0) run.shake = Math.max(0, run.shake - DT);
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
  const sway = Math.sin(time * 0.9 + c.tx * 1.7 + c.ty) * 0.06;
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
  ctx.restore();
}
function drawSausage(L, p, time, kind, hpFrac, hurt) {
  const maxHp = NUMBERS.sausageHp;
  const { T, v } = L, x = v.x + p.x * v.scale, y = v.y + p.y * v.scale;
  ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.beginPath(); ctx.ellipse(x, y + T * 0.3, T * 0.46, T * 0.13, 0, 0, 7); ctx.fill();
  const coiled = kind === "coil";
  const n = 4, segs = [];
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1);
    if (coiled) { const a = f * Math.PI * 1.6 + time * 1.5; segs.push([Math.cos(a) * T * 0.22, Math.sin(a) * T * 0.16 - T * 0.05]); }
    else segs.push([(f - 0.5) * T * 0.75, Math.sin(time * 4 + f * 3.2) * T * 0.09 - T * 0.06]);
  }
  ctx.save(); ctx.translate(x + (hurt > 0 ? Math.sin(time * 80) * T * 0.03 : 0), y); ctx.scale(1.1, 1.1);
  if (coiled) { ctx.strokeStyle = "rgba(255,179,71," + (0.35 + 0.25 * Math.sin(time * 8)) + ")"; ctx.lineWidth = T * 0.04; ctx.beginPath(); ctx.arc(0, -T * 0.05, T * 0.42, 0, 7); ctx.stroke(); }
  for (let i = 0; i < n; i++) {
    const [sx, sy] = segs[i], nx = segs[Math.min(n - 1, i + 1)], px = segs[Math.max(0, i - 1)];
    const ang = Math.atan2(nx[1] - px[1], nx[0] - px[0]);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, -T * 0.13, 0, T * 0.13); g.addColorStop(0, "#d9785a"); g.addColorStop(0.5, "#a8452f"); g.addColorStop(1, "#6e2a1d");
    ctx.fillStyle = g; rr(ctx, -T * 0.15, -T * 0.12, T * 0.3, T * 0.24, T * 0.12); ctx.fill();
    ctx.fillStyle = "rgba(255,235,220,0.45)"; ctx.beginPath(); ctx.ellipse(-T * 0.02, -T * 0.06, T * 0.08, T * 0.025, 0, 0, 7); ctx.fill();
    ctx.restore();
    if (i < n - 1) { ctx.fillStyle = "#e8d8b0"; ctx.beginPath(); ctx.arc((sx + nx[0]) / 2, (sy + nx[1]) / 2, T * 0.035, 0, 7); ctx.fill(); }
  }
  // the head end: two little worried eyes (dread 0: more silly than scary)
  const [hx, hy] = segs[n - 1];
  ctx.fillStyle = "#fff8ef"; ctx.beginPath(); ctx.arc(hx + T * 0.03, hy - T * 0.04, T * 0.045, 0, 7); ctx.arc(hx + T * 0.11, hy - T * 0.03, T * 0.04, 0, 7); ctx.fill();
  ctx.fillStyle = "#1a0f0c"; ctx.beginPath(); ctx.arc(hx + T * 0.045, hy - T * 0.035, T * 0.02, 0, 7); ctx.arc(hx + T * 0.12, hy - T * 0.025, T * 0.018, 0, 7); ctx.fill();
  ctx.restore();
  // HP pips above it
  const max = maxHp, left = Math.round(hpFrac * max), pw = T * 0.11, gap = T * 0.03, tw = max * pw + (max - 1) * gap;
  for (let i = 0; i < max; i++) { ctx.fillStyle = i < left ? "#ff7a59" : "rgba(255,255,255,0.16)"; rr(ctx, x - tw / 2 + i * (pw + gap), y - T * 0.52, pw, T * 0.07, T * 0.03); ctx.fill(); }
}
function drawMouse(L, p, time, kind, hpFrac, face, idx) {
  const { T, v } = L, x = v.x + p.x * v.scale, y = v.y + p.y * v.scale;
  const run_ = kind && kind.startsWith("scurry"), bite = kind === "nibble";
  const bob = run_ ? Math.abs(Math.sin(time * 14 + idx)) * T * 0.04 : Math.sin(time * 3 + idx * 2) * T * 0.01;
  ctx.fillStyle = "rgba(0,0,0,0.36)"; ctx.beginPath(); ctx.ellipse(x, y + T * 0.24, T * 0.26, T * 0.08, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(face, 1);
  // tail
  ctx.strokeStyle = "#d9a4a0"; ctx.lineWidth = Math.max(1.5, T * 0.025); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-T * 0.24, T * 0.08); ctx.bezierCurveTo(-T * 0.4, T * 0.16, -T * 0.34, -T * 0.06, -T * 0.46, T * 0.02 + Math.sin(time * 6 + idx) * T * 0.04); ctx.stroke();
  // body
  const g = ctx.createLinearGradient(0, -T * 0.2, 0, T * 0.2); g.addColorStop(0, "#b9b4b0"); g.addColorStop(1, "#7d7874");
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, T * 0.04, T * 0.27, T * 0.18, 0, 0, 7); ctx.fill();
  // head, ears
  ctx.beginPath(); ctx.ellipse(T * 0.22, -T * 0.01, T * 0.14, T * 0.11, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#e0b5b1"; ctx.beginPath(); ctx.arc(T * 0.17, -T * 0.13, T * 0.07, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(T * 0.06, -T * 0.1, T * 0.06, 0, 7); ctx.fill();
  // little round sunglasses: they are blind
  ctx.fillStyle = "#14110f"; ctx.beginPath(); ctx.arc(T * 0.25, -T * 0.03, T * 0.04, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(T * 0.17, -T * 0.02, T * 0.035, 0, 7); ctx.fill();
  ctx.strokeStyle = "#14110f"; ctx.lineWidth = Math.max(1, T * 0.012); ctx.beginPath(); ctx.moveTo(T * 0.2, -T * 0.025); ctx.lineTo(T * 0.215, -T * 0.03); ctx.stroke();
  // nose + whiskers
  ctx.fillStyle = "#e58a8a"; ctx.beginPath(); ctx.arc(T * 0.35, T * 0.0, T * 0.022, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.beginPath(); ctx.moveTo(T * 0.33, T * 0.02); ctx.lineTo(T * 0.43, T * 0.05); ctx.moveTo(T * 0.33, T * 0.01); ctx.lineTo(T * 0.43, -T * 0.02); ctx.stroke();
  if (bite) { ctx.fillStyle = "#fffaf0"; ctx.fillRect(T * 0.32, T * 0.025, T * 0.025, T * 0.04); }
  ctx.restore();
  // HP pips above it
  const max = NUMBERS.mouseHp, left = Math.round(hpFrac * max), pw = T * 0.11, gap = T * 0.03, tw = max * pw + (max - 1) * gap;
  for (let i = 0; i < max; i++) { ctx.fillStyle = i < left ? "#ff7a59" : "rgba(255,255,255,0.16)"; rr(ctx, x - tw / 2 + i * (pw + gap), y - T * 0.34, pw, T * 0.07, T * 0.03); ctx.fill(); }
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
  const sway = Math.sin(time * 1.3) * T * 0.03, sc = 0.72 + near * 0.45, a = 0.28 + near * 0.6;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x + sway, y); ctx.scale(sc, sc);
  const g = ctx.createRadialGradient(0, T * 0.3, T * 0.05, 0, T * 0.3, T * 0.9); g.addColorStop(0, "rgba(0,0,0,0.55)"); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, T * 0.42, T * 0.5, T * 0.16, 0, 0, 7); ctx.fill();
  const cloak = ctx.createLinearGradient(0, -T * 0.8, 0, T * 0.5); cloak.addColorStop(0, "#1c1e2c"); cloak.addColorStop(1, "rgba(12,12,20,0.2)");
  ctx.fillStyle = cloak; ctx.beginPath(); ctx.moveTo(-T * 0.34, T * 0.45); ctx.quadraticCurveTo(-T * 0.42, -T * 0.55, 0, -T * 0.78); ctx.quadraticCurveTo(T * 0.42, -T * 0.55, T * 0.34, T * 0.45);
  for (let i = 0; i < 5; i++) ctx.lineTo(T * (0.34 - i * 0.17), T * (0.45 + (i % 2 ? 0.06 : -0.02) + Math.sin(time * 3 + i) * 0.02));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#05050a"; ctx.beginPath(); ctx.ellipse(0, -T * 0.42, T * 0.17, T * 0.21, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(200,210,255," + (0.35 + near * 0.6) + ")"; ctx.beginPath(); ctx.arc(-T * 0.06, -T * 0.44, T * 0.022, 0, 7); ctx.arc(T * 0.06, -T * 0.44, T * 0.022, 0, 7); ctx.fill();
  ctx.restore();
}
// left panel: level / XP, gems, credit, the shadow, and the THREADS list (M opens the web)
function drawPanel(hud, time) {
  const x = 26 * K, w = Math.min(250 * K, run.game.view.x - 46 * K); let y = 66 * K;
  if (w < 120 * K) return;
  const sc = hud.screen;
  if (run.game.screens.busy() && sc && (sc.kind === "cards" || sc.kind === "web")) {
    // a pick is open: a compact thread list in the top-left corner, clear of the cards
    const shown = hud.threads.slice(0, 3), n = Math.max(1, shown.length);
    ctx.fillStyle = "rgba(14,11,9,0.8)"; rr(ctx, x - 8 * K, y - 6 * K, w + 16 * K, 28 * K + n * 34 * K - (shown.length ? 0 : 14 * K), 10 * K); ctx.fill();
    text("THREADS  \u00b7  M: the web" + (hud.threads.length > 3 ? "  (+" + (hud.threads.length - 3) + ")" : ""), x, y, 12 * K, "rgba(246,237,228,0.75)", { weight: "800" });
    y += 20 * K;
    if (!shown.length) { text("none yet", x, y, 12 * K, "rgba(194,178,164,0.7)", { weight: "500" }); return; }
    for (const t of shown) {
      ctx.fillStyle = t.id === "credit" ? "#ffd166" : t.id === "shadow" ? "#b9a6ff" : t.id === "held" ? "#e8f0ff" : "#ff9a7a";
      ctx.beginPath(); ctx.arc(x + 5 * K, y + 8 * K, 4 * K, 0, 7); ctx.fill();
      text(t.name, x + 15 * K, y, 13 * K, "#f6ede4", { weight: "700" });
      text(t.short || t.text, x + 15 * K, y + 16 * K, 12 * K, "#d7c8ba", { weight: "500" });
      y += 34 * K;
    }
    return;
  }
  ctx.fillStyle = "rgba(14,11,9,0.62)"; rr(ctx, x - 8 * K, y - 8 * K, w + 16 * K, 132 * K + Math.max(1, hud.threads.length) * 46 * K, 12 * K); ctx.fill();
  text("LEVEL " + hud.level, x, y, 14 * K, "#ffd6a8", { weight: "800" });
  const nx = hud.nextLevel, prev = hud.level ? [0, 4, 9, 15][hud.level] : 0;
  text(nx ? "XP " + hud.xp + " / " + nx : "XP " + hud.xp + " (max)", x + w, y, 12 * K, "#c2b2a4", { align: "right", weight: "600" });
  y += 20 * K;
  ctx.fillStyle = "#2b221c"; rr(ctx, x, y, w, 8 * K, 4 * K); ctx.fill();
  const f = nx ? Math.max(0, Math.min(1, (hud.xp - prev) / (nx - prev))) : 1;
  ctx.fillStyle = "#8fd8ff"; rr(ctx, x, y, Math.max(8 * K, w * f), 8 * K, 4 * K); ctx.fill();
  y += 16 * K;
  text("Gems " + hud.purse + (hud.debt ? "    ON CREDIT: owe " + hud.debt : ""), x, y, 13 * K, hud.debt ? "#ffd166" : "#e9dccf", { weight: "700" });
  y += 22 * K;
  text("Shadow", x, y, 13 * K, "#b9a6ff", { weight: "700" });
  for (let i = 0; i < hud.shadowStart; i++) { const on = i < hud.shadowStart - hud.shadow; ctx.fillStyle = on ? "rgba(185,166,255," + (0.65 + 0.35 * Math.sin(time * 4 + i)) + ")" : "rgba(185,166,255,0.18)"; ctx.beginPath(); ctx.arc(x + 70 * K + i * 18 * K, y + 8 * K, 6 * K, 0, 7); ctx.fill(); }
  text(hud.shadow + " behind", x + w, y, 12 * K, "#c2b2a4", { align: "right", weight: "600" });
  y += 28 * K;
  text("THREADS  \u00b7  M: the web", x, y, 12 * K, "rgba(246,237,228,0.7)", { weight: "800" });
  y += 20 * K;
  if (!hud.threads.length) { text("none yet: picks tie them", x, y, 12 * K, "rgba(194,178,164,0.7)", { weight: "500" }); return; }
  for (const t of hud.threads) {
    ctx.fillStyle = t.id === "credit" ? "#ffd166" : t.id === "shadow" ? "#b9a6ff" : t.id === "held" ? "#e8f0ff" : "#ff9a7a";
    ctx.beginPath(); ctx.arc(x + 5 * K, y + 8 * K, 4 * K, 0, 7); ctx.fill();
    text(t.name, x + 16 * K, y, 13 * K, "#f6ede4", { weight: "700" });
    ctx.font = "500 " + Math.round(12 * K) + "px " + FONT;
    const out = []; let ln = "";
    for (const wd of t.text.split(" ")) { const tt = ln ? ln + " " + wd : wd; if (ctx.measureText(tt).width > w - 16 * K && ln) { out.push(ln); ln = wd; } else ln = tt; }
    if (ln) out.push(ln);
    if (out.length > 2) out[1] = out[1] + "\u2026";
    out.slice(0, 2).forEach((l, i) => text(l, x + 16 * K, y + 17 * K + i * 15 * K, 12 * K, "#c2b2a4", { weight: "500" }));
    y += 46 * K;
  }
}
function text(s, x, y, px, color, opt) {
  const o = opt || {};
  ctx.font = (o.weight || "600") + " " + Math.round(px) + "px " + FONT; ctx.textAlign = o.align || "left"; ctx.textBaseline = o.base || "top";
  if (o.shadow !== false) { ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillText(s, x + Math.max(1, px * 0.06), y + Math.max(1, px * 0.06)); }
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function render() {
  fit();
  const time = run.tick / 60 + run.ended / 60;
  const L = layout(), g = run.game, st = L.st, hud = g.hud(), turn = st.mode === "turn";
  const over = g.outcome();
  // smoothing of shown positions (render only)
  const lerpTo = (s, tx, ty, k) => { s.x += (tx - s.x) * k; s.y += (ty - s.y) * k; };
  const kL = turn ? 0.28 : 1;
  const prevHx = run.show.hero.x;
  lerpTo(run.show.hero, st.hero.x, st.hero.y, kL);
  const moving = Math.hypot(st.hero.x - run.show.hero.x, st.hero.y - run.show.hero.y) > 0.05 || (!turn && run.prevHero && Math.hypot(st.hero.x - run.prevHero.x, st.hero.y - run.prevHero.y) > 0.01);
  if (run.prevHero && Math.abs(st.hero.x - run.prevHero.x) > 0.001) run.face = st.hero.x > run.prevHero.x ? 1 : -1;
  else if (turn && st.creatures[0]) run.face = st.creatures[0].x >= st.hero.x ? 1 : -1;
  run.prevHero = { x: st.hero.x, y: st.hero.y };
  for (const c of st.creatures) { run.show[c.id] = run.show[c.id] || { x: c.x, y: c.y }; lerpTo(run.show[c.id], c.x, c.y, kL); }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // backdrop: cold locker air
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, H * 0.1, W * 0.5, H * 0.5, H * 0.95);
  bg.addColorStop(0, "#1a2330"); bg.addColorStop(1, "#06080c");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.save();
  if (run.shake > 0) ctx.translate(Math.sin(run.tick * 2.3) * run.shake * 14 * K, Math.cos(run.tick * 1.7) * run.shake * 10 * K);
  // hook rail along the top of the board
  ctx.strokeStyle = "rgba(160,180,200,0.35)"; ctx.lineWidth = Math.max(2, L.T * 0.05);
  drawFloor(L, time);
  // board overlay (Turn & Tile Board draw: grid, reachable tiles, range circle, target ring)
  if (turn) { ctx.fillStyle = "rgba(120,170,230,0.10)"; ctx.fillRect(L.v.x, L.v.y, L.cols * L.T, L.rows * L.T); }
  g.board.draw(ctx, L.v);
  drawSpecialTiles(L, time);
  // telegraph tiles + intent markers come from Screens (drawn later); actors, carcasses back-to-front
  const it = g.intents.intents();
  const items = [];
  for (const c of CARCASS) items.push({ y: c.ty + 0.5, draw: () => drawCarcass(L, c, time) });
  items.push({ y: run.show.hero.y / NUMBERS.tileSize - 0.01, draw: () => drawShadow(L, run.show.hero, time, run.face, hud) });
  items.push({ y: run.show.hero.y / NUMBERS.tileSize, draw: () => drawButcher(L, run.show.hero, time, moving && !over, run.face, run.shake) });
  const adjIds = turn && !over ? g.realBoard.creaturesAdjacent() : [];
  st.creatures.forEach((c, ci) => {
    const plan = it.find((p) => p.id === c.id);
    const hpF = (hud.creatureHp[c.id] || 0) / (hud.creatureMaxHp[c.id] || 1);
    const kind = plan && !plan.countered ? plan.kind : null;
    const sh = run.show[c.id];
    const face = c.x >= st.hero.x ? 1 : -1;
    if (adjIds.includes(c.id) && !g.screens.busy()) {   // in melee reach: a soft pulsing ring on its block
      const rx = L.v.x + c.tx * L.T, ry = L.v.y + c.ty * L.T, pu = 0.5 + 0.5 * Math.sin(time * 6);
      ctx.strokeStyle = "rgba(255,207,90," + (0.35 + 0.35 * pu) + ")"; ctx.lineWidth = Math.max(2, L.T * 0.04); rr(ctx, rx + L.T * 0.06, ry + L.T * 0.06, L.T * 0.88, L.T * 0.88, L.T * 0.1); ctx.stroke();
    }
    if (MICE.includes(c.id)) items.push({ y: sh.y / NUMBERS.tileSize, draw: () => drawMouse(L, sh, time, kind, hpF, face, ci) });
    else items.push({ y: sh.y / NUMBERS.tileSize, draw: () => drawSausage(L, sh, time, kind, hpF, 0) });
  });
  items.sort((a, b) => a.y - b.y);
  for (const i of items) i.draw();
  // warm work-lamp pool around the Butcher, cold everywhere else
  const hx = L.v.x + run.show.hero.x * L.v.scale, hy = L.v.y + run.show.hero.y * L.v.scale;
  const lamp = ctx.createRadialGradient(hx, hy, L.T * 0.5, hx, hy, L.T * 5.5);
  lamp.addColorStop(0, "rgba(255,190,120,0.10)"); lamp.addColorStop(1, "rgba(255,190,120,0)");
  ctx.fillStyle = lamp; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  // frost haze drifting (sin of the tick)
  for (let i = 0; i < 5; i++) {
    const fx = W * (0.15 + 0.18 * i) + Math.sin(time * 0.12 + i) * W * 0.05, fy = H * (0.25 + 0.12 * ((i * 7) % 5));
    const fog = ctx.createRadialGradient(fx, fy, 0, fx, fy, H * 0.3); fog.addColorStop(0, "rgba(190,215,240,0.035)"); fog.addColorStop(1, "rgba(190,215,240,0)");
    ctx.fillStyle = fog; ctx.fillRect(0, 0, W, H);
  }
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.9); vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
  // Screens: telegraph highlights + intent markers, meters, the HOW DO YOU HIT IT card
  g.screens.markers({ board: g.realBoard, target: "auto", intents: g.intents.markers(L.v), highlights: g.intents.highlights(L.v) });
  g.screens.draw(ctx, { view: L.v });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // title + mode banner
  text("OVERTHINK SURVIVORS", 28 * K, 20 * K, 15 * K, "rgba(246,237,228,0.55)", { weight: "700" });
  text("The Butcher  \u00b7  Meat Locker  \u00b7  slice 3: choices", 28 * K, 40 * K, 13 * K, "rgba(194,178,164,0.6)", { weight: "500" });
  drawPanel(hud, time);
  const modeTxt = turn ? "FROZEN  \u00b7  TURN " + (st.turn + 1) : "FREE WALK";
  const mw = (turn ? 230 : 170) * K, mx = W - mw - 26 * K, my = 18 * K;
  ctx.fillStyle = turn ? "rgba(120,170,230,0.18)" : "rgba(255,190,120,0.12)"; rr(ctx, mx, my, mw, 36 * K, 10 * K); ctx.fill();
  ctx.strokeStyle = turn ? "rgba(150,200,255,0.55)" : "rgba(255,200,140,0.4)"; ctx.lineWidth = Math.max(1, 1.5 * K); ctx.stroke();
  text(modeTxt, mx + mw / 2, my + 8 * K, 16 * K, turn ? "#d8ebff" : "#ffe2c2", { align: "center", weight: "700" });
  // plan line (what the sausage will do) + controls hint
  const plan = it[0];
  let hint;
  if (over) hint = "";
  else if (g.screens.busy() && hud.screen && hud.screen.kind === "web") hint = "The web: every thread tied to you   \u00b7   any key closes";
  else if (g.screens.busy() && hud.screen && hud.screen.kind === "cards") hint = "Pick a card:  1-" + g.screens.top().n + "  or  \u2190 \u2192 + Enter  or click it   \u00b7   locked cards can't be picked";
  else if (g.screens.busy()) hint = "Pick a strike:  1 / 2  or  \u2190 \u2192 + Enter  or click it   \u00b7   Esc / right-click: back";
  else if (turn && adjIds.length) hint = "Q: strike the creature beside you   \u00b7   Step: WASD / arrows   \u00b7   Wait: Space   \u00b7   M: the web";
  else if (turn) hint = "Melee only: step beside a creature, then Q   \u00b7   Step: WASD / arrows   \u00b7   Wait: Space   \u00b7   M: the web";
  else hint = "Walk with WASD / arrows. Get a creature inside your range circle.   \u00b7   Gold blocks: LOOT   \u00b7   Green: SAFE";
  if (hint) {
    ctx.font = "600 " + Math.round(15 * K) + "px " + FONT; const hw = ctx.measureText(hint).width + 36 * K;
    ctx.fillStyle = "rgba(14,11,9,0.72)"; rr(ctx, (W - hw) / 2, H - 50 * K, hw, 34 * K, 10 * K); ctx.fill();
    text(hint, W / 2, H - 42 * K, 15 * K, "#f1e6da", { align: "center", shadow: false });
  }
  let py = 62 * K;
  if (turn && !over) for (const p of it) {
    const nm = NAMES[p.id] || p.id;
    text(nm + ": " + p.label + (p.countered ? " (cancelled)" : p.left > 1 ? " \u2014 springs next turn!" : ""), W - 26 * K, py, 14 * K, p.countered ? "#a7b0bc" : p.left > 1 ? "#ffcf7a" : p.tiles.length ? "#ffb4a3" : "#cdd6e2", { align: "right" });
    py += 20 * K;
  }
  // fight log toasts (right side)
  let ty = Math.max(py, 90 * K) + 10 * K;
  for (const t of run.toasts) { const a = Math.min(1, (4.5 - t.t) / 0.8); ctx.globalAlpha = a; text(t.text, W - 26 * K, ty, 13 * K, "#e9dccf", { align: "right", weight: "500" }); ty += 20 * K; }
  ctx.globalAlpha = 1;
  if (run.replaying) text("REPLAY (same seed, same presses)", W / 2, 18 * K, 14 * K, "#9fd3ff", { align: "center", weight: "700" });
  // end card
  if (over) {
    const a = Math.min(1, run.ended / 30);
    ctx.fillStyle = "rgba(5,6,10," + 0.62 * a + ")"; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = a;
    const won = over === "won";
    text(won ? "THE LOCKER GOES QUIET." : "THE BUTCHER FALLS.", W / 2, H * 0.36, 46 * K, won ? "#ffd6a8" : "#ff9b8b", { align: "center", weight: "800" });
    text(won ? "Cleaned up in " + st.turn + " turns with " + hud.hp + " of " + hud.maxHp + " HP left." : "The locker got you on turn " + st.turn + ".", W / 2, H * 0.36 + 62 * K, 18 * K, "#e9dccf", { align: "center", weight: "500" });
    text("Enter / Space: fight again (next seed)   \u00b7   R: watch the replay", W / 2, H * 0.36 + 100 * K, 16 * K, "#c2b2a4", { align: "center", weight: "600" });
    text("seed " + run.seed, W / 2, H * 0.36 + 128 * K, 12 * K, "rgba(194,178,164,0.6)", { align: "center", weight: "500" });
    ctx.globalAlpha = 1;
  }
}

// ------------------------------------------------------------------ modes: live, #shot=free|turn (fixed frames for screenshots), #probe (self-checks)
window.__SLICE__ = { get run() { return run; }, errors, NUMBERS };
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
  for (let j = 0; j < 30; j++) render();
}

if (SHOT) {
  stepShot(SHOT);
  document.title = "SHOT " + SHOT + " " + JSON.stringify({ mode: run.game.board.mode(), busy: run.game.screens.busy(), errors: errors.length });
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
