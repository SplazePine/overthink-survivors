"""Original compositions for the three Overthink Survivors rooms (slice 5.2.1).

Each song is written ONCE as scale degrees + chord degrees, then rendered four times, one per dread tier:
  tier 0 Storybook (dial 0-3)    major, clean, bright
  tier 1 Off       (dial 3-6)    major with a flat 6 / flat 7 (the key starts to slip), slightly detuned, a few notes dropped
  tier 2 Spoiled   (dial 6-8.5)  natural minor, detuned, wrong notes, a quiet low drone
  tier 3 Dread     (dial 8.5-10) phrygian (flat 2), heavily detuned, many notes missing, dull thuds, low drones, dark bells
The rhythm grid and every note time are IDENTICAL across the four tiers, so the layers stay sample-aligned and can crossfade.

All melodies, chords and arrangements are original. They use general style traits only (fast tempo, ornamented lead,
octave-pump bass, busy arps, punchy drums, minor-key drama, a last-chorus key lift). No real Touhou tune is quoted.
"""
from __future__ import annotations

import numpy as np

SR = 44100
TIERS = ["storybook", "off", "spoiled", "dread"]
SCALES = {
    0: [0, 2, 4, 5, 7, 9, 11],   # ionian
    1: [0, 2, 4, 5, 7, 8, 10],   # mixolydian b6
    2: [0, 2, 3, 5, 7, 8, 10],   # natural minor
    3: [0, 1, 3, 5, 7, 8, 10],   # phrygian
}


