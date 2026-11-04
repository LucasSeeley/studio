"""Voice a whole scene with ONE Gemini TTS request (free tier allows only 10 requests/day).
Needs GEMINI_API_KEY (GitHub secret). Writes out/dialogue.wav + out/timings.json."""
import base64, io, json, os, re, subprocess, sys, time, urllib.error, urllib.request, wave
import numpy as np

MODEL = "gemini-3.8-flash-tts"
RATE = 24000


def request(scene, key):
    content = [{"type": "text", "text": t["text"], "annotations": [{
        "type": "speech_metadata", "speaker": t["speaker"],
        "style": scene["style"][t["speaker"]] + (", " + t["style"] if t.get("style") else "")}]}
        for t in scene["turns"]]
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
    """Cut the conversation into turns using Whisper word timestamps matched to the script.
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
    for i in range(1, len(turns)):  # cut halfway through the pause between two turns
        bounds[i] = (last[i - 1] + first[i]) / 2
    ends = bounds[1:] + [last[len(turns) - 1] + 0.15]
    starts = [max(0, first[0] - 0.05)] + bounds[1:]
    return [(int(s * RATE), int(e * RATE)) for s, e in zip(starts, ends)]


def transcribe(pcm):
    from faster_whisper import WhisperModel
    # whisper wants 16 kHz float audio; passing an array skips its PyAV file decoder
    x = pcm.astype(np.float32) / 32768
    audio = np.interp(np.arange(0, len(x), RATE / 16000), np.arange(len(x)), x).astype(np.float32)
    segs, _ = WhisperModel("base.en", compute_type="int8").transcribe(audio, word_timestamps=True, language="en")
    return [(w.word, w.start, w.end) for s in segs for w in s.words]


def median_pitch(x):
    x = x.astype(np.float32)
    ps = []
    for i in range(0, len(x) - 960, 480):
        seg = x[i:i + 960] - x[i:i + 960].mean()
        if np.abs(seg).max() < 800:
            continue
        ac = np.correlate(seg, seg, "full")[959:]
        k = RATE // 400 + np.argmax(ac[RATE // 400: RATE // 60])
        if ac[k] > 0.4 * ac[0]:
            ps.append(RATE / k)
    return float(np.median(ps)) if ps else 0.0


def cap_pitch(out, timings, caps):
    """The TTS voice drifts high on excited lines; shift any line over its speaker's cap back down (max -5 semitones)."""
    for t in timings:
        cap = caps.get(t["speaker"])
        a, b = int(t["start"] * RATE), int(t["end"] * RATE)
        f = median_pitch(out[a:b])
        if not cap or f <= cap:
            continue
        ratio = max(0.75, cap / f)
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-",
                              "-af", f"rubberband=pitch={ratio:.4f}:formant=shifted", "-f", "s16le", "-"],
                             input=out[a:b].tobytes(), capture_output=True, check=True).stdout
        y = np.frombuffer(raw, np.int16)[: b - a]
        out[a:a + len(y)] = y
        print(f"{t['speaker']} {t['start']}s: {f:.0f} Hz -> {f * ratio:.0f} Hz")
    return out


def main():
    scene = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "../series/hostile-terms/ep-test/scene.json"))
    os.makedirs("out", exist_ok=True)
    if os.path.exists("out/raw.wav"):  # re-split an earlier take without spending a TTS request
        with wave.open("out/raw.wav") as w:
            pcm = np.frombuffer(w.readframes(w.getnframes()), np.int16)
    else:
        pcm = request(scene, os.environ["GEMINI_API_KEY"])
        with wave.open("out/raw.wav", "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(RATE)
            w.writeframes(pcm.tobytes())
    # Keep the take continuous (re-cutting it clipped words); turns only mark who is talking when.
    pieces = split_turns(pcm, scene["turns"], transcribe(pcm))
    lead = np.zeros(int(scene["turns"][0]["gap"] * RATE), np.int16)
    out = np.concatenate([lead, pcm, np.zeros(int(scene["tail"] * RATE), np.int16)])
    off = len(lead) / RATE
    timings = [{"speaker": t["speaker"].lower(), "start": round(off + a / RATE, 3), "end": round(off + b / RATE, 3)}
               for t, (a, b) in zip(scene["turns"], pieces)]
    out = cap_pitch(out.copy(), timings, {k.lower(): v for k, v in scene.get("max_pitch", {}).items()})
    with wave.open("out/dialogue.wav", "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(out.tobytes())
    json.dump({"turns": timings, "dur": round(len(out) / RATE, 3)}, open("out/timings.json", "w"), indent=1)
    print(json.dumps(timings))


if __name__ == "__main__":
    main()
