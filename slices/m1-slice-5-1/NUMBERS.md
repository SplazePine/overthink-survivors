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

