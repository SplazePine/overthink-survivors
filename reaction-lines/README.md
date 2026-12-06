# Reaction lines

Pick-reaction voice lines for Overthink Survivors, generated with xAI Grok text-to-speech (Eve, Ara, Rex only). Zagan was not used. No ElevenLabs.

Approved lines and voices: Splaze, card t402s1546.

## Layout

- `lines/` — trimmed MP3s named `<good|bad|dread>-<slug>-<voice>.mp3`, plus `dread-<slug>-<voice>-warped.mp3` for the nine code-warped dread takes.
- `manifest.json` — 54 entries of `{id, group, text, voice, file, durationSec}`. Slice 5.2 can wire from this file. `group` is `good`, `bad`, `dread`, or `dread-warped`. Warped entries use a `voice` value like `eve-warped`.
- `raw/` — untrimmed API output, not for the game.
- `src/generate_lines.py` — the generator. Reads `XAI_API_KEY` from the environment and never writes it.
- `logs/tts-billing.json` — characters and estimated cost for this job.
- `logs/measures.json` — duration, peak, RMS, centroid, and measurement flags.
- `index.html` — the listening page.

## Billing

1,785 characters sent this job, about $0.0268 at $15 per 1M characters, under the $0.05 cap.
