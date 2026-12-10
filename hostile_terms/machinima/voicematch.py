"""How much a speaker's lines sound like a reference voice (speaker-embedding cosine similarity, 0..1).
Usage as a module: emb(list_of_wavs) -> vector; sim(a, b) -> float."""
import numpy as np
from resemblyzer import VoiceEncoder, preprocess_wav
_enc = None
def emb(files):
    global _enc
    _enc = _enc or VoiceEncoder(verbose=False)
    wav = np.concatenate([preprocess_wav(f) for f in files])
    return _enc.embed_utterance(wav)
def sim(a, b): return float(np.dot(a, b) / np.linalg.norm(a) / np.linalg.norm(b))
