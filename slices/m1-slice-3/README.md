# Overthink Survivors — Milestone 1, slice 3: CHOICES (PROPOSED, not DONE)

Splaze (pt334u, Dec 6, 2026): *"lets have several decisions, not just at lvl up. Just like traditional survivors games when you lvl up the 3 cards
come up and you make a choice, except this game is all about those choices."* This slice keeps the slice 2 fight (the Butcher, the Sausage Link
and the blind mice on 9 × 6 big blocks) and adds a survivors-style **3-card pick** that comes up at **many moments**. Some picks leave a
**thread** that comes back later and changes a later pick. Slices 1 and 2 are untouched. Only Splaze calls it DONE or keeps it.

**Who made what:** the pick moments, every card, the **shadow** and **on credit** threads are **Newmann proposals inspired by Splaze's depth
examples** (t335u "SOMETHING IS FOLLOWING YOU" and "ON CREDIT"; t336u: they're examples of depth, not a feature list). **Hold the knife** is a
**Newmann original** (t337u). Every card has a gain **and** a cost, and most costs tangle into a later pick.

## Play it on Windows
1. Unzip `m1-slice-3-choices.zip` anywhere (or copy the folder).
2. Double-click **`run.cmd`** (Chrome, then Edge, then your default browser), or double-click `index.html`. One file, about 440 KB, with no install and no internet.
3. There's no sound on purpose (audio is on hold).

## Controls
| When | Key | What it does |
|---|---|---|
| Free walk | **WASD** / **arrows** | Walk. Inside the amber circle the board freezes into turns. Walk onto a gold **LOOT** block for a loot pick. |
| Frozen | **WASD** / **arrows** | Step one block (1 breath). **Space** waits (+1 breath back). **Q** targets a creature beside you. |
| Strike card | **1 / 2**, or **← →** + **Enter**, or click | Strike (spends the turn). **Esc** or right-click goes back. |
| **Any 3-card pick** | **1-6**, or **← →** + **Enter**, or click | Take that card. The last card is always **Hold the knife** (refuse it for now) until the stakes cap. Locked cards show what unlocks them and can't be picked. |
| Anytime | **M** | **The web**: every live thread as a card (what it is, what it will change). Any key closes it. |
| End card | **Enter** / **R** | Next fight / watch the replay. |

## When a pick comes up (6 triggers)
| Trigger | Title | Cards (each has a cost) |
|---|---|---|
| The board freezes, and every 6th frozen turn after | **How do you face it?** / **Steel yourself** | Steady, Reckless, Cautious, Pray, Bare your teeth |
| A kill | **It drops gems** | Take the gems (XP), Take a scrap, Leave it, Eat it raw, Hang it on a hook |
| The XP bar fills (gems = XP: 4, 9, 15) | **Level up** (painted upgrade cards) | Whetstone, Salve, Deep Breath, Thick Apron, Tenderizer, Lean In |
| Stepping on a gold **LOOT** block (then it's spent) | **Loot** (each has a gem price) | Cleaver Oil 3, Smelling Salts 2, Butcher's Twine 3, Hooded Lantern 2, Bone Saw 5, Salt Pouch 1 |
| Out of breath (0 breath and blocked/empty) | **Out of breath** | Push on, Hold your breath, Panic, Bite your tongue, Call out to it |
| The shadow is 1 step behind you | **Something is behind you** | Run, Hide, Feed it, Turn and face it, Bargain |

Green **SAFE** blocks: nothing can hit you while you stand on one (Turn Intents rule). Every card's exact gain and cost is in `NUMBERS.md`.

## The threads (top-left list; **M** opens the web)
1. **The shadow** (Newmann proposal, after Splaze's "something is following you"). A hooded figure drawn behind the Butcher. It starts 6 steps back.
   Greedy or loud picks (Take the gems, Whetstone, Steady, Eat it raw, Call out, Tenderizer, holding the knife) bring it a step closer, and you can see it
   creep up behind him. At 1 step it forces a **Something is behind you** pick: run (breath), hide (weaker next strike), feed it (gems), turn and
   face it (HP), or bargain (all your gems and max HP). If it reaches you it touches you: **-2 HP** and it drops back to 3. Leave it, Pray and the
   Hooded Lantern push it back. So **every gem you take is also a step it takes**.
2. **On credit** (Newmann proposal, after Splaze's "on credit"). A loot card you can't afford is taken **on credit**. Until it's paid, the **best card
   (highest worth) on every later pick is locked** ("unlocks on your debt is paid"). New gems pay the debt first. So a loot grab makes you want Take the gems
   on the next kill, and that brings the shadow closer.
3. **Reckless streak.** Reckless (+1 next strike) locks **Cautious** at your next stance. Any other stance clears it.
4. **Hold the knife** (Newmann original). Any pick can be refused. It comes back **next turn** (or after a moment in free walk) with **every number +1
   and one more card**, but the shadow steps 1 closer each time. The stakes cap at **+2** (so 5 cards at most); after that you must choose.

**Echoes into the fight:** Hide makes the next strike weaker, Reckless / Bare your teeth / Cleaver Oil / Whetstone / Bone Saw make strikes stronger,
Cautious softens the next hit, Twine softens mouse bites, Lean In turns strikes into breath, and Deep Breath / Salve / Apron trade breath against HP.

## Numbers changed this slice (all placeholders, `NUMBERS.md`)
- **The pro bot is no longer untouched:** mouse bite **1 → 2**, and a **4th mouse** ("the one the rhyme forgot"). The checker's pro now ends on
  6, 5 and 5 HP. Honest note: the pro still takes **no creature hits**. All of its HP loss is pick costs (Turn Intents' escape rule always leaves a
  perfect dodger a safe block; see GAPS.md).
- Gems: a mouse drops 2, the sausage 4. Levels at 4, 9 and 15 XP. Shadow starts 6 back, touch 2 HP, resets to 3. Stakes cap 2.

## Checks (on the box, Dec 6, 2026, about 02:45 CST; `./verify.sh` re-runs all of them)
- **Turn Checker Bot v1**, seeds 1-3, pro / rookie / idle: **BEATABLE**. pro 3/3 (12, 10, 9 turns; 6, 5, 5 HP left), rookie 3/3 (13, 27, 17 turns), idle 0/3.
  **0 rule breaks, 0 re-sim mismatches of 124 turns**, and the pro win replays to the same hash (`62c64441`). The bot answers picks with keys 1-3/Enter
  through the adapter (`hud().screen.cards`). Its pick policy is the frozen bot's own (`upgradeChoice`, else the first card), which is a proposal and not tuned.
- **Picks and threads** (tests/verify.mjs, played through key presses over 6 fights): picks at 4 different triggers. Hold the knife returns with stakes +1
  and one more card (12 of 12), moves the shadow 1 closer, and never goes past the cap. While in debt the best card was locked on all 33 picks seen. Reckless locked Cautious (5 of 5).
- **Replay:** the same seed and presses give the same state twice, in Node and Chrome, and through a Replay v1 code. Picks are seeded (a second Card Engine deck, seed 1000+seed).
- **Chrome, real keys:** 0 page errors and 0 console errors. The live run hits **3 different pick triggers** (stance, loot, kill), opens the M web, wins, replays to the same end state and restarts.
- **Pins:** all 17 engine and tool files are byte-identical to the book.

## Decisions in a typical pro fight
About **23**: about 10 moves (9-12 frozen-turn presses) + about 6-7 three-card picks + about 6-7 strike cards (21, 23 and 25 on seeds 3, 2 and 1).
Slice 2 had about 11 moves + 6 strike cards and no picks, so about 17. Free-walk steering isn't counted.

## Screenshots (`shots/`)
`free-*.png`: SAFE and LOOT blocks, the faint shadow behind the Butcher, and the level/XP, gems, shadow and threads panel.
`turn-*.png`: a held kill pick coming back (**"It drops gems (held 1x: stakes +1)"**, 4 cards + Hold the knife, painted card art) with the thread list
(the shadow 5 behind, the reckless streak, the held knife). The scripted player in that shot was bitten 3 times, so the Butcher is at 1/6.

## Tweak first (Newmann's suggestions; Splaze decides)
1. **Make creatures able to land on a perfect dodger.** Today only pick costs hurt the pro. Loosening Turn Intents' escape rule is a Toolman tweak.
2. **Shadow pace.** 6 steps back and 1 step per greedy pick. Try 5 back or 2 per hold, so the shadow card shows up in most fights (the pro saw it 0 times; the rookie once).
3. **Loot price vs gems.** Most loot is taken on credit early (0 gems at the first block). Try a 1-gem start, or a cheaper Bone Saw, if the lock feels too harsh.
4. **More level-ups.** The XP bar at 4/9/15 gives 0-1 level per fight. Try 3/7/12.
5. **A smarter bot picker** (Card Engine policy) so the checker's pro plays the threads instead of taking the first card.

## Folder
`index.html` (the game), `run.cmd`, `README.md`, `NUMBERS.md`, `GAPS.md`, `shots/`, `results/` (checker output), `src/` (`slice-game.js` rules + picks +
adapter, `main.js` host + art, `lib/` pinned book files), `tools/` (build, check, shoot), `tests/` (verify.mjs, live-cdp.mjs, pins.json), `verify.sh`.
**Rebuild:** `node tools/build.mjs && tools/shoot.sh && node tools/check.mjs && ./verify.sh` (Node 20+ and a headless Chrome).
