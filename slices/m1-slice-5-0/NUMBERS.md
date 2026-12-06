# Slice 5.0 — new NUMBERS (PROPOSED)
| Number | Value | Where | What it does |
|---|---|---|---|
| tale cooldown | 60 game ticks (1 s) | `src/tales.js` `COOLDOWN_TICKS` | no new page within 1 s of the last one closing; reset at each new room |
| also-new lines | up to 2 | `tales.js` `endTick` | extra new mechanics told on the same page |
| tale grace | 260 ms | `src/main.js` `taleGraceMs` | keys pressed in the first 260 ms of a page are ignored (a held key does not skip it) |
| Esc skips to turn tales off | 2 in one run | `tales.js` `dismiss` | two Esc skips in one run set Tales: off |
| tale priorities | free walk 95, freeze 94, rooms 93, combo 92, wave break 91, plans 90 ... LOOT 59, web 58 | `tales.js` `REGISTRY` | which tale leads when several are new at once |
| decision weights | T1 turn / strike; T2 pick + Hold; T3 level / break pick; T4 combo; T5 room / run | `src/decision-web.js` `PICK_WEIGHT` | the fanfare tier (same as 4.1) |

---

