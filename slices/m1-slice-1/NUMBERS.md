# M1 slice 1 — NUMBERS (all PROPOSED by Newmann; Splaze tweaks any of them)

Placeholder numbers for the first playable slice. None is frozen. They live in one place in code:
`NUMBERS`, `KINDS`, `MENU` and `STRIKES` at the top of `src/slice-game.js`. Change a number there, then run
`node tools/build.mjs` (rebuilds `index.html`) and `node tools/check.mjs` (re-runs the Turn Checker Bot).

## The Butcher
| Number | Value | What it does |
|---|---|---|
| HP | **5** | The Butcher falls at 0. |
| Breath | **6** pips | Each step in TURN costs 1. Waiting and striking cost nothing. Breath isn't spent in FREE. |
| Breath back | **+1** per turn you don't move | Up to the max of 6. |
| Range circle | **12** world units = **3 chopping blocks** | The sausage crossing it freezes the board. Strikes reach anything inside it. |
| Walk speed (FREE) | **8** units/s = 2 blocks/s | Board default. |

## The Sausage Link
| Number | Value | What it does |
|---|---|---|
| HP | **6** (6 pips over its head) | 3 Cleaves, or a mix of Cleave and Skewer. |
| Creep in FREE | **1.5** units/s | It drifts toward you before the freeze. If you stand still, it reaches your circle in about 20 s. |
| **link lash** | 1 damage, **2 blocks in a line** toward you, then it steps 1 block closer | Picked 3x as often as wobble when you're within 3 blocks. **Cleave counters it.** |
| **coil snap** | 2 damage to the **4 blocks beside it** (up, down, left, right), fires the same turn | Only when you're right next to it (picked 2x as often as wobble there). **Skewer counters it.** It was meant to be a 2-turn wind-up, but Turn Intents' escape rule trims any wind-up that could reach you (see GAPS.md). |
| **wobbles closer** | no damage, steps 1 block closer | Always possible (weight 1). |

## Strike cards ("How do you hit it?")
| Card | Damage | Counters | Text |
|---|---|---|---|
| **Cleave** | **2** | link lash | "Chop through the lash. Hit for 2." |
| **Skewer** | **1** | coil snap | "Pin it before it springs. Hit for 1." |

A counter cancels the sausage's shown plan for that turn, so its tiles go grey and it doesn't hit.

## Arena
- 14 x 9 blocks: a cold steel wall ring, 5 hanging carcasses (they block like walls) and chopping-block floor.
- No SAFE tiles, gems, upgrades or waves in slice 1.
- Dread tier: **0** (cozy).

## What these numbers do today (Turn Checker Bot v1, seeds 1-3; about these placeholders only)
- **pro**: won 3/3 in 4 turns, never hit (5/5 HP left).
- **rookie**: won 3/3 in 4, 8 and 4 turns (5, 4, 5 HP left).
- **idle** (wait only): lost 3/3 (after 8, 6 and 6 turns).
- Time to the first freeze: about **3.4 s** walking straight at it, about **20 s** standing still.
- Plain reading: **too easy for a good player.** You can strike from 3 blocks away, and the lash only reaches 2. See "Tweak first" in README.md.

Changes during the build (all still proposals):
- Sausage HP went from 4 to 6. At 4, pro won in 3 turns.
- The coil went from a 2-turn wind-up to an instant snap. The wind-up was never declared: it was trimmed every time, 0 of 20 test fights.