def pitch(scale, deg):
    """Scale degree (1-based, unbounded: 8 = octave up, 0 = a step below) -> semitones above the tonic."""
    i = deg - 1
    return 12 * (i // 7) + scale[i % 7]


def U(cell, k):
    """Transpose a cell by k scale degrees."""
    return [(s, d + k, l) for (s, d, l) in cell]


# ---------------------------------------------------------------- Room 1: Cold Room Cakewalk (playful)
R1_CELLS = {
    "A1": [(0, 5, 3), (3, 6, 1), (4, 8, 3), (7, 6, 1), (8, 5, 2), (10, 3, 2), (12, 5, 4)],
    "A2": [(0, 4, 3), (3, 5, 1), (4, 6, 3), (7, 5, 1), (8, 4, 2), (10, 2, 2), (12, 4, 4)],
    "A3": [(0, 3, 3), (3, 4, 1), (4, 5, 3), (7, 4, 1), (8, 3, 2), (10, 2, 2), (12, 1, 4)],
    "A3b": [(0, 3, 3), (3, 4, 1), (4, 5, 3), (7, 4, 1), (8, 3, 2), (10, 2, 2), (12, 2, 4)],
    "A4": [(0, 2, 2), (2, 3, 2), (4, 5, 2), (6, 6, 2), (8, 8, 4), (12, 7, 1), (13, 6, 1), (14, 5, 1), (15, 3, 1)],
    "A5": [(0, 5, 2), (2, 6, 2), (4, 8, 2), (6, 10, 2), (8, 12, 6), (14, 10, 1), (15, 8, 1)],
    "B1": [(0, 8, 2), (2, 8, 2), (4, 8, 2), (6, 9, 2), (8, 10, 4), (12, 9, 2), (14, 8, 2)],
    "B2": [(0, 7, 2), (2, 7, 2), (4, 7, 2), (6, 8, 2), (8, 9, 4), (12, 8, 2), (14, 7, 2)],
    "B3": [(0, 6, 2), (2, 6, 2), (4, 6, 2), (6, 7, 2), (8, 8, 4), (12, 7, 2), (14, 6, 2)],
    "B4": [(i, 5 + i, 1) for i in range(8)] + [(8, 12, 4), (12, 11, 2), (14, 9, 2)],
    "B5": [(0, 12, 6), (6, 11, 1), (7, 12, 1), (8, 13, 4), (12, 12, 2), (14, 11, 2)],
    "C1": [(0, 8, 4), (4, 9, 2), (6, 10, 2), (8, 12, 6), (14, 10, 2)],
    "C1b": [(0, 8, 4), (4, 9, 2), (6, 10, 2), (8, 12, 4), (12, 14, 2), (14, 12, 2)],
    "C2": [(0, 9, 4), (4, 10, 2), (6, 11, 2), (8, 13, 6), (14, 11, 2)],
    "C3": [(0, 12, 2), (2, 11, 2), (4, 10, 2), (6, 9, 2), (8, 10, 4), (12, 8, 2), (14, 10, 2)],
    "C5": [(0, 12, 2), (2, 10, 2), (4, 8, 2), (6, 7, 2), (8, 5, 6), (14, 5, 1), (15, 7, 1)],
}

# ---------------------------------------------------------------- Room 2: Hang Time (syncopated, swinging)
R2_CELLS = {
    "H1": [(0, 5, 3), (3, 8, 3), (6, 7, 2), (8, 6, 3), (11, 5, 3), (14, 3, 2)],
    "H2": [(0, 4, 3), (3, 7, 3), (6, 6, 2), (8, 5, 3), (11, 4, 3), (14, 2, 2)],
    "H3": [(0, 3, 3), (3, 6, 3), (6, 5, 2), (8, 4, 3), (11, 3, 3), (14, 1, 2)],
    "H4": [(0, 2, 2), (2, 3, 1), (3, 4, 1), (4, 5, 2), (6, 6, 2), (8, 8, 3), (11, 9, 1), (12, 8, 1), (13, 7, 1), (14, 6, 1), (15, 5, 1)],
    "H4b": [(0, 2, 2), (2, 3, 1), (3, 4, 1), (4, 5, 2), (6, 6, 2), (8, 8, 2), (10, 10, 2), (12, 12, 4)],
    "J1": [(0, 8, 6), (6, 12, 2), (8, 11, 4), (12, 9, 4)],
    "J2": [(0, 7, 6), (6, 11, 2), (8, 10, 4), (12, 8, 4)],
    "J3": [(0, 6, 6), (6, 10, 2), (8, 9, 4), (12, 7, 4)],
    "J4": [(0, 12, 2), (2, 11, 2), (4, 10, 2), (6, 9, 2), (8, 8, 2), (10, 7, 2), (12, 6, 2), (14, 5, 2)],
    "J5": [(0, 12, 6), (6, 13, 2), (8, 14, 4), (12, 12, 2), (14, 11, 2)],
    "L1": [(0, 8, 3), (3, 9, 1), (4, 10, 2), (6, 12, 2), (8, 13, 6), (14, 12, 2)],
    "L2": [(0, 12, 3), (3, 11, 1), (4, 10, 2), (6, 9, 2), (8, 10, 6), (14, 9, 1), (15, 10, 1)],
    "L3": [(0, 9, 3), (3, 10, 1), (4, 11, 2), (6, 13, 2), (8, 14, 6), (14, 13, 2)],
    "L4": [(0, 13, 2), (2, 12, 2), (4, 11, 2), (6, 10, 2), (8, 9, 4), (12, 8, 4)],
    "L5": [(0, 13, 2), (2, 11, 2), (4, 9, 2), (6, 7, 2), (8, 5, 6), (14, 6, 1), (15, 7, 1)],
}

# ---------------------------------------------------------------- Room 3: The Block Bites Back (relentless)
R3_CELLS = {
    "K1": [(i, 5 + i, 1) for i in range(8)] + [(8, 12, 4), (12, 10, 2), (14, 8, 2)],
    "K2": [(i, 12 - i, 1) for i in range(8)] + [(8, 5, 4), (12, 6, 2), (14, 7, 2)],
    "K3": [(0, 8, 3), (3, 8, 1), (4, 10, 3), (7, 10, 1), (8, 12, 3), (11, 12, 1), (12, 14, 4)],
    "K4": [(0, 13, 2), (2, 12, 2), (4, 10, 2), (6, 8, 2), (8, 7, 2), (10, 5, 2), (12, 3, 2), (14, 5, 2)],
    "K5": [(0, 8, 1), (1, 10, 1), (2, 12, 1), (3, 10, 1), (4, 8, 1), (5, 10, 1), (6, 12, 1), (7, 15, 1),
           (8, 14, 1), (9, 12, 1), (10, 10, 1), (11, 8, 1), (12, 7, 2), (14, 5, 2)],
    "M1": [(0, 8, 2), (2, 10, 2), (4, 12, 2), (6, 14, 2), (8, 15, 6), (14, 14, 2)],
    "M2": [(0, 15, 2), (2, 14, 2), (4, 12, 2), (6, 10, 2), (8, 12, 6), (14, 10, 1), (15, 12, 1)],
    "M3": [(0, 10, 2), (2, 12, 2), (4, 14, 2), (6, 16, 2), (8, 17, 6), (14, 16, 2)],
    "M4": [(i, 17 - i, 1) for i in range(8)] + [(8, 9, 4), (12, 8, 4)],
    "M5": [(0, 15, 2), (2, 17, 2), (4, 19, 4), (8, 17, 2), (10, 15, 2), (12, 14, 4)],
}

R1_ARR = dict(
    A=dict(bars=8, chords=[1, 2, 1, 5, 1, 2, 5, "D5"], cells=["A1", "A2", "A3", "A4", "A1", "A2", "A3b", "A5"], lead="piano", dbl=[], bells=0, arp=None, pad=0, drums=1, bass="bounce", fill=True),
    B=dict(bars=8, chords=[1, 5, 6, 4, 1, 5, 4, "D5"], cells=["B1", "B2", "B3", "B4", "B1", "B2", "B3", "B5"], lead="piano", dbl=["tine"], bells=0, arp="eighth", pad=1, drums=2, bass="pump", fill=True),
    C=dict(bars=8, chords=[1, 2, 5, 1, 6, 4, 5, "D5"], cells=["C1", "C2", "C3", "C1b", "C1", "C2", "C3", "C5"], lead="piano", dbl=["tine", "trumpet"], bells=1, arp="run", pad=2, drums=3, bass="pump", fill=True, crash=True),
    Brk=dict(bars=8, chords=[6, 4, 1, 5, 6, 4, 1, "D5"], cells=[("A1", 7), ("A2", 7), ("A3", 7), ("A4", 7), ("A1", 7), ("A2", 7), ("A3b", 7), ("A4", 7)], lead="tine", dbl=[], bells=1, arp="eighth", pad=1, drums=0, bass="half", fill=True, riser=True, crash=True),
    C2=dict(bars=8, chords=[1, 2, 5, 1, 6, 4, 5, "D5"], cells=["C1b", "C2", "C3", "C1b", "C1b", "C2", "C3", "C5"], lead="piano", dbl=["tine", "trumpet"], bells=1, arp="run", pad=2, drums=4, bass="pump", fill=True, crash=True, shift=2),
    Out=dict(bars=8, chords=[1, 2, 1, 5, 1, 2, 5, "D5"], cells=["A1", "A2", "A3", "A4", "A1", "A2", "A3b", "A5"], lead="piano", dbl=[], bells=0, arp="eighth", pad=1, drums=2, bass="bounce", fill=True, riser=True),
)
R1 = dict(id=1, key="room1", slug="r1", title="Cold Room Cakewalk", room_name="The Cold Room", bpm=168, tonic=72, cells=R1_CELLS,
          order=["A", "B", "C", "Brk", "C2", "Out"], arr=R1_ARR, kick="four", seed=1101,
          blurb="Playful and bouncy: a toy-piano hook over a bouncing bass, bells on the chorus, a music-box break, a key lift.")

R2_ARR = dict(
    A=dict(bars=8, chords=[1, 4, 6, 5, 1, 4, 6, 5], cells=["H1", "H2", "H3", "H4", "H1", "H2", "H3", "H4"], lead="piano", dbl=[], bells=0, arp="eighth", pad=0, drums=2, bass="pump", fill=True),
    A2=dict(bars=8, chords=[1, 4, 6, 5, 1, 4, 2, "D5"], cells=["H1", "H2", "H3", "H4", "H1", "H2", "H3", "H4b"], lead="piano", dbl=["tine"], bells=0, arp="run", pad=1, drums=3, bass="pump", fill=True, crash=True),
    B=dict(bars=8, chords=[1, 5, 6, 4, 1, 5, 4, "D5"], cells=["J1", "J2", "J3", "J4", "J1", "J2", "J3", "J5"], lead="piano", dbl=["trumpet"], bells=0, arp="run", pad=2, drums=3, bass="pump", fill=True),
    C=dict(bars=8, chords=[1, 5, 6, 3, 4, 1, 5, "D5"], cells=["L1", "L2", "L3", "L4", "L1", "L2", "L3", "L5"], lead="piano", dbl=["trumpet", "tine"], bells=1, arp="run", pad=2, drums=4, bass="pump", fill=True, crash=True),
    Brk=dict(bars=8, chords=[6, 4, 1, 5, 6, 4, 1, "D5"], cells=[("H1", 7), ("H2", 7), ("H3", 7), ("H4", 7), ("J1", 7), ("J2", 7), ("J3", 7), ("J4", 7)], lead="tine", dbl=[], bells=1, arp="eighth", pad=1, drums=0, bass="half", fill=True, riser=True, crash=True),
    C2=dict(bars=8, chords=[1, 5, 6, 3, 4, 1, 5, "D5"], cells=["L1", "L2", "L3", "L4", "L1", "L2", "L3", "L5"], lead="piano", dbl=["trumpet", "tine"], bells=1, arp="run", pad=2, drums=4, bass="pump", fill=True, crash=True, shift=2),
    Out=dict(bars=8, chords=[1, 4, 6, 5, 1, 4, 5, "D5"], cells=["H1", "H2", "H3", "H4", "J1", "J2", "J3", "J4"], lead="piano", dbl=[], bells=0, arp="eighth", pad=1, drums=2, bass="pump", fill=True, riser=True),
)
R2 = dict(id=2, key="room2", slug="r2", title="Hang Time", room_name="The Hanging Hall", bpm=180, tonic=74, cells=R2_CELLS,
          order=["A", "A2", "B", "C", "Brk", "C2", "Out"], arr=R2_ARR, kick="four", seed=2202,
          blurb="Syncopated 3+3+2 hooks that swing like something on a hook, long held notes, trumpet on the chorus, a key lift.")

R3_ARR = dict(
    A=dict(bars=8, chords=[1, 6, 4, 5, 1, 6, 4, "D5"], cells=["K1", "K2", "K3", "K4", "K1", "K2", "K3", "K5"], lead="piano", dbl=["saw"], bells=0, arp="run", pad=1, drums=3, bass="gallop", fill=True),
    B=dict(bars=8, chords=[4, 1, 5, 6, 4, 1, 5, "D5"], cells=["K3", "K4", "K3", "K5", "K3", "K4", "K1", "K5"], lead="piano", dbl=["saw", "trumpet"], bells=0, arp="run", pad=2, drums=4, bass="gallop", fill=True, crash=True),
    C=dict(bars=8, chords=[1, 6, 3, 7, 1, 6, 4, "D5"], cells=["M1", "M2", "M3", "M4", "M1", "M2", "M3", "M5"], lead="piano", dbl=["saw", "trumpet", "tine"], bells=1, arp="run", pad=2, drums=4, bass="gallop", fill=True, crash=True),
    A2=dict(bars=8, chords=[1, 6, 4, 5, 1, 6, 4, "D5"], cells=["K1", "K2", "K3", "K4", "K1", "K2", "K5", "K5"], lead="piano", dbl=["saw"], bells=0, arp="run", pad=2, drums=4, bass="gallop", fill=True, crash=True),
    Brk=dict(bars=8, chords=[6, 4, 1, 5, 6, 4, 1, "D5"], cells=[("K3", 7), ("K4", 7), ("K3", 7), ("K4", 7), ("K1", 7), ("K2", 7), ("K3", 7), ("K5", 7)], lead="tine", dbl=[], bells=1, arp="run", pad=1, drums=0, bass="half", fill=True, riser=True, crash=True),
    C2=dict(bars=8, chords=[1, 6, 3, 7, 1, 6, 4, "D5"], cells=["M1", "M2", "M3", "M4", "M1", "M2", "M3", "M5"], lead="piano", dbl=["saw", "trumpet", "tine"], bells=1, arp="run", pad=2, drums=4, bass="gallop", fill=True, crash=True, shift=2),
    Clx=dict(bars=8, chords=[4, 5, 6, 3, 4, 5, "D5", "D5"], cells=["K5", "K5", "M3", "M4", "K5", "K5", "M5", "M5"], lead="piano", dbl=["saw", "trumpet", "tine"], bells=1, arp="run", pad=2, drums=4, bass="gallop", fill=True, crash=True, shift=2),
    Out=dict(bars=8, chords=[1, 6, 4, 5, 1, 6, 5, "D5"], cells=["K3", "K4", "K3", "K4", "K1", "K2", "K3", "K5"], lead="piano", dbl=["saw"], bells=0, arp="run", pad=1, drums=3, bass="gallop", fill=True, riser=True),
)
R3 = dict(id=3, key="room3", slug="r3", title="The Block Bites Back", room_name="The Butcher's Block", bpm=196, tonic=76, cells=R3_CELLS,
          order=["A", "B", "C", "A2", "Brk", "C2", "Clx", "Out"], arr=R3_ARR, kick="gallop", seed=3303,
          blurb="Relentless 16th runs over a galloping bass, saw and trumpet doubling, two climactic choruses, a key lift.")

ROOMS = {1: R1, 2: R2, 3: R3}

# arp patterns: (slots, indices into the extended chord-tone list [r,3,5,r+12,3+12,5+12,r+24])
ARPS = {
    "run": (list(range(16)), [0, 1, 2, 3, 4, 5, 4, 3, 2, 3, 4, 5, 6, 5, 4, 3]),
    "eighth": ([0, 2, 4, 6, 8, 10, 12, 14], [0, 2, 3, 2, 1, 2, 3, 4]),
}
# bass patterns: list of (slot, semitone offset from the root, length in slots, velocity)
BASS = {
    "pump": [(0, 0, 2, 1.0), (2, 12, 2, 0.7), (4, 0, 2, 0.9), (6, 12, 2, 0.7), (8, 0, 2, 1.0), (10, 12, 2, 0.7), (12, 0, 2, 0.9), (14, 12, 2, 0.7)],
    "bounce": [(0, 0, 3, 1.0), (3, 12, 2, 0.7), (6, 7, 2, 0.7), (8, 0, 3, 0.95), (11, 12, 2, 0.7), (14, 7, 2, 0.7)],
    "gallop": [(0, 0, 2, 1.0), (2, 12, 1, 0.7), (3, 0, 1, 0.8), (4, 0, 2, 0.95), (6, 12, 1, 0.7), (7, 0, 1, 0.8),
               (8, 0, 2, 1.0), (10, 12, 1, 0.7), (11, 0, 1, 0.8), (12, 0, 2, 0.95), (14, 12, 1, 0.7), (15, 0, 1, 0.8)],
    "half": [(0, 0, 8, 0.9), (8, 0, 8, 0.8)],
}

# per-tier treatment
TIER = {
    0: dict(detune=0.0, wobble=0.0, drop_lead=0.0, drop_arp=0.0, wrong=0, lp_lead=None, drone=0.0, dark=0.0, drum_cap=4, hat_drop=0.0, hat_late=0.0, thud=False, sour=0.0, master_lp=None, target=-18.0),
    1: dict(detune=-6.0, wobble=9.0, drop_lead=0.04, drop_arp=0.04, wrong=0, lp_lead=None, drone=0.0, dark=0.15, drum_cap=4, hat_drop=0.05, hat_late=0.012, thud=False, sour=0.15, master_lp=None, target=-18.0),
    2: dict(detune=-22.0, wobble=16.0, drop_lead=0.10, drop_arp=0.14, wrong=1, lp_lead=4600, drone=0.55, dark=0.55, drum_cap=3, hat_drop=0.18, hat_late=0.02, thud=False, sour=0.55, master_lp=9000, target=-18.0),
    3: dict(detune=-50.0, wobble=26.0, drop_lead=0.26, drop_arp=0.50, wrong=2, lp_lead=2300, drone=1.0, dark=1.0, drum_cap=2, hat_drop=1.0, hat_late=0.03, thud=True, sour=1.0, master_lp=5200, target=-19.0),
}


def chord_info(room, token, tier, shift):
    """-> dict(root_mid, tones[3] (midi, mid register), bass_root)."""
    scale = SCALES[tier]
    if isinstance(token, str) and token.startswith("D"):
        d = int(token[1:]); r = 7; third = 4 if tier != 3 else 4; fifth = 7
        semis = [r, r + third, r + fifth]
    else:
        d = int(token)
        semis = [pitch(scale, d), pitch(scale, d + 2), pitch(scale, d + 4)]
    base = room["tonic"] + shift - 12
    r = base + semis[0]
    off = 0
    while r + off >= base + 6:
        off -= 12
    while r + off < base - 6:
        off += 12
    tones = [base + s + off for s in semis]
    root_pc = (room["tonic"] + shift + semis[0]) % 12
    bass_root = 36 + root_pc
    if bass_root > 47:
        bass_root -= 12
    return dict(tones=tones, root=tones[0], bass_root=bass_root, dom=isinstance(token, str))


def gen_events(room, tier):
    """The full event list for one song at one tier. Times in seconds from the loop start."""
    P = TIER[tier]; rng = np.random.default_rng(room["seed"] * 10 + tier)
    bpm = room["bpm"]
    bar_samples = round(SR * 240.0 / bpm)
    assert abs(bar_samples - SR * 240.0 / bpm) < 1e-6, "bpm must give a whole number of samples per bar"
    slot = SR * 240.0 / bpm / 16.0 / SR  # seconds per 16th
    scale = SCALES[tier]
    ev = []
    bar_i = 0
    sections = []
    for sec_name in room["order"]:
        S = room["arr"][sec_name]; shift = S.get("shift", 0)
        sections.append(dict(name=sec_name, bar=bar_i, bars=S["bars"], shift=shift))
        dr = min(S["drums"], P["drum_cap"]) if S["drums"] else 0
        for b in range(S["bars"]):
            gb = bar_i + b; t0 = gb * 16 * slot
            ch = chord_info(room, S["chords"][b], tier, shift)
            cell = S["cells"][b]; oct_up = 0
            if isinstance(cell, tuple):
                cell, oct_up = cell
            notes = room["cells"][cell]
            last_bar = b == S["bars"] - 1
            # --- lead
            for (sl, deg, ln) in notes:
                if rng.random() < P["drop_lead"] and ln < 4:
                    ev.append(dict(t=t0 + sl * slot, v="miss", bar=gb)); continue
                m = room["tonic"] + shift + pitch(scale, deg)
                ev.append(dict(t=t0 + sl * slot, v=S["lead"], midi=m, dur=ln * slot + 0.04, vel=0.92 if ln >= 4 else (0.84 if ln >= 2 else 0.76), pan=-0.08, bar=gb, slot=sl, deg=deg, oct=oct_up))
                for dv in S["dbl"]:
                    if tier == 3 and dv in ("trumpet", "saw"):
                        continue
                    if dv == "tine":
                        ev.append(dict(t=t0 + sl * slot, v="tine_dbl", midi=m + 12, dur=max(ln * slot, 0.25), vel=0.42, pan=0.2, bar=gb, slot=sl))
                    elif dv == "trumpet" and ln >= 2:
                        ev.append(dict(t=t0 + sl * slot, v="trumpet", midi=m, dur=ln * slot + 0.03, vel=0.8, pan=0.1, bar=gb, slot=sl))
                    elif dv == "saw" and ln >= 1:
                        ev.append(dict(t=t0 + sl * slot, v="saw", midi=m, dur=ln * slot + 0.02, vel=0.5, pan=-0.2, bar=gb, slot=sl))
            # --- arps
            if S["arp"]:
                slots, idxs = ARPS[S["arp"]]
                ext = [ch["tones"][0], ch["tones"][1], ch["tones"][2], ch["tones"][0] + 12, ch["tones"][1] + 12, ch["tones"][2] + 12, ch["tones"][0] + 24]
                for k, sl in enumerate(slots):
                    keep = P["drop_arp"]
                    if tier == 3 and sl % 4 != 0:
                        ev.append(dict(t=t0 + sl * slot, v="miss", bar=gb)); continue
                    if rng.random() < keep:
                        ev.append(dict(t=t0 + sl * slot, v="miss", bar=gb)); continue
                    ev.append(dict(t=t0 + sl * slot, v="arp", midi=ext[idxs[k % len(idxs)]], dur=slot * (1.7 if S["arp"] == "run" else 1.8), vel=0.55 if S["arp"] == "run" else 0.62,
                                   pan=0.3 if (k % 2) else -0.3, bar=gb, slot=sl))
            # --- bass
            if S["bass"]:
                for (sl, off, ln, vel) in BASS[S["bass"]]:
                    ev.append(dict(t=t0 + sl * slot, v="bass", midi=ch["bass_root"] + off, dur=ln * slot * 0.95, vel=vel, pan=-0.05, bar=gb, slot=sl))
            # --- pad
            if S["pad"]:
                pad = sorted(x + 12 for x in ch["tones"])
                ev.append(dict(t=t0, v="pad", midis=pad, dur=16 * slot + 0.1, vel=0.8 if S["pad"] == 1 else 0.9, pulse=S["pad"] == 2, pan=0.0, bar=gb))
            # --- bells (sparkle on the off-beats)
            if S["bells"]:
                top = ch["tones"][2] + 24
                for sl, add in ((6, 0), (14, 4 if ch["tones"][1] - ch["tones"][0] == 4 else 3)):
                    ev.append(dict(t=t0 + sl * slot, v="bell", midi=top + (0 if sl == 6 else 0), dur=0.7, vel=0.5, pan=0.4 if sl == 6 else -0.4, bar=gb, slot=sl))
            # --- drums
            if dr:
                dk = room["kick"]
                kslots = [0, 4, 8, 12] if (dr <= 3 or dk == "four") else [0, 4, 6, 8, 12, 14]
                if dr == 1:
                    kslots = [0, 8]
                for sl in kslots:
                    ev.append(dict(t=t0 + sl * slot, v="kick", vel=1.0 if sl % 4 == 0 else 0.7, bar=gb, slot=sl))
                if dr >= 2:
                    for sl in (4, 12):
                        ev.append(dict(t=t0 + sl * slot, v="thud" if P["thud"] else "snare", vel=0.9, bar=gb, slot=sl))
                hat_slots = [0, 2, 4, 6, 8, 10, 12, 14] if dr < 3 else list(range(16))
                for sl in hat_slots:
                    if P["hat_drop"] >= 1.0:
                        break
                    if rng.random() < P["hat_drop"]:
                        continue
                    ev.append(dict(t=t0 + sl * slot + (P["hat_late"] if sl % 2 else 0.0), v="hat", vel=(0.62 if sl % 4 == 0 else 0.34) * (0.6 if sl % 2 and dr >= 3 else 1.0), bar=gb, slot=sl))
                if dr >= 3 and P["hat_drop"] < 1.0:
                    ev.append(dict(t=t0 + 14 * slot, v="hat_open", vel=0.55, bar=gb, slot=14))
                if S["fill"] and (gb + 1) % 4 == 0 and dr >= 2 and S["drums"]:
                    if last_bar:
                        for k, sl in enumerate(range(8, 16)):
                            ev.append(dict(t=t0 + sl * slot, v="tom", idx=k // 2, vel=0.7 + 0.04 * k, bar=gb, slot=sl))
                    else:
                        for sl in (12, 13, 14, 15):
                            ev.append(dict(t=t0 + sl * slot, v="snare", vel=0.45 + 0.1 * (sl - 12), bar=gb, slot=sl))
                if S.get("crash") and b == 0 and dr >= 2:
                    ev.append(dict(t=t0, v="crash", vel=0.8, bar=gb, slot=0))
            elif S.get("crash") and b == 0:
                ev.append(dict(t=t0, v="crash", vel=0.6, bar=gb, slot=0))
            # --- tension (tier 2 / 3 only): a low drone on the section's tonic, risers on the last bar
            if P["drone"] > 0 and b % 4 == 0:
                tonic_pc = (room["tonic"] + shift) % 12
                root = 24 + tonic_pc if 24 + tonic_pc < 36 else 12 + tonic_pc
                ev.append(dict(t=t0, v="drone", midi=root, dur=4 * 16 * slot + 0.6, vel=P["drone"], pan=0.0, bar=gb))
                if tier == 3:
                    ev.append(dict(t=t0, v="drone", midi=root + 6, dur=4 * 16 * slot + 0.6, vel=0.45, pan=0.1, bar=gb, tritone=True))
            if last_bar and S.get("riser"):
                ev.append(dict(t=t0, v="riser", dur=16 * slot, vel=0.8, bar=gb, dark=tier >= 2))
            if tier == 3 and ch is not None and b % 2 == 0:
                ev.append(dict(t=t0 + 8 * slot, v="dbell", midi=room["tonic"] + shift - 12 + (pitch(scale, 1 if b % 4 == 0 else 2)), dur=1.6, vel=0.6, pan=0.3 * (1 if b % 4 else -1), bar=gb))
        # wrong notes: lead notes lowered a semitone, a few per section at tiers 2 / 3
        if P["wrong"]:
            leads = [e for e in ev if e.get("bar", -1) >= bar_i and e["v"] == S["lead"] and e["bar"] < bar_i + S["bars"] and e.get("dur", 0) > 0.1]
            for _ in range(P["wrong"]):
                if leads:
                    e = leads[int(rng.integers(0, len(leads)))]; e["midi"] -= 1; e["wrong"] = True
        bar_i += S["bars"]
    n_bars = bar_i
    ev.sort(key=lambda e: (e["t"], e["v"]))
    return ev, dict(bpm=bpm, bars=n_bars, bar_samples=bar_samples, loop_samples=n_bars * bar_samples, loop_s=n_bars * bar_samples / SR, sections=sections)


if __name__ == "__main__":
    for r in ROOMS.values():
        for t in range(4):
            ev, meta = gen_events(r, t)
            print(r["title"], TIERS[t], len(ev), meta["loop_s"], meta["bars"])
