"""Voices for the Overthink Survivors room songs (slice 5.2.1).

100% coded: sines, noise and filters only (numpy / scipy). The recipes extend the
slice 4.1 / 5.1 synth and the Touhou-style test (touhou-style-test/src/render_touhou_test.py):
music-box tine, toy bell, piano lead, trumpet-like synth, octave-pump bass, plucked arps,
bowed strings, drums. New here: a saw lead, drones, risers, a dull thud and a dark bell.
No recorded samples, no ElevenLabs, no outside music.
"""
from __future__ import annotations

import math
import numpy as np
from scipy.signal import butter, lfilter

SR = 44100


def midi(n: float) -> float:
    return 440.0 * (2.0 ** ((n - 69.0) / 12.0))


class Rng:
    """Seeded noise source, one per render, so a render is repeatable."""
    def __init__(self, seed: int):
        self.g = np.random.default_rng(seed)

    def noise(self, n: int) -> np.ndarray:
        return self.g.standard_normal(n)


RNG = Rng(1)


def set_rng(seed: int) -> None:
    global RNG
    RNG = Rng(seed)


def noise(n: int) -> np.ndarray:
    return RNG.noise(n)


def fade(x: np.ndarray, inn: float = 0.004, out: float = 0.02) -> np.ndarray:
    n = len(x)
    y = np.ones(n)
    a = int(inn * SR)
    b = int(out * SR)
    if a > 0:
        a = min(a, n)
        y[:a] = 0.5 - 0.5 * np.cos(np.pi * np.linspace(0, 1, a, endpoint=False))
    if 0 < b < n:
        y[-b:] = 0.5 - 0.5 * np.cos(np.pi * np.linspace(1, 0, b, endpoint=True))
    return x * y


def env_exp(n: int, attack: float, tau: float) -> np.ndarray:
    t = np.arange(n) / SR
    a = max(attack, 1.0 / SR)
    att = 0.5 - 0.5 * np.cos(np.pi * np.clip(t / a, 0, 1))
    return att * np.exp(-t / max(tau, 1e-4))


def env_adsr(n: int, attack: float, decay: float, sustain: float, release: float) -> np.ndarray:
    a = int(round(attack * SR)); d = int(round(decay * SR)); r = int(round(release * SR))
    h = max(0, n - a - d - r)
    parts = [np.linspace(0.0, 1.0, a, endpoint=False) if a else np.array([1.0])]
    if d:
        parts.append(np.linspace(1.0, sustain, d, endpoint=False))
    if h:
        parts.append(np.full(h, sustain))
    if r:
        parts.append(np.linspace(sustain, 0.0, r, endpoint=True))
    e = np.concatenate(parts)
    if len(e) < n:
        e = np.concatenate([e, np.zeros(n - len(e))])
    return e[:n]


def phase_of(freq) -> np.ndarray:
    f = np.asarray(freq, dtype=np.float64)
    return 2.0 * np.pi * np.cumsum(f) / SR


def butter_filt(x, cutoff, kind, order=2):
    ny = SR * 0.5
    if np.isscalar(cutoff):
        wn = min(0.99, max(1e-4, float(cutoff) / ny))
    else:
        wn = [min(0.99, max(1e-4, c / ny)) for c in cutoff]
    b, a = butter(order, wn, kind)
    return lfilter(b, a, x)


def hp(x, f): return butter_filt(x, f, "high")
def lp(x, f): return butter_filt(x, f, "low")


def bp(x, f, bw=0.4):
    lo = max(20.0, f * (1 - bw)); hi = min(SR * 0.45, f * (1 + bw))
    if hi <= lo:
        hi = lo * 1.2
    return butter_filt(x, [lo, hi], "band")


def cents(f: float, c: float) -> float:
    return f * (2.0 ** (c / 1200.0))


# ---- pitched voices -------------------------------------------------------
PARTIALS = [(1.0, 1.0), (2.0, 0.38), (2.99, 0.18), (4.04, 0.09), (5.16, 0.04), (6.25, 0.02)]


