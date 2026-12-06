// Overthink Survivors slice 5.2.1: the ROOM SONGS (game-side glue; NOT a book block). Replaces the 5.1 fast music box in rooms. One original Touhou-style song per room
// (Cold Room Cakewalk, Hang Time, The Block Bites Back), each rendered in FOUR DREAD LAYERS (Storybook / Off / Spoiled / Dread) that share one grid, so they play in step.
// All four layers of the current room loop together, silent ones at gain 0, and the DREAD DIAL (0-10, moved only by choices) crossfades between them with equal-power curves keyed to the
// existing tier edges 3 / 6 / 8.5 (a 1.5-wide blend around each edge). The songs are 100% coded (python synth, music-src/), packed as MP3 only so they play from a static page.
// Steering (every frame, update({ mode, urgent, dread })): a frozen turn or a card screen = a low-pass + a little quieter ("time stopped"); urgent (the Shadow close) = 5% faster, which also lifts the pitch.
// duck(level, secs) pulls the music under the reaction lines and the fanfares. pure helpers (tierWeights, songFor) are tested in Node; the Web Audio part needs a context.
import { SONGS } from "./room-songs-data.js";

export const TIER_NAMES = ["storybook", "off", "spoiled", "dread"];
export const TIER_EDGES = [3, 6, 8.5];          // the dread tiers (dread.js): Storybook 0-3, Off 3-6, Spoiled 6-8.5, Dread 8.5-10
export const BLEND = 0.75;                      // half-width of the crossfade around each edge (dial points)
export const URGENT_RATE = 1.05, FROZEN_CUTOFF = 2400, FROZEN_GAIN = 0.8;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// equal-power crossfade weights for four layers; sum of squares is always 1
export function tierWeights(dial) {
  const d = clamp(+dial || 0, 0, 10), x = TIER_EDGES.map((e) => clamp((d - (e - BLEND)) / (2 * BLEND), 0, 1)), c = (v) => Math.cos(v * Math.PI / 2), s = (v) => Math.sin(v * Math.PI / 2);
  return [c(x[0]), s(x[0]) * c(x[1]), s(x[1]) * c(x[2]), s(x[2])];
}
export const songFor = (cue) => { const m = /^room(\d)$/.exec(cue || ""); return m ? SONGS["room" + m[1]] || null : null; };
export { SONGS };

