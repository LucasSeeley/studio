"""Usage: python3 align.py ep2 voices_ep2. Cut each raw pair recording into its lines using word-level forced alignment (pocketsphinx).
Writes voices/lines/<id>.wav and voices/lines.json {id: duration}."""
import json, os, re, subprocess, sys, wave
import numpy as np
from pocketsphinx import Decoder
EP = sys.argv[1]; VD = sys.argv[2]
cfg = json.load(open(EP if EP.endswith('.json') else f'/home/claude/studio/hostile_terms/{EP}.json'))  # a .json path: one chunk's lines
def norm(t):  # spell slang the way the pronunciation dictionary knows it
    t = t.lower().replace('-', ' ').replace("'em", "them").replace("one'd", "one would")
    t = re.sub(r"in'(\W|$)", r"ing\1", t)
    t = re.sub(r"\s+", " ", re.sub(r"[^a-z' ]", " ", t)).strip()
    names = {"ryze": "rise", "jett": "jet", "fitz": "fits", "deadline's": "deadlines", "pip's": "pips", "knack's": "knacks", "bolt's": "bolts", "brick's": "bricks"}  # words the dictionary lacks, spelled by sound
    return " ".join(names.get(w, w) for w in t.split())
out = {}
import os; os.makedirs(f'{VD}/lines', exist_ok=True)
for pair in cfg['pairs']:
    name = '_'.join(pair); lines = [l for l in cfg['lines'] if l[1] in pair]
    if not os.path.exists(f'{VD}/raw_{name}.wav'): continue  # pair not recorded in this folder
    tmp = f'/tmp/claude-0/s/979662946243/scratchpad/{EP.replace("/", "_")}_{name}16.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{VD}/raw_{name}.wav', '-ar', '16000', '-ac', '1', tmp], check=True)
    words = [norm(l[2]).split() for l in lines]
    d = Decoder(samprate=16000, bestpath=False, beam=1e-80, wbeam=1e-80, pbeam=1e-80)  # wide beams: default ones give up on some takes
    def known(w):
        try: return d.lookup_word(w) is not None
        except Exception: return False
    def fix(w):  # a word the dictionary lacks: split a compound into two words it knows (hairbrush -> hair brush)
        if known(w): return [w]
        for k in range(2, len(w) - 1):
            if known(w[:k]) and known(w[k:]): return [w[:k], w[k:]]
        return [w]
    words = [[p for w in ws for p in fix(w)] for ws in words]
    d.set_align_text(' '.join(w for ws in words for w in ws))
    wv = wave.open(tmp); d.start_utt(); d.process_raw(wv.readframes(wv.getnframes()), full_utt=True); d.end_utt()
    segs = [s for s in d.seg() if s.word not in ('<s>', '</s>', '<sil>', '(NULL)')]
    segs = [(re.sub(r'\(\d+\)$', '', s.word), s.start_frame / 100, s.end_frame / 100) for s in segs]
    assert len(segs) == sum(map(len, words)), (name, len(segs), sum(map(len, words)))
    i, bounds = 0, []
    for ws in words: bounds.append((segs[i][1], segs[i + len(ws) - 1][2])); i += len(ws)
    raw = wave.open(f'{VD}/raw_{name}.wav'); rate = raw.getframerate(); pcm = raw.readframes(raw.getnframes())
    x = np.frombuffer(pcm, np.int16).astype(np.float32); dur = len(x) / rate
    def quietest(a, b):  # cut at the quietest 20 ms between two lines so no word gets clipped
        a, b = max(0, a), min(dur, b); hop = int(rate * 0.01)
        if b - a < 0.03: return (a + b) / 2
        e = [np.sqrt(np.mean(x[i:i + 2 * hop] ** 2)) for i in range(int(a * rate), int(b * rate) - 2 * hop, hop)]
        return a + (int(np.argmin(e)) + 1) * 0.01
    cuts = [max(0, bounds[0][0] - 0.25)] + [quietest(bounds[k][1] - 0.12, bounds[k + 1][0] + 0.12) for k in range(len(bounds) - 1)] + [min(dur, bounds[-1][1] + 0.5)]
    for k, (lid, spk, txt) in enumerate(lines):
        seg = x[int(cuts[k] * rate):int(cuts[k + 1] * rate)].copy()
        loud = np.where(np.abs(seg) > 600)[0]  # trim dead air but keep a little breath either side
        if len(loud): seg = seg[max(0, loud[0] - int(0.08 * rate)):min(len(seg), loud[-1] + int(0.15 * rate))]
        f = min(len(seg) // 2, int(0.012 * rate)); seg[:f] *= np.linspace(0, 1, f); seg[len(seg) - f:] *= np.linspace(1, 0, f)  # no clicks
        with wave.open(f'{VD}/lines/{lid}.wav', 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(seg.astype(np.int16).tobytes())
        out[lid] = round(len(seg) / rate, 3); print(lid, spk, round(cuts[k], 2), round(cuts[k + 1], 2), txt[:50])
json.dump(out, open(f'{VD}/lines.json', 'w'), indent=1)
