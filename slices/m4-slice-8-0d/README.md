# Overthink Survivors — M4 slice 8.0d: Act 4, the lighter option (SplazeMath ADDENDUM C, Splaze's pick) (PROPOSED, not DONE)

Slice 8.0d = 8.0c + the last fix. 8.0, 8.0b and 8.0c are unchanged and stay live.
- **Turn Back at the Fat Pig, Simple Simon and the Reckoning:** a killing blow with nothing else open offers locked Take It, **TURN BACK** (the run ends, gently, no restart) and Go Down Swinging. **Fall Back** (once a run, back at the Hearth at 5 HP, still owing) stays at the Toll Keeper, the Bell-Ringers and the Grand Old Duke.
- **Door heal:** 1 HP at each door in Act 4 (was 2). A Hearth still refills in full.
- **Debt:** the market's "+20% once" really is once now (it was once a room).
- **Maker:** Remote View in the Reckoning costs 1 light.
- **Light control read (fresh Act 4, seeds 1-100 x 3 heroes):** 8.0 = 16 / 15 / 25% (18.7%), 8.0b = 55.0%, 8.0c = 18 / 22 / 31% (23.7%), **8.0d = 12 / 19 / 24% (18.3%)**, inside the 8-20% band. See GAPS.md for the numbers and flags (Remote View is never offered to the control).

# Overthink Survivors — M4 slice 8.0c: Act 4 fix (SplazeMath ADDENDUM B, Splaze's yes) (PROPOSED, not DONE)

