"""Voices every line in an episode file (hostile_terms/<EP>.json, EP from hostile_terms/current.txt) with Gemini TTS: one request per pair of characters (3 total), then cuts each
request's audio into its lines at the longest pauses. Writes hostile_terms/out/<id>.wav (+ raw pair files)."""
import json, os, sys, wave
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "show"))
import make_episode as me

HERE = os.path.dirname(os.path.abspath(__file__))
EP = open(os.path.join(HERE, "current.txt")).read().strip()
OUT = me.OUT = os.path.join(HERE, "out")
os.makedirs(OUT, exist_ok=True)
cfg = json.load(open(os.path.join(HERE, EP + ".json")))
key = os.environ["GEMINI_API_KEY"]

for pair in cfg["pairs"]:
    lines = [l for l in cfg["lines"] if l[1] in pair]
    turns = [{"speaker": s, "text": t, "style": cfg["style"][s]} for _, s, t in lines]
    pcm = me.voice(turns, key, hosts={s: cfg["voices"][s] for s in pair})
    name = "_".join(pair)
    with wave.open(os.path.join(OUT, f"raw_{name}.wav"), "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(me.RATE), w.writeframes(pcm)
    dur = len(pcm) / 2 / me.RATE
    gaps = sorted(me.pauses(pcm), key=lambda g: g[0] - g[1])[:len(lines) - 1]  # longest pauses first
    cuts = [0.0] + sorted((a + b) / 2 for a, b in gaps) + [dur]
    if len(cuts) != len(lines) + 1:
        print(f"{name}: found {len(cuts) - 1} pieces for {len(lines)} lines, only raw saved", file=sys.stderr)
        continue
    for (lid, _, _), a, b in zip(lines, cuts, cuts[1:]):
        with wave.open(os.path.join(OUT, f"{lid}.wav"), "wb") as w:
            w.setnchannels(1), w.setsampwidth(2), w.setframerate(me.RATE)
            w.writeframes(pcm[int(a * me.RATE) * 2:int(b * me.RATE) * 2])
    print(name, "ok", round(dur, 1), "s")
