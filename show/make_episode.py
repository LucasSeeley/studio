"""Make one episode of the morning gaming show.

Gaming news RSS -> Gemini writes a two-host script -> Gemini TTS voices it in a few chunks -> out/episode.mp3.
Needs GEMINI_API_KEY. Optional FOCUS: comma-separated keywords for the lead story (e.g. "GTA VI, GTA 6").
Optional TOPIC (+ ANGLE): a special episode all about one subject, researched with Google Search first.
Without TOPIC, show/plan.json can set one for today's date (Eastern): {"YYYY-MM-DD": {"topic": ..., "angle": ...}}.
Writes out/episode.mp3, out/episode.json ({title, summary, duration}) and out/timeline.json
(which host is on camera when, for the app's video of the hosts)."""
import base64, email.utils, html, io, json, os, re, subprocess, sys, time, urllib.error, urllib.parse, urllib.request, wave
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

SHOW = "Lucky & Ace"
# hosts named by Lucas; voices picked from the lineup (pair 4)
HOSTS = {"Lucky": "Enceladus", "Ace": "Orus"}
PERSONA = {  # first host: Caboose-style; second: Church/Tucker-style
    "Lucky": ("sweet, slow and sincere, a little dim and easily delighted, like a big friendly kid who means every word",
             "a lovable, simple-minded sweetheart who misunderstands things, takes everything literally and says oddly profound or baffling stuff"),
    "Ace": ("sarcastic, cocky and exasperated, deadpan, laid-back until he snaps",
             "a sarcastic, cocky, easily exasperated guy who's actually into games, roasts his co-host and loses patience with him"),
}
TEXT_MODELS = ["gemini-3.5-flash", "gemini-flash-latest", "gemini-flash-lite-latest"]  # if one is rate limited, try the next
TTS_MODELS = ["gemini-3.8-flash-tts", "gemini-3.1-flash-tts-preview"]  # first is what Studio's voice tests used
RATE = 24000
WORDS = 2200  # ~15 minutes of talk
CHUNK_WORDS = 480  # free tier allows ~10 voice requests a day; this makes ~5 per episode
FEEDS = [
    "https://www.gamespot.com/feeds/news/",
    "https://www.pcgamer.com/rss/",
    "https://www.eurogamer.net/feed",
    "https://www.videogameschronicle.com/feed/",
    "https://www.polygon.com/rss/index.xml",
    "https://feeds.feedburner.com/ign/games-all",
]
UA = {"User-Agent": "Mozilla/5.0 (StudioShow; +https://github.com/LucasSeeley)"}
OUT = os.path.join(os.path.dirname(__file__), "out")


def strip_html(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()


def parse_feed(xml_bytes):
    """RSS or Atom -> [{title, text, when}] (when may be None)."""
    root, items = ET.fromstring(xml_bytes), []
    for it in root.iter():
        tag = it.tag.split("}")[-1]
        if tag not in ("item", "entry"):
            continue
        get = lambda name: next((c for c in it if c.tag.split("}")[-1] == name), None)
        title = get("title")
        desc = get("description") if get("description") is not None else get("summary")
        date = get("pubDate") if get("pubDate") is not None else get("updated")
        when = None
        if date is not None and date.text:
            try:
                when = email.utils.parsedate_to_datetime(date.text)
            except (TypeError, ValueError):
                try:
                    when = datetime.fromisoformat(date.text.strip().replace("Z", "+00:00"))
                except ValueError:
                    pass
        if title is not None and title.text:
            items.append({"title": strip_html(title.text), "text": strip_html(desc.text if desc is not None else "")[:400], "when": when})
    return items


def news(focus):
    cutoff, seen, out = datetime.now(timezone.utc) - timedelta(hours=48), set(), []
    for url in FEEDS:
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
                items = parse_feed(r.read())
        except Exception as e:  # one dead feed shouldn't kill the show
            print(f"feed skipped: {url}: {e}", file=sys.stderr)
            continue
        for it in items:
            key = it["title"].lower()
            if key in seen or (it["when"] and it["when"].astimezone(timezone.utc) < cutoff):
                continue
            seen.add(key)
            out.append(it)
    terms = [t.strip().lower() for t in focus.split(",") if t.strip()]
    hit = lambda it: any(t in (it["title"] + " " + it["text"]).lower() for t in terms)
    out.sort(key=lambda it: (not hit(it), -(it["when"].timestamp() if it["when"] else 0)))
    return out[:45], [it for it in out if terms and hit(it)]


def gemini(path, body, key, tries=8):
    for _ in range(tries):
        req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/" + path, data=json.dumps(body).encode(),
                                     headers={"x-goog-api-key": key, "Content-Type": "application/json"})
        try:
            return json.load(urllib.request.urlopen(req, timeout=300))
        except urllib.error.HTTPError as e:
            msg = f"{e.code} {e.read().decode()[:400]}"
            m = re.search(r"retry in (\d+)(?:\.\d+)?s\b", msg)
            if e.code == 429 and m:  # per-minute limit: wait; a daily limit has no short retry
                time.sleep(int(m.group(1)) + 2)
                continue
            if e.code in (500, 503):  # "high demand" or text-instead-of-audio: temporary
                time.sleep(20)
                continue
            raise RuntimeError(msg)
    raise RuntimeError("Gemini kept refusing (rate limited)")


