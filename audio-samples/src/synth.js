/* Overthink Survivors — coded SFX, music box and fanfare.
   Web Audio port of samples/src/synth.py. No recorded samples, no libraries. */
(function (root) {
  const MIDI = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function now(ac) { return ac.currentTime; }

  function envGain(ac, start, peak, a, d, s, r, dur) {
    const g = ac.createGain();
    const t0 = start;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + a);
    g.gain.exponentialRampToValueAtTime(Math.max(peak * s, 0.0002), t0 + a + d);
    const relAt = t0 + Math.max(a + d, dur - r);
    g.gain.setValueAtTime(Math.max(peak * s, 0.0002), relAt);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    return g;
  }

  function osc(ac, dest, type, freq, t0, dur, gain, a, d, s, r, scoopFrom) {
    const o = ac.createOscillator();
    o.type = type;
    if (scoopFrom) {
      o.frequency.setValueAtTime(freq * scoopFrom, t0);
      o.frequency.exponentialRampToValueAtTime(freq, t0 + 0.03);
    } else {
      o.frequency.setValueAtTime(freq, t0);
    }
    const g = envGain(ac, t0, gain, a || 0.01, d || 0.05, s == null ? 0.7 : s, r || 0.08, dur);
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.02);
    return o;
  }

  function noiseBuf(ac, dur) {
    const n = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function noiseBurst(ac, dest, t0, dur, gain, hpHz, lpHz) {
    const src = ac.createBufferSource();
    src.buffer = noiseBuf(ac, dur);
    let node = src;
    if (hpHz) {
      const hp = ac.createBiquadFilter();
      hp.type = "highpass"; hp.frequency.value = hpHz;
      node.connect(hp); node = hp;
    }
    if (lpHz) {
      const lp = ac.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.value = lpHz;
      node.connect(lp); node = lp;
    }
    const g = envGain(ac, t0, gain, 0.004, dur * 0.25, 0.4, dur * 0.4, dur);
    node.connect(g); g.connect(dest);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  function tine(ac, dest, freq, t0, dur, gain, inh) {
    const partials = [
      [1.0, 1.0],
      [2.0 + 0.003 * (inh || 1), 0.38],
      [2.99, 0.18],
      [4.04 + 0.03 * ((inh || 1) - 1), 0.09],
      [5.16, 0.04],
    ];
    partials.forEach(([mul, amp]) => {
      const o = ac.createOscillator();
      o.type = "sine";
      o.frequency.value = freq * mul;
      const g = ac.createGain();
      const peak = gain * amp;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + 0.003);
      const tau = 0.55 * Math.pow(400 / freq, 0.35) / Math.pow(mul, 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(dur, tau * 4));
      o.connect(g); g.connect(dest);
      o.start(t0); o.stop(t0 + dur);
    });
  }

  function brass(ac, dest, freq, t0, dur, gain, sourCents) {
    const f = freq * Math.pow(2, (sourCents || 0) / 1200);
    [1, 0.7, 2, 0.18, 3, 0.42, 5, 0.22, 7, 0.1].reduce((_, h, i, arr) => {
      if (i % 2) return _;
      osc(ac, dest, "sine", f * h, t0, dur, gain * arr[i + 1], 0.018, 0.06, 0.72, Math.min(0.12, dur * 0.28), 0.86);
    }, 0);
  }

  function sparkle(ac, dest, freq, t0, dur, gain) {
    osc(ac, dest, "sine", freq, t0, dur, gain, 0.002, 0.05, 0.3, 0.2);
    osc(ac, dest, "sine", freq * 2.003, t0, dur * 0.8, gain * 0.4, 0.002, 0.04, 0.2, 0.15);
  }

  function tick(ac, dest, t0, gain) {
    const o = ac.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(1900, t0);
    o.frequency.exponentialRampToValueAtTime(1100, t0 + 0.06);
    const g = envGain(ac, t0, gain, 0.0008, 0.01, 0.2, 0.04, 0.09);
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + 0.1);
    noiseBurst(ac, dest, t0, 0.03, gain * 0.35, 2500, 8000);
  }

  function stamp(ac, dest, t0, gain) {
    const o = ac.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(140, t0);
    o.frequency.exponentialRampToValueAtTime(72, t0 + 0.16);
    const g = envGain(ac, t0, gain, 0.002, 0.04, 0.25, 0.08, 0.22);
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + 0.24);
    noiseBurst(ac, dest, t0, 0.06, gain * 0.35, 400, 1800);
  }

  function whoosh(ac, dest, t0, dur, startF, endF, gain) {
    const src = ac.createBufferSource();
    src.buffer = noiseBuf(ac, dur);
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 2.2;
    bp.frequency.setValueAtTime(startF, t0);
    bp.frequency.exponentialRampToValueAtTime(Math.max(endF, 60), t0 + dur);
    const g = envGain(ac, t0, gain, dur * 0.18, dur * 0.25, 0.5, dur * 0.4, dur);
    src.connect(bp); bp.connect(g); g.connect(dest);
    src.start(t0); src.stop(t0 + dur + 0.02);
    const w = ac.createOscillator();
    w.type = "sine";
    w.frequency.setValueAtTime(startF, t0);
    w.frequency.exponentialRampToValueAtTime(Math.max(endF, 60), t0 + dur);
    const wg = envGain(ac, t0, gain * 0.12, dur * 0.1, dur * 0.2, 0.4, dur * 0.4, dur);
    w.connect(wg); wg.connect(dest);
    w.start(t0); w.stop(t0 + dur + 0.02);
  }

  function thunk(ac, dest, t0, gain) {
    const o = ac.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(90, t0);
    o.frequency.exponentialRampToValueAtTime(48, t0 + 0.25);
    const g = envGain(ac, t0, gain, 0.002, 0.05, 0.3, 0.12, 0.32);
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + 0.34);
    const p = ac.createOscillator();
    p.type = "sine";
    p.frequency.setValueAtTime(220, t0);
    p.frequency.exponentialRampToValueAtTime(90, t0 + 0.12);
    const pg = envGain(ac, t0, gain * 0.5, 0.001, 0.03, 0.2, 0.06, 0.16);
    p.connect(pg); pg.connect(dest);
    p.start(t0); p.stop(t0 + 0.18);
    noiseBurst(ac, dest, t0, 0.05, gain * 0.3, 400, 3000);
  }

  function iceCrack(ac, dest, t0, gain) {
    noiseBurst(ac, dest, t0, 0.04, gain * 0.5, 2000, 9000);
    [2400, 3700, 5100, 1550].forEach((f, i) => {
      osc(ac, dest, "sine", f, t0, 0.12 - i * 0.01, gain * (0.35 - i * 0.05), 0.0008, 0.02, 0.2, 0.06);
    });
  }

  function snareHit(ac, dest, t0, gain) {
    const o = ac.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(210, t0);
    o.frequency.exponentialRampToValueAtTime(160, t0 + 0.05);
    const g = envGain(ac, t0, gain * 0.4, 0.001, 0.015, 0.2, 0.03, 0.08);
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + 0.09);
    noiseBurst(ac, dest, t0, 0.07, gain * 0.85, 1800, 9000);
  }

  function snareRoll(ac, dest, t0, dur, hits, gain, accel) {
    for (let i = 0; i < hits; i++) {
      const u = i / Math.max(hits - 1, 1);
      const t = t0 + Math.pow(u, accel ? 0.75 : 1) * dur;
      const v = gain * (0.25 + 0.75 * u);
      snareHit(ac, dest, t, v);
    }
  }

  function cymbal(ac, dest, t0, dur, gain) {
    const src = ac.createBufferSource();
    src.buffer = noiseBuf(ac, dur);
    const hp = ac.createBiquadFilter();
    hp.type = "highpass"; hp.frequency.value = 600;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(hp);
    [340, 510, 740, 1100, 1600, 2400, 3700, 5200].forEach((f, i) => {
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = f;
      bp.Q.value = 8 - i * 0.3;
      hp.connect(bp);
      const gg = ac.createGain();
      gg.gain.value = 0.2;
      bp.connect(gg); gg.connect(g);
    });
    g.connect(dest);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  function panDest(ac, dest, pan) {
    const p = ac.createStereoPanner();
    p.pan.value = pan;
    p.connect(dest);
    return p;
  }

  const recipes = {
    "card-deal": (ac, dest, t0) => {
      whoosh(ac, dest, t0, 0.16, 1800, 700, 0.35);
      noiseBurst(ac, dest, t0 + 0.04, 0.1, 0.4, 800, 2500);
      noiseBurst(ac, dest, t0 + 0.11, 0.09, 0.28, 800, 2500);
    },
    "card-flip": (ac, dest, t0) => {
      whoosh(ac, dest, t0, 0.14, 900, 2400, 0.45);
      noiseBurst(ac, dest, t0 + 0.09, 0.1, 0.35, 800, 2500);
      tick(ac, dest, t0 + 0.12, 0.7);
    },
    "card-pick-stamp": (ac, dest, t0) => {
      stamp(ac, dest, t0, 0.9);
      tick(ac, dest, t0 + 0.015, 0.35);
    },
    "gem-pickup-chime": (ac, dest, t0) => {
      sparkle(ac, dest, MIDI(81), t0, 0.45, 0.35);
      sparkle(ac, dest, MIDI(88), t0 + 0.05, 0.5, 0.28);
      sparkle(ac, dest, MIDI(93), t0 + 0.1, 0.4, 0.18);
    },
    "level-up-ding": (ac, dest, t0) => {
      [72, 76, 79, 84].forEach((n, i) => sparkle(ac, dest, MIDI(n), t0 + i * 0.07, 0.7, 0.32));
    },
    "cleaver-swing-whoosh": (ac, dest, t0) => {
      whoosh(ac, dest, t0, 0.28, 2600, 420, 0.7);
      osc(ac, dest, "sine", 3200, t0 + 0.02, 0.18, 0.12, 0.004, 0.04, 0.2, 0.08, null);
    },
    "cleave-hit-thunk": (ac, dest, t0) => {
      thunk(ac, dest, t0, 0.9);
      tick(ac, dest, t0 + 0.008, 0.25);
    },
    "freeze": (ac, dest, t0) => {
      whoosh(ac, dest, t0, 0.55, 3200, 900, 0.45);
      noiseBurst(ac, dest, t0, 0.7, 0.2, 2400, 9000);
      iceCrack(ac, dest, t0 + 0.16, 0.7);
      iceCrack(ac, dest, t0 + 0.28, 0.5);
      iceCrack(ac, dest, t0 + 0.4, 0.8);
      sparkle(ac, dest, MIDI(100), t0 + 0.42, 0.35, 0.12);
    },
    "music-box-clean": (ac, dest, t0) => musicBox(ac, dest, t0, false),
    "music-box-detuned-room3": (ac, dest, t0) => musicBox(ac, dest, t0, true),
    "fanfare-t1-tiny": (ac, dest, t0) => {
      tick(ac, dest, t0, 0.8);
      sparkle(ac, dest, MIDI(96), t0 + 0.04, 0.32, 0.35);
      sparkle(ac, dest, MIDI(103), t0 + 0.07, 0.28, 0.22);
    },
    "fanfare-t2-small": (ac, dest, t0) => {
      stamp(ac, dest, t0, 0.8);
      brass(ac, dest, MIDI(72), t0 + 0.05, 0.16, 0.18);
      brass(ac, dest, MIDI(76), t0 + 0.12, 0.16, 0.2);
      brass(ac, dest, MIDI(79), t0 + 0.19, 0.28, 0.22);
    },
    "fanfare-t3-medium": (ac, dest, t0) => fanfareT3(ac, dest, t0, false),
    "fanfare-t3-soured": (ac, dest, t0) => fanfareT3(ac, dest, t0, true),
    "fanfare-t4-big": (ac, dest, t0) => {
      snareRoll(ac, dest, t0, 0.22, 7, 0.4, true);
      const phrase = [[67, 0.12], [72, 0.12], [76, 0.12], [79, 0.14], [84, 0.18], [88, 0.14], [84, 0.12], [79, 0.12], [84, 0.7]];
      let t = t0 + 0.16;
      phrase.forEach(([n, d]) => {
        brass(ac, dest, MIDI(n), t, d + 0.06, 0.2);
        if (d >= 0.14) brass(ac, dest, MIDI(n + 4), t, d + 0.04, 0.08);
        t += d;
      });
      cymbal(ac, dest, t - 0.7, 1.7, 0.35);
      brass(ac, dest, MIDI(60), t - 0.7, 0.85, 0.1);
      brass(ac, dest, MIDI(67), t - 0.7, 0.85, 0.1);
      brass(ac, dest, MIDI(72), t - 0.7, 0.85, 0.12);
    },
    "fanfare-t5-huge": (ac, dest, t0) => fanfareT5(ac, dest, t0, false),
    "fanfare-t5-soured": (ac, dest, t0) => fanfareT5(ac, dest, t0, true),
  };

  function musicBox(ac, dest, t0, detune) {
    const bars = [
      [[81, 1], [83, 0.5], [84, 0.5], [81, 1]],
      [[79, 1], [77, 0.5], [76, 0.5], [77, 1]],
      [[84, 1], [83, 0.5], [81, 0.5], [79, 1]],
      [[77, 2], [76, 1]],
      [[74, 1], [76, 0.5], [77, 0.5], [81, 1]],
      [[79, 1], [77, 0.5], [76, 0.5], [72, 1]],
      [[74, 0.5], [76, 0.5], [77, 1], [79, 1]],
      [[81, 2], [84, 1]],
    ];
    const bass = [57, 53, 60, 53, 50, 48, 50, 57];
    const bpm0 = 88, bpm1 = detune ? 70 : 88, total = 24;
    function timeAt(beat) {
      if (Math.abs(bpm1 - bpm0) < 1e-6) return beat * 60 / bpm0;
      const k = (bpm1 - bpm0) / total;
      return 60 / k * Math.log((bpm0 + k * beat) / bpm0);
    }
    let beat = 0;
    bars.forEach((bar, bi) => {
      const bstart = t0 + timeAt(beat);
      tine(ac, dest, MIDI(bass[bi]) * (detune ? Math.pow(2, -12 / 1200) : 1), bstart, 1.6, 0.08, detune ? 1.4 : 1);
      tick(ac, dest, bstart, detune ? 0.08 : 0.05);
      bar.forEach(([note, beats], ni) => {
        const tt = t0 + timeAt(beat);
        const dur = Math.max(0.35, timeAt(beat + beats) - timeAt(beat) + 0.85);
        if (!(detune && bi === 2 && ni === 0)) {
          const cents = detune ? -8 - 8 * (beat / total) : 0;
          const f = MIDI(note) * Math.pow(2, cents / 1200);
          tine(ac, dest, f, tt, dur, 0.28, detune ? 1.5 : 1);
          tine(ac, dest, f * 2, tt, dur * 0.7, 0.06, 1.1);
        }
        beat += beats;
      });
    });
  }

  function fanfareT3(ac, dest, t0, sour) {
    snareRoll(ac, dest, t0, 0.38, 11, 0.55, true);
    const notes = [72, sour ? 75 : 76, 79, 84];
    const durs = [0.12, 0.12, 0.12, sour ? 0.85 : 0.55];
    let t = t0 + 0.32;
    notes.forEach((n, i) => {
      const stretch = sour ? 1 + 0.15 * i : 1;
      const d = durs[i] * stretch;
      const cents = (sour && i === 1 ? -35 : 0) + (sour && i === 3 ? -40 : 0);
      brass(ac, dest, MIDI(n) * Math.pow(2, cents / 1200), t, d, 0.22, sour ? 0.8 : 0);
      if (i === 3) {
        brass(ac, dest, MIDI(sour ? 66 : 67), t, d, 0.1, sour ? 0.5 : 0);
        if (sour) {
          tine(ac, dest, MIDI(n) * Math.pow(2, -40 / 1200), t + d * 0.35, 1.6, 0.22, 1.7);
          tine(ac, dest, MIDI(75) * 2, t + d * 0.5, 1.4, 0.12, 1.8);
        }
      }
      t += d * (sour ? 0.85 : 0.92);
    });
  }

  function fanfareT5(ac, dest, t0, sour) {
    const rollDur = sour ? 1.85 : 1.55;
    snareRoll(ac, dest, t0, rollDur, sour ? 32 : 36, 0.7, true);
    const o = ac.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(70, t0);
    o.frequency.exponentialRampToValueAtTime(48, t0 + rollDur);
    const g = envGain(ac, t0, 0.15, 0.2, 0.4, 0.7, 0.3, rollDur + 0.2);
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + rollDur + 0.3);
    const phrase = [[67, 0.16], [72, 0.16], [76, 0.16], [79, 0.2], [84, 0.18], [76, 0.14], [79, 0.14], [84, 0.22], [88, 0.16], [79, 0.14], [84, 0.16], [91, 0.22], [96, 0.9]];
    let t = t0 + rollDur - 0.05;
    phrase.forEach(([n, d], i) => {
      let note = n, cents = 0, dur = d;
      if (sour) {
        if (n === 76 || n === 88) note = n - 1;
        if (n === 91) note = 90;
        cents = -18 - i * 2;
        dur = d * (1 + 0.08 * i);
      }
      const vel = sour && i >= 8 ? 0.1 : 0.2;
      brass(ac, dest, MIDI(note) * Math.pow(2, cents / 1200), t, dur + 0.08, vel, sour ? 1.2 : 0);
      if (sour && i >= 9) tine(ac, dest, MIDI(note) * Math.pow(2, cents / 1200), t + 0.02, Math.min(1.8, dur + 1), 0.18, 1.5 + 0.1 * i);
      t += dur;
    });
    if (sour) {
      const end = t - 0.15;
      [72, 75, 80, 84].forEach((n, j) => tine(ac, dest, MIDI(n) * Math.pow(2, -25 / 1200), end + j * 0.28, 1.8, 0.16, 1.8));
    } else {
      cymbal(ac, dest, t - 0.9, 2.2, 0.4);
      [48, 60, 67, 72, 79, 84].forEach((n) => brass(ac, dest, MIDI(n), t - 0.9, 1.1, 0.1));
    }
  }

  let ctx = null, master = null, active = [];

  function ac() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function stop() {
    if (!ctx) return;
    try {
      const neu = ctx.createGain();
      neu.gain.value = 0.85;
      neu.connect(ctx.destination);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.03);
      const old = master;
      master = neu;
      setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 80);
    } catch (e) {}
  }

  function play(id) {
    const fn = recipes[id];
    if (!fn) throw new Error("unknown recipe " + id);
    const context = ac();
    stop();
    // tiny delay so the mute ramp can finish
    const t0 = context.currentTime + 0.04;
    fn(context, master, t0);
    return t0;
  }

  root.OverthinkAudio = { play, stop, recipes: Object.keys(recipes) };
})(window);
