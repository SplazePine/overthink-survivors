#!/usr/bin/env python3
"""Build crowd YAYs and Boos by layering the 3 Grok Voice takes in code.

No API calls. Seeded DSP only: timing offsets, pitch/speed variation, a small
room reverb, and a toy-cartoon high-shelf. Stereo. Sizes match the fanfare
ladder (T2 / T3 / T4-T5) plus dread-warped versions.
"""
from __future__ import annotations

import json
import math
import subprocess
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

ROOT = Path(__file__).resolve().parents[1]
WAV_IN = ROOT / "takes" / "wav"
OUT = ROOT / "crowd"
SR = 24000
RNG = np.random.default_rng(20261206)
LOG = ROOT / "logs" / "crowd-build.json"


def load_wav(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as w:
        assert w.getnchannels() == 1 and w.getframerate() == SR and w.getsampwidth() == 2
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32767.0
    return x


def write_wav(path: Path, x: np.ndarray) -> None:
    if x.ndim == 1:
        x = np.stack([x, x], axis=0)
    # x is (2, n)
    y = np.clip(x, -1.0, 1.0)
    pcm = (y * 32767.0).astype(np.int16)
    interleaved = np.column_stack([pcm[0], pcm[1]]).ravel()
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(interleaved.tobytes())


def write_mp3(wav: Path, mp3: Path) -> None:
    subprocess.check_call([
        "ffmpeg", "-y", "-v", "error", "-i", str(wav),
        "-codec:a", "libmp3lame", "-b:a", "160k", "-ar", str(SR), "-ac", "2",
        str(mp3),
    ])


def fade(x: np.ndarray, inn: float = 0.004, out: float = 0.03) -> np.ndarray:
    y = x.copy()
    a, b = int(inn * SR), int(out * SR)
    if a > 0 and len(y) > a:
        y[:a] *= np.linspace(0, 1, a, endpoint=False)
    if 0 < b < len(y):
        y[-b:] *= np.linspace(1, 0, b, endpoint=True)
    return y


def varispeed(x: np.ndarray, rate: float) -> np.ndarray:
    """Pitch and duration move together (higher = shorter). Fine for a crowd of different people."""
    rate = float(min(2.2, max(0.4, rate)))
    n = max(8, int(round(len(x) / rate)))
    t = np.linspace(0, len(x) - 1.0001, n)
    i = np.floor(t).astype(int)
    f = t - i
    return x[i] * (1 - f) + x[np.minimum(i + 1, len(x) - 1)] * f


def high_shelf(x: np.ndarray, hz: float, db: float) -> np.ndarray:
    """First-order high shelf, applied the same to each channel if stereo."""
    mono = x.ndim == 1
    data = x[None, :] if mono else x
    g = 10 ** (db / 20)
    wc = 2 * math.pi * hz / SR
    # RBJ-ish one-pole shelf
    k = math.tan(wc / 2)
    if db >= 0:
        b0 = (g + k * g) / (1 + k * g) if False else None
    # simpler: tilt by mixing a highpassed copy
    sos = butter(2, hz, btype="highpass", fs=SR, output="sos")
    out = []
    gain = 10 ** (db / 20) - 1  # amount of highs to add (can be negative)
    for ch in data:
        hi = sosfilt(sos, ch)
        out.append(ch + gain * hi)
    y = np.stack(out, axis=0)
    return y[0] if mono else y


def lowpass(x: np.ndarray, hz: float, order: int = 2) -> np.ndarray:
    sos = butter(order, min(hz, SR * 0.45), btype="lowpass", fs=SR, output="sos")
    if x.ndim == 1:
        return sosfilt(sos, x)
    return np.stack([sosfilt(sos, ch) for ch in x], axis=0)


def highpass(x: np.ndarray, hz: float, order: int = 2) -> np.ndarray:
    sos = butter(order, max(40, hz), btype="highpass", fs=SR, output="sos")
    if x.ndim == 1:
        return sosfilt(sos, x)
    return np.stack([sosfilt(sos, ch) for ch in x], axis=0)


def bandpass(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    sos = butter(2, [lo, hi], btype="bandpass", fs=SR, output="sos")
    if x.ndim == 1:
        return sosfilt(sos, x)
    return np.stack([sosfilt(sos, ch) for ch in x], axis=0)


def saturate(x: np.ndarray, drive: float = 1.2) -> np.ndarray:
    return np.tanh(x * drive) / math.tanh(drive)


def make_ir(dur: float, decay: float, hp: float, lp: float, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    ir = rng.normal(0, 1, n) * np.exp(-np.arange(n) / max(1, decay * SR))
    fade_in = int(0.004 * SR)
    ir[:fade_in] *= np.linspace(0, 1, fade_in, endpoint=False)
    ir = highpass(ir, hp)
    ir = lowpass(ir, lp)
    ir /= (np.sqrt(np.sum(ir * ir)) or 1.0)
    return ir


def reverb(x: np.ndarray, ir: np.ndarray, wet: float) -> np.ndarray:
    """Mono in, mono out, or stereo in with a slightly decorrelated right IR."""
    if x.ndim == 1:
        y = fftconvolve(x, ir, mode="full")[: len(x) + len(ir) - 1]
        # pad dry
        dry = np.zeros_like(y)
        dry[: len(x)] = x
        return (1 - wet) * dry + wet * y
    # stereo: two IRs
    ir_r = ir.copy()
    # shuffle a little so the room is not mono
    if len(ir_r) > 32:
        ir_r = np.roll(ir_r, 7)
        ir_r[:7] *= 0
    left = reverb(x[0], ir, wet)
    right = reverb(x[1], ir_r, wet)
    n = max(left.shape[-1], right.shape[-1])
    L = np.zeros(n); R = np.zeros(n)
    L[: left.shape[-1]] = left
    R[: right.shape[-1]] = right
    return np.stack([L, R], axis=0)


def place(mono: np.ndarray, delay_s: float, pan: float, gain: float) -> np.ndarray:
    """Return stereo (2, n) with delay and equal-power pan (-1 left .. +1 right)."""
    d = int(max(0, delay_s) * SR)
    n = d + len(mono)
    L = np.zeros(n); R = np.zeros(n)
    # equal power
    a = (pan + 1) * 0.5
    gl = gain * math.cos(a * math.pi / 2)
    gr = gain * math.sin(a * math.pi / 2)
    L[d:d + len(mono)] = mono * gl
    R[d:d + len(mono)] = mono * gr
    return np.stack([L, R], axis=0)


def mix_to(buf: np.ndarray, layer: np.ndarray) -> np.ndarray:
    if buf.shape[1] < layer.shape[1]:
        z = np.zeros((2, layer.shape[1]))
        z[:, : buf.shape[1]] = buf
        buf = z
    buf[:, : layer.shape[1]] += layer
    return buf


def limiter(x: np.ndarray, peak: float = 0.89) -> np.ndarray:
    m = float(np.max(np.abs(x)))
    if m <= peak or m < 1e-9:
        return x
    # soft: compress only the overshoot
    y = x * (peak / m)
    return y


def stats(x: np.ndarray) -> dict:
    peak = float(np.max(np.abs(x)))
    rms = float(np.sqrt(np.mean(x * x)))
    # active duration
    env = np.mean(np.abs(x), axis=0) if x.ndim == 2 else np.abs(x)
    win = int(0.01 * SR)
    sm = np.convolve(env, np.ones(win) / win, mode="same")
    thr = max(0.02, 0.08 * float(np.max(sm)))
    idx = np.where(sm >= thr)[0]
    dur = (idx[-1] - idx[0]) / SR if len(idx) else 0
    return {"peak": round(peak, 3), "rms": round(rms, 4), "active_s": round(dur, 3), "len_s": round(x.shape[-1] / SR, 3)}


def take(name: str) -> np.ndarray:
    p = WAV_IN / f"{name}.wav"
    if not p.exists():
        raise SystemExit(f"missing take {p}")
    return load_wav(p)


def layer_crowd(recipe: list[dict], ir: np.ndarray, wet: float, shelf_db: float, drive: float) -> np.ndarray:
    buf = np.zeros((2, 1))
    used = []
    for i, step in enumerate(recipe):
        src = take(step["src"])
        rate = 2 ** (step.get("cents", 0) / 1200) * step.get("rate", 1.0)
        y = varispeed(src, rate)
        y = fade(y, 0.003, step.get("out", 0.04))
        y = y * float(step.get("gain", 1.0))
        stereo = place(y, step.get("delay", 0.0), step.get("pan", 0.0), 1.0)
        buf = mix_to(buf, stereo)
        used.append({**step, "rate": round(rate, 4)})
    # cartoon brightness + a little saturation, then the room
    buf = saturate(buf, drive)
    buf = high_shelf(buf, 3800, shelf_db)
    buf = reverb(buf, ir, wet)
    buf = highpass(buf, 80)
    buf = limiter(buf, 0.89)
    # a short tail already comes from the reverb
    return buf, used


# ---- recipes: 6 / 8 / 10 layers from the same 3 voices ----------------
# Picked takes (by shape, not by ear): short punchy YAY / Woo / Hooray for
# small and medium; Yaaay and the laugh takes add width to the big cheer.
# Boos: Boooo / Booo / loud boo; Ewww only in the big boo as colour.
# Boo-hoo is left as a solo (it may read as sad, not a jeer).

def yay_t2() -> list[dict]:
    # 6 layers, tight, short: one YAY and one Woo from each voice
    return [
        {"src": "yay-yay-eve",    "delay": 0.000, "cents":  20, "pan": -0.15, "gain": 1.00},
        {"src": "yay-yay-ara",    "delay": 0.018, "cents":  55, "pan":  0.35, "gain": 0.92},
        {"src": "yay-yay-rex",    "delay": 0.012, "cents": -25, "pan": -0.45, "gain": 0.95},
        {"src": "yay-woo-eve",    "delay": 0.028, "cents":  80, "pan":  0.55, "gain": 0.72},
        {"src": "yay-woo-ara",    "delay": 0.008, "cents":  40, "pan": -0.60, "gain": 0.70},
        {"src": "yay-hooray-rex", "delay": 0.035, "cents": -10, "pan":  0.20, "gain": 0.80},
    ]


def yay_t3() -> list[dict]:
    # 8 layers, a little wider
    return [
        {"src": "yay-yay-loud-eve", "delay": 0.000, "cents":  15, "pan": -0.10, "gain": 1.00},
        {"src": "yay-yay-loud-ara", "delay": 0.022, "cents":  45, "pan":  0.40, "gain": 0.90},
        {"src": "yay-yay-rex",      "delay": 0.016, "cents": -30, "pan": -0.50, "gain": 0.95},
        {"src": "yay-yaaay-eve",    "delay": 0.040, "cents":  25, "pan":  0.25, "gain": 0.70},
        {"src": "yay-yaaay-ara",    "delay": 0.055, "cents":  70, "pan": -0.35, "gain": 0.68},
        {"src": "yay-woo-rex",      "delay": 0.030, "cents":  10, "pan":  0.62, "gain": 0.75},
        {"src": "yay-hooray-eve",   "delay": 0.048, "cents":  35, "pan": -0.65, "gain": 0.72},
        {"src": "yay-hooray-ara",   "delay": 0.012, "cents": -15, "pan":  0.15, "gain": 0.78},
    ]


def yay_t45() -> list[dict]:
    # 10 layers, two waves (now, then ~110 ms later) — a real cheer
    return [
        {"src": "yay-yay-loud-eve",  "delay": 0.000, "cents":  10, "pan": -0.08, "gain": 1.00},
        {"src": "yay-yay-loud-ara",  "delay": 0.020, "cents":  40, "pan":  0.38, "gain": 0.92},
        {"src": "yay-yay-loud-rex",  "delay": 0.014, "cents": -35, "pan": -0.48, "gain": 0.95},
        {"src": "yay-woo-eve",       "delay": 0.032, "cents":  90, "pan":  0.70, "gain": 0.70},
        {"src": "yay-woo-ara",       "delay": 0.026, "cents":  60, "pan": -0.72, "gain": 0.68},
        {"src": "yay-hooray-rex",    "delay": 0.045, "cents":   5, "pan":  0.18, "gain": 0.80},
        {"src": "yay-yaaay-eve",     "delay": 0.100, "cents":  20, "pan": -0.22, "gain": 0.78},
        {"src": "yay-yaaay-ara",     "delay": 0.125, "cents":  55, "pan":  0.50, "gain": 0.74},
        {"src": "yay-yay-laugh-rex", "delay": 0.080, "cents": -15, "pan": -0.55, "gain": 0.62},
        {"src": "yay-yay-laugh-eve", "delay": 0.145, "cents":  30, "pan":  0.28, "gain": 0.58},
    ]


def boo_small() -> list[dict]:
    return [
        {"src": "boo-boooo-eve",    "delay": 0.000, "cents": -15, "pan": -0.12, "gain": 1.00},
        {"src": "boo-boooo-ara",    "delay": 0.024, "cents":  25, "pan":  0.40, "gain": 0.90},
        {"src": "boo-boooo-rex",    "delay": 0.016, "cents": -40, "pan": -0.48, "gain": 0.95},
        {"src": "boo-booo-eve",     "delay": 0.038, "cents":  10, "pan":  0.55, "gain": 0.72},
        {"src": "boo-booo-ara",     "delay": 0.010, "cents":  45, "pan": -0.62, "gain": 0.70},
        {"src": "boo-boo-loud-rex", "delay": 0.032, "cents": -20, "pan":  0.18, "gain": 0.80},
    ]


def boo_big() -> list[dict]:
    return [
        {"src": "boo-boo-loud-eve", "delay": 0.000, "cents": -10, "pan": -0.10, "gain": 1.00},
        {"src": "boo-boo-loud-ara", "delay": 0.022, "cents":  20, "pan":  0.42, "gain": 0.90},
        {"src": "boo-boo-loud-rex", "delay": 0.014, "cents": -45, "pan": -0.50, "gain": 0.95},
        {"src": "boo-boooo-eve",    "delay": 0.040, "cents":  15, "pan":  0.60, "gain": 0.78},
        {"src": "boo-boooo-ara",    "delay": 0.055, "cents":  40, "pan": -0.65, "gain": 0.74},
        {"src": "boo-boooo-rex",    "delay": 0.028, "cents": -25, "pan":  0.15, "gain": 0.85},
        {"src": "boo-booo-eve",     "delay": 0.080, "cents": -5,  "pan": -0.30, "gain": 0.70},
        {"src": "boo-booo-rex",     "delay": 0.100, "cents": -30, "pan":  0.48, "gain": 0.72},
        {"src": "boo-ewww-ara",     "delay": 0.070, "cents":  35, "pan": -0.55, "gain": 0.55},
        {"src": "boo-ewww-eve",     "delay": 0.120, "cents":  10, "pan":  0.30, "gain": 0.50},
    ]


def dread_hollow_yay() -> np.ndarray:
    """A yay that went hollow and slow: stretched, band-passed, wet, a little detuned."""
    # build a small 6-layer yay, then warp the whole mix
    ir_dry = make_ir(0.4, 0.18, 400, 7000, seed=11)
    raw, _ = layer_crowd(yay_t3()[:6], ir_dry, wet=0.08, shelf_db=1.0, drive=1.05)
    # slow + lower (~ -4 st and 1.3x longer)
    L = varispeed(raw[0], 0.72)
    R = varispeed(raw[1], 0.735)  # slight detune between ears
    n = max(len(L), len(R))
    x = np.zeros((2, n))
    x[0, :len(L)] = L
    x[1, :len(R)] = R
    # hollow: cut the body, leave a thin mid band, plus a quiet low ghost
    thin = bandpass(x, 700, 2400)
    ghost = lowpass(x, 400) * 0.25
    x = thin * 1.1 + ghost
    ir = make_ir(1.6, 0.85, 250, 3500, seed=13)
    x = reverb(x, ir, wet=0.55)
    x = high_shelf(x, 5000, -4)
    x = fade(x[0] if False else x, 0.02, 0.25) if False else x
    # fade each channel
    x = np.stack([fade(x[0], 0.02, 0.28), fade(x[1], 0.02, 0.28)], axis=0)
    x = limiter(x, 0.85)
    # hollow mixes come out quiet after the band-pass; bring the peak up so it can be heard next to the clean cheers
    peak = float(__import__('numpy').max(__import__('numpy').abs(x))) or 1
    return x * (0.78 / peak)


def dread_dark_boo() -> np.ndarray:
    """A boo from the dark corners: lower, distant, long room, a bit detuned."""
    recipe = [
        {"src": "boo-boo-low-eve",  "delay": 0.000, "cents": -200, "pan": -0.25, "gain": 1.00},
        {"src": "boo-boo-low-ara",  "delay": 0.060, "cents": -140, "pan":  0.40, "gain": 0.85},
        {"src": "boo-boo-low-rex",  "delay": 0.035, "cents": -280, "pan": -0.55, "gain": 1.00},
        {"src": "boo-boooo-rex",    "delay": 0.110, "cents": -320, "pan":  0.20, "gain": 0.80},
        {"src": "boo-boooo-eve",    "delay": 0.150, "cents": -180, "pan":  0.62, "gain": 0.70},
        {"src": "boo-boo-loud-ara", "delay": 0.090, "cents": -220, "pan": -0.15, "gain": 0.75},
    ]
    ir_dry = make_ir(0.5, 0.2, 150, 4000, seed=21)
    raw, _ = layer_crowd(recipe, ir_dry, wet=0.05, shelf_db=-2, drive=1.0)
    # a little slower still
    L = varispeed(raw[0], 0.82)
    R = varispeed(raw[1], 0.80)
    n = max(len(L), len(R))
    x = np.zeros((2, n))
    x[0, :len(L)] = L
    x[1, :len(R)] = R
    # distant: low-pass, a pre-delay, long dark reverb, quieter
    x = lowpass(x, 1800, order=3)
    x = highpass(x, 90)
    pre = int(0.045 * SR)
    delayed = np.zeros((2, x.shape[1] + pre))
    delayed[:, pre:] = x * 0.85
    delayed[:, : x.shape[1]] += x * 0.2
    ir = make_ir(2.2, 1.15, 120, 2800, seed=23)
    y = reverb(delayed, ir, wet=0.62)
    y = np.stack([fade(y[0], 0.03, 0.45), fade(y[1], 0.03, 0.45)], axis=0)
    return limiter(y * 0.75, 0.78)


JOBS = [
    ("crowd-yay-t2-small",   "Small yay (T2)",    yay_t2,   dict(dur=0.55, decay=0.22, hp=350, lp=9000, seed=31, wet=0.18, shelf=4.5, drive=1.25)),
    ("crowd-yay-t3-medium",  "Medium yay (T3)",   yay_t3,   dict(dur=0.75, decay=0.32, hp=300, lp=8500, seed=33, wet=0.24, shelf=4.0, drive=1.22)),
    ("crowd-yay-t45-big",    "Big cheer (T4/T5)", yay_t45,  dict(dur=1.05, decay=0.48, hp=250, lp=8000, seed=35, wet=0.30, shelf=3.5, drive=1.18)),
    ("crowd-boo-small",      "Small boo",         boo_small,dict(dur=0.70, decay=0.28, hp=200, lp=7000, seed=41, wet=0.20, shelf=2.0, drive=1.15)),
    ("crowd-boo-big",        "Big boo",           boo_big,  dict(dur=1.10, decay=0.50, hp=180, lp=6500, seed=43, wet=0.32, shelf=1.5, drive=1.12)),
]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    report = []
    for name, label, recipe_fn, p in JOBS:
        ir = make_ir(p["dur"], p["decay"], p["hp"], p["lp"], seed=p["seed"])
        buf, used = layer_crowd(recipe_fn(), ir, wet=p["wet"], shelf_db=p["shelf"], drive=p["drive"])
        wav = OUT / f"{name}.wav"
        mp3 = OUT / f"{name}.mp3"
        write_wav(wav, buf)
        write_mp3(wav, mp3)
        st = stats(buf)
        rec = {"id": name, "label": label, "layers": len(used), "recipe": used, "params": p, **st,
               "wav": str(wav.relative_to(ROOT)), "mp3": str(mp3.relative_to(ROOT))}
        report.append(rec)
        print(f"OK {name:22} layers={len(used)} peak={st['peak']} rms={st['rms']} active={st['active_s']}s len={st['len_s']}s")

    # dread versions (post-process a mix)
    for name, label, fn in (
        ("crowd-yay-dread-hollow", "Hollow, slow yay (high dread)", dread_hollow_yay),
        ("crowd-boo-dread-dark", "Boo from the dark (high dread)", dread_dark_boo),
    ):
        buf = fn()
        wav = OUT / f"{name}.wav"
        mp3 = OUT / f"{name}.mp3"
        write_wav(wav, buf)
        write_mp3(wav, mp3)
        st = stats(buf)
        rec = {"id": name, "label": label, "layers": "warped mix", **st,
               "wav": str(wav.relative_to(ROOT)), "mp3": str(mp3.relative_to(ROOT))}
        report.append(rec)
        print(f"OK {name:22} peak={st['peak']} rms={st['rms']} active={st['active_s']}s len={st['len_s']}s")

    LOG.write_text(json.dumps(report, indent=2) + "\n")
    print(f"wrote {LOG}")


if __name__ == "__main__":
    main()
