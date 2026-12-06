"""Builds the listening page (music-room-songs/) from the game's built songs: copies the 12 MP3s + the engine modules, computes waveform peaks, writes index.html.
Usage: python3 gen_listen.py <outDir>"""
import json, os, shutil, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, "..", "game", "src")
out = os.path.abspath(sys.argv[1]); os.makedirs(os.path.join(out, "music"), exist_ok=True)
for f in sorted(os.listdir(os.path.join(GAME, "music"))): shutil.copy(os.path.join(GAME, "music", f), os.path.join(out, "music", f))
for f in ("room-songs.js", "room-songs-data.js"): shutil.copy(os.path.join(GAME, f), os.path.join(out, f))
SONGS = {1: ("Cold Room Cakewalk", "The Cold Room"), 2: ("Hang Time", "The Hanging Hall"), 3: ("The Block Bites Back", "The Butcher's Block")}
peaks = {}
N = 900
for r in (1, 2, 3):
    for t in ("storybook", "off", "spoiled", "dread"):
        p = os.path.join(out, "music", "r%d-%s.mp3" % (r, t))
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "1", "-ar", "11025", "-"], capture_output=True, check=True).stdout
        x = np.abs(np.frombuffer(raw, dtype=np.float32)); n = len(x) // N * N
        pk = x[:n].reshape(N, -1).max(axis=1); pk = pk / max(pk.max(), 1e-6)
        peaks["r%d-%s" % (r, t)] = [int(round(v * 99)) for v in pk]
open(os.path.join(out, "peaks.js"), "w").write("export const PEAKS = " + json.dumps(peaks, separators=(",", ":")) + ";\n")

chk = json.load(open(os.path.join(HERE, "logs", "check.json")))
tempo = {1: "166.7 vs written 168", 2: "181.8 vs written 180", 3: "193.5 vs written 196"}
rows = []
for r in (1, 2, 3):
    for t in ("storybook", "off", "spoiled", "dread"):
        c = chk["r%d" % r][t]
        rows.append({"room": r, "tier": t, "low": "%.2f" % c["low_energy_frac"], "centroid": int(round(c["centroid_hz"])), "maj": "%.3f" % c["maj3"], "min": "%.3f" % c["min3"], "tp": c["info"]["tp"]})
open(os.path.join(out, "meas.js"), "w").write("export const MEAS = " + json.dumps(rows) + ";\nexport const TEMPO = " + json.dumps("Room 1 %s bpm, Room 2 %s bpm, Room 3 %s bpm" % (tempo[1], tempo[2], tempo[3])) + ";\n")
shutil.copy(os.path.join(HERE, "listen-template.html"), os.path.join(out, "index.html"))
