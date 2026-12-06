// Overthink Survivors - Milestone 1, slice 5.1: THE PAINTED WORLD + THE DREAD DIAL + FAST MUSIC (PROPOSED, not DONE). Built on slice 5.0 (below).
// SLICE 5.1 host = slice 5.0's host with (1) the PAINTED WORLD: 3 painted rooms (walls + a floor fitted to the 9 x 6 board) under the coded info layer, 4 painted cutouts
// (Butcher, mouse, Sausage Link, Shadow) that code bobs, squashes, stretches, lunges and flinches, and a pale rim light on the Shadow; (2) the DREAD SCALE: a code-drawn
// brass spring scale on the left wall above the breath dial (red floor tick, flicker on a floor bump, +/- pops), the dread tint on the room, card words / names by tier,
// a dread drop on every card, the Shadow's tier behaviour; (3) the ROOM SONGS (room-songs.js, steered by the audio glue). Everything here is VISUAL ONLY: it reads the hud.
// Was: Overthink Survivors - Milestone 1, slice 5.0: SAME GAME, NEW BONES + FIRST-TIME TALES (PROPOSED, not DONE). Built on slice 4.1 (below).
// SLICE 5.0 = slice 4.1 with (1) the DECISION SIGNAL + DECISION WEB (decision-web.js, emitted on the Event system, block 13), (2) the fanfare ladder fed by the signal's weight
// instead of direct calls, (3) the MECHANIC REGISTRY + first-time storybook TALES (tales.js; seen-flags in the Save system, block 12). slice-game.js is still byte-identical to slice 4.
// Was: Overthink Survivors - Milestone 1, slice 4.1: THE RUN + FULL CODED AUDIO (PROPOSED, not DONE). Slice 4 (3 rooms, wave breaks, thread combos) on slice 3.2 CARTOON CARDS & NEW HUD, plus sound.
// SLICE 4.1 = slice 4 + audio, nothing else: slice-game.js is byte-identical to slice 4. Audio is game-side glue that only WATCHES the game (audio-glue.js, synth.js, audio-kit.js, audio-ui.js + frozen block 9 in src/lib). No narrator, no TTS, no recordings.
// Slice 4 host: one game per room (the slice adapter builds room k+1 from room k's carryOut()), Room x/3 pill, chain ripple maps (HUD + M web), the wave-break backdrop, the run summary.
// Browser host: SplazeLoop (block 1) runs fixed 60 Hz
// logic, Input (block 5) + Replay v1 feed the slice (slice-game.js), and this file paints the meat locker.
// GAME-SIDE GLUE: the art (BIG chopping blocks, carcasses, SAFE + LOOT tiles, the Butcher, his hooded shadow, the Sausage Link, the blind mice),
// painted-style card art, the threads panel, lighting, banners, the end card.
// Slice 3.1 polish (all VISUAL ONLY: it reads the game's hud/state and never writes it, so turn timing and replays are unchanged):
// Slice 3.2 (VISUAL ONLY as well): (1) a cleaner card layout: art window (engraved; R2 painted art from card-art.js, code-drawn placeholder until it decodes), a gain | cost icon row
//   and a thread seal (which thread the card tugs); (2) a diegetic HP + breath HUD: HP = cuts of meat on a rail with a butcher's tag (a hit drops one), breath = a hanging scale dial.
//   title screen, card frames + flavor captions, card deal/flip + hover lift, hit flash, shake, damage numbers, wind-up poses,
//   freeze beat (desaturate pulse + FROZEN), gem sparkles, a breathing / flickering shadow, a weighted end card, lamp + rim + floor mist.
// No unseeded random: ambient motion is sin() of the tick or a fixed hash; audio is coded (no recordings) and seeded; no mesh / rig / image-to-3D.
import { createLoop } from "./lib/splazeloop.js";
import { createInput } from "./lib/input-system.js";
import { createReplay } from "./lib/replay-system.js";
import { makeSliceGame, carcassTiles, NUMBERS, SLICE_CONTROLS, NAMES, MICE, PICK_FLAVOR, PICKS, roomSeed, CHAINS, PICK_TITLES } from "./slice-game.js";
import { createScreens } from "./lib/choice-meter-screens.js";
import { CARD_ART_SRC, CARD_ART_ALIAS } from "./card-art.js";
import { MATERIALS } from "./seeds.js";
const MATERIAL_NAMES = Object.fromEntries(Object.entries(MATERIALS).map(([k, v]) => [k, v.name]));
import { WORLD_ART_SRC } from "./world-art.js";
import { flavorFor, TIER_NAMES, DREAD, CARD_DREAD } from "./dread.js";
import { createAudioGlue } from "./audio-glue.js";
import { createAudioPanel } from "./audio-ui.js";
import { createEvents } from "./lib/event-system.js";
import { createSave } from "./lib/save-system.js";
import { createDecisionWeb, WEIGHT_NAMES } from "./decision-web.js";
import { createTales, REGISTRY } from "./tales.js";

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
const LIVE = params.has("live");
// slice 5.2 TEST OPTIONS (shots and the chains test only; never set in normal play): #force=nag,mirror  #forceroom=2  #loomhits=1,0,1  #coins=1,0  #nosecond
const TESTOPT = params.has("force") || params.has("loomhits") || params.has("coins") || params.has("nosecond") ? { force: String(params.get("force") || "").split(",").filter(Boolean), forceRoom: +(params.get("forceroom") || 0) || 0,
  loomHits: params.has("loomhits") ? String(params.get("loomhits")).split(";").map((t) => t.split(",").map((v) => v === "1")) : null,   /* 5.2: one list a Loom, ";" between */ coins: params.has("coins") ? String(params.get("coins")).split(",").map((v) => v === "1") : null, noSecond: params.has("nosecond"), noMirror: params.has("nomirror") } : null;
const LOOMLIVE = !params.has("loomauto");   // the Loom is played with Space by a person; #loomauto rolls the average hand (seeds.js) instead          // live-loop self-test: real KeyboardEvents on window, the real SplazeLoop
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
  else if (typeof icon === "string" && icon.startsWith("chain:")) { c.restore(); return chainArt(c, icon, b, alpha); }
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
// ------------------------------------------------------------------ slice 3.2: card layout. Screens lays the card out (number badge, art window, name, tags, text);
// this glue paints INSIDE that layout: a thread seal on the header row, a gain | cost icon row on the top of the art window, the flavor line on the
// bottom, and an engraved art window. The icon row is derived per card from a table whose numbers the probe checks against the card text.
const GAIN = "#7fe0a8", COST = "#ff8f7a";
const THREAD_OF = { shadow: ["shadow"], credit: ["credit"], streak: ["reckless"], "next kill": ["thin"], held: ["held"] };
const THREAD_LABEL = { shadow: "THE SHADOW", credit: "ON CREDIT", reckless: "RED STREAK", thin: "THIN PICKINGS", echo: "IT REMEMBERS", held: "HELD KNIFE" };
const numIn = (t, re, d) => { const m = String(t).match(re); return m ? +m[1] : d; };
// chip = [icon, signed label, number-to-check (or null)]. g = what you get, c = what it costs. s = stakes (the "+N" on the card name).
const CHIPS = {
  steady: (s) => ({ g: [["breath", "+" + (2 + s), 2 + s]], c: [["shadow", "\u22121", 1]] }),
  reckless: (s) => ({ g: [["strike", "+" + (1 + s), 1 + s]], c: [["hp", "\u22121", 1], ["lock", "lock", null]] }),
  cautious: (s) => ({ g: [["shield", "+" + (1 + s), 1 + s]], c: [["breath", "\u22121", 1], ["gem", "\u22121", 1]] }),
  pray: (s) => ({ g: [["shadow", "+" + (2 + s), 2 + s]], c: [["breath", "\u22121", 1], ["shadow", "\u00d72", null]] }),
  "bare-teeth": (s) => ({ g: [["strike", "+" + (2 + s), 2 + s]], c: [["hp", "\u22121", 1], ["shadow", "\u22121", 1]] }),
  "take-gems": (s, t) => ({ g: [["gem", "+" + numIn(t, /\+(\d+) gems/, 2), numIn(t, /\+(\d+) gems/, 2)]], c: [["shadow", "\u22121", 1]] }),
  scrap: (s, t) => ({ g: [/debt twice/.test(t) ? ["debt", "\u2212" + 2 * numIn(t, /\((\d+)\)/, 2), numIn(t, /\((\d+)\)/, 2)] : ["gem", "+" + numIn(t, /\+(\d+) gems/, 2), numIn(t, /\+(\d+) gems/, 2)]], c: [["xp", "0", null]] }),
  "leave-it": (s) => ({ g: [["shadow", "+" + (2 + s), 2 + s]], c: [["gem", "0", null]] }),
  "eat-raw": (s) => ({ g: [["hp", "+" + (2 + s), 2 + s]], c: [["gem", "0", null], ["shadow", "\u22122", 2]] }),
  "hang-it": (s) => ({ g: [["maxhp", "+" + (1 + s), 1 + s]], c: [["gem", "0", null], ["breath", "\u22121", 1]] }),
  whetstone: (s) => ({ g: [["strike", "+" + (1 + s), 1 + s]], c: [["shadow", "\u22121", 1]] }),
  salve: (s) => ({ g: [["hp", "+" + (3 + s), 3 + s]], c: [["maxbreath", "\u22121", 1]] }),
  "deep-breath": (s) => ({ g: [["maxbreath", "+" + (2 + s), 2 + s]], c: [["maxhp", "\u22121", 1]] }),
  "thick-apron": (s) => ({ g: [["strike", "+" + (2 + s), 2 + s]], c: [["debt", "+4", 4]] }),
  tenderizer: (s) => ({ g: [["gem", "+" + (1 + s), 1 + s]], c: [["shadow", "\u22121", 1]] }),
  "lean-in": (s) => ({ g: [["breath", "+" + (1 + s), 1 + s]], c: [["hp", "\u22121", 1]] }),
  "cleaver-oil": (s) => ({ g: [["strike", "+" + (1 + s), 1 + s]], c: [] }),
  "smelling-salts": (s) => ({ g: [["maxbreath", "+" + (1 + s), 1 + s], ["shadow", "+1", 1]], c: [] }),
  twine: (s) => ({ g: [["shield", "+" + (1 + s), 1 + s]], c: [] }),
  lantern: (s) => ({ g: [["shadow", "+" + (3 + s), 3 + s]], c: [] }),
  "bone-saw": (s) => ({ g: [["strike", "+" + (1 + s), 1 + s]], c: [] }),
  "salt-pouch": (s) => ({ g: [["gem", "+" + (3 + s), 3 + s]], c: [["debt", "+5", 5]] }),
  "push-on": (s) => ({ g: [["breath", "+" + (2 + s), 2 + s]], c: [["hp", "\u22121", 1]] }),
  "hold-breath": (s) => ({ g: [["breath", "+" + (2 + s), 2 + s]], c: [["shadow", "\u22121", 1]] }),
  panic: (s) => ({ g: [["breath", "+" + (3 + s), 3 + s]], c: [["dice", "?", null]] }),
  "bite-tongue": (s) => ({ g: [["breath", "+" + (3 + s), 3 + s]], c: [["debt", "+2", 2]] }),
  "call-out": (s) => ({ g: [["breath", "+" + (3 + s), 3 + s]], c: [["shadow", "\u22122", 2]] }),
  run: (s) => ({ g: [["shadow", "+" + (2 + s), 2 + s]], c: [["breath", "\u22122", 2]] }),
  hide: (s) => ({ g: [["shadow", "+" + (2 + s), 2 + s]], c: [["strike", "\u22121", 1]] }),
  feed: (s) => ({ g: [["shadow", "+" + (3 + s), 3 + s]], c: [["gem", "\u22123", 3]] }),
  face: (s) => ({ g: [["shadow", "far", null]], c: [["hp", "\u2212" + Math.max(1, 2 - s), Math.max(1, 2 - s)]] }),
  bargain: (s) => ({ g: [["shadow", "+" + (4 + s), 4 + s]], c: [["gem", "all", null], ["maxhp", "\u22121", 1]] }),
  "hold-knife": () => ({ g: [["cards", "+1", 1]], c: [["shadow", "\u22121", 1]] }),
  // slice 4: wave break + combos
  restock: () => ({ g: [["breath", "full", null], ["gem", "+3", 3]], c: [["shadow", "\u22121", 1]] }),
  mend: () => ({ g: [["hp", "+3", 3]], c: [["gem", "\u22122", 2]] }),
  barter: (s, t) => ({ g: [/Wipe your debt/.test(t) ? ["debt", "\u2212" + numIn(t, /\((\d+) gems\)/, 0), numIn(t, /\((\d+) gems\)/, 0)] : ["gem", "+4", 4]], c: [["maxhp", "\u22121", 1]] }),
  hoard: () => ({ g: [["gem", "+2", 2], ["gem", "\u00d71.5", null]], c: [["shadow", "\u22122", 2]] }),
  whet: () => ({ g: [["strike", "+1", 1]], c: [["gem", "\u22123", 3]] }),
  bolt: () => ({ g: [["shadow", "far", null]], c: [["hp", "\u22121", 1]] }),
  "combo-shadow": (s, t) => ({ g: [["strike", numIn(t, /for (\d+)\./, 2) + (/2 nearest/.test(t) ? " \u00d72" : ""), numIn(t, /for (\d+)\./, 2)]], c: [["shadow", numIn(t, /back at (\d+)/, 2) + " left", numIn(t, /back at (\d+)/, 2)], ["echo", "double", null]] }),
  "combo-credit": (s, t) => ({ g: [["strike", numIn(t, /for (\d+)\./, 4) + (/2 toughest/.test(t) ? " \u00d72" : ""), numIn(t, /for (\d+)\./, 4)]], c: [["debt", "\u00d72", null]] }),
  "combo-streak": (s, t) => ({ g: [["strike", "\u00d72", null]], c: [["breath", "\u2212" + numIn(t, /-(\d+) breath/, 2), numIn(t, /-(\d+) breath/, 2)]] }),
  "combo-held": (s, t) => ({ g: [["cards", "take 2", 2]], c: [["shadow", "\u2212" + numIn(t, /shadow (\d+) closer/, 2), numIn(t, /shadow (\d+) closer/, 2)]] }),
  // slice 5.2: the chains (fixed cards; numbers read from the card text so the chip always matches it)
  "nag-xp": (s, t) => ({ g: [["shield", "quiet", null]], c: [["xp", "\u2212" + numIn(t, /Pay (\d+) XP/, 6), numIn(t, /Pay (\d+) XP/, 6)]] }),
  "nag-hp": (s, t) => ({ g: [["shield", "quiet", null]], c: [["hp", "\u2212" + numIn(t, /Pay (\d+) HP/, 2), numIn(t, /Pay (\d+) HP/, 2)]] }),
  "nag-gems": (s, t) => ({ g: [["shield", "quiet", null]], c: [["gem", "\u2212" + numIn(t, /Pay (\d+) gems/, 3), numIn(t, /Pay (\d+) gems/, 3)]] }),
  "nag-ignore": (s, t) => ({ g: [["gem", "0", null]], c: [["echo", "+" + numIn(t, /price \+(\d+)/, 1), numIn(t, /price \+(\d+)/, 1)]] }),
  "mirror-true": () => ({ g: [["shield", "honest", null]], c: [] }),
  "mirror-lie": () => ({ g: [["gem", "0", null]], c: [["dice", "?", null]] }),
  "knows-admit": (s, t) => ({ g: [["shield", "honest", null]], c: [["hp", "\u2212" + numIn(t, /(\d+) HP/, 1), numIn(t, /(\d+) HP/, 1)]] }),
  "knows-smash": () => ({ g: [["hp", "0", null]], c: [["maxbreath", "curse", null]] }),
  "knows-louder": (s, t) => ({ g: [["gem", "0", null]], c: [["hp", "\u2212" + numIn(t, /-(\d+) HP/, 2), numIn(t, /-(\d+) HP/, 2)], ["maxbreath", "curse", null]] }),
  "caught-hp": (s, t) => ({ g: [["shadow", "+" + numIn(t, /back (\d+)/, 3), numIn(t, /back (\d+)/, 3)]], c: [["hp", "\u2212" + numIn(t, /takes (\d+) HP/, 2), numIn(t, /takes (\d+) HP/, 2)]] }),
  "caught-curse": (s, t) => ({ g: [["shadow", "+" + numIn(t, /back (\d+)/, 3), numIn(t, /back (\d+)/, 3)]], c: [["maxbreath", "curse", null]] }),
  "caught-gems": (s, t) => ({ g: [["shadow", "+" + numIn(t, /back (\d+)/, 3), numIn(t, /back (\d+)/, 3)]], c: [["gem", "\u2212" + numIn(t, /it (\d+) gems/, 4), numIn(t, /it (\d+) gems/, 4)]] }),
  "lend-xp": (s, t) => ({ g: [["xp", "+" + numIn(t, /\+(\d+) XP/, 6), numIn(t, /\+(\d+) XP/, 6)]], c: [["debt", "\u00d71.25", null]] }),
  "col-kind": (s, t) => ({ g: [["shield", "paid", null]], c: [["gem", "\u2212" + numIn(t, /Pay (\d+)/, 5), numIn(t, /Pay (\d+)/, 5)]] }),
  "col-xp": (s, t) => ({ g: [["shield", "paid", null]], c: [["xp", "\u2212" + numIn(t, /as (\d+) XP/, 5), numIn(t, /as (\d+) XP/, 5)]] }),
  "col-hp": (s, t) => ({ g: [["shield", "paid", null]], c: [["hp", "\u2212" + numIn(t, /up to (\d+) HP/, 3), numIn(t, /up to (\d+) HP/, 3)]] }),
  "allon-safe": (s, t) => ({ g: [["gem", "+" + numIn(t, /\+(\d+) gems/, 4), numIn(t, /\+(\d+) gems/, 4)]], c: [] }),
  "allon-bold": (s, t) => ({ g: [["gem", "+" + numIn(t, /\+(\d+) gems/, 10), numIn(t, /\+(\d+) gems/, 10)]], c: [["dice", numIn(t, /(\d+)%/, 40) + "%", numIn(t, /(\d+)%/, 40)], ["hp", "\u2212" + numIn(t, /-(\d+) HP/, 4), numIn(t, /-(\d+) HP/, 4)]] }),
  "scary-knock": (s, t) => ({ g: [["gem", "+" + numIn(t, /\+(\d+) gems/, 4), numIn(t, /\+(\d+) gems/, 4)]], c: [["dice", numIn(t, /Coin (\d+)%/, 50) + "%", numIn(t, /Coin (\d+)%/, 50)]] }),
  "scary-step": (s, t) => ({ g: [["strike", "+" + numIn(t, /strike \+(\d+)/, 2), numIn(t, /strike \+(\d+)/, 2)]], c: [["dice", numIn(t, /Coin (\d+)%/, 50) + "%", numIn(t, /Coin (\d+)%/, 50)]] }),
  "scary-carry": (s, t) => ({ g: [["maxhp", "+" + numIn(t, /max HP \+(\d+)/, 2), numIn(t, /max HP \+(\d+)/, 2)]], c: [["dice", numIn(t, /Coin (\d+)%/, 50) + "%", numIn(t, /Coin (\d+)%/, 50)]] }),
  "fall-brace": (s, t) => ({ g: [["hp", "0", null]], c: [["strike", "\u22121", 1]] }),
  "fall-catch": (s, t) => ({ g: [["gem", "0", null]], c: [["hp", "\u2212" + numIn(t, /-(\d+) HP/, 2), numIn(t, /-(\d+) HP/, 2)]] }),
  "fall-drop": (s, t) => ({ g: [["hp", "0", null]], c: [["gem", "\u2212" + numIn(t, /-(\d+) gems/, 4), numIn(t, /-(\d+) gems/, 4)]] }),
  "stack-drop": () => ({ g: [["hp", "0", null]], c: [["gem", "\u00bd", null]] }),
  "stack-catch": (s, t) => ({ g: [["gem", "keep", null]], c: [["hp", "\u2212" + numIn(t, /-(\d+) HP/, 3), numIn(t, /-(\d+) HP/, 3)], ["maxbreath", "curse", null]] }),
  "gift-hp": (s, t) => ({ g: [["hp", "+" + numIn(t, /\+(\d+) HP/, 2), numIn(t, /\+(\d+) HP/, 2)]], c: [] }),
  "gift-edge": (s, t) => ({ g: [["strike", "+" + numIn(t, /strikes \+(\d+)/, 1), numIn(t, /strikes \+(\d+)/, 1)]], c: [] }),
  "gift-loom": (s, t) => ({ g: [["cards", "legend", null]], c: [["echo", "\u2212" + numIn(t, /Lose: (\d+)/, 25), numIn(t, /Lose: (\d+)/, 25)]] }),
  "loom-go": (s, t) => ({ g: [["cards", "legend", null]], c: [["echo", "\u2212" + numIn(t, /Lose: (\d+)/, 25), numIn(t, /Lose: (\d+)/, 25)]] }),
  "legend-cleaver": (s, t) => ({ g: [["strike", "+" + numIn(t, /\+(\d+)/, 2), numIn(t, /\+(\d+)/, 2)]], c: [] }),
  "legend-hog": (s, t) => ({ g: [["maxhp", "+" + numIn(t, /\+(\d+)/, 3), numIn(t, /\+(\d+)/, 3)], ["hp", "+" + numIn(t, /heal (\d+)/, 3), numIn(t, /heal (\d+)/, 3)]], c: [] }),
  "legend-hook": (s, t) => ({ g: [["dice", "+" + numIn(t, /Luck \+(\d+)/, 2), numIn(t, /Luck \+(\d+)/, 2)], ["shadow", "far", null]], c: [] }),
  "sg-keep": () => ({ g: [["shield", "keep", null]], c: [] }),
  "sg-swap": (s, t) => ({ g: [["cards", "swap", null]], c: [["echo", "nag", null]] }),
};
const THREADS_OF_ID = { pray: ["shadow", "echo"] };
export function chipsFor(card) {
  const f = CHIPS[card && card.id]; if (!f) return null;
  const s = numIn(card.name, /\+(\d+)$/, 0), t = String(card.text || ""), o = f(s, t);
  let price = t.match(/Price (\d+)( gems|: ON CREDIT)/);
  if (price) o.c = o.c.concat([[/CREDIT/.test(price[2]) ? "debt" : "gem", /CREDIT/.test(price[2]) ? "+" + price[1] : "\u2212" + price[1], +price[1]]]);
  return o;
}
export function threadsFor(card) {
  if (!card || card.id === undefined) return [];
  if (THREADS_OF_ID[card.id]) return THREADS_OF_ID[card.id];
  const tag = (card.tags || [])[0]; return THREAD_OF[tag] || [];
}
// a tiny glyph in a (cx,cy,r) circle, drawn with the current fill/stroke color
function glyph(c, kind, cx, cy, r) {
  c.save(); c.translate(cx, cy); c.lineWidth = Math.max(1.2, r * 0.22); c.lineCap = "round"; c.lineJoin = "round";
  const P = (pts, close) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x * r, y * r) : c.moveTo(x * r, y * r))); if (close) c.closePath(); };
  switch (kind) {
    case "breath": case "maxbreath": c.beginPath(); c.ellipse(-r * 0.42, r * 0.1, r * 0.36, r * 0.7, 0.15, 0, 7); c.ellipse(r * 0.42, r * 0.1, r * 0.36, r * 0.7, -0.15, 0, 7); c.fill(); P([[0, -0.95], [0, -0.25]]); c.stroke(); if (kind === "maxbreath") { P([[-0.9, -1.1], [0.9, -1.1]]); c.stroke(); } break;
    case "hp": case "maxhp": c.beginPath(); c.moveTo(0, r * 0.9); c.bezierCurveTo(-r * 1.35, -r * 0.1, -r * 0.55, -r * 1.05, 0, -r * 0.4); c.bezierCurveTo(r * 0.55, -r * 1.05, r * 1.35, -r * 0.1, 0, r * 0.9); c.fill(); if (kind === "maxhp") { P([[-0.9, -1.15], [0.9, -1.15]]); c.stroke(); } break;
    case "gem": P([[-0.8, -0.25], [-0.4, -0.85], [0.4, -0.85], [0.8, -0.25], [0, 0.95]], true); c.fill(); break;
    case "xp": for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 0.4, b = a + Math.PI * 0.2; (i ? c.lineTo : c.moveTo).call(c, Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(b) * r * 0.42, Math.sin(b) * r * 0.42); } c.closePath(); c.fill(); break;
    case "strike": P([[-0.85, 0.85], [0.55, -0.55], [0.95, -0.95], [0.7, -0.25], [-0.55, 0.95]], true); c.fill(); break;
    case "shield": P([[0, -1], [0.85, -0.6], [0.7, 0.35], [0, 1], [-0.7, 0.35], [-0.85, -0.6]], true); c.fill(); break;
    case "shadow": c.beginPath(); c.moveTo(-r * 0.9, r); c.quadraticCurveTo(-r * 0.9, -r * 0.45, 0, -r * 1.15); c.quadraticCurveTo(r * 0.9, -r * 0.45, r * 0.9, r); c.closePath(); c.fill(); c.fillStyle = "#0a0808"; c.beginPath(); c.ellipse(0, -r * 0.1, r * 0.38, r * 0.5, 0, 0, 7); c.fill(); c.fillStyle = "#e8e0ff"; c.fillRect(-r * 0.22, -r * 0.2, r * 0.14, r * 0.12); c.fillRect(r * 0.08, -r * 0.2, r * 0.14, r * 0.12); break;
    case "debt": c.beginPath(); c.arc(0, 0, r * 0.75, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.22, 0, 7); c.fill(); break;
    case "dice": c.beginPath(); rr(c, -r * 0.8, -r * 0.8, r * 1.6, r * 1.6, r * 0.25); c.fill(); c.fillStyle = "#0a0808"; for (const [x, y] of [[-0.35, -0.35], [0.35, 0.35], [0, 0]]) { c.beginPath(); c.arc(x * r, y * r, r * 0.15, 0, 7); c.fill(); } break;
    case "lock": c.beginPath(); c.arc(0, -r * 0.15, r * 0.5, Math.PI, 0); c.stroke(); c.fillRect(-r * 0.7, -r * 0.1, r * 1.4, r * 1.0); break;
    case "cards": for (const [x, y, a] of [[-0.3, 0.05, -0.25], [0.3, 0, 0.25]]) { c.save(); c.translate(x * r, y * r); c.rotate(a); c.fillRect(-r * 0.5, -r * 0.8, r, r * 1.6); c.restore(); } break;
    case "echo": for (let i = 1; i <= 3; i++) { c.beginPath(); c.arc(0, 0, r * i * 0.32, -0.9, 0.9); c.stroke(); } c.beginPath(); c.arc(-r * 0.6, 0, r * 0.14, 0, 7); c.fill(); break;
    case "reckless": c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.95, 0.1 * r, r * 0.7, r, 0, r); c.bezierCurveTo(-r * 0.7, r, -r * 0.95, 0.1 * r, 0, -r); c.fill(); break;
    case "thin": P([[-0.8, -0.25], [-0.4, -0.85], [0.4, -0.85], [0.8, -0.25], [0, 0.95]], true); c.stroke(); P([[-0.9, 0.8], [0.9, -0.8]]); c.stroke(); break;
    case "held": P([[-0.85, 0.85], [0.55, -0.55], [0.95, -0.95], [0.7, -0.25], [-0.55, 0.95]], true); c.fill(); break;
    case "credit": c.beginPath(); c.arc(0, 0, r * 0.75, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.22, 0, 7); c.fill(); break;
    default: c.beginPath(); c.arc(0, 0, r * 0.6, 0, 7); c.fill();
  }
  c.restore();
}
const GLYPH_COL = { breath: "#9fd8ff", maxbreath: "#9fd8ff", hp: "#ff8fa8", maxhp: "#ff8fa8", gem: "#8fd8ff", xp: "#8fd8ff", strike: "#ffb08a", shield: "#a8f0c0", shadow: "#b9a6ff", debt: "#ffd166", dice: "#e8dcc8", lock: "#c3b1e0", cards: "#e8f0ff" };
let lastBox = null;   // the card box the frame hook just painted (Screens calls frame, then art, for each slot)
function chipRow(c, card, b, locked) {
  const ch = chipsFor(card); if (!ch || (!ch.g.length && !ch.c.length)) return;
  const all = ch.g.map((x) => [x, GAIN]).concat(ch.c.map((x) => [x, COST]));
  let px = Math.max(9, Math.round(b.h * 0.115)), pad = px * 0.45, ih = px * 1.65;
  const measureAll = (p) => { c.font = "700 " + p + "px " + FONT; return all.map(([x]) => p * 1.15 + c.measureText(x[1]).width + p * 1.0); };
  let ws = measureAll(px), gap = px * 0.3, tot = ws.reduce((a, v) => a + v, 0) + gap * (all.length - 1) + (ch.g.length && ch.c.length ? px * 0.9 : 0);
  const avail = b.w - 2 * pad;
  while (tot > avail && px > 8) { px -= 0.5; ws = measureAll(px); gap = px * 0.3; tot = ws.reduce((a, v) => a + v, 0) + gap * (all.length - 1) + (ch.g.length && ch.c.length ? px * 0.9 : 0); }
  ih = px * 1.65;
  let x = b.x + pad, y = b.y + pad;
  c.save(); c.globalAlpha *= locked ? 0.75 : 1;
  all.forEach(([[ic, lab], col], i) => {
    if (i === ch.g.length && ch.g.length) { c.fillStyle = "rgba(255,236,214,0.25)"; c.fillRect(x + px * 0.2, y + ih * 0.15, Math.max(1, px * 0.08), ih * 0.7); x += px * 0.9; }
    const w = ws[i];
    c.fillStyle = "rgba(8,6,6,0.82)"; rr(c, x, y, w, ih, ih / 2); c.fill();
    c.strokeStyle = col; c.globalAlpha *= 0.85; c.lineWidth = Math.max(1, px * 0.1); rr(c, x + 0.5, y + 0.5, w - 1, ih - 1, ih / 2); c.stroke(); c.globalAlpha /= 0.85;
    c.fillStyle = c.strokeStyle = GLYPH_COL[ic] || col; glyph(c, ic, x + px * 0.8, y + ih / 2, px * 0.5);
    c.fillStyle = col; c.font = "700 " + px + "px " + FONT; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(lab, x + px * 1.4, y + ih / 2 + px * 0.04);
    x += w + gap;
  });
  c.restore();
}
// the thread seal(s) on the header row (right of the number badge): which thread this card tugs
function threadSeal(c, card, b) {
  const th = threadsFor(card); if (!th.length || !lastBox) return;
  const k = Math.max(0.4, (b.y - 4 - lastBox.y) / 50), cy = lastBox.y + 30 * k, right = lastBox.x + lastBox.w - 14 * k, r = 11 * k;
  c.save(); c.textBaseline = "middle";
  const one = th.length === 1;
  let x = right;
  const px = Math.max(9, 11 * k);
  const draw = (id, withLabel) => {
    const col = threadCol(id); let w = r * 2;
    if (withLabel) { c.font = "800 " + px + "px " + FONT; w = r * 2 + c.measureText(THREAD_LABEL[id]).width + px * 0.9; }
    x -= w;
    c.fillStyle = "rgba(8,6,6,0.82)"; rr(c, x, cy - r, w, r * 2, r); c.fill();
    c.strokeStyle = col; c.lineWidth = Math.max(1, k * 1.3); rr(c, x + 0.5, cy - r + 0.5, w - 1, r * 2 - 1, r); c.stroke();
    c.fillStyle = c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = 5 * k; glyph(c, id, x + r, cy, r * 0.58); c.shadowBlur = 0;
    if (withLabel) { c.fillStyle = col; c.font = "800 " + px + "px " + FONT; c.textAlign = "left"; c.fillText(THREAD_LABEL[id], x + r * 2 - px * 0.1, cy + px * 0.04); }
    x -= 4 * k;
  };
  th.slice().reverse().forEach((id) => draw(id, one));
  c.restore();
}

