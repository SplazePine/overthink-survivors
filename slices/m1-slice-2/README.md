# Overthink Survivors — Milestone 1, slice 2: the Butcher vs the Sausage Link and the Three Blind Mice (PROPOSED, not DONE)

Splaze picked this slice ("go slice 2", with the Blind Mice and melee reach) and asked for **bigger, fewer tiles** (t331u,
Dec 6, 2026). Slice 1 is untouched, in `../m1-slice-1-butcher-one-creature/`. Only Splaze calls it DONE or keeps it.

**What it is:** the Butcher in a small, cold meat locker. It's now **9 × 6 big chopping blocks** (54 tiles, 3 hanging carcasses),
and each block is far bigger on screen (slice 1 was 14 × 9). You walk freely. When a creature gets inside your range circle, the board
**freezes into turns**. Every creature shows what it plans to do. **You can only strike a creature on the block right beside you** (up,
down, left, right). Kill all four creatures to win. Lose at 0 HP. Dread level is 0 (17+ but cozy).

**The creatures**
- **Sausage Link** (6 HP): lash (1 dmg, 2 blocks in a line), coil snap (2 dmg, the blocks beside it), or wobbles closer. It slithers around carcasses.
- **The Three Blind Mice** (2 HP each): small and blind. They stay asleep ("sniffs around") until you've walked somewhere, then each
  **follows the trail** one block behind you, stepping onto the block you just left. If a mouse ends up beside you it **nibbles** (1 dmg).
  Keep moving and they trail you in a line; stop and they close in.

## Play it on Windows (plain steps)
1. Unzip `m1-slice-2-blind-mice.zip` anywhere, or copy the folder.
2. Double-click **`run.cmd`**. It opens `index.html` in Google Chrome (or Edge, or your default browser).
   You can also double-click `index.html` itself. It's one file of about 390 KB, with no install, no server and no internet.
3. There's no sound on purpose, because audio is on hold.

## Controls
| When | Key | What it does |
|---|---|---|
| Free walk | **WASD** or **arrows** | Walk. The amber circle around you is the freeze range. |
| Frozen (turns) | **WASD** or **arrows** | Step one block. Costs 1 breath. |
| Frozen | **Space** | Wait a turn. Free, and a still turn gives back 1 breath. |
| Frozen | **Q** | Target a creature **on a block beside you**. Opens **"How do you hit it?"** If none is beside you, it tells you so. If two are, Q switches between them. |
| Strike card | **1** / **2**, or **← →** then **Enter**, or click a card | Strike. Spends your turn; then the creatures act. |
| Strike card | **Esc** or **right-click** | Back to targeting. |
| End card | **Enter** or **Space** | Fight again (next seed). |
| End card | **R** | Watch the replay of that fight (same seed, same presses). |

## How a turn reads
- **Top right:** FREE WALK, or FROZEN · TURN n, plus one line per creature ("Mouse 1: nibble", "Mouse 3: follows the trail", "Sausage Link: wobbles closer").
- **On the board:** red blocks are where an attack lands this turn. The pale block is where a creature will step. A tag over each creature shows its plan.
  A pulsing ring marks a creature you can strike. Warm boxes are the blocks you can step to.
- **Strike cards:** a green **COUNTERS** badge means that card cancels the shown plan. **Cleave** (2 dmg) counters the lash. **Skewer** (1 dmg) counters the coil snap and the nibble. A mouse has 2 HP, so Cleave kills it in one hit.
- **Bottom left:** breath pips. **Top center:** the Butcher's HP. **Over each creature:** its HP pips. **Bottom:** a hint bar (it says "Melee only…" when nothing is beside you).

## Numbers
All placeholders, all Newmann proposals. **`NUMBERS.md`** has the old (slice 1) and new (slice 2) values side by side: board 14×9 → 9×6,
tile about 60 → 82 px at 720p, carcasses 5 → 3, range 3 → 2.5 blocks (freeze only), strikes whole circle → adjacent only, walk speed 8 → 6,
Butcher HP 5 → 6, mice 2 HP. Change them at the top of `src/slice-game.js`, then run `node tools/build.mjs`.

