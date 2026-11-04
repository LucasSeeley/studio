"""Voice a scene with Gemini TTS (free tier). Needs GEMINI_API_KEY (GitHub secret). Writes out/dialogue.wav + out/timings.json."""
import base64, io, json, os, re, struct, sys, time, urllib.error, urllib.request, wave

KEY = os.environ["GEMINI_API_KEY"]
MODEL = "gemini-3.8-flash-tts"  # free tier: 3 requests/min, so 429s are waited out
SCENE = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "../series/hostile-terms/ep-test/scene.json"))
VOICES, STYLE = SCENE["voices"], SCENE["style"]
RATE = 24000


def tts(speaker, text, extra):
    style = STYLE[speaker] + (", " + extra if extra else "")
    body = {
        "input": [{"type": "user_input", "content": [{"type": "text", "text": text, "annotations": [
            {"type": "speech_metadata", "speaker": speaker, "style": style}]}]}],
        "response_format": {"type": "audio"},
        # the API requires both speakers declared even when one turn is voiced at a time
        "generation_config": {"speech_config": {"speakers": [{"speaker": s, "voice": v} for s, v in VOICES.items()]}},
    }
    last = None
    for attempt in range(8):
        req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/interactions",
                                     data=json.dumps({"model": MODEL, **body}).encode(),
                                     headers={"x-goog-api-key": KEY, "Content-Type": "application/json"})
        try:
            resp = json.load(urllib.request.urlopen(req, timeout=120))
        except urllib.error.HTTPError as e:
            last = f"{e.code} {e.read().decode()[:400]}"
            print(last, file=sys.stderr)
            if e.code in (429, 500, 503):
                m = re.search(r"retry in (\d+)", last)
                time.sleep(int(m.group(1)) + 2 if m else 25)
                continue
            break
        audio = [c for s in resp.get("steps", []) if s.get("type") == "model_output"
                 for c in s.get("content", []) if c.get("type") == "audio"]
        if audio:
            return pcm(base64.b64decode(audio[-1]["data"]))
        last = f"no audio in response {json.dumps(resp)[:400]}"
        print(last, file=sys.stderr)
    sys.exit("TTS failed: " + str(last))


def pcm(data):
    if data[:4] == b"RIFF":
        with wave.open(io.BytesIO(data)) as w:
            assert w.getframerate() == RATE and w.getsampwidth() == 2 and w.getnchannels() == 1
            data = w.readframes(w.getnframes())
    s = list(struct.unpack(f"<{len(data) // 2}h", data))
    # trim edge silence so turn timings are exact
    loud = [i for i, v in enumerate(s) if abs(v) > 600]
    return s[max(0, loud[0] - 1200):loud[-1] + 2400] if loud else s


def main():
    os.makedirs("out", exist_ok=True)
    out, timings = [], []
    for turn in SCENE["turns"]:
        sp = turn["speaker"]
        out += [0] * int(turn["gap"] * RATE)
        clip = tts(sp, turn["text"], turn.get("style", ""))
        start = len(out) / RATE
        out += clip
        timings.append({"speaker": sp.lower(), "start": round(start, 3), "end": round(len(out) / RATE, 3)})
    out += [0] * int(SCENE["tail"] * RATE)
    with wave.open("out/dialogue.wav", "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(struct.pack(f"<{len(out)}h", *out))
    json.dump({"turns": timings, "dur": round(len(out) / RATE, 3)}, open("out/timings.json", "w"), indent=1)
    print(json.dumps(timings))


if __name__ == "__main__":
    main()
