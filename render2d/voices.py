"""Voice a scene with Gemini TTS: ONE request per character, reading all of that character's lines in a row,
so each voice stays consistent (free tier: 10 requests/day). Lines are cut out at the pauses between them
(Whisper word timestamps) and laid out in script order with the scene's gaps.
Needs GEMINI_API_KEY (GitHub secret). Writes out/dialogue.wav + out/timings.json (+ out/raw_<speaker>.wav)."""
import base64, io, json, os, re, sys, time, urllib.error, urllib.request, wave
import numpy as np

MODEL = "gemini-3.8-flash-tts"
RATE = 24000


def request(scene, speaker, key):
    lines = [t for t in scene["turns"] if t["speaker"] == speaker]
    content = [{"type": "text", "text": t["text"], "annotations": [{
        "type": "speech_metadata", "speaker": speaker,
        "style": scene["style"][speaker] + (", " + t["style"] if t.get("style") else "")}]} for t in lines]
    # the API wants both voices declared even when only one speaks
    body = {"model": MODEL, "input": [{"type": "user_input", "content": content}], "response_format": {"type": "audio"},
            "generation_config": {"speech_config": {"speakers": [
                {"speaker": s, "voice": v} for s, v in scene["voices"].items()]}}}
    for _ in range(8):
        req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/interactions",
                                     data=json.dumps(body).encode(),
                                     headers={"x-goog-api-key": key, "Content-Type": "application/json"})
        try:
            resp = json.load(urllib.request.urlopen(req, timeout=300))
        except urllib.error.HTTPError as e:
            msg = f"{e.code} {e.read().decode()[:400]}"
            m = re.search(r"retry in (\d+)s\b", msg)  # per-minute limit: wait; daily limit ("5h17m..."): give up
            if e.code == 429 and m:
                time.sleep(int(m.group(1)) + 2)
                continue
            if e.code in (500, 503):  # "high demand" is temporary
                time.sleep(30)
                continue
            sys.exit("TTS failed: " + msg)
        audio = [c for s in resp.get("steps", []) if s.get("type") == "model_output"
                 for c in s.get("content", []) if c.get("type") == "audio"]
        if not audio:
            sys.exit("TTS failed: no audio " + json.dumps(resp)[:400])
        data = base64.b64decode(audio[-1]["data"])
        if data[:4] == b"RIFF":
            with wave.open(io.BytesIO(data)) as w:
                assert w.getframerate() == RATE and w.getsampwidth() == 2 and w.getnchannels() == 1
                data = w.readframes(w.getnframes())
        return np.frombuffer(data, np.int16)
    sys.exit("TTS failed: rate limited")


def norm(text):
    text = re.sub(r"<[^>]*>", " ", text.lower()).replace("’", "'")
    return [re.sub(r"in'$", "ing", w).strip("'") for w in re.findall(r"[a-z0-9']+", text)]  # doin' == doing


def split_turns(pcm, turns, words):
    """Cut a read-through into its lines using Whisper word timestamps matched to the script.
    words: [(word, start_s, end_s)] from speech recognition."""
    import difflib
    script = [(w, i) for i, t in enumerate(turns) for w in norm(t["text"])]
    heard = [norm(w)[0] if norm(w) else "" for w, _, _ in words]
    sm = difflib.SequenceMatcher(None, [w for w, _ in script], heard, autojunk=False)
    first, last = {}, {}
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            turn = script[blk.a + k][1]
            _, s0, s1 = words[blk.b + k]
            first.setdefault(turn, s0)
            last[turn] = s1
    assert len(first) == len(turns), f"could not place turns {sorted(set(range(len(turns))) - set(first))}"
    bounds = [first[i] for i in range(len(turns))]
    for i in range(1, len(turns)):  # cut halfway through the pause between two lines
        bounds[i] = (last[i - 1] + first[i]) / 2
    ends = bounds[1:] + [last[len(turns) - 1] + 0.25]
    starts = [max(0, first[0] - 0.15)] + bounds[1:]
    return [(int(s * RATE), min(len(pcm), int(e * RATE))) for s, e in zip(starts, ends)]


def transcribe(pcm):
    from faster_whisper import WhisperModel
    # whisper wants 16 kHz float audio; passing an array skips its PyAV file decoder
    x = pcm.astype(np.float32) / 32768
    audio = np.interp(np.arange(0, len(x), RATE / 16000), np.arange(len(x)), x).astype(np.float32)
    segs, _ = WhisperModel("base.en", compute_type="int8").transcribe(audio, word_timestamps=True, language="en")
    return [(w.word, w.start, w.end) for s in segs for w in s.words]


def trim(x):
    """Drop silence at both ends of a cut line and fade the edges so cuts never click."""
    loud = np.flatnonzero(np.abs(x) > 500)
    if len(loud):
        x = x[max(0, loud[0] - 1200): loud[-1] + 2400]
    x = x.astype(np.float32)
    f = min(240, len(x) // 2)
    x[:f] *= np.linspace(0, 1, f)
    x[len(x) - f:] *= np.linspace(1, 0, f)
    return x.astype(np.int16)


def main():
    scene = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "../series/hostile-terms/ep-test/scene.json"))
    os.makedirs("out", exist_ok=True)
    lines = {}
    for sp in dict.fromkeys(t["speaker"] for t in scene["turns"]):
        path = f"out/raw_{sp.lower()}.wav"
        if os.path.exists(path):  # re-cut an earlier take without spending a TTS request
            with wave.open(path) as w:
                pcm = np.frombuffer(w.readframes(w.getnframes()), np.int16)
        else:
            pcm = request(scene, sp, os.environ["GEMINI_API_KEY"])
            with wave.open(path, "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(RATE)
                w.writeframes(pcm.tobytes())
        mine = [t for t in scene["turns"] if t["speaker"] == sp]
        lines[sp] = [trim(pcm[a:b]) for a, b in split_turns(pcm, mine, transcribe(pcm))]
    out, timings = [], []
    for t in scene["turns"]:
        out.append(np.zeros(int(t["gap"] * RATE), np.int16))
        start = sum(map(len, out)) / RATE
        out.append(lines[t["speaker"]].pop(0))
        timings.append({"speaker": t["speaker"].lower(), "start": round(start, 3), "end": round(sum(map(len, out)) / RATE, 3)})
    out.append(np.zeros(int(scene["tail"] * RATE), np.int16))
    with wave.open("out/dialogue.wav", "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(np.concatenate(out).tobytes())
    json.dump({"turns": timings, "dur": round(sum(map(len, out)) / RATE, 3)}, open("out/timings.json", "w"), indent=1)
    print(json.dumps(timings))


if __name__ == "__main__":
    main()
