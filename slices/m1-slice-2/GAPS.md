# M1 slice 2 — glue pieces and gaps (Newmann, PROPOSED)

Slice 2 uses the same book pieces as slice 1, through their frozen usage:
- **Blocks:** 1 SplazeLoop, 5 Input System, 13 Event System (inside the tools), 16 Level Format, 17 Build and Export.
- **Tools:** Replay v1, Turn & Tile Board v1 (fence 14), Card Engine v1.1 (fence 16), Choice & Meter Screens v1 (fence 17),
  Smart Critters v1.1 Turn Intents (fence 18) and Turn Checker Bot v1 (fence 19, checks only).

Every engine and tool file is a byte-identical copy of its book file (`tests/pins.json`; `verify.sh` checks). No book file, TOOLS.md,
BLOCKS.md or receipt was edited. No engine tool was invented and there's no 19th block.

## New game-side glue in slice 2 (each is a possible future tool gap; nothing here asks Toolman for anything yet)
| # | Glue (file) | What it does | Possible future tool |
|---|---|---|---|
| A | **Melee-only strikes** (`slice-game.js`: `creaturesAdjacent()`, `strikeFromQ()`) | Q targets only a creature on one of the 4 tiles beside the Butcher. With none beside him it says "Nothing next to you. Step beside a creature to strike (melee only)." and opens no card. With several beside him, Q cycles between them (`cycleTarget`, up to 8 tries, then `openStrike`). The board's range circle (2.5 tiles) is used only for the freeze. | A separate **strike reach** option on Turn & Tile Board (freeze radius and strike reach as two numbers: 4-way adjacent, 8-way, or N tiles). |
| B | **Checker adapter: "in range" means "strikeable"** (`slice-game.js`: `reachBoard`, `Object.create(board)`) | The Turn Checker Bot's fair view takes `board.creaturesInRange()` as the list of creatures it may strike. The adapter hands the bot a thin wrapper of the board whose `creaturesInRange()` returns the adjacent creatures only. Without it the bot would press Q forever on a creature 2 tiles away. Screens and the art use the real board (`game.realBoard`). | Part of A. If the board had a strike-reach option, the checker would just work. **Note for the checker adapter:** a game with a melee rule must make `creaturesInRange()` mean "strikeable" in the board it hands the bot. |
| C | **Trail tracking** (`slice-game.js`: `trail`, `noteHero()`) | Remembers the tile the Butcher is on and the tile he just left, updated on his TURN steps, on the freeze, and after each FREE board step. | The board's `enterTile` fires for the hero only on TURN presses, not while he walks FREE, so the game has to watch him itself. A hero-moved event in FREE would remove this. |
| D | **Blind Mice follow the trail: per-turn creature-kind switching** (`slice-game.js`: `mouseKind()`, `setMouseKinds()`) | A mouse's planned step is fixed per intent kind in Turn Intents ("toward" a hero, or a fixed direction). So before each declare the game sets each mouse's *kind* to the plan that fits: `nibble` if beside him, `scurryN/E/S/W` (label "follows the trail") toward the tile he just left, or `snooze` ("sniffs around") if there's no trail yet. The intent shown is the step the mouse will take. Uses only `intents.kind(id, k)` and the menu's `when` conditions. Registered on the board before `intents.attach`, so it runs before Turn Intents' own declare. | Turn Intents extension: a **"toward a remembered tile / trail"** step (or `toward: "trail"`). One declaration instead of 7 kinds. |
| E | **Sausage walks around carcasses** (`slice-game.js`: `sausageKind()`, kind `slither`) | Turn Intents' "toward" step has **no pathfinding**: a sausage straight behind a carcass just waits forever. With it, the pro bot hit the 200-turn cap on seed 3 (a LIMIT), and a human would see a stuck sausage. When neither of its toward-steps is free, the game sets its kind to `slither` (a strafe step, label "slithers around"). | Pathfinding (even one-step) in Turn Intents' "toward". |
| F | **Mouse FREE drift** (`slice-game.js` via the board's `setFreeMove`) | Mice stay asleep until there is a trail, then creep toward the tile he just left at 2 units/s. The sausage creeps toward him at 1.5 units/s. | Same as slice 1's glue 2 (Smart Critters real-time mode on the board). |
| G | **Icons for the new plans** (`main.js`) | "trail" (footprints), "tooth" and "nose" icons drawn on the intent tags. Mouse art (grey mouse with sunglasses, HP pips). | Painted sprites later; not a new tool. |
| H | **Big-tile layout** (`main.js`) | Tile size fits the window: about 82 px at 1280×720 and 123 px at 1920×1080 (slice 1: 60 and 91). Steel frame drawn around the board; there are no wall tiles any more. | None; game glue. |
| I | **Scripted player for screenshots and the live run** (`main.js` `nextKey`) | Picks the next key (step toward the nearest creature, Q when beside one, then 1). Only used by `#shot=turn` and `#live`. | None. |

## Glue carried over from slice 1 (unchanged)
Fight rules (hero HP, creature HP, strike damage, win/lose, +1 breath on a still turn), the makeGame adapter, vector art and lighting,
carcass tiles drawn as props over `wall`, HUD (mode banner, plan list, hint bar, log toasts, HP pips, end card), render-only TURN step smoothing,
restart/replay flow (Enter = next seed, R = watch replay), canvas sized to the window. See the slice 1 GAPS.md for the tool each could become.

## Gaps met while building (tool findings for Splaze, not fixed)
- **No pathfinding in Turn Intents' "toward"** (E above). Worked around with an extra plan; a real fix is a Toolman tweak.
- **The mice's "follow the trail" doesn't fit Turn Intents' frozen API directly** (D above). Done game-side by switching creature kinds each turn. It works and the intent is shown truthfully, but it costs 7 kinds and ~40 lines of glue.
- **Strike reach vs the board's single range number** (A, B). Done game-side. The checker bot only has "in range", so the adapter has to lie a little (B).
- **Turn Intents' escape rule still blocks wind-ups near you** (as in slice 1). The coil is an instant snap. The new mouse nibble is also instant (it only fires on tiles beside the mouse, same turn).
- **The board fires `enterTile` for the hero only in TURN** (C above).
- Known gaps still true: Input v1 eats right-click (Screens re-feeds one Mouse2, so Esc / right-click cancel works); the board has no
  `load()` (the Replay tape is the restore); there's one `setChooseStep` slot (Turn Intents holds it).
- Turn Intents caps (not hit in the slice, listed for later): `heroThreats` at 2, `sameKind` at 3.
- **Checker caveats:** the Turn Checker Bot verdict is about these placeholder numbers only. The bot is weak in FREE (it walks straight at the nearest creature). It has no melee idea beyond what `creaturesInRange()` tells it. Its "pro" never took damage here, so the verdict says "beatable", not "fun".
- Audio is HELD (no sound at all). No mesh, rig or image-to-3D.