Slice 8.0c = 8.0b + the fix Splaze approved. 8.0 and 8.0b are unchanged and stay live.
- **THE LAST RESORT is gone.** A killing blow with nothing else open now shows locked Take It + **FALL BACK TO THE HEARTH** + **GO DOWN SWINGING**. Death is only ever your choice.
- **Fall Back:** once a run (cap 1), Act 4 starts over at the Hearth at **5 HP**, still owing the debt and the curses you owe (the debt is not grown again or doubled). After the one fall the run ends gently (TURNED AWAY AT THE GATE).
- **At the Reckoning itself** the Fall Back slot is **TURN BACK**: the run ends, gently, no restart (SplazeMath's fallback because the first re-check read 30.0%).
- **Credit** opens at the Reckoning only (as in 8.0); not at the minibosses.
- A Fall Back no longer re-takes the ledger's inherited threads.
- **Light control read (fresh Act 4, seeds 1-100 x 3 heroes):** 8.0 = 16 / 15 / 25% (18.7%), 8.0b = 49 / 60 / 56% (55.0%), 8.0c = 18 / 22 / 31% (**23.7%**, still over the 8-20% band; 30.0% before Turn Back). See GAPS.md for the screens by boss, the HP answer (+2 HP at every door) and the flags.

# Overthink Survivors — M4 slice 8.0b: Act 4 patch (SplazeMath ADDENDUM A flags + Splaze's t505u last resort) (PROPOSED, not DONE)

Slice 8.0b = 8.0 + a small patch. 8.0 is unchanged and stays live.
- **Lethal lock at every Act 4 boss (A7):** at the 5 minibosses too, a blow that would finish you LOCKS "Take It".
- **The last-resort screen (Splaze t505u, the documented single exception):** when a lethal blow finds nothing else open (no gems, no credit, no ground), you see locked Take It + **THE LAST RESORT** (the Shadow takes the blow's worth in steps: 2 steps per blow point, the same price as Give Ground; if it catches you, the usual "caught" pick follows, never below 1 HP: survivable but it hurts) + **GO DOWN SWINGING** (you choose to fall: THE FALL ending, with its own line "You went down swinging. ..."). Death there is always a choice; there is no forced death screen. Explained the first time it appears.
- **FALL BACK TO THE HEARTH (Newmann's call under Splaze's grant of agency; the last resort costs more on repeats):** the first lethal blow of a fight shows THE LAST RESORT beside GO DOWN SWINGING. Any later lethal blow in the same fight (nothing else open) shows **FALL BACK TO THE HEARTH** beside GO DOWN SWINGING; Take It stays locked. Falling back is survivable (no HP lost): Act 4 restarts at Room 16 from the Hearth checkpoint, keeping the Nag's state, the explain flags and the world save. At most 2 falls a run (GUESSED); at the cap the card reads "No falls left" and the run ends as a gentle loss, TURNED AWAY AT THE GATE (not a death, not in the ending ledger). Explained the first time; short card text, icon rows.
- **Credit gate (A6):** "Owe on Credit" opens on a lethal Act 4 blow only while the debt already owed is under 5 gems. The amount owed (ceil(1.5 x blow), 9 for a blow of 6) is never capped.
- **Ring It Back (N13 bug):** passing a line removes the full +2 boss HP it added, and gives no Answer.
- **Stale texts fixed:** rk-pay / rk-blood / rk-answer now say the Reckoning loses 1 HP (from data); the Duke explain says 2 gems or 1 HP; the Mirror phase says it lies 1 time in 3; credit says "grows once, +20%" in the market (blow-credit, debt thread, Pieman's Row explain); the Reckoning explain says 32 at most; the plank and Keeper toll explains say the Slate.
- **Light control read (fresh Act 4, seeds 1-100 x 3 heroes):** 8.0 = 16 / 15 / 25% (18.7%). 8.0b = 49 / 60 / 56% (55.0%; before the Fall Back fix it was 63 / 71 / 68% = 67.3%). The target is 8-20%, so the Act 4 minibosses and the Reckoning are now far too easy for the first-card player. See GAPS.md. Cause split (extra light reads): Ring It Back alone changes nothing (18.7%); the all-boss lethal lock alone gives 23.7%; the survivable, repeatable last resort takes it to 67.3%. A1-A5 unchanged; for Splaze / SplazeMath to decide.

# Overthink Survivors — M4 slice 8.0: Act 4, THE MARKET SQUARE and THE RECKONING (PROPOSED, not DONE)

Slice 8.0 = 7.0c + Act 4 (Rooms 16-20) and the game's ending. Design: `01-design/SLICE-8-0-ACT4-DESIGN.md` (section H); numbers: SplazeMath's `01-design/SLICE-8-0-ACT4-NUMBERS.md` (N1-N19 adopted as data) plus Newmann's GUESSED retune (NUMBERS.md).
- **The Market Square (Rooms 16-20):** your side of the market, the stall row (pay, credit, walk), the plank bridge (the Slate), the bell (ring a line onto another hero), the receipt pavement; the Butcher's stall, the Baker's tarts, the Maker's lamp; THE BUSKER (the Nag busks with a hat; its price grows with the band). Every screen explains itself the first time.
- **5 minibosses:** the Pig (haggle / steal / walk), Simple Simon (pay / credit), the Toll Keeper, the Bell-Ringers, the Grand Old Duke.
- **THE RECKONING (Room 20 final):** a clipboard of every line you left open (debts, loans, Nags, lies, grudges, thefts, seeds, lines other heroes left you). 4 phases (yours, the others', the bells, the Mirror). Pay, bleed, carry, answer, ring it back, merge (Baker), buy out (Butcher), the remote line and lantern (Maker), Sir Nibbles chews one. Then THE LAST QUESTION.
- **5 endings + 2 stamps:** THE FALL (death ends the run; materials carry over), CAUGHT IN THE GLASS, TOO MUCH ON PURPOSE, PAID IN FULL, THE HONEST DEBT; stamps THE COLD DAWN and THE MOUSE'S VERDICT. The world save gets a `reckoning` field (old saves load); rung lines go to the receiving hero's ledger.
- **One card table:** every Act 4 number is data in `src/cards-act4.js` (64 cards + ACT4N).
- **Light balance read (fresh Act 4):** control (pro, first card) 18.7% over seeds 1-100 x 3 heroes (T6 8-20%), hero spread 10 points; cautious 34.4% seeds 1-60 (T7 30-45%), spread 11.7. Table 30 calibration seeds (UNSTABLE warning stands: lean on control).
- **Gaps:** see GAPS.md (rooms 16-20 reuse Act 3 floor art and songs; no card-hold tolls; 11 Act 4 cards read dominant in the light pick-rate report; the Maker reaches the Reckoning more often).

# Overthink Survivors — M3 slice 7.0c: Act 3 repricing + a tougher Act 3 for skilled play (PROPOSED, not DONE)

Slice 7.0c = slice 7.0b with the fake choices the Smart Test Bot flagged repriced, and Act 3 made harder for skilled players. The measuring stick is the Smart Test Bot (`/workspace/newmann/tools/smartbot`, adapter `adapters/overthink-survivors/m3-slice-7-0c.json`).
- **Two new Act 3 rules, both explained the first time (`wax.js` EXPLAIN70):** THE HUNGRY SHADOW (in the Wax Workshop the Shadow doesn't stop when it catches you: steps past you carry on, up to 4 catches from one push) and A FULL DIAL SPILLS (a dread PRICE on a card, Confess / Count With It / Take the Nail, that the dial can't hold steps the Shadow closer instead: every 0.2 over the top = 1 step). The boss cards show how many catches a push means.
- **Repriced cards (old -> new):** Lick Your Wounds heals 3 (was 2); Cut One 1 gem (was 1 gem + Shadow 1); Let It Strike: Gem 1 gem (was + Shadow 1); Let It Strike: Ground Shadow 1 (was 2); Hide Shadow 1 (was 2); Bribe the Lamp 1 gem (was + Shadow 1); the Maker's Seal 2 light (was 1), Snuff Shadow 1 (was 2); Drop the Gems to Climb 3 gems (was 4); Whetstone Chip 3 strikes (was 2); Pay in Blood 3 per HP (was 2). Walk-away sides now pay: Leave the Hook +2 gems, Tell It Otherwise +2 gems, Leave the Vat +1 gem (all paid nothing).
- **Tougher Act 3:** the Snuffer and Wee Willie Winkie hit for 4 (was 3); the Maker has 5 HP (was 4); Low Oven's first 2 kills drop 2 gems less (was 1).
- **Honest result:** with the calibration of record (t100 table) the fresh Act 3 cautious player wins 50.0 / 53.3 / 70.3% (Butcher / Baker / Maker, seeds 1-300; target 45-55): Butcher and Baker are inside, the Maker is not. The first-card control wins 10.7 / 18.0 / 14.7% (target 15-35): Butcher and Maker are just under the 15% floor. The Maker is not behind the Butcher. See `GAPS.md` (7.0c) and `NUMBERS.md` (7.0c).

# Overthink Survivors — M3 slice 7.0b: the Maker tuning + Act 3 card prices (PROPOSED, not DONE)

Slice 7.0b = slice 7.0 with SplazeMath's numbers (`01-design/SLICE-7-0-MAKER-NUMBERS.md`) and Newmann's calls on his open questions. Nothing new to look at; a lot new to feel.
- **The Candlestick Maker can beat the Snuffer now.** His candle is taller (light 6) and burns slower (every 4 frozen turns). The Snuffer's "Give Up Your Range" reads his relit candle, so he gets the same 4 range picks as the others. Fresh Act 3 pro bot: 28.7% (was 0.7%).
- **Act 3 boss cards repriced:** the Dipper feints 1 time in 10 if you don't dip (so Dip buys something); the Hour Candle's "Let It Strike: Gem", Winkie's Bribe and the Wickweaver's Cut One are 1 gem + the Shadow 1 closer; Let the Knot Stand lasts 2 rounds; Give Up Your Sight is 1 blind round. Every changed card says so on its face; the boss explain lines say it the first time.
- **The Slate:** paying a blow in gems is exactly 1.5 gems a point. The odd half gem goes on your slate; two halves make a gem. It explains itself ("NEW: the Slate") the first time.
- **Remote View is free:** a gift to the other hero's next run ("NEW: Remote View is a gift").
- **Dread is priced at 5 gems a point** (was 4) in the chain maker and the price tests; the Clock Stair nail (+0.6) and the Gallery walk (+0.3) were retuned to stay even.
- Tools: `tools/runwin-70b.mjs` (fresh-act win rates per hero), `tools/boss-price-70b.mjs` (independent per-use boss card prices), `tools/shoot-70b.sh` (`shots-70b/`).
- Numbers and win rates: `NUMBERS.md` (7.0b). Open items: `GAPS.md` (7.0b).

## Shots (`shots-70b/`, `tools/shoot-70b.sh`; SHOT SET-UPS as in 7.0: `#shot=boss` + `#empty`, then Face It)
- `turn-1280x720` (the Hour Candle's 4 cards, the Baker), `boss-dipper-feint`, `boss-winkie-bribe`, `boss-snuffer-maker-range` (1920x1080: the Maker at light 6/6, range open), `room15-snuffing-gallery-maker`, `title-three-heroes`.

---

# Overthink Survivors — M3 slice 7.0: Act 3, the Wax Workshop + the Candlestick Maker (PROPOSED, not DONE)

Slice 7.0 = slice 6.0 plus **Act 3** of the 20-room plan (`01-design/MASTER-PLAN-20-ROOMS.md`): five Wax Workshop rooms after the second Hearth, the third playable hero (**the Candlestick Maker**, unlocked by the reveal in Room 11), **light** as a board system, a 12-slot pouch with the Act 3 materials, and the chain maker's Wax parts. Everything is PROPOSED; every number is GUESSED unless it names SplazeMath (`NUMBERS.md`).

## The Wax Workshop (Rooms 11-15). Each room is painted, has its own gimmick and its own 4-layer song (`music/r11..r15-*.mp3`)
| Room | Gimmick (explains itself the first time, with fanfare) | Song | Miniboss |
|---|---|---|---|
| 11 The Dipping Room | **Dip a taper** every wave: THICK (+2 light for 6 turns, then it gutters back), THIN (-1 light, but it never burns down this wave; +2 gems from the wax you saved), or no dip | Jack Be Nimble, 175 bpm | **The Dipper**: before each read, dip (the tell is plain, its blow +1), let it drip (a wax seal: your next wrong read is halved; it heals 1) or stand clear |
| 12 The Wick Loft | **Wicks**: your live threads hang as wicks. Light one (1 light/breath: see where it leads, +1 focus), trim it (2 gems: it ends now, settled), or let it burn | Threadbare Light, 180 | **The Wickweaver**: rounds 2/4/6 it ties a knot: untie (1 light/breath), cut one (2 gems), or let it stand (its blows +1) |
| 13 The Mould Room | **Moulds**: pour wax (1 light/breath: seal the tile toward the nearest creature, a wall for 4 turns, never cutting the room in two), pour a face (2 gems: its likeness cracks, 1 damage), or let it set (the faces watch: the Shadow 1 closer) | Cast in Wax, 189 | **The Wax Likeness**: it copies you: the right answer is never the one you picked most this fight |
| 14 The Clock Stair | **The hour candle** drops a nail every 4 turns: take it (+1 gem, an Hour nail, +0.75 dread), buy back the hour (1 light/breath), or let it strike (the Shadow 2 closer); Sir Nibbles can run up the clock | Hickory Dickory Dread, 196 | **The Hour Candle**: every round it strikes: buy it back, pay 2 gems or the Shadow 2 closer, or count with it (+0.3 dread, an honest tell) |
| 15 The Snuffing Gallery | **One candle for the whole room** (2 blocks): snuff it (creatures lose you 2 turns, the Shadow 3 closer), shield it (1 light/breath), or walk in the light (+0.4 dread) | Here Comes a Candle, 200 | **Wee Willie Winkie** (hide, confess or bribe the lamp; 1 tell in 3 is a feint), then the final: **The Snuffer** |

**The Snuffer** (18 HP + 2 per live bad thread): every round it lowers over one of your lights and **you choose which goes out**: your **range** (max light/breath -1 for the run, never under 2), your **sight** (its tells hidden 2 rounds), **the web** (no web view for the run), or **the Hearth candle** (once: the next Hearth is colder, +0.5 to the next act's dread floor).

Dread: the Hearth eases the dial to **3** for Room 11 (4 on the cold road), then it climbs to the Snuffer (floors 3 / 4.5 / 6 / 7.5 / 8.5). XP x2.6 in Act 3. The creatures wear workshop names (the Melted Taper, Wax Moths, Clock Mice).

## The Candlestick Maker
- **The unlock and the reveal**: the first time any hero walks into Room 11 the room goes dark except a row of candles leading to a stooped figure at the vats. He turns: *"Who did you think kept the lights on?"* (the little candles in the back of every Act 1-2 room were his). Three cards: **It Was You** (+1 HP; he joins you), **Why Didn't You Say?** (+1 focus; he joins you), **Blow It Out** (a real choice: he stays locked for this run and the next Hearth is colder; he forgives you at the next Hearth or the next run start, and is unlocked then).
- **As a hero (4 HP)**: his **light is his range and his sight** (the meter reads LIGHT, max 4); every 3 frozen turns it burns down 1 (never under 2), relit at every door. The Unlit cannot step into his glow (while his light is 3+ it waits 2 steps away).
- **His candle decisions** every wave: **Snuff** (go dark 2 turns: creatures lose you; the Unlit steps 2 closer; then relight), **Seal** (1 light: a wax wall on the tile toward the nearest creature for 4 turns), **Cut a Thread** (2 light and max light -1 this room: your newest bad thread ends, settled), **Remote View** (1 focus or 2 gems + half its stake: settle a thread ANOTHER hero left in the world ledger), or keep it burning (free). Cut and Remote View take turns.
- **The web, FORWARD** (M): only the Maker sees when each thread comes back (a timeline under the cards), who left the world's threads, and the other heroes' last runs (remote views).
- **His Shadow is the Unlit.** His strikes are Brass Snuffer and Hot Wax. He is playable in hero select by the Hearth (never a tub) and at the Hearth switch, once unlocked.

## Light (a board system, Toolman proposal P7 in `TOOLS.md`, built as game glue)
In Act 3 (and for the Maker anywhere) everything past your light's radius is dark: a creature outside it shows a grey "?" and its plan and telegraph tiles are hidden. The Butcher and the Baker carry a lamp (3 blocks; the gallery 2; snuffed 1); the Maker's radius is his light. Display only: the rules, the Turn Checker and the bots read the true plans.

## The Hearth, the heroes, the pouch
- **The second Hearth** (after the Muffin Man) is now a walk-on Hearth: walk on into Room 11 (one toll), pass it to any unlocked hero (the Butcher's poker, the Baker's rolling pin, the Maker's candle), or rest. **The third Hearth** (after the Snuffer) is the end of the run, with an honest Act 4 card (not built yet) and a colder fire if the Snuffer took the Hearth candle or you blew his out.
- **The title** shows three heroes by the Hearth once the Maker is unlocked; Down walks back into Act 2 or Act 3 from your saved place.
- **Materials**: the pouch has **12 slots**; the 8 Wax materials are twins of the Act 1 ones (Wax seal/Salt, Hour nail/Knuckle, Beeswax/Tooth, Soot/Ash, Spent wick/Marrow, Tallow drip/Fat, Snuffer cap/Lint, Moth dust/Rust), each with a carved seat; the Baker can combine any earlier-act material with an Act 3 one. The chain maker's **Wax parts are on** (the Wax Likeness, the Hour Candle, the Melted Taper; light and wick wants), fairness section F PASS.

## Shots (`shots-70/`, made by `tools/shoot-70.sh`)
SHOT SET-UPS (labelled): Act 3 rooms start from the saved place (`freshActCarry`: level 24 + the Hearth's kit); `#hero=maker` / `#makerOn` mark the Maker unlocked; screens forced by `#force=`, bosses by `#boss=` + `#empty`; the Hearths after a faked act win (`#hearthroom=10|15`).
- `reveal-room11`, `reveal-blow-it-out`; `room11-dipping-room-butcher`, `room12-wick-loft-maker`, `room13-mould-room-baker`, `room14-clock-stair-maker`, `room15-snuffing-gallery-butcher` (1920x1080)
- `maker-web-forward`; `boss-dipper`, `boss-wickweaver-maker`, `boss-likeness`, `boss-hour-candle`, `boss-winkie`, `boss-snuffer` (1920x1080)
- `title-three-heroes`, `hearth-act2-walk-on`, `hearth-wax-open` (the switch to the Maker at the Act 2 Hearth), `hearth-act3-done` (the Maker at the end of Act 3, the Hearth colder)
- All 1280x720 unless marked.

## Checks
`verify.sh` adds `tests/wax70.mjs` (every Wax screen forced: opens, explains itself, every card takeable, never below 1 HP, the priced screens within 1.2x by an independent price list; Blow It Out is a real choice; Snuff / Seal), `tools/bot-sanity-70.mjs` (9 cases x pro / rookie / idle x seeds 1-3: 0 crashes, 0 soft-locks, 0 reveal mismatches), `tests/world70-cdp.mjs` (the world save across 3 heroes in Chrome), the chain fairness section F (Act 3), and the room / song / slot counts at 15 / 60 / 12.

---

# Overthink Survivors — M2 slice 6.0: Act 2, the Bakery + the Baker (PROPOSED, not DONE)

Slice 6.0 = slice 5.5 plus **Act 2** of the 20-room plan (`01-design/MASTER-PLAN-20-ROOMS.md`): five Bakery rooms after the Hearth, a second playable hero (**the Baker**), hero select by the Hearth, a real hero switch, a 9-slot pouch and the chain maker's Bakery parts. The Candlestick Maker stays locked (Act 3 is not built: an honest "the Wax Workshop is still being poured" card waits after the Muffin Man). No bathing anywhere.

## The Bakery (Rooms 6-10). Each room is painted, has its own gimmick and its own 4-layer song (`music/r6..r10-*.mp3`)
| Room | Gimmick (explains itself the first time) | Song | Miniboss |
|---|---|---|---|
| 6 The Flour Loft | **Flour footprints**: the crumb mice follow your floury prints. Sweep them (1 breath/oven tick), lay a false trail (1 gem) or walk on | Pat-a-Cake Polka, 175 bpm | **The Sifter**: on rounds 2/4/6 something falls through the mesh (pay gems, let the Shadow close in, or shake harder) |
| 7 The Proofing Room | **Rising dough**: pale tiles rise a notch a turn and become walls (never cutting the room in two). Punch it down, knead them all (2 gems) or let it rise | Rise and Fall, 180 | **The Proofer**: every round you don't punch it, its blow and its spoils grow |
| 8 Oven Row | **The ovens**: every wave (6 turns) you set the oven again, whoever you are (Low / Hot / Roaring) | Hot Cross Run, 189 | **The Peel**: lean in (both hit x2), lean out (both halved) or stay |
| 9 The Larder of Sixpence | **Pies**: every loot tile is a pie. Cut it (a bird sings: loot + gems; or it pecks and you pick the cost: 1 HP, a gem, or the Shadow closer), carry it out whole, or feed it to the Shadow | Four and Twenty, 192 | **The Blackbird Pie**: half its tells hide under the crust (peek for a gem) |
| 10 The Cooling Racks | **Burnt tiles**: the racks run hot (max breath/oven -1); every 4 turns a burnt tile hardens into a wall unless you scrape it or eat the crust | Drury Lane Dirge, 200 | **The Gingerbread Runner** (chase, throw crumbs or let him go), then the final: **The Muffin Man** ("Do you know the Muffin Man?" Every round a question about YOUR run: tell the truth (+dread, honest tell), lie (free, his tell lies half the time) or ask him back) |

Dread: the Hearth eases the dial to **1.5** for Room 6 (2.5 on the cold road), then it climbs to the Muffin Man (floors 1.5 / 3 / 5 / 6.5 / 8.5). XP x1.6 in Act 2. The creatures wear Bakery names (crumb mice, blackbirds, the Sour Loaf).

## The Baker (5 HP)
- **The oven timer** instead of breath: at each door set the oven **Low** (+2 ticks, small drops), **Hot** (-1 tick, the next kill drops double) or **Roaring** (-3 ticks, a legendary pick now, burns the recipe).
- **Recipe order and the ripple map (Pat-a-cake)**: one card on each level / loot / kill pick is the next verse. Roll it, pat it, mark it with a B, put it in the oven: all four in order bake **the Whole Loaf** (+1 max HP, heal 2, +1 strike). The HUD shows the verse chips.
- **The Rhyme Corrects You**: skip a verse with progress at stake and the rhyme makes you choose: start over, sing it late (the Risen steps closer) or owe it (gems on credit).
- **Stations**: once a room she sets one down where she stands: a Proofing Bowl (heals nearby), a Cooling Rack (softens hits nearby) or a Bread Oven (gems at the door).
- **Her Shadow is the Risen**: dough that rises a notch every wave; at 2 it asks to be punched down or let rise.
- **Combining and a 4th seat**: at the Block she carves 4 seats (the Butcher 3) and can **combine** one Act 1 + one Act 2 material into one recipe seat (cross-act recipes: e.g. Salt + Starter). Her strikes are Roll Flat and Pinch.
- **The Butcher in the Bakery** is a fish out of water: his own lines at every Bakery door, the Risen knows his name.

## Heroes, the Hearth and the switch
- **Hero select by the Hearth** on the title (Left / Right): the Butcher and the Baker sit by the fire; the Candlestick Maker's stool has only its candle (locked).
- **Start at Act 1 or continue**: after an Act 1 win the title remembers your place by the fire. Press **Down / H** to walk into the Bakery with either hero: the first time is free, then it costs the toll of three (half the pouch / the cold road +1 dread floor / burn a seat).
- **At the Hearth** after the Overthinker: walk on, **switch** (the other hero takes over YOUR live threads and debt; the one who sits down remembers how you left them, and says so at the next Hearth and on the title), rest (end the run, go to the Block), or the locked Maker.
- **Materials**: the pouch has **9 slots**; the 8 Bakery materials are twins of the Act 1 ones (Starter/Salt, Cloth/Lint, Syrup/Fat, Splinter/Rust, Feather/Tooth, Sixpence/Knuckle, Crust/Ash, Flour/Marrow). The chain maker's Bakery parts are **on** (Four-and-Twenty Blackbirds, the Muffin Man, the Old Oven; crust and dough wants; the pie twist).
- New mechanics explain themselves the first time, with a big fanfare banner.

## Shots (`shots-60/`, made by `tools/shoot-60.sh`)
SHOT SET-UPS (labelled): Bakery rooms start from the saved place (`freshActCarry`: level 16 + the Hearth's kit), `#hero=baker` picks the Baker, screens are forced by the TEST OPTION `#force=`, bosses by `#boss=` + `#empty`, the Hearth after a faked Act 1 win.
- `title-hero-select`, `hearth-act1`, `hearth-switch-toll`, `hearth-bakery-open` (the switch: the Baker walks on, the Butcher stays and remembers)
- `room6-flour-loft-baker`, `room7-proofing-baker`, `room8-oven-row-butcher`, `room9-larder-baker`, `room10-cooling-racks-butcher` (1920x1080)
- `chain-oven-timer-baker`, `chain-station-baker`, `chain-pie`; `boss-sifter`, `boss-blackbird-pie`, `boss-muffin-man` (1920x1080); `block-baker`

## Checks
`verify.sh` adds `tests/bakery60.mjs` (every Bakery screen forced: opens, explains itself, every card takeable, HP prices lock at 1 HP, an independent EV table within 1.2x), `tools/bot-sanity-60.mjs` (both heroes, Act 1 -> Act 2, switch both ways, fresh Act 2 starts), the chain fairness section E (Act 2) and the world-cdp Hearth switch. See `TOOLS.md`, `NUMBERS.md` and `GAPS.md`.

---

# Overthink Survivors — M1 slice 5.5: The Chain Maker (PROPOSED, not DONE)

Slice 5.5 = slice 5.4 plus the master plan's chain maker (`01-design/MASTER-PLAN-20-ROOMS.md` section 9) and a crafting payoff you can feel. Act 1 only.

## The chain maker
A chain = **WHO** wants it x **WHAT** it wants x the **PRICE** x the **TWIST**, in a **FORM**. Only Act 1 parts are on (10 WHO, 8 WHAT, 11 PRICE, 12 TWIST, 6 FORM); later-act parts are tagged and off.
- **10,244 chain codes** are valid in at least one room (of 63,360 raw combinations); every other one is refused, never shown unfair.
- Each chain has 2-3 open cards; a bill has 3 (pay what it wants, pay another way, or the twist). Twists: Not Today (55% it comes back doubled), a lie to the Mirror, Wait (a countdown, turns not the clock), put it on the tab, a coin, the Loom, settle at the door (hidden or not), opposite day (Spoiled+: the first two names swap, the text stays honest), the Studio Audience votes, walk away (the Shadow follows), let it rot, ask it back later. Forms: cards, keep / swap, stay / switch, countdown, coin, Loom.
- **Follow-ups remember your answer** ("The Nag is back, and it's double. You said no."). Doubled, verse and rot comebacks are bad threads: they count toward the 3-bad-chain cap (inherited threads count too); past Room 5 they go to the world save and come back next run.
- **First time** a form shows, it explains itself (a NEW strip). **Fanfare by tier** (offers T2, bills T3, Loom / Not Today / comebacks T4). **Dread warps** the names and title ("THE LENDER IS HERE FOR A FEW GEMS.", "FEED IT GEMS"); the text and numbers never change. **Every card pays a material.** The **code name** (e.g. `NAG-GEMS-HP-DOUBLE/K`) is in the log and the bottom hint.
- **The hand-written chains stay the stars**: a generated chain only comes on a quiet turn with no chain waiting (about 10% of chain screens in bot runs).
- A crafted seat can settle a generated bill from its WHO (Tooth: the Nag, Ash: the Mirror, Salt: the Collector / Lender, Fat: the Hood), one charge.

## The crafting payoff
At the Block you carve up to **3 seats** a run (was 2). Each seat has **2 uses** (was 1) and is a **keepsake: +1 max HP** for the run (GUESSED). Over 30 starts a crafted run beats a fresh one by **+1.93** (5.4: +0.03).

## Shots (`shots-55/`, made by `tools/shoot-55.sh`)
Generated chains are forced with the TEST OPTION `#gen=CODE` on the first quiet turn (a labelled SHOT SET-UP carry):
- `gen-nag-double-keep-1280x720.png` (NAG-GEMS-HP-DOUBLE/K, Room 2), `gen-collector-loom-1280x720.png` (COLL-SLOT-XP-LOOM/L), `gen-lender-opposite-spoiled-1280x720.png` (LEND-GEMS-STEP-OPP at Spoiled, a locked card), `gen-mirror-countdown-1920x1080.png` (MIRR-TRUTH-CURSE-WAIT/W).
- `block-craft-55-1280x720.png`: the Block's craft screen (SHOT SET-UP death in Room 3).

## Checks
`verify.sh` adds `tools/chain-fairness.mjs`, `tests/gen55.mjs`, generated cards in the browser probe, and the multi-run bar (gain >= 1.0, pro full wins). See `TOOLS.md` and GAPS.

---

# Overthink Survivors — M1 slice 5.4: The Hearth, the World Save, Levels to 40 (PROPOSED, not DONE)

Slice 5.4 = slice 5.3b plus the master plan's next step (`01-design/MASTER-PLAN-20-ROOMS.md`): **the Hearth** after the Act 1 final boss, **the `world` save** (what one run leaves for the next), **the level curve to 40** with an act XP hook, and **2 cheap menu items** on SplazeMath's numbers. Act 1 only: Act 2 is not built, and the game says so. Everything here is PROPOSED; numbers SplazeMath did not set are GUESSED (`NUMBERS.md`).

## The Hearth (after the Overthinker)
The back room of the shop: a small fire in a ring of stones, three stools. **The Butcher** warms his hands; **the Baker** sits as a dark COMING SOON silhouette (a voice that smells of flour); the third stool is **empty with a lit candle** (the locked Candlestick Maker). No tub, no bathing: a fire and stools only. The painted backdrop is new (`art-source/raw/hearth-walls-raw.jpg`, the room-3 wall style); the people are drawn in code.
- **The heroes react to your run**: a lie told to the Mirror, Sir Nibbles asleep in his hat (or the mouse you lost or left at the door), threads you did not settle, threads you paid off, the kills on the apron; the candle burns low at high dread. Picking a toll gets its own line.
- **Continue to Act 2**: pay ONE toll, about the same weight each (GUESSED):
  - **Give up half the pouch** (rounded up, this run's haul counted; you choose which materials, one at a time),
  - **the cold road**: +1 dread floor for all of Act 2,
  - **burn a carved seat**: an unused seat from this run goes in the fire instead of back to the pouch.
- **Pass the Poker to the Baker** (the hero switch) is a LOCKED card that explains itself: when Act 2 exists, the incoming hero takes every live thread and the outgoing hero stays by the fire and remembers. Only the Butcher is playable.
- **Rest by the Fire**: no toll; the run ends with no Act 2 place.
- Continuing ends on an honest card: **"ACT 2: THE BAKERY IS STILL IN THE OVEN"**. Your place is saved (the hero, level min(your level, 16), the toll, the ledger, Sir Nibbles), then the Block, then a new Act 1 run.
- Each new thing explains itself the first time (a NEW strip + a fanfare).

## The world save (Save block key `world`, version 1)
One versioned save holds everything that carries between runs:
- **The pouch** (5.3a's materials + carved seats). A 5.3b `pouch` save is **migrated once** on load; the old key is left untouched and never written again.
- **The ledger: inherited threads.** Every run's end (a death or the Hearth) writes the bad threads still live: an unpaid **debt**, the Lender's **loan**, an unanswered **Nag**. The next run takes in **at most 3, one of each kind, the oldest first, at their ORIGINAL stake** (the debt's growth is undone), and they **count toward the 3 bad-thread cap**. Settle them and they are gone; a thread still unpaid **after 3 runs rots into a material** in the pouch (debt / loan: Ledger ash, Nag: a quiet tooth). The ledger keeps at most 9.
- **The ledger arrives on screen**: before Room 1, "THE LEDGER REMEMBERS" lists each thread (stake, who left it, when, when it rots) with a first-time explain line and a fanfare.
- **Companions**: Sir Nibbles on your shoulder at the end rides into the next run **at the same trust**; left waiting at the last door, he is back next run; walked off at trust 0, he sits one run out.
- **The Hearth checkpoint** (Act 2 place), the heroes' memory of each run, runs counted.
- **Export / import**: on the title press **E** to see a save code (`OSW1.` + data + a checksum; Copy button) and **I** to paste one in (it replaces this browser's world save; a damaged code is refused with a reason and nothing changes). Nothing leaves the browser.

## Levels toward 40
Levels 25-40 follow the master plan (753 ... 2274 XP; 1-24 unchanged), so a good player lands about level 16 after the Overthinker and a full 20-room run can reach 40. Kept: at least level 6 in Room 1, the level-5 LEVEL UP FOR LEVELING UP, at most one level a turn. **Act XP multiplier hook**: gem XP and decision XP x1 / x1.6 / x2.6 / x3.5 in Acts 1-4 (Act 1 = x1, no change; the others wait for their acts).

## Two menu items (SplazeMath's numbers)
| Item | Where | What you decide |
|---|---|---|
| F2 The Hood Chooses | a level / wave-break / loot pick while the Shadow is 2 or closer (once a room) | The hood nods at one card ("the Hood chooses this one"). Let it: the Shadow steps 1 back (2 at Dread) and +0.2 dread. Resist (any other card): 1 gem (on credit if the purse is empty), pays Shadow lint. At Dread it nods at the weakest card. EV 1.19x Storybook / 1.12x Dread. |
| K4 The Thaw | the Deep Freeze (Room 5), turn 2 | A freezer drawer: 3 gems, a fresh loot pick, 2 HP. Keep two, let one go; the one you let go leaves Marrow. 7 / 6 / 7 = 1.17x. |

## Shots (`shots-54/`, made by `tools/shoot-54.sh`)
- `hearth-1280x720.png`, `hearth-1920x1080.png`: the Hearth (SHOT SET-UP: a labelled Act 1 win with a debt left, Sir Nibbles kept, a lie told to the Mirror).
- `hearth-toll-1280x720.png`: the toll; `hearth-half-1280x720.png`: paying half the pouch; `hearth-act2-card-1280x720.png` / `-1920x1080.png`: the Act 2 card.
- `ledger-arrives-1280x720.png`: THE LEDGER REMEMBERS (SHOT SET-UP `#w54demo`: a debt + a Nag waiting, Sir Nibbles kept).
- `title-world-1280x720.png`: the title with the world save line and E / I.
- `f2-hood-chooses-1280x720.png`, `k4-thaw-1280x720.png`: the two items (forced by the TEST OPTIONS).

## Checks
`verify.sh` adds `tests/world54.mjs`, `tools/multi-run-world.mjs` (run 1 writes the world, run 2 inherits it), `tools/bot-sanity-54.mjs` and `tests/world-cdp.mjs` (the world save in Chrome). See GAPS for the results and the honest limits.

---

# Overthink Survivors — M1 slice 5.3b: The Menu Bundle (PROPOSED, not DONE)

Slice 5.3b = slice 5.3a plus: **the tub is gone** (Splaze t425u: "no bathing together in the game"), **8 items from the approved menu** on SplazeMath's numbers (`01-design/SLICE-5-3-NUMBERS.md`), **the boss stays visible on its turn**, and SplazeMath's fix to the Ask It In seat. Everything here is PROPOSED; the boss and seat numbers stay GUESSED.

## The title and the clears (no tub)
- The title shows **the Butcher by the Hearth**: a small fire, and beside it an empty stool with a lit candle (the locked Candlestick Maker).
- Room clear: "Snip, snap, one room wrapped. The door to Room N is cold to the touch." Run won: "Snip, snap, the locker's wrapped."
- Shots: `shots-53b/title-BEFORE-tub-1280x720.png` (5.3a) and `shots-53b/title-AFTER-hearth-1280x720.png` / `-1920x1080.png`.

## The 8 bundle items (each explains itself the first time, warps with dread, ties into other chains and pays a material)
| Item | Where | What you decide |
|---|---|---|
| W1 The Forecast | doors into Rooms 2-5 | Light Nip (+4 gems, bill 3), Hail Maybe (50%: +5 or a bill of 3), The Big Freeze (+7, bill 6 or a curse + 5 gems), Clear Skies (nothing). Every forecast nets +1. The bill comes due at turn 3: pay in gems, HP (never below 1), XP, or (Big Freeze) a curse. An unpaid bill counts toward the bad-chain cap. Coarse salt. |
| W2 Frost Breath | rooms with a forecast | Max breath -1 this room; a kill offers Pry It Loose: x1.5 gems for 1 breath. |
| C1 Sir Nibbles | a spared mouse's gift | Keep Him (once a run). Each room he tips (safe tile, a crumb, a squeak at the Shadow, or ignore him), then you feed him a gem or don't. At trust 3 he brings a door gift (+2 HP or +2 max breath). Quiet tooth. |
| C3 The Coat Hook | door into Room 2 | Take it or leave it. Hang one dealt card and it comes back at a later pick of the same kind; hang the Stack's pile (up to 8 gems) and it comes back at the next wave minus 40%. Hook rust. |
| C5 Goodbye at the Door | door into Room 5, with both companions | Only one fits through. The one left behind leaves a gift of 1 + 0.25 x trust; dread rises; a sad fanfare. |
| K1 The Shelf Offer | Rooms 1, 3, 5 | Take it now (4) or wait a tick (+0.6 each, a 5% / 5% / 10% spoil chance; a spoil plants a Nag). Room 1's is a storybook shelf: it never spoils and waits only once. Lucky knuckle. |
| P3 Pick Your Curse | every curse | A curse is now a pick: 3 of Cold Hands / Butterfingers / Heavy Pockets / Loud Boots (+ Keep It at Dread). Lifts at the next door. Never more than 3 live (a 4th bites for 1 HP instead, never below 1). |
| E4 Wager a Thread | at the Loom | Bet a live bad chain (a Nag, a debt, a loan, a curse) on the throw: a win settles it free, a loss brings it back x2. |

Room 1 uses the storybook versions only (Clear weather, the storybook shelf).

## The boss on its turn
While a boss pick is open, the cards shrink to the left two-thirds and the boss stands at the right in its own lit window with a speech bubble for its tell. Before: `shots-53b/boss-turn-BEFORE-5-3-fred.png`; after: `shots-53b/b53-boss-turn-1280x720.png`, `-room2-`, `-1920x1080`.

## SplazeMath's 5.3a fix (S6 Ask It In)
Your guest now **nods** at one card ("your guest nods here"). Following the nod is optional: follow it and the Shadow goes 1 back, ignore it and it comes 1 closer. At Dread it nods at the worst card.

## Checks
`verify.sh` adds `tests/bundle.mjs`, and the multi-run crafting check now uses 10 starting seeds (see GAPS). Light bot pass: `node b53-sanity.mjs 1,2,3 pro,rookie,idle detail`.

---

# Overthink Survivors — M1 slice 5.3a: Five Rooms, Bosses, the Pouch (PROPOSED, not DONE)

**Splaze's live playtest build** (t421u). No bot balance verdict is claimed for this slice; every boss and seat number is GUESSED (`NUMBERS.md`, `GAPS.md`).

Slice 5.3a = slice 5.2.1 plus Splaze's t416u / t418u asks: **five rooms**, a **miniboss after every room's clear**, a **final boss after Room 5's**, the **pouch and crafting between runs**, and SplazeMath's fixes.

## Rooms
| Room | Name | Song | Dread floor - ceiling |
|---|---|---|---|
| 1 | The Cold Room | Cold Room Cakewalk 168 bpm | 0 - 2.5 (Storybook) |
| 2 | The Hanging Hall | Hang Time 180 bpm | 2.5 - 5 |
| 3 | The Butcher's Block | The Block Bites Back 196 bpm | 4.5 - 7 |
| 4 | **The Smokehouse** (new painting) | **Smoke Signals** 189 bpm | 6.5 - 9 |
| 5 | **The Deep Freeze** (new painting, the darkest) | **The Deep Freeze** 200 bpm | 8.5 - 10 |
Each song has 4 dread layers (Storybook / Off / Spoiled / Dread) blended by the dial. The songs now ship **beside** the page in `music/` (fetched per room), so `index.html` is about 6 MB, not 21.5 MB.

## Bosses (decision fights)
After a room is cleared, its boss walks in. Every round it shows a **tell**; pick the answer that fits and you hit it, pick wrong and its blow lands, and **you choose how to take the blow**: Take It (HP; the card says if it finishes you), Give Ground (the Shadow steps closer), Pay It Off (1.5 gems a HP) or, where offered, on Credit. Face It or Slip Past (pay 6 + 2 x room gems: no fight, no material). Each boss explains itself the first time. A win pays its material and a spoils pick (T4 fanfare; the final's is T5).
| Boss | Room | Gimmick |
|---|---|---|
| Frostbite Fred, the Walk-in Door | 1 | Knock Politely: 2 gems and he skips the blow (you don't hit either) |
| Madame Chandelier | 2 | Feints from round 2; Look Twice (1 gem + the Shadow 1 closer) shows what the tell really means |
| The Auctioneer | 3 | Bidding rounds: Pass, Bid Gems (3: a right read hits twice), or Bid Your Shadow (2 steps closer: he skips his swing) |
| Lord Hamhock | 4 | Smoke hides his tell; Fan the Smoke (1 gem) to see it; misreads in the smoke wake the Nag |
| The Ledger Moth Queen | 5 | The Invoice counts down each round; at 0 the Final Invoice (a big blow); Pay Early (2 gems) resets it |
| **The Overthinker** (final) | after 5 | Your Shadow wearing your run: +2 HP per bad thread still live, and phases from your choices (the Shadow whispers, the Ledger, the Mirror lies if you lied, the Kazoo, the Receipt). No Slip Past. |

## The pouch and the Block (crafting)
- Clearing a room **stamps** the materials you earned in it. A full run keeps them all; a death after Room 1 keeps **3** (you pick which, at the Block); **a death in Room 1 keeps nothing**.
- The pouch holds 6 kinds, 2 copies each (the 2nd is "fine"). It saves in the browser (Save block, key "pouch").
- **The Block** opens between runs only: 1 material carves 1 **seat**, up to 2 a run. A seat is a one-use answer that waits inside a chain or at the door: Pay in Salt (Collector), Ask It In (the Shadow as your guest), Slip Away (Caught), Hang on the Hook (the Fall), Mute the Nag, Loaded Dice (All on You +15%), Burn the Receipt (the Mirror Knows), Bone Broth (+2 HP at the first door). Unused seats come back as materials.

## SplazeMath fixes
- HP prices lock when HP - 1 < price (they were free at 1 HP).
- It's All on You bold road: 65% (+2% a luck point, 60-69%); a loss you can't pay in HP comes out of gems, then an XP loan.
- The Nag's XP price and the Lender scale with the level: 1 HP = max(3, 0.55 x the XP to the next level).

## Screenshots (`shots/`)
boss-fred-intro, boss-fred, boss-chandelier, boss-auctioneer, boss-hamhock, boss-moth, boss-overthinker, block-keep, block-craft, block-carved, room4-low, room4-high, room5-low, room5-high (1280x720). Boss and Block frames use labelled SHOT SET-UPS (`#shot=boss&empty`, `#shot=block`).

---

# (history) Overthink Survivors — M1 slice 5.2.1: Room Songs, Orange Cards, a Clearer Shadow (PROPOSED, not DONE)

Slice 5.2.1 is slice 5.2 with three changes, and **no gameplay change**: the 9 bot runs (seeds 1-3 x pro / rookie / idle) are identical to 5.2 on outcome, turns, HP and end hash (`tests/compare-5-2.mjs`).

## 1. Room songs
Three original Touhou-style songs, one per room, replace the 5.1 fast music box in rooms. Fast, melodic and danmaku-flavoured: a driving octave bass, a bright lead, busy arpeggios, a counter-melody. Each loops seamlessly. They are 100% coded (a Python synth in `../music-src/`, no samples, no outside music, no ElevenLabs) and no real Touhou tune is copied. **I can't hear audio: the songs were checked by measurement, not by ear. Please listen.**

| Room | Title | Tempo | Bars | Loop length | Key |
|---|---|---|---|---|---|
| 1 The Cold Room | **Cold Room Cakewalk** (the most playful) | 168 bpm | 48 | 1:08.6 (68.57 s) | C |
| 2 The Hanging Hall | **Hang Time** | 180 bpm | 56 | 1:14.7 (74.67 s) | D |
| 3 The Butcher's Block | **The Block Bites Back** (the most intense) | 196 bpm | 64 | 1:18.4 (78.37 s) | E |

**Dread layers.** Each song is written once, in scale degrees, and rendered four times on one grid, one render per dread tier (the tiers of `dread.js`): **Storybook** (dial 0-3: bright, major, a toy bell), **Off** (3-6: Mixolydian b6, detuned 6 cents, a little wobble), **Spoiled** (6-8.5: natural minor, 22 cents flat, dropped notes and one wrong note), **Dread** (8.5-10: Phrygian, 50 cents flat, low drones, a dark bell and a thud). All four layers of the current room loop together, in step, and the dread dial crossfades them: equal-power curves (the squares of the four gains always sum to 1) keyed to the tier edges 3 / 6 / 8.5, each with a 1.5-wide blend. Gains move with a 0.35 s time constant, so a pick that moves the dial slides the sound rather than jumping it. Measured: bass energy under 120 Hz rises with dread (Room 1: 0.13 / 0.15 / 0.21 / 0.35) and brightness falls (1720 / 1682 / 1016 / 594 Hz).

**Steering.** A frozen turn or a card screen low-passes the music (2400 Hz, a little quieter: time has stopped). When the Shadow is close it plays 5% faster (which also lifts the pitch by about 0.85 of a semitone). The 45 reaction lines duck it to 0.38 for the length of the line, and the fanfares duck it by tier (T2 0.7, T3 0.42, T4 0.36, T5 0.24). The title and the wave break keep the 5.1 synth cues.

**Files.** Each song is 4 MP3s (80 kbps, about 0.7-0.8 MB each, 8.8 MB in all), encoded as [one lead-in bar][the loop][one tail bar]; the game loops the middle, so the seam is the real loop point. They are inlined into `index.html`, which makes it about 21.5 MB (it was 5.2 MB). Listen page: `/music-room-songs/` on the site (each room at each layer, plus the live dial).

## 2. Orange card text
The bold white text on the decision cards and over them (the screen headline, the card names, prompts, option labels, meter numbers, the thread names) is now a warm orange (`#ffa94d`), and it follows the dread tier a little darker as the dread rises (`#ffa243`, `#f79a40`, `#f0933f`) so dread tinting still works. Non-bold body text, the top pills, the dread meter and the hint bar stay as they were. Before / after: `shots/turn-before-5.2-1280x720.png` and `shots/turn-1280x720.png`.

## 3. A clearer Shadow
- **The first-time tale** (the world waits until you dismiss it, like the other tales) is now three short lines: *Something follows you, six steps back. Picks with the purple SHADOW seal, and holding the knife, bring it closer.* / *Every level-up pushes it back 1 step. So do Say Its Name, Leave It for Him and Feed It.* / *If it reaches you, it takes 2 HP, a curse or 4 gems (you choose), then falls back to 3.* and a footnote pointing at the tracker. It shows early: the first time a card with the SHADOW seal is offered, or the Shadow first gets close, whichever comes first. Every number in it is the game's own (`SEEDN`: 6 steps to start, `levelShadowBack` 1, `catchHp` 2, `catchGems` 4, falls back to 3).
- **The SHADOW tracker** (top left, always visible, visual only): a pill with a track of pips, a cream YOU pip at the right end, a hooded dot where the Shadow is, and the steps left as a number. It turns red and pulses when the Shadow is close enough to want a pick.
- Before / after: `shots/tale-shadow-before-5.2-1280x720.png` and `shots/tale-shadow-1280x720.png`.

## Verify
`bash verify.sh` (headless Chrome): see `results/verify.txt`. New or changed tests: `tests/music.mjs` (the manifest, the equal-power crossfade, the engine on a mock AudioContext, the glue on 9 bot runs), `tests/compare-5-2.mjs` (bots identical to 5.2), `tests/audio-cdp.mjs` (the songs loading and playing in a real browser), `tests/verify.mjs` (the sound-file check now allows the 12 song files and the 45 reaction lines, nothing else).

---

# (history) Overthink Survivors — M1 slice 5.2: your decisions come back (PROPOSED, not DONE)

Slice 5.2 is slice 5.1 plus **seeds and threads**: a pick can plant a seed, and the seed comes back for you as a choice. No punishment is flat damage; each one is a screen where you pick how to pay. Settling one honestly pays decision XP and a promised material. It also adds Newmann's three (the Second Guess, the Receipt and good seeds), the Loom minigame, decision XP with a free "level up for leveling up", reaction lines, and more fanfare.

## The chains (every choice on a fixed screen)
| Chain | Comes from | Your choices | Pays |
|---|---|---|---|
| **The Nag** | a pick you might regret (a kazoo) | pay 6 XP / 2 HP / 3 gems, or Let It Toot (back in 3 turns, louder; after 2 returns it rots into a curse) | rust |
| **The Mirror** (Rooms 2-3) | reads your last 6 picks on the Receipt | Tell the Truth, or Tell It Otherwise -> **THE MIRROR KNOWS**: admit (1 HP), smash (a curse), lie louder (2 HP + 3 gems) | tooth / marrow |
| **Something Follows You (caught)** | the Shadow reaches you | Let It Take Blood (2 HP, never below 1), Let It Mark You (a curse), Throw It Gems (4) | |
| **On Credit / the Debt Collector / the Lender** | debt grows x1.25 every wave (6 turns); the Collector knocks in 3 waves; the Lender lends 6 XP and wants about 12 | pay in kind, in XP, or in blood (up to 3 HP, never below 1); the rest is a curse | ash |
| **It's All on You** | a gate that holds or doesn't | a sure +4 gems, or 40% for +10 (lose: -4 HP, never below 1, and a curse) | fat |
| **Scary cards** | loot that should not be touched | the luck coin: heads a gift, tails a curse or bound | knuckle / fat |
| **The Fall** | reaching level 4 (shows in Room 1 now, on purpose) | brace (next 3 strikes -1) / catch the edge (2 HP) / drop 4 gems | marrow / rust |
| **The Stack Topples** | 8+ gems held for 6 turns | let half go, or catch it: -3 HP (never below 1) and a curse | marrow / fat |
| **The mouse gift** (a good seed) | a kind pick, half the time | salve (+2 HP), a whetstone chip, or To the Loom | a quiet tooth |

At most **3 bad chains** are live at once. Random bad sprouts are driven by dread (35% + 15% a tier). Curses take 1 max breath each until the next door. The scripted table of every card is in `results/chains.txt`.

## The Loom
A shuttle runs across a bar: Space throws it into the gold knot. 3 throws, 2 hits wins, and the knot shrinks (0.20, 0.15, 0.10 of the bar). **Win:** focus +1 (the next pick deals 1 more card), +4 XP, +3 decision XP and a legendary pick (the Golden Cleaver, the Whole Hog, the Golden Hook). **Lose:** the thread pulls back exactly **25 decisions**: XP, level, gems and upgrades go back; HP, the dread, curses, seeds and materials stay. Win chance by skill: average 55%, pro 58%, rookie 35% (SplazeMath). Bots roll it; a person plays it live.

## Newmann's three
- **The Second Guess:** after a T3+ pick (a level, a wave break, a legend, a combo) you get 3 seconds to swap it. A swap costs +0.3 dread, and the Nag remembers every swap.
- **The Receipt:** every choice of the room is written down. It prints on the room-cleared card and the run summary, and the Mirror reads it.
- **Good seeds:** kindness plants seeds too (the mouse gift).

## Decision XP, and the level up for leveling up
Every pick pays XP by its size: T2 +2, T3 +3, T4 +4, T5 +5; settling a chain honestly +2; winning the Loom +3. You see a "+N XP" pop, and the run summary has a "Decision XP" line. Gem XP doubled (2 a kill). At most **one level a turn**; the rest queue. Reaching **level 5** gives one free level, once a run, as its own T4 pick on the next turn: **"LEVEL UP FOR LEVELING UP!"** ("You leveled up so hard you leveled up again."). Each XP level-up also pushes the Shadow back 1 step.

Levels per room (Turn Checker Bot, seeds 1-3; `results/levels.txt`):
| | seed 1 | seed 2 | seed 3 |
|---|---|---|---|
| pro | R1 L7, R2 L10, R3 L13 | R1 L7, R2 L9, R3 L12 | R1 L7, R2 L10, R3 L13 |
| rookie | R1 L7, R2 lost at L9 | R1 L7, R2 L10, R3 lost at L13 | R1 L7, R2 L10, R3 L13 |
| idle | R1 lost at L5 | R1 lost at L3 | R1 lost at L2 |
(5.1: R1 L1, R2 L2, R3 L4.)

## Fanfare and immersion (Splaze t406u)
- Every pick gets visible fanfare sized to its tier. T1 is a quick sparkle (still snappy). T2 is now a ring, a little confetti and a tiny shake. T3-T5 are bigger rings, confetti, flash and shake, as in 4.1.
- Every level-up shouts "LEVEL N!" over the Butcher; the bonus level shouts "LEVEL UP FOR LEVELING UP!".
- Reaction lines (Grok Voice: Eve, Ara, Rex): 45 lines ship. T3+ always gets one; smaller picks about 1 in 2. Never over a tale, never over another line, never the same voice twice in a row. Voices slider in the sound panel (O).
- It sours with dread: from Spoiled the warped dread lines take over, T3 / T5 fanfares sour, T4 rings go grey, and ash mixes into the confetti.
- No dead air: the wave break opens straight on the bargain pick, then the Second Guess, the Mirror and the next room's picks.
- Every new mechanic explains itself the first time in one short line (tales 30-51).

## Bots: slice 5.2 vs 5.1 (seeds 1-3, whole 3-room runs; `results/run-check.txt`, `results/compare-5-0.txt`)
| | 5.1 | 5.2 |
|---|---|---|
| pro full runs won | 3/3 | 3/3 (Room 3 ends on 2-3 HP) |
| rookie full runs won | 1/3 (seed 2) | 1/3 (seed 3) |
| idle full runs won | 0/3 | 0/3 |
| per-room (pro / rookie) | R1 3/3 2/3, R2 3/3 2/3, R3 3/3 2/3 | R1 3/3 3/3, R2 3/3 **1/3**, R3 **2/3** 2/3 — all BEATABLE |
| decisions per pro run (picks + strikes + turns) | 78-85 | 95-104 |
| Room 3 dread, careful player (lightest card) | 6.9-8.6 (early 5.2) | max 7.0-9.1, median about 7.9 |

## Shots (`shots/`)
5.2 frames (1280x720), forced by TEST OPTIONS in the URL hash (README frames only): `s52-nag`, `s52-mirror`, `s52-knows`, `s52-caught`, `s52-collector`, `s52-allon`, `s52-fall`, `s52-stack`, `s52-gift`, `s52-loom`, `s52-second`, `s52-bonus` (forced, so it reads level 1), `s52-xp` (the "+3 XP" pop). The Receipt is on `cleared-1280x720` and `summary-1280x720`. The 5.1 and older frames are kept.

## Run it / check it
Open `index.html` (one file, works offline). Test: `bash verify.sh` (node + a headless Chrome; writes only to /tmp). New: `node tests/chains.mjs` and `node tools/levels.mjs - pro,rookie`. Test options: `#force=nag,mirror,knows,caught,collector,lender,allon,scary,fall,stack,gift,loom,bound,bonus`, `#forceroom=N`, `#loomhits=1,0,1;0,0,0`, `#coins=1,0`, `#nosecond`, `#nomirror`, `#loomauto`.

## Rules kept
Book tools and the 18 blocks only; glue is listed in GAPS.md; tool needs are Toolman proposals. No mesh, rig or image-to-3D. 100% Grok (art, voices); no ElevenLabs, no narrator. 17+: gore implied only, no sexual or real-world content.

---

# (history) Overthink Survivors — M1 slice 5.1: dread, paint and fast music (PROPOSED, not DONE)

Slice 5.1 is slice 5.0 plus three things. Splaze picked them on card t385s1479:

1. **A painted world.** The three rooms are painted in the Floor B style: a dark slate floor and its own walls for each room. The Butcher, the mice, the Sausage Link and the Shadow are painted cutouts moved by code. They squash and stretch, bob, lunge when they hit and flinch when they are hit. The Shadow has a pale rim light. Every info layer is still drawn by code on top of the paint: plans, striped hit blocks, SAFE / LOOT, the trail, labels and the HP rail. It reads in all 3 rooms at 1280x720 and 1920x1080.
2. **The dread dial.** One number from 0 to 10 that **only choices move**; time never moves it. A small hanging **spring scale** shows it on the left wall above the breath dial. The HUD did not move. The scale has a red floor tick, a flicker when the floor bumps, and small "+0.3" pops. Two first-time tales explain the scale and the floor bump. (See "What dread does now" below.)
3. **Fast music.** In rooms, the music box is a **live scheduler** that plans 2 beats at a time from the game state. The melody is the same 4.1 waltz at 176 bpm, 2x the 88 bpm title. Free walk plays the full arrangement. A frozen turn or an open card screen plays the riff plus a tick. When the Shadow is 2 steps away or closer, or breath is 1 or less in a turn, the music goes **urgent** at about 200 bpm, 2.28x the title, with 16th hats. The dial adds detune, tempo drag, dropped and wrong notes, and a broken-spring wind-down. The wave break plays the slow sad waltz, and the title keeps the clean music box.

## What dread does now (dial 0-10)
| | Storybook 0-3 | Off 3-6 | Spoiled 6-8.5 | Dread 8.5-10 |
|---|---|---|---|---|
| **Moves it** | each card's own value (dark +0.1 to +0.5, feeding or bargaining with the shadow +0.3, kind picks -0.1 to -0.2); Hold the Knife +0.1; a chain pulled to 3 +0.3; a combo +0.6 (x3) / +1.0 (x4), It Fights for You +0.4 more; a debt paid to 0 -0.3; a room cleared without a hit -0.4 | same | same | same |
| **Limits** | Room 1 ceiling 2.5 | door into Room 2: floor 3, ceiling 6 | door into Room 3: floor 6, ceiling 9.5; level 6 also sets a floor of 6 | |
| **Nudge** | after 3 picks in a room, below 1.5 / 4.5 / 7 (Room 1 / 2 / 3): every pick deals one dark card | | | |
| **World tint** | clean paint (the tint starts at 1) | the paint loses colour and light bit by bit | about 35% less colour, about 20% darker; ash mixes into the fanfare pops | down to 50% colour, 70% light, hue turned 16°; all ash at 9 |
| **Music** | clean | detune 8-25 cents, wow, timing wobble, slight drag | + one wrong note per pass, the waltz's own 3 notes drop out, bass and hats thin, about 168 bpm | + random misses, hats land late, detune 60-70 cents, a spring wind-down at the end of each pass, about 152-160 bpm |
| **Fanfare** | clean | clean | T3 / T5 sour from 6.0; the last note dips from 3.0 (T2-T5) | from 8.5 the phrase stops one note early and the drum lands 0.12 s late |
| **Card text** | the normal caption | "one word too many" lines | whispers in brackets; some names change ("Feed Him", "Count to Four"); numbers never change | the card speaks back about last time ("You fed me last time. I'm hungrier now."); cards you skipped say "You skipped this last time. It noticed." |
| **Shadow** | as 5.0 | as 5.0 | a held pick that comes back moves it 1 step closer; it stands still when you do; its eyes rise when a card is open | + it wants a pick at 2 steps (not 1); every combo except It Fights for You brings it 1 closer; it copies your steps 24 frames late and wears the Butcher's outline |
| **Meter** | spring scale, number, tier word; the red floor tick; flicker plus "floor" pop when a door or level 6 bumps it | | | |

## Bots: slice 5.1 vs 5.0 (Turn Checker Bot, seeds 1-3, whole 3-room runs; `results/`)
| | 5.0 | 5.1 |
|---|---|---|
| pro full runs won | 3/3 | 3/3 (same turns and HP in every room) |
| rookie full runs won | 1/3 | 1/3 (only change: seed 2 room 3 ends on 2 HP, was 4) |
| idle full runs won | 0/3 | 0/3 |
| per-room verdicts | all 3 rooms BEATABLE (pro 3/3, rookie 2/3) | all 3 rooms BEATABLE (pro 3/3, rookie 2/3) |
| pro dial at room ends | (no dial) | Room 1: 1.2-2.2, Room 2: 4.2-6, Room 3: 9.5 (the ceiling) |

Tuning note: a first try let the Shadow want a pick at 2 steps from Spoiled. That dropped the rookie from 1/3 full runs to 0/3, and the Room 3 pro check from 3/3 to 2/3. It now happens only at Dread (8.5+).

## Shots (`shots/`)
- Rooms at low and high dread, both sizes: `room1-low` (0) / `room1-high` (2.5), `room2-low` (3) / `room2-high` (6), `room3-low` (6) / `room3-high` (9.5), each `-1280x720` and `-1920x1080`. A **shot set-up carry** sets the starting dial, labelled here. The room's floor and ceiling still clamp it, and the pick leans light or dark.
- Meter tales: `tale-dread-scale-*`, `tale-dread-floor-*`. The 5.0 tales are also there, plus free, turn, title, freeze, end, strike, combo, web, break, cleared and summary.

## Run it / check it
Open `index.html` (one file, works offline). Test: `bash verify.sh`. It needs node and a headless Chrome, and writes only to /tmp. Rebuild with `node tools/build.mjs`. The art is made by `../art-source/prep_world.py` from the Grok paints in `../art-source/raw/` and the step-1 cutouts.
Shot modes: `#shot=room&room=N&dread=X&lean=low|high[&pick]`, `#shot=tale&tale=dread-scale` and the others.

## Rules kept
Book tools and the 18 blocks only. Every bit of glue is listed in GAPS.md. No Toolman proposal was built. No mesh, rig or image-to-3D. Art and music are 100% Grok tools plus code. No ElevenLabs, no narrator, no TTS. 17+: gore implied only, no sexual content, no real groups, no self-harm shown. Slice 5.0 and earlier were not edited.

---

# (history) Slice 5.0 README
# Overthink Survivors — M1 slice 5.0: same game, new bones, and first-time tales (PROPOSED, not DONE)

Slice 5.0 is slice 4.1 with two new things under it, and nothing else changed:

1. **New bones: the decision signal and the decision web.** Every decision (a 3-card pick, a strike, a frozen-turn step, Hold the Knife, a combo, a room) is now one event shape sent through the Event system (block 13): an **offer** when it shows, **resolved** when you choose, and **world** for moments (the freeze, the first plan drawn, a thread appearing...). The decision web keeps a table of every thread tied to you (kind, tag, due point, which decision tied it and which settled it). The fanfare ladder T1-T5 now listens to the signal's weight instead of being called directly, and plays exactly the same as 4.1.
2. **First-time tales.** The first time a mechanic shows up, a little storybook page (R2 painted art, cream card, red ribbon) explains it in one or two lines. The world waits while a page is up. **Any key or click turns the page; Esc skips** (two Esc skips in one run turn tales off). Every page is shown once per browser profile; the seen-flags are kept by the Save system (block 12). **Sound panel (O): Tales ON/OFF and Reset tales.**

`src/slice-game.js` is byte-identical to slice 4's, so the rules, seeds, bot results and Replay codes are the same as slice 4 / 4.1. Tales are display only and are OFF for the bots, the Turn Checker, replays and the shot modes.

Not in 5.0 (later rows of the sketch): the dread meter, threads coming back due, the pouch, new decision types, creature changes.

## The 27 tales (slice 1-4.1 mechanics)
| # | Mechanic (slice) | Trigger (first time) | Line | Art |
|---|---|---|---|---|
| 1 | Free walk (1) | world: the first frame of a run | Walk where you like. The locker is quiet, until something comes close enough to touch your circle. | push-on |
| 2 | The freeze (1) | world: the first freeze (FREE to TURN) | When something steps too near, the whole room holds its breath. Now it is turns: one step for you, one for each of them. | hold-breath |
| 3 | Breath (1) | resolved: the first frozen turn with a step | Every step costs a breath, and you only have six. Standing still or striking is free, and a quiet turn gives one back. | deep-breath |
| 4 | Shown plans (1) | world: the first plan drawn | Everything shows what it means to do next. The red striped blocks are where it will hurt you when the turn ends. | bare-teeth |
| 5 | Target and strike (1) | offer: the first strike screen | Pick who, then pick how. Every blow is a choice. | strike-cleave |
| 6 | COUNTERS (1) | offer: the first strike card with COUNTERS | Some blows undo a plan. Hit it the right way and the thing it meant to do never happens. | strike-skewer |
| 7 | Melee only (2) | world: the first Q with nothing beside you | The cleaver only reaches what is right next to you. Walk closer. It will let you. | lean-in |
| 8 | The trail (2) | world: the first shown plan that "follows the trail" | The blind mice cannot see you. They follow where you have been, one little nose at a time. | cautious |
| 9 | SAFE blocks (3) | world: the first SAFE block drawn | A green ringed block is safe. Nothing can hurt you there. For now. | hide |
| 10 | LOOT blocks (3) | world: the first LOOT block drawn | Gold blocks hold something. Step on one and it asks you to choose. | cleaver-oil |
| 11 | The 3-card pick (3) | offer: the first 3-card pick | Three cards. Take one. Every card gives something and costs something. The other two go back in the dark. | barter |
| 12 | Stances (3) | offer: the first stance pick | How do you face it? Each way bends the next stretch of the fight, and costs a little. | steady |
| 13 | Gems and XP (3) | resolved: the first kill pick taken (not held) | Gems fall when it dies. Gems are how you grow: every one you take fills the bar, and the bar becomes a level. | take-gems |
| 14 | Level up (3) | offer: the first level-up pick | You are more than you were. Choose what you become. | whetstone |
| 15 | Threads (the little seals) (3) | offer: the first card wearing a thread seal | The little seal on a card is a thread. Pull the same thread again and again, and it tightens. | twine |
| 16 | The shadow (3) | world: the shadow first steps closer, or the first shadow pick | Something follows you, six steps back. Some choices bring it closer. When it reaches you, it takes two. | face |
| 17 | Credit and locked cards (3) | offer: the first pick with a locked card while you owe | You took what you could not pay for, so the best card on every pick is locked until you pay. It keeps count. | salt-pouch |
| 18 | Hold the Knife (3) | offer: the first pick with Hold the Knife | Not yet. Put the pick off a turn. It comes back stronger, with one more card, and the shadow steps one closer. Twice at most. | hold-knife |
| 19 | Out of breath (3) | offer: the first gasp pick | You asked too much of your lungs. Everything has a price now. Choose how to pay it. | panic |
| 20 | Steel yourself (3) | offer: the first Steel yourself pick | Every sixth frozen turn, the room asks how you face it again. | thick-apron |
| 21 | The web (M) (3) | world: the first live thread appears | Something is tied to you now. Press M. Every thread tied to you hangs there, and it is all still yours. | lantern |
| 22 | Chains and combos (4) | offer: the first pick with a COMBO card | Pull one thread three times and a combo joins your next pick. A fourth pull makes it bigger. Taking it unties the knot. | combo-streak |
| 23 | Rooms and the carry (4) | resolved: the first room cleared | One room done. What you carry comes with you: your hurt, your debts, and whatever is behind you. | bolt |
| 24 | The wave break (4) | offer: the first wave-break pick | Between rooms the door gives you two hearts and a full breath, then asks for a bargain. | wave-break |
| 25 | Hoard's interest (4) | resolved: the first Hoard taken | What you hoard grows by half at the next break. So does what it costs. | hoard |
| 26 | The Long Pause (4) | offer: the first take-2 pick | Not yet, not yet, now. This pick lets you take two. | combo-held |
| 27 | Frenzy's bill (4) | world: the first breath tax after a frenzy | The frenzy is over. You pay for it in breath, as promised. | bite-tongue |

A page shows the most important new thing, plus up to two more "Also new" lines when several are new at once. Never two pages back to back: 1 s of game time after a page closes (a new room starts fresh). World moments wait for that gap; a 3-card offer that is already gone is told the next time it shows.

**Clean-profile order** (the scripted test player, seed 1 then on): Free walk (+ SAFE, LOOT) → The freeze (+ 3-card pick, Stances) → Shown plans (+ shadow, melee only) → The trail (+ web) → Strike → Gems (+ threads) → Steel yourself (+ breath, Hold the Knife) → Out of breath → Combos → COUNTERS → Long Pause → Rooms → Wave break → Hoard → Credit → Level up → Frenzy's bill (seed 5). Full list: `results/tales-order.txt`.

## The decision signal (one shape)
`{ id, phase: offer|resolved|world, kind, type, weight 1-5, hero, room, level, turn, offered, taken, skipped, shows, threads {born, pulled, settled, rotted, due}, dreadDelta, dreadAfter, tier, tags, stake, pouch, opportunity, tick, why, trigger, moved, quiet, text }`
Weights: frozen-turn step / strike = T1; a pick (stance, kill, loot, gasp, shadow, steel) or Hold = T2; a level or wave-break pick = T3; a combo = T4; a room cleared / run won = T5. `dreadAfter` is 4.1's dread number (read only); `dreadDelta`, `tier`, `pouch`, `opportunity` are placeholders for 5.1+. Over the 9 bot runs: 943 decisions (T1 325, T2 115, T3 26, T4 28, T5 13).

## Checks (`./verify.sh` — ALL PASS, 2026-12-06 CST)
- tests/verify.mjs: pins (now 20 book files incl. Save system block 12), no Math.random(, audio only as coded glue, `slice-game.js` == slice 4, index.html == fresh Build and Export, Turn Checker verdicts, replay, all slice 1-4 rules, shots incl. tale cards, tales off in every harness.
- tools/run-check.mjs + **tests/compare-4-1.mjs: bots identical to slice 4.1** (9 whole runs pro / rookie / idle x seeds 1-3, every room's outcome, turns, HP, end hash, Replay code; the 3 per-room verdicts) — `results/compare-4-1.txt`.
- tests/audio.mjs (fanfare fed by the signal) and **tests/signal.mjs**: gameplay unchanged with the web + glue on one bus; the 5.0 play log equals 4.1's direct-call log (227 fanfares); signal shape and counts; web table; registry.
- Headless Chrome: probe (0 page / console errors), live-cdp (title → Free walk tale → Space → play; room 1 → wave break → room 2), audio-cdp, and **tests/tales-cdp.mjs**: a clean profile sees all 27 tales exactly once with the right trigger (17 pages), none on 2 more runs, tales off = the same 13 rooms, Esc skips, the world waits in the real loop.

## Shots
Tale cards at 1280x720 and 1920x1080: `shots/tale-freeze-*`, `tale-strike-*`, `tale-hold-*`, `tale-shadow-*`, `tale-break-*`; in the real loop `tale-live-free-walk-1280x720.png`; the sound panel with the Tales row `audio-panel-run-1280x720.png`; normal play `free-*`, `turn-*`, `title-*` and the slice 4 set.

## Play
`index.html` (one self-contained file). WASD / arrows walk, Q strike, 1-4 pick, M web, O sound + tales, N mute. Add `#tales=off` to the address to play without tales, `#tales=on` to force them.

---

# Overthink Survivors — M1 slice 4.1: The Run + full coded audio (PROPOSED, not DONE)

Slice 4.1 is slice 4 (3 rooms, wave breaks, thread combos) with **all the sound except the narrator**, which is on hold. Same rules, same seeds, same bot results (`src/slice-game.js` is byte-identical to slice 4's). Every sound is code (no recordings, no library sounds, no ElevenLabs, no TTS, no API calls). Audio starts after your first key press or click.

**Sound controls:** `N` mutes, `O` (or the SOUND chip) opens Music and Effects sliders. The Voice slider is greyed out: "narrator coming later". Settings are saved in the browser. (`M` is still the web.)

## What plays when
| When | Sound |
|---|---|
| Walking | footsteps; the Sausage Link slithers (louder and panned as it nears); mice squeak |
| Strike | cleaver whoosh then Cleave thunk; Skewer: whoosh then a stab; a mouse also squeaks as it is hit; a dodge swishes |
| Taken a hit | hurt grunt (coded voice); Sausage lash crack, coil snap, mouse nibble; at 1-2 HP a low-breath gasp |
| Kill | mouse death pop; Sausage Link splat |
| The shadow | a low creeping step each time it closes in; its breath right behind you at 1 step |
| A pick opens | card deal, then flip; a locked card thunks when you try it; Hold the Knife sheaths |
| Freeze / thaw | freeze whoosh + ice crack; thaw drips |
| Gems / level / combo | gem chime; level-up ding; combo sting when a combo joins your pick |
| Door | creak and latch as you go through to the next room |
| Dying / winning | death thud + sting; room cleared = T5 + a music-box sting; the run won = T5 + the full sting |

## Fanfare on every decision (T1-T5) and its visual pop
| Tier | Decision | Sound | Pop |
|---|---|---|---|
| T1 | a frozen-turn press; choosing a strike | tick + sparkle | sparkles at the Butcher |
| T2 | a card pick; Hold the Knife | stamp + 3 brass notes | sparkles + a ring |
| T3 | a level-up pick; the wave-break bargain | snare roll + 4-note brass | ring + confetti + small shake |
| T4 | a combo card | roll + 9-note phrase + cymbal | pink double ring + confetti + flash + shake |
| T5 | room cleared; run won | long roll + 13-note phrase + cymbal + chord | gold flash + a lot of confetti + rings + shake |
As **dread** rises (room, shadow close, HP low, debt), T3 and T5 turn **soured** (flat notes, a held wrong chord) and the confetti turns to **ash**; the smaller tiers lean flat.

## Music: a music-box waltz that spoils with dread
Title: clean. Room 1: slightly off. Room 2: more detuned, slower, a missing note. Room 3: warped, dragging, the spring winds down at the end of each loop. Wave break: a slow sad version. The detune, wobble, tempo drag and dropped notes follow the live dread note by note.

Details, which sound comes from block 9 (the frozen Audio System) and which from my own synth, and the honest limits are in `GAPS.md`. Tests: `./verify.sh` (adds `tests/audio.mjs` and `tests/audio-cdp.mjs`).

---
Below: the slice 4 README, unchanged.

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
