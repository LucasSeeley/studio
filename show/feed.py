"""Add today's episode to the show's episode list: feed.py <current episodes.json> <out/episode.json> <id> > new episodes.json
A missing or broken current list starts fresh."""
import json, sys
from datetime import datetime, timezone


def add(current, meta, ep_id):
    try:
        eps = json.loads(current)
        assert isinstance(eps, list)
    except (ValueError, AssertionError):
        eps = []
    entry = {**meta, "id": ep_id, "date": datetime.now(timezone.utc).isoformat(timespec="seconds"), "url": f"ep/{ep_id}.mp3"}
    # shortcut: keeps every episode (~7 MB each, ~140 fit in free KV storage); prune old ones when that gets close
    return [entry] + [e for e in eps if e.get("id") != ep_id]


if __name__ == "__main__":
    cur = open(sys.argv[1]).read() if len(sys.argv) > 1 else ""
    print(json.dumps(add(cur, json.load(open(sys.argv[2])), sys.argv[3])))