export function createRoomSongs(ac, dest, o = {}) {
  const doFetch = o.fetch || (typeof fetch !== "undefined" ? fetch : null);
  const M = { on: false, want: 0, room: 0, ready: false, buffers: {}, loading: {}, w: [1, 0, 0, 0], rate: 1, frozen: false, urgent: false, ducks: 0, duckMin: 1, started: 0, loads: 0, log: [], errors: [], t0: 0 };
  const out = ac.createGain(); out.gain.value = 0.0001; out.connect(dest);
  const duckG = ac.createGain(); duckG.connect(out);
  const lpf = ac.createBiquadFilter(); lpf.type = "lowpass"; lpf.frequency.value = 20000; lpf.Q.value = 0.5; lpf.connect(duckG);
  const modeG = ac.createGain(); modeG.connect(lpf);
  let play = null;   // { room, srcs[], gains[] }
  const note = (kind, extra) => { if (M.log.length < 400) M.log.push(Object.assign({ kind, t: +ac.currentTime.toFixed(2) }, extra || {})); };
  // ---- loading: decode one room's four layers (about 30 MB each decoded); keep only the wanted room
  M.load = (room) => {
    const song = SONGS["room" + room]; if (!song || !doFetch) return Promise.resolve(false);
    if (M.buffers[room]) return Promise.resolve(true);
    if (M.loading[room]) return M.loading[room];
    note("load", { room });
    M.loading[room] = Promise.all(song.tiers.map((t) => doFetch(t.src).then((r) => r.arrayBuffer()).then((ab) => ac.decodeAudioData(ab))))
      .then((bufs) => { M.buffers[room] = bufs; M.loads++; delete M.loading[room]; for (const k of Object.keys(M.buffers)) if (+k !== room && +k !== M.want) delete M.buffers[k]; note("ready", { room, secs: +bufs[0].duration.toFixed(2) }); return true; })
      .catch((e) => { delete M.loading[room]; M.errors.push("load room " + room + ": " + String(e && e.message || e)); return false; });
    return M.loading[room];
  };
  M.preload = (room) => M.load(room);
  const halt = (fade) => {
    if (!play) return; const t = ac.currentTime, p = play; play = null;
    p.gains.forEach((g) => { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + fade); });
    p.srcs.forEach((s) => { try { s.stop(t + fade + 0.05); } catch (e) { /* already stopped */ } });
  };
  const begin = (room) => {
    const bufs = M.buffers[room], song = SONGS["room" + room]; if (!bufs || !song || !M.on || M.want !== room) return;
    halt(0.2);
    const t0 = ac.currentTime + 0.06, srcs = [], gains = [];
    bufs.forEach((b, i) => {
      const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = song.pre; s.loopEnd = song.pre + song.loop; s.playbackRate.value = M.rate;
      const g = ac.createGain(); g.gain.value = M.w[i]; s.connect(g); g.connect(modeG); s.start(t0, song.pre); srcs.push(s); gains.push(g);
    });
    play = { room, srcs, gains }; M.room = room; M.ready = true; M.started++; M.t0 = t0;
    out.gain.cancelScheduledValues(t0); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t0); out.gain.linearRampToValueAtTime(1, t0 + 0.5);
    note("start", { room, song: song.title, w: M.w.map((v) => +v.toFixed(3)) });
  };
  M.start = (room) => {
    if (!SONGS["room" + room]) return false;
    M.on = true; M.want = room;
    if (play && play.room === room) { const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t); out.gain.linearRampToValueAtTime(1, t + 0.3); return true; }
    M.ready = false;
    if (M.buffers[room]) begin(room); else M.load(room).then(() => begin(room));
    return true;
  };
  M.stop = (fade) => {
    const f = fade == null ? 0.4 : fade; M.on = false; M.want = 0; const t = ac.currentTime;
    out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t); out.gain.linearRampToValueAtTime(0.0001, t + f);
    halt(f);
    note("stop", { fade: f });
  };
  M.duck = (level, secs) => {
    if (!M.on) return; const t = ac.currentTime; M.ducks++; M.duckMin = Math.min(M.duckMin, level);
    duckG.gain.cancelScheduledValues(t); duckG.gain.setValueAtTime(duckG.gain.value, t); duckG.gain.linearRampToValueAtTime(level, t + 0.05); duckG.gain.setValueAtTime(level, t + secs); duckG.gain.linearRampToValueAtTime(1, t + secs + 0.6);
    note("duck", { level, secs: +secs.toFixed(2) });
  };
  M.update = (o2) => {
    if (!M.on) return; const t = ac.currentTime, dial = o2 && o2.dread != null ? o2.dread : 0;
    const w = tierWeights(dial);
    if (w.some((v, i) => Math.abs(v - M.w[i]) > 0.004)) {
      M.w = w;
      if (play) play.gains.forEach((g, i) => g.gain.setTargetAtTime(w[i], t, 0.35));
      note("layers", { dial: +(+dial).toFixed(2), w: w.map((v) => +v.toFixed(3)) });
    }
    const frozen = !!o2 && o2.mode === "frozen", urgent = !!o2 && !!o2.urgent;
    if (frozen !== M.frozen) { M.frozen = frozen; lpf.frequency.setTargetAtTime(frozen ? FROZEN_CUTOFF : 20000, t, 0.15); modeG.gain.setTargetAtTime(frozen ? FROZEN_GAIN : 1, t, 0.15); note("frozen", { frozen }); }
    if (urgent !== M.urgent) { M.urgent = urgent; M.rate = urgent ? URGENT_RATE : 1; if (play) play.srcs.forEach((s) => s.playbackRate.setTargetAtTime(M.rate, t, 0.5)); note("urgent", { urgent }); }
  };
  return M;
}
export default createRoomSongs;