def tine(freq, dur=1.2, vel=1.0, inh=1.0):
    n = max(1, int(round(dur * SR))); t = np.arange(n) / SR; y = np.zeros(n)
    for mul, amp in PARTIALS:
        m = mul + (0.003 * inh if mul == 2.0 else (0.03 * (inh - 1) if mul > 4 else 0.0))
        tau = 0.55 * (400.0 / max(freq, 40.0)) ** 0.35 / (m ** 0.6)
        y += amp * np.sin(2 * np.pi * freq * m * t) * env_exp(n, 0.0015, tau)
    y += hp(noise(n), 2000) * env_exp(n, 0.0004, 0.012) * 0.08
    return fade(y * vel * 0.55, 0.0008, 0.03)


def toy_bell(freq, dur=0.7, vel=1.0):
    n = max(1, int(round(dur * SR))); t = np.arange(n) / SR
    y = np.sin(2 * np.pi * freq * t) * env_exp(n, 0.002, 0.22)
    y += 0.45 * np.sin(2 * np.pi * freq * 2.003 * t) * env_exp(n, 0.002, 0.12)
    y += 0.18 * np.sin(2 * np.pi * freq * 3.01 * t) * env_exp(n, 0.002, 0.08)
    y += 0.10 * np.sin(2 * np.pi * freq * 4.07 * t) * env_exp(n, 0.002, 0.05)
    return fade(y * vel * 0.5, 0.001, 0.04)


def dark_bell(freq, dur=1.6, vel=1.0):
    """Inharmonic, slow bell for the Dread layer."""
    n = max(1, int(round(dur * SR))); t = np.arange(n) / SR; y = np.zeros(n)
    for mul, amp, tau in ((1.0, 1.0, 0.9), (2.41, 0.5, 0.55), (3.77, 0.3, 0.35), (5.93, 0.15, 0.2)):
        y += amp * np.sin(2 * np.pi * freq * mul * t) * env_exp(n, 0.003, tau)
    return fade(lp(y, 4200) * vel * 0.42, 0.002, 0.08)


def piano(freq, dur, vel=1.0):
    n = max(1, int(round(max(dur, 0.06) * SR))); t = np.arange(n) / SR; y = np.zeros(n)
    amps = [1.00, 0.62, 0.38, 0.22, 0.14, 0.09, 0.06, 0.04, 0.025]
    for k, amp in enumerate(amps, 1):
        stretch = 1.0 + 0.00028 * k * k
        tau = (0.85 if dur > 0.2 else 0.38) * (280.0 / max(freq, 40.0)) ** 0.32 / (k ** 0.65)
        bright = 1.0 if k < 5 else (0.45 + 0.7 * vel)
        y += amp * bright * np.sin(2 * np.pi * freq * stretch * k * t) * env_exp(n, 0.0012, tau)
    hammer = hp(noise(n), 1800) * env_exp(n, 0.0003, 0.007) * (0.16 * vel)
    top = hp(y, 2500) * 0.18 * vel
    return fade((y * (0.34 + 0.30 * vel) + hammer + top), 0.0005, min(0.04, max(0.01, dur * 0.2)))


def trumpet(freq, dur, vel=1.0):
    n = max(1, int(round(max(dur, 0.08) * SR))); t = np.arange(n) / SR
    scoop_n = max(1, int(min(0.038, dur * 0.25) * SR))
    f = np.full(n, freq)
    f[:scoop_n] = freq * np.linspace(2.0 ** (-1.4 / 12.0), 1.0, scoop_n)
    f *= 1.0 + 0.0055 * np.sin(2 * np.pi * 5.1 * t) * np.clip((t - 0.14) / 0.12, 0, 1)
    ph = phase_of(f)
    y = (0.62 * np.sin(ph) + 0.20 * np.sin(2 * ph) + 0.48 * np.sin(3 * ph) + 0.12 * np.sin(4 * ph)
         + 0.26 * np.sin(5 * ph) + 0.08 * np.sin(6 * ph) + 0.14 * np.sin(7 * ph))
    y *= 1.0 + 0.05 * np.sin(2 * np.pi * 58 * t)
    rel = min(0.12, max(0.04, dur * 0.22))
    e = env_adsr(n, 0.016, 0.07, 0.74, rel)
    return fade(lp(y * e * vel * 0.30, 5200), 0.003, 0.02)


