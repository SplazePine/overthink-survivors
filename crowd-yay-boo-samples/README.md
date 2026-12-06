# YAY!s and Boos — crowd samples (not in the game yet)

Listening page (once published): https://splazepine.github.io/overthink-survivors/crowd-yay-boo-samples/

Splaze asked for YAYs and Boos on the fanfare (t394u), picked Grok Voice for a real-sounding crowd, then “not 10 just 3” (t396u). Samples only. Not wired into any slice. The narrator is still on hold. Zagan was not used. No ElevenLabs.

## Voices
- **Eve** (female, energetic) — bright and high
- **Ara** (female, warm) — a softer timbre than Eve
- **Rex** (male, confident) — the lower body of a cheer or a boo

## What’s here
- `takes/` — 39 raw xAI TTS MP3s (3 voices × 13 short exclamations and tagged variants)
- `takes/wav/` and `takes/trimmed/` — silence-trimmed solos used by the mixer and the page
- `crowd/` — coded stereo mixes: T2 small yay, T3 medium yay, T4/T5 big cheer, small boo, big boo, hollow slow yay, boo from the dark
- `src/generate_takes.py` — the TTS job (never prints the API key)
- `src/crowd.py` — the mixer (no API calls)
- `logs/tts-billing.json` — 555 characters, about $0.0083 at $15 / 1M

Not DONE. Your ears decide which takes belong on the fanfare.
