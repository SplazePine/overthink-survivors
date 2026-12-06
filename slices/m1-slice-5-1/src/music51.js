// Overthink Survivors slice 5.1: the FAST MUSIC BOX, live (game-side glue; NOT a book block). Replaces the room waltz in rooms (the title keeps the clean music box,
// the wave break keeps the slow sad version: both stay on synth.js). Same 8-bar tune as 4.1, at 2x (176 bpm, march time), scheduled ONE 2-BEAT WINDOW AT A TIME,
// so the game steers it bar by bar:
//   free walk  = the full arrangement (swung riff, toy bass, off-beat sparks, ticking hat; sparks + octave from the 2nd pass)
//   frozen     = riff + clock tick only (a frozen turn, or any card screen open)
//   urgent     = the shadow is 2 steps away or closer, or breath is 1 or less: about 14% faster (~2.28x the old waltz), sparks + octave on every pass, 16th hats
//   the DIAL   = dread.js: detune (detuneCents), drag (tempoDrag), wow + timing jitter from Off; from Spoiled one WRONG NOTE per pass and dropped notes;
//                at Dread the spring winds down at the end of each pass (ratchet + creak, then a breath of silence).
// Seeded (mulberry32), no Math.random. planWindow() is pure (Node tests read it); the scheduler only turns its events into Web Audio via music51-voices.js.
import { makeVoices } from "./music51-voices.js";
import { detuneCents, tempoDrag } from "./dread.js";
const MIDI = (n) => 440 * Math.pow(2, (n - 69) / 12);
export function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const WALTZ = [
  [[81, 1], [83, 0.5], [84, 0.5], [81, 1]], [[79, 1], [77, 0.5], [76, 0.5], [77, 1]], [[84, 1], [83, 0.5], [81, 0.5], [79, 1]], [[77, 2], [76, 1]],
  [[74, 1], [76, 0.5], [77, 0.5], [81, 1]], [[79, 1], [77, 0.5], [76, 0.5], [72, 1]], [[74, 0.5], [76, 0.5], [77, 1], [79, 1]], [[81, 2], [84, 1]],
];
const WALTZ_BASS_PC = [9, 5, 0, 5, 2, 0, 2, 9];
const TRIADS = [
  { n: "Am", root: 9, pcs: [9, 0, 4] }, { n: "F", root: 5, pcs: [5, 9, 0] }, { n: "C", root: 0, pcs: [0, 4, 7] },
  { n: "G", root: 7, pcs: [7, 11, 2] }, { n: "Dm", root: 2, pcs: [2, 5, 9] }, { n: "Em", root: 4, pcs: [4, 7, 11] },
];
export const FLAT = []; { let b = 0; WALTZ.forEach((bar, bi) => bar.forEach(([m, d], ni) => { FLAT.push({ m, d, s: b, bar: bi, ni, i: FLAT.length }); b += d; })); }
export const HARMONY = (() => {   // a chord every 2 beats (same choice as the step-1 sample)
  const out = []; let prev = null;
  for (let w = 0; w < 12; w++) {
    const w0 = w * 2, w1 = w0 + 2, barOf = Math.min(7, Math.floor(w0 / 3)); let best = null, bs = -1;
    for (const tr of TRIADS) {
      let sc = 0;
      for (const n of FLAT) { const ov = Math.max(0, Math.min(n.s + n.d, w1) - Math.max(n.s, w0)); if (ov > 0 && tr.pcs.includes(n.m % 12)) sc += ov; }
      if (tr.root === WALTZ_BASS_PC[barOf]) sc += 0.35;
      if (prev && prev.n === tr.n) sc += 0.15;
      if (sc > bs) { bs = sc; best = tr; }
    }
    out.push(best); prev = best;
  }
  return out;
})();
export const BPM = 176, URGENT = 1.14, WINDOWS = 12;
export const DREAD_AT = { off: 3, spoiled: 6, dread: 8.5 };
const DROP = [[2, 0], [5, 2], [7, 0]];   // the waltz's own missing notes (bar, note), from Spoiled
// one 2-beat window -> events at beat offsets 0..2 (t in beats from the window start). st = { pass, w, rng, wrong }, o = { mode: "free"|"frozen", urgent, dread }
export function planWindow(st, o) {
  const d = Math.max(0, Math.min(10, o.dread || 0)), dd = d / 10, frozen = o.mode === "frozen", urgent = !!o.urgent, rng = st.rng, p = st.pass % 3, w = st.w;
  const off = d >= DREAD_AT.off, spoiled = d >= DREAD_AT.spoiled, dread = d >= DREAD_AT.dread;
  const cents = -detuneCents(d), wow = off ? 4 + 50 * dd * dd : 0, rate = 0.35 + 0.5 * dd, inh = off ? 1 + 0.9 * dd : 1;
  const jit = () => (off ? (rng() - 0.5) * 2 * (0.01 + 0.06 * dd) : 0);   // in beats
  const ev = [], b0 = w * 2, b1 = b0 + 2;
  const full = !frozen, spark = full && (urgent || p >= 1), oct = urgent ? true : full ? p >= 1 : p === 2, hat16 = full && urgent;
  for (const n of FLAT) {
    if (n.s < b0 - 1e-9 || n.s >= b1 - 1e-9) continue;
    let bb = n.s - b0; if (full && Math.abs((n.s % 1) - 0.5) < 1e-6) bb += 0.08;   // swing the off-beat eighths
    const miss = (spoiled && DROP.some(([br, nn]) => br === n.bar && nn === n.ni) && p !== 0) || (dread && rng() < (dd - 0.75) * 0.6);
    if (miss) { ev.push({ t: bb, v: "miss", i: n.i }); continue; }
    let m = n.m; const wrong = spoiled && st.wrong === n.i; if (wrong) m -= 1;   // one wrong note per pass from Spoiled
    const dur = Math.min(2.6, n.d * 0.9 + 0.6)   /* beats (the sample: min 0.9 s, 0.9 x length + 0.2 s) */, pan = (n.bar + n.ni) % 2 ? 0.22 : -0.22;
    ev.push({ t: bb + jit(), v: "riff", f: MIDI(m), beats: dur, vel: frozen ? 0.8 * 0.85 : 0.95, pan, cents, wow, rate, inh, pluck: frozen ? 1.5 : 1, wrong: wrong || undefined, i: n.i });
    if (oct) ev.push({ t: bb, v: "riff", f: MIDI(m + 12), beats: dur * 0.7, vel: 0.18, pan: -pan * 0.5, cents, wow, rate, inh: off ? inh : 1.1, pluck: 1 });
  }
  const tr = HARMONY[w], root = 43 + ((tr.root - 43) % 12 + 12) % 12;
  for (let k = 0; k < 2; k++) {
    if (full && !(spoiled && k === 1 && rng() < 0.28 * dd)) ev.push({ t: k + jit() + (spoiled && k === 1 ? 0.06 * dd : 0), v: "bass", f: MIDI(k === 0 ? root : root + 7), beats: 0.6, vel: k === 0 ? 0.95 : 0.72, pan: -0.1, cents: cents * 1.4 });
    if (spark) { const pc = tr.pcs[(k + w) % 3], m = 72 + (((pc - 72) % 12) + 12) % 12; ev.push({ t: k + 0.5 + jit(), v: "spark", f: MIDI(m), beats: 0.8, vel: 0.15, pan: -0.32, cents, wow, rate: 0.5, inh: off ? 1 + dd : 1, pluck: 1 }); }
    for (const half of [0, 0.5]) {
      const bh = k + half;
      if (frozen) { if (half === 0) ev.push({ t: bh, v: k === 0 ? "tick" : "tock", vel: 0.85, pan: 0.15 }); continue; }
      if (spoiled && rng() < 0.12 * dd) continue;
      const late = dread && rng() < 0.4 ? 0.1 : 0;
      ev.push({ t: bh + jit() + late, v: "hat", vel: half === 0 ? (k === 0 ? 0.72 : 0.5) : 0.26, pan: 0.26 });
      if (half === 0 && k === 1) ev.push({ t: bh + late, v: "tock", vel: 0.4, pan: 0.1 });
      if (hat16) ev.push({ t: bh + 0.25, v: "hat", vel: 0.15, pan: 0.3 });
    }
  }
  const spring = dread && w === WINDOWS - 1;   // the end of the pass: the spring winds down
  return { events: ev, spb: (60 / (BPM * (urgent ? URGENT : 1))) / tempoDrag(d), spring, dread: d, mode: frozen ? "frozen" : "free", urgent };
}
// the live scheduler: update({ mode, urgent, dread }) every frame; it schedules the next window when it starts within the look-ahead.
export function createMusic51(ac, dest, seed) {
  const rng = mulberry32(seed || 5151), V = makeVoices(ac, (seed || 5151) + 1);
  const out = ac.createGain(); out.gain.value = 0.0001; out.connect(dest);
  const bus = ac.createGain(); bus.gain.value = 0.8; bus.connect(out);   // 0.8 master as in the sample
  const M = { on: false, t: 0, pass: 0, w: 0, wrong: -1, windows: 0, log: [], last: null, wrongs: 0, misses: 0, springs: 0 };
  const newPass = () => { M.wrong = Math.floor(rng() * FLAT.length); };
  newPass();
  M.start = () => { if (M.on) return; M.on = true; M.t = ac.currentTime + 0.08; M.w = 0; const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t); out.gain.linearRampToValueAtTime(1, t + 0.25); };
  M.stop = (fade) => { if (!M.on) return; M.on = false; const t = ac.currentTime, f = fade == null ? 0.4 : fade; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t); out.gain.linearRampToValueAtTime(0.0001, t + f); };
  M.duck = (level, secs) => { if (!M.on) return; const t = ac.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(level, t + 0.05); out.gain.setValueAtTime(level, t + secs); out.gain.linearRampToValueAtTime(1, t + secs + 0.6); };
  M.update = (o) => {
    if (!M.on) return;
    const now = ac.currentTime; if (M.t < now - 0.5) M.t = now + 0.05;   // the tab slept: start fresh
    let guard = 0;
    while (M.t < now + 0.3 && guard++ < 4) {
      const plan = planWindow({ pass: M.pass, w: M.w, rng, wrong: M.wrong }, o), spb = plan.spb;
      for (const e of plan.events) {
        if (e.v === "miss") { M.misses++; continue; }
        if (e.wrong) M.wrongs++;
        const ev = Object.assign({}, e, { dur: e.beats ? e.beats * spb : undefined }), f = V[e.v];
        if (f) f(bus, ev, Math.max(now, M.t + e.t * spb));
      }
      M.windows++; M.last = { mode: plan.mode, urgent: plan.urgent, dread: plan.dread, spb: +spb.toFixed(4), pass: M.pass, w: M.w };
      if (M.log.length < 4000) M.log.push(M.last);
      M.t += 2 * spb; M.w++;
      if (plan.spring) {   // ratchet ticks that slow and sag, then a creak, then a short silence
        let t = M.t - 0.1, gap = 0.05;
        for (let i = 0; i < 12; i++) { V.ratchet(bus, { f: 900 - i * 40, vel: 1 }, Math.max(now, t)); t += gap; gap *= 1.28; }
        V.creak(bus, { f: 420, dur: 1.05, vel: 1 }, Math.max(now, t)); M.t = t + 1.2; M.springs++;
      }
      if (M.w >= WINDOWS) { M.w = 0; M.pass++; newPass(); }
    }
  };
  return M;
}
export default createMusic51;
