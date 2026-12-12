"""Check every cut line: it must align to its own words, with no stray speech before or after them."""
import json, re, subprocess, sys, wave, numpy as np
from pocketsphinx import Decoder
def norm(t):  # same spelling rules as align.py
    t = t.lower().replace('-', ' ').replace("'em", "them").replace("one'd", "one would")
    t = re.sub(r"in'(\W|$)", r"ing\1", t)
    t = re.sub(r"\s+", " ", re.sub(r"[^a-z' ]", " ", t)).strip()
    names = {"ryze": "rise", "jett": "jet", "fitz": "fits", "deadline's": "deadlines", "pip's": "pips", "knack's": "knacks", "bolt's": "bolts", "brick's": "bricks"}
    return " ".join(names.get(w, w) for w in t.split())
EP, VD = sys.argv[1], sys.argv[2]
cfg = json.load(open(f'/home/claude/studio/hostile_terms/{EP}.json'))
bad = []
for lid, spk, txt in cfg['lines']:
    tmp = f'/tmp/claude-0/s/979662946243/scratchpad/chk_{lid}.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{VD}/lines/{lid}.wav', '-ar', '16000', '-ac', '1', tmp], check=True)
    w = wave.open(tmp); raw = w.readframes(w.getnframes()); x = np.frombuffer(raw, np.int16).astype(float)
    d = Decoder(samprate=16000, bestpath=False, beam=1e-80, wbeam=1e-80, pbeam=1e-80)
    try:
        d.set_align_text(norm(txt).replace("hairbrush", "hair brush")); d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
        segs = [s for s in d.seg() if s.word not in ('<s>', '</s>', '<sil>', '(NULL)')]
        a, b = segs[0].start_frame / 100, segs[-1].end_frame / 100
    except Exception as e:
        bad.append((lid, 'no-align ' + str(e)[:60])); continue
    def loud(lo, hi):
        seg = x[int(lo * 16000):int(hi * 16000)]
        return float(np.sqrt(np.mean(seg ** 2))) if len(seg) > 800 else 0
    pre, post, mid = loud(0, max(0, a - 0.1)), loud(b + 0.12, len(x) / 16000), loud(a, b)
    if pre > 0.25 * mid or post > 0.25 * mid: bad.append((lid, f'stray pre={pre / mid:.2f} post={post / mid:.2f}'))
print(EP, 'suspect lines:', bad)
