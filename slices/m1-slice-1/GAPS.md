# M1 slice 1 — glue pieces and gaps (Newmann, PROPOSED)

Slice 1 uses only book pieces through their frozen usage:
- **Blocks:** 1 SplazeLoop, 5 Input System, 13 Event System (inside the tools), 16 Editor or level (Level Format), 17 Build and Export.
- **Tools:** Replay v1, Turn & Tile Board v1 (fence 14), Card Engine v1.1 (fence 16), Choice & Meter Screens v1 (fence 17),
  Smart Critters v1.1 Turn Intents (fence 18) and Turn Checker Bot v1 (fence 19, checks only; not inside the game file).

Every engine and tool file is a byte-identical copy of its book file (`tests/pins.json`; `verify.sh` checks). No book file, TOOLS.md,
BLOCKS.md or receipt was edited. No engine tool was invented and there's no 19th block.

## Glue written game-side (each one is a possible future tool gap; nothing here asks Toolman for anything yet)
| # | Glue (file) | What it does | Possible future tool |
|---|---|---|---|
| 1 | Fight rules (`src/slice-game.js`) | Hero HP, creature HP, strike damage, a hit taking HP, win (no creatures) / lose (0 HP), +1 breath on a still turn | A small **Fight Rules / HP** tool (damage, death, win/lose events). Placeholder-locker in the checker packet has the same glue, so two copies exist now. |
| 2 | Sausage FREE creep (`slice-game.js`, via the board's own `setFreeMove` hook) | Drifts toward the Butcher before the freeze | Smart Critters real-time mode on the board (Smart Critters v1 is a shooter brain, not wired to the board). |
| 3 | makeGame adapter (`slice-game.js`) | Same object for Chrome and for the Turn Checker Bot | Fine as game glue; a template could live with the checker. |
| 4 | All art and lighting (`src/main.js`) | Chopping blocks, steel walls, hanging carcasses, the Butcher, the Sausage Link, lamp pool, frost haze, vignette, all drawn as Canvas 2D vectors | Painted sprites through **Critter Maker / Sprite System v2** (already in the book) — a later art slice, needs Splaze's look OK. Not a new tool. |
| 5 | Carcass tiles drawn as props (`slice-game.js` `carcassTiles()`) | The board sees carcasses as plain `wall`, so the board, intents, bot and watcher all agree they block | Board tile types that block AND keep their name for the checker (the checker's watcher only knows `wall` as blocked). |
| 6 | Mode banner, plan line, hint bar, fight-log toasts, sausage HP pips, end card (`main.js`) | Readable HUD for the slice | HUD v2 (UI system v2) only shows score and lives; a richer HUD / banner tool is a known gap (PLAN.md). |
| 7 | Render-only smoothing of TURN steps (`main.js`) | Tile hops slide over a few frames | Animation tie-in for the board (board moves are instant by design). |
| 8 | Restart / replay flow (`main.js`) | Enter = next seed, R = watch the replay (Replay v1 code) | A tiny run/scene flow (Scene Manager is a block; not wired here to keep the slice tiny). |
| 9 | Canvas sized to the window (`main.js`) | Crisp at 1280x720 and 1920x1080; Screens rescales itself | None; that's game glue. |

## Gaps met while building (tool findings for Splaze, not fixed)
- **Turn Intents' escape rule blocks wind-ups near you.** A new 2-turn countdown may not threaten any tile the hero could stand on when it fires.
  So a "coil, then spring next turn" is trimmed every time the Butcher is close (0 of 20 test fights ever showed it). The slice uses an
  instant **coil snap** instead. A true telegraphed wind-up needs Splaze's call: a Toolman tweak of that cap, or wind-ups that only target far tiles.
- **Strike reach = the whole range circle.** The board has one range number, used both for the freeze and for Q targeting. So the Butcher can
  cleave from 3 blocks away, which is why the pro bot never gets hit. A separate melee reach would need a board option or a game-side rule
  (and the checker bot assumes in-range = strikeable, so a game-side rule would confuse it).
- Known gaps still true: Input v1 eats right-click (Screens re-feeds one Mouse2, so Esc / right-click cancel works); the board has no
  `load()` (the Replay tape is the restore); there's one `setChooseStep` slot (Turn Intents holds it).
- Checker caveats: Turn Checker Bot verdicts are about these placeholder numbers only, and the bot is weak in FREE (it walks straight at
  the nearest creature and doesn't dodge).
- Audio is HELD (no sound at all). No mesh, rig or image-to-3D.
