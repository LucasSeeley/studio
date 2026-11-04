"""Voice a whole scene with ONE Gemini TTS request (free tier allows only 10 requests/day).
Needs GEMINI_API_KEY (GitHub secret). Writes out/dialogue.wav + out/timings.json."""
import base64, io, json, os, re, sys, time, urllib.error, urllib.request, wave
import numpy as np

MODEL = "gemini-3.8-flash-tts"
RATE = 24000


def request(scene, key):
    content = [{"type": "text", "text": t["text"], "annotations": [{
        "type": "speech_metadata", "speaker": t["speaker"],
        "style": scene["style"][t["speaker"]] + (", " + t["style"] if t.get("style") else "")}]}
        for t in scene["turns"]]
    body = {"model": MODEL, "input": [{"type": "user_input", "content": content}], "response_format": {"type": "audio"},
            "generation_config": {"speech_config": {"mode": "conversational", "speakers": [
                {"speaker": s, "voice": v} for s, v in scene["voices"].items()]}}}
    for _ in range(5):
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


def split_turns(pcm, n):
    """Cut the conversation into n turns at the n-1 longest pauses.
    shortcut: assumes pauses between speakers are longer than pauses inside a line; check timings.json if a bob lands on the wrong character."""
    hop = RATE // 100
    rms = np.sqrt((pcm[: len(pcm) // hop * hop].astype(np.float32).reshape(-1, hop) ** 2).mean(1))
    quiet = rms < max(300, 0.06 * np.percentile(rms, 95))
    edges = np.flatnonzero(np.diff(np.r_[0, quiet.astype(int), 0]))
    gaps = [(b - a, a, b) for a, b in zip(edges[::2], edges[1::2])]
    loud = np.flatnonzero(~quiet)
    first, last = loud[0], loud[-1] + 1
    inner = [g for g in gaps if g[1] > first and g[2] < last]
    assert len(inner) >= n - 1, f"only {len(inner)} pauses for {n} turns"
    cuts = sorted(inner, reverse=True)[: n - 1]
    bounds = [first] + [c for _, a, b in sorted(cuts, key=lambda g: g[1]) for c in (a, b)] + [last]
    return [(bounds[i] * hop, bounds[i + 1] * hop) for i in range(0, len(bounds), 2)]


def main():
    scene = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "../series/hostile-terms/ep-test/scene.json"))
    pcm = request(scene, os.environ["GEMINI_API_KEY"])
    pieces = split_turns(pcm, len(scene["turns"]))
    out, timings = [], []
    for t, (a, b) in zip(scene["turns"], pieces):
        out.append(np.zeros(int(t["gap"] * RATE), np.int16))
        start = sum(map(len, out)) / RATE
        out.append(pcm[max(0, a - 600): b + 1200])
        timings.append({"speaker": t["speaker"].lower(), "start": round(start, 3), "end": round(sum(map(len, out)) / RATE, 3)})
    out.append(np.zeros(int(scene["tail"] * RATE), np.int16))
    os.makedirs("out", exist_ok=True)
    with wave.open("out/dialogue.wav", "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(np.concatenate(out).tobytes())
    json.dump({"turns": timings, "dur": round(sum(map(len, out)) / RATE, 3)}, open("out/timings.json", "w"), indent=1)
    print(json.dumps(timings))


if __name__ == "__main__":
    main()