// a pick card's art: the painted glyph, then its one-line flavor (dark nursery-rhyme voice) as an italic caption over the bottom of the art
function wrapText(c, str, maxW, maxLines) {
  const out = []; let ln = "";
  for (const wd of String(str).split(" ")) { const t = ln ? ln + " " + wd : wd; if (c.measureText(t).width > maxW && ln) { out.push(ln); ln = wd; } else ln = t; }
  if (ln) out.push(ln);
  if (out.length > maxLines) { out.length = maxLines; out[maxLines - 1] = out[maxLines - 1].replace(/\s*\S*$/, "") + "\u2026"; }
  return out;
}
// Painted card art (R2 bold modern cartoon): PAINTED[pickId] = an Image cover-fitted into the art window; STRIKE_ART[strikeId] is painted
// behind the compact strike cards by the frame hook (Screens gives strike cards no art window). VISUAL ONLY: nothing here touches game state.
// Until an image has decoded, the code-drawn placeholder (paintCard) still shows, so a slow load can never leave a hole.
const PAINTED = {}, STRIKE_ART = {};
const artReady = (() => {
  if (typeof Image === "undefined") return Promise.resolve();
  const waits = [];
  for (const [k, src] of Object.entries(CARD_ART_SRC)) {
    const im = new Image();
    waits.push(new Promise((ok) => { im.onload = im.onerror = ok; }));
    im.src = src;
    if (k.startsWith("strike-")) STRIKE_ART[k.slice(7)] = im; else PAINTED[k] = im;
  }
  for (const [a, b] of Object.entries(CARD_ART_ALIAS)) if (PAINTED[b] && !PAINTED[a]) PAINTED[a] = PAINTED[b];   // 5.2: chain cards share one painting
  // never hang the picture on a stuck load: after 3 s go anyway (the placeholder covers anything not loaded)
  return Promise.race([Promise.all(waits), new Promise((ok) => setTimeout(ok, 3000))]);
})();
// slice 5.1: the painted world (rooms + cutouts). Until an image decodes, the slice 5.0 coded drawing shows (no holes).
const WORLD = {};
if (typeof Image !== "undefined") for (const [k, src] of Object.entries(WORLD_ART_SRC)) { const im = new Image(); im.src = src; WORLD[k] = im; }
const wReady = (k) => !!(WORLD[k] && WORLD[k].complete && WORLD[k].naturalWidth);
// slice 5.2.1 (Splaze t412u): the bold text on the cards and over the cards is ORANGE (it was white #f6ede4): card names, the card-row headline / prompt, option labels and the thread names that sit over the row.
// Warm orange on the dark card panels (contrast about 9:1 to 10:1 on #211a15); one step per dread tier, a touch rustier as the dial climbs, so the dread tint of the cards still reads. Body text stays as it was.
const CARD_ORANGE = ["#ffa94d", "#ffa243", "#f79a40", "#f0933f"];
let orangeNow = CARD_ORANGE[0];
// DV = what the dial looks like this frame (set from the hud at the top of render; read by the card painter, the floor tint and the shadow)
let DV = { dread: 0, tier: 0, taken: [], seen: [], floor: 0, ceil: 2.5 };
function paintPick(c, id, b, alpha) {
  const f = PICK_FLAVOR[id];
  c.save(); c.globalAlpha *= alpha == null ? 1 : alpha;
  const rad = 6 * K; rr(c, b.x, b.y, b.w, b.h, rad); c.clip();
  const img = PAINTED[id], painted = !!(img && img.complete && img.naturalWidth);
  if (painted) { const sc = Math.max(b.w / img.naturalWidth, b.h / img.naturalHeight), w = img.naturalWidth * sc, h = img.naturalHeight * sc; c.drawImage(img, b.x + (b.w - w) / 2, b.y + (b.h - h) / 2, w, h); }
  else paintCard(c, CARD_ART[f.art] ? f.art : "knife", b, 1);
  const card = lastCard && lastCard.art === "pick:" + id ? lastCard : null;
  // scrims: a soft dark top (under the icon row) and bottom (under the flavor line), and an inner edge shadow so the window reads as a recess
  const tg = c.createLinearGradient(0, b.y, 0, b.y + b.h * 0.42); tg.addColorStop(0, painted ? "rgba(6,4,4,0.5)" : "rgba(6,4,4,0.62)"); tg.addColorStop(1, "rgba(6,4,4,0)"); c.fillStyle = tg; c.fillRect(b.x, b.y, b.w, b.h * 0.42);
  const eg = c.createRadialGradient(b.x + b.w / 2, b.y + b.h / 2, Math.min(b.w, b.h) * 0.45, b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) * 0.75); eg.addColorStop(0, "rgba(0,0,0,0)"); eg.addColorStop(1, painted ? "rgba(0,0,0,0.28)" : "rgba(0,0,0,0.45)"); c.fillStyle = eg; c.fillRect(b.x, b.y, b.w, b.h);
  if (card) chipRow(c, card, b, !!(card.locked));
  // slice 5.1: the card's words by dread tier (Off: one word too many; Spoiled: whispers; Dread: the card speaks back: it remembers what you took and what you skipped)
  const flavor = f.flavor ? flavorFor(id, f.flavor, DV.tier, DV.taken, card && card.fresh ? [] : [id]) : f.flavor;
  if (flavor) {
    const px = Math.max(9, Math.round(b.h * 0.115));
    let fpx = px, lines;   // shrink the italic line a little (down to 78%) before it has to be trimmed with an ellipsis
    for (const sc of [1, 0.92, 0.85, 0.78]) { fpx = Math.max(8, Math.round(px * sc)); c.font = "italic 500 " + fpx + "px Georgia, 'DejaVu Serif', serif"; lines = wrapText(c, flavor, b.w - fpx * 1.2, 2); if (!/\u2026$/.test(lines[lines.length - 1])) break; }
    const lh = fpx * 1.22, hh = lines.length * lh + fpx * 0.7;
    const g = c.createLinearGradient(0, b.y + b.h - hh - fpx, 0, b.y + b.h); g.addColorStop(0, "rgba(8,6,6,0)"); g.addColorStop(0.45, "rgba(8,6,6,0.72)"); g.addColorStop(1, "rgba(8,6,6,0.9)");
    c.fillStyle = g; c.fillRect(b.x, b.y + b.h - hh - fpx, b.w, hh + fpx);
    c.textAlign = "center"; c.textBaseline = "top"; c.fillStyle = "rgba(255,236,214,0.92)";
    lines.forEach((l, i) => c.fillText(l, b.x + b.w / 2, b.y + b.h - hh + fpx * 0.3 + i * lh));
  }
  c.restore();
  // the engraved window edge (outside the clip): a bright hairline over a dark one
  c.save(); c.globalAlpha *= alpha == null ? 1 : alpha; c.strokeStyle = "rgba(0,0,0,0.65)"; c.lineWidth = Math.max(1.5, 2 * K); rr(c, b.x, b.y, b.w, b.h, rad); c.stroke();
  c.strokeStyle = "rgba(255,226,196,0.28)"; c.lineWidth = Math.max(1, K); rr(c, b.x - 1.5 * K, b.y - 1.5 * K, b.w + 3 * K, b.h + 3 * K, rad + 1.5 * K); c.stroke(); c.restore();
  if (card) threadSeal(c, card, b);
  if (card && typeof card.dread === "number" && !card.locked) dreadDrop(c, card, b, alpha);
  return true;
}
// slice 5.1: an ink drop on the art window says how far this card tips the scale (+0.3); a nudged card (the dial lagged behind) says DARK, honestly
function dreadDrop(c, card, b, alpha) {
  const d = card.dread || 0, r = Math.max(9, b.h * 0.14), cx = b.x + b.w - r * 1.25, cy = b.y + b.h * 0.56;
  c.save(); c.globalAlpha *= alpha == null ? 1 : alpha;
  c.beginPath(); c.moveTo(cx, cy - r * 1.55); c.bezierCurveTo(cx + r * 0.9, cy - r * 0.5, cx + r, cy + r * 0.2, cx, cy + r); c.bezierCurveTo(cx - r, cy + r * 0.2, cx - r * 0.9, cy - r * 0.5, cx, cy - r * 1.55); c.closePath();
  c.fillStyle = d > 0 ? (d >= 0.6 ? "#2a1030" : "#1d1420") : "#3c4a44"; c.fill(); c.lineWidth = Math.max(1.5, r * 0.16); c.strokeStyle = d > 0 ? "rgba(214,190,255,0.85)" : "rgba(190,240,210,0.8)"; c.stroke();
  c.fillStyle = d > 0 ? "#e9dcff" : "#d8f5e6"; c.font = "800 " + Math.round(r * 0.78) + "px " + FONT; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(d > 0 ? "+" + (Math.round(d * 10) / 10) : "0", cx, cy + r * 0.05);
  if (card.dark) {
    const tw = r * 3.4, th = r * 1.1, tx = b.x + r * 0.5, ty = b.y + b.h * 0.56 - th / 2;
    c.fillStyle = "rgba(26,10,34,0.9)"; rr(c, tx, ty, tw, th, th * 0.3); c.fill(); c.strokeStyle = "rgba(200,170,255,0.8)"; c.lineWidth = Math.max(1, r * 0.1); c.stroke();
    c.fillStyle = "#e3d2ff"; c.font = "900 " + Math.round(r * 0.72) + "px " + FONT; if ("letterSpacing" in c) c.letterSpacing = (r * 0.12) + "px"; c.fillText("DARK", tx + tw / 2, ty + th / 2 + 0.5); if ("letterSpacing" in c) c.letterSpacing = "0px";
  }
  c.restore();
}
let lastCard = null;
// card frame (Screens' frame hook): dark lacquered card, a family-colored top band and inner hairline, a soft glow when chosen
const FAMC = { strike: "#ff7a59", upgrade: "#8fd8ff", stance: "#ffb36b", spoils: "#7fe0a8", loot: "#ffd166", gasp: "#ff9a7a", shadow: "#b9a6ff", refuse: "#e8f0ff", story: "#c7a6ff", bargain: "#7fe8d0", combo: "#ff5fd0" };
function cardFrame(c, card, box, st) {
  lastBox = { x: box.x, y: box.y, w: box.w, h: box.h }; lastCard = card;
  const col = FAMC[card && card.family] || "#ffb36b", r = Math.max(8, Math.min(box.w, box.h) * 0.06);
  c.save();
  if (st && (st.selected || st.hover) && !(typeof anim !== "undefined" && anim.dealing)) { c.shadowColor = col; c.shadowBlur = Math.min(box.w, box.h) * (st.selected ? 0.16 : 0.08); }
  else { c.shadowColor = "rgba(0,0,0,0.6)"; c.shadowBlur = Math.min(box.w, box.h) * 0.08; c.shadowOffsetY = box.h * 0.02; }
  const g = c.createLinearGradient(0, box.y, 0, box.y + box.h); g.addColorStop(0, "#211915"); g.addColorStop(0.55, "#16110e"); g.addColorStop(1, "#0e0b09");
  rr(c, box.x, box.y, box.w, box.h, r); c.fillStyle = g; c.fill();
  c.shadowColor = "transparent"; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.save(); rr(c, box.x, box.y, box.w, box.h, r); c.clip();
  const sa = card && card.family === "strike" && STRIKE_ART[card.id];
  if (sa && sa.complete && sa.naturalWidth) {   // the strike painting on the right 64% of the card, fading into the lacquer under the text
    const aw = box.w * 0.64, ax = box.x + box.w - aw, sc = Math.max(aw / sa.naturalWidth, box.h / sa.naturalHeight), w = sa.naturalWidth * sc, h = sa.naturalHeight * sc;
    c.globalAlpha = 0.9; c.drawImage(sa, ax + (aw - w) / 2, box.y + (box.h - h) / 2, w, h); c.globalAlpha = 1;
    const fg = c.createLinearGradient(box.x, 0, box.x + box.w, 0); fg.addColorStop(0.3, "rgba(22,17,14,1)"); fg.addColorStop(0.62, "rgba(22,17,14,0.55)"); fg.addColorStop(1, "rgba(22,17,14,0.18)");
    c.fillStyle = fg; c.fillRect(box.x, box.y, box.w, box.h);
    const bg = c.createLinearGradient(0, box.y + box.h * 0.55, 0, box.y + box.h); bg.addColorStop(0, "rgba(14,11,9,0)"); bg.addColorStop(1, "rgba(14,11,9,0.8)");
    c.fillStyle = bg; c.fillRect(box.x, box.y + box.h * 0.55, box.w, box.h * 0.45);
  }
  c.fillStyle = col; c.globalAlpha = 0.9; c.fillRect(box.x, box.y, box.w, Math.max(3, box.h * 0.012));
  const sh = c.createRadialGradient(box.x + box.w * 0.5, box.y, 0, box.x + box.w * 0.5, box.y, box.h * 0.7); sh.addColorStop(0, "rgba(255,220,180,0.07)"); sh.addColorStop(1, "rgba(255,220,180,0)");
  c.globalAlpha = 1; c.fillStyle = sh; c.fillRect(box.x, box.y, box.w, box.h);
  c.restore();
  c.lineWidth = st && st.selected ? Math.max(2, box.w * 0.014) : 1; c.strokeStyle = st && st.selected ? col : "rgba(255,226,196,0.16)";
  rr(c, box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1, r); c.stroke();
  c.strokeStyle = "rgba(255,226,196,0.06)"; c.lineWidth = 1; rr(c, box.x + 5, box.y + 5, box.w - 10, box.h - 10, r * 0.7); c.stroke();
  if (card && card.family === "combo") {   // slice 4: a combo card wears a hot double rim and a COMBO tab
    const pu = 0.6 + 0.4 * Math.sin((typeof anim !== "undefined" ? anim.f : 0) / 9);
    c.shadowColor = col; c.shadowBlur = Math.min(box.w, box.h) * 0.09 * pu; c.strokeStyle = col; c.lineWidth = Math.max(2.5, box.w * 0.016);
    rr(c, box.x + 1.5, box.y + 1.5, box.w - 3, box.h - 3, r); c.stroke(); c.shadowBlur = 0;
    const px = Math.max(9, box.h * 0.034), tw = px * 4.6, tx = box.x + box.w / 2 - tw / 2, ty = box.y - px * 0.85;
    c.fillStyle = col; rr(c, tx, ty, tw, px * 1.6, px * 0.5); c.fill();
    c.fillStyle = "#1a0614"; c.font = "900 " + px + "px " + FONT; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("COMBO", box.x + box.w / 2, ty + px * 0.82);
  }
  c.restore(); return true;
}

