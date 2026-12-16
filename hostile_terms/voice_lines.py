"""Voices every line in an episode file (hostile_terms/<EP>.json, EP from hostile_terms/current.txt) with Gemini TTS: one request per pair of characters (3 total), then cuts each
request's audio into its lines at the longest pauses. Writes hostile_terms/out/<id>.wav (+ raw pair files)."""
import base64, json, os, sys, wave
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "show"))
import make_episode as me

HERE = os.path.dirname(os.path.abspath(__file__))
EP = open(os.path.join(HERE, "current.txt")).read().strip()
OUT = me.OUT = os.path.join(HERE, "out")
os.makedirs(OUT, exist_ok=True)
cfg = json.load(open(os.path.join(HERE, EP + ".json")))
key = os.environ["GEMINI_API_KEY"]
# Lucas's voice picks (Dec 10): each pair always uses the same model, so every character sounds the same in every episode.
# "old" = the generateContent multi-speaker call; "new" = the interactions call with per-line style. Never swap in another model:
# if the locked one is out of quota, that pair fails and gets retried later.
LOCK = {"Ryze_Pip": ("old", "gemini-3.1-flash-tts-preview"), "Pip": ("old", "gemini-3.1-flash-tts-preview"), "Ryze": ("old", "gemini-3.1-flash-tts-preview"), "Fitz_Zane": ("new", "gemini-3.8-flash-tts"), "Brick_Jett": ("new", "gemini-3.8-flash-tts")}


def voice_old(turns, hosts, model):
    direction = "; ".join(f"{s}: {cfg['style'][s]}" for s in hosts)
    text = (f"Read this scene as a bone-dry deadpan comedy over helmet radios: deliberate, unhurried, with real weight and a clear pause between lines; plain human timing, no sing-song AI cadence. Voices - {direction}\n\n"
            + "\n".join((f"{t['speaker']}: " if len(hosts) > 1 else "") + t['text'] for t in turns))
    body = {"contents": [{"parts": [{"text": text}]}],
            "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"multiSpeakerVoiceConfig": {"speakerVoiceConfigs": [
                {"speaker": s, "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": v}}} for s, v in hosts.items()]}}}}
    if len(hosts) == 1:  # a character recorded alone (Pip without Ryze, so Ryze's accent can't rub off on him)
        body["generationConfig"]["speechConfig"] = {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": next(iter(hosts.values()))}}}
    resp = me.gemini(f"models/{model}:generateContent", body, key)
    return base64.b64decode(resp["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])

failed = []

if cfg.get("solo"):  # one request per line, each with its own acting note: no cutting apart, no drift between lines
    TAKES = cfg.get("takes", 1)
    ONLY = set(cfg.get("only", []))  # a redo: just these "<line>#<take>" requests
    for lid, spk, text, note in cfg["lines"]:
        name = next(("_".join(p) for p in cfg["pairs"] if spk in p), spk)
        kind, model = cfg.get("lock", {}).get(name) or LOCK.get(name) or LOCK[spk]
        style = cfg["style"][spk]
        human = cfg.get("delivery", "Plain human timing, never sing-song or announcer-like.")  # per-episode extra direction for natural, non-AI delivery
        for take in range(1, TAKES + 1):
            if ONLY and f"{lid}#{take}" not in ONLY:
                continue
            try:
                if kind == "old":
                    body = {"contents": [{"parts": [{"text": f"Say this line as {spk}, a character in a dry comedy, speaking over a helmet radio. Voice: {style} How to say this line: {note}. {human}\n\n{text}"}]}],
                            "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": cfg["voices"][spk]}}}}}
                    resp = me.gemini(f"models/{model}:generateContent", body, key)
                    pcm = base64.b64decode(resp["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
                else:
                    me.TTS_MODELS = [model]
                    pair = next((p for p in cfg["pairs"] if spk in p), [spk])  # this call needs 2-10 voices listed, so the partner's voice rides along unused
                    pcm = me.voice([{"speaker": spk, "text": text, "style": f"{style} How to say this line: {note}. {human}"}], key, hosts={s: cfg["voices"][s] for s in pair})
            except Exception as e:
                print(lid, take, model, "failed:", str(e)[:600].replace("\n", " "), file=sys.stderr)
                failed.append(f"{lid}#{take}")
                continue
            with wave.open(os.path.join(OUT, f"raw_{lid}_t{take}.wav"), "wb") as w:
                w.setnchannels(1), w.setsampwidth(2), w.setframerate(me.RATE), w.writeframes(pcm)
            print(lid, spk, "take", take, "ok", round(len(pcm) / 2 / me.RATE, 1), "s")
    if failed:
        print("failed:", " ".join(failed), file=sys.stderr)
    sys.exit(0)

TAKES = cfg.get("takes", 1)  # several takes per pair: the best-matching one is picked afterwards by ear-matching against the reference voices
CHUNK = cfg.get("chunk", 0)  # with takes: lines per request; long requests drift (a voice changes partway through)
jobs = []
for p in cfg["pairs"]:
    pl = [l for l in cfg["lines"] if l[1] in p]
    parts = [pl[i:i + CHUNK] for i in range(0, len(pl), CHUNK)] if CHUNK and TAKES > 1 else [pl]
    jobs += [(p, c, part, k) for c, part in enumerate(parts, 1) for k in range(1, TAKES + 1)]
ONLY = set(cfg.get("only", []))  # a redo after a failed run: just these "Pair#chunk#take" requests, so nothing already recorded is paid for twice
if ONLY:
    jobs = [j for j in jobs if f"{'_'.join(j[0])}#{j[1]}#{j[3]}" in ONLY]
for pair, chunk, lines, take in jobs:
    turns = [{"speaker": s, "text": t, "style": cfg["style"][s]} for _, s, t in lines]
    hosts, name = {s: cfg["voices"][s] for s in pair}, "_".join(pair)
    kind, model = cfg.get("lock", {}).get(name) or LOCK[name]  # an audition file may try another model
    try:
        if kind == "old":
            pcm = voice_old(turns, hosts, model)
        else:
            me.TTS_MODELS = [model]
            pcm = me.voice(turns, key, hosts=hosts)
    except Exception as e:
        print(name, take, model, "failed:", str(e)[:900].replace("\n", " "), file=sys.stderr)
        failed.append(f"{name}#{chunk}#{take}")
        continue
    if TAKES > 1:  # just keep each take's recording; it gets cut after the best take is chosen
        with wave.open(os.path.join(OUT, f"raw_{name}_c{chunk}_t{take}.wav"), "wb") as w:
            w.setnchannels(1), w.setsampwidth(2), w.setframerate(me.RATE), w.writeframes(pcm)
        print(name, "chunk", chunk, "take", take, "ok", round(len(pcm) / 2 / me.RATE, 1), "s")
        continue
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
if failed:
    if TAKES == 1 or any(all(f"{n}#{c}#{k}" in failed for k in range(1, TAKES + 1) if not ONLY or f"{n}#{c}#{k}" in ONLY) for n, c in {("_".join(p), c) for p, c, _, _ in jobs}):
        sys.exit("no audio for " + ", ".join(failed))
    print("some takes failed (others came through):", ", ".join(failed), file=sys.stderr)
