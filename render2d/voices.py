"""Voice a scene with Gemini TTS (free tier). Needs GEMINI_API_KEY (GitHub secret). Writes out/dialogue.wav + out/timings.json."""
import base64, io, json, os, struct, sys, urllib.error, urllib.request, wave

KEY = os.environ["GEMINI_API_KEY"]
MODELS = ["gemini-3.8-flash-tts", "gemini-3.1-flash-tts-preview"]  # newest first; preview has the documented free tier
VOICES = {"Ryze": "Algenib", "Pip": "Puck"}
STYLE = {
    "Ryze": "gravelly old Southern drill sergeant, slow lazy drawl, weary and deadpan, not yelling",
    "Pip": "sweet, innocent and a little dopey, happily oblivious, slightly slow",
}
# shortcut: scene turns are hard-coded for the test scene, move to a scene file when Studio has more than one.
TURNS = [
    ("Ryze", "Pip. <short pause> The war's been over six DAMN years. <sigh> Nobody's comin' for us.", ""),
    ("Pip", "That's okay, sir! I wrote my mom.", "cheerful"),
    ("Ryze", "...And?", "flat and suspicious"),
    ("Pip", "She wrote back! <short pause> \"Who the HELL is this?\"", "proud and excited, then reading the letter out loud"),
]
GAPS = [0.7, 0.45, 1.0, 0.45]  # silence before each turn (comedic timing lives here)
TAIL = 3.4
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
    for model in MODELS:
        req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/interactions",
                                     data=json.dumps({"model": model, **body}).encode(),
                                     headers={"x-goog-api-key": KEY, "Content-Type": "application/json"})
        try:
            resp = json.load(urllib.request.urlopen(req, timeout=120))
        except urllib.error.HTTPError as e:
            last = f"{model}: {e.code} {e.read().decode()[:400]}"
            print(last, file=sys.stderr)
            continue
        audio = [c for s in resp.get("steps", []) if s.get("type") == "model_output"
                 for c in s.get("content", []) if c.get("type") == "audio"]
        if audio:
            print("voiced with", model)
            return pcm(base64.b64decode(audio[-1]["data"]))
        last = f"{model}: no audio in response {json.dumps(resp)[:400]}"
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
    for (sp, text, extra), gap in zip(TURNS, GAPS):
        out += [0] * int(gap * RATE)
        clip = tts(sp, text, extra)
        start = len(out) / RATE
        out += clip
        timings.append({"speaker": sp.lower(), "start": round(start, 3), "end": round(len(out) / RATE, 3)})
    out += [0] * int(TAIL * RATE)
    with wave.open("out/dialogue.wav", "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(struct.pack(f"<{len(out)}h", *out))
    json.dump({"turns": timings, "dur": round(len(out) / RATE, 3)}, open("out/timings.json", "w"), indent=1)
    print(json.dumps(timings))


if __name__ == "__main__":
    main()
