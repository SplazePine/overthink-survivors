// Overthink Survivors slice 4.1 / 5.0: the AUDIO GLUE (game-side; NOT a book block). It only WATCHES the game (hud, board state, Screens events, log lines) and plays sounds.
// SLICE 5.1: (1) G.dread = the game's DREAD DIAL / 10 (hud.dread, moved only by choices) instead of the 4.1 hud heuristic (kept as a fallback for a hud without a dial);
// (2) in rooms the ROOM SONGS (room-songs.js, one song per room in four dread layers) replace the waltz, steered every frame: free walk = open, frozen turn or a card screen = low-passed, urgent = the shadow
// 2 steps away or closer / breath 1 or less; the dial adds detune, drag and dropped notes. The title keeps the clean music box and the wave break the slow sad one (synth.js).
// Slice 5.0: the FANFARE is no longer called directly. It LISTENS to the decision signal (decision-web.js -> Event system block 13, events.on("decision")): a "resolved" decision's weight (T1-T5) picks the fanfare.
// It never writes the game, never feeds the game a random number, and the game never reads it: gameplay and Replay are unchanged (the bot checks run through this glue in tests/audio.mjs and match).
//   * block 9 (src/lib/audio-system.js, frozen): plays the Soundspell kit (audio-kit.js) = the effects. Needs no browser to build and render.
//   * my synth (synth.js): fanfares T1-T5, the music box with live dread detune, stings, the hurt grunt and the gasp.
//   * NO narrator, NO TTS, NO API calls, NO ElevenLabs. Audio starts only after the first key press or click (unlock()).
// SLICE 5.2: THE REACTION SLOT (Splaze t402u, approved t402s1546). The decision signal tags each resolved pick good / bad (seeds.js reactionOf) with its weight and
// dread tier; on about 1 pick in 3 (always on T4 / T5) one short spoken line plays: a good line or a bad line, or at Spoiled / Dread a warped dread line. Never the same
// voice twice in a row, never over a tale card or over another line. Recorded clips (Eve, Ara, Rex; made by another worker with Grok voices) come in through
// reaction-lines.js (generated; easy to swap). They have their own VOICES volume. They are the only recordings in the game.
import { createAudio } from "./lib/audio-system.js";
import { KIT } from "./audio-kit.js";
import { createSynth } from "./synth.js";
import { createRoomSongs } from "./room-songs.js";
import { REACTION_LINES } from "./reaction-lines.js";

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const STORE_KEY = "overthink-survivors-audio-v1";
export const SOUR_AT = 0.6;    // 5.1: dread (dial / 10) at or above this (Spoiled): T3 and T5 play their soured arrangement

