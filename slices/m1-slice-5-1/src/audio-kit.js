// Overthink Survivors slice 4.1: the Soundspell kit for the effects (frozen Audio block 9, src/lib/audio-system.js, plays it).
// Every line is a coded recipe (no recordings, no library sounds, no ElevenLabs). The glue maps game events to these names (audio-glue.js).
// Soundspell, not my synth: everything in this kit. My Web Audio synth (synth.js) does the fanfares, the music box, the stings and the voice-ish blips.
export const KIT = `
# Overthink Survivors slice 4.1 effects kit (Soundspell, block 9)
seed 41; voices 28
# ---- the Butcher
snd step noise lp 700 d .045 v 0.99 + sine f 110>55 d .07 v 0.77 vary 3 .3 max 4
snd whoosh noise bp 2600>420 q 1.6 a .06 d .22 v 1.32 + sine f 3200>1600 t .02 d .14 v 0.07 vary 2 .2 max 3
snd cleave sine f 90>48 d .3 v 0.77 + sine f 220>90 d .12 v 0.38 + noise lp 3000>300 d .09 v 0.42 vary 1.5 .15 max 3
snd skewer noise hp 1800 d .05 v 0.7 + sine f 700>260 d .12 v 0.49 + square f 140 d .05 v 0.17 crush 8 + sine f 120>60 t .05 d .18 v 0.7 vary 1.5 .15 max 3
snd dodge noise bp 1200>3400 q 1.2 a .04 d .14 v 1.25 vary 2 .2 max 3
snd deathbutcher sine f 70>30 d .55 v 0.85 + noise lp 1200>100 d .35 v 0.59 + sine f 140>50 t .1 d .4 v 0.42 + sine f 98>49 t .32 d .8 v 0.38 max 1
# ---- the mice
snd squeak sine f 1900>2600 d .06 v 0.66 + sine f 2400>1700 t .06 d .09 v 0.57 vib 40 .05 vary 3 .25 max 3
snd nibble noise bp 3000 q 3 d .012 x 5 .045 jit .01 v 1.26 + square f 900 d .01 x 5 .045 v 0.22 lp 4000 vary 1 .1 max 3
snd mousepop sine f 500>120 d .12 v .7 + noise hp 2500 d .04 v .35 + sine f 1600>2200 t .03 d .07 v .2 vary 2 .2 max 4
# ---- the Sausage Link
snd slither noise lp 500>1200 a .05 d .22 v 1.1 + sine f 70>55 d .2 v 0.66 vib 18 .2 + noise bp 400 q 4 d .03 x 4 .05 jit .02 v 0.88 vary 2 .2 max 2
snd lash noise hp 3000 d .02 v 0.88 + sine f 2400>600 d .07 v 0.44 + noise bp 1800>500 q 2 t .01 d .18 v 0.44 vary 1 .1 max 3
snd coil square f 300>90 d .05 v .4 crush 6 + noise hp 1200 d .06 v .6 + sine f 90>45 t .03 d .2 v .6 vary 1 .1 max 3
snd splat noise lp 1800>200 d .3 v 0.68 + sine f 130>40 d .35 v 0.68 + noise bp 500 q 3 t .05 d .02 x 6 .04 jit .03 v 0.3 max 3
# ---- the shadow
snd shadowstep sine f 55>40 d .5 v 0.72 + noise lp 300 a .1 d .5 v 0.39 vary 1 .1 max 2
snd shadowbreath noise bp 700>350 q 1 a .35 d .5 v 1.1 + sine f 90 a .3 d .5 v 0.22 vib 4 .3 trem 5 .4 max 2
# ---- cards and UI
snd deal noise bp 1800>700 q 1 a .02 d .12 v 1.12 + noise bp 1400 q 2 t .04 d .06 v 1.26 vary 1 .1 max 4
snd flip noise bp 900>2400 q 1.2 d .12 v 0.77 + noise hp 3000 t .1 d .02 v 0.59 + tri f 1800 t .1 d .03 v 0.26 vary 1 .1 max 4
snd stamp sine f 140>72 d .22 v 0.77 + sine f 340>180 d .1 v 0.26 + noise bp 900 q 1 d .05 v 0.34 max 3
snd locked square f 110>70 d .09 v .35 lp 900 crush 12 x 2 .08 + sine f 60 d .12 v .6 + noise lp 600 d .04 v .3 max 2
snd sheath noise bp 4000>1500 q 6 a .05 d .22 v 0.95 + sine f 2800>1800 t .18 d .05 v 0.57 + sine f 1200 t .24 d .1 v 0.28 max 2
# ---- the world
snd freezewhoosh noise bp 3200>900 q 1.4 a .1 d .5 v .8 + noise hp 2400 a .08 d .5 v .25 max 1
snd icecrack noise hp 2000 t .16 d .04 x 3 .12 jit .03 v .6 + sine f 2400 t .16 d .08 x 3 .12 v .15 + sine f 3700 t .16 d .08 x 3 .12 v .12 max 1
snd thaw noise bp 900>2600 q 1 a .1 d .45 v 0.68 + sine f 1400>800 t .1 d .06 x 4 .1 step -2 v 0.42 max 1
snd gem sine f b5 d .1 v 0.59 + sine f e6 t .06 d .3 v 0.51 + sine f b6 t .12 d .35 v 0.26 vary .5 .1 max 4
snd levelup tri f c5 d .12 v 0.45 + tri f e5 t .07 d .12 v 0.45 + tri f g5 t .14 d .12 v 0.45 + sine f c6,e6 t .21 d .8 v 0.45 vib 5 .1 max 1
snd combosting saw f c4,e4,g4 lp 300>3000 a .02 d .5 v 0.37 + sine f c6 t .1 d .6 v 0.42 + square f 880 d .1 x 3 .06 step 4 v 0.2 max 1
snd door saw f 140>90 a .1 d .5 v 0.21 lp 600 vib 7 .06 + noise bp 500 q 3 a .2 d .4 v 0.21 + sine f 55 t .55 d .3 v 0.7 + noise lp 400 t .55 d .1 v 0.56 max 1
`;
export const KIT_NAMES = KIT.split("\n").filter((l) => l.startsWith("snd ")).map((l) => l.split(/\s+/)[1]);