def write(body, key):
    """Text call that moves to the next model when one is rate limited or missing."""
    err = None
    for model in TEXT_MODELS:
        try:
            return gemini(f"models/{model}:generateContent", body, key, tries=4)
        except RuntimeError as e:
            if not any(x in str(e) for x in ("429", "kept refusing", "404")):
                raise
            print(f"{model} unavailable, trying next: {str(e)[:120]}", file=sys.stderr)
            err = e
    raise err


def planned(day, path=os.path.join(os.path.dirname(__file__), "plan.json")):
    """Today's planned special from plan.json: {topic, angle, espn?, news?}, or {} if none."""
    try:
        entry = json.load(open(path)).get(day) or {}
    except (OSError, ValueError):
        entry = {}
    return entry if entry.get("topic", "").strip() else {}


NOISE = {"links", "logo", "logos", "uid", "$ref", "href", "images", "image", "headshot", "guid", "color", "alternateColor", "flag"}


def prune(x, depth=0):
    """Drop links, logos and ids from a JSON blob so only the readable facts are left."""
    if depth > 12:
        return None
    if isinstance(x, dict):
        return {k: prune(v, depth + 1) for k, v in x.items() if k not in NOISE}
    if isinstance(x, list):
        return [prune(v, depth + 1) for v in x[:40]]
    return x


def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read()


def sources(plan):
    """Raw material for a special: ESPN's game data (if the plan names an event) and the latest headlines."""
    out = []
    if plan.get("espn"):  # e.g. "football/college-football/401858291"
        sport, event = plan["espn"].rsplit("/", 1)
        data = json.loads(fetch(f"https://site.api.espn.com/apis/site/v2/sports/{sport}/summary?event={event}"))
        keep = ["header", "gameInfo", "pickcenter", "odds", "injuries", "leaders", "lastFiveGames", "predictor",
                "seasonseries", "againstTheSpread", "standings", "news", "article"]
        out.append(("ESPN game data", json.dumps(prune({k: data[k] for k in keep if k in data}), separators=(",", ":"))[:90000]))
    if plan.get("news"):
        q = urllib.parse.quote(plan["news"])
        items = parse_feed(fetch(f"https://news.google.com/rss/search?q={q}&hl=en-US&gl=US&ceid=US:en"))[:30]
        out.append(("Latest headlines", "\n".join(f"- {it['title']} ({it['when'].date() if it['when'] else 'undated'})" for it in items)))
    return out


def research(topic, plan, key):
    """A factual brief on the topic, written only from the sources gathered. Returns (brief, source names)."""
    today = datetime.now(ZoneInfo("America/New_York")).strftime("%A, %B %-d, %Y")
    got = sources(plan)
    if not got:
        raise RuntimeError("no research sources set for this special (plan needs espn and/or news)")
    material = "\n\n".join(f"=== {name} ===\n{text}" for name, text in got)
    prompt = f"""Today is {today}. Two podcast hosts are doing a whole episode on: {topic}
From ONLY the source material below, write a detailed factual brief for them: when and where it happens (kickoff time in Eastern, TV/streaming),
records/rankings and form, recent results, key players and their stats, injuries or absences, the big storylines and what's at stake,
history between the teams, betting lines and predictions, and any fun facts the material contains.
Specific numbers and names. Don't add anything the material doesn't say; if something important isn't in it, say it's unknown.

{material}"""
    out = write({"contents": [{"role": "user", "parts": [{"text": prompt}]}]}, key)
    brief = "".join(p.get("text", "") for p in out["candidates"][0]["content"]["parts"]).strip()
    if len(brief.split()) < 150:
        raise RuntimeError("research brief came back too thin")
    return brief, [name for name, _ in got]


