"""Make one episode of the morning gaming show.

Gaming news RSS -> Gemini writes a two-host script -> Gemini TTS voices it in a few chunks -> out/episode.mp3.
Needs GEMINI_API_KEY. Optional FOCUS: comma-separated keywords for the lead story (e.g. "GTA VI, GTA 6").
Optional TOPIC (+ ANGLE): a special episode all about one subject, researched with Google Search first.
Without TOPIC, show/plan.json can set one for today's date (Eastern): {"YYYY-MM-DD": {"topic": ..., "angle": ...}}.
Writes out/episode.mp3 and out/episode.json ({title, summary, duration})."""
import base64, email.utils, html, io, json, os, re, subprocess, sys, time, urllib.error, urllib.request, wave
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
TEXT_MODEL = "gemini-3.5-flash"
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


def planned(day, path=os.path.join(os.path.dirname(__file__), "plan.json")):
    """Today's planned special (topic, angle) from plan.json, or ("", "")."""
    try:
        entry = json.load(open(path)).get(day) or {}
    except (OSError, ValueError):
        entry = {}
    return entry.get("topic", "").strip(), entry.get("angle", "").strip()


def research(topic, key):
    """A factual brief on the topic, from Google Search via Gemini. Returns (brief, source urls)."""
    today = datetime.now(ZoneInfo("America/New_York")).strftime("%A, %B %-d, %Y")
    prompt = f"""Today is {today}. Research this thoroughly with Google Search, using the newest sources: {topic}
Write a detailed factual brief for two podcast hosts covering it in depth: when and where it happens (with time and TV/streaming if it's an event),
who's involved, current records/standings and form, recent results, key people and their stats, injuries or absences, the big storylines and what's at stake,
history between the sides, odds or expert predictions if they exist, and any fun facts or trivia.
Facts only, with specific numbers and names. Say plainly when something isn't known yet. Name the outlet each key fact comes from."""
    out = gemini(f"models/{TEXT_MODEL}:generateContent", {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "tools": [{"google_search": {}}],
    }, key)
    cand = out["candidates"][0]
    brief = "".join(p.get("text", "") for p in cand["content"]["parts"]).strip()
    urls = [c["web"]["uri"] for c in cand.get("groundingMetadata", {}).get("groundingChunks", []) if c.get("web")]
    if len(brief.split()) < 150 or not urls:
        raise RuntimeError("research came back too thin or without sources")
    return brief, urls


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
        out = gemini(f"models/{TEXT_MODEL}:generateContent", {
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


def main():
    key, focus = os.environ["GEMINI_API_KEY"], os.environ.get("FOCUS", "").strip()
    topic, angle = os.environ.get("TOPIC", "").strip(), os.environ.get("ANGLE", "").strip()
    if not topic:
        topic, angle = planned(datetime.now(ZoneInfo("America/New_York")).strftime("%Y-%m-%d"))
    if topic:
        brief, urls = research(topic, key)
        print(f"research: {len(brief.split())} words from {len(urls)} sources", file=sys.stderr)
        script = write_special(topic, angle, brief, key)
    else:
        items, lead = news(focus)
        if len(items) < 5:
            sys.exit("not enough news came in from the feeds")
        script = write_script(items, lead, focus, key)
    parts = chunks(script["turns"])
    print(f"script: {sum(len(t['text'].split()) for t in script['turns'])} words, {len(parts)} voice chunks", file=sys.stderr)
    gap = b"\0\0" * int(RATE * 0.25)
    pcm = gap.join(voice(c, key) for c in parts)
    os.makedirs(OUT, exist_ok=True)
    wav = os.path.join(OUT, "episode.wav")
    with wave.open(wav, "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(RATE), w.writeframes(pcm)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-b:a", "64k", os.path.join(OUT, "episode.mp3")], check=True)
    meta = {"title": script.get("title") or SHOW, "summary": script.get("summary", ""), "duration": round(len(pcm) / 2 / RATE)}
    json.dump(meta, open(os.path.join(OUT, "episode.json"), "w"))
    print(json.dumps(meta), file=sys.stderr)


if __name__ == "__main__":
    main()
