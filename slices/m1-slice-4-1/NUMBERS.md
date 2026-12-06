# Slice 4 (The Run) — new NUMBERS (PROPOSED; all at the top of `src/slice-game.js`)
| Number | Value | What it does |
|---|---|---|
| rooms | 3 | rooms per run (ROOMS: The Cold Room, The Hanging Hall, The Butcher's Block) |
| room 2 / room 3 creatures | 1 sausage + 5 mice / 2 sausages + 5 mice | the escalation (room 1 stays 1 + 4) |
| chain / chainBig | 3 / 4 | pulls on one thread for a combo / for the bigger x4 |
| killXp | 1 | XP per kill on its own (the kill pick's gems still add) |
| roomXp | 2 | XP at each door |
| breakHeal | 2 | HP at each door (plus a full breath) |
| levels | 4, 9, 15, 22, 30, 40 XP | extended for a run |
| It Fights for You | 2 dmg nearest / x4: 3 dmg 2 nearest; shadow back at 2 / 1, next step double | |
| Debt Collector | 4 dmg toughest / x4: 2 toughest; debt ×2 (min 3 / 4) | |
| Butcher's Frenzy | next 1 / x4: 2 strikes ×2; then −2 / −3 breath | |
| The Long Pause | take 2 / x4: take 2 at stakes +1; shadow 2 / 3 closer | |
| Restock | refill breath, +3 gems; shadow 1 closer | break card |
| Mend | heal 3; 2 gems or credit | break card |
| Barter | wipe the debt or +4 gems; max HP −1 | break card |
| Hoard | +2 gems, +50% purse at the next break; shadow 2 closer | break card |
| Whet the Blade | strikes +1 for the run; 3 gems or credit | break card |
| Bolt the Door | shadow to the far end; 1 HP | break card |
| room seed | seed + 1000×(room−1) | |
Tuning history: roomXp 1→2 because runs rarely levelled. combo-shadow dmg 3→2 and back-at 3→2 because the run got too easy. breakHeal added because room 3 killed carried-low pros at the door. Result: full runs pro 3/3, rookie 1/3, idle 0/3.

> Slice 3.2 (Cartoon cards & new HUD): every number below is unchanged from 3.1 (replay hash 97fabc9c). 3.2 is visual only.

# M1 slice 3.1 POLISH — NUMBERS (all PROPOSED by Newmann; Splaze tweaks any of them)

Every number lives at the top of `src/slice-game.js` (`NUMBERS`, `KINDS`, `STRIKES`, `PICKS`). Change one, then `node tools/build.mjs` and
`node tools/check.mjs`. The board, creatures, HP, damage, gems, levels, the shadow and the stakes cap are **unchanged from slice 3**:
Butcher 6 HP, Sausage Link 6 HP, 4 blind mice 2 HP (bite 2), lash 1, coil 2, Cleave 2, Skewer 1, gems 2 a mouse / 4 the sausage, levels at 4/9/15 XP,
the shadow starts 6 back (touch -2 HP, back to 3), Hold the Knife cap +2. The juice and look are visual only and have no numbers that touch the rules.

## Card changes, slice 3 → 3.1 (ids kept, so the checker bot and the tests still know them)
| id | Slice 3 | Slice 3.1 |
|---|---|---|
| steady | Steady: +2 breath; shadow 1 closer | **Count to Three**: same numbers |
| reckless | Reckless: next strike +1; 1 HP; locks Cautious | **Red Apron**: same numbers; locks Small Steps (thread "Red streak") |
| cautious | Cautious: next hit -1; 1 breath | **Small Steps**: next hit -1; 1 breath **and next kill drops 1 fewer gem** (thread "Thin pickings") |
| pray | Pray: shadow back 2; **2 breath** | **Say Its Name**: shadow back 2; **1 breath and its next step is a double** (thread "It remembers") |
| bare-teeth | Bare your teeth: next strike +2; **2 HP** | **Show the Cleaver**: next strike +2; **1 HP and the shadow 1 closer** |
| take-gems | Take the gems | **Pocket the Teeth**: same |
| scrap | Take a scrap: +1 HP, +1 breath; no gems | **Square the Ledger**: the kill's gems **pay debt ×2** (or go to the purse if no debt); **no XP** |
| leave-it / eat-raw / hang-it | Leave it / Eat it raw / Hang it on a hook | **Leave It for Him / Eat It Raw / Hang It on the Rail**: same numbers |
| whetstone / salve / deep-breath / tenderizer / lean-in | Whetstone / Salve / Deep Breath / Tenderizer / Lean In | **Whetstone / Lard and Lavender / Cold Lungs / Tenderizer / Second Wind**: same numbers |
| thick-apron | Thick Apron: max HP +2, heal 2; max breath -1 | **Borrowed Edge**: strikes +2 for the fight; **4 gems ON CREDIT** (worth 3 → 5) |
| smelling-salts | Smelling Salts: refill, max breath +1 | same **+ the shadow back 1** |
| twine / lantern / bone-saw / cleaver-oil | | same numbers, new flavor |
| salt-pouch | Salt Pouch: heal 2; price 1 | **Sign the Ledger**: **+3 gems now; owe 5** (price 0; worth 1) |
| push-on / hold-breath / panic / call-out | Push on / Hold your breath / Panic / Call out to it | **Push On / Hold It In / Panic / Call Out to It**: same numbers |
| bite-tongue | Bite your tongue: +3 breath; 2 HP | **Borrow a Breath**: +3 breath; **2 gems ON CREDIT** |
| run / hide / feed / face / bargain | Run / Hide / Feed it / Turn and face it / Bargain | **Run / Under the Block / Feed It / Turn and Face It / Make a Bargain**: same numbers |
| hold-knife | Hold the knife | **Hold the Knife**: same rule (stakes +1, one more card, shadow 1 closer, cap 2) |

New threads: **Thin pickings** (from Small Steps) and **It remembers** (from Say Its Name), shown in the threads list and the M web next to the shadow,
on credit, Red streak and the held knife. The loot price line on a card now reads "Price N gems." or "Price N: ON CREDIT."

## Every card (3.1)

**How do you face it? (freeze; Steel yourself every 6th frozen turn)**
| Card (id) | Flavor | Gain / cost at stake 0 (a held pick adds its stake to the numbers) | Tag | Worth |
|---|---|---|---|---|
| **Count to Three** (steady) | *One for the knife, two for the floor, three for the thing behind the door.* | +2 breath. Cost: it counts with you. The shadow steps 1 closer. | shadow | 2 |
| **Red Apron** (reckless) | *Wipe your hands on it, love. It's red already.* | Next strike +1. Cost: 1 HP, and Small Steps is locked at your next stance. | streak | 3 |
| **Small Steps** (cautious) | *Mind the cracks, or the cracks will mind you.* | The next hit on you is 1 less. Cost: 1 breath, and your next kill drops 1 fewer gem. | next kill | 3 |
| **Say Its Name** (pray) | *Say it soft and it won't come. Say it wrong and it will.* | The shadow backs off 2. Cost: 1 breath, and it remembers: its next step is a double. | shadow | 2 |
| **Show the Cleaver** (bare-teeth) | *Let them see the edge. Let it see you.* | Next strike +2. Cost: 1 HP, and the shadow saw the steel: 1 closer. | shadow | 4 |

**It drops gems (each kill)**
| Card (id) | Flavor | Gain / cost at stake 0 (a held pick adds its stake to the numbers) | Tag | Worth |
|---|---|---|---|---|
| **Pocket the Teeth** (take-gems) | *Little white gems, still warm.* | +2 gems (XP). Cost: the shadow smells your pocket: 1 closer. | shadow | 3 |
| **Square the Ledger** (scrap) | *The ledger likes it sweet, and it likes it now.* | +2 gems to spend. Cost: no XP from this kill. | credit | 2 |
| **Leave It for Him** (leave-it) | *Leave a crumb for the one who follows.* | The shadow stops to feed: back 2. Cost: the gems are his, not yours. | shadow | 2 |
| **Eat It Raw** (eat-raw) | *Waste not, want not. Chew.* | +2 HP. Cost: no gems, and the shadow likes how you eat: 2 closer. | shadow | 3 |
| **Hang It on the Rail** (hang-it) | *One for the rail, for luck. The rail keeps count.* | Max HP +1 and heal 1. Cost: no gems, and 1 breath to lift it. |  | 3 |

**Level up (XP 4 / 9 / 15)**
| Card (id) | Flavor | Gain / cost at stake 0 (a held pick adds its stake to the numbers) | Tag | Worth |
|---|---|---|---|---|
| **Whetstone** (whetstone) | *Kiss the stone until it sings. Something hears the song.* | Strikes +1 for the fight. Cost: the shadow follows the singing: 1 closer. | shadow | 4 |
| **Lard and Lavender** (salve) | *Rub it in. Hush now. Hush.* | Heal 3. Cost: max breath -1 (it sits heavy on the chest). |  | 3 |
| **Cold Lungs** (deep-breath) | *Breathe the locker in. It breathes you back.* | Max breath +2 and refill. Cost: max HP -1. |  | 3 |
| **Borrowed Edge** (thick-apron) | *Sharp now, pay later. Later always comes.* | Strikes +2 for the fight. Cost: 4 gems ON CREDIT (the best cards lock until paid). | credit | 5 |
| **Tenderizer** (tenderizer) | *Pound it soft, pound it sweet.* | Every kill drops +1 gem. Cost: the pounding carries: the shadow 1 closer. | shadow | 3 |
| **Second Wind** (lean-in) | *Every swing a breath, every breath a swing.* | Each strike gives +1 breath. Cost: 1 HP now. |  | 3 |

**Loot (LOOT tile; price in gems, else ON CREDIT)**
| Card (id) | Flavor | Gain / cost at stake 0 (a held pick adds its stake to the numbers) | Tag | Worth | Price |
|---|---|---|---|---|---|
| **Cleaver Oil** (cleaver-oil) | *Slick as a lie, and twice as quick.* | Next 3 strikes +1. | credit | 3 | 3 |
| **Smelling Salts** (smelling-salts) | *Up you get. The night isn't done with you.* | Refill breath, max breath +1. The shadow hates it: back 1. | credit | 2 | 2 |
| **Butcher's Twine** (twine) | *Tie their tails, tie their tales.* | Mouse bites -1 this fight (never below 1). | credit | 3 | 3 |
| **Hooded Lantern** (lantern) | *Light a little. See a little more than you wanted.* | The shadow backs off 3. | credit | 3 | 2 |
| **Bone Saw** (bone-saw) | *It doesn't cut. It argues, and it always wins.* | Strikes +1 for the fight. | credit | 5 | 5 |
| **Sign the Ledger** (salt-pouch) | *Write your name. Never mind the ink.* | +3 gems now. Cost: you owe 5 ON CREDIT (the best cards lock). | credit | 1 | 0 |

**Out of breath**
| Card (id) | Flavor | Gain / cost at stake 0 (a held pick adds its stake to the numbers) | Tag | Worth |
|---|---|---|---|---|
| **Push On** (push-on) | *Legs of lead, heart of string. Keep moving.* | +2 breath. Cost: 1 HP. |  | 3 |
| **Hold It In** (hold-breath) | *Quiet as a mouse. Quieter. It's listening.* | +2 breath. Cost: you went still, and it came 1 closer. | shadow | 2 |
| **Panic** (panic) | *Round and round the butcher's block.* | +3 breath. Cost: one of these at random: 1 HP, the shadow 2 closer, or 2 gems. | dice | 2 |
| **Borrow a Breath** (bite-tongue) | *The locker lends. The locker always collects.* | +3 breath. Cost: 2 gems ON CREDIT (the best cards lock). | credit | 3 |
| **Call Out to It** (call-out) | *"Hello? Is someone there?" Someone is.* | +3 breath. Cost: it heard you. The shadow steps 2 closer. | shadow | 3 |

**Something is behind you (the shadow at 1 step)**
| Card (id) | Flavor | Gain / cost at stake 0 (a held pick adds its stake to the numbers) | Tag | Worth |
|---|---|---|---|---|
| **Run** (run) | *Run, run, as fast as you can.* | It falls back 2. Cost: 2 breath (HP if you have none). |  | 3 |
| **Under the Block** (hide) | *Knees to chin. Don't breathe. Don't blink.* | It falls back 2. Cost: cramped. Your next strike hits 1 less. | next strike | 2 |
| **Feed It** (feed) | *Good dog. Good, good dog.* | It falls back 3. Cost: 3 gems. | credit | 3 |
| **Turn and Face It** (face) | *It has your face. It's wearing it better.* | It goes back to the far end. Cost: 2 HP. |  | 4 |
| **Make a Bargain** (bargain) | *It doesn't want gems. It takes them anyway.* | It falls back 4. Cost: all your gems and 1 max HP. |  | 3 |

**Any pick (while stakes < 2)**
| Card (id) | Flavor | Gain / cost at stake 0 (a held pick adds its stake to the numbers) | Tag | Worth |
|---|---|---|---|---|
| **Hold the Knife** (hold-knife) | *Not yet. Not yet. Not...* | Back next turn: every number +1, one more card. Cost: the shadow 1 closer. | held | 0 |

## What these numbers do today (Turn Checker Bot v1, seeds 1-3; placeholders only)
- pro: won 3/3 in 12, 10, 9 turns; 6, 5, 5 HP left (same as slice 3: the frozen bot takes the first card or salve/whetstone/deep-breath).
- rookie: won 2/3 (13, 24, 17 turns; 4, 0, 3 HP left). Slice 3 had 3/3. The card rewrite is the only rule change, so it caused the seed-2 loss (not traced further).
- idle: lost 3/3. 0 rule breaks, 0 re-sim mismatches of 129 turns. Replay hash 97fabc9c.
- Decisions in a typical pro fight: about 23 (about 10 moves + 6-7 picks + 6-7 strike cards), as in slice 3.
