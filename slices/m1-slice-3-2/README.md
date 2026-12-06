# Overthink Survivors — M1 slice 3.2: Cartoon cards & new HUD (PROPOSED, not DONE)

Built from slice 3.1 for Splaze (pt351u: "painted art for the cards, and find 2 ways to improve the ui/hud visuals"). Splaze then picked the art style (round 3, **R2: the bold modern cartoon**, pt355u "make the art like a cartoon"), so every card is now **painted**: all 33 pick cards plus the two strike cards (Cleave, Skewer) are R2 paintings of the same stout, mustached Butcher. The HP/breath HUD is **diegetic**.
Gameplay, numbers and replays are unchanged (checker replay hash `97fabc9c`, same as 3.1). Everything is visual glue in `src/main.js` (+ `src/card-art.js`, `src/art/`); the only game-side text edit is the Small Steps card line (shortened so it fits beside the LOCKED pill).

## Cartoon cards (R2)
- **35 paintings** (33 picks + Cleave + Skewer), one per card id, made with the round-3 R2 images as character references: same Butcher every time (stout, big curled dark mustache, round red nose, tall puffy chef hat, white shirt, blood-red apron), thick even black outlines, flat candy colors, teal tile + pink meat locker, warm lamp from the left. No text in any image, no real people. Contact sheet: `shots/art-contact-sheet.jpg`.
- **Rerolls: 0 for drift** (no card's Butcher went off-model), **2 for content** (Count to Three showed two fingers twice; the third take shows three). **Anatomy fix (Splaze t358u, "scrap needs redone extra arm"):** Square the Ledger (scrap) had a third arm holding a cleaver, and an audit of all 35 found Cleaver Oil's bottle floating with no hand. Both were repainted with exactly two arms (before/after: `shots/scrap-before-after.jpg`; rejected originals in `art-source/rejected/`).
- Painted wide (16:9) so they fit the landscape art window with little crop. Packed by `tools/art-pack.py` to **576x324 WebP q64, 854 KB for all 35** (avg 24 KB); sources kept in `art-source/` (not shipped). Any painting darker than mean luma 0.34 got a gentle gamma lift (black outlines stay black) so no card goes too dark in the window; the scrims over painted art are lighter too (top 0.62→0.50, edge 0.45→0.28).
- Wiring: `src/card-art.js` lists the images as plain string literals, so Build and Export inlines them as data: URLs and `index.html` stays one self-contained file (now 2.1 MB). `PAINTED[id]` holds the pick art; strike art (`STRIKE_ART`) is painted by the frame hook on the right of the compact strike cards (Screens gives strike prompts no art window), fading into the lacquer under the text. Until an image decodes, the code-drawn placeholder still shows.
- **Board nudge toward R2 (visual only):** the code-drawn Butcher (board + title tub) now has the R2 look (ink outlines, white shirt, red apron, tan skin, red nose, curled moustache, puffy hat); the Sausage Link is a flatter, brighter pink with thick ink outlines; mice get ink outlines and flatter gray. Same sizes, positions and timings.

## The two HUD upgrades (and why these two)
1. **Card layout = art window + gain|cost icon row + thread seal.** The cards ARE the game ("all about those choices"), and until now the one thing that makes a pick tangle (the cost, and which thread it pulls) was buried in a paragraph.
   Now you read a card in one glance: a **seal** on the header row names the thread (THE SHADOW / ON CREDIT / RED STREAK / THIN PICKINGS / IT REMEMBERS / HELD KNIFE; two-thread cards like Say Its Name show two icon seals),
   a **green gain | red cost chip row** sits on the art (each chip = icon + signed number: breath, HP, gems, strike, shield, the shadow's steps, debt, lock, dice), the flavor line stays on the bottom of the art, and the window is engraved with a soft inner shadow.
   The chip numbers follow stakes (a held pick shows `+3`, not `+2`) and the probe checks that every number appears in the card's text for every card at stakes 0-2.
   The painted art now sits in that window (cover-fitted); nothing else moved.
2. **Diegetic HP + breath.** The two plain bars were the only "web UI" left on screen. **HP is a rail of hanging cuts of meat with a butcher's tag** ("BUTCHER 5/6"): a hit drops a cut off its hook (it falls and fades), a heal pops one back in, the last cut pulses red, the tag swings when you are hurt.
   **Breath is a hanging butcher's scale dial**: brass bezel, cream face, a red zone on the last pip, a needle with a little spring, a ring pulse on change (blue up, red down), frost puffs when it is nearly gone.
   Why: it makes the world the interface (the locker tells you you are dying, not a bar), it fits the Butcher theme better than any bar can, and it reads faster: you count cuts, not read a fraction. Screens still owns the meters (values, layout, tests); the glue paints in the meter rects and clips Screens' bars out.

Considered and not chosen: a mini threat-timeline strip, a tile-info tooltip, a bigger XP/gems HUD. Higher value, but the two above change every single screen the player sees.

## Before / after (1920x1080)
`shots/before-turn-1920x1080.png` / `shots/after-turn-1920x1080.png` (a held "Steel yourself" pick) and `shots/before-free-1920x1080.png` / `shots/after-free-1920x1080.png` (free walk). Also `turn|free|title-1280x720`, `freeze`, `end` and `strike` (Cleave + Skewer painted).

## Checks
`./verify.sh` (19+ checks: pins, no Math.random, no audio/mesh, build, checker, replay, probe with 0 console errors + icon-row/seal consistency, title test, real-key live run, no writes). Checker seeds 1-3: pro 3/3, rookie 2/3, idle 0/3, 0 violations, 0/129 mismatches.

## Still to do
A full R2 pass on the world (see GAPS.md: board tiles, carcasses, loot/safe tiles, the shadow, HUD props); a painted tag/rail texture; a unique painted card for each thread in the M web.
