#!/usr/bin/env python3
"""Render the three room songs x four dread tiers (slice 5.2.1). 100% coded; ffmpeg only packs WAV -> MP3 and measures loudness.

Every file is  [PRE one bar] [LOOP] [POST one bar], where PRE is the last bar of the loop and POST is the first bar of the loop
(the loop is rendered circularly, so the file is a slice of an endless, periodic signal). The game loops the window
[PRE, PRE + LOOP] with AudioBufferSourceNode.loopStart / loopEnd, so any MP3 encoder delay only shifts the window inside the file
and the loop stays seamless. The four tiers of a room share the same grid, so they stay in step and can crossfade.
"""
from __future__ import annotations

import json
import subprocess
import sys
import time
import wave
from pathlib import Path

import numpy as np
from scipy.signal import fftconvolve

import voices as V
from songs import ROOMS, TIERS, TIER, SR, gen_events

HERE = Path(__file__).resolve().parent
OUT = HERE / "out"
GAIN = dict(piano=1.0, tine=0.9, tine_dbl=0.8, trumpet=0.8, saw=0.7, arp=0.8, bass=1.0, pad=0.9, bell=0.7, dbell=0.8, drone=0.9,
            riser=0.8, kick=0.95, snare=0.8, thud=0.9, hat=0.55, hat_open=0.5, tom=0.7, crash=0.5)
WET = dict(piano=0.20, tine=0.30, tine_dbl=0.3, trumpet=0.2, saw=0.12, arp=0.10, bass=0.0, pad=0.35, bell=0.4, dbell=0.5, drone=0.08,
           riser=0.3, kick=0.0, snare=0.10, thud=0.12, hat=0.03, hat_open=0.06, tom=0.12, crash=0.2)


def stereo(x, pan):
    ang = (pan + 1.0) * 0.25 * np.pi
    return np.stack([x * np.cos(ang), x * np.sin(ang)], 1)


def place_wrap(buf, t, sig, pan, gain):
    N = len(buf); s = stereo(np.asarray(sig, dtype=np.float64) * gain, pan)
    i = int(round(t * SR)) % N
    n = len(s)
    if n >= N:
        s = s[:N]; n = N
    j = min(N, i + n)
    buf[i:j] += s[: j - i]
    if j - i < n:
        buf[: n - (j - i)] += s[j - i:]


