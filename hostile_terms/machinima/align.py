"""Usage: python3 align.py ep2 voices_ep2. Cut each raw pair recording into its lines using word-level forced alignment (pocketsphinx).
Writes voices/lines/<id>.wav and voices/lines.json {id: duration}."""
import json, re, subprocess, sys, wave
from pocketsphinx import Decoder
EP = sys.argv[1]; VD = sys.argv[2]
cfg = json.load(open(f'/home/claude/studio/hostile_terms/{EP}.json'))
def norm(t):  # spell slang the way the pronunciation dictionary knows it
    t = t.lower().replace('-', ' ').replace("'em", "them").replace("one'd", "one would")
    t = re.sub(r"in'(\W|$)", r"ing\1", t)
    return re.sub(r"\s+", " ", re.sub(r"[^a-z' ]", " ", t)).strip()
out = {}
import os; os.makedirs(f'{VD}/lines', exist_ok=True)
for pair in cfg['pairs']:
    name = '_'.join(pair); lines = [l for l in cfg['lines'] if l[1] in pair]
    tmp = f'/tmp/claude-0/s/979662946243/scratchpad/{EP}_{name}16.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{VD}/raw_{name}.wav', '-ar', '16000', '-ac', '1', tmp], check=True)
    words = [norm(l[2]).split() for l in lines]
    d = Decoder(samprate=16000, bestpath=False, beam=1e-80, wbeam=1e-80, pbeam=1e-80)  # wide beams: default ones give up on some takes
    d.set_align_text(' '.join(w for ws in words for w in ws))
    wv = wave.open(tmp); d.start_utt(); d.process_raw(wv.readframes(wv.getnframes()), full_utt=True); d.end_utt()
    segs = [s for s in d.seg() if s.word not in ('<s>', '</s>', '<sil>', '(NULL)')]
    segs = [(re.sub(r'\(\d+\)$', '', s.word), s.start_frame / 100, s.end_frame / 100) for s in segs]
    assert len(segs) == sum(map(len, words)), (name, len(segs), sum(map(len, words)))
    i, bounds = 0, []
    for ws in words: bounds.append((segs[i][1], segs[i + len(ws) - 1][2])); i += len(ws)
    raw = wave.open(f'{VD}/raw_{name}.wav'); rate = raw.getframerate(); pcm = raw.readframes(raw.getnframes())
    for k, ((lid, spk, txt), (a, b)) in enumerate(zip(lines, bounds)):
        a = max(0, a - 0.08); b = b + 0.15  # small breath room
        if k + 1 < len(bounds): b = min(b, bounds[k + 1][0] - 0.02)
        with wave.open(f'{VD}/lines/{lid}.wav', 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(pcm[int(a * rate) * 2:int(b * rate) * 2])
        out[lid] = round(b - a, 3); print(lid, spk, round(a, 2), round(b, 2), txt[:50])
json.dump(out, open(f'{VD}/lines.json', 'w'), indent=1)
