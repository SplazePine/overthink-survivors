// Overthink Survivors slice 4.1: game-side Web Audio synth (Grok glue, NOT a book block). Every sound is coded: oscillators + filtered noise, no recordings.
// What it does that block 9's Soundspell kit does not: the FANFARE ladder T1-T5 (brass + snare + cymbal), the MUSIC BOX waltz with live dread detune,
// the win / death stings, and the voice-ish blips (hurt grunt, low-breath gasp) through formant filters.
// SLICE 5.1: the room waltz is replaced in rooms by the fast music box (music51.js); this file keeps the title (clean) and the wave-break (sad) cues, the stings and the fanfares.
// Fanfare souring now follows the game's DREAD DIAL (0..1 = dial / 10): from 0.3 the last note dips flat; from 0.6 (Spoiled) T3 / T5 play soured; from 0.85 (Dread) a fanfare
// stops one note early and its drum lands late.
// Seeded: mulberry32 only (the repo check forbids Math.random). Needs a Web Audio context; in Node it is never constructed.
const MIDI = (n) => 440 * Math.pow(2, (n - 69) / 12);
const cents = (f, c) => f * Math.pow(2, c / 1200);
export function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// the waltz: 8 bars of 3/4 (24 beats), A-minor-ish music box. [midi, beats]. Same tune as the samples page.
export const WALTZ = [
  [[81, 1], [83, 0.5], [84, 0.5], [81, 1]], [[79, 1], [77, 0.5], [76, 0.5], [77, 1]], [[84, 1], [83, 0.5], [81, 0.5], [79, 1]], [[77, 2], [76, 1]],
  [[74, 1], [76, 0.5], [77, 0.5], [81, 1]], [[79, 1], [77, 0.5], [76, 0.5], [72, 1]], [[74, 0.5], [76, 0.5], [77, 1], [79, 1]], [[81, 2], [84, 1]],
];
const BASS = [57, 53, 60, 53, 50, 48, 50, 57];
// cue = the character of each room's waltz. Live dread (0..1) is added on top of these, note by note.
export const CUES = {
  title: { bpm: 88, base: 0, drop: [], sad: false, solo: false, vel: 0.28 },                       // clean
  room1: { bpm: 86, base: 0.12, drop: [], sad: false, vel: 0.27 },                                  // slightly off
  room2: { bpm: 80, base: 0.4, drop: ["2:0"], sad: false, vel: 0.27 },                             // more detuned, slower, a missing note
  room3: { bpm: 74, base: 0.68, drop: ["2:0", "5:2", "7:0"], sad: false, drag: 0.34, spring: true, vel: 0.26 },   // warped, dragging, the spring winds down at the end of each loop
  sad: { bpm: 52, base: 0.2, drop: [], sad: true, vel: 0.22 },                                      // the wave-break version: slow, low, a flat third
};

