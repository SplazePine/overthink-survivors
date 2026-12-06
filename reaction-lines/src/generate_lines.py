#!/usr/bin/env python3
"""Generate Overthink Survivors pick-reaction lines via xAI TTS.

Never prints or writes the API key. Voices: eve, ara, rex only (not zagan).
No ElevenLabs. Spend cap: $0.05 at $15 / 1M characters.
"""
from __future__ import annotations

import json
import math
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "raw"
LINES = ROOT / "lines"
LOGS = ROOT / "logs"
BILLING = LOGS / "tts-billing.json"
MEASURES = LOGS / "measures.json"
MANIFEST = ROOT / "manifest.json"

ENDPOINT = "https://api.x.ai/v1/tts"
USD_PER_MILLION = 15.0
CHAR_CAP = int(0.05 * 1_000_000 / USD_PER_MILLION)  # 3333
SR = 24000

VOICES = [
    {"voice_id": "eve", "name": "Eve", "gender": "female"},
    {"voice_id": "ara", "name": "Ara", "gender": "female"},
    {"voice_id": "rex", "name": "Rex", "gender": "male"},
]

# Approved spoken lines, verbatim. `sent` is what goes to TTS (tags + text).
# Wrapping tags go around complete phrases (xAI guidance).
LINESPEC = [
    # good — lively, cheeky, excited peanut gallery
    {"group": "good", "slug": "good-job", "text": "Good job!",
     "sent": "<loud>Good job!</loud>", "speed": 1.15},
    {"group": "good", "slug": "nice-pick-mate", "text": "Nice pick, mate!",
     "sent": "<loud>Nice pick, mate!</loud>", "speed": 1.12},
    {"group": "good", "slug": "ooh-clever", "text": "Ooh, clever.",
     "sent": "<higher-pitch>Ooh, clever.</higher-pitch>", "speed": 1.10},
    {"group": "good", "slug": "now-thats-a-choice", "text": "Now that's a choice.",
     "sent": "<emphasis>Now that's a choice.</emphasis>", "speed": 1.08},
    {"group": "good", "slug": "look-at-you-go", "text": "Look at you go!",
     "sent": "<loud>Look at you go!</loud>", "speed": 1.15},
    {"group": "good", "slug": "smart-very-smart", "text": "Smart. Very smart.",
     "sent": "<emphasis>Smart. Very smart.</emphasis>", "speed": 1.05},
    # bad — teasing, not devastated
    {"group": "bad", "slug": "oh-no", "text": "Oh no.",
     "sent": "[chuckle] Oh no.", "speed": 0.98},
    {"group": "bad", "slug": "why-would-you-pick-that", "text": "Why would you pick that?",
     "sent": "<emphasis>Why would you pick that?</emphasis>", "speed": 1.00},
    {"group": "bad", "slug": "youre-gonna-regret-that", "text": "You're gonna regret that...",
     "sent": "<slow>You're gonna regret that...</slow>", "speed": 0.92},
    {"group": "bad", "slug": "bold-stupid-but-bold", "text": "Bold. Stupid, but bold.",
     "sent": "<emphasis>Bold. Stupid, but bold.</emphasis>", "speed": 1.00},
    {"group": "bad", "slug": "oh-i-wouldnt-have", "text": "Oh, I wouldn't have.",
     "sent": "<soft>Oh, I wouldn't have.</soft>", "speed": 0.95},
    {"group": "bad", "slug": "mmm-well-see", "text": "Mmm. We'll see.",
     "sent": "<slow>Mmm. We'll see.</slow>", "speed": 0.92},
    # high dread — creepy and quiet
    {"group": "dread", "slug": "good-good-keep-feeding-it",
     "text": "Good... good. Keep feeding it.",
     "sent": "<whisper><slow>Good... good. Keep feeding it.</slow></whisper>", "speed": 0.80},
    {"group": "dread", "slug": "it-liked-that-one",
     "text": "It liked that one.",
     "sent": "<whisper><lower-pitch>It liked that one.</lower-pitch></whisper>", "speed": 0.82},
    {"group": "dread", "slug": "you-knew-you-picked-it-anyway",
     "text": "You knew. You picked it anyway.",
     "sent": "<whisper><slow>You knew. You picked it anyway.</slow></whisper>", "speed": 0.80},
]


