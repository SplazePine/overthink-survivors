# Slice 8.0d numbers (PROPOSED; SplazeMath ADDENDUM C, the lighter option)
| What | 8.0c | 8.0d | source |
|---|---|---|---|
| Turn Back (gentle loss, no restart) | the Reckoning only | **the Fat Pig, Simple Simon and the Reckoning** (ACT4N.reckon.turnBackBosses) | C1, lighter option (Splaze t518u) |
| Fall Back (cap 1 a run, restart at 5 HP) | all five minibosses | **Toll Keeper, Bell-Ringers, Grand Old Duke** | R1/R2 kept |
| door heal into Rooms 17-20 | 2 HP | **1 HP** (ACT4N.doorHeal.base; the Hearth's full refill stays) | C2 |
| next lever, not used | | door heal 0 into Room 20 (ACT4N.doorHeal[20] = 0) | C7 |
| debtA4 (the +20% once) | reset every room (once a room) | **carried room to room** (ACT4N.credit.carryOnce) | C3 |
| Maker's Remote View (Reckoning) | free, -3 ge | **1 light**, -1.5 ge (ACT4N.reckon.remoteMeter) | C4 |
| Reckoning hit / base HP / cap | 6 / 28 / 32 | unchanged | A1, A2 |
| control (fresh Act 4, 1-100 x 3) | 18 / 22 / 31% = 23.7% | **12 / 19 / 24% = 18.3%** (spread 12) | light read, once |


# Slice 8.0c numbers (PROPOSED; SplazeMath ADDENDUM B, B5)
| What | 8.0b | 8.0c | source |
|---|---|---|---|
| Fall Back cap (per run) | 2 | **1**, then TURNED AWAY AT THE GATE (gentle loss) | R1 (ACT4N.reckon.fallbackCap) |
| Fall Back restart | the Room 16 checkpoint, full HP, debt and curses wiped | **5 HP** (min(5, checkpoint HP), never below 1), debt and curses KEPT, the +20% not taken again | R2 (ACT4N.reckon.fallbackHp 5) |
| THE LAST RESORT | first lethal blow with nothing open | **removed** | R3 |
| lethal blow with nothing open | Last Resort (then Fall Back) + Go Down Swinging | locked Take It + Fall Back + Go Down Swinging; **at the Reckoning the Fall Back slot is TURN BACK** (gentle loss, no restart) | R3 + the fallback (ACT4N.reckon.turnBackAtReckoning true) |
| credit at a lethal blow | all Act 4 bosses (debt < 5) | **Reckoning only** (debt < 5) | R4 |
| Reckoning hit / base HP / cap | 6 / 28 / 32 | unchanged (control not under 8%) | A1, A2 |
| door heal between rooms | +2 HP (NUMBERS.breakHeal) | unchanged; a Fall Back is capped at 5 AFTER it | read, measured |
| control (fresh Act 4, 1-100 x 3) | 49 / 60 / 56% = 55.0% | 22 / 32 / 36% = 30.0% (R1-R4); **18 / 22 / 31% = 23.7% with Turn Back** | light read (FLAG: still over 20%) |


# Slice 8.0b numbers (PROPOSED; A1-A5 kept as SplazeMath set them in ADDENDUM A)
| What | 8.0 | 8.0b | source |
|---|---|---|---|
| lethal Take HP lock | Reckoning (final) only; unlocked when nothing else is open | all Act 4 bosses; never unlocked | A7, Splaze t505u |
| last resort when nothing else is open | Take It unlocks (a death, no choice) | THE LAST RESORT (Shadow steps, 2 per blow point = 1.5 ge per point) + GO DOWN SWINGING (deliberate fall) | t505u (the single exception) |
| repeat lethal blow in one fight | the last resort again | FALL BACK TO THE HEARTH (Act 4 restarts from the Hearth, no HP lost) beside GO DOWN SWINGING; cap 2 falls a run (GUESSED), then a gentle loss | Newmann / Splaze t505u-t506u |
| Reckoning credit | cap 5 gems (unclear meaning) | GATE: opens while debt already owed < 5; amount owed never capped | A6 |
| Ring It Back | -1 boss HP, no Answer | -2 boss HP (perLine), no Answer | N13 |
| Reckoning base HP / cap, blow | 28 / 32, 6 | unchanged | A1, A2 |
| settled line / Answer | -1 / -1 | unchanged | A3 |
| Mirror lies | 1 in 3 | unchanged | A4 |
| control (fresh Act 4, 1-100 x 3) | 16 / 15 / 25% = 18.7% | 49 / 60 / 56% = 55.0% (pre-fix 63 / 71 / 68% = 67.3%) | light read (FLAG: far above 8-20%). Split: Ring -2 only 18.7%; + all-boss lock 23.7%; + t505u last resort 67.3% |

# Slice 8.0 numbers (PROPOSED. N# = SplazeMath's SLICE-8-0-ACT4-NUMBERS.md, adopted as data; L# = Newmann's GUESSED retune from the light control read; all in src/cards-act4.js)
| What | value | source |
|---|---|---|
| Reckoning HP | min(32, 28 + 2 per bad open line) | N1 cap 32; L3 base 28 (was 24) |
| Reckoning blow | 6 (lethal: Take HP LOCKED, Owe on Credit open up to 5 gems owed; credit there = a new line +2 HP; if nothing else is open the HP card unlocks) | N2 (finals); L3 hit (was 4), credit cap GUESSED |
| a settled line / an Answer | -1 / -1 Reckoning HP (an Answer also skips the next blow) | L3 (were 2 / 2) — FLAG for SplazeMath |
| the Mirror phase lies | 1 in 3 | L3 (was 1 in 4) |
| minibosses HP / hit | Pig 18/3, Simon 19/3, Keeper 19/3, Bell-Ringers 20/5, Duke 20/5 | L2 |
| Duke's Neither Up Nor Down | 2 gems or 1 HP (a plain tell + hit +1) | step 11 price check (was 3 / 2) |
| Ring It Back | 1 meter: the line goes to the next hero (thread `to`), -2 Reckoning HP, no Answer, not settled; the pass mark lands on the receiver | N13 |
| Bake It In (Baker) | merges two lines into one (A + B - 1); settles neither | N17 |
| Act 4 credit | grows once, +20% (1.2x), then holds | N14 |
| Nag band price (k = band - 1) | +1 gem, +round(2k/3) HP, XP x (3+k)/3; Let It Toot +1 gem (none on the rot); nag-xp kept | N7, N8, N9 |
| plank hold / Keeper gem toll | 1 meter + half a gem on the Slate / 1 gem + half on the Slate | N11, N12 |
| cold stack | capped +1.5 | N5 |
| Warm Your Hands / Walk In Cold | 3 gems / 0 | N15 |
| re-carve the burned seat | 2 gems + 1 promised material | N16 |
| Maker HP | 5 (wax.js stale 4 fixed) | 7.0c K5 |

# Slice 7.0c numbers (PROPOSED; Act 3 repricing. All changes are Newmann's calls from the Smart Test Bot's flags, not SplazeMath numbers: SplazeMath should double-check them)
| What | 7.0b | 7.0c | Why |
|---|---|---|---|
| Act 3 rule: THE HUNGRY SHADOW | a push past you = at most 1 catch | steps past a catch carry on, **up to 4 catches** from one push (`bosses.js` act3.hungry) | Give Ground at a boss was a near-free dodge (smart players dodged 62-71% of blows, control 14%) |
| Act 3 rule: A FULL DIAL SPILLS | dread over the ceiling is lost | only dread PRICES on cards (Confess, Count With It, Take the Nail): every **0.2** over the ceiling = Shadow 1 closer (`act3.spill`; first set 0.3) | the dial sits at its ceiling by Rooms 14-15, so those dread prices were free |
| The Snuffer hit | 3 | **4** | toughen Act 3 for skilled play |
| Wee Willie Winkie hit | 3 | **4** | toughen Act 3 for skilled play |
| Maker HP | 4 | **5** | the Maker's control was at the floor; Maker not behind Butcher |
| Low Oven (Baker): gems less per kill | 1 | **2** | Baker cautious was 66%, above 55 |
| Lick Your Wounds (spoils heal) | 2 HP | **3 HP** | never picked (2.1% cautious) |
| Cut One (Wickweaver) | 1 gem + Shadow 1 | **1 gem** | never picked (0%) |
| Let It Strike: Gem (Hour Candle) | 1 gem + Shadow 1 | **1 gem** | never picked (0%) |
| Let It Strike: Ground (Hour Candle) | Shadow 2 | **Shadow 1** | big paper-vs-measured gap |
| Hide (Winkie) | Shadow 2 | **Shadow 1** | Confess vs Hide: Confess 100% |
| Bribe the Lamp (Winkie) | 1 gem + Shadow 1 | **1 gem** | never picked (0%) |
| Maker Seal | 1 light | **2 light** | Seal dominant (98%) |
| Maker Snuff | Shadow 2 | **Shadow 1** | never picked |
| Drop the Gems to Climb | 4 gems | **3 gems** | never picked (0%) |
| Whetstone Chip (gift) | 2 strikes | **3 strikes** | never picked |
| Pay in Blood (debt hpWorth) | 2 | **3** | never picked (0%) |
| Leave the Hook / Tell It Otherwise / Leave the Vat | nothing | **+2 / +2 / +1 gems** | walk-away sides paid nothing |
| Drip (Dipper) heal | 1 | 1 (raised to 2, then reverted) | heal 2 cost the control Maker about 5 points |

# Slice 7.0b numbers (PROPOSED; source of truth `01-design/SLICE-7-0-MAKER-NUMBERS.md`, SplazeMath, sha256 e8f7fb4d...c4744; decisions by Newmann on SplazeMath's open questions)
| What | 7.0 | 7.0b | Source |
|---|---|---|---|
| Maker light | max 4, burns 1 every 3 frozen turns, floor 2, relit at every door | **max 6, burns every 4**, floor 2, relit at every door; HP stays 4 | SplazeMath CHECKED (29.0% fresh Act 3 pro, seeds 1-300); light 7 = fallback after Splaze's playtest |
| The Snuffer's Give Up Your Range | lock + cost read the burned light | lock + cost read the **relit max** (`S.maxBreath + S.hotMod`) | SplazeMath section 3 (2-line diff, applied verbatim) |
| The Snuffer's Give Up Your Sight | tells hidden 2 rounds | **1 round** (still about 2.2x a range pick) | SplazeMath 5.6 "optional hygiene" (his only Sight recommendation) |
| Web / Hearth candle (the Snuffer) | free in a one-act run (costs land after the run) | **unchanged** | SplazeMath gave no number (open question 3): left as is, noted in GAPS |
| The Dipper | never feints | **1 tell in 10 is a feint when you don't dip** (Dip shows the honest tell) | SplazeMath 5.1 CHECKED (pro / average inside 1.15x) |
| The Wickweaver | Cut One 2 gems; Let It Stand +1 for the rest of the fight | **Cut One 1 gem + the Shadow 1 closer**; **Let It Stand +1 for this round and the next** | SplazeMath 5.2 (Stand: GUESSED, not run by him; see the 7.0b price table) |
| The Hour Candle | Let It Strike: 2 gems | **1 gem + the Shadow 1 closer** (1.75 ge) | SplazeMath 5.4 PROVEN arithmetic |
| Wee Willie Winkie | Bribe the Lamp 2 gems | **1 gem + the Shadow 1 closer** | SplazeMath 5.5 |
| Blow: Pay It Off | ceil(1.5 x blow) gems (a 1-point blow = 2 gems, 1.33x) | **exact 1.5 gems a point: the odd half gem goes on the SLATE** (two halves make a gem, paid on the next odd blow); credit keeps the whole-gem price | Newmann (SplazeMath 5.7 flag) |
| Remote View | 1 focus (or 2 gems) + half the stake | **free: an altruism card** (outside the 1.2x rule by decision; the old price stays as data, `MAKERN.remote.free`) | Newmann decision |
| Dread price | 4 ge a point | **5 ge a point** everywhere it is priced (chain maker GE, chain-fairness, wax70) | Newmann decision (SplazeMath open question 5) |
| Clock Stair nail | +0.75 dread | **+0.6 dread** (keeps EV ratio 1.00 at 5 ge) | wax70 retune |
| Snuffing Gallery walk | +0.4 dread | **+0.3 dread** (EV ratio 1.00 at 5 ge) | wax70 retune |
| Pro hand (bots) | bribes / cuts / strikes-for-gems whenever it has gems | **only while the Shadow is more than 3 behind** (those cards now cost a Shadow step) | Newmann (bot policy, not a game rule) |

Win rates, fresh Act 3, pro bot, seeds 1-300 (`tools/runwin-70b.mjs`, `results/win70b/`; won = beat the Snuffer):
| hero | 7.0 | 7.0b step 1 only (Maker numbers + range fix) | **7.0b as shipped** |
|---|---|---|---|
| Butcher | 53 (17.7%) | 53 (17.7%) | **75 (25.0%, CI 20.4-30.2)** |
| Baker | 113 (37.7%) | 113 (37.7%) | **124 (41.3%, CI 35.9-47.0)** |
| Maker | 2 (0.7%) | 87 (29.0%) | **86 (28.7%, CI 23.8-34.0)** |
Step 1 alone matches SplazeMath to the seed. The card fixes move the Butcher and the Baker (SplazeMath said they would). Butcher seeds 1-100 with one change reverted: all = 29 won; pro hand reverted = 23; slate off = 28; dread back to 4 = 27; Dipper feint + Stand reverted = 26; sight back to 2 = 29; Hour/Winkie/Cut prices reverted = 29 (7.0: 21). The biggest single lever is the pro hand (it no longer walks into the Shadow with bribes).

# Slice 7.0 numbers (PROPOSED; sources: `src/wax.js` MAKERN / LIGHTN / WAXN, `src/bosses.js`, `src/dread.js`, `src/pouch.js`, `src/chain-maker.js`). Everything below is GUESSED unless it names SplazeMath.
| What | Value | Source |
|---|---|---|
| Fairness rules | every punishment a choice; never under 1 HP (HP prices lock); open cards within 1.2x EV | SplazeMath rule |
| Dread, Act 3 | the Hearth eases to 3 (cold road +1 = 4; a colder Hearth +0.5); floors 3 / 4.5 / 6 / 7.5 / 8.5 for Rooms 11-15 | plan section 4 [NSC], GUESSED |
| XP | x2.6 in Act 3 | plan section 6 [NSC], GUESSED |
| Act 3 level floor | 24; a fresh start or a switch gets the Hearth's kit (+5 max HP, +4 strike) | GUESSED |
| The Candlestick Maker | 4 HP; light max 4, burns 1 every 3 frozen turns (never under 2), relit at every door; a candle decision every 6 turns | GUESSED |
| Snuff / Seal / Cut / Remote | Snuff: dark 2 turns, the Unlit 2 closer. Seal: 1 light, a wall 4 turns. Cut: 2 light + max light -1 this room, the newest bad thread settled. Remote View: 1 focus (or 2 gems) + half the stake | GUESSED |
| The Unlit | waits 2 steps off while the Maker's light is 3+ | GUESSED |
| Light radius (P7) | lamp 3 blocks in Act 3, the gallery 2, snuffed 1; the Maker = his light | GUESSED |
| Dipping Room | every 6 turns: THICK +2 light for 6 turns; THIN -1 light, no burn, +2 gems | GUESSED |
| Wick Loft | every 5 turns: light it 1 light (+1 focus) / trim 2 gems / let it burn | GUESSED |
| Mould Room | every 4 turns: pour 1 light (wall 4 turns) / a face 2 gems (1 damage) / let it set (the Shadow 1 closer) | GUESSED |
| Clock Stair | every 4 turns: the nail +1 gem, +0.75 dread / buy back 1 light / let it strike (the Shadow 2 closer). Tuned by `tests/wax70.mjs` to EV ratio 1.00 | GUESSED (tuned) |
| Snuffing Gallery | every 5 turns: snuff (lose them 2 turns, the Shadow 3 closer) / shield 1 light / walk in the light +0.4 dread. Tuned to EV ratio 1.07 | GUESSED (tuned) |
| The reveal | It Was You +1 HP; Why Didn't You Say? +1 focus; Blow It Out: locked this run, the next Hearth +0.5 colder, forgiven at the next Hearth or run | GUESSED |
| Minibosses | the Dipper 16 HP, the Wickweaver 17, the Wax Likeness 17, the Hour Candle 18, Wee Willie Winkie 18; all hit 3 | GUESSED |
| The Snuffer | 18 HP + 2 per live bad thread; range -1 (floor 2) / sight 2 rounds / the web / the Hearth candle (+0.5 cold) | GUESSED |
| Pouch | 12 slots; 8 Wax materials, twins of Act 1 seats | plan 8.4 [NSC], GUESSED |
| Creature mods, Rooms 11-15 | Taper +6/+7/+7/+8/+8, moths/mice +2/+2/+3/+3/+3 | GUESSED |

# Slice 6.0 numbers (PROPOSED; sources: `src/bakery.js` BAKERN / GIMN, `src/bosses.js`, `src/dread.js`, `src/chain-maker.js` CM). Everything below is GUESSED unless it names SplazeMath.
| What | Value | Source |
|---|---|---|
| Fairness rules | every punishment a choice; never under 1 HP (HP prices lock); open cards within 1.2x EV | SplazeMath rule |
| Dread, Act 2 | the Hearth eases to 1.5 (cold road +1 = 2.5); floors 1.5 / 3.0 / 5.0 / 6.5 / 8.5 for Rooms 6-10 | plan section 4 [NSC], GUESSED |
| XP | x1.6 in Act 2 (gem and decision XP) | plan section 6 [NSC], GUESSED |
| Act 2 level floor | a switch or a fresh start enters at min(your level, 16); a fresh start gets the Hearth's kit (+3 max HP, +2 strike) | GUESSED |
| The Baker | 5 HP; oven Low +2 ticks / first 2 kills 1 gem less; Hot -1 tick / first kill double; Roaring -3 ticks (2 left at least) / a legendary pick / the recipe burns | GUESSED |
| Pat-a-cake | 4 verses on level/loot/kill picks; the Whole Loaf = +1 max HP, heal 2, +1 strike | GUESSED |
| The Rhyme Corrects You | start over (free) / sing it late (the Risen 2 closer) / owe it (1 gem on credit) | GUESSED |
| Stations | Bowl +1 HP on turns 4 and 8 within 2 blocks; Rack -1 to hits within 2; Oven +3 gems at the clear | GUESSED |
| The Risen | rises 1 a wave (6 turns), max 3; at 2 it asks: punch (1 oven tick) or let it rise | GUESSED |
| Flour Loft | prints every 5 turns; sweep 1 breath (2 turns lost); false trail 1 gem (1 turn); in the Bakery a mouse with no trail comes straight for you | GUESSED |
| Proofing Room | dough +1 a turn, wall at 3, asks at 2; punch 1 breath; knead all 2 gems; a wall never cuts the room in two and waits a turn if a creature's shown step lands on it | GUESSED |
| Oven Row | set the oven every 6 turns, any hero | GUESSED |
| Larder pies | a bird sings 50%: loot + 4 gems; carry it out +2 gems; a peck: 1 HP / 1 gem + the Shadow 1 closer / the Shadow 2 closer; share: the Shadow 3 back | GUESSED |
| Cooling Racks | max meter -1; a burnt tile every 4 turns: scrape 1 breath/oven, eat +1 HP and max meter -2 to the next door, or let it harden | GUESSED |
| EV price units for the Bakery test | a lost trail turn 0.375 ge, a wall 1.5, the room's max meter 1.5, a loot 2, a Risen notch 1.5, knead the others 0.5 | GUESSED (tests/bakery60.mjs) |
| Bosses (HP / blow) | Sifter 12/2, Proofer 13/2, Peel 14/3, Blackbird Pie 14/3, Gingerbread Runner 15/3, Muffin Man 16 + 2 per live bad thread / 3 | GUESSED |
| Boss gimmicks | Sifter rounds 2/4/6 (2 gems or the Shadow 3 or shake 1 breath); Proofer +1 blow a round unpunched (max +3); Peel x2 / halved; Pie crust 50%, peek 1 gem, a sing +2 gems; Runner chase 1 / crumbs 2 gems / let go (+1 heal, +1 blow); Muffin truth +0.3 dread, a lie 50% false tell, ask 1 | GUESSED |
| Pouch | 9 slots; 8 Bakery twins; the Baker 4 seats + a combine (one Act 1 + one Act 2 material = one recipe seat; twins: one moment, +2 charges; 4 ge a use cap) | GUESSED |
| Chain maker stake | 3, 3, 3, 4.5, 4.5 (Act 1), 3.5, 4, 4, 4.5, 5 ge (Rooms 6-10) | GUESSED |
| Hearth | the toll of three (half the pouch / +1 dread floor / burn a seat); the walk-in from the title free once | 5.4 decision |
| Songs | 175 / 180 / 189 / 192 / 200 bpm, 4 layers each (storybook / off / spoiled / dread); tempos nudged so bars are whole samples | GUESSED |

---

# Slice 5.5 numbers (PROPOSED; sources in `src/chain-maker.js` CM, `src/pouch.js` POUCH)
| What | Value | Source |
|---|---|---|
| Units | 1 HP = 1.5 ge, 1 gem = 1, XP: 1 HP = max(3, 0.55 x the XP gap), a curse 1, a Shadow step 0.75, a breath 1.5, a material 0.5 | SplazeMath (SLICE-5-3-NUMBERS.md) |
| More units | dread 4 ge a point, trust 1, a credit gem 1.25, "it picks your next card" 1, a kill's gems 1 each | GUESSED |
| Stake (what a bill asks) | 3 ge (Rooms 1-3), 4.5 ge (Rooms 4-5); amounts within 0.75-1.35x of it | GUESSED |
| Offer net | about +2 ge whichever way you pay | GUESSED |
| Fairness | open cards within 1.2x EV; never under 1 HP (HP prices lock); a non-HP card always open | SplazeMath rule |
| Not Today | 55% it comes back, doubled (1.1x) | SplazeMath E4 shape |
| Coin / Loom | the real odds (coin 50% +-10% a luck point; Loom 0.5515 for an average hand) | SplazeMath |
| How often | 30% on a quiet turn with no chain waiting; max 1 in Room 1, 2 a room after; 2 turns after a star; a WHO twice a room, a code once a run | GUESSED |
| Crafting | 3 seats a run, 2 uses a seat, +1 max HP a seat (keepsake) | GUESSED |
| Multi-run bar | crafted - fresh >= 1.0 score points over 30 starts (score = rooms + bosses + a full win) | GUESSED |

---

# Slice 5.4 numbers (PROPOSED; sources in `src/world.js`, `src/bundle.js` BUNDLE54, `src/slice-game.js` NUMBERS)
| What | Value | Source |
|---|---|---|
| Levels 25-40 (XP totals) | 753, 829, 908, 990, 1075, 1164, 1256, 1352, 1452, 1556, 1664, 1776, 1893, 2015, 2142, 2274 (1-24 unchanged) | master plan section 6 [NSC], GUESSED |
| Level targets (good player, end of room) | R1 7, R2 9-10, R3 12, R4 13-14, R5 + Overthinker 16 ... R20 40 | master plan section 6 [NSC], GUESSED |
| Act XP multiplier hook | gem XP + decision XP x1 / x1.6 / x2.6 / x3.5 (Acts 1-4; only Act 1 is built = x1) | master plan [NSC], GUESSED |
| Act floor level (the Act 2 place) | min(your level, 16) (Act 3: 24, Act 4: 32) | master plan [NSC], GUESSED |
| Hearth tolls | half the pouch (rounded up) / +1 dread floor in Act 2 / burn 1 unused carved seat; "about equal" is a feel call | master plan section 5; weights GUESSED (no SplazeMath pass yet) |
| Inherited threads | max 3 a run, one per kind (debt, loan, Nag), oldest first, at the ORIGINAL stake, count toward the 3-bad cap | master plan section 8.3; GUESSED |
| Rot | a thread unpaid after 3 runs becomes a material (debt / loan: Ledger ash; Nag: a quiet tooth); the ledger holds 9 | master plan; GUESSED |
| Sir Nibbles carry | on the shoulder at the end = next run at the same trust (1-3); left at the door = back next run; walked off = sits 1 run out | GUESSED |
| Save code | `OSW1.` + base64url(JSON) + `.` + FNV-1a 32 checksum; world save at most 64 KB | GUESSED |
| F2 The Hood Chooses | Shadow 2 or closer; level / wave-break / loot picks; once a room; let it: Shadow 1 back (Dread 2) + 0.2 dread; resist 1 gem (on credit if empty) | SplazeMath ("Resist costs 1 gem in both versions": 1.19x / 1.12x); once a room GUESSED |
| K4 The Thaw | Room 5, turn 2: 3 gems / a loot pick / 2 HP, keep two; the one let go pays Marrow | SplazeMath ("OK as is", 7 / 6 / 7 = 1.17x); turn 2 GUESSED; the thaw ticks are NOT built |

# Slice 5.3b numbers: the bundle (PROPOSED; source in `src/bundle.js`)
| What | Value | Source |
|---|---|---|
| Forecast (doors into Rooms 2-5) | Nip +4 / bill 3; Hail 50%: +5 or bill 3; Big Freeze +7 / bill 6 (or a curse + 5 gems); Clear 0. Net +1 each; bill at turn 3 | SplazeMath (+1 net), INT |
| Weather bill prices | gems, HP (never below 1), XP at the level's HP rate, or (Freeze) a curse + 5 gems | SplazeMath exchange rate |
| Frost Breath | max breath -1 this room; Pry It Loose x1.5 gems (round up) for 1 breath | SplazeMath |
| Sir Nibbles | trust 1-3; tip at turn 2 (about 1.5 ge); feed 1 gem = +1 trust; trust 3 gift +2 HP or +2 max breath | SplazeMath |
| Coat Hook | Room 2 door; a hung card lasts 2 rooms; a hung pile up to 8 gems comes back x0.6 | SplazeMath |
| Goodbye (Room 5 door) | gift 1 + 0.25 x trust ge; dread +0.1 + 0.1 x trust | SplazeMath gift; dread GUESSED |
| Shelf Offer | Rooms 1 / 3 / 5 (GUESSED), base 4, +0.6 a tick, spoil 5% / 5% / 10%, up to 3 ticks (Room 1: 1 tick, no spoil) | SplazeMath |
| Curses | Cold Hands max breath -1; Butterfingers knot -0.04 (hit rate -0.10, GUESSED); Heavy Pockets Stack at 5; Loud Boots 2 level-ups; Keep It +1 gem | SplazeMath; mapping GUESSED |
| Wager | win = settled free; loss = the chain x2 (HP parts keep the 1 HP floor) | SplazeMath |
| Ask It In nod | follow: Shadow 1 back; ignore: 1 closer; at Dread it nods at the worst card | SplazeMath S6 fix; 1-step size GUESSED |
| Bosses and seats | unchanged from 5.3a | GUESSED |

# Slice 5.3a numbers (PROPOSED; GUESSED unless marked)
| What | Value | Source |
|---|---|---|
| Rooms | 5 (sausages 1 / 1 / 2 / 2 / 2 with +1 HP in R4, +2 in R5; mice +1 HP in R5) | Splaze t418u; mods GUESSED |
| Dread ceiling / floor per room | 2.5 / 5 / 7 / 9 / 10 and 0 / 2.5 / 4.5 / 6.5 / 8.5 | re-spread (Room 5 darkest) |
| Levels | curve extended past 12: 295, 335, 380, 430, 485, 545, 610, 680 XP | GUESSED |
| Bosses (room / HP / blow / material) | Fred R1 6/1 rust; Chandelier R2 8/2 knuckle; Auctioneer R3 10/2 marrow; Hamhock R4 11/2 ash; Moth R5 12/3 salt; Overthinker final 14+2 per bad thread / 3 / lint | GUESSED |
| Boss read rate | pro .8, average .65, rookie .45 (headless hands only; a person reads the tell) | GUESSED |
| Slip Past | 6 + 2 x room gems (not for the final boss) | GUESSED |
| Blow as gems | 1.5 gems per HP | SplazeMath (1 HP = 1.5 ge) |
| Boss spoils | heal 2 / +3 gems / XP worth 2 HP; fanfare T4 (miniboss), T5 (final) | GUESSED |
| Pouch | 6 slots, 2 copies a kind; death after Room 1 keeps 3; Room 1 death keeps 0; 2 seats a run | t378s1445 + GUESSED |
| Seat worth | each <= 4 ge (salt 4, lint 4, fat 3, rust 3, tooth 3, ash 3, marrow 3, knuckle 2.5) | SplazeMath cap |
| All on You bold | 65% (+2% a luck point, 60-69%); loss -4 HP (rest from gems, then an XP loan) + a curse | SplazeMath fix |
| 1 HP in XP | max(3, 0.55 x the XP to the next level); Nag XP max(6, 1.1 x gap); Lender 2 HP's worth | SplazeMath fix |
| HP prices at low HP | locked when HP - 1 < price (were free at 1 HP) | SplazeMath fix |

# Slice 5.2.1 — new NUMBERS (PROPOSED, placeholders; songs in `src/room-songs-data.js`, curve in `src/room-songs.js`)
| Number | Value |
|---|---|
| Room 1 / 2 / 3 song tempo | 168 / 180 / 196 bpm |
| Room 1 / 2 / 3 loop length | 48 / 56 / 64 bars = 68.57 / 74.67 / 78.37 s |
| Dread layers | 4 per song (Storybook / Off / Spoiled / Dread) = 12 MP3s, 80 kbps, 8.8 MB |
| Layer tier edges (dial) | 3 / 6 / 8.5 (the dread.js tiers) |
| Crossfade blend half-width | 0.75 dial points (a 1.5-wide blend around each edge), equal power |
| Gain smoothing | 0.35 s time constant |
| Frozen (card screen / frozen turn) | low-pass 2400 Hz, gain 0.8 |
| Urgent (Shadow close) | playback rate 1.05 (5% faster and higher) |
| Reaction line duck | music to 0.38 for the line + 0.25 s |
| Fanfare duck (music level, hold seconds) | T2 0.7 / 0.8 s, T3 0.42 / 1.3 s, T4 0.36 / 1.7 s, T5 0.24 / 2.8 s |
| Loudness | -18 LUFS per layer (-19 at Dread); true peaks -6.5 to -10 dBFS |
| Card text orange (tier 0 to 3) | #ffa94d, #ffa243, #f79a40, #f0933f |
| Shadow numbers (unchanged from 5.2) | start 6 steps back; each level-up pushes back 1; caught = 2 HP, a curse or 4 gems, then back to 3 |

# Slice 5.2 — new NUMBERS (PROPOSED, placeholders; all in `src/seeds.js` unless named)
| Number | Value | What it does |
|---|---|---|
| bad chains live | at most 3 | sprouting waits |
| random bad sprout | 35% + 15% a dread tier | dread grows the bad news |
| settle | dread -0.2, +2 decision XP | honesty pays a little |
| the Nag | pay 6 XP / 2 HP / 3 gems; back in 3 turns, louder; after 2 returns a curse | |
| the Mirror | reads the last 6 picks; Knows: admit 1 HP, lie louder 2 HP + 3 gems, smash = a curse | |
| caught | 2 HP (never below 1) / a curse / 4 gems; the Shadow drops back | |
| debt | x1.25 a wave (6 turns); the Collector in 3 waves; the Lender: 6 XP now, about 12 back | 1.25^3 = 1.95x |
| It's All on You | sure +4 gems, or 40% for +10 (lose: -4 HP, never below 1, and a curse) | EV 1.0x of the sure road |
| luck coin | 50%, +-10% a point, 15-85% | luck past +4 is wasted |
| the Fall | at level 4; brace (3 strikes -1) / 2 HP / 4 gems | shows in Room 1 now (intended) |
| the Stack | 8+ gems held 6 turns; drop half, or catch: -3 HP and a curse | |
| curses | max breath -1 each until the next door; 3 max | |
| the Second Guess | 3 s (180 ticks) after a T3+ pick; a swap +0.3 dread | |
| the Loom | 3 throws, 2 hits wins; knots 0.20 / 0.15 / 0.10; win focus +1, +4 XP, a legend; loss = 25 decisions back | P(win) average 55%, pro 58%, rookie 35% |
| decision XP | T1 0, T2 +2, T3 +3, T4 +4, T5 +5; settle +2; Loom win +3 | one level a turn |
| level curve | 3 7 11 15 19 30 45 64 86 110 132 155 178 200 228 260 (`slice-game.js` `N.levels`) | about L7 Room 1, L10 Room 2, L13 Room 3 |
| gem XP | `killXp` 2 (was 1) (`slice-game.js`) | |
| level up for leveling up | at level 5, one free level, once a run, the next turn (T4) | |
| level-up and the Shadow | each XP level-up pushes it back 1 step | keeps 3x the picks from walking it in |
| level-6 dread floor | RETIRED (`dread.js` `levelFloorAt: Infinity`) | dread follows the doors only |
| reaction lines | T3+ always, else 1 in 2 (`audio-glue.js` `reactEvery`) | |

---

# Slice 5.1 — new NUMBERS (PROPOSED, placeholders)
| Number | Value | Where | What it does |
|---|---|---|---|
| dial range | 0-10 | `src/dread.js` | the dread number |
| ceilings | Room 1 2.5, Room 2 6, Room 3 9.5 | `DREAD.ceiling` | it can't rush |
| floors | Room 1 0, Room 2 3, Room 3 6; level 6 -> 6 | `DREAD.floor`, `levelFloor` | it can't be dodged forever (the bump at the door) |
| tiers | Off 3, Spoiled 6, Dread 8.5 | `DREAD.tiers` | what the dial does (README table) |
| moves | card value (-0.2..+0.5), Hold +0.1, chain ready +0.3, combo +0.6 / +1.0, It Fights for You +0.4 more, debt paid -0.3, clean room -0.4 | `DREAD`, `CARD_DREAD` | only choices move it |
| nudge | below 1.5 / 4.5 / 7 after 3 picks in the room -> one card >= 0.3 in every pick | `nudgeBelow`, `nudgeAfter`, `nudgeDark` | the dial can't lag behind the chapter |
| Shadow wants a pick at | 1 step; 2 steps at Dread | `slice-game.js` `shadowWantsAt` | TUNED: at Spoiled it cost the rookie a full run (1/3 -> 0/3) and Room 3 pro 3/3 -> 2/3 |
| music tempo | 176 bpm (2x title 88); urgent x1.14 = 200.6 (2.28x) | `src/music51.js` `BPM`, `URGENT` | fast, not frantic |
| urgent when | Shadow <= 2 steps, or breath <= 1 in a turn | `src/audio-glue.js` | the music pushes you to move |
| detune | 0 up to 2.5, 8 cents at 3, 25 at 6, 60 at 8.5, 70 at 10 | `dread.js` `detuneCents` | the music box goes off |
| tempo drag | 1 up to 3, 0.97 at 6, 0.91 at 8.5, 0.86 at 10 | `dread.js` `tempoDrag` | it slows like a tired spring |
| fanfare sour / dip / early | sour T3 / T5 from 6; last-note dip from 3; stops early + late drum from 8.5 | `src/synth.js`, `audio-glue.js` `SOUR_AT` | the fanfare goes off with the dial |
| scale | x 18, y 372, 78 x 162 (at 720p units) | `main.js` `scaleRect` | above the breath dial; the HUD does not move |

---