def write_special(topic, angle, brief, key):
    today = datetime.now(ZoneInfo("America/New_York")).strftime("%A, %B %-d, %Y")
    a, b = HOSTS
    prompt = f"""You write a special episode of "{SHOW}", a podcast for {today}, hosted by two buddies, {a} and {b}.
They're two guys hanging out talking: relaxed, natural banter, real opinions, and now and then a funny bit or running joke.
{a} is {PERSONA[a][1]}. {b} is {PERSONA[b][1]}. Adult humor and swearing are fine. Nothing forced, no catchphrases.
This whole episode is about: {topic}
{angle}
Go deep on it using the research brief below. Every fact, number, name, date and stat must come from the brief; never invent any. Opinions, predictions and hot takes are fine as long as they're clearly theirs.
About {WORDS} words total. Start with a quick hello and the date, end with a quick sign-off.

Research brief:
{brief}

Return JSON: {{"title": "<short episode title>", "summary": "<one sentence>", "turns": [{{"speaker": "{a}" or "{b}", "text": "<what they say>"}}]}}"""
    return script_from(prompt, key)


def write_script(items, lead, focus, key):
    today = datetime.now(timezone.utc).strftime("%A, %B %-d, %Y")
    a, b = HOSTS
    brief = "\n".join(f"- {it['title']}: {it['text']}" for it in items)
    lead_note = (f"Open with the lead story about {focus}. Spend the first third of the show on it, using only the facts in the news below."
                 if lead else (f"There's no fresh news about {focus} below, so don't make any up; open with the biggest story instead." if focus else ""))
    prompt = f"""You write "{SHOW}", a daily gaming news podcast for {today}, hosted by two buddies, {a} and {b}.
They're two guys hanging out talking games: relaxed, natural banter, real opinions, and now and then a funny bit or running joke.
{a} is {PERSONA[a][1]}. {b} is {PERSONA[b][1]}. Adult humor and swearing are fine. Nothing forced, no catchphrases, no reading headlines.
{lead_note}
Cover the most interesting stories from today's news below. Say everything in your own words. Never invent facts, dates, prices or quotes that aren't in the news; if something isn't known, they can say so or speculate clearly as opinion.
About {WORDS} words total. Start with a quick hello and the date, end with a quick sign-off.

Today's news:
{brief}

Return JSON: {{"title": "<short episode title>", "summary": "<one sentence>", "turns": [{{"speaker": "{a}" or "{b}", "text": "<what they say>"}}]}}"""
    return script_from(prompt, key)


def script_from(prompt, key):
    for _ in range(2):
        out = write({
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"responseMimeType": "application/json", "temperature": 1.0},
        }, key)
        text = "".join(p.get("text", "") for p in out["candidates"][0]["content"]["parts"])
        script = json.loads(text[text.find("{"): text.rfind("}") + 1])
        script["turns"] = [t for t in script.get("turns", []) if t.get("speaker") in HOSTS and t.get("text", "").strip()]
        if sum(len(t["text"].split()) for t in script["turns"]) >= WORDS * 0.6:
            return script
        prompt += "\n\nYour last script was far too short. Write the full length."
    raise RuntimeError("script came back too short twice")


def chunks(turns, limit=CHUNK_WORDS):
    """Group whole turns into chunks of about `limit` words, never splitting a turn."""
    out, cur, n = [], [], 0
    for t in turns:
        w = len(t["text"].split())
        if cur and n + w > limit:
            out.append(cur)
            cur, n = [], 0
        cur.append(t)
        n += w
    return out + ([cur] if cur else [])


def voice(chunk, key, hosts=HOSTS):
    content = [{"type": "text", "text": t["text"], "annotations": [{
        "type": "speech_metadata", "speaker": t["speaker"],
        "style": t.get("style") or PERSONA.get(t["speaker"], ("relaxed, natural podcast conversation between friends",))[0]}]} for t in chunk]
    last = None
    for model in TTS_MODELS:
        body = {"model": model, "input": [{"type": "user_input", "content": content}], "response_format": {"type": "audio"},
                "generation_config": {"speech_config": {"speakers": [{"speaker": s, "voice": v} for s, v in hosts.items()]}}}
        try:
            resp = gemini("interactions", body, key)
        except RuntimeError as e:
            last = e
            continue
        audio = [c for s in resp.get("steps", []) if s.get("type") == "model_output" for c in s.get("content", []) if c.get("type") == "audio"]
        data = audio[-1]["data"] if audio else (resp.get("output_audio") or {}).get("data")
        if not data:
            last = RuntimeError("no audio in reply: " + json.dumps(resp)[:300])
            continue
        raw = base64.b64decode(data)
        if raw[:4] == b"RIFF":
            with wave.open(io.BytesIO(raw)) as w:
                assert w.getframerate() == RATE and w.getsampwidth() == 2 and w.getnchannels() == 1
                raw = w.readframes(w.getnframes())
        return raw
    raise last