def chars_billed(text: str) -> int:
    return len(text)


def planned_characters() -> int:
    return sum(chars_billed(spec["sent"]) for spec in LINESPEC) * len(VOICES)


def tts(text: str, voice_id: str, dest: Path, speed: float) -> dict:
    key = os.environ.get("XAI_API_KEY")
    if not key:
        raise SystemExit("XAI_API_KEY is not set")
    if voice_id == "zagan":
        raise SystemExit("Zagan is reserved as the narrator and must not be used")
    payload = {
        "text": text,
        "voice_id": voice_id,
        "language": "en",
        "speed": speed,
        "output_format": {"codec": "mp3", "sample_rate": 24000, "bit_rate": 128000},
    }
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        ENDPOINT,
        data=body,
        headers={
            "Authorization": "Bearer " + key,
            "Content-Type": "application/json",
        },
        method="POST",
    )
    t0 = time.time()
    last_err = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                audio = resp.read()
                status = resp.status
                ctype = resp.headers.get("Content-Type", "")
            last_err = None
            break
        except urllib.error.HTTPError as e:
            err_body = e.read()[:400]
            last_err = f"HTTP {e.code} voice={voice_id} dest={dest.name} body[:400]={err_body!r}"
            if e.code in (429, 500, 502, 503) and attempt < 2:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise SystemExit(f"TTS failed {last_err}")
        except urllib.error.URLError as e:
            last_err = f"URL error voice={voice_id} dest={dest.name} reason={e.reason!r}"
            if attempt < 2:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise SystemExit(f"TTS failed {last_err}")
    if last_err:
        raise SystemExit(f"TTS failed {last_err}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(audio)
    head = audio[:3]
    rec = {
        "file": str(dest.relative_to(ROOT)),
        "voice_id": voice_id,
        "speed": speed,
        "text_sent": text,
        "characters": chars_billed(text),
        "bytes": len(audio),
        "http_status": status,
        "content_type": ctype,
        "elapsed_s": round(time.time() - t0, 3),
        "looks_like_mp3": head == b"ID3" or (len(audio) > 1 and audio[0] == 0xFF and (audio[1] & 0xE0) == 0xE0),
    }
    print(
        f"OK voice={voice_id} file={dest.name} chars={rec['characters']} "
        f"bytes={rec['bytes']} type={ctype} mp3={rec['looks_like_mp3']} {rec['elapsed_s']}s",
        flush=True,
    )
    return rec


def decode_mp3(mp3: Path) -> np.ndarray:
    proc = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    x = np.frombuffer(proc.stdout, dtype=np.float32).astype(np.float64)
    if x.size == 0:
        raise SystemExit(f"ffmpeg produced empty audio for {mp3}")
    return x


def write_wav(path: Path, x: np.ndarray, sr: int = SR) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if x.ndim == 1:
        ch = 1
        y = np.clip(x, -1.0, 1.0)
        pcm = (y * 32767.0).astype(np.int16)
        frames = pcm.tobytes()
    else:
        ch = x.shape[0]
        y = np.clip(x, -1.0, 1.0)
        pcm = (y * 32767.0).astype(np.int16)
        frames = np.column_stack([pcm[i] for i in range(ch)]).ravel().tobytes()
    with wave.open(str(path), "wb") as w:
        w.setnchannels(ch)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(frames)


def write_mp3(wav: Path, mp3: Path, channels: int) -> None:
    subprocess.check_call([
        "ffmpeg", "-y", "-v", "error", "-i", str(wav),
        "-codec:a", "libmp3lame", "-b:a", "128k", "-ar", str(SR), "-ac", str(channels),
        str(mp3),
    ])


def fade(x: np.ndarray, inn: float = 0.006, out: float = 0.02) -> np.ndarray:
    y = x.copy()
    a, b = int(inn * SR), int(out * SR)
    if a > 0 and len(y) > a:
        y[:a] *= np.linspace(0, 1, a, endpoint=False)
    if 0 < b < len(y):
        y[-b:] *= np.linspace(1, 0, b, endpoint=True)
    return y


def envelope(x: np.ndarray, win_s: float = 0.01) -> np.ndarray:
    env = np.abs(x) if x.ndim == 1 else np.mean(np.abs(x), axis=0)
    win = max(1, int(win_s * SR))
    return np.convolve(env, np.ones(win) / win, mode="same")


def trim_silence(x: np.ndarray, pad_pre: float = 0.012, pad_post: float = 0.040) -> tuple[np.ndarray, dict]:
    sm = envelope(x)
    peak = float(np.max(sm)) if sm.size else 0.0
    thr = max(0.012, 0.06 * peak)
    idx = np.where(sm >= thr)[0]
    info = {"onset_s": 0.0, "tail_s": 0.0, "active_s": 0.0, "threshold": round(thr, 5), "raw_s": round(len(x) / SR, 3)}
    if len(idx) == 0:
        info["empty"] = True
        return x, info
    start, end = int(idx[0]), int(idx[-1]) + 1
    info["onset_s"] = round(start / SR, 3)
    info["tail_s"] = round((len(x) - end) / SR, 3)
    info["active_s"] = round((end - start) / SR, 3)
    pre = int(pad_pre * SR)
    post = int(pad_post * SR)
    a = max(0, start - pre)
    b = min(len(x), end + post)
    y = fade(x[a:b], 0.005, 0.018)
    info["empty"] = False
    return y, info


def peak_normalize(x: np.ndarray, target: float) -> np.ndarray:
    m = float(np.max(np.abs(x))) if x.size else 0.0
    if m < 1e-6:
        return x
    return x * (target / m)


def stats(x: np.ndarray) -> dict:
    mono = x if x.ndim == 1 else np.mean(x, axis=0)
    peak = float(np.max(np.abs(x))) if x.size else 0.0
    rms = float(np.sqrt(np.mean(mono * mono))) if mono.size else 0.0
    sm = envelope(mono)
    thr = max(0.012, 0.06 * float(np.max(sm) if sm.size else 0))
    idx = np.where(sm >= thr)[0]
    active = (idx[-1] - idx[0]) / SR if len(idx) else 0.0
    # spectral centroid of the active region
    if len(idx) > 64:
        seg = mono[idx[0]: idx[-1] + 1]
        n = 1 << int(np.ceil(np.log2(max(256, len(seg)))))
        spec = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), n=n))
        freqs = np.fft.rfftfreq(n, 1 / SR)
        den = float(np.sum(spec)) or 1.0
        centroid = float(np.sum(freqs * spec) / den)
        # zero crossing rate
        zc = float(np.mean(np.abs(np.diff(np.signbit(seg))))) if len(seg) > 1 else 0.0
    else:
        centroid = 0.0
        zc = 0.0
    crest = (peak / rms) if rms > 1e-9 else 0.0
    return {
        "peak": round(peak, 4),
        "rms": round(rms, 5),
        "crest": round(crest, 2),
        "active_s": round(active, 3),
        "len_s": round((x.shape[-1] if x.ndim else 0) / SR, 3),
        "centroid_hz": int(round(centroid)),
        "zcr": round(zc, 4),
    }


