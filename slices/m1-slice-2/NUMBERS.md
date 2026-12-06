# M1 slice 2 — NUMBERS (all PROPOSED by Newmann; Splaze tweaks any of them)

Placeholder numbers for slice 2. None is frozen. They live in one place in code: `NUMBERS`, `KINDS`, `MENU` and
`STRIKES` at the top of `src/slice-game.js`. Change a number there, then run `node tools/build.mjs` (rebuilds `index.html`)
and `node tools/check.mjs` (re-runs the Turn Checker Bot).

## Old (slice 1) → new (slice 2)
Splaze's note (t331u): "The tiles should be bigger, less of them and bigger."

| Number | Slice 1 | Slice 2 | Why |
|---|---|---|---|
| Board | 14 × 9 tiles (126, with a wall-tile ring) | **9 × 6 tiles (54), no wall tiles** | Fewer, bigger tiles. The steel frame is drawn around the board, not made of tiles. |
| Tile on screen | about 60 px at 1280×720, 91 px at 1920×1080 | **about 82 px at 1280×720, 123 px at 1920×1080** (1.35× bigger, 2.3× fewer) | Board fills the middle of the screen at both sizes. |
| Carcasses | 5 | **3** (they block like walls; 51 walkable tiles) | Fewer, to match the smaller room. |
| Range circle (the FREE → TURN trigger) | 12 units = 3 tiles | **10 units = 2.5 tiles** | A 3-tile circle would cover a third of a 9-wide room. |
| Strike reach | the whole range circle (3 tiles) | **melee: the 4 tiles beside him** | Splaze's pick, "melee reach". |
| Walk speed (FREE) | 8 units/s = 2 tiles/s | **6 units/s = 1.5 tiles/s** | Bigger tiles on screen make the same tiles/s look faster. |
| Butcher HP | 5 | **6** | Three kinds of threat to juggle now. |
| Breath | 6 pips, +1 on a still turn | same | |
| Sausage HP | 6 | 6 | |
| Sausage creep (FREE) | 1.5 units/s | 1.5 units/s | |
| Sausage lash | 1 damage, 2 tiles in a line toward him, steps closer | same | Cleave counters it. |
| Sausage coil snap | 2 damage, the 4 tiles beside it, same turn | same (picked 2× as often as wobble, only when he's right beside it) | Skewer counters it. |
| Mice | none | **3** | New. |

## The Three Blind Mice (new)
| Number | Value | What it does |
|---|---|---|
| HP | **2** each (2 pips) | One Cleave kills a mouse. A Skewer takes one pip. |
| Creep in FREE | **2 units/s** (0.5 tiles/s) toward **the tile he just left**; they don't move at all until he has walked somewhere | They're blind and asleep until they pick up his trail. |
| **follows the trail** | no damage; it steps 1 tile toward **the tile the Butcher just left** (the intent shows the step) | Chosen whenever a mouse isn't beside him and a trail exists. It's one step behind him: the mouse arrives on the tile he left last turn. |
| **nibble** | 1 damage to the 4 tiles beside the mouse, same turn | Chosen when a mouse is beside him. **Skewer counters it.** Move away, or kill it. |
| **sniffs around** | no damage, doesn't move | Chosen when there's no trail yet (or the mouse is already on it and not beside him). |
| Starting spots | bottom-right, three tiles in a loose triangle | The sausage starts top-right. He starts left of centre. |

## Strike cards ("How do you hit it?")
| Card | Damage | Counters | Text |
|---|---|---|---|
| **Cleave** | **2** | link lash | "Chop through the lash. Hit for 2." |
| **Skewer** | **1** | coil snap, nibble | "Pin it before it springs. Hit for 1." |

A counter cancels that creature's shown plan for the turn, so its tiles go grey and it doesn't hit.
**Melee rule:** Q picks a creature on an **adjacent** tile only (up, down, left, right). With nothing beside him it says so in the fight log
and opens no card. With two beside him, Q alternates between them. Strikes spend the turn.

## Arena
- 9 × 6 big chopping blocks, a steel frame around them, 3 hanging carcasses (they block, like walls). No SAFE tiles, gems, upgrades or waves yet.
- Dread tier: **0** (cozy).
- Win: no creatures left. Lose: Butcher at 0 HP.

## What these numbers do today (Turn Checker Bot v1, seeds 1–3; about these placeholders only)
- **pro**: won 3/3, each in 11 turns, **never hit** (6/6 HP left).
- **rookie**: won 3/3 in 22, 27 and 20 turns (3, 6, 4 HP left).
- **idle** (wait only): lost 3/3 (after 21, 11 and 15 turns).
- Time to the first freeze: about **1.8 s** walking straight at the creatures, about **11 s** standing still.
- Plain reading: **still too easy for a good player** (the pro takes 0 damage), and the first freeze comes fast. See "Tweak first" in README.md.

Changes during the build (all still proposals):
- The sausage got a "slithers around" plan. Turn Intents' "toward" step has no pathfinding, so a sausage straight behind a carcass waited forever
  and the pro bot timed out (1 of 3 seeds, a 200-turn LIMIT). When its direct way is blocked, the game now sets the sausage's kind to a sideways-step plan. See GAPS.md.
