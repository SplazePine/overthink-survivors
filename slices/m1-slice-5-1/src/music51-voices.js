// Overthink Survivors slice 5.1: Web Audio voices for the FAST music box (copied from the step-1 sample samples/src/music51/music51-voices.js, unchanged below). Coded only: oscillators + filtered noise.
// playEvents(ac, dest, events, t0) schedules a whole list; a live game would feed it bar by bar. Mirrors render_music51.py voice for voice.
const PARTIALS = [[1, 1], [2, 0.38], [2.99, 0.18], [4.04, 0.09], [5.16, 0.04]];
export function makeVoices(ac, seed) {
  let s = seed || 1; const rnd = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const NB = ac.createBuffer(1, Math.floor(ac.sampleRate * 2.5), ac.sampleRate); { const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const exp = (g, t0, peak, atk, tau, dur) => { g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(Math.max(peak, 0.0002), t0 + atk); g.gain.setTargetAtTime(0.0001, t0 + atk, tau); g.gain.setValueAtTime(0.0001, t0 + dur); };
  const out = (dest, pan) => { const p = ac.createStereoPanner(); p.pan.value = pan || 0; p.connect(dest); return p; };
  const noiseNode = (t0, dur, filt) => { const n = ac.createBufferSource(); n.buffer = NB; let node = n; for (const [type, f, q] of filt) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; node.connect(b); node = b; } n.start(t0, rnd() * (NB.duration - dur - 0.1), dur + 0.02); return node; };
  const tine = (dest, e, t0) => {
    const f0 = e.f * Math.pow(2, (e.cents || 0) / 1200), pk = e.pluck || 1, inh = e.inh || 1, pan = out(dest, e.pan), dur = e.dur;
    let wowOsc = null, wowGain = null;
    if (e.wow) { wowOsc = ac.createOscillator(); wowOsc.frequency.value = e.rate || 0.4; wowGain = ac.createGain(); wowGain.gain.value = e.wow; wowOsc.connect(wowGain); wowOsc.start(t0); wowOsc.stop(t0 + dur + 0.1); }
    PARTIALS.forEach(([mul, amp]) => {
      const m = mul + (mul === 2 ? 0.003 * inh : mul > 4 ? 0.03 * (inh - 1) : 0), tau = 0.55 * Math.pow(400 / e.f, 0.35) / Math.pow(mul, 0.6) / pk;
      const o = ac.createOscillator(); o.frequency.value = f0 * m; if (wowGain) wowGain.connect(o.detune);
      const g = ac.createGain(); exp(g, t0, 0.55 * e.vel * amp, 0.0015, tau / 3, dur); o.connect(g); g.connect(pan); o.start(t0); o.stop(t0 + dur + 0.02);
    });
    const c = noiseNode(t0, 0.05, [["highpass", 2000]]), cg = ac.createGain(); exp(cg, t0, 0.55 * e.vel * 0.08 * 0.6, 0.0004, 0.004, 0.05); c.connect(cg); cg.connect(pan);
  };
  const bass = (dest, e, t0) => {
    const f0 = e.f * Math.pow(2, (e.cents || 0) / 1200), pan = out(dest, e.pan), lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1300; lp.connect(pan);
    const o = ac.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(f0 * 1.35, t0); o.frequency.exponentialRampToValueAtTime(f0, t0 + 0.03);
    const o2 = ac.createOscillator(); o2.frequency.setValueAtTime(f0 * 2.7, t0); o2.frequency.exponentialRampToValueAtTime(f0 * 2, t0 + 0.03);
    const g = ac.createGain(), g2 = ac.createGain(); exp(g, t0, 0.5 * e.vel * 0.8, 0.002, 0.034, e.dur); exp(g2, t0, 0.5 * e.vel * 0.22, 0.002, 0.034, e.dur);
    o.connect(g); o2.connect(g2); g.connect(lp); g2.connect(lp); o.start(t0); o2.start(t0); o.stop(t0 + e.dur + 0.02); o2.stop(t0 + e.dur + 0.02);
  };
  const hat = (dest, e, t0) => { const pan = out(dest, e.pan), n = noiseNode(t0, 0.06, [["highpass", 6500]]), g = ac.createGain(); exp(g, t0, 0.38 * e.vel * 0.6, 0.0003, 0.004, 0.06); n.connect(g); g.connect(pan); };
  const tick = (dest, e, t0) => { const pan = out(dest, e.pan), o = ac.createOscillator(); o.frequency.value = 3900; const g = ac.createGain(); exp(g, t0, 0.45 * e.vel * 0.8, 0.0003, 0.0025, 0.07); o.connect(g); g.connect(pan); o.start(t0); o.stop(t0 + 0.08);
    const n = noiseNode(t0, 0.07, [["highpass", 5000]]), ng = ac.createGain(); exp(ng, t0, 0.45 * e.vel * 0.5 * 0.6, 0.0002, 0.0035, 0.07); n.connect(ng); ng.connect(pan); };
  const tock = (dest, e, t0) => { const pan = out(dest, e.pan); [[1180, 1], [2480, 0.35]].forEach(([f, a]) => { const o = ac.createOscillator(); o.frequency.value = f; const g = ac.createGain(); exp(g, t0, 0.4 * e.vel * a, 0.0004, 0.008, 0.12); o.connect(g); g.connect(pan); o.start(t0); o.stop(t0 + 0.13); });
    const n = noiseNode(t0, 0.1, [["bandpass", 1800, 2]]), ng = ac.createGain(); exp(ng, t0, 0.4 * e.vel * 0.4 * 0.6, 0.0002, 0.0035, 0.1); n.connect(ng); ng.connect(pan); };
  const ratchet = (dest, e, t0) => { const o = ac.createOscillator(); o.type = "square"; o.frequency.value = e.f; const g = ac.createGain(); exp(g, t0, 0.05, 0.0005, 0.004, 0.03); o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + 0.04);
    const n = noiseNode(t0, 0.03, [["highpass", 2000]]), ng = ac.createGain(); exp(ng, t0, 0.05 * 0.6, 0.0004, 0.0035, 0.03); n.connect(ng); ng.connect(dest); };
  const creak = (dest, e, t0) => { const o = ac.createOscillator(); o.frequency.setValueAtTime(e.f, t0); o.frequency.linearRampToValueAtTime(140, t0 + e.dur); const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.08, t0 + 0.05); g.gain.setTargetAtTime(0.0001, t0 + 0.05, 0.17); g.gain.setValueAtTime(0.0001, t0 + e.dur); o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + e.dur + 0.02);
    const n = noiseNode(t0, e.dur, [["bandpass", 800, 1.5]]), ng = ac.createGain(); ng.gain.setValueAtTime(0.0001, t0); ng.gain.linearRampToValueAtTime(0.05 * 0.6, t0 + 0.04); ng.gain.setTargetAtTime(0.0001, t0 + 0.04, 0.14); n.connect(ng); ng.connect(dest); };
  return { riff: tine, spark: tine, ring: tine, bass, hat, tick, tock, ratchet, creak };
}
export function playEvents(ac, dest, spec, t0, seed) { const V = makeVoices(ac, seed); const master = ac.createGain(); master.gain.value = 0.8; master.connect(dest); dest = master; /* 0.8 master: the raw sum of the busiest clip peaks a little over 1.0 */ for (const e of spec.events) { const f = V[e.v]; if (f) f(dest, e, t0 + e.t); } return spec.duration; }