LAUGH = re.compile(r"\b(?:ha(?:ha)+|laugh(?:s|ing)?|lol)\b", re.I)
MIN_SHOT = 1.5  # shorter turns don't get their own camera shot


def pauses(pcm):
    """The quiet gaps in a voiced chunk, as (start, end) seconds."""
    path = os.path.join(OUT, "chunk.wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(RATE), w.writeframes(pcm)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "silencedetect=noise=-38dB:d=0.15", "-f", "null", "-"],
                       capture_output=True, text=True)
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    return list(zip(starts, ends))


def turn_times(words, dur, gaps):
    """Start time of each turn in a voiced chunk: split its length by word count, then move each to the nearest pause."""
    total = sum(words) or 1
    starts, acc = [0.0], 0
    for w in words[:-1]:
        acc += w
        est = dur * acc / total
        mids = [(a + b) / 2 for a, b in gaps if abs((a + b) / 2 - est) <= 2.0 and (a + b) / 2 > starts[-1] + 0.3]
        starts.append(min(mids, key=lambda m: abs(m - est)) if mids else max(est, starts[-1] + 0.3))
    return starts


def shots(turns):
    """Camera shots from (start, speaker, text) turns: whoever's talking gets their clip (two versions, alternating),
    laughs get the laugh clip, and very short turns stay on the shot before."""
    out, used = [], {}
    for i, (t, speaker, text) in enumerate(turns):
        end = turns[i + 1][0] if i + 1 < len(turns) else t + 99
        kind = "laugh" if LAUGH.search(text) else speaker.lower()
        if out and (end - t < MIN_SHOT or out[-1]["kind"] == kind):
            continue
        n = used.get(kind, 0)
        used[kind] = n + 1
        out.append({"t": round(t, 2), "kind": kind, "clip": kind if kind == "laugh" else f"{kind}{n % 2 + 1}"})
    return [{"t": s["t"], "clip": s["clip"]} for s in out]


def main():
    key, focus = os.environ["GEMINI_API_KEY"], os.environ.get("FOCUS", "").strip()
    plan = {"topic": os.environ.get("TOPIC", "").strip(), "angle": os.environ.get("ANGLE", "").strip(), "news": os.environ.get("TOPIC", "").strip()}
    if not plan["topic"]:
        plan = planned(datetime.now(ZoneInfo("America/New_York")).strftime("%Y-%m-%d"))
    if plan:
        brief, used = research(plan["topic"], plan, key)
        print(f"research: {len(brief.split())} words from {', '.join(used)}", file=sys.stderr)
        if os.environ.get("DRY_RUN") == "true":
            print(brief, file=sys.stderr)
            return
        script = write_special(plan["topic"], plan.get("angle", ""), brief, key)
    else:
        items, lead = news(focus)
        if len(items) < 5:
            sys.exit("not enough news came in from the feeds")
        script = write_script(items, lead, focus, key)
    parts = chunks(script["turns"])
    print(f"script: {sum(len(t['text'].split()) for t in script['turns'])} words, {len(parts)} voice chunks", file=sys.stderr)
    os.makedirs(OUT, exist_ok=True)
    gap = b"\0\0" * int(RATE * 0.25)
    voiced = [voice(c, key) for c in parts]
    pcm = gap.join(voiced)
    try:
        turns, offset = [], 0.0
        for c, raw in zip(parts, voiced):
            dur = len(raw) / 2 / RATE
            for t, turn in zip(turn_times([len(x["text"].split()) for x in c], dur, pauses(raw)), c):
                turns.append((offset + t, turn["speaker"], turn["text"]))
            offset += dur + len(gap) / 2 / RATE
        json.dump({"shots": shots(turns)}, open(os.path.join(OUT, "timeline.json"), "w"))
    except Exception as e:  # the video is extra: never lose the episode over it
        print(f"no video timeline: {e}", file=sys.stderr)
    wav = os.path.join(OUT, "episode.wav")
    with wave.open(wav, "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(RATE), w.writeframes(pcm)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-b:a", "64k", os.path.join(OUT, "episode.mp3")], check=True)
    meta = {"title": script.get("title") or SHOW, "summary": script.get("summary", ""), "duration": round(len(pcm) / 2 / RATE)}
    json.dump(meta, open(os.path.join(OUT, "episode.json"), "w"))
    print(json.dumps(meta), file=sys.stderr)


if __name__ == "__main__":
    main()
