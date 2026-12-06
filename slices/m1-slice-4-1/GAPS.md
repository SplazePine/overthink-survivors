# Slice 4.1 notes (The Run + full coded audio)
- Slice 4.1 = slice 4 + sound, nothing else. `src/slice-game.js` is byte-identical to slice 4's (sha256 4b5ff4f3...b095ad; verify checks it), so every rule, bot result and Replay code is unchanged. Slice 4's folder and live page were not touched.
- Book only. No narrator, no TTS, no API call, no ElevenLabs, no recordings, no library sounds: every sound is code. No book/, BLOCKS.md or TOOLS.md edits. No 19th block. No mesh, rig or image-to-3D. Narration is on hold (Splaze, t375u).
| # | Glue (file) | What it does | Block 9 or my synth | Possible future tool |
|---|---|---|---|---|
| A1 | **Effects kit** (`src/audio-kit.js`, 27 Soundspell lines) | Butcher: step, whoosh, cleave thunk, skewer stab, dodge, death thud. Mice: squeak, nibble, death pop. Sausage Link: slither, lash crack, coil snap, death splat. Shadow: creeping step, breath. Cards/UI: deal, flip, stamp, locked clunk, sheath. World: freeze whoosh, ice crack, thaw, gem chime, level-up ding, combo sting, door. | **Block 9** (frozen Audio System v1.1 in `src/lib/audio-system.js`, pinned to the book copy). It plays the kit through its mixer; rate 24000 Hz to save CPU; output routed to my effects gain via `opts.out`. | none needed |
| A2 | **Fanfare ladder T1-T5** (`src/synth.js` `createSynth().fanfare`) | T1 tick + sparkle; T2 stamp + 3 brass notes; T3 snare roll + 4-note brass; T4 roll + 9-note phrase + cymbal; T5 long roll + 13-note phrase + cymbal + chord. T3 and T5 have a SOURED arrangement; T1/T2/T4 lean flat in proportion to dread. | **My synth** (Web Audio oscillators + filtered noise, seeded). | Audio System: a "fanfare ladder" / layered-sting helper with a dread input. |
| A3 | **Music box waltz, live dread detune** (`synth.js` `update`, `CUES`) | One 8-bar 3/4 waltz as 5 cues: title (clean), room1 (slightly off), room2 (more detuned, slower, a missing note), room3 (warped, drags more each loop, spring winds down at the end of each loop, 3 missing notes), sad (wave-break version: octave down, flat third, slow). A look-ahead scheduler reads the live dread when each note is scheduled: detune, wobble, tempo drag, random dropped notes above 0.5. | **My synth.** I did not use Tunescript v2: as I read it, a tune has moods and stings but no per-note live input for detune / tempo / dropped notes from game state. | Tunescript: a live "param" lane (detune, tempo, drop chance) driven by the host. |
| A4 | **Stings and voice-ish blips** (`synth.js`) | Win sting (room cleared) and the full win sting (run won), death sting; hurt grunt and low-breath gasp as a saw through two formant band-passes. | **My synth** (Soundspell has no formant filter). | Soundspell: a formant / vowel layer type. |
| A5 | **Audio glue observer** (`src/audio-glue.js`) | Watches the game read-only each logic tick (hud, board state, new log lines, and Screens' `open` / `pick` / `deny` events) and plays sounds. Never writes the game, never feeds it a random number, the game never reads it. Keeps a play-event log (`__SLICE__.audio.events`) that the tests read. | glue | Choice & Meter Screens: an event list for "card dealt / flipped" would replace the guesses. |
| A6 | **Dread 0..1** (`audio-glue.js` `dreadOf`) | 0.12 + room (0 / 0.275 / 0.55) + shadow closeness^1.5 x 0.14 + missing HP x 0.10 + 0.04 in debt; smoothed (5% per tick). Room 1 stays under 0.40 and never sours; room 2 sours when hurt with the shadow close; room 3 is always soured. The title is 0. | glue | none |
| A7 | **Visual pops** (`main.js` `firePop`, `POPS`, `drawPops`) | T1 sparkles at the Butcher; T2 + a ring; T3 ring + 46 confetti + small shake; T4 pink double ring + 80 confetti + flash + shake; T5 gold flash + 190 confetti + rings + shake. Past ~0.38 dread confetti turns to ash (gray flakes and a few embers); fully by ~0.75. Soured pops are gray. Deterministic hash, no Math.random. Capped at 420 particles. | glue (canvas only) | none |
| A8 | **Sound panel** (`src/audio-ui.js`) | SOUND chip bottom right; click it or press O. Music and Effects sliders (mouse; `[` `]` and `-` `=` keys), a Voice slider that is DISABLED and labelled "narrator coming later" (no voice setting is stored), a Mute button. N mutes. Settings saved in localStorage (`overthink-survivors-audio-v1`). | glue | none |
| A9 | **Unlock rule** (`audio-glue.js` `unlock`) | Nothing is created or played before the first real key press or click. A script-made (untrusted) event does not count; tests set `allowUntrusted` (URL `#audiotest`) plus Chrome's autoplay flag to run the real engines under the scripted player. | glue | none |
| A10 | **Tests** (`tests/audio.mjs`, `tests/audio-cdp.mjs`, `tests/verify.mjs`, `verify.sh`) | audio.mjs: kit parses and renders, every glue name exists in the kit, 9 whole bot runs give identical results with and without the glue watching, the play log has the expected sounds / tiers / cues, deterministic. audio-cdp.mjs: real Chrome, real AudioContext, scripted live run, 0 console errors, panel / sliders / mute / saved settings, output level measured. verify.mjs: the slice-4 "audio is HELD" rule is replaced by four rules (AudioContext only in `audio-glue.js`; no audio files; no narrator / TTS / ElevenLabs / network; `slice-game.js` == slice 4). | glue | none |
- **Block 9 pin:** `src/lib/audio-system.js` is byte-identical to the book copy and listed in `tests/pins.json`. It contains one `Math.random(` behind the planted drill fault `PB_RNG_MATH`, so the slice-4 "no Math.random( in src/" rule now skips that one file and instead asserts that line is the only one and that nothing passes a `fault:` option.
- **M key conflict:** Splaze asked for M to mute, but M is already the web (every thread you tied) in slice 4, so the mute key is **N**. One line in `audio-ui.js` (`KeyN`) if he wants it moved and the web re-keyed.
- **Honest limits:** (1) I cannot listen. Levels were measured (kit peaks 0.5-1.0, fanfares 0.57-0.91, voice blips ~0.5, music 0.44-0.51 before the gains; real-browser output peak < 1 after a master compressor), not judged by ear. Splaze's ears are the check. (2) Strike whoosh + thunk play when the blow's log line appears (when it resolves), not at the key press. (3) The pick fanfare ring bursts from the screen centre, not from the card that was picked. (4) T1 is one per decision (a strike also ends the turn, so a 0.2 s guard keeps it to one). (5) The level-up ding plays when the level rises; the T3 fanfare plays when the level pick is made. (6) Rooms 2 and 3 start on the sad waltz during the wave break; the room's own waltz starts when the bargain is picked, and R (replay) restarts that. (7) Mobile and Safari were not tested (the `webkitAudioContext` name is handled). (8) The 24 kHz mixer rate is slightly lo-fi on purpose (CPU). (9) The bots reach most sounds; Skewer, coil snap, Hold the Knife, locked clunk, combo pick and strike pick are covered by the directed test through the glue's real handlers with a stub game.
- index.html is 2.84 MB (slice 4: 2.67 MB): the audio is about 0.17 MB of code, and no sound files.

# Slice 4 notes (The Run: chains + combos, 3 rooms, wave breaks)
- Book only. All of it is game-side glue, with no book/TOOLS/BLOCKS/receipt edits. /workspace/gametools was not opened. No 19th block. No audio, mesh, rig or image-to-3D.
| # | Glue (file) | What it does | Possible future tool |
|---|---|---|---|
| R1 | **Run of rooms** (`slice-game.js` `ROOMS`, `makeSliceGame({room, carry})`, `carryOut()`, `roomSeed`) | One Turn Checker game = one room. The run chains rooms by passing a carry object (HP, max HP, XP, level, gems, debt, shadow, strikes, chains, ready combos, held pick, run totals). Room seed = seed + 1000×(room−1). | A "Run / Room Sequencer" block: rooms list, carry schema, per-room seed, one replay code for a whole run. |
| R2 | **Wave break** (pick trigger `break`, pool `break`, family `bargain`) | Room >1 opens on a 3-card bargain pick. Door rules: +2 HP, full breath, +2 XP, hoard interest, then any carried held pick. | Choice & Meter Screens: a named "intermission" screen with its own backdrop. Here, main.js paints the backdrop and banner. |
| R3 | **Chains + combos** (`S.chains`, `S.ready`, `pullsOf`, `CHAINS`, pool `combo`) | Each pick pulls its thread. At 3 (4 = big) a combo card is put into the next pick. It goes first, replaces the last card dealt (≤5 cards, ≥1 regular), and is never credit-locked. | Threads block: a "pull count + payoff" field per thread. |
| R4 | **The Long Pause double take** (`S.pause` → `p.double`, `p.only`) | After taking one card, the same offer reopens without Hold the Knife and without combos. | Screens: a "pick N" option. |
| R5 | **Kill XP / room XP / run totals** (`gainXp`, `levelCheck`, `runTotals`) | Kills give XP on their own and rooms give XP at the door, so level-ups happen across the run. No level pick after the room is won (it is checked at the door). | — |
| R6 | **Run check** (`tools/run-check.mjs`) | Plays whole runs with the pinned checker bot, room by room, and replays every room and the whole run. Each room's verdict uses the healthiest pro carry at that door. | Turn Checker Bot: a multi-room "run" mode. Today one checker call = one room, and the harness chains them. |
| R7 | **Room pill, chain HUD, ripple-map web cards, combo frame, wave-break art, room-cleared and run-summary cards** (`main.js`) | Visual only. They read `hud()` / `threads()` / `runTotals()`. | — |
| R8 | **demoKey scripted player** (`main.js`, used by shots and the live test only) | Scores moves like the pro bot and presses only real keys (no direct calls), so replays stay key-only. | — |
- **Bugs fixed on the way:** the breath dial showed 8/6 after a break, so the meter max now follows max breath. Toasts duplicated lines (a 3.2 bug); fixed with turn+text keys. The room pill and the WAVE BREAK banner overlapped the HP rail; both were moved. 6-card tables clipped text, which led to the slot rule above.
- **Gaps:** The Long Pause is exercised by verify.mjs only (the bots rarely hold). It Fights for You dominates (most cards are shadow-tagged). The combo and web shots are staged from a pre-pulled carry (labelled in README). The room-3 verdict needs the healthiest carry because a weak carry plus 2 sausages can lose (by design, the run should bite). There is no between-room save, since a run is meant to be one sitting.
- index.html is now 2.67 MB (46 images, 1.16 MB of art). Lazy loading or an atlas would be next if rooms add more art.

# 3.2 notes (Cartoon cards & new HUD)
- Rules unchanged; replay hash 97fabc9c as in 3.1. Book only, glue in src/main.js, no book/TOOLS/BLOCKS edits, /workspace/gametools not opened, no audio/mesh/rig/image-to-3D.
- Card text edit: Small Steps now reads "Next hit: N less. Cost: 1 breath, 1 gem next kill." (the old line was trimmed beside the LOCKED pill at 5 cards). Display only.
- The icon row and seals sit inside Screens' fixed card layout (header row, 34% art window): at most 4 chips fit; extra costs are in the text. A card with no thread (e.g. Cold Lungs) has no seal on purpose.
- Chips are a table in main.js (CHIPS) keyed by card id; the probe fails if a number is not in the card text, so a rebalance that changes a text must change the table.
- Screens' meters are clipped out and repainted by the glue (hudRects from layout().meters); the diegetic HUD must stay inside those rects (the card region avoids them).
- Painted cards: 35 R2 WebPs in src/art/ (inlined by the build). Strike cards have no art window in Screens (compact), so the strike art is drawn by the frame hook behind the text; a Screens option for a strike art strip would be cleaner (possible future tool).
- Image size is the page cost: index.html grew from 0.50 MB (3.1) to 2.10 MB. Fine for one locker; a full deck per room would want lazy loading (fetch per card on first show) or a sprite atlas.
- Shots wait for the art to load (artReady, with a 3 s fallback); the live game simply shows the code placeholder for the first frames until each image decodes.
- **What a full R2 pass on the world would need** (not done; the board was only nudged):
  1. Floor: replace the brown wood-grain tiles with flat teal/white locker tiles with ink grout lines (the cards' teal), keep the threat/safe/loot overlays readable on it.
  2. Props: carcasses, hooks and the wall frame redrawn with thick ink outlines and flat pink/red shading like the paintings (today: soft gradients).
  3. The shadow on the board: the R2 hooded navy figure with two white eyes (today a faint gray ghost), at board scale.
  4. Creatures: a full redraw of the Sausage Link with the painted card's googly eyes and mouth; mice with the painted round glasses, cane and cape.
  5. HUD props: the meat rail, butcher's tag and breath dial re-inked (outline weight, flat fills), the threads panel and toasts on a warmer card-stock color.
  6. Title: a painted R2 title scene (Butcher in the tub) replacing the code drawing, or the code drawing fully re-inked.
  7. A palette sheet (ink #150e0b, apron #c22a2e, skin #e8a46c, teal walls, candy accents) used by every draw function, plus outline width as one constant.
  Rough size: a whole slice on its own (all visual, replay unchanged).

# M1 slice 3.1 POLISH — glue pieces and gaps (Newmann, PROPOSED)

Slice 3.1 is slice 3 with a polish pass (Splaze t347u, "ok lets do a polish pass"). Everything new is **game-side**: the card rewrite and two small
new threads live in `src/slice-game.js`; every visual (title, juice, look) lives in `src/main.js` and only **reads** the game. The same 17 book
files are pinned byte-identical. No book / TOOLS.md / BLOCKS.md / receipt edits, /workspace/gametools not opened, no audio, mesh, rig or image-to-3D.

## New in 3.1 (game-side glue)
| # | Glue (file) | What it does | Possible future tool |
|---|---|---|---|
| P1 | **Card voice** (`PICKS[id].flavor`, `.tag`; `PICK_FLAVOR`) | Each pick card has a flavor line and a thread tag. The card's art key is `pick:<id>`, so the art callback paints the glyph plus the flavor as a caption. Screens has no flavor field. | Choice & Meter Screens: an optional `flavor` line on cards. |
| P2 | **Card frame** (`main.js` `cardFrame`, via Screens' `frame` hook) | Lacquered card body, family color band, glow when chosen. | None (it's the hook doing its job). |
| P3 | **Deal / flip / hover lift** (`main.js` `drawScreensJuiced`) | Screens draws into an offscreen canvas; the host composites each card slot from `layout().screens[].slots[].rect` with its own slide, flip and lift. Hover is the host's own pointer tracking (visual only). | Screens: built-in deal and hover-lift animations (today: a fade + slide-in for the whole screen, and an 8 px lift on the selected card). |
| P4 | **Juice from hud diffs** (`main.js` `juice()`) | Each tick compares HP, creature HP, gems/XP, the shadow and the mode with the last tick and spawns visual effects: shake, hit flash, damage numbers, kill burst, gem sparkle, shadow pulse, freeze beat. Never written back. | An "event feed" in the game API (hit/heal/kill/gem events with positions). The book tools emit some, but not in one place. |
| P5 | **Wind-up poses** (`windup` = a shown plan that hits when this turn ends) | The sausage rears and glows; a mouse crouches, bares teeth and shows "!". | Turn Intents: a "fires this turn" flag on intents (today: read from `left`). |
| P6 | **Threat tiles** (`drawThreats`) | Hatched red tiles that pulse for "hits this turn", amber for "springs next turn", under the Screens highlights. | Screens theme: hatched threat highlights. |
| P7 | **Title screen** (`main.js` `drawTitle`, `titleOn`) | Before any fight; Enter (or Space) creates a fresh run, so the title never touches a replay tape. Off for `#probe`, `#live` and fight shots. | A tiny scene/state tool (title → fight → end). |
| P8 | **Two new threads** (`S.thin` "Thin pickings", `S.echo` "It remembers") | Small Steps thins your next kill by 1 gem; Say Its Name makes the shadow's next step a double. Both show in the threads list and the M web. | The consequence ledger (same as slice 3's E/F). |

## Gaps met in 3.1
- **The live test player got weaker.** The scripted player (`nextKey`) now steps off red tiles, so the TURN screenshot isn't a 1-HP Butcher. That costs breath, so the live run sometimes ends out of breath and lost. It's a test player, not a rule; the checker's bot is unchanged.
- **The deal animation is measured in rendered frames** (about 0.4 s at 60 fps; faster on a 120 Hz screen). It's visual only and never delays input: a number key works during the deal and the freeze beat.
- **Card text space is tight at 5 cards** (held picks): long costs are trimmed by Screens with "…". Every rewritten text was checked to fit at 1280×720.



*(Slice 3 notes, still true:)* Slice 3 uses the same book pieces as slice 2, through their frozen usage and examples:
- **Blocks:** 1 SplazeLoop, 5 Input System, 13 Event System, 16 Level Format, 17 Build and Export.
- **Tools:** Replay v1, Turn & Tile Board v1 (fence 14), **Card Engine v1.1** (fence 16; a second seeded deck for the picks), **Choice & Meter Screens v1**
  (fence 17; `openCards` 3-6 cards, locked cards with an unlock pill, `meter` for the XP bar), Smart Critters v1.1 Turn Intents (fence 18), and Turn Checker Bot v1 (fence 19, checks only).

All 17 engine and tool files are byte-identical to the book (`tests/pins.json`; `verify.sh` checks). No book file, TOOLS.md, BLOCKS.md or receipt
was edited. /workspace/gametools was not opened. No new engine tool, no 19th block, no audio, mesh or rig.

## New game-side glue in slice 3 (each one could become a tool later; nothing here asks Toolman for anything yet)
| # | Glue (file) | What it does | Possible future tool |
|---|---|---|---|
| A | **Pick queue** (`slice-game.js` `trigger`, `openNext`) | Six moments (freeze/steel, kill, level, loot, gasp, shadow) push a pick. One pick shows at a time; the rest wait in order. FREE board steps pause while a pick is open. | A "decision queue / interrupt" piece in Choice & Meter Screens. |
| B | **Picks deck** (`picks` = Card Engine seeded 1000+seed, `swapLimit` 99) | `offer(pool, 3+stake)` per trigger, then `pick(id)`. The high swapLimit turns off the 3rd-repeat swap (optional in the brief); with it on, small pools ran out of swaps. | Card Engine: per-offer "no swap" option. |
| C | **Locks as display items** (`openPick`) | Credit and Reckless locks are game-side: the item is shown `locked` with `unlock:{flag}`, and the deck flag is set when it's paid. Card Engine's own `addLocked` keeps cards out of offers instead, which isn't what "you can see what you can't have" needs. | Card Engine: "dealt but locked" cards. |
| D | **Bot-safe card order** (`hud().screen.cards` lists only pickable cards; live cards first, then Hold the knife, then the locked ones) | The frozen checker bot presses a digit by index. A locked card at its index was denied forever (a hang), so locked cards go last and stay out of the bot's list. | Turn Checker Bot: skip locked items. |
| E | **Threads** (`threads()`, the panel, the **M** web via `openCards` with thread cards and cancel) | Shadow, credit, reckless streak and held knife, each with a short and a long line. | A "consequence ledger" tool (pick history + pending echoes). |
| F | **Hold the knife** (`S.held`) | Stores the refused pick with stake+1; it comes back at the front of the queue after the next turn (or 90 FREE ticks). Cap 2. | Same ledger. |
| G | **The shadow drawing** (`main.js` `drawShadow`) | A hooded figure behind the Butcher, opposite his facing; nearer, bigger and darker as it closes. | Painted sprite later (Critter Maker). |
| H | **Painted-style card art** (`main.js` `CARD_ART`, `paintCard`) | About 27 small canvas vignettes through Screens' `art` callback; card families are colored per pick kind. | Real painted art later; not a tool. |
| I | **SAFE / LOOT tiles** (Level Format legend S/L; LOOT is spent by `setTileType` to floor) | Loot fires on `enterTile` in TURN, and by a tile check in FREE (the board fires `enterTile` for the hero only in TURN). | Board: hero `enterTile` in FREE. |
| J | **Scripted players** (`main.js` `cardKey`, `stepShot`, `#live`; `tests/verify.mjs` test policy) | Pick policies for the shots, the live run and the thread tests. They're test players, not game rules. | None. |

## Gaps met while building (tool findings for Splaze, not fixed)
- **No pick can spend a turn.** Hold-your-breath and Hide first pressed the board (a wait, a step). The Turn Checker Bot's watcher (R9) calls any turn that
  passes while a screen was open a rule break, and its re-sim rebuilds hero moves from that tick's keys, so a game-side press (or Panic's random step) is a
  mismatch. So every pick now changes numbers only (breath, HP, the shadow, gems, strikes); Panic's random cost no longer moves you. Fixing this needs the
  checker to accept "a pick spent the turn" (Toolman).
- **A perfect dodger can't be hit by creatures.** Turn Intents' escape rule always leaves a safe block, and plans are shown 1 turn ahead. With bite 2 and a
  4th mouse, the pro still takes 0 creature hits; its HP loss (to 6/5/5) is pick costs. Making creatures land needs the escape cap loosened (Toolman) or smarter waves.
- **The bot's pick policy is frozen** (`upgradeChoice`: salve/whetstone/deep-breath, else the first card). It doesn't play threads, so the checker's numbers
  barely touch the shadow/credit side. The proposal policy used for the live run and the tests is in `main.js`/`tests/verify.mjs`.
- Carry-over (slice 2): no pathfinding in Turn Intents' "toward" (the sausage's slither plan); the mice's trail done by kind-switching; Input v1 eats right-click;
  the board has no `load()`; one `setChooseStep` slot; Turn Intents caps `heroThreats` 2 and `sameKind` 3 (with 4 mice, heroThreats 2 may be part of why the pro is never hit).