def saw_lead(freq, dur, vel=1.0):
    """Hard, bright detuned saw for the Room 3 lead doubling."""
    n = max(1, int(round(max(dur, 0.06) * SR))); t = np.arange(n) / SR; y = np.zeros(n)
    vib = 1.0 + 0.004 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.1) / 0.1, 0, 1)
    for c, a in ((-9, 0.6), (0, 1.0), (10, 0.6)):
        ph = phase_of(freq * (2.0 ** (c / 1200.0)) * vib)
        s = np.zeros(n)
        for h in range(1, 10):
            s += (1.0 / h) * np.sin(h * ph)
        y += a * s
    e = env_adsr(n, 0.004, 0.06, 0.62, min(0.08, dur * 0.3))
    return fade(lp(y * e * vel * 0.20, 6200), 0.002, 0.02)


def bass_pump(freq, dur, vel=1.0, drive=0.0):
    n = max(1, int(round(max(dur, 0.08) * SR))); t = np.arange(n) / SR
    f0 = freq * (1.0 + 0.18 * np.exp(-t / 0.012))
    sub = np.sin(phase_of(f0)) * env_exp(n, 0.002, 0.16)
    if freq < 110:
        sub += 0.50 * np.sin(phase_of(f0 * 0.5)) * env_exp(n, 0.004, 0.14)
    ph = phase_of(np.full(n, freq)); saw = np.zeros(n)
    for h in range(1, 8):
        saw += (1.0 / h) * np.sin(h * ph)
    saw = lp(saw * 0.5, 900) * env_adsr(n, 0.004, 0.045, 0.38, 0.07)
    y = (sub * 0.80 + saw * 0.40) * vel * 0.62
    if drive > 0:
        y = np.tanh(y * (1 + 3 * drive)) / (1 + 0.8 * drive)
    return fade(y, 0.001, 0.02)


def plucked_arp(freq, dur, vel=1.0, dark=0.0):
    n = max(1, int(round(max(dur, 0.06) * SR))); t = np.arange(n) / SR; y = np.zeros(n)
    for c, amp in ((-7, 0.55), (0, 1.0), (9, 0.45)):
        ph = phase_of(np.full(n, freq * (2.0 ** (c / 1200.0)))); part = np.zeros(n)
        for h in range(1, 7):
            part += (1.0 / h) * np.sin(h * ph)
        y += amp * part
    y = lp(y * 0.4, 3200 - 1500 * dark)
    e = env_exp(n, 0.002, 0.11 if dur < 0.2 else 0.18)
    return fade(y * e * vel * 0.42, 0.001, 0.02)


def strings(freqs, dur, vel=1.0, pulse=False, bpm=170.0, sour=0.0):
    n = max(1, int(round(dur * SR))); t = np.arange(n) / SR; y = np.zeros(n)
    for f0 in freqs:
        for c, amp in ((-8 - 14 * sour, 0.45), (0, 1.0), (7 + 12 * sour, 0.45)):
            ph = phase_of(np.full(n, f0 * (2.0 ** (c / 1200.0))))
            y += amp * (0.7 * np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph))
    y /= max(len(freqs), 1)
    e = env_adsr(n, 0.08, 0.12, 0.80, min(0.18, dur * 0.25))
    if pulse:
        e = e * (0.72 + 0.28 * (0.5 - 0.5 * np.cos(2 * np.pi * (2.0 * bpm / 60.0) * t)))
    return fade(lp(y * e * vel * 0.22, 2800 - 1000 * sour), 0.01, 0.04)