export function createSynth(ac, sfxDest, musicDest, seed) {
  const rng = mulberry32(seed || 1);
  // one cached noise buffer (seeded); every noise burst starts at a seeded offset into it
  const NB = ac.createBuffer(1, Math.floor(ac.sampleRate * 3.2), ac.sampleRate); { const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rng() * 2 - 1; }
  const envGain = (dest, t0, peak, a, d, s, r, dur) => {
    const g = ac.createGain(), p = Math.max(peak, 0.0002);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(p, t0 + a); g.gain.exponentialRampToValueAtTime(Math.max(p * s, 0.0002), t0 + a + d);
    g.gain.setValueAtTime(Math.max(p * s, 0.0002), t0 + Math.max(a + d, dur - r)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    g.connect(dest); return g;
  };
  const osc = (dest, type, freq, t0, dur, gain, a, d, s, r, scoop) => {
    const o = ac.createOscillator(); o.type = type;
    if (scoop) { o.frequency.setValueAtTime(freq * scoop, t0); o.frequency.exponentialRampToValueAtTime(freq, t0 + 0.03); } else o.frequency.setValueAtTime(freq, t0);
    const g = envGain(dest, t0, gain, a || 0.01, d || 0.05, s == null ? 0.7 : s, r || 0.08, dur);
    o.connect(g); o.start(t0); o.stop(t0 + dur + 0.02); return o;
  };
  const noiseSrc = (t0, dur) => { const s = ac.createBufferSource(); s.buffer = NB; s.start(t0, rng() * (NB.duration - dur - 0.05), dur + 0.02); return s; };
  const noiseBurst = (dest, t0, dur, gain, hpHz, lpHz) => {
    let node = noiseSrc(t0, dur);
    if (hpHz) { const f = ac.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hpHz; node.connect(f); node = f; }
    if (lpHz) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lpHz; node.connect(f); node = f; }
    node.connect(envGain(dest, t0, gain, 0.004, dur * 0.25, 0.4, dur * 0.4, dur));
  };
  const tine = (dest, freq, t0, dur, gain, inh) => {
    [[1, 1], [2 + 0.003 * (inh || 1), 0.38], [2.99, 0.18], [4.04 + 0.03 * ((inh || 1) - 1), 0.09], [5.16, 0.04]].forEach(([mul, amp]) => {
      const o = ac.createOscillator(); o.type = "sine"; o.frequency.value = freq * mul;
      const g = ac.createGain(), peak = gain * amp, tau = 0.55 * Math.pow(400 / freq, 0.35) / Math.pow(mul, 0.6);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(dur, tau * 4));
      o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + Math.min(dur, tau * 4) + 0.02);
    });
  };
  const brass = (dest, freq, t0, dur, gain, sour) => {
    const f = cents(freq, sour || 0);
    [[1, 0.7], [3, 0.42], [2, 0.18], [5, 0.22], [7, 0.1]].forEach(([h, a]) => osc(dest, "sine", f * h, t0, dur, gain * a, 0.018, 0.06, 0.72, Math.min(0.12, dur * 0.28), h === 1 ? 0.86 : 0.9));
  };
  const sparkle = (dest, freq, t0, dur, gain) => { osc(dest, "sine", freq, t0, dur, gain, 0.002, 0.05, 0.3, 0.2); osc(dest, "sine", freq * 2.003, t0, dur * 0.8, gain * 0.4, 0.002, 0.04, 0.2, 0.15); };
  const tick = (dest, t0, gain) => {
    const o = ac.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(1900, t0); o.frequency.exponentialRampToValueAtTime(1100, t0 + 0.06);
    o.connect(envGain(dest, t0, gain, 0.0008, 0.01, 0.2, 0.04, 0.09)); o.start(t0); o.stop(t0 + 0.1); noiseBurst(dest, t0, 0.03, gain * 0.35, 2500, 8000);
  };
  const stamp = (dest, t0, gain) => {
    const o = ac.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(140, t0); o.frequency.exponentialRampToValueAtTime(72, t0 + 0.16);
    o.connect(envGain(dest, t0, gain, 0.002, 0.04, 0.25, 0.08, 0.22)); o.start(t0); o.stop(t0 + 0.24); noiseBurst(dest, t0, 0.06, gain * 0.35, 400, 1800);
  };
  const snareHit = (dest, t0, gain) => {
    const o = ac.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(210, t0); o.frequency.exponentialRampToValueAtTime(160, t0 + 0.05);
    o.connect(envGain(dest, t0, gain * 0.4, 0.001, 0.015, 0.2, 0.03, 0.08)); o.start(t0); o.stop(t0 + 0.09); noiseBurst(dest, t0, 0.07, gain * 0.85, 1800, 9000);
  };
  const snareRoll = (dest, t0, dur, hits, gain) => { for (let i = 0; i < hits; i++) { const u = i / Math.max(hits - 1, 1); snareHit(dest, t0 + Math.pow(u, 0.75) * dur, gain * (0.25 + 0.75 * u)); } };
  const cymbal = (dest, t0, dur, gain) => {
    const src = noiseSrc(t0, dur), hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 600;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(hp);
    [340, 740, 1600, 3700, 5200].forEach((f, i) => { const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = 8 - i * 0.5; hp.connect(bp); const gg = ac.createGain(); gg.gain.value = 0.3; bp.connect(gg); gg.connect(g); });
    g.connect(dest);
  };
  // ---- fanfare ladder. sour: 0..1 (the dread dial / 10). T3 and T5 swap to the soured arrangement at sour >= 0.6; T1/T2/T4 just lean flat by sour.
  // 5.1: DIP (>= 0.3): the last note sags flat; EARLY (>= 0.85): the phrase stops one note early and the drum lands LATE.
  const SOUR_AT = 0.6, DIP_AT = 0.3, EARLY_AT = 0.85;
  const dip = (sour) => (sour >= DIP_AT ? -(22 + 60 * (sour - DIP_AT)) : 0), late = (sour) => (sour >= EARLY_AT ? 0.12 : 0);
  const fan = {
    1: (d, t0, sour) => { tick(d, t0, 0.8); sparkle(d, cents(MIDI(96), -sour * 30), t0 + 0.04, 0.32, 0.35); sparkle(d, cents(MIDI(103), -sour * 45), t0 + 0.07, 0.28, 0.22); },
    2: (d, t0, sour) => { stamp(d, t0 + late(sour), 0.8); const ph = [[72, 0.05, 0.16, 0.18], [76, 0.12, 0.16, 0.2], [79, 0.19, 0.28, 0.22]].slice(0, sour >= EARLY_AT ? 2 : 3); ph.forEach(([n, dt, du, v], i) => brass(d, cents(MIDI(n), -sour * 20 * (i + 1) + (i === ph.length - 1 ? dip(sour) : 0)), t0 + dt, du, v, sour * 0.6)); },
    3: (d, t0, sour) => {
      const bad = sour >= SOUR_AT; snareRoll(d, t0 + late(sour), 0.38, 11, 0.55);
      const notes = [72, bad ? 75 : 76, 79, 84].slice(0, sour >= EARLY_AT ? 3 : 4), durs = [0.12, 0.12, 0.12, bad ? 0.85 : 0.55]; let t = t0 + 0.32;
      notes.forEach((n, i) => { const dd = durs[i] * (bad ? 1 + 0.15 * i : 1) * (i === notes.length - 1 && notes.length === 3 ? 4 : 1), c = (bad && i === 1 ? -35 : 0) + (bad && i === 3 ? -40 : 0) + (!bad && i === notes.length - 1 ? dip(sour) : 0);
        brass(d, cents(MIDI(n), c), t, dd, 0.22, bad ? 0.8 : 0);
        if (i === 3) { brass(d, MIDI(bad ? 66 : 67), t, dd, 0.1, bad ? 0.5 : 0); if (bad) { tine(d, cents(MIDI(n), -40), t + dd * 0.35, 1.6, 0.22, 1.7); tine(d, MIDI(75) * 2, t + dd * 0.5, 1.4, 0.12, 1.8); } }
        t += dd * (bad ? 0.85 : 0.92); });
    },
    4: (d, t0, sour) => {
      snareRoll(d, t0 + late(sour), 0.22, 7, 0.4); let t = t0 + 0.16; const lean = -sour * 24;
      const ph = [[67, 0.12], [72, 0.12], [76, 0.12], [79, 0.14], [84, 0.18], [88, 0.14], [84, 0.12], [79, 0.12], [84, 0.7]]; if (sour >= EARLY_AT) { ph.pop(); ph[ph.length - 1] = [79, 0.7]; }
      ph.forEach(([n, du], i) => { const c = lean + (i === ph.length - 1 ? dip(sour) : 0); brass(d, cents(MIDI(n), c), t, du + 0.06, 0.2, sour * 0.8); if (du >= 0.14) brass(d, cents(MIDI(n + 4), c), t, du + 0.04, 0.08); t += du; });
      cymbal(d, t - 0.7 + late(sour), 1.7, 0.35); [60, 67, 72].forEach((n) => brass(d, MIDI(n), t - 0.7, 0.85, 0.11));
    },
    5: (d, t0, sour) => {
      const bad = sour >= SOUR_AT, rollDur = bad ? 1.85 : 1.55; snareRoll(d, t0 + late(sour), rollDur, bad ? 32 : 36, 0.7);
      const o = ac.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(70, t0); o.frequency.exponentialRampToValueAtTime(48, t0 + rollDur);
      o.connect(envGain(d, t0, 0.15, 0.2, 0.4, 0.7, 0.3, rollDur + 0.2)); o.start(t0); o.stop(t0 + rollDur + 0.3);
      const phrase = [[67, 0.16], [72, 0.16], [76, 0.16], [79, 0.2], [84, 0.18], [76, 0.14], [79, 0.14], [84, 0.22], [88, 0.16], [79, 0.14], [84, 0.16], [91, 0.22], [96, 0.9]]; let t = t0 + rollDur - 0.05;
      if (sour >= EARLY_AT) { phrase.pop(); phrase[phrase.length - 1] = [91, 0.9]; }   // 5.1 Dread: it stops one note short of the top
      if (!bad && sour >= DIP_AT) phrase[phrase.length - 1] = [phrase[phrase.length - 1][0], phrase[phrase.length - 1][1], dip(sour)];
      phrase.forEach(([n, du, dp], i) => { let note = n, c = dp || 0, dur = du;
        if (bad) { if (n === 76 || n === 88) note = n - 1; if (n === 91) note = 90; c = -18 - i * 2; dur = du * (1 + 0.08 * i); }
        brass(d, cents(MIDI(note), c), t, dur + 0.08, bad && i >= 8 ? 0.1 : 0.2, bad ? 1.2 : 0);
        if (bad && i >= 9) tine(d, cents(MIDI(note), c), t + 0.02, Math.min(1.8, dur + 1), 0.18, 1.5 + 0.1 * i);
        t += dur; });
      if (bad) { const end = t - 0.15; [72, 75, 80, 84].forEach((n, j) => tine(d, cents(MIDI(n), -25), end + j * 0.28, 1.8, 0.16, 1.8)); }
      else { cymbal(d, t - 0.9, 2.2, 0.4); [48, 60, 67, 72, 79, 84].forEach((n) => brass(d, MIDI(n), t - 0.9, 1.1, 0.1)); }
    },
  };
  // ---- voice-ish blips: a saw "voice" through two formant band-passes (a coded grunt and a coded breath), no recordings
  const formantVoice = (dest, t0, f0a, f0b, dur, gain, f1, f2, a, noiseMix) => {
    const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f0a, t0); o.frequency.exponentialRampToValueAtTime(f0b, t0 + dur);
    const v = ac.createGain(); v.gain.value = 1; o.connect(v);
    const g = envGain(dest, t0, gain, a, dur * 0.35, 0.5, dur * 0.4, dur);
    [[f1[0], f1[1], 1], [f2[0], f2[1], 0.55]].forEach(([fa, fb, amp]) => { const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 5; bp.frequency.setValueAtTime(fa, t0); bp.frequency.exponentialRampToValueAtTime(fb, t0 + dur); const k = ac.createGain(); k.gain.value = amp; v.connect(bp); bp.connect(k); k.connect(g); });
    o.start(t0); o.stop(t0 + dur + 0.03);
    if (noiseMix) noiseBurst(dest, t0, dur * 0.8, gain * noiseMix, 700, 2400);
  };
  const vox = {
    hurt: (d, t0, vol) => { const p = 0.92 + rng() * 0.16; formantVoice(d, t0, 190 * p, 118 * p, 0.2, 1.4 * vol, [650, 430], [1150, 850], 0.012, 0.18); formantVoice(d, t0 + 0.01, 190 * p * 1.01, 118 * p, 0.2, 0.5 * vol, [650, 430], [1150, 850], 0.012, 0); },
    gasp: (d, t0, vol) => {
      const n = noiseSrc(t0, 0.42), bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 1.3; bp.frequency.setValueAtTime(450, t0); bp.frequency.exponentialRampToValueAtTime(2000, t0 + 0.28);
      n.connect(bp); bp.connect(envGain(d, t0, 1.1 * vol, 0.16, 0.12, 0.6, 0.12, 0.42));            // the in-breath: a rising hiss
      formantVoice(d, t0 + 0.34, 150, 110, 0.5, 0.5 * vol, [800, 450], [1300, 900], 0.1, 0.5);     // the low ahh on the way out
    },
  };
  // ---- the music box. A look-ahead scheduler: update(dread, dt) schedules the notes that start within 0.35 s, reading the dread when each is scheduled.
  const M = { notes: 0, cue: null, want: null, bar: 0, idx: 0, t: 0, loops: 0, dread: 0, on: false, gain: null, wowPh: 0, started: false, log: [] };
  M.gain = ac.createGain(); M.gain.gain.value = 1; M.gain.connect(musicDest);
  function setCue(name) { M.want = name; }
  function startCue(name, t) { M.cue = CUES[name]; M.cueName = name; M.bar = 0; M.idx = 0; M.t = t + 0.08; M.loops = 0; M.on = true; M.log.push(name); }
  function stopMusic(fade) { M.want = null; M.on = false; M.cue = null; M.cueName = null; if (fade != null) { const t = ac.currentTime; M.gain.gain.cancelScheduledValues(t); M.gain.gain.setValueAtTime(M.gain.gain.value, t); M.gain.gain.linearRampToValueAtTime(0.0001, t + fade); setTimeout(() => { try { M.gain.gain.cancelScheduledValues(ac.currentTime); M.gain.gain.setValueAtTime(1, ac.currentTime); } catch (e) {} }, fade * 1000 + 60); } }
  function duck(level, secs) { const t = ac.currentTime; M.gain.gain.cancelScheduledValues(t); M.gain.gain.setValueAtTime(M.gain.gain.value, t); M.gain.gain.linearRampToValueAtTime(level, t + 0.05); M.gain.gain.setValueAtTime(level, t + secs); M.gain.gain.linearRampToValueAtTime(1, t + secs + 0.7); }
  function springWind(t0, dread) { // the music box spring winding down: ratchet ticks that slow and sag, then a creak
    let t = t0, gap = 0.05;
    for (let i = 0; i < 12; i++) { osc(M.gain, "square", 900 - i * 40, t, 0.02, 0.05, 0.001, 0.01, 0.2, 0.01); noiseBurst(M.gain, t, 0.015, 0.05, 2000, 6000); t += gap; gap *= 1.28; }
    osc(M.gain, "sawtooth", 140, t, 0.5, 0.025, 0.05, 0.2, 0.3, 0.2, 1.4); return t + 0.35;
  }
  function update(dread) {
    M.dread = dread;
    if (!M.want && !M.on) return;
    const now = ac.currentTime;
    if (M.want && (!M.on || M.cueName !== M.want)) { const nm = M.want; M.want = null; if (CUES[nm]) startCue(nm, now); }
    if (!M.on) return;
    const C = M.cue; let guard = 0;
    while (M.t < now + 0.35 && guard++ < 8) {
      const d = C.sad ? Math.min(0.3, M.dread) : Math.max(M.dread, C.base);
      const loopFrac = (M.bar + (M.idx / 4)) / 8;
      let spb = 60 / C.bpm / (1 - 0.34 * d);                 // seconds per beat: dread drags the tempo
      if (C.drag) spb *= 1 + C.drag * loopFrac;               // room 3: it drags more and more through each loop
      const bar = WALTZ[M.bar], [note, beats] = bar[M.idx];
      const sad = C.sad, detune = -(3 + 34 * d), wow = 2 + 55 * d * d;
      M.wowPh += 0.9 + d * 1.8;
      const c = detune + Math.sin(M.wowPh) * wow * 0.35 + (rng() - 0.5) * (4 + 40 * d);
      M.notes++;
      const missing = C.drop.includes(M.bar + ":" + M.idx) || (d > 0.5 && rng() < (d - 0.5) * 0.45);
      const dur = Math.max(0.4, beats * spb + (sad ? 1.6 : 0.85));
      if (M.idx === 0) {                                      // the bar's bass tine and the oom-pah-pah
        const bn = BASS[M.bar] - (sad ? 12 : 0);
        tine(M.gain, cents(MIDI(bn), detune * 0.5), M.t, sad ? 2.4 : 1.6, sad ? 0.1 : 0.08, 1 + d);
        if (!sad) { tick(M.gain, M.t, 0.05); [1, 2].forEach((k) => tine(M.gain, cents(MIDI(bn + 12 + 7), detune), M.t + k * spb, 0.5, 0.025 + 0.01 * (1 - d), 1)); }
      }
      if (!missing) {
        let n = note - (sad ? 12 : 0); if (sad && (n === 64 || n === 76)) n -= 1;   // the sad version: an octave down, the third (E) flattened
        const f = cents(MIDI(n), c);
        tine(M.gain, f, M.t, dur, C.vel, 1 + d * 1.2); tine(M.gain, f * 2, M.t, dur * 0.7, 0.06, 1.1);
      }
      M.t += beats * spb; M.idx++;
      if (M.idx >= bar.length) { M.idx = 0; M.bar++; if (M.bar >= 8) { M.bar = 0; M.loops++; if (C.spring) M.t = springWind(M.t - 0.1, d) + 0.5; else if (sad) M.t += 0.9; } }
    }
  }
  // ---- stings (a music-box sting for a cleared room / the run, and the death sting)
  function winSting(d, t0, sour, final) {
    const bad = sour >= SOUR_AT, base = final ? [72, 76, 79, 84, 88, 91, 96] : [72, 76, 79, 84, 88]; let t = t0;
    base.forEach((n, i) => { const last = i === base.length - 1, c = bad ? -8 - i * 4 - (last ? 20 : 0) : 0; tine(d, cents(MIDI(bad && i === 1 ? 75 : n), c), t, last ? 3 : 1.4, last ? 0.3 : 0.24, bad ? 1.6 : 1); t += last ? 0 : 0.13; });
    if (!bad) [60, 67].forEach((n) => tine(d, MIDI(n), t0 + 0.2, 2.5, 0.12, 1)); else tine(d, cents(MIDI(55), -30), t0 + 0.2, 2.8, 0.14, 1.9);
  }
  function deathSting(d, t0) {
    [81, 77, 74, 69, 62].forEach((n, i) => tine(d, cents(MIDI(n), -10 - i * 14), t0 + i * (0.42 + i * 0.12), 2.2, 0.26 - i * 0.02, 1.4 + i * 0.3));
    osc(d, "sawtooth", 150, t0 + 1.8, 1.0, 0.04, 0.05, 0.3, 0.3, 0.4, 0.7);
    osc(d, "sine", 60, t0 + 2.3, 1.2, 0.22, 0.01, 0.2, 0.3, 0.6, 1.3); noiseBurst(d, t0 + 2.3, 0.2, 0.12, 100, 700);
  }
  return {
    rng, fanfare: (tier, sour, t0) => { const f = fan[tier]; if (f) f(sfxDest, t0 == null ? ac.currentTime + 0.02 : t0, sour || 0); },
    vox: (name, vol, t0) => { const f = vox[name]; if (f) f(sfxDest, t0 == null ? ac.currentTime + 0.01 : t0, vol == null ? 1 : vol); },
    winSting: (sour, final) => winSting(musicDest, ac.currentTime + 0.05, sour || 0, !!final), deathSting: () => deathSting(musicDest, ac.currentTime + 0.05),
    setCue, stopMusic, update, duck, music: M, SOUR_AT,
  };
}