def reverb_ir(seed=7, secs=1.5):
    g = np.random.default_rng(seed); n = int(secs * SR); t = np.arange(n) / SR
    out = []
    for _ in range(2):
        x = g.standard_normal(n) * np.exp(-t / 0.38)
        x = V.lp(x, 6500); x[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
        out.append(x)
    ir = np.stack(out, 1); ir /= np.sqrt(np.sum(ir ** 2, axis=0, keepdims=True)) + 1e-9
    return ir


def synth_event(e, P, D, DR, cache, rng):
    v = e["v"]
    if v == "miss":
        return None
    dark = P["dark"]
    def det(scale=1.0, wob=1.0):
        return P["detune"] * scale + (rng.normal(0, P["wobble"] * wob) if P["wobble"] else 0.0)
    if v in ("piano", "tine"):
        f = V.cents(V.midi(e["midi"]), det())
        key = (v, round(f, 1), round(e["dur"], 3), round(e["vel"], 2))
        if key not in cache:
            if v == "piano":
                y = V.piano(f, e["dur"], e["vel"])
                if P["lp_lead"]:
                    y = V.lp(y, P["lp_lead"])
            else:
                y = V.tine(f, max(e["dur"], 0.45), e["vel"], 1.0 + 0.9 * dark)
            cache[key] = y
        return cache[key]
    if v == "tine_dbl":
        f = V.cents(V.midi(e["midi"]), det(1.0))
        key = (v, round(f, 1), round(e["dur"], 2), round(e["vel"], 2))
        if key not in cache:
            cache[key] = V.tine(f, e["dur"] + 0.2, e["vel"], 1.0 + 0.9 * dark)
        return cache[key]
    if v in ("trumpet", "saw"):
        f = V.cents(V.midi(e["midi"]), det(0.5, 0.5))
        key = (v, round(f, 1), round(e["dur"], 3), round(e["vel"], 2))
        if key not in cache:
            cache[key] = (V.trumpet if v == "trumpet" else V.saw_lead)(f, e["dur"], e["vel"])
        return cache[key]
    if v == "arp":
        f = V.cents(V.midi(e["midi"]), det(0.7, 0.6))
        key = (v, round(f, 1), round(e["dur"], 3), round(e["vel"], 2))
        if key not in cache:
            cache[key] = V.plucked_arp(f, e["dur"], e["vel"], dark)
        return cache[key]
    if v == "bass":
        f = V.midi(e["midi"]) * (2.0 ** (P["detune"] * 0.25 / 1200.0))
        key = (v, round(f, 1), round(e["dur"], 3), round(e["vel"], 2))
        if key not in cache:
            cache[key] = V.bass_pump(f, e["dur"], e["vel"], drive=0.5 * dark)
        return cache[key]
    if v == "pad":
        fs = [V.cents(V.midi(m), P["detune"] * 0.4) for m in e["midis"]]
        key = (v, tuple(round(f, 1) for f in fs), round(e["dur"], 2), e["vel"], e["pulse"])
        if key not in cache:
            cache[key] = V.strings(fs, e["dur"], e["vel"], e["pulse"], D["bpm"], P["sour"])
        return cache[key]
    if v == "bell":
        if P["thud"]:
            return None
        f = V.cents(V.midi(e["midi"]), det(0.8, 0.5))
        key = (v, round(f, 1))
        if key not in cache:
            cache[key] = V.toy_bell(f, 0.7, e["vel"])
        return cache[key]
    if v == "dbell":
        f = V.midi(e["midi"])
        key = (v, round(f, 1))
        if key not in cache:
            cache[key] = V.dark_bell(f, e["dur"], e["vel"])
        return cache[key]
    if v == "drone":
        f = V.midi(e["midi"])
        key = (v, round(f, 1), round(e["dur"], 2), round(e["vel"], 2))
        if key not in cache:
            cache[key] = V.drone(f, e["dur"], e["vel"], 1.0 if P["thud"] else 0.2)
        return cache[key]
    if v == "riser":
        key = (v, round(e["dur"], 2), e["dark"])
        if key not in cache:
            cache[key] = V.riser(e["dur"], e["vel"], e["dark"])
        return cache[key]
    if v == "kick": return DR.kick
    if v == "snare": return DR.snare
    if v == "thud": return DR.thud
    if v == "hat": return DR.hat_c
    if v == "hat_open": return DR.hat_o
    if v == "crash": return DR.crash
    if v == "tom": return DR.toms[e["idx"] % 4]
    raise ValueError(v)


def lufs(x, path):
    wavwrite(path, x)
    r = subprocess.run(["ffmpeg", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    integ = None; tp = None; lra = None
    for line in r.stderr.splitlines():
        if "I:" in line and "LUFS" in line:
            integ = float(line.split("I:")[1].split("LUFS")[0])
        if "LRA:" in line and "LU" in line and "LRA low" not in line and "LRA high" not in line:
            lra = float(line.split("LRA:")[1].split("LU")[0])
        if "Peak:" in line and "dBFS" in line:
            tp = float(line.split("Peak:")[1].split("dBFS")[0])
    return integ, tp, lra


def wavwrite(path, x):
    pcm = (np.clip(x, -1, 1) * 32767.0).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def render(room, tier, verbose=True):
    P = TIER[tier]; t0 = time.time()
    ev, D = gen_events(room, tier)
    V.set_rng(room["seed"] * 100 + tier)
    drums = V.Drums()
    rng = np.random.default_rng(room["seed"] * 1000 + tier)
    N = D["loop_samples"]; dry = np.zeros((N, 2)); wet = np.zeros((N, 2)); cache = {}
    counts = {}
    for e in ev:
        sig = synth_event(e, P, D, drums, cache, rng)
        if sig is None:
            counts["miss" if e["v"] == "miss" else e["v"] + "(skipped)"] = counts.get("miss" if e["v"] == "miss" else e["v"] + "(skipped)", 0) + 1
            continue
        v = e["v"]; t = e["t"]
        if v in ("piano", "tine", "arp", "tine_dbl", "trumpet", "saw") and P["wobble"]:
            t += rng.normal(0, 0.0015 * tier)
        pan = e.get("pan", 0.0)
        if v == "hat":
            pan = 0.26
        if v == "kick": pan = 0.0
        if v == "snare" or v == "thud": pan = 0.08
        place_wrap(dry, t, sig, pan, GAIN[v])
        if WET[v] > 0:
            place_wrap(wet, t, sig, pan, GAIN[v] * WET[v])
        counts[v] = counts.get(v, 0) + 1
    # three tiles so every filter / reverb sees the loop as an endless periodic signal; keep the middle one (+ one bar each side)
    d3 = np.tile(dry, (3, 1)); w3 = np.tile(wet, (3, 1))
    rv = fftconvolve(w3, reverb_ir(room["seed"]), axes=0)[: 3 * N]
    mix = d3 + rv * (1.0 + 0.5 * P["dark"])
    mix = np.stack([V.hp(mix[:, 0], 28.0), V.hp(mix[:, 1], 28.0)], 1)
    if P["master_lp"]:
        mix = np.stack([V.lp(mix[:, 0], P["master_lp"]), V.lp(mix[:, 1], P["master_lp"])], 1)
    # gentle glue: soft saturation, then loudness
    g = 1.0 / (np.percentile(np.abs(mix[N: 2 * N]), 99.5) + 1e-9)
    x = np.tanh(mix * g * 0.9) / np.tanh(0.9)
    for it in range(3):
        mid = x[N: 2 * N]
        integ, tp, lra = lufs(mid, OUT / f"_tmp{room['slug']}{tier}.wav")
        gain = 10 ** ((P["target"] - integ) / 20.0)
        x = x * gain
        pk = float(np.max(np.abs(x[N: 2 * N])))
        if pk > 0.93:
            x = x * (0.93 / pk)
    mid = x[N: 2 * N]
    integ, tp, lra = lufs(mid, OUT / f"_tmp{room['slug']}{tier}.wav")
    bar = D["bar_samples"]
    win = x[N - bar: 2 * N + bar].astype(np.float32)
    info = dict(room=room["id"], tier=tier, tier_name=TIERS[tier], title=room["title"], bpm=D["bpm"], bars=D["bars"], bar_samples=bar, loop_samples=N, loop_s=D["loop_s"],
                pre_samples=bar, post_samples=bar, file_samples=len(win), sample_rate=SR, lufs=round(integ, 2), true_peak_dbfs=round(tp, 2), lra=round(lra, 2),
                peak=round(float(np.max(np.abs(mid))), 4), sections=D["sections"], event_counts=counts, n_events=len(ev), render_s=round(time.time() - t0, 1))
    if verbose:
        print(f"  {room['slug']}-{TIERS[tier]:9s} {D['loop_s']:.2f}s  {integ:.1f} LUFS  tp {tp:.1f}  peak {info['peak']:.3f}  events {len(ev)}  ({info['render_s']}s)", flush=True)
    return win, info, ev


def main():
    OUT.mkdir(exist_ok=True)
    which = sys.argv[1:]
    todo = [(r, t) for r in ROOMS.values() for t in range(4) if not which or f"{r['slug']}-{TIERS[t]}" in which or r["slug"] in which]
    allinfo = {}
    for r, t in todo:
        win, info, ev = render(r, t)
        name = f"{r['slug']}-{TIERS[t]}"
        wavwrite(OUT / f"{name}.wav", win)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(OUT / f"{name}.wav"), "-c:a", "libmp3lame", "-b:a", "80k", "-joint_stereo", "1", str(OUT / f"{name}.mp3")], check=True)
        info["mp3_bytes"] = (OUT / f"{name}.mp3").stat().st_size
        (OUT / f"{name}.json").write_text(json.dumps(dict(info=info), indent=1))
        allinfo[name] = info
    print("done", len(todo))


if __name__ == "__main__":
    main()
