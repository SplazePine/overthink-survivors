# Slice 5.1 notes: dread, paint, fast music (PROPOSED)
- Slice 5.1 = slice 5.0 + the dread dial, the painted world and the fast music box. The 5.0 folder and its live page were not touched. Its run-check result is a frozen test fixture (`tests/fixtures/run-check-5.0.json`).
- Book only: no new blocks, no book/, BLOCKS.md or TOOLS.md edits, no 19th block. Pins are unchanged (`tests/pins.json`). /workspace/gametools was not opened. No mesh, rig or image-to-3D. Art comes from Grok image tools plus Python prep. Music is coded Web Audio. No ElevenLabs, no narrator, no TTS.
- **Rule change:** `src/slice-game.js` now carries the dread rules, so it is no longer byte-identical to slice 4. The bots are compared to 5.0 instead (see README). Everything else in the rules is the same.

| # | Glue (file) | What it does | Possible future tool |
|---|---|---|---|
| D1 | **Dread dial data** (`src/dread.js`) | Floors, ceilings, tiers, move sizes, nudge, each card's dread value, the tier card lines and names, detune and drag curves. Pure data and functions. | (a "mood dial" book block, if a second game wants one) |
| D2 | **Dread rules** (`src/slice-game.js`: `dreadMove`, `dreadBump`, `dreadFloor`, `dreadCeil`, nudge) | Only resolved choices move the dial: card values, Hold, chain-ready, combos, debt paid, clean room. Floor bumps happen at each door and at level 6. The nudge deals a dark card after 3 picks when the dial lags. hud gets dread / tier / floor / ceil / log / bump / nudges, and the carry passes the dial between rooms. | |
| D3 | **Shadow by tier** (`slice-game.js` `shadowWantsAt`, held-return, combo pull) | Spoiled: a returning held pick moves it 1 closer. Dread: it wants a pick at 2, and combos pull it 1 closer. | |
| D4 | **Card words by tier** (`main.js` card caption via `flavorFor` / `nameFor`; `card.fresh` from `openPick`) | Tier lines, whispers, renamed cards; at Dread, lines about what you took or skipped. A badge marks a dark card (DARK). | |
| D5 | **The spring scale** (`main.js` `drawDreadScale`, `scaleRect`) | A code-drawn hanging scale on the left wall: spring, pan, pointer on 0-10, red floor tick, number and tier word, spring ease, "+0.3" / "floor" pops, flicker on a bump. Drawn again over the wave break and over the two dread tales. The thread list in the panel is capped so it never covers the scale. | |
| D6 | **Dread in the signal** (`src/decision-web.js`) | `dreadAfter` = the game's dial (0-10), `tier` 0-3, `dreadDelta` vs the last decision, a world event `dread-floor` on a bump. | |
| D7 | **Two tales** (`src/tales.js` rows 28-29) | `dread-scale` (the first decision that raises the dial) and `dread-floor` (the first floor bump). 29 tales in all. | |
| P1 | **Painted rooms** (`../art-source/prep_world.py` -> `src/art/world/*.webp`, `src/world-art.js`, `main.js` `drawFloor`) | 3 floors cropped and fit to the 9x6 board, plus 3 wall backdrops, tinted by the dial. The code floor is still the fallback. | |
| P2 | **Painted cutouts moved by code** (`main.js` `spr`, juice: lunge, flinch, bob, squash) | Butcher, mouse, Sausage Link and Shadow, from the step-1 cutouts. The Shadow gets a white blurred rim light and its tier behaviour (still / eyes up / delayed copy + Butcher outline). | |
| M1 | **Fast music box** (`src/music51.js`, `src/music51-voices.js`) | `planWindow` (pure, seeded) plans 2 beats at a time from mode / urgent / dial. `createMusic51` schedules it live (0.3 s look-ahead). Voices are the step-1 sample's. | (a "live score" block for adaptive music) |
| M2 | **Music steering** (`src/audio-glue.js`) | Frozen = a turn or any screen open; urgent = the Shadow 2 or closer, or breath 1 or less in a turn. Room cues go to music51, title / sad to the synth. Ducks and room-end stop music51 too. | |
| M3 | **Fanfare souring** (`src/synth.js`) | Sours at dial 6 (was 0.55 of the old guess). The last note dips from 3 (T2-T5). From 8.5 it stops one note early and the drum is late. | |
| X1 | **Room shot mode** (`main.js` `#shot=room`) | A SHOT SET-UP carry sets the starting dial for README frames, and the pick leans light or dark. Test and frame tool only; tales are off. | |
| X2 | **Tests** | New: `tests/dread.mjs`, `tests/music.mjs`, `tests/compare-5-0.mjs`. Updated: `tests/verify.mjs`, `tests/audio.mjs`, `tests/signal.mjs`, `tests/audio-cdp.mjs`, `tests/tales-cdp.mjs`, `tools/run-check.mjs`, `tools/shoot.sh`, `verify.sh`. | |

**Gaps / honest limits**
- I cannot listen. The music is checked by event counts, tempo, detune values and the real-browser schedule, not by ear. Splaze's ear is the check.
- In bot runs the dial maxes out in Room 3 (pro reaches 9.5, the ceiling). Spoiled and Dread may come too early or stay too long for a human; the numbers are placeholders (NUMBERS.md).
- Creatures do not yet change by tier (no new behaviour, no tier labels on them). The Shadow is the only one that does. Creature tier changes are left for slice 5.4 per the sketch.
- The level-6 floor never happens in bot runs (they reach about level 4). It is covered by `tests/dread.mjs` only.
- The room shots use a set-up carry to start at a set dial. Real play reaches those dials only through choices.
- index.html grew from 2.91 MB to about 3.5 MB (the painted world adds about 350 KB of webp, base64 in the file).
- Card words at Dread speak about "last time" within this run (taken or seen earlier in the run), not across runs.

**Toolman proposals (not built as tools)**
- **P3 Mood Dial tool:** one number moved by decisions only, with floors and ceilings, tiers, a nudge and a checker that time never moves it. Here it is game glue (`dread.js` + `slice-game.js`).
- **P4 Live Score tool:** a pure window planner plus a look-ahead scheduler with mode / urgency / mood inputs, and a test harness that reads the plan without audio. Here it is game glue (`music51.js`).

---

# (history) Slice 5.0 GAPS
