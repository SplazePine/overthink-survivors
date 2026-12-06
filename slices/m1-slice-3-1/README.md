# Overthink Survivors — Milestone 1, slice 3.1: POLISH (PROPOSED, not DONE)

**Play:** https://splazepine.github.io/overthink-survivors/slices/m1-slice-3-1/ (or open `index.html`). 17+ parody. No sound yet.

Splaze (t347u, Dec 6, 2026): *"ok lets do a polish pass."* This is slice 3 (CHOICES) with the same fight, the same six pick moments and the same
threads, polished for showing off: cards that make you hesitate, juice, a 2026 look, a title screen and onboarding. The game was renamed
**Overthink Survivors** (was Autistic Survivors) earlier the same night. Slices 1-3 are untouched. Only Splaze calls it DONE.

**Design rule for this pass (Newmann):** a card should make you *hesitate*. So every card now has three parts. A **name** you remember, a **flavor line**
in a dark nursery-rhyme voice (the caption on its painting), and a **gain plus a cost**, where the cost almost always pulls on a thread you can see:
the shadow, your credit, your streak, your next kill or your next strike. Flat "+1 this, -1 that" swaps were cut or rewired.

## What changed

### 1. Cards that make you hesitate (all Newmann proposals; full table in NUMBERS.md)
Top rewrites, before → after:
| Before | After | Why it's better |
|---|---|---|
| **Take a scrap**: +1 HP, +1 breath | **Square the Ledger**: "The ledger likes it sweet, and it likes it now." The kill's gems pay your debt **twice over**, but give **no XP** | A credit escape hatch that costs your level-ups |
| **Thick Apron**: max HP +2, heal 2, max breath -1 | **Borrowed Edge**: "Sharp now, pay later. Later always comes." Strikes +2 for the fight, **4 gems ON CREDIT** | The strongest level-up card is a debt |
| **Salt Pouch**: heal 2 for 1 gem | **Sign the Ledger**: "Write your name. Never mind the ink." +3 gems now, **owe 5** | Free money that locks your best cards |
| **Bite your tongue**: +3 breath, 2 HP | **Borrow a Breath**: "The locker lends. The locker always collects." +3 breath, 2 gems **ON CREDIT** | Gasping can now put you in debt |
| **Cautious**: next hit -1, 1 breath | **Small Steps**: "Mind the cracks, or the cracks will mind you." Next hit -1, 1 breath, and **your next kill drops 1 fewer gem** (new thread: *Thin pickings*) | Caution now costs you loot later |
| **Pray**: shadow back 2, 2 breath | **Say Its Name**: "Say it soft and it won't come. Say it wrong and it will." Shadow back 2, 1 breath, and **it remembers: its next step is a double** (new thread: *It remembers*) | Relief now, a bigger step later |
| **Bare your teeth**: next strike +2, 2 HP | **Show the Cleaver**: "Let them see the edge. Let it see you." Next strike +2, 1 HP, **the shadow 1 closer** | Aggression feeds the shadow |
| **Steady**: +2 breath, shadow 1 closer | **Count to Three**: "One for the knife, two for the floor, three for the thing behind the door." | Same trade, now with a reason you feel |
| **Smelling Salts**: refill, max breath +1 | **Smelling Salts**: "Up you get. The night isn't done with you." Also pushes the shadow back 1 | The cheap loot now pulls on a thread too |
| **Reckless**: next strike +1, 1 HP, locks Cautious | **Red Apron**: "Wipe your hands on it, love. It's red already." Locks Small Steps (thread: *Red streak*) | Same lock, now it reads as a story |

Every other card got a name pass and a flavor line too (Pocket the Teeth, Leave It for Him, Hang It on the Rail, Lard and Lavender, Cold Lungs, Second Wind,
Hold It In, Under the Block, Make a Bargain...). Each card also shows a **thread tag** next to its family ("spoils · shadow", "loot · credit") so you can see
what it tangles with before you take it. A browser check confirms every card's text fits at 1280×720 with 3-5 cards and stakes 0-2, with no "…" trims.

### 2. Juice (visual only: it reads the game, never writes it; turn timing and replays are unchanged)
- **Hit flash and screen shake** on every hit, sized to the damage. A red edge flash when the Butcher is hurt.
- **Damage numbers** that pop and float up (red on him, gold on creatures, green heals, "DOWN" on a kill with a burst).
- **Anticipation pose** before a creature's attack lands: the Sausage Link rears its head end, narrows its eyes and glows; a mouse crouches, bares its teeth and shows a "!".
- **Card deal and flip:** cards slide up in a fan, flip from a painted card back and land; the hovered card **lifts** with a shadow.
- **Freeze beat:** a desaturate pulse, a cold ring leaving the Butcher, and a big **FROZEN** (with one line of onboarding on the first freeze). The cards deal in after the beat.
- **Gem sparkle** and a "+N gems" pop when you pocket gems.
- **The shadow breathes** (slow swell) and **flickers** as it gets near; its eyes flare whenever it steps closer.
- **End card with weight:** letterbox bars, a slow settle on "THE LOCKER GOES QUIET." / "THE BUTCHER FALLS.", a rhyme line, and a row of stats (turns, HP, picks, threads, level).

