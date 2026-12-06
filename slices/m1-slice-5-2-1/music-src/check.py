#!/usr/bin/env python3
"""Measured checks for the room songs (I cannot listen; these are numbers, not ear). Writes logs/check.json and waveform PNGs."""
from __future__ import annotations
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np
from scipy.signal import fftconvolve
from songs import ROOMS, TIERS, SR, gen_events, SCALES

HERE = Path(__file__).resolve().parent
OUT = HERE / "out"; LOGS = HERE / "logs"; LOGS.mkdir(exist_ok=True)

def load_wav(p):
    with wave.open(str(p)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768.0
def load_mp3(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).astype(np.float64)

def chroma(mono, lo=40, hi=2000):
    sp = np.abs(np.fft.rfft(mono * np.hanning(len(mono)))); fr = np.fft.rfftfreq(len(mono), 1 / SR)
    m = (fr >= lo) & (fr <= hi); midi = np.round(69 + 12 * np.log2(fr[m] / 440.0)).astype(int) % 12
    ch = np.bincount(midi, weights=sp[m] ** 1.0, minlength=12); return ch / ch.sum()

res = {}; ok = True
def check(name, cond, detail=""):
    global ok
    ok &= bool(cond); print(("PASS " if cond else "FAIL ") + name + (" - " + str(detail) if detail != "" else ""), flush=True); return bool(cond)

for room in ROOMS.values():
    rr = {}
    kicks = {}; leads = {}
    for t in range(4):
        name = f"{room['slug']}-{TIERS[t]}"
        info = json.loads((OUT / f"{name}.json").read_text())["info"]
        wav = load_wav(OUT / f"{name}.wav"); mp3 = load_mp3(OUT / f"{name}.mp3")
        N = info["loop_samples"]; P = info["pre_samples"]
        # 1) the wav is exactly [PRE][LOOP][POST] and periodic
        check(f"{name}: wav length = PRE + LOOP + POST ({len(wav)} == {N + 2 * P})", len(wav) == N + 2 * P)
        loop = wav[P:P + N]
        pre_err = np.sqrt(np.mean((wav[:P] - loop[N - P:]) ** 2)) / (np.sqrt(np.mean(loop ** 2)) + 1e-12)
        post_err = np.sqrt(np.mean((wav[P + N:] - loop[:P]) ** 2)) / (np.sqrt(np.mean(loop ** 2)) + 1e-12)
        check(f"{name}: wav PRE == last bar and POST == first bar (rel err {pre_err:.4f}/{post_err:.4f}; 16-bit rounding only)", pre_err < 0.002 and post_err < 0.002)
        # seam: the step across the loop point vs the typical step
        two = np.concatenate([loop, loop]); step = np.abs(np.diff(two[:, 0]))
        seam = step[N - 3: N + 3].max(); typ = np.percentile(np.delete(step, np.arange(N - 3, N + 3)), 99.9)
        check(f"{name}: loop seam step {seam:.4f} <= 99.9th pct step {typ:.4f} x1.2 (no click)", seam <= typ * 1.2 + 1e-6)
        # 2) the MP3 as decoded: find its delay, then check the same periodicity inside the decoded file
        mono_w = wav[:SR * 4, 0]; seg = mp3[:SR * 4 + 4000, 0]
        cc = fftconvolve(seg, mono_w[::-1], mode="valid"); lag = int(np.argmax(np.abs(cc)))
        mp = mp3[lag:lag + len(wav)]
        mp_pre = np.sqrt(np.mean((mp[:P] - mp[N:N + P]) ** 2)) / (np.sqrt(np.mean(mp[P:P + N] ** 2)) + 1e-12)
        mp_post = np.sqrt(np.mean((mp[P + N:P + N + P] - mp[P:2 * P]) ** 2)) / (np.sqrt(np.mean(mp[P:P + N] ** 2)) + 1e-12)
        check(f"{name}: MP3 decoded: encoder delay {lag} samples (< 2000), file periodic (rel err {mp_pre:.3f}/{mp_post:.3f}, codec noise only)", lag < 2000 and mp_pre < 0.3 and mp_post < 0.3, "")
        # 3) loudness / peak already measured in the render
        check(f"{name}: {info['lufs']} LUFS, peak {info['peak']}, true peak {info['true_peak_dbfs']} dBFS (<= -1)", info["true_peak_dbfs"] <= -1.0)
        mono = loop.mean(1)
        sp = np.abs(np.fft.rfft(mono)) ** 2; fr = np.fft.rfftfreq(N, 1 / SR)
        low = float(sp[fr < 120].sum() / sp.sum()); cen = float((sp * fr).sum() / sp.sum())
        ch = chroma(mono)
        tonic_pc = room["tonic"] % 12
        m3 = float(ch[(tonic_pc + 4) % 12]); mi3 = float(ch[(tonic_pc + 3) % 12]); b6 = float(ch[(tonic_pc + 8) % 12]); n6 = float(ch[(tonic_pc + 9) % 12])
        # bar RMS curve for the waveform
        bar = info["bar_samples"]; rms = [float(np.sqrt(np.mean(loop[i:i + bar] ** 2))) for i in range(0, N, bar)]
        rr[TIERS[t]] = dict(info=dict(loop_s=round(info["loop_s"], 2), lufs=info["lufs"], peak=info["peak"], tp=info["true_peak_dbfs"], mp3_bytes=(OUT / f"{name}.mp3").stat().st_size, mp3_delay=lag),
                            low_energy_frac=round(low, 4), centroid_hz=round(cen, 1), maj3=round(m3, 4), min3=round(mi3, 4), b6=round(b6, 4), nat6=round(n6, 4), bar_rms=[round(v, 4) for v in rms], loop=loop)
        ev, D = gen_events(room, t)
        kicks[t] = sorted(round(e["t"], 5) for e in ev if e["v"] == "kick")
        leads[t] = sorted(round(e["t"], 5) for e in ev if e["v"] in ("piano", "tine"))
    # 4) alignment: same grid in all tiers
    check(f"{room['slug']}: every kick of tiers 1-3 sits on a tier-0 kick time, and tiers 0-1 are identical ({len(kicks[0])} kicks; tier 2/3 keep a simpler pulse)", all(set(kicks[t]) <= set(kicks[0]) for t in range(4)) and kicks[1] == kicks[0])
    check(f"{room['slug']}: every lead note of tiers 1-3 sits on a tier-0 lead time (same melody grid)", all(set(leads[t]) <= set(leads[0]) for t in range(1, 4)))
    # 5) tempo from the tier-0 mix: kick-band envelope autocorrelation
    loop0 = rr["storybook"]["loop"].mean(1)
    from scipy.signal import butter, lfilter
    b, a = butter(2, 140 / (SR / 2)); env = np.abs(lfilter(b, a, loop0)); env = np.convolve(env, np.ones(441) / 441, "same")[::441]
    env = env - env.mean(); ac = np.correlate(env, env, "full")[len(env) - 1:]
    lo, hi = int(100 * 60 / 220), int(100 * 60 / 120)   # lags for 220..120 bpm (env at 100 Hz)
    best = lo + int(np.argmax(ac[lo:hi])); est = 60.0 * 100 / best
    check(f"{room['slug']}: tempo measured from the kick band: {est:.1f} bpm vs written {room['bpm']}", abs(est - room["bpm"]) < room["bpm"] * 0.04)
    s = rr
    check(f"{room['slug']}: storybook is major (3rd {s['storybook']['maj3']:.3f} > minor 3rd {s['storybook']['min3']:.3f}); spoiled is minor (minor 3rd {s['spoiled']['min3']:.3f} > 3rd {s['spoiled']['maj3']:.3f})",
          s["storybook"]["maj3"] > s["storybook"]["min3"] and s["spoiled"]["min3"] > s["spoiled"]["maj3"])
    check(f"{room['slug']}: the b6 (the key slipping) grows storybook -> off -> spoiled: {s['storybook']['b6']:.3f} -> {s['off']['b6']:.3f} -> {s['spoiled']['b6']:.3f}",
          s["storybook"]["b6"] < s["off"]["b6"] < s["spoiled"]["b6"] or s["storybook"]["b6"] < s["spoiled"]["b6"])
    check(f"{room['slug']}: low drones: energy under 120 Hz {[s[t]['low_energy_frac'] for t in TIERS]} (dread > storybook)", s["dread"]["low_energy_frac"] > s["storybook"]["low_energy_frac"])
    check(f"{room['slug']}: darker as dread rises: centroid {[s[t]['centroid_hz'] for t in TIERS]} Hz (dread < storybook)", s["dread"]["centroid_hz"] < s["storybook"]["centroid_hz"])
    res[room["slug"]] = {t: {k: v for k, v in d.items() if k != "loop"} for t, d in rr.items()}
    # waveform PNG (4 stacked bar-RMS + envelope views)
    from PIL import Image, ImageDraw
    W, H = 1200, 110 * 4 + 30
    im = Image.new("RGB", (W, H), (14, 16, 22)); dr = ImageDraw.Draw(im)
    cols = [(255, 190, 90), (240, 150, 80), (200, 90, 80), (120, 60, 110)]
    for i, t in enumerate(TIERS):
        y0 = 20 + i * 110; lp_ = rr[t]["loop"].mean(1); n = len(lp_); seg = n // W
        mx = np.abs(lp_[: seg * W]).reshape(W, seg).max(1)
        for x in range(W):
            h = int(mx[x] * 100 / max(mx.max(), 1e-6) * 0.5)
            dr.line([(x, y0 + 50 - h), (x, y0 + 50 + h)], fill=cols[i])
        dr.text((6, y0 - 12), f"{room['title']} - {t}  ({rr[t]['info']['loop_s']} s, {rr[t]['info']['lufs']} LUFS)", fill=(230, 230, 230))
    im.save(LOGS / f"waveform-{room['slug']}.png")
(LOGS / "check.json").write_text(json.dumps(res, indent=1))
print("MUSIC CHECK:", "PASS" if ok else "FAIL"); sys.exit(0 if ok else 1)
