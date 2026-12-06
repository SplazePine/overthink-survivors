# M1 slice 3 — NUMBERS (all PROPOSED by Newmann; Splaze tweaks any of them)

Every number lives at the top of `src/slice-game.js` (`NUMBERS`, `KINDS`, `STRIKES`, `PICKS`). Change one, then run `node tools/build.mjs`
and `node tools/check.mjs`. The cards, the shadow and on-credit threads are **Newmann proposals inspired by Splaze's depth examples**
(t335u/t336u). **Hold the knife** is a **Newmann original** (t337u).

## Old (slice 2) → new (slice 3)
| Number | Slice 2 | Slice 3 | Why |
|---|---|---|---|
| Mouse bite (nibble) | 1 | **2** | Brief: the pro bot was never hit. |
| Mice | 3 | **4** (Mouse 4, "the one the rhyme forgot") | Same reason. Result: pro ends on 6/5/5 HP. Creatures still never land a hit on it; the losses are pick costs (GAPS.md). |
| SAFE blocks | none | **2** (green) | Nothing can hit you there (Turn Intents). |
| LOOT blocks | none | **2** (gold), one loot pick each, then spent | Brief. |
| Gems (= XP) | none | **mouse 2, sausage 4** (only if you pick Take the gems; Tenderizer +1) | Gems are a choice, not automatic. |
| Level-ups | none | **at 4, 9, 15 XP** | |
| Shadow | none | **starts 6 back; touch = -2 HP, then back to 3; the shadow pick at 1 step** | |
| Hold the knife | none | **+1 to every number and +1 card per hold; cap +2**; the shadow 1 closer per hold; comes back next turn (or 90 ticks = 1.5 s in free walk) | |
| Steel yourself | none | **another stance pick every 6th frozen turn** | |
| Everything else (board, HP 6/6/2, lash 1, coil 2, Cleave 2, Skewer 1, range 2.5, walk 6) | | same | |

## The cards (gain / cost; "worth" = how good it is, used by the on-credit lock; a held pick adds its stake s to the numbers)
**How do you face it?** (freeze; "Steel yourself" every 6th frozen turn)
| Card | Gain | Cost | Worth |
|---|---|---|---|
| Steady | +2 breath | the shadow 1 closer | 2 |
| Reckless | next strike +1 | 1 HP; **Cautious locked at your next stance** | 3 |
| Cautious | next hit on you -1 | 1 breath | 3 |
| Pray | the shadow back 2 | 2 breath | 2 |
| Bare your teeth | next strike +2 | 2 HP | 4 |

**It drops gems** (each kill): Take the gems (the drop as XP/gems; the shadow 1 closer) 3 · Take a scrap (+1 HP, +1 breath; no gems) 2 ·
Leave it (the shadow feeds, back 2; no gems) 2 · Eat it raw (+2 HP; no gems, the shadow 2 closer) 3 · Hang it on a hook (max HP +1; no gems, 1 breath) 3.

**Level up**: Whetstone (strikes +1 for the fight; the shadow 1 closer) 4 · Salve (heal 3; max breath -1) 3 · Deep Breath (max breath +2 and refill;
max HP -1) 3 · Thick Apron (max HP +2, heal 2; max breath -1) 3 · Tenderizer (kills drop +1 gem; the shadow 1 closer) 3 · Lean In (+1 breath per strike; 1 HP now) 3.

**Loot** (price in gems; **if you can't pay, it's on credit**): Cleaver Oil 3 (next 3 strikes +1) · Smelling Salts 2 (refill, max breath +1) ·
Butcher's Twine 3 (mouse bites -1, never below 1) · Hooded Lantern 2 (the shadow back 3) · Bone Saw 5 (strikes +1 for the fight) · Salt Pouch 1 (heal 2).
Worth 3/2/3/3/5/1.

**Out of breath**: Push on (+2 breath; 1 HP) 3 · Hold your breath (+2; the shadow 1 closer) 2 · Panic (+3; a seeded random one of 1 HP, the shadow 2 closer,
or 2 gems) 2 · Bite your tongue (+3; 2 HP) 3 · Call out to it (+3; the shadow 2 closer) 3.

**Something is behind you** (the shadow at 1 step): Run (back 2; 2 breath, or HP if none) 3 · Hide (back 2; next strike -1) 2 · Feed it (back 3;
3 gems, on credit if short) 3 · Turn and face it (back to 6; 2 HP) 4 · Bargain (back 4; all gems and 1 max HP) 3.

**Hold the knife** (the 4th option on any pick while stakes < 2): refuse; it returns with every number +1 and one more card; the shadow 1 closer.

**On credit lock:** while you owe gems, the highest-worth card dealt on every pick is locked ("unlocks on: your debt is paid"). New gems pay the debt first.

## What these numbers do today (Turn Checker Bot v1, seeds 1-3; placeholders only)
- pro: won 3/3 in 12, 10, 9 turns; 6, 5, 5 HP left; 6-7 picks each (stance 2, kill 4, level 0-1); 6-7 strike cards. About 23 decisions a fight.
- rookie: won 3/3 in 13, 27, 17 turns; 4, 6, 2 HP left. idle: lost 3/3.
- 0 rule breaks, 0 re-sim mismatches of 124 turns.
- Plain reading: the picks make HP move for the pro (slice 2: never touched). But a perfect dodger is still never hit by a creature, and the frozen bot
  takes the first card, so the threads hardly show up in the bot's fights. They do in the test policy (tests/verify.mjs) and the live run.
