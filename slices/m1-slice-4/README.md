# Overthink Survivors — M1 slice 4: The Run (PROPOSED, not DONE)

Built on slice 3.2 (Cartoon cards & new HUD) after Splaze agreed to both proposed directions (pt357u, "i agree with both ways you suggested"): **(1) threads pay off** and **(2) a 3-room run**. The cartoon HUD stays. Book only: every new rule is game-side glue in `src/slice-game.js`, every new visual is in `src/main.js`, logged in GAPS.md. The 17 book files are pinned byte-identical. No audio, mesh, rig or image-to-3D. Deterministic: the same seed and presses give the same run.

## 1. Threads pay off: chains and COMBO cards
Every pick pulls its thread (the card's seal). At **3 pulls on one thread** a COMBO card (pink double rim, COMBO tab) joins your next pick. Pull a **4th time** before you take it and it becomes the bigger **x4**. Taking it resets that chain.
| Thread (what pulls it) | Combo | x3 | x4 | Cost |
|---|---|---|---|---|
| The Shadow (shadow-tagged cards) | **It Fights for You** | the shadow hits the nearest creature for 2 | hits the 2 nearest for 3 | the shadow comes back to 2 (x4: 1) steps behind, and its next step is a double |
| On Credit (credit-tagged cards) | **Debt Collector** | the creditors smash the toughest creature for 4 | the 2 toughest for 4 | your debt doubles (at least 3 / 4) |
| Red Streak (Red Apron, Show the Cleaver, Lean In) | **Butcher's Frenzy** | your next strike lands twice | your next 2 strikes land twice | the turn after: −2 (x4: −3) breath |
| Held Knife (Hold the Knife) | **The Long Pause** | your next pick lets you take 2 cards | take 2 at stakes +1 | the shadow comes 2 (x4: 3) closer |
- A combo goes **first** in the pick and is never locked by debt. It replaces the last card dealt, so the table stays at ≤5 cards. At least one regular card is always kept.
- **Chain progress shows in two places.** On the HUD, the CHAINS block (top left) shows pips per thread and "COMBO READY". In the **M web** the four threads show as ripple-map cards: rings fill as you pull, with "COMBO READY x3/x4". Up to 2 other live threads sit beside them.

## 2. The run: 3 rooms, wave breaks, everything carries over
| Room | Name | Board (Level Format, 9x6) | Creatures |
|---|---|---|---|
| 1 | The Cold Room | the slice 3 locker | 1 Sausage Link + 4 blind mice |
| 2 | The Hanging Hall | new layout, mice in the corners and a 3-mouse pack | 1 Sausage Link + **5** mice |
| 3 | The Butcher's Block | new layout | **2** Sausage Links + 5 mice |
- **Between rooms: a WAVE BREAK** (painted wave-break backdrop + banner, "Room x/3" pill on the HUD). At the door you get +2 HP, a full breath and +2 XP. Then you pick 1 of 3 bargain cards:
  - **Restock**: refill breath, +3 gems. Cost: the shadow 1 closer.
  - **Mend**: heal 3. Cost: 2 gems (or on credit).
  - **Barter**: wipe your debt (or +4 gems). Cost: max HP −1.
  - **Hoard**: +2 gems, and half again at the next break. Cost: the shadow 2 closer.
  - **Whet the Blade**: strikes +1 for the run. Cost: 3 gems (or on credit).
  - **Bolt the Door**: the shadow goes to the far end. Cost: 1 HP.
- **Carried over:** HP and max HP, XP and level (level-ups now happen across the run: +1 XP per kill, +2 per room), gems, debt, the shadow's distance, strike bonuses, chains and ready combos, any held pick, and run totals. Each room is still one Turn Checker game and one Replay code. Its seed is `seed + 1000×(room−1)`.
- **Keys:** Enter on ROOM CLEARED goes through the door. R replays the room you just played, with the same carry-in. Enter after the run starts a new run.
- **Run summary** (win or loss): rooms, picks, threads pulled, combos fired, decisions, level, plus pulls per chain and every combo fired, with room numbers.

## Checks (`./verify.sh` — ALL PASS, 2026-12-06 05:33 CST)
- Turn Checker Bot v1 (pinned), per room, seeds 1-3. Each room is entered with the healthiest pro carry at that door. **Room 1 BEATABLE** (pro 3/3, rookie 2/3, idle 0/3, replay c89f9408). **Room 2 BEATABLE** (3/3, 2/3, 0/3, 3e5461e3). **Room 3 BEATABLE** (3/3, 2/3, 0/3, 8ec3067b). 0 violations, 0 re-sim mismatches.
- **Full runs** (`tools/run-check.mjs`, `results/run-check.txt`): pro **3/3**, rookie **1/3**, idle **0/3**. Every per-room replay and every whole-run replay is the same.
- **Decisions per full pro run** (picks + strikes + frozen-turn presses): **84, 78, 83** (about 30 picks, 18 strikes and 34 frozen turns).
- Slice 4 unit checks: room shapes, wave break and carry-over, room 3, each of the 4 combos (x3 and x4 paths), chain pulls.
- Chrome (headless, real time, window key events only): room 1 cleared → R replay (same end state) → Enter → WAVE BREAK (3 bargain cards, one taken by key) → room 2 played into its frozen turns. **0 console errors.** Every card text fits at 1280x720.

## Shots (1280x720)
`combo` (a COMBO card offered: It Fights for You x3 + Butcher's Frenzy x4), `web` (the M web with chain progress), `break` (wave break before room 2), `cleared` (room 1 of 3 cleared), `summary` (a won run: 3/3 rooms, 41 picks, 26 threads pulled, 8 combos, 96 decisions, level 6), `end` (a lost run's summary), plus `free/turn/title` at both sizes, `freeze`, `strike` and `art-contact-sheet.jpg`.
**Shot set-up:** `break`, `cleared`, `summary` and `end` come from real play by the scripted player. `combo` and `web` start room 1 from a pre-pulled carry, so the chains are already full on screen. Those two are staged for the picture; the same states happen in play, shown by the full-run log.

## New art (R2 cartoon, same Butcher)
11 new paintings: the 6 bargain cards, the 4 combos and the wave-break backdrop. Anatomy was checked on each (two arms, no extra hands). **2 rerolls for anatomy:** It Fights for You and The Long Pause first came with extra hands on the Butcher's shoulders (kept in `art-source/rejected/`). Also re-painted in 3.2 and synced here: **Square the Ledger (scrap)**, which had an extra arm, and **Cleaver oil**, which had a floating bottle.

## Known gaps / next
The Long Pause is reached by the unit test but not by the bots (they rarely hold). It Fights for You fires most because many cards carry the shadow tag. See GAPS.md and NUMBERS.md.