## Checks (all run on the box, Dec 6, 2026; `./verify.sh` re-runs them)
- **Turn Checker Bot v1** (fence 19) through the makeGame adapter, seeds 1-3, pro / rookie / idle: **BEATABLE**.
  - pro won 3/3 in 11 turns each, at full HP (6/6). rookie won 3/3 in 22, 27 and 20 turns (3, 6, 4 HP left). idle lost 3/3.
  - 0 rule breaks, 0 re-sim mismatches (of 149 turns), and the pro win replays to the same end hash.
  - This verdict is about these **placeholder numbers only**, and the bot is weak in free walk. Full output: `results/check.txt` and `results/check-report.json`.
- **Melee rule** (tested in `tests/verify.mjs` through key presses): Q with nothing beside the Butcher opens no card; Q beside a creature opens it on that creature.
- **Mouse trail** (same test): every "follows the trail" step shown moves the mouse closer to the block the Butcher just left.
- **Replay:** the same seed and presses give an identical state twice, in Node and in Chrome, and through a Replay v1 code. Live, R replays a fight to the same end state.
- **Chrome:** 0 page errors and 0 console errors. A real-time run (real loop, window key events) plays a whole fight (a win in 12 turns), replays it and restarts.
- **Pins:** every engine and tool file is byte-identical to its book file (`tests/pins.json`).

## Screenshots (`shots/`, headless Chrome)
`free-1280x720.png`, `turn-1280x720.png`, `free-1920x1080.png`, `turn-1920x1080.png`. The TURN shots show the frozen board, the
mice's intents ("nibble", "follows the trail", "sniffs around"), the sausage's plan, the red telegraph blocks and the strike card with the target beside the Butcher.

## Which engine pieces made it
- **Blocks:** 1 SplazeLoop, 5 Input System, 13 Event System, 16 Level Format, 17 Build and Export.
- **Tools:** Replay v1, Turn & Tile Board v1, Card Engine v1.1, Choice & Meter Screens v1, Smart Critters v1.1 Turn Intents and Turn Checker Bot v1 (checks only).
- Game-side glue and the gaps found (melee reach, the mouse trail, no pathfinding): **`GAPS.md`**. No 19th block, no new engine tool, and no book, TOOLS.md, BLOCKS.md or receipt edited.

## Tweak first (Newmann's suggestions; Splaze decides)
1. **The pro is never hit.** With 6 HP the checker's pro takes 0 damage. Mice are easy to dodge by walking, and the sausage is easy to counter. Try fewer HP, mice that bite for 2, a 4th mouse, or a sausage that is faster than the Butcher.
2. **Mouse trail feel.** Mice are one block behind you. Try 2 blocks behind, or mice that sniff out a trail only when you walk past them, or faster mice (creep 2 → 3).
3. **Tile size and range.** The tiles are about 1.35× bigger than slice 1. Say "bigger" again and it can drop to 8 × 5. The range circle is 2.5 blocks.
4. **Time to first freeze.** About 1.8 s walking at them (Milestone 1's guessed bar is 5-20 s) and about 11 s standing still. A slower walk or a farther sausage stretches it.
5. **Real wind-ups and pathfinding.** The coil and nibble are instant because Turn Intents' escape rule trims wind-ups; "toward" has no pathfinding. If you want them, that's a Toolman tweak (GAPS.md).
6. **Look.** Vector placeholder art. Painted sprites through Critter Maker are a later art slice, with your look OK.

## Folder
- `index.html`: the game, one file.
- `run.cmd`
- `README.md`, `NUMBERS.md`, `GAPS.md`
- `shots/`
- `results/`: checker output.
- `src/`: `slice-game.js` (rules + makeGame adapter), `main.js` (browser host + art), `index.html`, and `lib/` (pinned book files).
- `tools/`: `build.mjs` (Build and Export), `check.mjs` (Turn Checker Bot), `shoot.sh` (screenshots), `lib/` and `checker/` (pinned book files).
- `tests/`: `verify.mjs`, `live-cdp.mjs`, `pins.json`.
- `verify.sh`

**Rebuild:** `node tools/build.mjs && node tools/check.mjs && tools/shoot.sh && ./verify.sh`. This needs Node 20+ and a headless Chrome. You never need it just to play.