def varispeed(x: np.ndarray, rate: float) -> np.ndarray:
    rate = float(min(2.2, max(0.4, rate)))
    n = max(8, int(round(len(x) / rate)))
    t = np.linspace(0, len(x) - 1.0001, n)
    i = np.floor(t).astype(int)
    f = t - i
    return x[i] * (1 - f) + x[np.minimum(i + 1, len(x) - 1)] * f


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


def make_ir(dur: float, decay: float, hp: float, lp: float, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    ir = rng.normal(0, 1, n) * np.exp(-np.arange(n) / max(1, decay * SR))
    fade_in = int(0.006 * SR)
    ir[:fade_in] *= np.linspace(0, 1, fade_in, endpoint=False)
    ir = highpass(ir, hp)
    ir = lowpass(ir, lp)
    ir /= (np.sqrt(np.sum(ir * ir)) or 1.0)
    return ir


def reverb_mono(x: np.ndarray, ir: np.ndarray, wet: float) -> np.ndarray:
    y = fftconvolve(x, ir, mode="full")
    dry = np.zeros_like(y)
    dry[: len(x)] = x
    return (1 - wet) * dry + wet * y


def dread_warp(mono: np.ndarray, seed: int) -> np.ndarray:
    """Lower, a bit detuned, reverby. Stereo. No extra API calls."""
    # ~ -3 semitones, slight L/R detune so it isn't a dry mono drop
    L = varispeed(mono, 0.84)
    R = varispeed(mono, 0.815)
    n = max(len(L), len(R))
    left = np.zeros(n)
    right = np.zeros(n)
    left[: len(L)] = L
    right[: len(R)] = R
    x = np.stack([left, right], axis=0)
    x = highpass(x, 90)
    x = lowpass(x, 2600, order=3)
    # short pre-delay so it feels a little further back
    pre = int(0.035 * SR)
    delayed = np.zeros((2, x.shape[1] + pre))
    delayed[:, pre:] = x * 0.88
    delayed[:, : x.shape[1]] += x * 0.18
    ir = make_ir(1.6, 0.90, 140, 3000, seed=seed)
    ir_r = ir.copy()
    if len(ir_r) > 32:
        ir_r = np.roll(ir_r, 11)
        ir_r[:11] *= 0
    left = reverb_mono(delayed[0], ir, wet=0.52)
    right = reverb_mono(delayed[1], ir_r, wet=0.52)
    n = max(len(left), len(right))
    y = np.zeros((2, n))
    y[0, : len(left)] = left
    y[1, : len(right)] = right
    # a quiet low ghost under the whisper
    ghost = lowpass(y, 350) * 0.22
    y = y * 0.95 + ghost
    y = np.stack([fade(y[0], 0.02, 0.32), fade(y[1], 0.02, 0.32)], axis=0)
    # keep it quieter than the clean peanut-gallery lines
    peak = float(np.max(np.abs(y))) or 1.0
    return y * (0.68 / peak)


def word_count(text: str) -> int:
    return len([w for w in text.replace("...", " ").split() if w])


def expected_duration(text: str, speed: float, has_chuckle: bool) -> tuple[float, float]:
    # casual speech ~ 0.32–0.45 s/word, plus a little for ellipses
    words = word_count(text)
    extra = 0.25 * text.count("...")
    base = words * 0.38 + extra
    lo = (base * 0.45) / speed
    hi = (base * 1.85) / speed
    if has_chuckle:
        lo += 0.20
        hi += 1.80
    # slow/whisper wrapping also lengthens
    return lo, hi


def flag_take(spec: dict, st_raw: dict, trim_info: dict, st_trim: dict, before_norm_peak: float) -> list[str]:
    flags = []
    if trim_info.get("empty"):
        flags.append("silent_after_trim")
    if st_raw["len_s"] < 0.15:
        flags.append("raw_too_short")
    if before_norm_peak < 0.04:
        flags.append(f"very_quiet_peak_{before_norm_peak:.3f}")
    if st_trim["rms"] < 0.02:
        flags.append(f"low_rms_{st_trim['rms']}")
    lo, hi = expected_duration(spec["text"], spec["speed"], "[chuckle]" in spec["sent"])
    dur = st_trim["active_s"] or st_trim["len_s"]
    if dur < lo:
        flags.append(f"shorter_than_expected_{dur:.2f}s_vs_{lo:.2f}-{hi:.2f}")
    if dur > hi:
        flags.append(f"longer_than_expected_{dur:.2f}s_vs_{lo:.2f}-{hi:.2f}_tags_may_have_been_spoken")
    # flat-sounding proxy: unusually dull spectrum on a "loud"/excited good line
    if spec["group"] == "good" and st_trim["centroid_hz"] and st_trim["centroid_hz"] < 800:
        flags.append(f"dull_centroid_{st_trim['centroid_hz']}hz")
    # a polite spoken "Good job" still has energy; a near-click does not
    if st_trim["active_s"] < 0.28:
        flags.append("active_under_0.28s")
    return flags


def generate() -> list[dict]:
    if "zagan" in {v["voice_id"] for v in VOICES}:
        raise SystemExit("Zagan is reserved as the narrator and must not be used")
    planned = planned_characters()
    est = planned * USD_PER_MILLION / 1_000_000
    print(f"planned {len(VOICES)} voices x {len(LINESPEC)} lines = {len(VOICES)*len(LINESPEC)} takes, "
          f"{planned} characters, ~${est:.5f} (cap $0.05 / {CHAR_CAP} chars)", flush=True)
    if planned > CHAR_CAP:
        raise SystemExit("planned spend is over the $0.05 cap; refusing to run")

    records = []
    billed = 0
    RAW.mkdir(parents=True, exist_ok=True)
    for voice in VOICES:
        for spec in LINESPEC:
            dest = RAW / f"{spec['group']}-{spec['slug']}-{voice['voice_id']}.mp3"
            nchars = chars_billed(spec["sent"])
            if dest.exists() and dest.stat().st_size > 1000:
                # already generated; count chars as billed in a prior run of this job
                audio = dest.read_bytes()
                head = audio[:3]
                rec = {
                    "file": str(dest.relative_to(ROOT)),
                    "voice_id": voice["voice_id"],
                    "voice_name": voice["name"],
                    "speed": spec["speed"],
                    "text_sent": spec["sent"],
                    "text": spec["text"],
                    "group": spec["group"],
                    "slug": spec["slug"],
                    "characters": nchars,
                    "bytes": len(audio),
                    "http_status": 200,
                    "skipped_existing": True,
                    "looks_like_mp3": head == b"ID3" or (len(audio) > 1 and audio[0] == 0xFF and (audio[1] & 0xE0) == 0xE0),
                }
                print(f"SKIP existing {dest.name} bytes={len(audio)}", flush=True)
            else:
                if billed + nchars > CHAR_CAP:
                    raise SystemExit(f"refusing next request: billed {billed}+{nchars} would exceed {CHAR_CAP} char cap")
                rec = tts(spec["sent"], voice["voice_id"], dest, speed=spec["speed"])
                rec["voice_name"] = voice["name"]
                rec["text"] = spec["text"]
                rec["group"] = spec["group"]
                rec["slug"] = spec["slug"]
                rec["skipped_existing"] = False
            billed += rec["characters"]
            records.append(rec)

    usd = billed * USD_PER_MILLION / 1_000_000
    summary = {
        "endpoint": ENDPOINT,
        "model": "none (API has no model field; docs name this Text to Speech)",
        "voices": VOICES,
        "lines": [{"group": s["group"], "slug": s["slug"], "text": s["text"], "sent": s["sent"], "speed": s["speed"], "characters": chars_billed(s["sent"])} for s in LINESPEC],
        "records": records,
        "total_characters": billed,
        "estimated_usd_at_15_per_million": round(usd, 6),
        "cap_usd": 0.05,
        "zagan_used": False,
        "elevenlabs_used": False,
        "note": "This job only. Earlier narrator and YAY/Boo samples were billed separately and are not included here.",
    }
    LOGS.mkdir(parents=True, exist_ok=True)
    BILLING.write_text(json.dumps(summary, indent=2) + "\n")
    print(f"BILLING total_characters={billed} est_usd={usd:.6f} log={BILLING}", flush=True)
    return records


def process(records: list[dict]) -> None:
    LINES.mkdir(parents=True, exist_ok=True)
    measures = []
    manifest = []
    flags_all = []

    for rec in records:
        spec = next(s for s in LINESPEC if s["slug"] == rec["slug"] and s["group"] == rec["group"])
        raw_path = ROOT / rec["file"]
        stem = f"{spec['group']}-{spec['slug']}-{rec['voice_id']}"
        x = decode_mp3(raw_path)
        st_raw = stats(x)
        pad_post = 0.055 if spec["group"] == "dread" else 0.040
        y, trim_info = trim_silence(x, pad_pre=0.012, pad_post=pad_post)
        before_peak = float(np.max(np.abs(y))) if y.size else 0.0
        target = 0.72 if spec["group"] == "dread" else 0.89
        y = peak_normalize(y, target)
        y = fade(y, 0.005, 0.018)
        st_trim = stats(y)
        flags = flag_take(spec, st_raw, trim_info, st_trim, before_peak)
        if not rec.get("looks_like_mp3", True):
            flags.append("not_mp3")

        wav_path = LINES / f"{stem}.wav"
        mp3_path = LINES / f"{stem}.mp3"
        write_wav(wav_path, y)
        write_mp3(wav_path, mp3_path, 1)
        wav_path.unlink(missing_ok=True)

        mid = f"{spec['group']}-{spec['slug']}-{rec['voice_id']}"
        entry = {
            "id": mid,
            "group": spec["group"],
            "text": spec["text"],
            "voice": rec["voice_id"],
            "file": f"lines/{mp3_path.name}",
            "durationSec": st_trim["len_s"],
        }
        manifest.append(entry)

        m = {
            "id": mid,
            "group": spec["group"],
            "slug": spec["slug"],
            "voice": rec["voice_id"],
            "text": spec["text"],
            "sent": spec["sent"],
            "speed": spec["speed"],
            "raw": st_raw,
            "trim": trim_info,
            "before_norm_peak": round(before_peak, 4),
            "trimmed": st_trim,
            "flags": flags,
            "file": entry["file"],
        }
        measures.append(m)
        if flags:
            flags_all.append((mid, flags))
            print(f"FLAG {mid}: {', '.join(flags)}", flush=True)
        else:
            print(f"TRIM {mid}: raw={st_raw['len_s']}s onset={trim_info['onset_s']}s "
                  f"out={st_trim['len_s']}s peak={st_trim['peak']} centroid={st_trim['centroid_hz']}Hz", flush=True)

        if spec["group"] == "dread":
            # warp the trimmed, normalized mono
            seed = 1000 + (["eve", "ara", "rex"].index(rec["voice_id"]) * 17) + (hash(spec["slug"]) % 97)
            warped = dread_warp(y, seed=seed)
            wst = stats(warped)
            wstem = f"{stem}-warped"
            wwav = LINES / f"{wstem}.wav"
            wmp3 = LINES / f"{wstem}.mp3"
            write_wav(wwav, warped)
            write_mp3(wwav, wmp3, 2)
            wwav.unlink(missing_ok=True)
            wentry = {
                "id": f"{mid}-warped",
                "group": "dread-warped",
                "text": spec["text"],
                "voice": f"{rec['voice_id']}-warped",
                "file": f"lines/{wmp3.name}",
                "durationSec": wst["len_s"],
            }
            manifest.append(wentry)
            measures.append({
                "id": wentry["id"],
                "group": "dread-warped",
                "slug": spec["slug"],
                "voice": wentry["voice"],
                "text": spec["text"],
                "trimmed": wst,
                "file": wentry["file"],
                "flags": [],
                "note": "code-warped (lower, slight L/R detune, dark reverb); no extra TTS",
            })
            print(f"WARP {wentry['id']}: {wst['len_s']}s peak={wst['peak']} centroid={wst['centroid_hz']}Hz", flush=True)

    # sibling duration outliers (same line, three voices)
    from collections import defaultdict
    by_line = defaultdict(list)
    for m in measures:
        if m["group"] in ("good", "bad", "dread"):
            by_line[m["slug"]].append(m)
    for slug, group in by_line.items():
        durs = [m["trimmed"]["len_s"] for m in group]
        med = float(np.median(durs))
        for m in group:
            if med > 0 and abs(m["trimmed"]["len_s"] - med) > 0.55 and (m["trimmed"]["len_s"] > med * 1.7 or m["trimmed"]["len_s"] < med * 0.55):
                flag = f"duration_outlier_vs_siblings_{m['trimmed']['len_s']}s_med_{med:.2f}"
                m["flags"].append(flag)
                flags_all.append((m["id"], [flag]))
                print(f"FLAG {m['id']}: {flag}", flush=True)

    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n")
    MEASURES.write_text(json.dumps({
        "takes": measures,
        "flagged": [{"id": i, "flags": f} for i, f in flags_all],
        "flagged_count": len({i for i, _ in flags_all}),
        "note": "Judged by measurement only; no listening. Flags are proxies, not ear verdicts.",
    }, indent=2) + "\n")
    print(f"wrote {MANIFEST} ({len(manifest)} entries) and {MEASURES}", flush=True)
    if flags_all:
        print(f"flagged {len({i for i, _ in flags_all})} takes (measurement only)", flush=True)
    else:
        print("no measurement flags", flush=True)


def main() -> None:
    if not os.environ.get("XAI_API_KEY"):
        raise SystemExit("XAI_API_KEY is not set")
    records = generate()
    process(records)


if __name__ == "__main__":
    main()