### 3. The 2026 look (all drawn in code)
- **Light:** a warm work lamp follows the Butcher, a flickering hanging lamp warms the middle, **cold blue rim light** on the Butcher, the mice and each sausage link, and **floor mist** drifting across the blocks.
- **Carcasses** sway on their hooks (two layered motions).
- **Silhouettes:** the Sausage Link is **five plump links tied off with twine**, so it reads as a chain. The mice are **tiny**, with big round dark glasses and a **white cane** that taps ahead.
- **Threat tiles:** hatched red tiles that pulse = hit when this turn ends; amber = springs next turn.
- **HUD:** one panel style, one type scale (15/13/12 px at 720p), a cleaner level/XP/gems/shadow/threads panel, the plan list in a panel, a lacquered **card frame** with a family color band, and flavor captions on the card art.

### 4. Title screen
**OVERTHINK SURVIVORS**, a **17+** note, the tagline *"Pick a card. Any card. It will remember."*, **PRESS ENTER**, a controls card, and the
**Butcher in the tub** (rub-a-dub) under a hanging lamp, with the hooded shadow waiting behind him.

### 5. Onboarding and rough edges
- First freeze: "Nothing moves until you do. Read their plans, then choose."
- First pick: "every card gives something and costs something. Costs come back as THREADS (top left)."
- First frozen turns: "Red striped tiles get hit when the turn ends. Step off them, or step beside a creature and press Q."
- Fixed: the Shadow pips overlapping their label; card text trims (now checked in the browser); the TURN screenshot no longer shows a 1-HP Butcher (the scripted player steps off red tiles); the old "Autistic Survivors" title in the page.

## Controls
WASD / arrows walk (in a freeze: step 1 block) · Space wait (+1 breath) · Q target the creature beside you · 1-6 or ←→ + Enter or click to pick a card
(the last card holds the knife) · M the web · Esc / right-click back · Enter / R on the end card: next fight / replay.

## Checks (on the box, Dec 6, 2026, about 03:47 CST; `./verify.sh` re-runs all of them: 19 PASS)
- **Turn Checker Bot v1**, seeds 1-3: **BEATABLE**. pro 3/3 (12, 10, 9 turns; 6, 5, 5 HP left), rookie 2/3, idle 0/3. **0 rule breaks, 0 re-sim mismatches of 129 turns**, the pro win replays to the same hash (`97fabc9c`).
- **Replay:** same seed + same presses → identical state twice, in Node and in Chrome, and through a Replay v1 code. Live: R replays a fight to the same end state.
- **Picks and threads** (played through keys over 6 fights): picks at 5 triggers; Hold the Knife returns with stakes +1 and one more card (12 of 12), capped; while in debt the best card is locked (22 of 22); Red Apron locks Small Steps (5 of 5).
- **Chrome:** 0 page errors, 0 console errors. The title shows and Enter starts a fight. A real-key run plays a whole fight (3 pick triggers + the M web), replays it and restarts. Every card text fits at 1280×720.
- **Pins:** all 17 engine/tool files byte-identical to the book.
- **Screenshots** (`shots/`): `title-`, `free-`, `turn-` at 1280×720 and 1920×1080, plus `freeze-1280x720.png` (the freeze beat) and `end-1280x720.png` (the end card).

## Still to polish (Newmann)
1. Creatures still can't land on a perfect dodger (Turn Intents' escape rule). Toolman's Turn Intents v1.2 (trap turns) is the fix.
2. Painted sprites (Critter Maker) for the Butcher, the sausage and the mice; the code-drawn art is a strong placeholder.
3. A real death moment (the Butcher slumps, the shadow steps in) instead of the end card fading over a frozen board.
4. The web screen (M) as a real drawn web with threads between cards, not a row of cards.
5. Card art: a unique painting per card (some share a glyph today).

## Folder
`index.html` (the game), `run.cmd`, `README.md`, `NUMBERS.md`, `GAPS.md`, `shots/`, `results/`, `src/` (`slice-game.js` rules + cards, `main.js` host + art + juice + title, `lib/` pinned book files),
`tools/` (build, check, shoot), `tests/`, `verify.sh`. **Rebuild:** `node tools/build.mjs && tools/shoot.sh && node tools/check.mjs && ./verify.sh`.