def drone(freq, dur, vel=1.0, grit=0.0):
    """Low drone: sub sine, two detuned saws, a slow swell. Used on the Spoiled / Dread layers."""
    n = max(1, int(round(dur * SR))); t = np.arange(n) / SR
    y = 0.9 * np.sin(2 * np.pi * freq * t)
    for c, a in ((-11, 0.35), (13, 0.35)):
        ph = phase_of(np.full(n, freq * 2 * (2.0 ** (c / 1200.0)))); s = np.zeros(n)
        for h in range(1, 6):
            s += (1.0 / h) * np.sin(h * ph)
        y += a * s * (0.4 + grit)
    y *= 0.8 + 0.2 * np.sin(2 * np.pi * (0.11 + 0.05 * grit) * t)
    y = lp(y, 420 + 600 * grit)
    return fade(y * vel * 0.30, min(1.2, dur * 0.3), min(1.2, dur * 0.3))


def riser(dur, vel=1.0, dark=False):
    n = max(1, int(round(dur * SR))); x = noise(n)
    k = 6; y = np.zeros(n)
    centers = np.geomspace(300, 6000, k) if not dark else np.geomspace(120, 1800, k)
    for i, c in enumerate(centers):
        e = np.clip((np.arange(n) / n - i / (k + 1)) * (k + 1) / 2.0, 0, 1) ** 2
        y += bp(x, float(c), 0.5) * e
    e = (np.arange(n) / n) ** 2.2
    return fade(y * e * vel * 0.18, 0.01, 0.003)


def thud(freq=62.0, vel=1.0):
    n = int(0.34 * SR)
    body = np.sin(phase_of(np.linspace(freq * 1.9, freq * 0.8, n))) * env_exp(n, 0.002, 0.12)
    return fade(lp(body, 380) * vel * 0.9, 0.001, 0.05)


# ---- drums ----------------------------------------------------------------
def kick():
    n = int(0.24 * SR)
    body = np.sin(phase_of(np.linspace(150, 40, n))) * env_exp(n, 0.001, 0.09)
    sub = np.sin(phase_of(np.linspace(80, 38, n))) * env_exp(n, 0.001, 0.07)
    click = hp(noise(n), 1600) * env_exp(n, 0.0003, 0.006) * 0.32
    return fade(body * 0.95 + sub * 0.55 + click, 0.0004, 0.025)


def snare():
    n = int(0.18 * SR)
    body = np.sin(phase_of(np.linspace(210, 155, n))) * env_exp(n, 0.0005, 0.028)
    wires = hp(noise(n), 1800) * env_exp(n, 0.0004, 0.05)
    mid = bp(noise(n), 900, 0.55) * env_exp(n, 0.0004, 0.035)
    return fade(body * 0.38 + wires * 0.85 + mid * 0.35, 0.0003, 0.02)


def hat_closed():
    n = int(0.055 * SR)
    return fade(hp(noise(n), 7000) * env_exp(n, 0.00025, 0.011) * 0.42, 0.0002, 0.01)


def hat_open():
    n = int(0.16 * SR)
    return fade(hp(noise(n), 6000) * env_exp(n, 0.0003, 0.045) * 0.36, 0.0003, 0.02)


def crash():
    n = int(1.6 * SR); raw = noise(n); y = np.zeros(n)
    for f, a in ((340, 0.10), (510, 0.13), (740, 0.15), (1100, 0.17), (1600, 0.20), (2400, 0.20), (3700, 0.17), (5200, 0.13)):
        y += a * bp(raw, f, 0.18)
    y = hp(y, 500)
    e = env_exp(n, 0.002, 0.50) + 0.22 * env_exp(n, 0.002, 1.05)
    return fade(y * e * 0.55, 0.001, 0.08)


def tom(freq):
    n = int(0.22 * SR)
    body = np.sin(phase_of(np.linspace(freq, freq * 0.62, n))) * env_exp(n, 0.001, 0.07)
    shell = bp(noise(n), freq * 2.2, 0.5) * env_exp(n, 0.0005, 0.025) * 0.35
    return fade(body * 0.9 + shell, 0.0005, 0.03)


class Drums:
    def __init__(self):
        self.kick = kick(); self.snare = snare(); self.hat_c = hat_closed(); self.hat_o = hat_open()
        self.crash = crash(); self.toms = {i: tom(f) for i, f in enumerate((294, 262, 220, 196))}
        self.thud = thud()
