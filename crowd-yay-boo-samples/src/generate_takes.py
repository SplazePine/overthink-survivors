#!/usr/bin/env python3
"""Generate short YAY / Boo takes via xAI TTS. Never prints or writes the API key.

Only three voices (Splaze t396u): Eve, Ara, Rex. Zagan is reserved as the narrator
and is not used. Narration is still on hold. No ElevenLabs.
"""
from __future__ import annotations

import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "takes"
LOG = ROOT / "logs" / "tts-billing.json"
ENDPOINT = "https://api.x.ai/v1/tts"
USD_PER_MILLION = 15.0

# Three voices that contrast: energetic female, warm female, confident male.
VOICES = [
    {"voice_id": "eve", "name": "Eve", "gender": "female", "why": "energetic, bright and high — the excited cheer"},
    {"voice_id": "ara", "name": "Ara", "gender": "female", "why": "warm, softer timbre than Eve — a second woman in the crowd"},
    {"voice_id": "rex", "name": "Rex", "gender": "male", "why": "confident and lower — the body of a cheer or a boo"},
]

# Short exclamations + a few speech-tag variants. Tags are billed as characters.
# Wrapping tags from the TTS docs: soft, whisper, loud, build-intensity,
# decrease-intensity, higher-pitch, lower-pitch, slow, fast, sing-song, singing, emphasis.
TAKES = [
    {"id": "yay",        "kind": "yay", "text": "YAY!", "speed": 1.15},
    {"id": "yaaay",      "kind": "yay", "text": "Yaaay!", "speed": 1.05},
    {"id": "woo",        "kind": "yay", "text": "Woo!", "speed": 1.2},
    {"id": "hooray",     "kind": "yay", "text": "Hooray!", "speed": 1.1},
    {"id": "yay-loud",   "kind": "yay", "text": "<loud>YAY!</loud>", "speed": 1.15},
    {"id": "yay-laugh",  "kind": "yay", "text": "[laugh] Yay!", "speed": 1.1},
    {"id": "yay-fast",   "kind": "yay", "text": "<fast><higher-pitch>Yay!</higher-pitch></fast>", "speed": 1.2},
    {"id": "boooo",      "kind": "boo", "text": "Boooo!", "speed": 0.9},
    {"id": "booo",       "kind": "boo", "text": "Booo!", "speed": 0.95},
    {"id": "boohoo",     "kind": "boo", "text": "Boo-hoo!", "speed": 0.9},
    {"id": "ewww",       "kind": "boo", "text": "Ewww!", "speed": 1.0},
    {"id": "boo-loud",   "kind": "boo", "text": "<loud>Boooo!</loud>", "speed": 0.9},
    {"id": "boo-low",    "kind": "boo", "text": "<lower-pitch><slow>Boooo!</slow></lower-pitch>", "speed": 0.85},
]


def chars_billed(text: str) -> int:
    return len(text)


def tts(text: str, voice_id: str, dest: Path, speed: float = 1.0) -> dict:
    key = os.environ.get("XAI_API_KEY")
    if not key:
        raise SystemExit("XAI_API_KEY is not set")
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
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            audio = resp.read()
            status = resp.status
            ctype = resp.headers.get("Content-Type", "")
    except urllib.error.HTTPError as e:
        err_body = e.read()[:400]
        # never include the request headers (they hold the key)
        raise SystemExit(f"TTS failed HTTP {e.code} voice={voice_id} dest={dest.name} body[:400]={err_body!r}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(audio)
    head = audio[:3]
    rec = {
        "file": str(dest.relative_to(ROOT)),
        "voice_id": voice_id,
        "speed": speed,
        "text": text,
        "characters": chars_billed(text),
        "bytes": len(audio),
        "http_status": status,
        "content_type": ctype,
        "elapsed_s": round(time.time() - t0, 3),
        "looks_like_mp3": head == b"ID3" or (len(audio) > 1 and audio[0] == 0xFF and (audio[1] & 0xE0) == 0xE0),
    }
    print(
        f"OK voice={voice_id} file={dest.name} chars={rec['characters']} "
        f"bytes={rec['bytes']} type={ctype} mp3={rec['looks_like_mp3']} {rec['elapsed_s']}s"
    )
    return rec


def main() -> None:
    planned = sum(chars_billed(t["text"]) for t in TAKES) * len(VOICES)
    est = planned * USD_PER_MILLION / 1_000_000
    print(f"planned {len(VOICES)} voices x {len(TAKES)} takes = {len(VOICES)*len(TAKES)} files, {planned} characters, ~${est:.5f}")
    if est > 0.10:
        raise SystemExit("planned spend is over the $0.10 cap; refusing to run")
    if "zagan" in {v["voice_id"] for v in VOICES}:
        raise SystemExit("Zagan is reserved as the narrator and must not be used")

    records = []
    for voice in VOICES:
        for take in TAKES:
            dest = OUT / f"{take['kind']}-{take['id']}-{voice['voice_id']}.mp3"
            rec = tts(take["text"], voice["voice_id"], dest, speed=take["speed"])
            rec["take_id"] = take["id"]
            rec["kind"] = take["kind"]
            rec["voice_name"] = voice["name"]
            rec["gender"] = voice["gender"]
            records.append(rec)

    total_chars = sum(r["characters"] for r in records)
    summary = {
        "voices": VOICES,
        "takes": TAKES,
        "records": records,
        "failed": [],
        "new_characters": total_chars,
        "estimated_usd_this_batch_at_15_per_million": round(total_chars * USD_PER_MILLION / 1_000_000, 6),
        "note": "This job only. Earlier narrator samples were billed separately and are not included here.",
        "zagan_used": False,
        "elevenlabs_used": False,
    }
    LOG.parent.mkdir(parents=True, exist_ok=True)
    LOG.write_text(json.dumps(summary, indent=2) + "\n")
    print(
        f"DONE-GENERATING {len(records)} takes, {total_chars} characters, "
        f"~${summary['estimated_usd_this_batch_at_15_per_million']:.5f}  log={LOG}"
    )
    # wording: do not say the project is DONE


if __name__ == "__main__":
    main()
