# Overthink Survivors — Milestone 1, slice 1: the Butcher vs one Sausage Link (PROPOSED, not DONE)

This is the first small playable slice of Milestone 1. Splaze said "go" (t329u, Dec 6, 2026, 1:46 AM CST), working to his rhythm:
"build a little and then tweak". Only Splaze calls it DONE or keeps it.

**What it is:** the Butcher in a small, cold meat locker with chopping-block floor and hanging carcasses, against one creature,
the **Sausage Link**. You walk freely. When the sausage enters your range circle, the board **freezes into turns**. The sausage shows
what it plans to do, you pick how to hit it, and you trade turns until one of you is done. There are no gems, upgrades or waves yet;
those come in later slices. Dread level is 0, so it's 17+ but cozy.

## Play it on Windows (plain steps)
1. Unzip `m1-slice-1-butcher-one-creature.zip` anywhere, or copy the folder.
2. Double-click **`run.cmd`**. It opens `index.html` in Google Chrome (or Edge, or your default browser).
   You can also double-click `index.html` itself. It's one file of about 380 KB, with no install, no server and no internet.
3. There's no sound on purpose, because audio is on hold.

## Controls
| When | Key | What it does |
|---|---|---|
| Free walk | **WASD** or **arrows** | Walk. The amber circle around you is your range. |
| Frozen (turns) | **WASD** or **arrows** | Step one chopping block. Costs 1 breath. |
| Frozen | **Space** | Wait a turn. Free, and a still turn gives back 1 breath. |
| Frozen | **Q** | Target the sausage. Opens **"How do you hit it?"** |
| Strike card | **1** / **2**, or **← →** then **Enter**, or click a card | Strike. Spends your turn; then the sausage acts. |
| Strike card | **Esc** or **right-click** | Back to targeting. |
| End card | **Enter** or **Space** | Fight again (next seed). |
| End card | **R** | Watch the replay of that fight (same seed, same presses). |

## How a turn reads
- **Top right:** FREE WALK, or FROZEN · TURN n, plus "Sausage plans: …" (its declared intent).
- **On the board:** red tiles are where its attack lands this turn. The pale tile is where it will step. A tag over the sausage
  shows the plan ("link lash", "coil snap", "wobbles closer"). Softly outlined warm boxes are the blocks you can step to; the whole board gets a cold blue tint while frozen.
- **Strike cards:** a green **COUNTERS** badge means that card cancels the shown plan. **Cleave** counters the lash and
  **Skewer** counters the coil snap. A cancelled plan turns grey and doesn't hit.
- **Bottom left:** breath pips. **Top center:** the Butcher's HP. **Over the sausage:** its HP pips. **Right:** a short fight log.

## Numbers
All placeholders, all Newmann proposals: see **`NUMBERS.md`** (Butcher 5 HP and 6 breath, sausage 6 HP, range 3 blocks, Cleave 2, Skewer 1,
lash 1, coil snap 2). Change them at the top of `src/slice-game.js`, then run `node tools/build.mjs`.

## Checks (all run on the box, Dec 6, 2026; `./verify.sh` re-runs them)
- **Turn Checker Bot v1** (fence 19) on the slice through its makeGame adapter, seeds 1-3, pro / rookie / idle: **BEATABLE**.
  - pro won 3/3 in 4 turns at full HP; rookie won 3/3; idle lost 3/3.
  - 0 rule breaks, 0 re-sim mismatches, and the pro win replays to the same end hash.
  - This verdict is about these **placeholder numbers only**, and the bot is weak in free walk. Full output: `results/check.txt` and `results/check-report.json`.
- **Replay:** the same seed and the same presses give an identical state twice, in Node and in Chrome, and through a Replay v1 code.
  Live in Chrome, R replays a fight to the same end state.
- **Chrome:** 0 page errors and 0 console errors.
  - The probe walks into the freeze and opens the strike card with the intent shown.
  - A real-time run (real loop, window key events) plays a whole fight, replays it and restarts.
- **Pins:** every engine and tool file is byte-identical to its book file (`tests/pins.json`).

## Screenshots (`shots/`, headless Chrome)
`free-1280x720.png`, `turn-1280x720.png`, `free-1920x1080.png`, `turn-1920x1080.png`. The TURN shots show the frozen board, the
"link lash" intent with its red tiles and the "How do you hit it?" card.

## Which engine pieces made it
- **Blocks:** 1 SplazeLoop, 5 Input System, 13 Event System, 16 Level Format, 17 Build and Export.
- **Tools:** Replay v1, Turn & Tile Board v1, Card Engine v1.1, Choice & Meter Screens v1, Smart Critters v1.1 Turn Intents and Turn Checker Bot v1 (checks only).
- Game-side glue and the gaps found: **`GAPS.md`**. No 19th block, no new engine tool, and no book, TOOLS.md, BLOCKS.md or receipt edited.

## Tweak first (Newmann's suggestions; Splaze decides)
1. **Strike reach.** Right now you can cleave from 3 blocks away, so a careful player is never hit. Try melee reach
   (strike only from the next block). That needs a small rule and a checker note (see GAPS.md).
2. **A real wind-up.** The coil was meant to wind up for a turn, but Turn Intents' escape rule trims it near you, so it snaps
   instantly. Decide whether you want telegraphed wind-ups. If yes, that's a Toolman tweak.
3. **Sausage toughness and damage.** 6 HP and lash 1 / snap 2 against the Butcher's 5 HP. Pick by feel after a few fights.
4. **Time to first freeze.** It's about 3.4 s walking straight at it (Milestone 1's guessed bar is 5-20 s). A bigger locker or a slower walk stretches it.
5. **Look.** Vector placeholder art. Painted sprites through Critter Maker are a later art slice, with your look OK.

## Folder
- `index.html`: the game, one file.
- `run.cmd`
- `README.md`, `NUMBERS.md`, `GAPS.md`
- `shots/`
- `results/`: checker output.
- `src/`: `slice-game.js` (rules + makeGame adapter), `main.js` (browser host + art), `index.html`, and `lib/` (pinned book files).
- `tools/`:
  - `build.mjs`: Build and Export.
  - `check.mjs`: Turn Checker Bot.
  - `shoot.sh`: screenshots.
  - `lib/` and `checker/`: pinned book files.
- `tests/`: `verify.mjs`, `live-cdp.mjs`, `pins.json`.
- `verify.sh`

**Rebuild:** `node tools/build.mjs && node tools/check.mjs && tools/shoot.sh && ./verify.sh`. This needs Node 20+ and a headless Chrome. You never need it just to play.