## Splaze's other depth examples (t335u; **examples of decision depth, not queued features**; not built)
| Example | What it would need |
|---|---|
| IT'S ALL ON YOU | A party/companion state that your picks put at risk. Game-side is possible; real companions need a companion/critter tool. |
| THE RIVAL'S UNDO | A rival that can undo one of your picks: needs a **pick history with rollback** (a timeline tool, gap G8 class), since the board has no `load()`. |
| TIME TRAVEL | Going back to an earlier pick: the same **timeline / snapshot tool** (Replay can re-run but not branch). |
| THE OTHER YOU | A second hero state you choose for: needs a **two-hero board** (Turn & Tile Board is one hero). |
| REMOTE VIEWING | Seeing a pick's outcome before you take it: needs a **look-ahead / dry-run** of the rules (a sim fork). |
| THE RECKONING | Everything you chose comes back at the end: needs a **pick log** carried across fights (a run-memory / save tool). |

## Newmann's later originals (t337u; ideas, not built)
- **THE SCALE:** every card has a weight; when the scale tips you must cut something you took, and the cut thing comes back later, changed.
- **THE RHYME CORRECTS YOU:** break the nursery rhyme's order and the creatures from a skipped verse arrive early.
- **COUNTED STEPS:** the mice remember your last 3 steps. Repeat a path and they trust you; break it and they tell the sausage where you are.
- **THE APRON:** the blood you carry stays on the apron into the next scene (the tub); the other heroes react to it.
