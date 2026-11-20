import json, os, sys

sys.path.insert(0, os.path.dirname(__file__))
from feed import add
from make_episode import chunks, parse_feed, planned, strip_html

assert strip_html("<p>GTA &amp; more</p>\n  news") == "GTA & more news"

rss = b"""<rss><channel><item><title>GTA VI date</title><description>&lt;b&gt;Big&lt;/b&gt; news</description>
<pubDate>Thu, 05 Nov 2026 12:00:00 +0000</pubDate></item></channel></rss>"""
it = parse_feed(rss)[0]
assert it["title"] == "GTA VI date" and it["text"] == "Big news" and it["when"].year == 2026
atom = b"""<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Patch</title><summary>Notes</summary><updated>2026-11-05T10:00:00Z</updated></entry></feed>"""
assert parse_feed(atom)[0]["title"] == "Patch"

turns = [{"speaker": "Nate", "text": "word " * 300}, {"speaker": "Cole", "text": "word " * 300}, {"speaker": "Nate", "text": "hi"}]
assert [len(c) for c in chunks(turns, 480)] == [1, 2]

eps = add("not json", {"title": "T", "summary": "S", "duration": 900}, "2026-11-06")
assert eps[0]["url"] == "ep/2026-11-06.mp3" and len(eps) == 1
assert len(add(json.dumps(eps), {"title": "T2", "summary": "", "duration": 1}, "2026-11-07")) == 2
assert len(add(json.dumps(eps), {"title": "T3", "summary": "", "duration": 1}, "2026-11-06")) == 1  # same day replaces
import tempfile
with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
    json.dump({"2026-11-07": {"topic": "ND game", "angle": "fans"}}, f)
assert planned("2026-11-07", f.name) == {"topic": "ND game", "angle": "fans"}
assert planned("2026-11-08", f.name) == {}
assert planned("2026-11-07", "/nonexistent.json") == {}
from make_episode import prune
assert prune({"a": 1, "links": [1], "b": [{"logo": "x", "c": 2}]}) == {"a": 1, "b": [{"c": 2}]}
from make_episode import shots, turn_times
assert turn_times([10, 10], 10.0, [(4.6, 5.2)]) == [0.0, 4.9]  # snaps to the pause
assert turn_times([10, 10], 10.0, []) == [0.0, 5.0]
sh = shots([(0, "Lucky", "hi there"), (5, "Ace", "ok"), (5.5, "Lucky", "yes"), (9, "Ace", "hahaha good one"), (12, "Lucky", "more")])
assert [s["clip"] for s in sh] == ["lucky1", "laugh", "lucky2"], sh  # the 0.5s "ok" stays on Lucky
sh = shots([(0, "Ace", "a"), (3, "Lucky", "b"), (6, "Ace", "c"), (9, "Lucky", "d"), (12, "Ace", "e")])
assert [s["clip"] for s in sh] == ["ace1", "lucky1", "ace2", "lucky2", "ace1"], sh
print("ok")
