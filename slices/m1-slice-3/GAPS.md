# M1 slice 3 — glue pieces and gaps (Newmann, PROPOSED)

Slice 3 uses the same book pieces as slice 2, through their frozen usage and examples:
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