export function createAudioGlue(o = {}) {
  const { PICKS = {}, NUMBERS = { tileSize: 4, rooms: 3, shadowStart: 6 }, pop = null, events = null } = o;
  const store = o.storage !== undefined ? o.storage : (typeof localStorage !== "undefined" ? (() => { try { return localStorage; } catch (e) { return null; } })() : null);
  const AC = o.AudioContext !== undefined ? o.AudioContext : (typeof AudioContext !== "undefined" ? AudioContext : (typeof webkitAudioContext !== "undefined" ? webkitAudioContext : null));
  const G = { settings: { music: 0.6, sfx: 0.85, voice: 0.8, muted: false }, events: [], counts: {}, dread: 0, tick: 0, T: 0, unlocked: false, ctx: null, world: null, synth: null, songs: null, nodes: null, cueName: null, listeners: [],
    mode: { mode: "free", urgent: false, dread: 0 }, modeKey: null };
  try { const s = store && JSON.parse(store.getItem(STORE_KEY) || "null"); if (s) { if (typeof s.music === "number") G.settings.music = clamp01(s.music); if (typeof s.sfx === "number") G.settings.sfx = clamp01(s.sfx); if (typeof s.voice === "number") G.settings.voice = clamp01(s.voice); G.settings.muted = !!s.muted; } } catch (e) { /* no storage: defaults */ }
  const saveSettings = () => { try { store && store.setItem(STORE_KEY, JSON.stringify(G.settings)); } catch (e) { /* ignore */ } };
  const applyGains = () => {
    const n = G.nodes; if (!n) return; const t = G.ctx.currentTime;
    n.master.gain.setTargetAtTime(G.settings.muted ? 0 : 1, t, 0.02); n.music.gain.setTargetAtTime(G.settings.music * 0.6, t, 0.03); n.sfx.gain.setTargetAtTime(G.settings.sfx, t, 0.03); if (n.voice) n.voice.gain.setTargetAtTime(G.settings.voice, t, 0.03);
  };
  G.setMusic = (v) => { G.settings.music = clamp01(v); saveSettings(); applyGains(); };
  G.setSfx = (v) => { G.settings.sfx = clamp01(v); saveSettings(); applyGains(); };
  G.setVoice = (v) => { G.settings.voice = clamp01(v); saveSettings(); applyGains(); };
  G.toggleMute = () => { G.settings.muted = !G.settings.muted; saveSettings(); applyGains(); log("ui", G.settings.muted ? "mute-on" : "mute-off"); return G.settings.muted; };

  // ---- the play-event log (the test reads this: every sound the game asks for, audible or not)
  function log(kind, name, extra) {
    const e = Object.assign({ n: G.events.length, tick: G.tick, kind, name, audible: !!G.world && !G.settings.muted }, extra || {});
    if (G.events.length < 8000) G.events.push(e);
    const k = kind + ":" + name; G.counts[k] = (G.counts[k] || 0) + 1; return e;
  }
  // ---- engines come up on the first key press or click
  // A browser only lets audio start from a real (trusted) key press or click, so an untrusted (script-made) event is not a gesture: the engines wait for a real one.
  // (tests set G.allowUntrusted = true, with Chrome's autoplay flag, to bring the real engines up under a scripted player.)
  G.allowUntrusted = false;
  G.unlock = (ev) => {
    if (G.unlocked) return true;
    if (ev && ev.isTrusted === false && !G.allowUntrusted) { if (!G.skipLogged) { G.skipLogged = true; log("ui", "unlock-waits-for-a-real-gesture"); } return false; }
    G.unlocked = true;
    if (!AC) return false;
    try {
      const ctx = new AC({ latencyHint: "interactive" }); G.ctx = ctx;
      const master = ctx.createGain(), comp = ctx.createDynamicsCompressor(), music = ctx.createGain(), sfx = ctx.createGain();
      comp.threshold.value = -10; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
      const voice = ctx.createGain(); voice.connect(master);
      music.connect(master); sfx.connect(master); master.connect(comp); comp.connect(ctx.destination);
      const an = ctx.createAnalyser(); an.fftSize = 512; comp.connect(an); G.analyser = an; G.buf = new Float32Array(an.fftSize);
      G.nodes = { master, music, sfx, voice }; applyGains(); loadLines();
      G.world = createAudio(KIT, { rate: 24000, ac: () => ctx, out: sfx });
      G.world.unlock(ctx);
      G.synth = createSynth(ctx, sfx, music, 4141);
      G.songs = createRoomSongs(ctx, music);
      applyCue();
      log("ui", "unlock", { rate: 24000, errors: G.world.errors.length });
    } catch (e) { log("ui", "audio-failed", { message: String(e && e.message || e) }); G.world = null; G.synth = null; }
    return true;
  };
  // ---- the three ways a sound plays
  function sfx(name, vol, delay, pan) {
    log("sfx", name, { vol: vol == null ? 1 : vol }); if (!G.world || G.settings.muted) return;
    const opt = { vol: vol == null ? 1 : vol }; if (delay) opt.when = G.world.time + delay; if (pan) opt.pan = pan;
    G.world.play(name, opt);
  }
  function vox(name, vol, delay) { log("vox", name, { vol: vol == null ? 1 : vol }); if (G.synth && !G.settings.muted) G.synth.vox(name, vol, G.ctx.currentTime + 0.01 + (delay || 0)); }
  const DUCK = { 3: [0.5, 1.3], 4: [0.45, 1.7], 5: [0.3, 2.8] };
  const SONG_DUCK = { 2: [0.7, 0.8], 3: [0.42, 1.3], 4: [0.36, 1.7], 5: [0.24, 2.8] };   // 5.2.1: the room songs sit lower under the fanfares (T2 now ducks them a little too)
  // the FANFARE: tier 1-5 = decision weight. dread sours T3/T5 (and leans T1/T2/T4 flat); the host paints the matching visual pop.
  let lastT1 = -9;
  function fan(tier, why) {
    if (tier === 1) { if (G.T - lastT1 < 0.2) return; lastT1 = G.T; }        // one micro-fanfare per decision (a strike also ends the turn)
    const soured = (tier === 3 || tier === 5) && G.dread >= SOUR_AT;
    log("fanfare", "T" + tier, { why, dread: +G.dread.toFixed(2), soured });
    if (G.synth && !G.settings.muted) { G.synth.fanfare(tier, G.dread); if (DUCK[tier]) { G.synth.duck(DUCK[tier][0], DUCK[tier][1]); }
      if (G.songs) { const d = SONG_DUCK[tier]; if (d) G.songs.duck(d[0], d[1]); } }
    if (pop) pop({ tier, why, dread: G.dread, soured });
  }
  // 5.1: room cues play on the fast music box; title / sad stay on the synth's music box
  const FAST = { room1: 1, room2: 1, room3: 1 };
  function applyCue() {
    if (!G.synth) return;
    if (FAST[G.cueName]) { if (G.synth.music.on || G.synth.music.want) G.synth.stopMusic(0.3); if (G.songs) G.songs.start(+G.cueName.slice(4)); }
    else {
      if (G.songs) { G.songs.stop(0.4); if (G.cueName === "title") G.songs.preload(1); else if (G.cueName === "sad") G.songs.preload(G.roomNow || 2); }   // 5.2.1: decode the next room's four layers while the title / wave break plays
      if (G.cueName) G.synth.setCue(G.cueName);
    }
  }
  function music(name) { if (G.cueName === name) return; G.cueName = name; log("music", name, { dread: +G.dread.toFixed(2), fast: !!FAST[name] }); applyCue(); }
  G.fastCue = () => !!FAST[G.cueName];
  G.sfx = sfx; G.vox = vox; G.fan = fan; G.music = music;

  // ---- dread 0..1 from the hud: the room, how close the shadow is, how hurt the Butcher is, the debt
  G.dreadOf = (hud) => {
    const rooms = Math.max(2, hud.rooms || NUMBERS.rooms || 3), room = Math.max(1, hud.room || 1);
    const start = Math.max(2, hud.shadowStart || NUMBERS.shadowStart || 6), close = clamp01((start - hud.shadow) / (start - 1));
    return clamp01(0.12 + (room - 1) / (rooms - 1) * 0.55 + 0.14 * Math.pow(close, 1.5) + 0.1 * (1 - hud.hp / Math.max(1, hud.maxHp)) + (hud.debt > 0 ? 0.04 : 0));
  };

  // ---- watching one game
  let P = null, chain = [];
  const reset = () => { P = null; };
  G.newRoom = (room) => { reset(); G.roomNow = room; G.dread = 0; music(room > 1 ? "sad" : "room1"); if (room > 1) sfx("door", 1); };   // room 1 starts on its waltz; a later room starts on the sad wave-break waltz (its pick starts the room's waltz)
  G.title = () => { G.dread = 0; music("title"); };
  G.attach = (game) => {
    const s = game.screens; if (!s || !s.on) return;
    s.on("open", (e) => { if (e.kind === "cards" || e.kind === "choice") { sfx("deal", 0.9); sfx("flip", 0.8, 0.26); } });
    s.on("deny", () => sfx("locked", 1));
    s.on("pick", (e) => {
      if (e.target != null) { sfx("stamp", 0.5); return; }                       // a strike card: the micro choice (its T1 fanfare comes from the decision signal; the blow's own sound plays when it lands)
      if (e.card === "hold-knife") { sfx("sheath", 1); return; }
      sfx("stamp", 1);
    });
  };
  // ---- slice 5.2: THE REACTION SLOT
  G.lines = REACTION_LINES.slice(); G.buffers = {}; G.react = { n: 0, lastVoice: null, busyUntil: 0, pending: null, played: [], skipped: {} };
  function loadLines() {
    if (!G.ctx || typeof fetch === "undefined") return;
    for (const L of G.lines) fetch(L.src).then((r) => r.arrayBuffer()).then((ab) => G.ctx.decodeAudioData(ab)).then((b) => { G.buffers[L.id] = b; }).catch(() => { G.react.skipped["load:" + L.id] = 1; });
  }
  let rs = 0x5eed52 >>> 0; const rrand = () => { rs = (rs + 0x6d2b79f5) | 0; let t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  G.reactEvery = 2;   // 5.2 (t406u, the parody wants more): about 1 small pick in 2; T3+ always (still never over a tale, never over another line, never the same voice twice)
  function wantReaction(d) {
    if (d.phase !== "resolved" || !d.reaction || !G.lines.length) return;
    if (!["pick", "combo", "loom"].includes(d.kind)) return;
    G.react.n++;
    const always = (d.weight || 0) >= 3, roll = rrand();
    if (!always && roll >= 1 / G.reactEvery) return;
    G.react.pending = { reaction: d.reaction, tier: d.tier || 0, weight: d.weight || 0, id: d.id, taken: (d.taken || [])[0] || null };
  }
  function playPending(taleOpen) {
    const p = G.react.pending; if (!p) return; G.react.pending = null;
    if (taleOpen) { log("voice-skip", "tale-open", { reaction: p.reaction }); return; }
    if (G.T < G.react.busyUntil) { log("voice-skip", "line-playing", { reaction: p.reaction }); return; }
    const dread = p.tier >= 2;
    let pool = G.lines.filter((L) => (dread ? L.group === "dread" && L.tone === p.reaction : L.group === p.reaction));
    if (!pool.length) pool = G.lines.filter((L) => L.group === p.reaction);
    const fresh = pool.filter((L) => L.voice !== G.react.lastVoice); if (fresh.length) pool = fresh;
    if (!pool.length) return;
    const L = pool[Math.floor(rrand() * pool.length)];
    G.react.lastVoice = L.voice; G.react.busyUntil = G.T + (L.dur || 1.2) + 0.25;
    G.react.played.push({ id: L.id, voice: L.voice, group: L.group, tone: L.tone, reaction: p.reaction, tier: p.tier, weight: p.weight, taken: p.taken, tick: G.tick });
    if (G.react.played.length > 400) G.react.played.shift();
    log("voice", L.id, { voice: L.voice, group: L.group, reaction: p.reaction, tier: p.tier, weight: p.weight, text: L.text, warped: !!L.warped });
    const b = G.buffers[L.id];
    if (b && G.ctx && G.nodes && !G.settings.muted) { const src = G.ctx.createBufferSource(); src.buffer = b; src.connect(G.nodes.voice); src.start(G.ctx.currentTime + 0.12); if (G.synth && G.synth.duck) G.synth.duck(0.55, (L.dur || 1) + 0.2); if (G.songs) G.songs.duck(0.38, (L.dur || 1) + 0.25); }
  }
  G.taleOpen = o.taleOpen || (() => false);
  if (events) events.on("decision", wantReaction);
  // slice 5.0: the fanfare ladder listens to the decision signal (resolved decisions only; weight = tier). The break's bargain also starts the room's waltz.
  if (events) events.on("decision", (d) => {
    if (d.phase !== "resolved" || !d.weight) return;
    if (d.kind === "turn" && d.quiet) return;   // a turn press that opened a card screen / woke the world: that moment has its own sound
    fan(d.weight, d.why);
    if ((d.trigger === "break" || (d.trigger === "second" && G.cueName === "sad")) && (d.kind === "pick" || d.kind === "combo")) music("room" + (G.roomNow || 1));   // 5.2: a bargain taken through the Second Guess starts it too
  });
  G.observe = (g, hud) => {
    G.tick++; G.T += 1 / 60;
    playPending(!!G.taleOpen());   // 5.2: a reaction waits one tick, so a tale card that opens on the same decision silences it
    const target = typeof hud.dread === "number" ? clamp01(hud.dread / 10) : G.dreadOf(hud); G.dread = P ? G.dread + (target - G.dread) * 0.05 : target;
    // 5.1: steer the fast music box (watch only): frozen = a frozen turn or a card screen open; urgent = the shadow 2 steps away or closer, or breath 1 or less
    { const frozen = g.board.mode() === "turn" || !!(hud.screen && hud.screen.kind), urgent = !g.outcome() && ((hud.shadow >= 0 && hud.shadow <= 2) || (typeof hud.breath === "number" && hud.breath <= 1 && g.board.mode() === "turn"));
      G.mode = { mode: frozen ? "frozen" : "free", urgent, dread: +(G.dread * 10).toFixed(2) };
      const key = G.mode.mode + (urgent ? "+urgent" : ""); if (key !== G.modeKey) { G.modeKey = key; log("mode", key, { dial: +(G.dread * 10).toFixed(2), cue: G.cueName }); } }
    const mode = g.board.mode(), st = g.board.state(), ts = NUMBERS.tileSize || 4, hx = st.hero.x / ts, hy = st.hero.y / ts;
    const cur = { hp: hud.hp, level: hud.level, purse: hud.purse, xp: hud.xp, shadow: hud.shadow, mode, turns: hud.count ? hud.count.turns : 0, screen: hud.screen ? { kind: hud.screen.kind, trigger: hud.screen.trigger } : null,
      hx, hy, htx: st.hero.tx, hty: st.hero.ty, logKeys: hud.log.map((l) => l.turn + "|" + l.text), cr: {} };
    for (const c of st.creatures) cur.cr[c.id] = { x: c.x / ts, y: c.y / ts, tx: c.tx, ty: c.ty };
    if (!P) { P = Object.assign({}, cur, { acc: { hero: 0 }, cool: { squeak: -9, slither: -9, breath: -9, step: -9 }, turnSq: 0, breathAt: -9, outcome: null, wasShadow1: hud.shadow <= 1 }); G.dread = target; music(G.cueName || "room1"); return; }
    const T = G.T, cool = P.cool;
    // ---- log lines (new ones only): strikes, creature attacks, kills, combos
    const fresh = cur.logKeys.filter((k) => !P.logKeys.includes(k));
    for (const k of fresh) {
      const text = k.slice(k.indexOf("|") + 1);
      let m;
      if ((m = /^(.+?) hits the (.+?) for (\d+)/.exec(text))) {
        const who = m[1], tgt = m[2], skewer = who === "Skewer", cleave = who === "Cleave", mouse = /^Mouse/.test(tgt);
        sfx("whoosh", skewer ? 0.5 : 0.9); sfx(skewer ? "skewer" : "cleave", cleave ? 1 : skewer ? 0.95 : 1, 0.08); if (!cleave && !skewer) sfx("cleave", 0.8, 0.14);
        if (mouse) sfx("squeak", 0.8, 0.1);
      } else if ((m = /^(.+?)'s (.+?) hits you for (\d+)/.exec(text))) {
        const label = m[2];
        if (/lash/.test(label)) sfx("lash", 1); else if (/coil/.test(label)) sfx("coil", 1); else sfx("nibble", 1);
      } else if (/^You slip the /.test(text)) sfx("dodge", 0.9);
      else if ((m = /^The (.+?) is done\./.exec(text))) { if (/^Sausage/.test(m[1])) sfx("splat", 1, 0.06); else sfx("mousepop", 1, 0.06); }
      else if (/joins your next pick\./.test(text)) sfx("combosting", 1, 0.05);
      else if (/^You pick /.test(text) || /^You hold the knife/.test(text)) { /* the Screens "pick" event already played the stamp and the fanfare */ }
    }
    // ---- the Butcher: footsteps, a hit taken (grunt), the low gasp
    if (mode === "free") { P.acc.hero += Math.hypot(hx - P.hx, hy - P.hy); if (P.acc.hero >= 0.62) { P.acc.hero = 0; sfx("step", 0.85 + 0.15 * ((G.tick >> 3) & 1)); } }
    else if (cur.htx !== P.htx || cur.hty !== P.hty) sfx("step", 0.9);
    if (cur.hp < P.hp) { vox("hurt", 1, 0.03); if (cur.hp > 0 && cur.hp <= 2 && (G.dread > 0.4 || cur.hp === 1)) vox("gasp", 0.9, 0.5); }
    if (hud.screen && hud.screen.trigger === "gasp" && !(P.screen && P.screen.trigger === "gasp")) vox("gasp", 1, 0.05);
    // ---- creatures: mice squeak, the Sausage Link slithers (nearer = louder, panned to its side)
    for (const id in cur.cr) {
      const c = cur.cr[id], p = P.cr[id]; if (!p) continue;
      const moved = Math.hypot(c.x - p.x, c.y - p.y), dist = Math.hypot(c.x - hx, c.y - hy), vol = 0.25 + 0.75 * clamp01(1 - dist / 9), pan = Math.max(-0.8, Math.min(0.8, (c.x - hx) / 10));
      const sausage = /^Sausage/.test(id);
      P.acc[id] = (P.acc[id] || 0) + moved;
      if (mode === "turn") {
        if ((c.tx !== p.tx || c.ty !== p.ty)) { if (sausage) { if (T - cool.slither > 0.2) { cool.slither = T; sfx("slither", vol, 0, pan); } } else if (T - cool.squeak > 0.25 && (P.turnSq++ % 3) !== 2) { cool.squeak = T; sfx("squeak", vol, 0, pan); } }
      } else {
        if (sausage && P.acc[id] >= 0.7 && T - cool.slither > 0.45) { P.acc[id] = 0; cool.slither = T; sfx("slither", vol, 0, pan); }
        else if (!sausage && P.acc[id] >= 1.5 && T - cool.squeak > 1.6 && dist < 11) { P.acc[id] = 0; cool.squeak = T; sfx("squeak", vol * 0.8, 0, pan); }
      }
    }
    // ---- the shadow: a creeping step each time it closes in; its breath right behind you at 1 step
    if (cur.shadow < P.shadow) { const close = clamp01((6 - cur.shadow) / 5); sfx("shadowstep", 0.45 + 0.55 * close); }
    if (cur.shadow <= 1 && cur.shadow >= 0 && !g.outcome()) { if (!P.wasShadow1 || T - cool.breath > 2.4) { cool.breath = T; sfx("shadowbreath", 1, 0, (G.tick >> 6) & 1 ? 0.25 : -0.25); } }
    P.wasShadow1 = cur.shadow <= 1;
    // ---- the world: freeze / thaw, gems, level-up
    if (mode === "turn" && P.mode !== "turn") { sfx("freezewhoosh", 1); sfx("icecrack", 0.9, 0.12); }
    else if (mode !== "turn" && P.mode === "turn") sfx("thaw", 0.9);
    if (cur.purse > P.purse) sfx("gem", 1, 0.02);
    if (cur.level > P.level) sfx("levelup", 1, 0.02);
    // (slice 5.0: the frozen-turn press is a T1 decision on the signal; its fanfare comes from the listener above)
    P.hp = cur.hp; P.level = cur.level; P.purse = cur.purse; P.xp = cur.xp; P.shadow = cur.shadow; P.mode = mode; P.turns = cur.turns; P.screen = cur.screen;
    P.hx = hx; P.hy = hy; P.htx = cur.htx; P.hty = cur.hty; P.logKeys = cur.logKeys; P.cr = cur.cr;
  };
  // ---- a room ends: win -> T5 + the sting (the run's last room: the full sting); lost -> the death thud + the death sting
  let endedFor = null;
  G.ended = (outcome, hud, key) => {
    if (endedFor === key) return; endedFor = key;
    if (G.synth) G.synth.stopMusic(0.5);
    if (G.songs) G.songs.stop(0.5);
    G.cueName = null;
    if (outcome === "won") {
      const final = hud.room >= (hud.rooms || NUMBERS.rooms);
      // (slice 5.0: the T5 fanfare comes from the decision signal, emitted just before this)
      if (G.synth && !G.settings.muted) G.synth.winSting(G.dread >= SOUR_AT ? G.dread : 0, final);
      log("sting", final ? "win-final" : "win-room", { dread: +G.dread.toFixed(2) });
    } else {
      sfx("deathbutcher", 1); vox("hurt", 1, 0);
      if (G.synth && !G.settings.muted) G.synth.deathSting();
      log("sting", "death", { dread: +G.dread.toFixed(2) });
    }
  };
  G.endedReset = () => { endedFor = null; };
  // the per-frame step: the block's mixer needs world.step(dt) on the logic tick; my music scheduler runs inside observe()
  G.level = () => { if (!G.analyser) return 0; G.analyser.getFloatTimeDomainData(G.buf); let m = 0; for (let i = 0; i < G.buf.length; i++) { const a = Math.abs(G.buf[i]); if (a > m) m = a; } return m; };   // output level (tests: is something really coming out?)
  G.step = (dt) => { if (G.world) G.world.step(dt); if (G.synth) G.synth.update(G.dread); if (G.songs) G.songs.update(G.mode); };
  G.summary = () => { const o = {}; for (const e of G.events) o[e.kind + ":" + e.name] = (o[e.kind + ":" + e.name] || 0) + 1; return o; };
  return G;
}
export default createAudioGlue;