// ------------------------------------------------------------------ one fight = one game from the slice adapter
// ------------------------------------------------------------------ slice 4.1: AUDIO (glue only; it watches the game, never writes it) + the fanfare visual pops
// slice 5.0: ONE bus (block 13) carries the decision signal; the fanfare (audio glue) and the tales listen. The Save system (block 12) keeps the tales' seen-flags.
const EVENTS = createEvents();
const SAVE = createSave();
const AUDIO = createAudioGlue({ PICKS, NUMBERS, pop: (p) => firePop(p), events: EVENTS });
const WEB = createDecisionWeb({ events: EVENTS, PICKS, NUMBERS, PICK_TITLES, dread: () => AUDIO.dread });   // 5.1: the web reads the game's dial from the hud (this is only the fallback)
// tales: on in normal play; off in the probe / live / shot / audio test modes (and for the bots, which never load this file). #tales=on|off overrides.
const TALES_PARAM = params.get("tales"), TALETEST = params.has("talestest");
const TALES = createTales({ save: SAVE, enabled: TALES_PARAM !== "off" && (TALES_PARAM === "on" || TALETEST || (!SHOT && !PROBE && !LIVE && !params.has("audiotest"))), now: () => performance.now() });
EVENTS.on("decision", (d) => TALES.onSignal(d));
const AUDIOUI = createAudioPanel(AUDIO, canvas, () => ({ W, H, K }), { tales: TALES });
AUDIO.taleOpen = () => !!TALES.page;   // 5.2: a reaction line never plays over a tale card
const taleKeys = new Set();
// slice 5.0: the tale page's input capture. Registered AFTER the sound panel's window listeners (the panel still sees the press: it unlocks audio, N / O still work)
// and BEFORE the game's Input is created, so the page takes the press first even for key events dispatched on window itself (listeners there run in registration order).
window.addEventListener("keydown", (e) => {
  if (!TALES.page) return;
  e.preventDefault(); e.stopImmediatePropagation(); taleKeys.add(e.code);
  if (e.repeat) return;
  taleClose(e.code === "Escape" ? "esc" : "key");
}, true);
window.addEventListener("keyup", (e) => { if (taleKeys.has(e.code)) { taleKeys.delete(e.code); e.stopImmediatePropagation(); } }, true);
for (const t of ["pointerdown", "mousedown", "pointerup", "mouseup", "click", "contextmenu", "touchstart"]) window.addEventListener(t, (e) => {
  if (!TALES.page) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (t === "pointerdown") taleClose(e.button === 2 ? "esc" : "click");
}, true);
const POPS = [];   // screen-space visual pops: { kind: "conf" | "ash" | "ring" | "flash", ... } (visual only; deterministic hash, no random)
let popSeq = 0;
function firePop({ tier, dread, soured }) {
  if (!run) return;
  popSeq++;
  const h = (i, k) => fxHash(popSeq * 977 + i * 31 + (k || 0)), ashP = Math.max(0, Math.min(1, (dread - 0.6) / 0.3));   // 5.1: ash from dial 6 (Spoiled) to 9
  const st = run.game.board.state(), ts = NUMBERS.tileSize, hx = st.hero.x / ts, hy = st.hero.y / ts;
  const ring = (n, col, life, big) => POPS.push({ kind: "ring", x: 0.5, y: 0.52, n, col, t: 0, life, big });
  const conf = (n, spread, up) => { for (let i = 0; i < n && POPS.length < 420; i++) {
    const ash = h(i, 3) < ashP, a = -Math.PI / 2 + (h(i, 1) - 0.5) * spread, v = (0.35 + h(i, 2) * 0.75) * up;
    POPS.push({ kind: ash ? "ash" : "conf", x: 0.5 + (h(i, 5) - 0.5) * (spread > 3 ? 1.1 : 0.3), y: spread > 3 ? -0.05 - h(i, 6) * 0.2 : 0.52, vx: Math.cos(a) * v * (spread > 3 ? 0.15 : 0.7), vy: spread > 3 ? 0.15 + h(i, 7) * 0.3 : Math.sin(a) * v,
      rot: h(i, 8) * 6, vr: (h(i, 9) - 0.5) * 9, w: 0.006 + h(i, 4) * 0.008, hue: Math.floor(h(i, 10) * 360), t: 0, life: ash ? 2.6 + h(i, 11) * 1.4 : 2.0 + h(i, 11) * 1.2 }); } };
  const warm = soured ? "#b9a79a" : "#ffd27a";
  if (tier === 1) { sparkle(hx, hy - 0.3, 6, dread > 0.5 ? "#c9b7a8" : "#ffe8a8"); }
  else if (tier === 2) { sparkle(hx, hy - 0.3, 10, warm); ring(1, warm, 0.55, false); conf(16, 1.8, 0.7); run.shake = Math.max(run.shake, 0.06); }   // 5.2 (t406u): every pick gets confetti; T1 stays a quick sparkle
  else if (tier === 3) { ring(2, warm, 0.8, false); conf(46, 2.4, 1); run.shake = Math.max(run.shake, 0.18); POPS.push({ kind: "flash", col: soured ? "rgba(120,110,100," : "rgba(255,230,160,", t: 0, life: 0.35, a: 0.22 }); }
  else if (tier === 4) { ring(3, dread >= 0.6 ? "#b48aa2" : "#ff7ac6", 0.95, true); conf(80, 2.8, 1.25); run.shake = Math.max(run.shake, 0.3); POPS.push({ kind: "flash", col: "rgba(255,120,200,", t: 0, life: 0.45, a: 0.3 }); }
  else if (tier === 5) { ring(4, soured ? "#a89888" : "#ffe07a", 1.3, true); conf(120, 6.28, 1.5); conf(70, 6.28, 1); run.shake = Math.max(run.shake, 0.4); POPS.push({ kind: "flash", col: soured ? "rgba(90,80,75," : "rgba(255,220,120,", t: 0, life: 0.7, a: soured ? 0.3 : 0.38 }); }
}
function stepPops() {
  for (const p of POPS) {
    p.t += DT;
    if (p.kind === "conf") { p.vy += 1.1 * DT; p.x += p.vx * DT; p.y += p.vy * DT; p.rot += p.vr * DT; }
    else if (p.kind === "ash") { p.vy = Math.min(0.12 + p.t * 0.02, 0.2); p.vx += Math.sin(p.t * 3 + p.rot) * 0.05 * DT; p.x += p.vx * DT; p.y += p.vy * DT; p.rot += p.vr * 0.25 * DT; }
  }
  for (let i = POPS.length - 1; i >= 0; i--) if (POPS[i].t >= POPS[i].life) POPS.splice(i, 1);
}
function drawPops() {
  if (!POPS.length) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const p of POPS) {
    const k = p.t / p.life;
    if (p.kind === "flash") { ctx.fillStyle = p.col + (p.a * (1 - k) * (1 - k)) + ")"; ctx.fillRect(0, 0, W, H); }
    else if (p.kind === "ring") {
      const cx = W * p.x, cy = H * p.y, e = 1 - (1 - k) * (1 - k) * (1 - k); ctx.globalAlpha = 1 - k; ctx.strokeStyle = p.col; ctx.fillStyle = p.col;
      for (let r = 0; r < p.n; r++) { const rk = Math.max(0, e - r * 0.12); ctx.lineWidth = Math.max(2, (p.big ? 9 : 5) * K * (1 - k)); ctx.beginPath(); ctx.arc(cx, cy, rk * Math.min(W, H) * (p.big ? 0.55 : 0.34), 0, 7); ctx.stroke(); }
      for (let i = 0; i < (p.big ? 16 : 10); i++) { const a = i / (p.big ? 16 : 10) * 6.283 + p.t, r0 = e * Math.min(W, H) * (p.big ? 0.3 : 0.2), r1 = r0 + (p.big ? 46 : 28) * K * (1 - k); ctx.lineWidth = Math.max(1.5, 3 * K); ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke(); }
      ctx.globalAlpha = 1;
    } else if (p.kind === "conf") {
      ctx.globalAlpha = Math.min(1, (1 - k) * 2.2); ctx.fillStyle = "hsl(" + p.hue + ",85%,62%)"; ctx.save(); ctx.translate(p.x * W, p.y * H); ctx.rotate(p.rot); ctx.fillRect(-p.w * W / 2, -p.w * W / 4, p.w * W, p.w * W / 2); ctx.restore();
    } else if (p.kind === "ash") {
      ctx.globalAlpha = Math.min(0.85, (1 - k) * 1.6); ctx.fillStyle = p.hue % 7 === 0 ? "#c4602f" : p.hue % 2 ? "#4a4440" : "#7a726b"; ctx.save(); ctx.translate(p.x * W, p.y * H); ctx.rotate(p.rot);
      if (p.hue % 7 === 0) { ctx.beginPath(); ctx.arc(0, 0, p.w * W * 0.28, 0, 7); ctx.fill(); } else ctx.fillRect(-p.w * W / 2, -p.w * W / 3, p.w * W, p.w * W * 0.66); ctx.restore();
    }
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
const input = createInput(SLICE_CONTROLS + "\naction replay KeyR\n", { target: canvas });   // R: replay on the end card (browser only)
const makeGame = makeSliceGame({ art: iconArt });   // room 1 (the probe's scripted fights use it)
let run = null;
let CARCASS = carcassTiles(1);   // the hanging carcasses of the current room's map (set by newRun)
// slice 4: run = ONE ROOM of the run (seed = the run seed; the room plays on roomSeed(seed, room)). Room k+1 is built from room k's carryOut().
function newRun(seed, code, room, carry) {
  room = room || 1; carry = carry || null;
  const rs = roomSeed(seed, room);
  const tapes = createReplay({ input, seed: rs });
  if (code) tapes.play(code); else tapes.record();
  const game = makeSliceGame(Object.assign({ art: iconArt, room, carry, loomLive: LOOMLIVE }, TESTOPT ? { test: JSON.parse(JSON.stringify(TESTOPT)) } : {}))({ seed: rs, input, tapes });
  CARCASS = carcassTiles(room);
  game.screens.bind(input, { canvas });
  AUDIO.attach(game); AUDIO.newRoom(room);   // slice 4.1: audio only watches this game
  WEB.attach(game, { room, newRun: room === 1 });   // slice 5.0: the decision web watches it too (after the audio, so the stamp still plays before its fanfare)
  if (room === 1) TALES.newRun();
  TALES.newRoom();
  styleTools(game);
  const h0 = game.hud();
  const r = { seed, room, carry, tapes, game, code: null, replaying: !!code, tick: 0, ended: 0, show: {}, face: 1, shake: 0, lastHp: h0.hp, lastCHp: null, toasts: [], logN: 0,
    // visual-only juice state (read from the hud each tick; never written back)
    fx: [], flash: {}, lastC: {}, hurtT: 0, freezeT: -1, prevMode: game.board.mode(), lastPurse: h0.purse, lastXp: h0.xp, lastShadow: h0.shadow, shadowPulse: 0, firstFreeze: true,
    hpFalls: [], hpGains: [], breathPulse: 0, breathUp: true, lastBreath: null, needle: null,
    // slice 5.1 (visual only): dial pops, the floor-bump flicker, the scale's spring, lunges, the shadow's copy of your steps
    dvSeq: null, dreadPops: [], bumpSeq: null, bumpT: 0, scale: { x: h0.dread || 0, v: 0 }, lunge: {}, windPrev: [], lastHpL: h0.hp, trail: [] };
  { const bm = game.screens.meters().find((m) => m.id === "breath"); r.lastBreath = bm ? bm.value : 0; r.needle = { x: r.lastBreath, v: 0 }; }
  const st = game.board.state();
  r.show.hero = { x: st.hero.x, y: st.hero.y };
  for (const cr of st.creatures) r.show[cr.id] = { x: cr.x, y: cr.y };
  return r;
}
function styleTools(game) {
  game.board.style({ wall: "rgba(0,0,0,0)", grid: "rgba(255,236,214,0.07)", reach: "rgba(255,206,140,0.15)", reachEdge: "rgba(255,214,160,0.55)",
    range: "rgba(255,190,120,0.55)", rangeFill: "rgba(255,190,120,0.045)", rangeWidth: 2, target: "#ffcf5a", safe: "rgba(120,220,170,0.3)" });
  game.screens.style({ font: FONT, panel: "#16120f", panel2: "#211a15", edge: "#5a4334", text: orangeNow, dim: "#c2b2a4", accent: "#ffb36b", target: "#ffcf5a",
    family: Object.assign({}, FAMC), frame: cardFrame, meterFill: "#ffb36b", meterBack: "#2b221c", meterEmpty: "#3e3129", veilLight: "rgba(8,10,16,0.22)" });
}
let seedNext = Math.max(1, Math.floor(+params.get("seed") || 1));   // #seed=N starts the first run on seed N (the live self-test uses it)
run = newRun(seedNext);

// ------------------------------------------------------------------ fixed-tick logic (SplazeLoop)
const loop = createLoop({ hz: 60, maxSteps: 8, seed: 7 });
let gameTicks = 0;   // logic ticks that really ran (a tale page stops them: the world waits)
function logic() {
  AUDIO.step(DT);
  if (TALES.page) { stepPops(); return; }   // slice 5.0: while a tale page is up nothing advances (no game tick, no input step, no replay tick)
  if (titleOn) { AUDIO.title(); input.step(); if (input.pressed("cms-confirm") || input.pressed("wait")) { titleOn = false; run = newRun(seedNext); } return; }
  const g = run.game;
  if (!g.outcome()) {
    g.step(DT);
    run.tick++;
    const hud = g.hud();
    juice(g, hud);
    AUDIO.observe(g, hud);   // slice 4.1: read-only
    WEB.observe(g, hud);     // slice 5.0: world moments + the frozen-turn T1 decision on the signal (read-only)
    // toasts: every NEW log line (slice 4 fix: compare by turn + text; hud() returns a fresh clone each tick, so object identity always differed)
    if (hud.log.length) { const lk = hud.log.map((l) => l.turn + "|" + l.text); const prev = run.lastLogKeys || []; const fresh = lk.filter((k) => !prev.includes(k)); run.lastLogKeys = lk;
      for (const k of fresh) { run.toasts.push({ text: k.slice(k.indexOf("|") + 1), t: 0 }); if (run.toasts.length > 3) run.toasts.shift(); } }
    if (g.outcome() && !run.replaying) run.code = run.tapes.stop();
  } else {
    run.ended++;
    if (!run.audioEnded) { run.audioEnded = true; WEB.ended(g.outcome(), g.hud(), run); AUDIO.ended(g.outcome(), g.hud(), run); }   // 5.0: the T5 decision on the signal, then the stings
    input.step();
    if (run.ended < 20) { /* let the last press settle */ }
    else if (input.pressed("cms-confirm") || input.pressed("wait")) {
      if (g.outcome() === "won" && run.room < NUMBERS.rooms) run = newRun(run.seed, null, run.room + 1, g.carryOut());   // through the door: the wave break, then the next room
      else { seedNext++; run = newRun(seedNext); }   // the run is over: a new run on the next seed
    }
    else if (run.code && input.pressed("replay")) { const code = run.code, seed = run.seed, room = run.room, carry = run.carry; run = newRun(seed, code, room, carry); run.code = code; }
  }
  for (const f of run.hpFalls) f.t += DT;
  for (const f of run.hpGains) f.t += DT;
  run.hpFalls = run.hpFalls.filter((f) => f.t < 0.8); run.hpGains = run.hpGains.filter((f) => f.t < 0.6);
  run.breathPulse = Math.max(0, run.breathPulse - DT);
  for (const f of run.fx) f.t += DT;
  run.fx = run.fx.filter((f) => f.t < f.life);
  for (const id in run.flash) run.flash[id] = Math.max(0, run.flash[id] - DT);
  run.hurtT = Math.max(0, run.hurtT - DT);
  if (run.freezeT >= 0) run.freezeT += DT;
  run.shadowPulse = Math.max(0, run.shadowPulse - DT);
  run.bumpT = Math.max(0, run.bumpT - DT); for (const p of run.dreadPops) p.t += DT; run.dreadPops = run.dreadPops.filter((p) => p.t < 2.2);
  for (const id in run.lunge) run.lunge[id] = Math.max(0, run.lunge[id] - DT);
  for (const t of run.toasts) t.t += DT;
  run.toasts = run.toasts.filter((t) => t.t < 4.5);
  if (run.shake > 0) run.shake = Math.max(0, run.shake - DT);
  stepPops();
  gameTicks++;
  if (TALES.active()) { const pg = TALES.endTick(gameTicks); if (pg && pg !== taleShown) taleOpened(pg); }
}
// ------------------------------------------------------------------ slice 5.0: FIRST-TIME TALES. A page takes the next key / click (it never reaches the game's Input), Esc skips.
let taleShown = null, taleGraceMs = TALETEST ? 0 : 260, taleFade = 0;
function taleOpened(pg) { taleShown = pg; taleFade = 0; AUDIO.sfx("flip", 0.75); }
function taleClose(how) {
  if (!TALES.page) return false;
  if (performance.now() - (TALES.page.shownAt || 0) < taleGraceMs) return false;   // a key already held when the page opened can't turn it by accident
  TALES.dismiss(how); taleShown = null; AUDIO.sfx("flip", 0.5);
  if (TALES.justTurnedOff) { TALES.justTurnedOff = false; if (run) { run.toasts.push({ text: "Tales off. Turn them back on in the Sound panel (O).", t: 0 }); if (run.toasts.length > 3) run.toasts.shift(); } }
  return true;
}


// ------------------------------------------------------------------ juice: compare this tick's hud with the last one and spawn visual effects only
const fxHash = (n) => { let h = Math.imul(n ^ 0x9e3779b9, 2654435761) >>> 0; h ^= h >>> 15; return (h >>> 0) / 4294967296; };
function popText(x, y, str, color, big) { run.fx.push({ kind: "num", x, y, str, color, big: !!big, t: 0, life: 1.1 }); }
function sparkle(x, y, n, color) { for (let i = 0; i < n; i++) run.fx.push({ kind: "spark", x, y, a: fxHash(run.tick * 31 + i) * Math.PI * 2, v: 0.6 + fxHash(run.tick * 17 + i * 7) * 1.4, color, t: 0, life: 0.7 + fxHash(i * 13 + run.tick) * 0.4 }); }
function juice(g, hud) {
  const st = g.board.state(), ts = NUMBERS.tileSize, hx = st.hero.x / ts, hy = st.hero.y / ts;
  if (hud.hp < run.lastHp) { const d = run.lastHp - hud.hp; run.shake = Math.min(0.5, 0.22 + d * 0.08); run.hurtT = 0.45; popText(hx, hy - 0.55, "-" + d, "#ff6b5a", d >= 2); }
  else if (hud.hp > run.lastHp) popText(hx, hy - 0.55, "+" + (hud.hp - run.lastHp) + " HP", "#8ff0b0");
  if (hud.hp < run.lastHp) for (let i = hud.hp; i < run.lastHp; i++) run.hpFalls.push({ i, t: 0 });
  else if (hud.hp > run.lastHp) for (let i = run.lastHp; i < hud.hp; i++) run.hpGains.push({ i, t: 0 });
  { const bm = g.screens.meters().find((m) => m.id === "breath"); if (bm && run.lastBreath !== null && bm.value !== run.lastBreath) { run.breathPulse = 0.6; run.breathUp = bm.value > run.lastBreath; } if (bm) run.lastBreath = bm.value; }
  run.lastHp = hud.hp;
  const alive = new Set();
  for (const c of st.creatures) {
    alive.add(c.id);
    const hp = hud.creatureHp[c.id], last = run.lastC[c.id];
    if (last && hp < last.hp) { const d = last.hp - hp; run.flash[c.id] = 0.2; run.shake = Math.max(run.shake, 0.14); popText(c.x / ts, c.y / ts - 0.5, "-" + d, "#ffd27a", d >= 2); }
    run.lastC[c.id] = { hp, x: c.x / ts, y: c.y / ts };
  }
  for (const id of Object.keys(run.lastC)) if (!alive.has(id)) { const c = run.lastC[id]; sparkle(c.x, c.y, 14, "#ff9a7a"); popText(c.x, c.y - 0.5, "DOWN", "#ffe2c2", true); run.shake = Math.max(run.shake, 0.2); delete run.lastC[id]; }
  // 5.2: decision XP gets its own "+N XP" pop (the gem pop counts only the rest)
  const dxpNow = hud.dxp || 0, dd = dxpNow - (run.lastDxp === undefined ? dxpNow : run.lastDxp); run.lastDxp = dxpNow;
  if (dd > 0) popText(hx + 0.35, hy - 1.35, "+" + dd + " XP", /^settled|Loom/.test((hud.dxpLast || {}).why || "") ? "#bfffd8" : "#8fe3ff", dd >= 3);
  const xpGem = hud.xp - Math.max(0, dd);
  if (hud.purse + xpGem > run.lastPurse + run.lastXp && xpGem >= run.lastXp) { const d = Math.max(xpGem - run.lastXp, hud.purse - run.lastPurse); sparkle(hx, hy - 0.2, 10 + d * 2, "#9fe0ff"); popText(hx, hy - 0.9, "+" + d + " gem" + (d > 1 ? "s" : ""), "#9fe0ff"); }
  run.lastPurse = hud.purse; run.lastXp = hud.xp;
  if (run.lastLevel !== undefined && hud.level > run.lastLevel) { const bonus = hud.screen && /^LEVEL UP FOR LEVELING UP/.test(hud.screen.title || ""); popText(hx, hy - 1.9, bonus ? "LEVEL UP FOR LEVELING UP!" : "LEVEL " + hud.level + "!", bonus ? "#ff9ee6" : "#ffe07a", true); run.shake = Math.max(run.shake, bonus ? 0.3 : 0.12); }   // 5.2: every level shouts
  run.lastLevel = hud.level;
  if (hud.shadow < run.lastShadow) run.shadowPulse = 0.9;
  run.lastShadow = hud.shadow;
  // slice 5.1: the dial moved (a pop beside the scale), a floor bump (the lights flicker), a creature struck you (it lunges), you struck (the Butcher lunges)
  if (run.dvSeq == null) run.dvSeq = 0;
  for (const e of hud.dreadLog || []) if (e.seq > run.dvSeq) { run.dvSeq = e.seq; if (e.delta || e.capped) run.dreadPops.push({ d: e.delta, capped: !!e.capped, bump: !!e.bump, t: 0 }); if (run.dreadPops.length > 4) run.dreadPops.shift(); }
  if (hud.bump && hud.bump.seq !== run.bumpSeq) { run.bumpSeq = hud.bump.seq; run.bumpT = 1.6; }
  if (hud.hp < run.lastHpL) for (const id of run.windPrev || []) run.lunge[id] = 0.3;
  run.lastHpL = hud.hp;
  for (const c of st.creatures) if (run.flash[c.id] === 0.2) run.lunge.hero = 0.25;
  const mode = g.board.mode();
  if (mode === "turn" && run.prevMode !== "turn") { run.freezeT = 0; run.firstFreezeBeat = run.firstFreeze; run.firstFreeze = false; }
  run.prevMode = mode;
}

// ------------------------------------------------------------------ painting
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
// slice 5.1: the painted room. The walls fill the screen (a little overscan), the floor is painted to the exact 9 x 6 board. The dread tints both (desaturate, darken, cool).
const dreadT = (d) => Math.max(0, Math.min(1, (d - 1) / 8.5));
function drawFloor(L, time) {
  const rm = Math.max(1, Math.min(3, run.room || 1)), fk = "floor-" + rm, wk = "walls-" + rm;
  if (!wReady(fk)) return drawFloorCoded(L, time);
  const { cols, rows, T, v } = L, t = dreadT(DV.dread);
  ctx.save(); ctx.filter = "saturate(" + (1 - 0.5 * t).toFixed(2) + ") brightness(" + (1 - 0.3 * t).toFixed(2) + ") hue-rotate(" + (-16 * t).toFixed(0) + "deg)";
  if (wReady(wk)) ctx.drawImage(WORLD[wk], -W * 0.03, -H * 0.03, W * 1.06, H * 1.06);
  ctx.drawImage(WORLD[fk], v.x, v.y, cols * T, rows * T);
  ctx.restore();
  // an ink frame + a soft inner shadow at the top edge, so the board reads as the room's floor
  ctx.strokeStyle = "#0a0f14"; ctx.lineWidth = Math.max(3, T * 0.07); rr(ctx, v.x - T * 0.02, v.y - T * 0.02, cols * T + T * 0.04, rows * T + T * 0.04, T * 0.05); ctx.stroke();
  const g1 = ctx.createLinearGradient(0, v.y, 0, v.y + T * 0.35); g1.addColorStop(0, "rgba(5,10,18,0.35)"); g1.addColorStop(1, "rgba(5,10,18,0)"); ctx.fillStyle = g1; ctx.fillRect(v.x, v.y, cols * T, T * 0.35);
}
function drawFloorCoded(L, time) {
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
function drawButcherCoded(L, p, time, moving, face, hurt) {
  const { T, v } = L, x = v.x + p.x * v.scale, y = v.y + p.y * v.scale;
  const bob = moving ? Math.abs(Math.sin(time * 10)) * T * 0.05 : Math.sin(time * 2) * T * 0.012;
  ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.ellipse(x, y + T * 0.32, T * 0.3, T * 0.11, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(face * 1.05, 1.05);
  if (hurt > 0) ctx.translate(Math.sin(time * 90) * T * 0.03, 0);
  // slice 3.2 R2 nudge (visual only): the board Butcher now matches the painted cards - thick ink outlines, flat bright colors,
  // white shirt + red apron, tan skin, red round nose, a big curled dark moustache and a puffy chef hat. Same size and footprint as before.
  const OL = Math.max(2, T * 0.032), INK = "#150e0b";
  const ink = () => { ctx.lineWidth = OL; ctx.strokeStyle = INK; ctx.lineJoin = "round"; ctx.stroke(); };
  // legs
  ctx.fillStyle = "#2b2622"; rr(ctx, -T * 0.16, T * 0.12, T * 0.12, T * 0.2, T * 0.04); ctx.fill(); ink(); rr(ctx, T * 0.04, T * 0.12, T * 0.12, T * 0.2, T * 0.04); ctx.fill(); ink();
  // white shirt body, rolled sleeves
  ctx.fillStyle = "#fbf5ea"; rr(ctx, -T * 0.25, -T * 0.28, T * 0.5, T * 0.46, T * 0.16); ctx.fill(); ink();
  // red apron with a darker stain
  ctx.fillStyle = "#c22a2e"; rr(ctx, -T * 0.19, -T * 0.18, T * 0.38, T * 0.38, T * 0.08); ctx.fill(); ink();
  ctx.fillStyle = "#7e1218"; ctx.beginPath(); ctx.ellipse(T * 0.06, T * 0.06, T * 0.07, T * 0.045, 0.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(-T * 0.08, -T * 0.06, T * 0.025, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = Math.max(1, T * 0.016); ctx.beginPath(); ctx.moveTo(-T * 0.15, -T * 0.13); ctx.lineTo(-T * 0.15, T * 0.1); ctx.stroke();
  // head: tan skin, red round nose, big curled moustache, bushy brows
  ctx.fillStyle = "#e8a46c"; ctx.beginPath(); ctx.arc(0, -T * 0.4, T * 0.17, 0, 7); ctx.fill(); ink();
  ctx.fillStyle = "#2a1a12"; ctx.beginPath(); ctx.ellipse(-T * 0.065, -T * 0.32, T * 0.085, T * 0.04, 0.25, 0, 7); ctx.ellipse(T * 0.075, -T * 0.32, T * 0.085, T * 0.04, -0.25, 0, 7); ctx.fill();   // moustache
  ctx.beginPath(); ctx.arc(-T * 0.15, -T * 0.345, T * 0.028, 0, 7); ctx.arc(T * 0.16, -T * 0.345, T * 0.028, 0, 7); ctx.fill();   // curls
  ctx.fillStyle = "#e0453a"; ctx.beginPath(); ctx.arc(T * 0.02, -T * 0.37, T * 0.042, 0, 7); ctx.fill(); ctx.lineWidth = Math.max(1, OL * 0.5); ctx.strokeStyle = INK; ctx.stroke();   // nose
  ctx.fillStyle = "#1b1410"; ctx.beginPath(); ctx.arc(T * 0.07, -T * 0.435, T * 0.024, 0, 7); ctx.arc(-T * 0.04, -T * 0.435, T * 0.024, 0, 7); ctx.fill();
  ctx.strokeStyle = "#2a1a12"; ctx.lineWidth = Math.max(1.5, T * 0.03); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-T * 0.09, -T * 0.485); ctx.lineTo(-T * 0.01, -T * 0.47); ctx.moveTo(T * 0.03, -T * 0.47); ctx.lineTo(T * 0.11, -T * 0.485); ctx.stroke(); ctx.lineCap = "butt";
  // puffy chef hat
  ctx.fillStyle = "#ffffff"; rr(ctx, -T * 0.15, -T * 0.62, T * 0.3, T * 0.1, T * 0.03); ctx.fill(); ink();
  ctx.beginPath(); ctx.arc(-T * 0.09, -T * 0.66, T * 0.08, 0, 7); ctx.arc(T * 0.0, -T * 0.7, T * 0.09, 0, 7); ctx.arc(T * 0.09, -T * 0.66, T * 0.08, 0, 7); ctx.fill(); ink();
  ctx.fillStyle = "#ffffff"; rr(ctx, -T * 0.135, -T * 0.64, T * 0.27, T * 0.09, T * 0.02); ctx.fill();
  // cleaver
  ctx.save(); ctx.translate(T * 0.27, -T * 0.06); ctx.rotate(-0.5 + (moving ? Math.sin(time * 10) * 0.12 : 0));
  ctx.fillStyle = "#5b3b22"; rr(ctx, -T * 0.025, -T * 0.02, T * 0.05, T * 0.16, T * 0.02); ctx.fill();
  const bg = ctx.createLinearGradient(0, -T * 0.24, T * 0.2, -T * 0.02); bg.addColorStop(0, "#e9f1f8"); bg.addColorStop(1, "#8696a6");
  ctx.fillStyle = bg; rr(ctx, -T * 0.04, -T * 0.25, T * 0.22, T * 0.22, T * 0.03); ctx.fill(); ctx.lineWidth = Math.max(2, T * 0.028); ctx.strokeStyle = "#150e0b"; ctx.stroke();
  ctx.fillStyle = "#26303a"; ctx.beginPath(); ctx.arc(T * 0.11, -T * 0.2, T * 0.025, 0, 7); ctx.fill();
  ctx.restore();
  if (run.hurtT > 0) { const a = Math.min(0.75, run.hurtT * 2.2); ctx.fillStyle = "rgba(255,70,50," + a + ")"; rr(ctx, -T * 0.25, -T * 0.28, T * 0.5, T * 0.46, T * 0.16); ctx.fill(); ctx.beginPath(); ctx.arc(0, -T * 0.4, T * 0.17, 0, 7); ctx.fill(); }
  ctx.restore();
}
// the Sausage Link: five plump links tied off with twine, so it reads as a chain of sausages. Wind-up: it rears its head end and glows.
function drawSausageCoded(L, p, time, kind, hpFrac, flash, windup) {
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
    const g = ctx.createLinearGradient(0, -T * 0.12, 0, T * 0.12); g.addColorStop(0, "#ff9a7e"); g.addColorStop(0.55, "#ee6450"); g.addColorStop(1, "#b8382c");   // R2 nudge: flatter, brighter
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, T * 0.115, T * 0.105, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#150e0b"; ctx.lineWidth = Math.max(2, T * 0.026); ctx.stroke();
    ctx.fillStyle = "rgba(255,240,226,0.55)"; ctx.beginPath(); ctx.ellipse(-T * 0.02, -T * 0.055, T * 0.06, T * 0.02, -0.2, 0, 7); ctx.fill();   // casing shine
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
function drawMouseCoded(L, p, time, kind, hpFrac, face, idx, flash, windup) {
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
  const g = ctx.createLinearGradient(0, -T * 0.2, 0, T * 0.2); g.addColorStop(0, "#c9c4c0"); g.addColorStop(1, "#9a948f");   // R2 nudge: flatter
  const MOL = Math.max(2, T * 0.034);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, T * 0.04, T * 0.26, T * 0.17, 0, 0, 7); ctx.fill(); ctx.lineWidth = MOL; ctx.strokeStyle = "#150e0b"; ctx.stroke();
  ctx.fillStyle = "#f0a8a4"; ctx.beginPath(); ctx.arc(T * 0.15, -T * 0.14, T * 0.075, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(T * 0.05, -T * 0.11, T * 0.065, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(T * 0.22, -T * 0.01, T * 0.14, T * 0.11, 0, 0, 7); ctx.fill(); ctx.stroke();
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
function drawShadowCoded(L, p, time, face, hud) {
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
// ------------------------------------------------------------------ slice 5.1: the PAINTED CUTOUTS. Code moves them: squash / stretch, bob, lunge, flinch.
// spr: a cutout standing on a point (bottom-center anchor, height h), with an optional squash (sx, sy), lean (skew) and a filter (the flinch flash).
function spr(k, cx, bottom, h, flip, alpha, sx, sy, lean, filter) {
  const im = WORLD[k]; if (!wReady(k)) return false;
  const w = h * im.naturalWidth / im.naturalHeight;
  ctx.save(); ctx.globalAlpha *= alpha == null ? 1 : alpha; ctx.translate(cx, bottom); if (lean) ctx.transform(1, 0, lean, 1, 0, 0); ctx.scale((flip ? -1 : 1) * (sx || 1), sy || 1);
  if (filter) ctx.filter = filter;
  ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); return true;
}
const HURT_FILTER = (k) => "brightness(" + (1 + 1.6 * k).toFixed(2) + ") sepia(" + k.toFixed(2) + ") saturate(" + (1 + 3 * k).toFixed(2) + ") hue-rotate(-25deg)";
const FLASH_FILTER = (k) => "brightness(" + (1 + 2.2 * k).toFixed(2) + ")";
function drawButcher(L, p, time, moving, face, hurt) {
  if (!wReady("butcher")) return drawButcherCoded(L, p, time, moving, face, hurt);
  const { T, v } = L, x = v.x + p.x * v.scale, y = v.y + p.y * v.scale;
  const step = moving ? Math.abs(Math.sin(time * 10)) : 0, bob = moving ? step * T * 0.05 : Math.sin(time * 2) * T * 0.012;
  const land = moving ? Math.pow(1 - step, 6) : 0, breathe = moving ? 0 : Math.sin(time * 2) * 0.012;
  const sx = 1 + land * 0.07 - breathe * 0.5, sy = 1 - land * 0.08 + breathe;                // squash as each step lands, stretch on the way up; idle breathing
  const lu = run.lunge.hero || 0, lk = lu > 0 ? Math.sin((1 - lu / 0.25) * Math.PI) : 0;       // the strike: a quick lunge toward the way he faces
  const hk = run.hurtT > 0 ? Math.min(1, run.hurtT * 2.4) : 0;                               // the flinch: knocked back, a red flash, a shiver
  const dx = face * lk * T * 0.16 - face * hk * T * 0.08 + (hurt > 0 ? Math.sin(time * 90) * T * 0.03 : 0);
  ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.ellipse(x, y + T * 0.36, T * 0.3 * (1 + land * 0.1), T * 0.1, 0, 0, 7); ctx.fill();
  spr("butcher", x + dx, y + T * 0.4 - bob, T * 1.08, face < 0, 1, sx * (1 + lk * 0.06), sy * (1 - lk * 0.04), face * (lk * 0.18 - hk * 0.14), hk > 0.02 ? HURT_FILTER(hk) : null);
}
function drawMouse(L, p, time, kind, hpFrac, face, idx, flash, windup) {
  if (!wReady("mouse")) return drawMouseCoded(L, p, time, kind, hpFrac, face, idx, flash, windup);
  const { T, v } = L, x = v.x + p.x * v.scale, y = v.y + p.y * v.scale;
  const run_ = kind && kind.startsWith("scurry"), hop = run_ ? Math.abs(Math.sin(time * 14 + idx)) : 0, bob = run_ ? hop * T * 0.035 : Math.sin(time * 3 + idx * 2) * T * 0.008;
  const crouch = windup ? 0.5 + 0.5 * Math.sin(time * 12 + idx) : 0;
  const cid = (run.game.board.state().creatures[idx] || {}).id, lu = cid ? run.lunge[cid] || 0 : 0, lk = lu > 0 ? Math.sin((1 - lu / 0.3) * Math.PI) : 0;
  const fk = flash > 0 ? Math.min(1, flash * 5) : 0;
  const sx = 1 + crouch * 0.1 + (run_ ? (1 - hop) * 0.05 : 0) + fk * 0.08, sy = 1 - crouch * 0.14 - (run_ ? (1 - hop) * 0.06 : 0) - fk * 0.12;
  ctx.fillStyle = "rgba(0,0,0,0.36)"; ctx.beginPath(); ctx.ellipse(x, y + T * 0.24, T * 0.22, T * 0.07, 0, 0, 7); ctx.fill();
  const tap = Math.max(0, Math.sin(time * 5 + idx * 1.3)) * T * 0.05;   // the white cane stays in code: it is lore and the read of "blind"
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  ctx.strokeStyle = "#150e0b"; ctx.lineWidth = Math.max(3, T * 0.045); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(T * 0.22, T * 0.08); ctx.lineTo(T * 0.52, T * 0.24 - tap); ctx.stroke();
  ctx.strokeStyle = "#f4f1ea"; ctx.lineWidth = Math.max(1.8, T * 0.024); ctx.beginPath(); ctx.moveTo(T * 0.22, T * 0.08); ctx.lineTo(T * 0.52, T * 0.24 - tap); ctx.stroke();
  ctx.restore();
  spr("mouse", x + face * (lk * T * 0.22 + crouch * T * 0.03) - face * fk * T * 0.05, y + T * 0.3 - bob, T * 0.86, face < 0, 1, sx * (1 + lk * 0.12), sy * (1 - lk * 0.08), face * (crouch * 0.12 + lk * 0.25), fk > 0.02 ? FLASH_FILTER(fk) : null);
  if (windup) { const pop = 1 + 0.15 * Math.sin(time * 14 + idx); text("!", x, y - T * 0.64, T * 0.26 * pop, "#ffcf5a", { align: "center", weight: "900" }); }
  hpPips(x, y - T * 0.42, NUMBERS.mouseHp, hpFrac, T);
}
function drawSausage(L, p, time, kind, hpFrac, flash, windup) {
  if (!wReady("sausage")) return drawSausageCoded(L, p, time, kind, hpFrac, flash, windup);
  const { T, v } = L, x = v.x + p.x * v.scale, y = v.y + p.y * v.scale, coiled = kind === "coil";
  ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.ellipse(x, y + T * 0.3, T * 0.5, T * 0.13, 0, 0, 7); ctx.fill();
  if (windup || coiled) { const pu = 0.5 + 0.5 * Math.sin(time * 10); ctx.save(); ctx.shadowColor = "rgba(255,90,60,0.9)"; ctx.shadowBlur = T * (0.2 + pu * 0.2); ctx.strokeStyle = "rgba(255,120,80," + (0.35 + pu * 0.35) + ")"; ctx.lineWidth = T * 0.03; ctx.beginPath(); ctx.ellipse(x, y - T * 0.08, T * 0.58, T * 0.34, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  const cid = (run.game.board.state().creatures.find((c) => !MICE.includes(c.id)) || {}).id, lu = cid ? run.lunge[cid] || 0 : 0, lk = lu > 0 ? Math.sin((1 - lu / 0.3) * Math.PI) : 0;
  const fk = flash > 0 ? Math.min(1, flash * 5) : 0, face = run.show.hero && run.show.hero.x < p.x ? -1 : 1;
  const wig = Math.sin(time * 4), rear = windup ? 0.5 + 0.5 * Math.sin(time * 9) : 0;
  const sx = 1 + wig * 0.05 - rear * 0.1 + (coiled ? -0.12 : 0) + fk * 0.1 + lk * 0.18, sy = 1 - wig * 0.05 + rear * 0.16 + (coiled ? 0.1 : 0) - fk * 0.12 - lk * 0.1;   // it stretches and squashes like a link of sausage
  spr("sausage", x + face * lk * T * 0.25, y + T * 0.26 - (windup ? T * 0.04 : 0), T * 0.86, face < 0, 1, sx, sy, face * (rear * 0.1 + lk * 0.2), fk > 0.02 ? FLASH_FILTER(fk) : null);
  hpPips(x, y - T * 0.56, NUMBERS.sausageHp, hpFrac, T);
}
// the Shadow: the painted hooded figure with a PALE RIM LIGHT (a soft cold outline so it reads on the dark floors). The closer it is, the nearer, bigger and darker.
// By dread tier (display only, the rules are slice-game.js): Off = it stops when you stop, and looks up at the card you take; Spoiled = it leans in, its rim goes sickly;
// Dread = it copies your last step (it walks your path, a beat late) and wears your outline.
function drawShadow(L, p, time, face, hud) {
  if (!wReady("shadow")) return drawShadowCoded(L, p, time, face, hud);
  const { T, v } = L, d = Math.max(0, hud.shadow), near = 1 - d / hud.shadowStart, tier = DV.tier || 0;
  let px = p.x, py = p.y;
  if (tier >= 3 && run.trail.length > 24) { const q = run.trail[run.trail.length - 24]; px = q.x; py = q.y; }   // Dread: it walks your last steps, a beat behind
  const back = (0.55 + d * 0.32) * T, x = v.x + px * v.scale - face * back, y = v.y + py * v.scale - T * (0.1 + d * 0.04);
  const still = tier >= 1 && !run.movingNow, cardOpen = run.game.screens.busy();
  const breathe = 1 + Math.sin(time * (1.4 + near * 4)) * (0.025 + near * 0.05) * (still ? 0.3 : 1), pulse = run.shadowPulse || 0;
  const flick = near > 0.45 && fxHash(Math.floor(time * 11) + 7) > 0.86 ? 0.45 : 1;
  const sway = still ? 0 : Math.sin(time * 1.3) * T * 0.03, sc = (0.72 + near * 0.45) * breathe * (1 + pulse * 0.12), a = Math.min(0.95, (0.34 + near * 0.6) * flick + pulse * 0.2);
  const lean = tier >= 2 ? face * 0.08 : 0, h = T * 1.45 * sc * (2 - breathe), bx = x + sway, by = y + T * 0.5;
  ctx.save(); ctx.globalAlpha = a * 0.7; ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.beginPath(); ctx.ellipse(bx, y + T * 0.46, T * 0.5 * sc, T * 0.15 * sc, 0, 0, 7); ctx.fill(); ctx.restore();
  // the pale rim: a white silhouette a hair bigger, blurred, behind the figure (sickly green-white at Spoiled, violet at Dread)
  const rimCol = tier >= 3 ? "rgba(210,190,255," : tier >= 2 ? "rgba(214,240,222," : "rgba(225,235,255,";
  ctx.save(); ctx.shadowColor = rimCol + (0.55 + near * 0.35) + ")"; ctx.shadowBlur = T * (0.1 + near * 0.12);
  spr("shadow", bx, by + h * 0.012, h * 1.03, face < 0, a * (0.55 + near * 0.3), 1.03, 1, lean, "brightness(0) invert(1)");
  ctx.restore();
  spr("shadow", bx, by, h, face < 0, a, 1, 1, lean, null);
  if (tier >= 3) spr("butcher", bx, by - h * 0.04, h * 0.72, face < 0, a * 0.32, 1, 1, lean, "brightness(0.12) saturate(0)");   // it wears your outline
  // Off and up: while a card is open, its eyes turn up toward the card you take
  if (tier >= 1 && cardOpen) { const ey = by - h * 0.78, ex = bx + (face < 0 ? 1 : -1) * h * 0.02; ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = "rgba(200,210,255,0.9)"; ctx.shadowBlur = T * 0.12; ctx.fillStyle = "rgba(225,230,255,0.95)"; ctx.beginPath(); ctx.arc(ex - h * 0.035, ey - h * 0.012, T * 0.024, 0, 7); ctx.arc(ex + h * 0.035, ey - h * 0.012, T * 0.024, 0, 7); ctx.fill(); ctx.restore(); }
}
// ------------------------------------------------------------------ slice 5.1: the DREAD SCALE, a hanging brass spring scale drawn in code on the left wall, above the breath dial.
// 0 = the pan hangs light (top), 10 = it hangs heavy (bottom). It tarnishes at Off, stains teal at Spoiled, goes dark at Dread (the 7 curls into a hook).
// The red tick on the tube = the chapter floor (the lightest it can be now). A floor bump makes it (and the room lights) flicker. Each move pops a +/- beside it.
const scaleRect = () => ({ x: 18 * K, y: 372 * K, w: 78 * K, h: 162 * K });
function drawDreadScale(r, d, time, opt) {
  const o = opt || {}, flick = o.flicker ? (fxHash(Math.floor(time * 18) + 3) > 0.45 ? 1 : 0.35) : 1;
  const t1 = Math.max(0, Math.min(1, (d - 1.5) / 2.5)), t2 = Math.max(0, Math.min(1, (d - 4.5) / 2.5)), t3 = Math.max(0, Math.min(1, (d - 7.5) / 2));
  const u = r.w / 62, cx = r.x + r.w * 0.5, OL = Math.max(2, (1.8 + 1.2 * t3) * u), INK = "#120b09";
  const lerp = (a, b, k) => Math.round(a + (b - a) * k), mix = (c1, c2, k) => "rgb(" + lerp(c1[0], c2[0], k) + "," + lerp(c1[1], c2[1], k) + "," + lerp(c1[2], c2[2], k) + ")";
  const bright = [[246, 214, 130], [186, 140, 58], [110, 80, 28]], tarn = [[205, 172, 98], [140, 106, 44], [84, 62, 24]], teal = [[150, 190, 170], [84, 126, 120], [40, 70, 72]], dark = [[96, 120, 124], [52, 76, 84], [24, 40, 46]];
  const pick = (i) => { const a = [lerp(bright[i][0], tarn[i][0], t1), lerp(bright[i][1], tarn[i][1], t1), lerp(bright[i][2], tarn[i][2], t1)]; const c = mix(a, teal[i], t2 * 0.8); const b = c.match(/\d+/g).map(Number); return mix(b, dark[i], t3 * 0.6); };
  const step = Math.max(0, Math.min(10, d)), tubeTop = r.y + 40 * u, tubeH = r.h * 0.5, tubeW = 32 * u, tx = cx - tubeW / 2;
  const sag = (t3 * 0.5) * (tubeH / 10), sprLen = 20 * u + (step / 10) * 18 * u + sag * 0.5, panY = tubeTop + tubeH + sprLen;
  ctx.save(); ctx.globalAlpha = flick;
  ctx.strokeStyle = "#7a838b"; ctx.lineWidth = Math.max(1.4, 2 * u); ctx.setLineDash([3 * u, 2 * u]); ctx.beginPath(); ctx.moveTo(cx, r.y - 6 * u); ctx.lineTo(cx, r.y + 14 * u); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = INK; ctx.lineWidth = OL + 1.5 * u; ctx.beginPath(); ctx.arc(cx, r.y + 22 * u, 8 * u, 0, 7); ctx.stroke(); ctx.strokeStyle = pick(0); ctx.lineWidth = Math.max(2, 3 * u); ctx.beginPath(); ctx.arc(cx, r.y + 22 * u, 8 * u, 0, 7); ctx.stroke();
  ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 8 * u; ctx.shadowOffsetY = 3 * u;
  const bg = ctx.createLinearGradient(tx, 0, tx + tubeW, 0); bg.addColorStop(0, pick(1)); bg.addColorStop(0.35, pick(0)); bg.addColorStop(1, pick(2));
  rr(ctx, tx - 5 * u, tubeTop - 16 * u, tubeW + 10 * u, tubeH + 32 * u, 9 * u); ctx.fillStyle = bg; ctx.fill(); ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = OL; ctx.strokeStyle = INK; ctx.stroke();
  const face = ctx.createLinearGradient(tx, 0, tx + tubeW, 0); face.addColorStop(0, mix([232, 214, 170], [120, 130, 120], t2 * 0.7)); face.addColorStop(1, mix([246, 236, 204], [150, 160, 148], t2 * 0.7));
  rr(ctx, tx, tubeTop - 9 * u, tubeW, tubeH + 18 * u, 5 * u); ctx.fillStyle = face; ctx.fill(); ctx.lineWidth = Math.max(1.4, OL * 0.7); ctx.stroke();
  if (t2 > 0) { ctx.save(); rr(ctx, tx, tubeTop - 9 * u, tubeW, tubeH + 18 * u, 5 * u); ctx.clip(); ctx.fillStyle = "rgba(50,120,110," + (0.35 * t2) + ")"; for (let i = 0; i < 4; i++) { const sx = tx + tubeW * (0.12 + 0.24 * i); ctx.fillRect(sx, tubeTop - 9 * u, 5 * u, tubeH * (0.25 + 0.5 * fxHash(i * 5 + 3) * t2) + 10 * u); } ctx.restore(); }
  // the chapter floor: everything lighter than it is shaded, and a red tick marks it (shows from the first door, or level 6)
  const fl = Math.max(0, Math.min(10, o.floor || 0));
  if (fl > 0) { const fy = tubeTop + (tubeH * fl) / 10; ctx.save(); rr(ctx, tx, tubeTop - 9 * u, tubeW, tubeH + 18 * u, 5 * u); ctx.clip(); ctx.fillStyle = "rgba(60,20,20,0.22)"; ctx.fillRect(tx, tubeTop - 9 * u, tubeW, fy - tubeTop + 9 * u); ctx.restore();
    const bk = o.flicker ? 1 + 0.5 * Math.sin(time * 30) : 1; ctx.strokeStyle = "#d4282c"; ctx.lineWidth = Math.max(2, 2.6 * u * bk); ctx.beginPath(); ctx.moveTo(tx + tubeW + 1 * u, fy); ctx.lineTo(tx + tubeW + 8 * u, fy); ctx.moveTo(tx + tubeW + 8 * u, fy - 4 * u); ctx.lineTo(tx + tubeW + 8 * u, fy + 4 * u); ctx.stroke(); }
  for (let i = 0; i <= 10; i++) {
    const jit = (i % 3 === 1 ? 1 : -1) * t2 * 0.9 * u * fxHash(i * 7 + 1) * 2, yy = tubeTop + (tubeH * i) / 10 + jit, big = i % 2 === 0;
    ctx.strokeStyle = "#2a1d12"; ctx.lineWidth = Math.max(1.2, (big ? 1.9 : 1.3) * u); ctx.beginPath(); ctx.moveTo(tx + 3 * u, yy); ctx.lineTo(tx + (big ? 15 : 10) * u, yy); ctx.stroke();
    if (big) { ctx.fillStyle = "#2a1d12"; ctx.font = "800 " + Math.round(8.6 * u) + "px Georgia, 'DejaVu Serif', serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; const sm = t2 * 0.9 * u;
      if (sm > 0.1) { ctx.globalAlpha = 0.35 * flick; ctx.fillText(String(i), tx + 17 * u + sm, yy + sm * 0.6); ctx.globalAlpha = flick; }
      ctx.fillText(String(i), tx + 17 * u, yy); }
  }
  if (t3 > 0.5) { const yy = tubeTop + tubeH * 0.7; ctx.strokeStyle = "#2a1d12"; ctx.lineWidth = Math.max(1.6, 2.2 * u); ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(tx + 19 * u, yy - 2 * u, 3.6 * u, Math.PI * 0.2, Math.PI * 1.45); ctx.stroke(); }
  const py = tubeTop + (tubeH * (step + t3 * 0.55)) / 10;
  ctx.fillStyle = "#c2282b"; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.4, OL * 0.8); ctx.beginPath(); ctx.moveTo(tx - 7 * u, py - 3.6 * u); ctx.lineTo(tx + 1 * u, py); ctx.lineTo(tx - 7 * u, py + 3.6 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(194,40,43,0.9)"; ctx.lineWidth = Math.max(1.4, 1.8 * u); ctx.beginPath(); ctx.moveTo(tx, py); ctx.lineTo(tx + tubeW, py); ctx.stroke();
  const sy0 = tubeTop + tubeH + 16 * u, sy1 = panY - 12 * u, coils = 7; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(3, 4 * u); ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(cx, sy0);
  for (let i = 1; i <= coils * 2; i++) ctx.lineTo(cx + (i % 2 ? 7 : -7) * u, sy0 + (sy1 - sy0) * i / (coils * 2 + 1)); ctx.lineTo(cx, sy1); ctx.stroke();
  ctx.strokeStyle = pick(0); ctx.lineWidth = Math.max(1.6, 2 * u); ctx.beginPath(); ctx.moveTo(cx, sy0);
  for (let i = 1; i <= coils * 2; i++) ctx.lineTo(cx + (i % 2 ? 7 : -7) * u, sy0 + (sy1 - sy0) * i / (coils * 2 + 1)); ctx.lineTo(cx, sy1); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = OL + 1 * u; ctx.beginPath(); ctx.moveTo(cx, sy1); ctx.lineTo(cx, panY - 4 * u); ctx.stroke(); ctx.strokeStyle = "#a9b3bb"; ctx.lineWidth = Math.max(1.4, 2 * u); ctx.beginPath(); ctx.moveTo(cx, sy1); ctx.lineTo(cx, panY - 4 * u); ctx.stroke();
  const pw = 40 * u * (1 + t3 * 0.18), ph = 9 * u * (1 + t3 * 0.4), pg = ctx.createLinearGradient(0, panY, 0, panY + ph * 2); pg.addColorStop(0, pick(0)); pg.addColorStop(1, pick(2));
  ctx.beginPath(); ctx.moveTo(cx - pw / 2, panY); ctx.quadraticCurveTo(cx, panY + ph * 2.6, cx + pw / 2, panY); ctx.closePath(); ctx.fillStyle = pg; ctx.fill(); ctx.lineWidth = OL; ctx.strokeStyle = INK; ctx.stroke();
  const fill = Math.max(0, (d - 2.5) / 7.5);
  if (d >= 2.5) { ctx.save(); ctx.beginPath(); ctx.moveTo(cx - pw / 2, panY); ctx.quadraticCurveTo(cx, panY + ph * 2.6, cx + pw / 2, panY); ctx.closePath(); ctx.clip();
    ctx.fillStyle = d >= 6 ? "#1a1022" : "#2a1a22"; ctx.fillRect(cx - pw / 2, panY + ph * 2.6 * (1 - Math.max(0.28, fill)) * 0.8, pw, ph * 3); ctx.restore(); }
  ctx.fillStyle = "#6a1020"; ctx.beginPath(); if (d >= 2.5 && d < 6) { ctx.ellipse(cx, panY + ph * 0.9, 2.4 * u, 3.2 * u, 0, 0, 7); } ctx.fill();
  if (t3 > 0.2) { ctx.fillStyle = "#1a1022"; ctx.beginPath(); ctx.ellipse(cx + pw * 0.25, panY + ph * 1.3 + 5 * u, 2.4 * u, 4 * u * (0.7 + 0.3 * Math.sin(time * 2)), 0, 0, 7); ctx.fill(); }
  const ly = panY + ph * 1.4 + 10 * u;
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = "rgba(246,237,228,0.78)"; ctx.font = "800 " + Math.round(9 * u) + "px " + FONT; if ("letterSpacing" in ctx) ctx.letterSpacing = (1.2 * u) + "px"; ctx.fillText("DREAD", cx, ly + 8 * u); if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  const shown = o.value == null ? d : o.value;
  ctx.fillStyle = shown >= 8.5 ? "#c9b6ff" : shown >= 6 ? "#9fd8cc" : "#f6ede4"; ctx.font = "800 " + Math.round(20 * u) + "px " + FONT; ctx.fillText((Math.round(shown * 10) / 10).toFixed(1).replace(/\.0$/, "") + "/10", cx, ly + 28 * u);
  ctx.fillStyle = "rgba(214,200,188,0.85)"; ctx.font = "800 " + Math.round(7 * u) + "px " + FONT; if ("letterSpacing" in ctx) ctx.letterSpacing = (0.8 * u) + "px"; ctx.fillText((TIER_NAMES[o.tier || 0] || "").toUpperCase(), cx, ly + 37.5 * u); if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  ctx.restore();
  // the pops: +0.3 (a dark choice), -0.4 (a clean room), "floor" (a bump), "full" (the room's ceiling held it)
  for (let i = 0; i < (o.pops || []).length; i++) {
    const p = o.pops[i], k = p.t / 2.2, a = Math.min(1, (1 - k) * 2) * Math.min(1, p.t / 0.12);
    const str = p.bump ? "floor " + (p.d > 0 ? "+" : "") + (Math.round(p.d * 10) / 10) : p.capped ? "full" : (p.d > 0 ? "+" : "") + (Math.round(p.d * 10) / 10);
    ctx.globalAlpha = a; text(str, tx + tubeW + 12 * u, py - 10 * u - k * 26 * u - i * 13 * u, Math.round(12 * u), p.bump ? "#ff8a7a" : p.capped ? "#c2b2a4" : p.d > 0 ? "#d9c6ff" : "#9fe8c0", { weight: "900" }); ctx.globalAlpha = 1;
  }
  return ly + 39 * u;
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
    panelBox(x - 10 * K, y - 8 * K, w + 20 * K, 30 * K + n * 34 * K - (shown.length ? 0 : 14 * K) + 70 * K);
    chainBlock(hud, x, y, w, time, true); y += 70 * K;
    text("THREADS  \u00b7  M: the web" + (hud.threads.length > 3 ? "  (+" + (hud.threads.length - 3) + ")" : ""), x, y, UI.small * K, "rgba(246,237,228,0.75)", { weight: "800" });
    y += 20 * K;
    if (!shown.length) { text("none yet", x, y, UI.small * K, UI.faint, { weight: "500" }); return; }
    for (const t of shown) {
      threadDot(t, x + 5 * K, y + 8 * K, time);
      text(t.name, x + 15 * K, y, UI.label * K, orangeNow, { weight: "700" });
      text(t.short || t.text, x + 15 * K, y + 16 * K, UI.small * K, "#d7c8ba", { weight: "500" });
      y += 34 * K;
    }
    return;
  }
  // slice 5.1: the scale hangs under this panel, so the THREADS list fits above it: full rows if they fit, else one-line rows, else "+N more (M: the web)"
  const room = scaleRect().y - 14 * K - (y - 10 * K) - 280 * K, nT = hud.threads.length;
  const fullFit = nT * 46 * K <= room, rowsFit = Math.max(1, Math.floor(room / (19 * K))), compactN = fullFit ? nT : Math.min(nT, nT > rowsFit ? rowsFit - 1 : rowsFit);
  const listH = fullFit ? Math.max(1, nT) * 46 * K : Math.max(1, compactN + (nT > compactN ? 1 : 0)) * 19 * K + 8 * K;
  panelBox(x - 10 * K, y - 10 * K, w + 20 * K, 136 * K + listH + 104 * K + 40 * K);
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
  y += 25 * K;
  seedsStrip(hud, x, y, w); y += 44 * K;   // 5.2
  ctx.fillStyle = "rgba(255,228,200,0.08)"; ctx.fillRect(x, y - 7 * K, w, Math.max(1, K));
  chainBlock(hud, x, y, w, time, false); y += 104 * K;
  ctx.fillStyle = "rgba(255,228,200,0.08)"; ctx.fillRect(x, y - 7 * K, w, Math.max(1, K));
  text("THREADS  \u00b7  M: the web", x, y, UI.small * K, "rgba(246,237,228,0.7)", { weight: "800" });
  y += 20 * K;
  if (!hud.threads.length) { text("none yet: picks tie them", x, y, UI.small * K, UI.faint, { weight: "500" }); return; }
  if (!fullFit) {
    for (const t of hud.threads.slice(0, compactN)) {
      threadDot(t, x + 5 * K, y + 8 * K, time);
      ctx.font = "700 " + Math.round(UI.small * K) + "px " + FONT; const nmW = ctx.measureText(t.name).width;
      text(t.name, x + 16 * K, y, UI.small * K, orangeNow, { weight: "700" });
      ctx.font = "500 " + Math.round(UI.small * K) + "px " + FONT; const rest = wrapText(ctx, t.short || t.text, w - 26 * K - nmW, 1)[0] || "";
      text(rest, x + 22 * K + nmW, y, UI.small * K, UI.dim, { weight: "500" });
      y += 19 * K;
    }
    if (nT > compactN) text("+" + (nT - compactN) + " more  \u00b7  M: the web", x + 16 * K, y, UI.small * K, UI.faint, { weight: "700" });
    return;
  }
  for (const t of hud.threads) {
    threadDot(t, x + 5 * K, y + 8 * K, time);
    text(t.name, x + 16 * K, y, UI.label * K, orangeNow, { weight: "700" });
    ctx.font = "500 " + Math.round(UI.small * K) + "px " + FONT;
    const lines = wrapText(ctx, t.text, w - 16 * K, 2);
    lines.forEach((l, i) => text(l, x + 16 * K, y + 17 * K + i * 15 * K, UI.small * K, UI.dim, { weight: "500" }));
    y += 46 * K;
  }
}
// ------------------------------------------------------------------ slice 4: CHAINS. Each thread is a little ripple map: 3 nodes (+ a 4th, the x4) on a line;
// a pull lights the next node and the link into it; at 3 the combo node at the end ignites. Read from hud.chains only (visual).
const CHAIN_COL = { shadow: "#b9a6ff", credit: "#ffd166", streak: "#ff9a7a", held: "#e8f0ff" };
const CHAIN_GLYPH = { shadow: "shadow", credit: "credit", streak: "reckless", held: "held" };
function chainLine(c, cx0, cy, len, ch, time, scale, pulse) {
  const col = CHAIN_COL[ch.id], nodes = ch.big, step = len / nodes, r = Math.max(2.5, 4.2 * scale);
  for (let i = 0; i < nodes; i++) {   // links
    const x1 = cx0 + i * step, x2 = cx0 + (i + 1) * step, lit = ch.pulls > i;
    c.strokeStyle = lit ? col : "rgba(255,236,214,0.16)"; c.lineWidth = Math.max(1, (lit ? 2.2 : 1.2) * scale);
    if (i === nodes - 1) c.setLineDash([3 * scale, 3 * scale]);
    c.beginPath(); c.moveTo(x1 + r, cy); c.lineTo(x2 - r, cy); c.stroke(); c.setLineDash([]);
  }
  for (let i = 0; i <= nodes; i++) {   // nodes: 0 = the thread, 1..3 pulls, 4 = the x4
    const x = cx0 + i * step, lit = i === 0 || ch.pulls >= i, big = i === nodes;
    c.save();
    if (lit && i > 0) { c.shadowColor = col; c.shadowBlur = (6 + (ch.ready && i >= ch.need ? 6 * pulse : 0)) * scale; }
    c.fillStyle = lit ? col : "rgba(255,236,214,0.12)"; c.beginPath(); c.arc(x, cy, (i === 0 ? r * 1.25 : big ? r * 0.85 : r), 0, 7); c.fill();
    if (i === 0) { c.fillStyle = "#120d0b"; glyph(c, CHAIN_GLYPH[ch.id], x, cy, r * 0.8); }
    if (i > 0 && !lit) { c.strokeStyle = "rgba(255,236,214,0.22)"; c.lineWidth = Math.max(1, scale); c.beginPath(); c.arc(x, cy, big ? r * 0.85 : r, 0, 7); c.stroke(); }
    c.restore();
  }
  if (ch.ready) {   // the ripple: rings off the 3rd node when the combo is in your next pick
    const x = cx0 + ch.need * step, ph = (time * 0.9) % 1;
    for (const k of [0, 0.5]) { const q = (ph + k) % 1; c.strokeStyle = col; c.globalAlpha = (1 - q) * 0.8; c.lineWidth = Math.max(1, 1.5 * scale); c.beginPath(); c.arc(x, cy, r + q * r * 3.2, 0, 7); c.stroke(); }
    c.globalAlpha = 1;
  }
}
function chainBlock(hud, x, y, w, time, compact) {
  const chains = hud.chains || [];
  if (compact) {   // a pick is open: 4 mini ripples in two rows
    text("CHAINS  \u00b7  3 pulls = a COMBO card", x, y, UI.small * K, "rgba(246,237,228,0.75)", { weight: "800" });
    chains.forEach((ch, i) => { const cx = x + (i % 2) * (w / 2), cy = y + 30 * K + Math.floor(i / 2) * 20 * K; ctx.save(); chainLine(ctx, cx + 8 * K, cy, w / 2 - 30 * K, ch, time, K * 0.85, 0.5 + 0.5 * Math.sin(time * 5)); ctx.restore(); });
    return;
  }
  text("CHAINS  \u00b7  3 pulls = a COMBO card", x, y, UI.small * K, "rgba(246,237,228,0.7)", { weight: "800" });
  chains.forEach((ch, i) => {
    const cy = y + 28 * K + i * 19 * K;
    ctx.save(); chainLine(ctx, x + 8 * K, cy, w * 0.42, ch, time, K, 0.5 + 0.5 * Math.sin(time * 5)); ctx.restore();
    text(ch.ready ? ch.combo + " x" + ch.ready + "!" : ch.name + " " + Math.min(ch.pulls, ch.need) + "/" + ch.need, x + w * 0.42 + 22 * K, cy - 7 * K, UI.small * K, ch.ready ? CHAIN_COL[ch.id] : UI.dim, { weight: ch.ready ? "800" : "600" });
  });
}
// the M web's chain cards: the art window holds a big ripple map of that thread ("chain:<id>:<pulls>:<ready>")
function chainArt(c, icon, b, alpha) {
  const [, id, pulls, ready] = icon.split(":"), col = CHAIN_COL[id] || "#fff";
  const ch = { id, pulls: +pulls, ready: +ready, need: NUMBERS.chain, big: NUMBERS.chainBig };
  c.save(); c.globalAlpha *= alpha == null ? 1 : alpha; c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip();
  const bg = c.createRadialGradient(b.x + b.w / 2, b.y + b.h / 2, 2, b.x + b.w / 2, b.y + b.h / 2, b.w * 0.7); bg.addColorStop(0, "#2a2130"); bg.addColorStop(1, "#0d0a0c");
  c.fillStyle = bg; c.fillRect(b.x, b.y, b.w, b.h);
  const t = (typeof anim !== "undefined" ? anim.f : 0) / 60, s = Math.max(1, b.h / 46);
  chainLine(c, b.x + b.w * 0.12, b.y + b.h * 0.5, b.w * 0.76, ch, t, s, 0.5 + 0.5 * Math.sin(t * 5));
  c.fillStyle = col; c.font = "800 " + Math.max(9, b.h * 0.13) + "px " + FONT; c.textAlign = "center"; c.textBaseline = "top";
  c.fillText(ch.ready ? "COMBO READY x" + ch.ready : Math.min(ch.pulls, ch.need) + " of " + ch.need + " pulls", b.x + b.w / 2, b.y + b.h * 0.72);
  c.restore(); return true;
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
// ------------------------------------------------------------------ slice 3.2: diegetic HP + breath. Screens still owns the meters (their values, layout and tests are untouched);
// the glue paints its own HUD in the meter rects instead and clips Screens' plain bars out. HP = cuts of meat on a rail (a hit drops one), breath = a hanging scale dial.
function hpRail(r, hud, time) {
  const u = r.h / 54, n = Math.max(1, hud.maxHp), hp = hud.hp, x0 = r.x + 86 * u, aw = r.w - 92 * u, sp = aw / n;
  ctx.save();
  // the rail: dark steel with a highlight, two end brackets
  const rg = ctx.createLinearGradient(0, r.y + 2 * u, 0, r.y + 8 * u); rg.addColorStop(0, "#6a747e"); rg.addColorStop(0.5, "#2a3036"); rg.addColorStop(1, "#14181c");
  ctx.fillStyle = rg; rr(ctx, r.x, r.y + 2 * u, r.w, 5 * u, 2.5 * u); ctx.fill();
  ctx.fillStyle = "#1b2025"; ctx.fillRect(r.x + 3 * u, r.y, 4 * u, 12 * u); ctx.fillRect(r.x + r.w - 7 * u, r.y, 4 * u, 12 * u);
  // the butcher's tag: kraft paper on twine, swaying
  const tx = r.x + 10 * u, ty = r.y + 14 * u, tw = 66 * u, th = 40 * u, sway = Math.sin(time * 1.4) * 0.025 + (run.hurtT > 0 ? Math.sin(run.tick * 1.9) * run.hurtT * 0.3 : 0);
  ctx.save(); ctx.translate(tx + tw * 0.5, r.y + 7 * u); ctx.rotate(sway);
  ctx.strokeStyle = "#cdb98f"; ctx.lineWidth = Math.max(1, 1.4 * u); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 9 * u); ctx.stroke();
  ctx.translate(-tw * 0.5, 7 * u);
  const low = hp <= 1 ? 0.5 + 0.5 * Math.sin(time * 7) : 0;
  const pg = ctx.createLinearGradient(0, 0, 0, th); pg.addColorStop(0, "#e2cd9f"); pg.addColorStop(1, "#bda26f");
  ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 6 * u; ctx.shadowOffsetY = 3 * u;
  ctx.beginPath(); ctx.moveTo(8 * u, 0); ctx.lineTo(tw, 0); ctx.lineTo(tw, th); ctx.lineTo(0, th); ctx.lineTo(0, 8 * u); ctx.closePath(); ctx.fillStyle = pg; ctx.fill();
  ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "rgba(90,60,30,0.45)"; ctx.lineWidth = Math.max(1, u * 0.8); ctx.stroke();
  ctx.fillStyle = "#2a2018"; ctx.beginPath(); ctx.arc(tw - 7 * u, 7 * u, 2.2 * u, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(60,36,20,0.85)"; ctx.font = "800 " + Math.round(8.5 * u) + "px Georgia, 'DejaVu Serif', serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  if ("letterSpacing" in ctx) ctx.letterSpacing = (0.8 * u) + "px"; ctx.fillText("BUTCHER", tw * 0.5 + 2 * u, 17 * u); if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  ctx.fillStyle = low > 0 ? "rgb(" + Math.round(120 + 90 * low) + ",24,20)" : "#6a1d18"; ctx.font = "italic 800 " + Math.round(19 * u) + "px Georgia, 'DejaVu Serif', serif";
  ctx.fillText(hp + "/" + hud.maxHp, tw * 0.5 + 1 * u, 36 * u);
  ctx.restore();
  // the hooks and cuts
  const cw = Math.min(22 * u, sp * 0.78), chh = cw * 1.3;
  for (let i = 0; i < n; i++) {
    const hx = x0 + sp * (i + 0.5), alive = i < hp, ph = i * 1.7 + 0.3, sw = Math.sin(time * 1.5 + ph) * (alive ? 0.07 : 0.03);
    ctx.save(); ctx.translate(hx, r.y + 6 * u); ctx.rotate(sw);
    ctx.strokeStyle = "#8d98a2"; ctx.lineWidth = Math.max(1.2, 1.7 * u); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 8 * u); ctx.arc(-2.2 * u, 8 * u, 2.2 * u, 0, Math.PI * 0.95); ctx.stroke();
    if (alive) {
      ctx.translate(0, 9 * u);
      const danger = hp <= 1 && i === 0 ? 0.35 + 0.35 * Math.sin(time * 7) : 0;
      cutOfMeat(ctx, cw, chh, i, danger);
    } else { ctx.translate(0, 9 * u); ctx.setLineDash([2 * u, 2.5 * u]); ctx.strokeStyle = "rgba(255,200,190,0.16)"; ctx.lineWidth = Math.max(1, u * 0.9); cutPath(ctx, cw, chh); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
  }
  // cuts that were just lost fall off their hooks (visual only, from the hud diff in juice())
  for (const f of run.hpFalls) {
    const t = f.t, hx = x0 + sp * (f.i + 0.5), y = r.y + 15 * u + 90 * u * t * t * 2.2, a = Math.max(0, 1 - t / 0.75);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(hx, y); ctx.rotate((f.i % 2 ? 1 : -1) * t * 2.2); cutOfMeat(ctx, cw, chh, f.i, 0); ctx.restore();
  }
  for (const f of run.hpGains) {   // a restored cut swings in with a pop
    const t = f.t, hx = x0 + sp * (f.i + 0.5), a = Math.max(0, 1 - t / 0.6);
    ctx.save(); ctx.globalAlpha = a * 0.8; ctx.strokeStyle = "#8ff0b0"; ctx.lineWidth = Math.max(1.5, 2 * u); ctx.beginPath(); ctx.arc(hx, r.y + 22 * u, (8 + 22 * t) * u, 0, 7); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}
function cutPath(c, w, h) {   // a ham: wide shoulder, tapering to a knuckle
  c.beginPath(); c.moveTo(-w * 0.18, 0); c.bezierCurveTo(-w * 0.62, h * 0.12, -w * 0.62, h * 0.7, -w * 0.28, h * 0.92); c.quadraticCurveTo(0, h * 1.02, w * 0.3, h * 0.9);
  c.bezierCurveTo(w * 0.66, h * 0.68, w * 0.6, h * 0.1, w * 0.18, 0); c.closePath();
}
function cutOfMeat(c, w, h, seed, danger) {
  cutPath(c, w, h);
  const g = c.createLinearGradient(-w * 0.5, 0, w * 0.5, h); g.addColorStop(0, "#d86a64"); g.addColorStop(0.55, "#a8343a"); g.addColorStop(1, "#6a1b24");
  c.fillStyle = g; c.shadowColor = danger ? "rgba(255,60,40," + danger + ")" : "rgba(0,0,0,0.5)"; c.shadowBlur = danger ? w * 0.9 : w * 0.25; c.shadowOffsetY = danger ? 0 : w * 0.08; c.fill();
  c.shadowColor = "transparent"; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.save(); cutPath(c, w, h); c.clip();
  c.strokeStyle = "rgba(255,226,214,0.42)"; c.lineWidth = Math.max(1, w * 0.07); c.lineCap = "round";   // marbling
  for (let m = 0; m < 3; m++) { const o = fxHash(seed * 7 + m * 13), y0 = h * (0.2 + 0.22 * m); c.beginPath(); c.moveTo(-w * 0.45, y0 + o * h * 0.08); c.quadraticCurveTo(0, y0 + h * (0.12 - o * 0.1), w * 0.45, y0 - o * h * 0.06); c.stroke(); }
  c.fillStyle = "rgba(255,255,255,0.22)"; c.beginPath(); c.ellipse(-w * 0.2, h * 0.28, w * 0.1, h * 0.17, 0.3, 0, 7); c.fill();
  c.restore();
  c.strokeStyle = "rgba(40,6,10,0.7)"; c.lineWidth = Math.max(1, w * 0.06); cutPath(c, w, h); c.stroke();
  c.strokeStyle = "#e2c9a0"; c.lineWidth = Math.max(1, w * 0.07); c.beginPath(); c.moveTo(-w * 0.12, h * 0.06); c.lineTo(w * 0.12, h * 0.06); c.stroke();   // twine at the neck
}
function breathDial(r, hud, time) {
  const mt = run.game.screens.meters().find((m) => m.id === "breath") || { value: 0, max: 1 }, max = Math.max(1, mt.max), val = mt.value;
  const u = r.h / 56, R0 = Math.min(r.h * 0.68, r.w * 0.34), cx = r.x + R0 + 6 * u, base = r.y + r.h - 5 * u, cy = base;
  // needle with a little spring (render state only)
  const nd = run.needle; nd.v += (val - nd.x) * 0.16; nd.v *= 0.72; nd.x += nd.v;
  const sway = Math.sin(time * 1.2) * 0.012;
  ctx.save();
  // the chain it hangs from
  ctx.strokeStyle = "#7a838b"; ctx.lineWidth = Math.max(1, 1.5 * u); ctx.setLineDash([2.2 * u, 1.6 * u]); ctx.beginPath(); ctx.moveTo(cx, r.y - 2 * u); ctx.lineTo(cx, base - R0 - 1 * u); ctx.stroke(); ctx.setLineDash([]);
  ctx.translate(cx, base); ctx.rotate(sway); ctx.translate(-cx, -base);
  // brass bezel + cream face (half dial) + frost when low
  const pulse = run.breathPulse > 0 ? run.breathPulse / 0.6 : 0;
  ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 8 * u; ctx.shadowOffsetY = 3 * u;
  const bg = ctx.createLinearGradient(cx - R0, base - R0, cx + R0, base); bg.addColorStop(0, "#e6c27a"); bg.addColorStop(0.5, "#9c7a38"); bg.addColorStop(1, "#5a431a");
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(cx, base, R0 + 3.2 * u, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  const fg = ctx.createRadialGradient(cx, base, R0 * 0.1, cx, base, R0); fg.addColorStop(0, "#f3e8cc"); fg.addColorStop(1, "#d9c8a0");
  ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(cx, base, R0, Math.PI, 0); ctx.closePath(); ctx.fill();
  if (pulse > 0) { ctx.strokeStyle = run.breathUp ? "rgba(143,216,255," + pulse + ")" : "rgba(255,120,100," + pulse + ")"; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.arc(cx, base, R0 + 5 * u, Math.PI, 0); ctx.stroke(); }
  // red zone (the last pip), ticks, numerals
  const ang = (v) => Math.PI + Math.PI * (0.06 + 0.88 * (v / max));
  ctx.strokeStyle = "rgba(190,40,34,0.85)"; ctx.lineWidth = 4 * u; ctx.beginPath(); ctx.arc(cx, base, R0 - 5 * u, ang(0), ang(1)); ctx.stroke();
  ctx.strokeStyle = "#3a2c1a"; ctx.fillStyle = "#3a2c1a"; ctx.lineCap = "round";
  for (let i = 0; i <= max; i++) { const a = ang(i), len = (i % 2 === 0 ? 7 : 5) * u; ctx.lineWidth = Math.max(1, (i % 2 === 0 ? 1.8 : 1.2) * u); ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (R0 - 2 * u), base + Math.sin(a) * (R0 - 2 * u)); ctx.lineTo(cx + Math.cos(a) * (R0 - 2 * u - len), base + Math.sin(a) * (R0 - 2 * u - len)); ctx.stroke(); }
  ctx.font = "800 " + Math.round(6.4 * u) + "px Georgia, 'DejaVu Serif', serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (let i = 0; i <= max; i += 2) { const a = ang(i); ctx.fillText(String(i), cx + Math.cos(a) * (R0 - 14.5 * u), base + Math.sin(a) * (R0 - 14.5 * u)); }
  // needle + hub
  const a = ang(Math.max(-0.2, Math.min(max + 0.2, nd.x)));
  ctx.strokeStyle = "#a31d1a"; ctx.lineWidth = Math.max(1.4, 2 * u); ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * 4 * u, base - Math.sin(a) * 4 * u); ctx.lineTo(cx + Math.cos(a) * (R0 - 5 * u), base + Math.sin(a) * (R0 - 5 * u)); ctx.stroke();
  ctx.fillStyle = "#5a431a"; ctx.beginPath(); ctx.arc(cx, base, 3.4 * u, 0, 7); ctx.fill(); ctx.fillStyle = "#e6c27a"; ctx.beginPath(); ctx.arc(cx, base, 1.5 * u, 0, 7); ctx.fill();
  ctx.restore();
  // frost puffs when low, drifting off the dial (sin of the tick)
  if (val <= 2) for (let i = 0; i < 3; i++) { const t = (time * 0.45 + i / 3) % 1; ctx.fillStyle = "rgba(200,225,245," + (0.22 * (1 - t) * (val <= 1 ? 1.4 : 1)) + ")"; ctx.beginPath(); ctx.ellipse(cx + R0 * 0.2 + t * 18 * u + Math.sin(t * 6 + i) * 3 * u, base - R0 - 4 * u - t * 20 * u, (5 + 8 * t) * u, (3 + 5 * t) * u, 0, 0, 7); ctx.fill(); }
  // label + number to the right of the dial
  const lx = cx + R0 + 14 * u;
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(246,237,228,0.7)"; ctx.font = "800 " + Math.round(9 * u) + "px " + FONT; if ("letterSpacing" in ctx) ctx.letterSpacing = (1.2 * u) + "px"; ctx.fillText("BREATH", lx, r.y + r.h - 33 * u); if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  ctx.fillStyle = val <= 1 ? "#ff9a8a" : "#f6ede4"; ctx.font = "800 " + Math.round(22 * u) + "px " + FONT; ctx.fillText(val + "/" + max, lx, r.y + r.h - 8 * u);
}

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
let hudRects = {};   // the meter rects Screens reserved: the diegetic HP rail and breath dial are painted in them (and Screens' plain bars are clipped out)
function drawScreensJuiced(g, L) {
  const lay = g.screens.layout({ width: W, height: H, view: L.v });
  const list = lay.screens || [], top = list[list.length - 1];
  const cards = !!(top && top.kind === "cards" && top.slots && top.slots.length);
  hudRects = {}; for (const m of lay.meters || []) hudRects[m.id] = m.rect;
  const mholes = (lay.meters || []).map((m) => m.rect);
  if (!cards) anim.openId = top ? top.id : null;
  if (cards && anim.openId !== top.id) { anim.openId = top.id; anim.openF = anim.f; anim.delay = run.freezeT >= 0 && run.freezeT < 0.75 ? Math.round((0.75 - run.freezeT) * 60) : 0; anim.hov = []; }
  if (scr.width !== W) scr.width = W;
  if (scr.height !== H) scr.height = H;
  sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, W, H);
  anim.dealing = cards && anim.f - anim.openF - anim.delay < (top.slots.length - 1) * 4 + 22;   // no selection glow until the cards have landed
  g.screens.draw(sctx, { view: L.v });
  anim.dealing = false;
  const up = 14 * K, slots = cards ? top.slots : [], n = slots.length;
  const holes = mholes.map((r) => ({ x: r.x - 2, y: r.y - 2, w: r.w + 4, h: r.h + 4 })).concat(slots.map((sl) => ({ x: sl.rect.x - 3, y: sl.rect.y - up, w: sl.rect.w + 6, h: sl.rect.h + up + 4 })));
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H);
  for (const r of holes) ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip("evenodd"); ctx.drawImage(scr, 0, 0); ctx.restore();
  if (top && top.veil) { ctx.fillStyle = top.veil; for (const r of holes) ctx.fillRect(r.x, r.y, r.w, r.h); }   // the veil under each hole (meters are painted by the glue; each card is dealt in below)
  if (!cards) return;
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

// ------------------------------------------------------------------ slice 5.2 (display only): the LOOM, the SECOND GUESS countdown, the RECEIPT, the seeds HUD strip, the NAG
const MAT_COL = { marrow: "#ffcfb0", salt: "#f2f2ea", fat: "#ffe7a0", knuckle: "#e8d2a8", rust: "#d9774a", lint: "#c9bfff", ash: "#9a948c", tooth: "#fffaf0" };
function drawLoom(hud, time) {
  const L = hud.loom; if (!L) return;
  ctx.fillStyle = "rgba(6,5,8,0.78)"; ctx.fillRect(0, 0, W, H);
  const art = PAINTED.loom; if (art && art.complete && art.naturalWidth) { ctx.globalAlpha = 0.28; coverImg(art, 0, 0, W, H); ctx.globalAlpha = 1; }
  text("THE LOOM", W / 2, H * 0.17, 40 * K, "#ffd98a", { align: "center", weight: "900", spacing: 6 * K });
  text("Throw the shuttle into the gold knot. 3 throws, 2 hits wins. The knot shrinks each throw.", W / 2, H * 0.17 + 52 * K, 16 * K, "#f1e6da", { align: "center", weight: "600" });
  text("Win: focus, +4 XP and a legendary card.   Miss twice: your last 25 decisions unravel.", W / 2, H * 0.17 + 76 * K, 14 * K, "#e0b8a0", { align: "center", weight: "600" });
  const bx = W * 0.18, bw = W * 0.64, by = H * 0.5, bh = 34 * K;
  panelBox(bx - 14 * K, by - 30 * K, bw + 28 * K, bh + 60 * K, "rgba(40,26,14,0.9)");
  ctx.fillStyle = "#5a3b22"; rr(ctx, bx, by, bw, bh, 8 * K); ctx.fill();
  for (let i = 0; i < 24; i++) { ctx.fillStyle = "rgba(230,200,150," + (0.08 + 0.05 * (i % 2)) + ")"; ctx.fillRect(bx + i * bw / 24, by, Math.max(1, K), bh); }   // the warp threads
  const k = L.knots[Math.min(L.i, L.knots.length - 1)];
  if (!L.done) {
    const kx = bx + (k.c - k.w / 2) * bw, kw = k.w * bw, glow = 0.7 + 0.3 * Math.sin(time * 6);
    ctx.save(); ctx.shadowColor = "#ffd34d"; ctx.shadowBlur = 18 * K * glow; ctx.fillStyle = "rgba(255,211,77," + (0.75 * glow).toFixed(2) + ")"; rr(ctx, kx, by + 4 * K, kw, bh - 8 * K, 6 * K); ctx.fill(); ctx.restore();
    text("GOLD KNOT", kx + kw / 2, by - 22 * K, 11 * K, "#ffe08a", { align: "center", weight: "900", spacing: 2 * K });
  }
  // the shuttle
  const sx = bx + (L.x || 0) * bw;
  ctx.save(); ctx.translate(sx, by + bh / 2); ctx.fillStyle = "#c98a4a"; ctx.strokeStyle = "#2a160a"; ctx.lineWidth = 2 * K;
  ctx.beginPath(); ctx.moveTo(-26 * K, 0); ctx.quadraticCurveTo(0, -12 * K, 26 * K, 0); ctx.quadraticCurveTo(0, 12 * K, -26 * K, 0); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#f3e3c3"; ctx.fillRect(-8 * K, -3 * K, 16 * K, 6 * K); ctx.restore();
  // past throws (where they landed) and the tally
  for (const t of L.throws) if (t.x !== null) { ctx.fillStyle = t.hit ? "#7fe0a8" : "#ff8f7a"; ctx.beginPath(); ctx.arc(bx + t.x * bw, by + bh + 12 * K, 5 * K, 0, 7); ctx.fill(); }
  const tx0 = W / 2 - 3 * 30 * K / 2;
  for (let i = 0; i < 3; i++) { const t = L.throws[i]; ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 2 * K; ctx.beginPath(); ctx.arc(tx0 + i * 30 * K + 12 * K, by + bh + 52 * K, 10 * K, 0, 7); ctx.stroke();
    if (t) { ctx.fillStyle = t.hit ? "#7fe0a8" : "#ff8f7a"; ctx.beginPath(); ctx.arc(tx0 + i * 30 * K + 12 * K, by + bh + 52 * K, 7 * K, 0, 7); ctx.fill(); } }
  text("HITS " + L.hits + "   \u00b7   MISSES " + L.misses + "   \u00b7   throw " + Math.min(3, L.i + 1) + " of 3", W / 2, by + bh + 74 * K, 14 * K, "#f1e6da", { align: "center", weight: "700" });
  if (L.done) text(L.done === "win" ? "THE KNOT HOLDS. YOU WIN." : "THE THREAD SNAPS. IT UNRAVELS...", W / 2, by - 76 * K, 30 * K, L.done === "win" ? "#7fe0a8" : "#ff8f7a", { align: "center", weight: "900", spacing: 3 * K });
  else text("SPACE: throw", W / 2, by + bh + 100 * K, 18 * K, "#ffe2c2", { align: "center", weight: "800" });
}
function drawSecondGuess(hud, time) {
  const sg = hud.screen && hud.screen.second; if (!sg) return;
  const f = Math.max(0, sg.ticks / sg.total), w = Math.min(560 * K, W * 0.5), x = (W - w) / 2, y = 108 * K;
  panelBox(x - 12 * K, y - 34 * K, w + 24 * K, 62 * K, "rgba(20,14,22,0.85)");
  text("SECOND GUESS?  " + Math.ceil(sg.ticks / 60) + "...", W / 2, y - 26 * K, 18 * K, "#ffd6f2", { align: "center", weight: "900", spacing: 2 * K });
  ctx.fillStyle = "rgba(255,255,255,0.1)"; rr(ctx, x, y + 2 * K, w, 10 * K, 5 * K); ctx.fill();
  ctx.fillStyle = f > 0.33 ? "#ff9ee6" : "#ff6f8f"; rr(ctx, x, y + 2 * K, Math.max(10 * K, w * f), 10 * K, 5 * K); ctx.fill();
  text("1 keeps it. A swap costs dread +0.3, and the Nag remembers every swap.", W / 2, y + 16 * K, 12 * K, "#e9dccf", { align: "center", weight: "600" });
}
// THE RECEIPT: a butcher's paper slip of this room's decisions (the Mirror reads the last 6 picks from it)
function drawReceipt(lines, x, y, w, maxN, title, a, cols) {
  cols = cols || 1; const shown = lines.slice(-maxN), lh = 15 * K, rows = Math.ceil(shown.length / cols), h = 52 * K + rows * lh + 26 * K, cw = w / cols;
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  ctx.fillStyle = "#f3ead8"; ctx.beginPath(); ctx.moveTo(x, y);
  for (let i = 0; i <= 20; i++) ctx.lineTo(x + w * i / 20, y + (i % 2 ? 5 * K : 0));
  ctx.lineTo(x + w, y + h); for (let i = 20; i >= 0; i--) ctx.lineTo(x + w * i / 20, y + h - (i % 2 ? 5 * K : 0)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,60,40,0.4)"; ctx.lineWidth = Math.max(1, K); ctx.stroke();
  const mono = "'DejaVu Sans Mono', 'Courier New', monospace";
  text(title || "RECEIPT", x + w / 2, y + 12 * K, 14 * K, "#3a2416", { align: "center", weight: "900", font: mono, shadow: false, spacing: 2 * K });
  ctx.fillStyle = "rgba(58,36,22,0.5)"; for (let i = 0; i < w - 24 * K; i += 6 * K) ctx.fillRect(x + 12 * K + i, y + 34 * K, 3 * K, Math.max(1, K));
  ctx.font = "600 " + Math.round(11 * K) + "px " + mono;
  shown.forEach((l, i) => { const c = Math.floor(i / rows), r = i % rows; let t = String(l.text || l); while (t.length > 4 && ctx.measureText(t).width > cw - 30 * K) t = t.slice(0, -2); if (t !== String(l.text || l)) t += "\u2026"; text(t, x + c * cw + 14 * K, y + 42 * K + r * lh, 11 * K, "#3a2416", { weight: "600", font: mono, shadow: false }); });
  text(lines.length + " LINES  \u00b7  THANK YOU, COME AGAIN", x + w / 2, y + h - 22 * K, 10 * K, "#6a4a32", { align: "center", weight: "800", font: mono, shadow: false });
  ctx.restore();
}
// the seeds strip (normal HUD): luck (and wasted luck past +4), curses, focus, bad chains live, materials promised
function seedsStrip(hud, x, y, w) {
  const lk = hud.luck || 0, wasted = lk > (hud.luckUseful || 4);
  text("Luck " + (lk >= 0 ? "+" : "") + lk + " \u00b7 " + Math.round(100 * (hud.luckP || 0.5)) + "%" + (wasted ? " (+" + (lk - hud.luckUseful) + " wasted)" : ""), x, y, UI.small * K, wasted ? "#ffcf8a" : "#e8d2a8", { weight: "700" });
  text("Curse " + (hud.curses || []).length + " \u00b7 Focus " + (hud.focus || 0), x + w, y, UI.small * K, (hud.curses || []).length ? "#ff9a85" : UI.dim, { align: "right", weight: "700" });
  y += 18 * K;
  const mats = Object.keys(hud.mats || {});
  text("Bad " + (hud.bad || 0) + "/" + (hud.badCap || 3), x, y, UI.small * K, (hud.bad || 0) >= (hud.badCap || 3) ? "#ff9a85" : UI.dim, { weight: "700" });
  let mx = x + w; for (const m of mats.slice().reverse()) { ctx.fillStyle = MAT_COL[m] || "#fff"; ctx.beginPath(); ctx.arc(mx - 5 * K, y + 7 * K, 4.5 * K, 0, 7); ctx.fill(); mx -= 12 * K; }
  text(mats.length ? "" : "no materials yet", mx - 4 * K, y, UI.small * K, UI.faint, { align: "right", weight: "600" });
}
// THE NAG: a little kazoo creature bobbing at the Butcher's ear while a Nag seed is live (it toots when it is due)
function drawNag(L, hud, time) {
  const sd = (hud.seeds || []).find((x) => x.kind === "nag"), open = hud.screen && hud.screen.trigger === "nag";
  if (!sd && !open) return;
  const hx = L.v.x + run.show.hero.x * L.v.scale, hy = L.v.y + run.show.hero.y * L.v.scale, T = L.T;
  const due = open || (sd && (sd.sprouted || sd.due <= 1)), bob = Math.sin(time * (due ? 9 : 3)) * T * 0.08;
  const cx = hx + T * 0.62, cy = hy - T * 0.95 + bob, r = T * 0.22 * (open ? 1.6 : 1);
  ctx.save();
  ctx.fillStyle = "#efe9f4"; ctx.strokeStyle = "#2a2230"; ctx.lineWidth = Math.max(1.5, T * 0.035);
  ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.9, 0, 0, 7); ctx.fill(); ctx.stroke();
  for (const ex of [-0.35, 0.3]) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx + ex * r, cy - r * 0.2, r * 0.26, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(cx + ex * r - r * 0.05, cy - r * 0.18, r * 0.11, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#f2c23a"; ctx.beginPath(); ctx.moveTo(cx - r * 0.1, cy + r * 0.35); ctx.lineTo(cx - r * 1.2, cy + r * 0.2); ctx.lineTo(cx - r * 1.25, cy + r * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();   // the kazoo, pointed at his ear
  if (due) for (let i = 0; i < 3; i++) { const t = (time * 1.6 + i / 3) % 1; ctx.globalAlpha = 1 - t; text("\u266a", cx - r * (1.4 + t * 1.6), cy - r * (0.2 + t * 1.8), r * 1.1, "#ffe08a", { align: "center", weight: "800" }); }
  ctx.globalAlpha = 1;
  if (!open && sd) text(sd.sprouted ? "TOOT!" : "toot in " + sd.due, cx, cy + r * 1.1, Math.max(10, T * 0.2), "#efe9f4", { align: "center", weight: "800" });
  ctx.restore();
}
function drawEndCard(over, st, hud) {
  if (over === "won" && run.room < NUMBERS.rooms) return drawRoomCleared(st, hud);
  return drawRunSummary(over, st, hud);
}
// slice 4: between rooms - the room is clear; Enter goes through the door (the wave break pick opens the next room)
// slice 4: the Room x/3 pill (top center): three doors, the cleared ones lit, the current one pulsing
// slice 5.2.1 (Splaze t413u): the SHADOW TRACKER, always on screen (top left, beside the title): the hooded dot walks the track toward YOU; one pip per step; the count on the right.
// Red pulse at 1 step ("it wants a pick"), a cold violet otherwise. VISUAL ONLY: it reads hud.shadow / hud.shadowStart.
function shadowTracker(hud, time) {
  const n = Math.max(1, hud.shadowStart || 6), d = Math.max(0, Math.min(n, hud.shadow == null ? n : hud.shadow)), want = hud.shadowWants || 1, hot = d <= want;
  const px = 292 * K, py = 13 * K, pw = 196 * K, ph = 25 * K, step = 11.5 * K, x0 = px + 88 * K, cy = py + ph / 2;
  panelBox(px, py, pw, ph, "rgba(18,12,30,0.78)");
  ctx.strokeStyle = hot ? "rgba(255,120,110," + (0.55 + 0.35 * Math.sin(time * 7)).toFixed(3) + ")" : "rgba(185,166,255,0.5)"; ctx.lineWidth = Math.max(1, 1.5 * K); rr(ctx, px, py, pw, ph, UI.r * K); ctx.stroke();
  text("SHADOW", px + 9 * K, py + 6 * K, 11 * K, "#c9b9ff", { weight: "900", spacing: 1 * K });
  for (let i = 0; i <= n; i++) { const xx = x0 + (n - i) * step, you = i === 0; ctx.fillStyle = you ? "#ffd6a8" : "rgba(185,166,255,0.28)"; ctx.beginPath(); ctx.arc(xx, cy, (you ? 4.2 : 2.4) * K, 0, 7); ctx.fill(); }
  const sx = x0 + (n - d) * step;
  ctx.save(); ctx.shadowColor = hot ? "#ff6f63" : "#b9a6ff"; ctx.shadowBlur = 8 * K; ctx.fillStyle = hot ? "#ff8a7d" : "#b9a6ff"; ctx.beginPath(); ctx.arc(sx, cy, 5.6 * K, 0, 7); ctx.fill(); ctx.restore();
  ctx.fillStyle = "#14101f"; ctx.beginPath(); ctx.arc(sx, cy - 0.6 * K, 2.5 * K, 0, 7); ctx.fill();
  text(String(d), px + pw - 11 * K, py + 5 * K, 14 * K, hot ? "#ff9a8a" : "#e6defc", { weight: "900", align: "right" });
}
function roomPill(hud, time) {
  // sits left of the FROZEN / FREE WALK badge (the HP rail owns the top center)
  const turnNow = run.game.board.mode() === "turn", n = hud.rooms || 3, rm = hud.room || 1, pw = 214 * K, ph = 36 * K, px = W - 26 * K - (turnNow ? 230 : 170) * K - 12 * K - pw, py = 18 * K;
  panelBox(px, py, pw, ph, "rgba(20,30,34,0.72)");
  ctx.strokeStyle = "rgba(127,232,208,0.45)"; ctx.lineWidth = Math.max(1, 1.5 * K); rr(ctx, px, py, pw, ph, UI.r * K); ctx.stroke();
  text("ROOM " + rm + " / " + n, px + 16 * K, py + 10 * K, UI.h * K, "#d8fff4", { weight: "900", spacing: 1.5 * K });
  for (let i = 1; i <= n; i++) {
    const dx = px + 136 * K + (i - 1) * 22 * K, dy = py + 9 * K, done = i < rm, cur = i === rm;
    ctx.fillStyle = done ? "#7fe8d0" : cur ? "rgba(127,232,208," + (0.55 + 0.35 * Math.sin(time * 4)) + ")" : "rgba(255,255,255,0.12)";
    rr(ctx, dx, dy, 14 * K, 18 * K, 3 * K); ctx.fill();
    if (i < n) { ctx.fillStyle = done ? "#7fe8d0" : "rgba(255,255,255,0.15)"; ctx.fillRect(dx + 14 * K, dy + 8 * K, 8 * K, 2 * K); }
  }
}
function drawRoomCleared(st, hud) {
  const a = ease3(run.ended / 40);
  ctx.fillStyle = "rgba(6,10,14," + 0.72 * a + ")"; ctx.fillRect(0, 0, W, H);
  const wb = PAINTED["wave-break"]; if (wb && wb.complete && wb.naturalWidth) { ctx.globalAlpha = 0.35 * a; coverImg(wb, 0, 0, W, H); ctx.globalAlpha = 1; }
  const ty = H * 0.3; ctx.globalAlpha = a;
  text("ROOM " + run.room + " OF " + NUMBERS.rooms + " CLEARED", W / 2, ty, 46 * K, "#ffd6a8", { align: "center", weight: "900", spacing: 4 * K });
  text("Rub-a-dub-dub, one room scrubbed. The door to Room " + (run.room + 1) + " is cold to the touch.", W / 2, ty + 62 * K, 18 * K, "#e9dccf", { align: "center", italic: true, weight: "500", font: "Georgia, 'DejaVu Serif', serif" });
  const r = hud.run || {}, chips = [["HP", hud.hp + " / " + hud.maxHp], ["LEVEL", String(hud.level)], ["SHADOW", hud.shadow + " behind"], ["DEBT", String(hud.debt)], ["COMBOS", String((hud.combos || []).length)]];
  const c2 = ease3((run.ended - 20) / 30); ctx.globalAlpha = c2;
  const cw = 132 * K, gap = 14 * K; let cx = W / 2 - (chips.length * cw + (chips.length - 1) * gap) / 2;
  for (const [k2, v2] of chips) { panelBox(cx, ty + 104 * K, cw, 58 * K, "rgba(20,16,13,0.85)"); text(k2, cx + cw / 2, ty + 114 * K, 11 * K, UI.faint, { align: "center", weight: "800", spacing: 2 * K }); text(v2, cx + cw / 2, ty + 132 * K, 18 * K, UI.ink, { align: "center", weight: "800" }); cx += cw + gap; }
  text("Everything carries through the door: HP, debt, the shadow, a held knife, your chains, XP and level.", W / 2, ty + 186 * K, 14 * K, UI.dim, { align: "center", weight: "600" });
  { const rw = Math.min(620 * K, W * 0.6); drawReceipt(hud.receipt || [], W / 2 - rw / 2, ty + 248 * K, rw, 12, "RECEIPT  \u00b7  ROOM " + run.room + "  (the last 12 of " + (hud.receipt || []).length + ")", clamp01((run.ended - 30) / 30), 2); }   // 5.2: the room's receipt prints
  ctx.globalAlpha = clamp01((run.ended - 50) / 20) * (0.75 + 0.25 * Math.sin(run.ended / 9));
  text("Enter / Space: the WAVE BREAK, then Room " + (run.room + 1) + "   \u00b7   R: watch this room's replay", W / 2, ty + 226 * K, 16 * K, "#e9dccf", { align: "center", weight: "700" });
  ctx.globalAlpha = 1;
}
function coverImg(img, x, y, w, h) { const sc = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * sc, ih = img.naturalHeight * sc; ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); }
// slice 4: the RUN SUMMARY (death, or Room 3 cleared)
function drawRunSummary(over, st, hud) {
  const a = ease3(run.ended / 40), won = over === "won";
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, H * 0.9);
  vg.addColorStop(0, won ? "rgba(26,16,8," + 0.7 * a + ")" : "rgba(34,4,4," + 0.74 * a + ")"); vg.addColorStop(1, "rgba(0,0,0," + 0.88 * a + ")");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  const bar = H * 0.11 * a; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);   // letterbox
  const ty = H * 0.3, sc = 1 + (1 - ease3(run.ended / 50)) * 0.25;
  ctx.globalAlpha = a;
  text(won ? "THE LOCKER GOES QUIET." : "THE BUTCHER FALLS.", W / 2, ty - 24 * K * (sc - 1) - 40 * K, 52 * K * sc, won ? "#ffd6a8" : "#ff8f80", { align: "center", weight: "900", spacing: 4 * K });
  text(won ? "ALL " + NUMBERS.rooms + " ROOMS CLEARED  \u00b7  RUN SUMMARY" : "DOWN IN ROOM " + run.room + " OF " + NUMBERS.rooms + "  \u00b7  RUN SUMMARY", W / 2, ty + 24 * K, 15 * K, "#e9dccf", { align: "center", weight: "800", spacing: 3 * K });
  const rw = ease3((run.ended - 10) / 40) * 300 * K; ctx.fillStyle = won ? "rgba(255,214,168,0.6)" : "rgba(255,143,128,0.6)"; ctx.fillRect(W / 2 - rw, ty + 70 * K, rw * 2, Math.max(1, 2 * K));
  const b = ease3((run.ended - 25) / 35); ctx.globalAlpha = b;
  text(won ? "Rub-a-dub-dub, the locker is scrubbed." : "Down came the cleaver, and down went he.", W / 2, ty + 86 * K, 19 * K, "#e9dccf", { align: "center", italic: true, weight: "500", font: "Georgia, 'DejaVu Serif', serif" });
  const R = hud.run || {}, pulls = R.pulls || {}, nPull = Object.values(pulls).reduce((x, y) => x + y, 0), cleared = won ? NUMBERS.rooms : run.room - 1;
  const chips = [["ROOMS", cleared + " / " + NUMBERS.rooms], ["PICKS", String(R.picks || 0) + (R.holds ? "  (" + R.holds + " held)" : "")], ["THREADS PULLED", String(nPull)], ["COMBOS FIRED", String(R.combos || 0)], ["DECISIONS", String(R.decisions || 0)], ["LEVEL", String(hud.level)]];
  const cw = 124 * K, gap = 12 * K, tw = chips.length * cw + (chips.length - 1) * gap; let cx = W / 2 - tw / 2;
  const c2 = ease3((run.ended - 40) / 30); ctx.globalAlpha = c2;
  for (const [k2, v2] of chips) { panelBox(cx, ty + 126 * K + (1 - c2) * 20 * K, cw, 58 * K, "rgba(20,16,13,0.85)"); text(k2, cx + cw / 2, ty + 136 * K + (1 - c2) * 20 * K, 10 * K, UI.faint, { align: "center", weight: "800", spacing: 1.5 * K }); text(v2, cx + cw / 2, ty + 154 * K + (1 - c2) * 20 * K, 18 * K, UI.ink, { align: "center", weight: "800" }); cx += cw + gap; }
  {   // the threads pulled, per chain, and the combos that fired
    const line1 = Object.keys(CHAINS).map((t) => CHAINS[t].name + " " + (pulls[t] || 0)).join("   \u00b7   ");
    const grp = {}; for (const x of hud.combos || []) { const k2 = x.name + " x" + x.size; grp[k2] = grp[k2] || { n: 0, rooms: [] }; grp[k2].n++; if (!grp[k2].rooms.includes(x.room)) grp[k2].rooms.push(x.room); }
    const cmb = Object.entries(grp).map(([k2, v]) => k2 + (v.n > 1 ? " \u00d7" + v.n : "") + " (room " + v.rooms.join(", ") + ")");
    text("Pulls:  " + line1, W / 2, ty + 202 * K, 13 * K, UI.dim, { align: "center", weight: "600" });
    ctx.font = "600 " + Math.round(13 * K) + "px " + FONT;
    const cl = wrapText(ctx, cmb.length ? "Combos:  " + cmb.join("  \u00b7  ") : "Combos:  none (pull one thread 3 times)", W * 0.8, 2);
    cl.forEach((l, i) => text(l, W / 2, ty + 222 * K + i * 17 * K, 13 * K, "#ff9ee6", { align: "center", weight: "600" }));
  }
  {   // 5.2: the materials promised this run (the pouch that keeps them comes in 5.6), and the chains that came back for you
    const mats = Object.keys(hud.mats || {}).map((m) => (MATERIAL_NAMES[m] || m)), R2 = hud.run || {};
    text("Materials promised:  " + (mats.length ? mats.join("  \u00b7  ") : "none") + "   (the pouch comes later)", W / 2, ty + 244 * K, 13 * K, "#e8d2a8", { align: "center", weight: "700" });
    text("Decision XP +" + (hud.dxp || 0) + " of " + (hud.xp || 0) + " XP this run (gems +" + (hud.gemXp || 0) + ")  \u00b7  level " + (hud.level || 0), W / 2, ty + 262 * K, 13 * K, "#8fe3ff", { align: "center", weight: "800" });
    text("Chains settled " + (hud.chainLog || []).length + "  \u00b7  second guesses " + (R2.swaps || 0) + "  \u00b7  Loom throws " + (R2.looms || 0) + "  \u00b7  rollbacks " + (R2.rollbacks || 0) + "  \u00b7  curses " + (R2.curses || 0), W / 2, ty + 280 * K, 12 * K, UI.dim, { align: "center", weight: "600" });
    drawReceipt(hud.receipt || [], 8 * K, H * 0.14, 196 * K, 16, "RECEIPT  \u00b7  ROOM " + run.room, c2);
  }
  ctx.globalAlpha = clamp01((run.ended - 70) / 20) * (0.75 + 0.25 * Math.sin(run.ended / 9));
  text("Enter / Space: a new run (next seed)   \u00b7   R: watch the last room's replay", W / 2, ty + 304 * K, 16 * K, "#e9dccf", { align: "center", weight: "700" });
  text("seed " + run.seed + "  \u00b7  turns this room " + st.turn + "  \u00b7  frozen turns this run " + (R.turns || 0) + "  \u00b7  strikes " + (R.strikes || 0), W / 2, ty + 330 * K, 12 * K, UI.faint, { align: "center", weight: "500" });
  ctx.globalAlpha = 1;
}

function render() {
  fit();
  if (titleOn) { drawTitle(); drawPops(); AUDIOUI.draw(ctx, FONT); return; }
  anim.f++;
  const time = run.tick / 60 + run.ended / 60;
  const L = layout(), g = run.game, st = L.st, hud = g.hud(), turn = st.mode === "turn";
  const over = g.outcome();
  DV = { dread: hud.dread || 0, tier: hud.dreadTier || 0, taken: hud.taken || [], seen: hud.seen || [], floor: hud.dreadFloor || 0, ceil: hud.dreadCeil || 10 };   // slice 5.1
  { const oc = CARD_ORANGE[Math.max(0, Math.min(3, DV.tier | 0))]; if (oc !== orangeNow) { orangeNow = oc; g.screens.style({ text: oc }); } }   // 5.2.1: the card text orange follows the dread tier
  // smoothing of shown positions (render only)
  const lerpTo = (s, tx, ty, k) => { s.x += (tx - s.x) * k; s.y += (ty - s.y) * k; };
  const kL = turn ? 0.28 : 1;
  lerpTo(run.show.hero, st.hero.x, st.hero.y, kL);
  const moving = Math.hypot(st.hero.x - run.show.hero.x, st.hero.y - run.show.hero.y) > 0.05 || (!turn && run.prevHero && Math.hypot(st.hero.x - run.prevHero.x, st.hero.y - run.prevHero.y) > 0.01);
  if (run.prevHero && Math.abs(st.hero.x - run.prevHero.x) > 0.001) run.face = st.hero.x > run.prevHero.x ? 1 : -1;
  else if (turn && st.creatures[0]) run.face = st.creatures[0].x >= st.hero.x ? 1 : -1;
  run.prevHero = { x: st.hero.x, y: st.hero.y };
  run.movingNow = moving; run.trail.push({ x: run.show.hero.x, y: run.show.hero.y }); if (run.trail.length > 60) run.trail.shift();   // 5.1: the shadow's Dread copy of your steps
  run.windPrev = turn && !over ? g.intents.intents().filter((p) => !p.countered && p.tiles && p.tiles.length && p.left <= 1).map((p) => p.id) : [];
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
  // slice 5.1: a floor bump: the lights flicker (a fixed hash of the clock, no random)
  if (run.bumpT > 0) { const fk = fxHash(Math.floor(time * 14) + 11) > 0.55 ? 0.42 : 0.08; ctx.fillStyle = "rgba(2,3,8," + (fk * Math.min(1, run.bumpT)).toFixed(3) + ")"; ctx.fillRect(0, 0, W, H); }
  // slice 5.1: the DREAD SCALE on the left wall (the spring eases the pointer; under the cards and the tale page, over the room)
  { const sc = run.scale; sc.v += ((hud.dread || 0) - sc.x) * 0.12; sc.v *= 0.74; sc.x += sc.v;
    drawDreadScale(scaleRect(), Math.max(0, Math.min(10, sc.x)), time, { floor: DV.floor, tier: DV.tier, value: hud.dread || 0, flicker: run.bumpT > 0, pops: run.dreadPops }); }
  const scaleAgain = () => drawDreadScale(scaleRect(), Math.max(0, Math.min(10, run.scale.x)), time, { floor: DV.floor, tier: DV.tier, value: hud.dread || 0, flicker: run.bumpT > 0, pops: run.dreadPops });
  // slice 4: the WAVE BREAK - its painted backdrop fills the screen behind the bargain pick
  const breakOpen = !over && g.screens.busy() && hud.screen && hud.screen.kind === "cards" && hud.screen.trigger === "break";
  if (breakOpen) {
    const wb = PAINTED["wave-break"]; ctx.fillStyle = "#0b1216"; ctx.fillRect(0, 0, W, H);
    if (wb && wb.complete && wb.naturalWidth) coverImg(wb, 0, 0, W, H);
    ctx.fillStyle = "rgba(6,8,12,0.38)"; ctx.fillRect(0, 0, W, H);
    text("WAVE BREAK", W / 2, 84 * K, 32 * K, "#7fe8d0", { align: "center", weight: "900", spacing: 6 * K });
    text("+" + NUMBERS.breakHeal + " HP at the door. One bargain, then Room " + run.room + ": " + hud.roomName + ".", W / 2, 124 * K, 14 * K, "#e9f6f2", { align: "center", weight: "600" });
  }
  // Screens: telegraph highlights + intent markers, meters, the cards (dealt and flipped here)
  g.screens.markers(over ? { board: g.realBoard, target: null, intents: [], highlights: [] } : { board: g.realBoard, target: "auto", intents: g.intents.markers(L.v), highlights: g.intents.highlights(L.v) });
  drawNag(L, hud, time);   // 5.2 (under the cards)
  drawScreensJuiced(g, L);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawSecondGuess(hud, time);
  if (hudRects.hp) hpRail(hudRects.hp, hud, time);
  if (hudRects.breath) breathDial(hudRects.breath, hud, time);
  drawFreezeBeat(L);
  // title + mode banner
  text("OVERTHINK SURVIVORS", 28 * K, 18 * K, UI.h * K, "rgba(246,237,228,0.7)", { weight: "800", spacing: 2 * K });
  text("The Butcher  \u00b7  " + (hud.roomName || "Meat Locker") + "  \u00b7  slice 5.2.1: room songs  \u00b7  17+", 28 * K, 39 * K, UI.small * K, "rgba(194,178,164,0.62)", { weight: "500" });
  roomPill(hud, time);
  shadowTracker(hud, time);   // 5.2.1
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
  else if (hud.loom) hint = "THE LOOM: Space throws the shuttle. 2 hits in 3 wins.";
  else if (cardsOpen && hud.screen.second) hint = "Second guess: 1 keeps your pick, 2-" + g.screens.top().n + " swap it. It keeps itself in " + Math.ceil(hud.screen.second.ticks / 60) + " s.";
  else if (cardsOpen && hud.screen.chain) hint = "It came back for you. Every choice is shown; the first one is the honest one.   1-" + g.screens.top().n + " to choose";
  else if (g.screens.busy() && hud.screen && hud.screen.kind === "web") hint = "The web: every thread tied to you   \u00b7   any key closes";
  else if (cardsOpen && hud.screen.trigger === "break") hint = "Wave break: one bargain. HP, debt, the shadow, held knives, chains, XP and level all carry into Room " + run.room + ".   1-" + g.screens.top().n + " to choose";
  else if (cardsOpen && hud.screen.cards.some((c) => PICKS[c.id] && PICKS[c.id].pool === "combo")) hint = "A COMBO joined this pick (pink rim): 3 pulls on one thread paid off. Powerful, with a twist that feeds the web.   1-" + g.screens.top().n;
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
  if (run.replaying) text("REPLAY (same seed, same presses)", W / 2, 62 * K, 14 * K, "#9fd3ff", { align: "center", weight: "700" });
  if (hud.loom && !over) drawLoom(hud, time);   // 5.2: the Loom takes the screen (the board waits)
  if (over) drawEndCard(over, st, hud);
  drawPops();
  if (breakOpen) scaleAgain();   // 5.1: the scale stays on the wall over the wave-break backdrop (its bargains move the dial too)
  if (TALES.page) { drawTale(TALES.page); if (/^dread-/.test(TALES.page.id)) scaleAgain(); }   // 5.1: the two dread tales point at the scale, so it sits above their page dimming
  AUDIOUI.draw(ctx, FONT);
}

// ------------------------------------------------------------------ slice 5.0: the TALE page (R2 storybook look): cream card stock, thick ink outline, a red ribbon title,
// the mechanic's painted vignette (existing R2 card art), one or two lines in a calm storybook serif, up to 2 "also new" lines, and a "turn the page" pip. Edges stain a little with dread.
const SERIF = "Georgia, 'DejaVu Serif', 'Times New Roman', serif";
function drawTale(pg) {
  taleFade = Math.min(1, taleFade + 0.12);
  const e = 1 - (1 - taleFade) * (1 - taleFade), dread = Math.max(0, Math.min(1, AUDIO.dread || 0));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "rgba(6,5,4," + (0.58 * e).toFixed(3) + ")"; ctx.fillRect(0, 0, W, H);
  const multi = Array.isArray(pg.row.lines) && pg.row.lines.length > 0, foot = pg.row.foot || "";   // 5.2.1: a tale may carry 2-3 short paragraphs (+ a footnote), e.g. the Shadow
  const pw = Math.min(W - 60 * K, 820 * K), also = pg.also || [], ph = ((also.length ? 352 : 300) + (multi ? 62 : 0) + (foot ? 26 : 0)) * K;
  const px = (W - pw) / 2, py = (H - ph) / 2 - 8 * K + (1 - e) * 26 * K;
  ctx.globalAlpha = e;
  ctx.translate(px + pw / 2, py + ph / 2); ctx.rotate(-0.006); ctx.translate(-(px + pw / 2), -(py + ph / 2));
  // drop shadow + card stock
  ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 30 * K; ctx.shadowOffsetY = 10 * K;
  const paper = ctx.createLinearGradient(px, py, px + pw, py + ph); paper.addColorStop(0, "#fbf1dc"); paper.addColorStop(0.55, "#f4e4c4"); paper.addColorStop(1, "#ead3a8");
  rr(ctx, px, py, pw, ph, 22 * K); ctx.fillStyle = paper; ctx.fill(); ctx.shadowColor = "rgba(0,0,0,0)"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  // paper flecks (fixed hash, no random) + the dread stain creeping in from the corners
  ctx.save(); rr(ctx, px, py, pw, ph, 22 * K); ctx.clip();
  for (let i = 0; i < 70; i++) { ctx.fillStyle = "rgba(120,86,50," + (0.05 + 0.06 * fxHash(i * 7 + 7)).toFixed(3) + ")"; ctx.beginPath(); ctx.arc(px + fxHash(i * 7 + 1) * pw, py + fxHash(i * 7 + 2) * ph, (0.6 + fxHash(i * 7 + 3) * 1.6) * K, 0, 7); ctx.fill(); }
  const stainA = 0.10 + dread * 0.35;
  for (const [cx, cy] of [[px, py], [px + pw, py + ph], [px + pw, py], [px, py + ph]]) { const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(pw, ph) * (0.42 + dread * 0.25)); g.addColorStop(0, "rgba(96,52,26," + stainA.toFixed(3) + ")"); g.addColorStop(1, "rgba(96,52,26,0)"); ctx.fillStyle = g; ctx.fillRect(px, py, pw, ph); }
  ctx.restore();
  // thick ink outline + an inner hairline
  ctx.lineJoin = "round"; ctx.strokeStyle = "#2a1810"; ctx.lineWidth = Math.max(3, 6 * K); rr(ctx, px, py, pw, ph, 22 * K); ctx.stroke();
  ctx.strokeStyle = "rgba(42,24,16,0.35)"; ctx.lineWidth = Math.max(1, 1.5 * K); rr(ctx, px + 12 * K, py + 12 * K, pw - 24 * K, ph - 24 * K, 14 * K); ctx.stroke();
  // ribbon title
  ctx.font = "800 " + Math.round(24 * K) + "px " + SERIF; const title = pg.row.name, tw = ctx.measureText(title).width + 70 * K, rh = 46 * K, rx = px + pw / 2 - tw / 2, ry = py - rh * 0.42;
  ctx.fillStyle = "#8e1f1a";
  for (const sgn of [-1, 1]) { const ex = sgn < 0 ? rx - 26 * K : rx + tw + 26 * K, ix = sgn < 0 ? rx + 6 * K : rx + tw - 6 * K; ctx.beginPath(); ctx.moveTo(ix, ry + 9 * K); ctx.lineTo(ex, ry + 9 * K); ctx.lineTo(ex + sgn * -12 * K, ry + 9 * K + rh / 2); ctx.lineTo(ex, ry + 9 * K + rh); ctx.lineTo(ix, ry + 9 * K + rh); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#2a1810"; ctx.lineWidth = Math.max(2, 3.5 * K); ctx.stroke(); }
  const rg = ctx.createLinearGradient(0, ry, 0, ry + rh); rg.addColorStop(0, "#e2463a"); rg.addColorStop(1, "#b52b22");
  rr(ctx, rx, ry, tw, rh, 8 * K); ctx.fillStyle = rg; ctx.fill(); ctx.strokeStyle = "#2a1810"; ctx.lineWidth = Math.max(2.5, 4.5 * K); ctx.stroke();
  ctx.fillStyle = "#fff3dc"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(title, px + pw / 2, ry + rh / 2 + 1 * K);
  ctx.font = "700 " + Math.round(11 * K) + "px " + FONT; ctx.fillStyle = "rgba(90,52,30,0.85)"; ctx.fillText("A TALE FOR THE FIRST TIME  \u00b7  " + pg.n + " OF " + REGISTRY.length + " TOLD", px + pw / 2, ry + rh + 16 * K);
  // the painted vignette (R2 card art; a code glyph backdrop until it decodes)
  const vw = 300 * K, vh = vw * 9 / 16, vx = px + 34 * K, vy = py + 76 * K;
  ctx.save(); rr(ctx, vx, vy, vw, vh, 12 * K); ctx.clip();
  const img = PAINTED[pg.row.art] || (String(pg.row.art).startsWith("strike-") ? STRIKE_ART[pg.row.art.slice(7)] : null);
  if (img && img.complete && img.naturalWidth) { const sc = Math.max(vw / img.naturalWidth, vh / img.naturalHeight), iw = img.naturalWidth * sc, ih = img.naturalHeight * sc; ctx.drawImage(img, vx + (vw - iw) / 2, vy + (vh - ih) / 2, iw, ih); }
  else paintCard(ctx, "knife", { x: vx, y: vy, w: vw, h: vh }, 1);
  const vg = ctx.createRadialGradient(vx + vw / 2, vy + vh / 2, vh * 0.4, vx + vw / 2, vy + vh / 2, vw * 0.65); vg.addColorStop(0, "rgba(60,30,10,0)"); vg.addColorStop(1, "rgba(60,30,10," + (0.25 + dread * 0.3).toFixed(3) + ")"); ctx.fillStyle = vg; ctx.fillRect(vx, vy, vw, vh);
  ctx.restore();
  ctx.strokeStyle = "#2a1810"; ctx.lineWidth = Math.max(2.5, 4.5 * K); rr(ctx, vx, vy, vw, vh, 12 * K); ctx.stroke();
  // the line
  const tx = vx + vw + 30 * K, tW = px + pw - 36 * K - tx;
  let fs = 23 * K, lines;
  ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillStyle = "#2a1810";
  if (multi) {
    // 5.2.1: paragraphs, each with a small red marker; the font steps down until they all fit beside the picture (plus the 62 K the page grew)
    const paras = pg.row.lines, limit = vh + 56 * K; let blocks = [], total = 0;
    for (const k of [1, 0.93, 0.86, 0.8, 0.74]) {
      fs = 22 * K * k; ctx.font = "italic 500 " + Math.round(fs) + "px " + SERIF;
      blocks = paras.map((t) => wrapText(ctx, t, tW, 6)); total = blocks.reduce((a2, b2) => a2 + b2.length * fs * 1.3, 0) + (paras.length - 1) * fs * 0.55;
      if (total <= limit) break;
    }
    let yy = vy + Math.max(0, (limit - total) / 2);
    blocks.forEach((bl) => { ctx.fillStyle = "#8e1f1a"; ctx.beginPath(); ctx.arc(tx - 13 * K, yy + fs * 0.62, 4 * K, 0, 7); ctx.fill(); ctx.fillStyle = "#2a1810"; bl.forEach((l, i) => ctx.fillText(l, tx, yy + i * fs * 1.3)); yy += bl.length * fs * 1.3 + fs * 0.55; });
  } else {
    for (const k of [1, 0.93, 0.86, 0.8]) { fs = 23 * K * k; ctx.font = "italic 500 " + Math.round(fs) + "px " + SERIF; lines = wrapText(ctx, pg.row.line, tW, 9); if (lines.length * fs * 1.32 <= vh + 6 * K) break; }
    const ty0 = vy + Math.max(0, (vh - lines.length * fs * 1.32) / 2);
    lines.forEach((l, i) => ctx.fillText(l, tx, ty0 + i * fs * 1.32));
  }
  let ay = vy + vh + 24 * K + (multi ? 56 * K - 0 : 0);
  if (foot) {   // the footnote: a tiny copy of the tracker's shadow pip, then the words
    ctx.fillStyle = "#6b4fb8"; ctx.beginPath(); ctx.arc(px + 44 * K, ay + 9 * K, 5.5 * K, 0, 7); ctx.fill(); ctx.strokeStyle = "#2a1810"; ctx.lineWidth = Math.max(1, 1.5 * K); ctx.stroke();
    ctx.font = "italic 600 " + Math.round(15 * K) + "px " + SERIF; ctx.fillStyle = "#3a2216"; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText(foot, px + 58 * K, ay); ay += 28 * K;
  }
  // also new (up to 2 short lines)
  if (also.length) {
    ctx.strokeStyle = "rgba(42,24,16,0.4)"; ctx.setLineDash([5 * K, 5 * K]); ctx.lineWidth = Math.max(1, 1.5 * K); ctx.beginPath(); ctx.moveTo(px + 34 * K, ay - 10 * K); ctx.lineTo(px + pw - 34 * K, ay - 10 * K); ctx.stroke(); ctx.setLineDash([]);
    for (const a of also) {
      ctx.fillStyle = "#8e1f1a"; ctx.beginPath(); ctx.arc(px + 44 * K, ay + 9 * K, 4.5 * K, 0, 7); ctx.fill();
      ctx.font = "800 " + Math.round(15 * K) + "px " + SERIF; ctx.fillStyle = "#5a2a18"; ctx.textAlign = "left"; ctx.fillText("Also new: " + a.row.name + ".", px + 58 * K, ay);
      const nw = ctx.measureText("Also new: " + a.row.name + ".  ").width;
      ctx.font = "italic 500 " + Math.round(15 * K) + "px " + SERIF; ctx.fillStyle = "#3a2216"; ctx.fillText(a.row.short, px + 58 * K + nw, ay);
      ay += 24 * K;
    }
  }
  // the pip: turn the page
  const pulse = 0.55 + 0.45 * Math.sin(performance.now() / 260);
  ctx.font = "700 " + Math.round(13 * K) + "px " + FONT; ctx.textAlign = "right"; ctx.textBaseline = "middle"; ctx.fillStyle = "rgba(70,40,24,0.9)";
  const pipY = py + ph - 28 * K;
  ctx.fillText("any key or click turns the page   \u00b7   Esc skips", px + pw - 56 * K, pipY);
  ctx.fillStyle = "rgba(142,31,26," + pulse.toFixed(3) + ")"; ctx.beginPath(); ctx.moveTo(px + pw - 44 * K, pipY - 7 * K); ctx.lineTo(px + pw - 32 * K, pipY); ctx.lineTo(px + pw - 44 * K, pipY + 7 * K); ctx.closePath(); ctx.fill();
  ctx.textAlign = "left"; ctx.fillStyle = "rgba(90,52,30,0.7)"; ctx.font = "600 " + Math.round(12 * K) + "px " + FONT; ctx.fillText("the world waits", px + 36 * K, pipY);
  ctx.restore(); ctx.globalAlpha = 1;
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
  // slice 3.2 R2 nudge (visual only): same Butcher as the painted cards - ink outlines, white shirt, red apron, tan skin, red nose, curled moustache, puffy hat
  const OL = Math.max(2.5, s * 0.03), INK = "#150e0b", ink = () => { ctx.lineWidth = OL; ctx.strokeStyle = INK; ctx.lineJoin = "round"; ctx.stroke(); };
  ctx.fillStyle = "#fbf5ea"; rr(ctx, -s * 0.32, -s * 0.22, s * 0.64, s * 0.34, s * 0.16); ctx.fill(); ink();
  ctx.fillStyle = "#c22a2e"; rr(ctx, -s * 0.22, -s * 0.14, s * 0.44, s * 0.28, s * 0.08); ctx.fill(); ink();
  ctx.fillStyle = "#7e1218"; ctx.beginPath(); ctx.ellipse(s * 0.06, -s * 0.02, s * 0.07, s * 0.045, 0.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#e8a46c"; ctx.beginPath(); ctx.arc(0, -s * 0.4, s * 0.21, 0, 7); ctx.fill(); ink();
  ctx.fillStyle = "#2a1a12"; ctx.beginPath(); ctx.ellipse(-s * 0.08, -s * 0.3, s * 0.1, s * 0.045, 0.25, 0, 7); ctx.ellipse(s * 0.09, -s * 0.3, s * 0.1, s * 0.045, -0.25, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(-s * 0.185, -s * 0.325, s * 0.033, 0, 7); ctx.arc(s * 0.195, -s * 0.325, s * 0.033, 0, 7); ctx.fill();
  ctx.fillStyle = "#e0453a"; ctx.beginPath(); ctx.arc(s * 0.02, -s * 0.36, s * 0.05, 0, 7); ctx.fill(); ctx.lineWidth = OL * 0.6; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = "#1b1410"; ctx.beginPath(); ctx.arc(s * 0.08, -s * 0.44, s * 0.028, 0, 7); ctx.arc(-s * 0.06, -s * 0.44, s * 0.028, 0, 7); ctx.fill();
  ctx.strokeStyle = "#2a1a12"; ctx.lineWidth = s * 0.035; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-s * 0.12, -s * 0.5); ctx.lineTo(-s * 0.02, -s * 0.485); ctx.moveTo(s * 0.04, -s * 0.485); ctx.lineTo(s * 0.14, -s * 0.5); ctx.stroke(); ctx.lineCap = "butt";
  ctx.fillStyle = "#ffffff"; rr(ctx, -s * 0.19, -s * 0.68, s * 0.38, s * 0.12, s * 0.04); ctx.fill(); ink();
  ctx.beginPath(); ctx.arc(-s * 0.11, -s * 0.73, s * 0.1, 0, 7); ctx.arc(0, -s * 0.78, s * 0.11, 0, 7); ctx.arc(s * 0.11, -s * 0.73, s * 0.1, 0, 7); ctx.fill(); ink();
  ctx.fillStyle = "#ffffff"; rr(ctx, -s * 0.17, -s * 0.7, s * 0.34, s * 0.1, s * 0.03); ctx.fill();
  ctx.save(); ctx.translate(s * 0.3, -s * 0.12); ctx.rotate(0.45 + Math.sin(time * 2) * 0.06);
  ctx.fillStyle = "#fbf5ea"; rr(ctx, -s * 0.05, -s * 0.3, s * 0.1, s * 0.32, s * 0.05); ctx.fill(); ink();
  ctx.fillStyle = "#5b3b22"; rr(ctx, -s * 0.03, -s * 0.48, s * 0.06, s * 0.2, s * 0.02); ctx.fill();
  const bl = ctx.createLinearGradient(0, -s * 0.75, s * 0.25, -s * 0.5); bl.addColorStop(0, "#f4f8fc"); bl.addColorStop(1, "#8a9aaa");
  ctx.fillStyle = bl; rr(ctx, -s * 0.05, -s * 0.76, s * 0.3, s * 0.3, s * 0.03); ctx.fill(); ink();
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
  const cy = H * 0.17 + 288 * K, cw = 380 * K, rows = [["WASD / arrows", "walk; in a freeze, step 1 block"], ["Space", "wait a turn (+1 breath)"], ["Q", "target the creature beside you"], ["1-6 / Enter", "pick a card"], ["M", "the web: every thread you tied"], ["Esc  \u00b7  R", "back  \u00b7  replay a finished fight"], ["N  \u00b7  O", "mute  \u00b7  sound panel (music, effects)"]];
  panelBox(tx, cy, cw, 20 * K + rows.length * 26 * K + 12 * K);
  rows.forEach(([k2, v2], i) => { const yy = cy + 16 * K + i * 26 * K; ctx.font = "800 " + Math.round(13 * K) + "px " + FONT; const kw = ctx.measureText(k2).width + 16 * K; ctx.fillStyle = "rgba(255,226,196,0.12)"; rr(ctx, tx + 16 * K, yy - 3 * K, kw, 22 * K, 6 * K); ctx.fill(); text(k2, tx + 24 * K, yy, 13 * K, "#ffe2c2", { weight: "800", shadow: false }); text(v2, tx + 150 * K, yy, 13 * K, UI.dim, { weight: "500" }); });
  ctx.globalAlpha = clamp01((time - 0.8) / 0.5) * (0.6 + 0.4 * Math.sin(time * 3.2));
  text("PRESS ENTER", tx + cw / 2, H * 0.88, 26 * K, "#fff2e8", { align: "center", weight: "900", spacing: 6 * K });
  ctx.globalAlpha = 1;
  text("Splazetown  \u00b7  Milestone 1, slice 5.0: new bones + first-time tales (3 rooms)  \u00b7  built by Grok Bot (Newmann)", 28 * K, H - 30 * K, 12 * K, UI.faint, { weight: "500" });
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95); vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(0,0,0,0.6)"); ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}

// ------------------------------------------------------------------ modes: live, #shot=free|turn (fixed frames for screenshots), #probe (self-checks)
window.__SLICE__ = { get run() { return run; }, get title() { return titleOn; }, errors, NUMBERS, audio: AUDIO, pops: POPS, ui: AUDIOUI, firePop, events: EVENTS, web: WEB, tales: TALES, save: SAVE, input, get gameTicks() { return gameTicks; } };
AUDIO.allowUntrusted = params.has("audiotest");   // only the audio test sets this (real engines under a scripted player)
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
// slice 4: a stronger scripted player for the shots and the live self-test (glue; the same visible-rules scoring idea as the checker's pro:
// damage taken now, the winding countdowns next turn, kills, cancels). Plays through the public game surface only.
const DEMO_PREFER = ["combo-shadow", "combo-credit", "combo-streak", "combo-held", "mend", "salve", "whetstone", "whet", "bone-saw", "cleaver-oil", "deep-breath", "take-gems", "lantern", "bolt", "restock", "run", "face", "push-on", "steady"];
function demoCard(g) {
  const h = g.hud(), sc = h.screen;
  if (!sc) return "Digit1";
  if (sc.kind === "strike") {   // the card that cancels its plan, else the hardest hit
    let i = sc.cards.findIndex((c) => c.countersIntent); if (i < 0) i = sc.cards.findIndex((c) => c.id === "cleave"); return "Digit" + (Math.max(0, i) + 1);
  }
  if (sc.kind !== "cards") return "Escape";
  const want = h.hp < h.maxHp ? DEMO_PREFER : DEMO_PREFER.filter((id) => id !== "mend" && id !== "salve");
  for (const id of want) { const i = sc.cards.findIndex((c) => c.id === id); if (i >= 0) return "Digit" + (i + 1); }
  const i = sc.cards.findIndex((c) => c.id !== "hold-knife" && !["reckless", "bare-teeth", "eat-raw", "lean-in", "bargain"].includes(c.id));
  return "Digit" + (Math.max(0, i) + 1);
}
const D4 = [["Space", 0, 0], ["ArrowUp", 0, -1], ["ArrowRight", 1, 0], ["ArrowDown", 0, 1], ["ArrowLeft", -1, 0]];
function demoKey(g, mem) {
  if (g.screens.busy()) return demoCard(g);
  const b = g.realBoard, st = g.board.state(), h = st.hero, hud = g.hud(), sharp = hud.sharp || 0;
  if (mem && mem.q) { mem.q = false; }
  const plans = g.intents.intents().filter((p) => !p.countered);
  const harmAt = (list, x, y) => list.reduce((d, p) => d + (p.left <= 1 && (p.tiles || []).some((t) => t[0] === x && t[1] === y) && b.tileType(x, y) !== "safe" ? 1 : 0), 0);
  const later = (list, x, y) => { const nx = list.filter((p) => p.left === 2).map((p) => Object.assign({}, p, { left: 1 })); if (!nx.length) return 0; let m = harmAt(nx, x, y); for (const [, dx, dy] of D4.slice(1)) if (!b.isBlocked(x + dx, y + dy)) m = Math.min(m, harmAt(nx, x + dx, y + dy)); return m; };
  const reach = g.board.reachable();
  let best = null, bs = -1e9;
  const consider = (key, x, y, list, kills, dealt) => {
    let near = 99; for (const c of st.creatures) if (!(kills && c.id === kills)) near = Math.min(near, Math.abs(c.tx - x) + Math.abs(c.ty - y));
    const s = -100 * harmAt(list, x, y) - 60 * later(list, x, y) + (kills ? 40 : 0) + 8 * dealt - (near <= 1 ? 0 : near) - (key !== "Space" && key !== "KeyQ" ? 0.25 : 0);
    if (s > bs) { bs = s; best = key; }
  };
  for (const [k, dx, dy] of D4) { if (k !== "Space" && !reach.some((r) => r.tx === h.tx + dx && r.ty === h.ty + dy)) continue; consider(k, h.tx + dx, h.ty + dy, plans, null, 0); }
  for (const id of b.creaturesAdjacent()) {   // a strike on it (Q opens the card on the current target; the card is picked by demoCard)
    const p = plans.find((q) => q.id === id), hp = hud.creatureHp[id] || 2;
    const cleave = 2 + sharp, kill = hp - cleave <= 0, skewerCounters = p && ["coil", "nibble"].some((k) => p.kind === k || (p.tags || []).includes(k)), cleaveCounters = p && p.kind === "lash";
    const list = kill || skewerCounters || cleaveCounters ? plans.filter((q) => q.id !== id) : plans;
    consider("KeyQ:" + id, h.tx, h.ty, list, kill ? id : null, skewerCounters && !kill ? 1 + sharp : cleave);
  }
  if (best && best.startsWith("KeyQ:")) return "KeyQ";   // Q strikes the adjacent creature the game targets (no direct target writes: replays stay key-only)
  return best || "Space";
}
function demoFree(g) {   // FREE: hold the arrows toward the nearest creature for a moment
  const h = g.board.state().hero; let bc = null, bd = 1e9;
  for (const c of g.board.state().creatures) { const d = Math.hypot(c.x - h.x, c.y - h.y); if (d < bd) { bd = d; bc = c; } }
  const ks = []; if (bc) { if (bc.x > h.x + 4) ks.push("ArrowRight"); else if (bc.x < h.x - 4) ks.push("ArrowLeft"); if (bc.y > h.y + 4) ks.push("ArrowDown"); else if (bc.y < h.y - 4) ks.push("ArrowUp"); }
  return ks;
}
// slice 4 shot helpers: play the current room out with the scripted player (fed presses, deterministic)
function playRoomOut() {
  const g = () => run.game, press = (k) => { input.feed({ type: "keydown", code: k }); logic(); input.feed({ type: "keyup", code: k }); for (let j = 0; j < 20; j++) logic(); };
  for (let j = 0; j < 5; j++) logic();
  for (let n = 0; n < 700 && !g().outcome(); n++) {
    if (g().board.mode() === "free" && !g().screens.busy()) { const ks = demoFree(g()); for (const k of ks) input.feed({ type: "keydown", code: k }); for (let j = 0; j < 10; j++) logic(); for (const k of ks) input.feed({ type: "keyup", code: k }); continue; }
    press(demoKey(g()));
  }
  for (let j = 0; j < 110; j++) logic();
  return g().outcome();
}
const throughDoor = () => { input.feed({ type: "keydown", code: "Enter" }); logic(); input.feed({ type: "keyup", code: "Enter" }); for (let j = 0; j < 40; j++) logic(); };
// a shot set-up carry (labelled in the README): a fresh room-1 carry with some chains already pulled
function demoCarry(edit) {
  const tp = createReplay({ input: createInput(SLICE_CONTROLS), seed: 1 }); tp.record();
  const c = makeSliceGame({ room: 1 })({ seed: 1, input: createInput(SLICE_CONTROLS), tapes: tp }).carryOut();
  return Object.assign(c, edit);
}
function stepShot(kind) {
  // drive the live game with fed presses, deterministically, then freeze the picture
  const g = () => run.game;
  if (kind === "tale") {   // slice 5.0: a tale page in real play. #tale=a,b,c: only these tales can show; the shot stops on the first one's page
    const list = String(params.get("tale") || "freeze").split(",");
    TALES.enabled = true; TALES.onlyUnseen(list);
    const r = tourRuns({ runs: 6, stopAt: list[0] });
    window.__TALESHOT__ = { stopped: r.stopped, page: TALES.page ? { id: TALES.page.id, also: TALES.page.also.map((a) => a.id) } : null };
    for (let j = 0; j < 40; j++) render(); return;
  }
  if (kind === "title") { titleOn = true; for (let j = 0; j < 150; j++) render(); return; }
  if (kind === "chain" || kind === "loom" || kind === "second") {   // slice 5.2 README frames: a chain forced at the room's start by the TEST OPTIONS (#force=nag | mirror | ...; the README says so). #then=Digit2,... presses after it opens.
    run = newRun(+(params.get("seed") || 1), null, Math.max(1, Math.min(3, +(params.get("room") || 1))), demoCarry({}));
    const press = (k) => { input.feed({ type: "keydown", code: k }); logic(); input.feed({ type: "keyup", code: k }); for (let j = 0; j < 20; j++) logic(); };
    for (let j = 0; j < 34; j++) logic();
    for (const k of String(params.get("then") || "").split(",").filter(Boolean)) press(k);
    if (kind === "loom") {   // throw once on the knot, once off it, then stop mid-flight on the last throw
      const hud = () => g().hud(), aim = (hit) => { for (let j = 0; j < 400; j++) { const L = hud().loom; if (!L) return; const kn = L.knots[L.i]; if ((Math.abs(L.x - kn.c) <= kn.w / 2 * 0.6) === hit && (hit || Math.abs(L.x - kn.c) > kn.w)) break; logic(); } press("Space"); };
      aim(true); aim(false); for (let j = 0; j < 37; j++) logic();
    }
    if (kind === "second") for (let j = 0; j < 50; j++) logic();
    window.__CHAINSHOT__ = { screen: g().hud().screen ? { trigger: g().hud().screen.trigger, cards: g().hud().screen.cards.map((c) => c.id) } : null, loom: !!g().hud().loom };
    for (let j = 0; j < 60; j++) render(); return;
  }
  if (kind === "room") {   // slice 5.1 README frames: room N at a set dial (a SHOT SET-UP carry with dread = #dread, labelled in the README), then a frozen turn with plans on the board.
    // lean=low takes the lightest card on every pick, lean=high the darkest; the rules still clamp the dial to the room's floor / ceiling.
    const rm = Math.max(1, Math.min(3, Math.floor(+(params.get("room") || 1)))), dv = Math.max(0, Math.min(10, +(params.get("dread") || 0))), high = (params.get("lean") || (dv >= 5 ? "high" : "low")) === "high";
    run = newRun(+(params.get("seed") || 1), null, rm, demoCarry({ dread: dv }));
    const press = (k) => { input.feed({ type: "keydown", code: k }); logic(); input.feed({ type: "keyup", code: k }); for (let j = 0; j < 20; j++) logic(); };
    const sc = () => g().hud().screen, isPick = () => g().screens.busy() && sc() && sc().kind === "cards";
    const leanKey = () => { const cs = sc().cards; let bi = 0; cs.forEach((c, i) => { const a = CARD_DREAD[c.id] || 0, b = CARD_DREAD[cs[bi].id] || 0; if (high ? a > b : a < b) bi = i; }); return "Digit" + (bi + 1); };
    for (let j = 0; j < 30; j++) logic();
    for (let n = 0; n < 6 && isPick(); n++) press(leanKey());
    input.feed({ type: "keydown", code: "ArrowRight" }); input.feed({ type: "keydown", code: "ArrowDown" });
    let i = 0; while (g().board.mode() !== "turn" && i++ < 3000) logic();
    input.feed({ type: "keyup", code: "ArrowRight" }); input.feed({ type: "keyup", code: "ArrowDown" });
    for (let j = 0; j < 30; j++) logic();
    const want = +(params.get("turns") || 3); let seen = 0;
    for (let n = 0; n < 80 && !g().outcome(); n++) {
      if (params.has("pick") && isPick()) break;   // #pick: stop on the first 3-card pick in the room (the card words / names / drops by tier)
      if (!g().screens.busy() && g().board.mode() === "turn") { if (!params.has("pick") && seen >= want && g().intents.intents().some((p) => p.tiles && p.tiles.length)) break; seen++; }
      press(isPick() ? leanKey() : g().screens.busy() ? "Digit1" : nextKey(g()));
    }
    for (let j = 0; j < 40; j++) logic();
    window.__ROOMSHOT__ = { room: rm, dread: g().hud().dread, tier: g().hud().dreadTier, floor: g().hud().dreadFloor, ceil: g().hud().dreadCeil, turn: g().board.turn(), outcome: g().outcome() };
    for (let j = 0; j < 70; j++) render(); return;
  }
  if (kind === "break" || kind === "summary" || kind === "cleared") {   // real play: seed by seed until room 1 is cleared, then the door (and, for the summary, the whole run)
    for (let sd = 1; sd <= 12; sd++) {
      seedNext = sd; run = newRun(sd);
      if (playRoomOut() !== "won") continue;
      if (kind === "cleared") break;
      throughDoor();
      if (kind === "break") break;
      for (let rm = 2; rm <= NUMBERS.rooms; rm++) { const o = playRoomOut(); if (o !== "won" || rm === NUMBERS.rooms) break; throughDoor(); }
      break;
    }
    if (kind === "break") for (let j = 0; j < 60; j++) logic();
    for (let j = 0; j < 90; j++) render(); return;
  }
  if (kind === "combo" || kind === "web") {   // shot set-up: chains pre-pulled through a carry (the README says so); the game itself is untouched
    const ed = kind === "combo" ? { ready: { shadow: 3, streak: 4 }, chains: { shadow: 3, credit: 1, streak: 4, held: 0 }, pulls: { shadow: 3, credit: 1, streak: 4, held: 0 } }
                                : { ready: { streak: 3 }, chains: { shadow: 2, credit: 1, streak: 3, held: 0 }, pulls: { shadow: 2, credit: 1, streak: 3, held: 0 }, shadow: 3, debt: 2, echo: true };
    run = newRun(1, null, 1, demoCarry(ed));
    if (kind === "web") { for (let j = 0; j < 10; j++) logic(); input.feed({ type: "keydown", code: "KeyM" }); logic(); input.feed({ type: "keyup", code: "KeyM" }); for (let j = 0; j < 60; j++) logic(); for (let j = 0; j < 80; j++) render(); return; }
    input.feed({ type: "keydown", code: "ArrowRight" }); input.feed({ type: "keydown", code: "ArrowDown" });
    let i = 0; while (g().board.mode() !== "turn" && i++ < 3000) logic();
    input.feed({ type: "keyup", code: "ArrowRight" }); input.feed({ type: "keyup", code: "ArrowDown" });
    for (let j = 0; j < 150; j++) logic();
    for (let j = 0; j < 90; j++) render(); return;
  }
  if (kind === "strike") {   // README frame: walk into the freeze, take the first pick, then step in until a strike card (Cleave / Skewer) opens
    const press = (k) => { input.feed({ type: "keydown", code: k }); logic(); input.feed({ type: "keyup", code: k }); for (let j = 0; j < 20; j++) logic(); };
    input.feed({ type: "keydown", code: "ArrowRight" }); input.feed({ type: "keydown", code: "ArrowDown" });
    let i = 0; while (g().board.mode() !== "turn" && i++ < 3000) logic();
    input.feed({ type: "keyup", code: "ArrowRight" }); input.feed({ type: "keyup", code: "ArrowDown" });
    for (let j = 0; j < 30; j++) logic();
    const sc = () => g().hud().screen, isStrike = () => g().screens.busy() && sc() && sc().kind === "strike";
    for (let n = 0; n < 80 && !g().outcome() && !isStrike(); n++) press(g().screens.busy() ? "Digit1" : nextKey(g()));
    for (let j = 0; j < 70; j++) render(); return;
  }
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

// ------------------------------------------------------------------ slice 5.0: the TALES TOUR (test + shot player). It plays whole runs through REAL window key events
// (so every press goes through the tale page's key capture and the real Input), counting only game ticks that really ran, so the same player makes the same
// presses with tales on or off. Card choices lean toward the mechanics (hold the knife, the red apron, credit, the hoard, combos) so the run meets them all.
const TOUR_PREFER = ["hoard", "reckless", "thick-apron", "take-gems", "whetstone", "deep-breath", "cleaver-oil", "run", "push-on", "mend"];
function tourCard(g) {
  const h = g.hud(), sc = h.screen;
  if (!sc || sc.kind !== "cards") return demoCard(g);
  const ids = sc.cards.map((c) => c.id), at = (id) => ids.indexOf(id), pick = (id) => "Digit" + (at(id) + 1);
  const combo = ids.findIndex((id) => PICKS[id] && PICKS[id].pool === "combo"); if (combo >= 0) return "Digit" + (combo + 1);
  const pulls = (t) => ((h.chains || []).find((c) => c.id === t) || {}).pulls || 0;
  if (h.hp <= 3) { for (const id of ["mend", "salve", "eat-raw", "hang-it", "bolt", "lantern", "hide", "feed"]) if (at(id) >= 0) return pick(id); }
  if (at("hold-knife") >= 0 && pulls("held") < 3 && h.hp >= 4 && (sc.stake || 0) < 1) return pick("hold-knife");
  for (const id of TOUR_PREFER) {
    if (at(id) < 0) continue;
    if (id === "reckless" && (h.hp <= 3 || pulls("streak") >= 3)) continue;
    if (id === "thick-apron" && h.debt > 0) continue;
    return pick(id);
  }
  return demoCard(g);
}
function tourMakeKeys() {
  const shown = [];
  const fire = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  const clearTale = (how) => { let n = 0; while (TALES.page && n++ < 4) { const pg = TALES.page; shown.push({ id: pg.id, also: pg.also.map((a) => a.id), sig: pg.sig, alsoSig: pg.also.map((a) => a.sig), tick: gameTicks, room: run.room, seed: run.seed });
    const k = how === "esc" ? "Escape" : "Space"; const before = input.down ? null : null; fire("keydown", k); fire("keyup", k); void before; } };
  const advance = (n, how) => { const target = gameTicks + n; let guard = 0; while (gameTicks < target && guard++ < n * 4 + 50) { if (TALES.page) clearTale(how); else logic(); } };
  const press = (k, how) => { clearTale(how); fire("keydown", k); advance(1, how); fire("keyup", k); advance(20, how); };
  return { shown, fire, clearTale, advance, press };
}
function tourRoom(K, how, stopAt) {
  const g = () => run.game; let qTried = false;
  K.advance(5, how);
  for (let n = 0; n < 900 && !g().outcome(); n++) {
    if (stopAt && TALES.page && TALES.page.id === stopAt) return "stopped";
    if (g().board.mode() === "free" && !g().screens.busy()) { const ks = demoFree(g()); K.clearTale(how); for (const k of ks) K.fire("keydown", k); K.advance(10, how); for (const k of ks) K.fire("keyup", k); continue; }
    if (!qTried && !g().screens.busy() && g().board.mode() === "turn" && !g().realBoard.creaturesAdjacent().length) { qTried = true; K.press("KeyQ", how); continue; }   // once a room: Q with nothing beside him (melee only)
    K.press(g().screens.busy() ? (g().hud().screen && g().hud().screen.kind === "cards" ? tourCard(g()) : demoCard(g())) : demoKey(g()), how);
  }
  if (stopAt && TALES.page && TALES.page.id === stopAt) return "stopped";
  K.advance(110, how);
  return g().outcome();
}
const endHash = (game) => { const s = game.board.hash() + "|" + game.intents.hash() + "|" + JSON.stringify(game.deck.toJSON()) + "|" + JSON.stringify(game.hud()); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); };
function tourRuns(opt) {
  const K = tourMakeKeys(), rooms = [], how = opt.how || "key";
  titleOn = false;
  for (let i = 0; i < opt.runs; i++) {
    const seed = (opt.seed0 || 1) + i; seedNext = seed; run = newRun(seed);
    for (let rm = 1; rm <= NUMBERS.rooms; rm++) {
      const o = tourRoom(K, how, opt.stopAt);
      if (o === "stopped") return { K, rooms, stopped: true };
      const g = run.game, hud = g.hud();
      rooms.push({ seed, room: rm, outcome: g.outcome(), turns: g.board.turn(), hp: hud.hp, hash: endHash(g), tape: run.code ? run.code.length : 0, picks: hud.count.picks });
      if (g.outcome() !== "won" || rm === NUMBERS.rooms) break;
      K.clearTale(how); K.fire("keydown", "Enter"); K.advance(1, how); K.fire("keyup", "Enter"); K.advance(40, how);
      if (run.room !== rm + 1) break;
    }
    if (opt.untilAll && TALES.state().count >= REGISTRY.length) break;
  }
  return { K, rooms, stopped: false };
}
if (TALETEST) {
  artReady.then(() => {
    const out = { errors: 0 };
    try {
      const runs = Math.max(1, Math.floor(+params.get("runs") || 20)), how = params.get("esc") ? "esc" : "key";
      const r = tourRuns({ runs, seed0: Math.max(1, Math.floor(+params.get("seed") || 1)), untilAll: !params.has("all"), how });
      out.enabled = TALES.active() || TALES.isOff(); out.on = TALES.enabled; out.state = TALES.state(); out.rooms = r.rooms;
      out.shown = r.K.shown; out.pages = r.K.shown.length;
      out.backend = SAVE.backend(); out.web = WEB.summary(); out.signals = WEB.n;
    } catch (e) { noteError("talestest", e); }
    out.errors = errors.length; out.errorList = errors.slice(0, 3);
    for (let j = 0; j < 4; j++) render();
    document.title = "TALES " + JSON.stringify(out);
  });
} else if (SHOT) {
  artReady.then(() => {   // wait for the painted card art to decode so the frozen picture shows it
    stepShot(SHOT);
    document.title = "SHOT " + SHOT + " " + JSON.stringify({ mode: run.game.board.mode(), busy: run.game.screens.busy(), errors: errors.length, errorList: errors.slice(0, 2) });
  });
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
    out.clipped = []; out.chipBad = []; out.chipless = [];
    for (const n of [3, 4, 5]) for (const sk of [0, 1, 2]) for (const id of Object.keys(PICKS)) {
      const sc = createScreens({ width: 1280, height: 720, art: iconArt }); sc.style({ font: FONT, frame: cardFrame });
      const c = PICKS[id], card = { id, name: c.name + (c.pool === "combo" ? (sk === 2 ? " x4" : " x3") : sk ? " +" + sk : ""), family: "stance", tags: c.tag ? [c.tag] : [], art: "pick:" + id, text: c.text(sk, { gems: 4, purse: 0, debt: 3, combo: sk === 2 ? 4 : 3, d: { xp: 6, hp: 2, gems: 3, owed: 5, loan: "gems", have: 0 } }) + (c.price ? " Price " + c.price + ": ON CREDIT." : "") };
      if (n === 3) {
        const ch = chipsFor(card);
        if (!ch) out.chipless.push(id);
        else { for (const [ic, lab, num] of ch.g.concat(ch.c)) if (num !== null && !new RegExp("(^|[^0-9])" + num + "([^0-9]|$)").test(card.text)) out.chipBad.push(sk + "/" + id + "/" + ic + lab); if (!(ch.g.length + ch.c.length)) out.chipBad.push(id + "/empty"); }
        for (const t of threadsFor(card)) if (!THREAD_LABEL[t] || !THREAD_COL[t]) out.chipBad.push(id + "/thread " + t);
      }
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
        out.newSeed = run.seed; out.newMode = g.board.mode(); out.errors = errors.length; out.room = run.room;
        // slice 4: room 1 won -> Enter went through the door: the WAVE BREAK pick is open in room 2. Take a card (real key), then play into room 2.
        if (run.room === 2 && !out.breakTaken) {
          const sc2 = g.hud().screen;
          if (sc2 && sc2.trigger === "break") { out.breakSeen = true; out.breakCards = sc2.cards.map((c) => c.id); out.carryHp = g.hud().hp; out.carryLevel = g.hud().level; key("keydown", "Digit1"); setTimeout(() => key("keyup", "Digit1"), 40); out.breakTaken = true; setTimeout(tick, 200); return; }
        }
        if (run.room === 2 && out.breakTaken && !out.room2Turns) {
          if (g.board.turn() < 1 && !g.outcome()) { let k = g.screens.busy() ? "Digit1" : g.board.mode() === "free" ? "ArrowRight" : nextKey(g); key("keydown", k); setTimeout(() => key("keyup", k), 60); setTimeout(tick, 150); return; }
          out.room2Turns = g.board.turn(); out.room2Mode = g.board.mode();
        }
        out.errors = errors.length;
        document.title = "LIVE " + JSON.stringify(out); return;
      } else if (run.replaying) { /* the replay plays itself */
      } else if (mode === "free" && !g.screens.busy()) {
        const ks = demoFree(g); if (!out.phases.includes("free")) out.phases.push("free");
        for (const k of ks) key("keydown", k); setTimeout(() => { for (const k of ks) key("keyup", k); }, 120);
      }
      else {
        if (!out.phases.includes("turn") && mode === "turn") out.phases.push("turn");
        const sc = g.hud().screen;
        if (sc && sc.kind === "web") out.web = true;
        let k = demoKey(g);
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
