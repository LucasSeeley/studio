"""Hostile Terms 2D test: timing, keyframes and spring-smoothed animation channels."""
import json, math, os, re

FPS = 30
DUR = 15.8

# Dialogue: (speaker, start, end, text). Times are estimates until real voice audio drops in;
# shortcut: word timings are evenly spread over each phrase, swap for audio-envelope when voices exist.
LINES = [
    ("ryze", 0.7, 1.1, "Pip."),
    ("ryze", 1.4, 3.0, "The war's been over six damn years."),
    ("ryze", 3.7, 4.8, "Nobody's comin' for us."),
    ("pip", 5.3, 6.3, "That's okay, sir!"),
    ("pip", 6.5, 7.5, "I wrote my mom."),
    ("ryze", 8.6, 9.1, "...And?"),
    ("pip", 9.6, 10.6, "She wrote back!"),
    ("pip", 11.0, 12.4, "“Who the hell is this?”"),
]

# Caption groups shown on screen (speaker, start, end, text)
CAPTIONS = [
    ("ryze", 0.6, 3.25, "Pip. The war's been over six damn years."),
    ("ryze", 3.5, 5.0, "Nobody's comin' for us."),
    ("pip", 5.2, 7.8, "That's okay, sir! I wrote my mom."),
    ("ryze", 8.5, 9.4, "...And?"),
    ("pip", 9.5, 10.85, "She wrote back!"),
    ("pip", 10.95, 12.7, "“Who the hell is this?”"),
]

SHOTS = [  # (start, end, (cx, cy, zoom_start, zoom_end))
    (0.0, 9.45, (960, 560, 1.00, 1.06)),
    (9.45, 12.6, (1150, 545, 1.75, 1.80)),
    (12.6, DUR, (790, 545, 1.75, 1.85)),
]


def smoother(u):
    u = min(1.0, max(0.0, u))
    return u * u * u * (u * (u * 6 - 15) + 10)


def key(t, pts):
    if t <= pts[0][0]:
        return pts[0][1]
    for (t0, v0), (t1, v1) in zip(pts, pts[1:]):
        if t <= t1:
            return v0 + (v1 - v0) * smoother((t - t0) / (t1 - t0))
    return pts[-1][1]


def word_beats(speaker):
    beats = []
    for sp, t0, t1, text in LINES:
        if sp != speaker:
            continue
        words = re.findall(r"[A-Za-z']+", text)
        sylls = [max(1, len(re.findall(r"[aeiouy]+", w.lower()))) for w in words]
        total = sum(sylls)
        t = t0
        for w, s in zip(words, sylls):
            amp = 1.0 + 0.25 * (s - 1) + (0.5 if w.lower() in ("six", "damn", "nobody's", "back", "hell", "and") else 0)
            beats.append((t + 0.04, amp))
            t += (t1 - t0) * s / total
    return beats


def envelope(t, beats, width=0.07):
    return sum(a * math.exp(-((t - bt) / width) ** 2) for bt, a in beats)


def talking(t, speaker):
    return any(sp == speaker and t0 - 0.1 <= t <= t1 + 0.1 for sp, t0, t1, _ in LINES)


class Spring:
    """Second-order dynamics (f=frequency, z=damping, r=response) -> anticipation, overshoot, follow-through."""

    def __init__(self, f, z, r, x0):
        self.k1 = z / (math.pi * f)
        self.k2 = 1 / ((2 * math.pi * f) ** 2)
        self.k3 = r * z / (2 * math.pi * f)
        self.y, self.yd, self.xp = x0, 0.0, x0

    def step(self, x, T):
        xd = (x - self.xp) / T
        self.xp = x
        k2 = max(self.k2, T * T / 2 + T * self.k1 / 2, T * self.k1)
        self.y += T * self.yd
        self.yd += T * (x + self.k3 * xd - self.y - self.k1 * self.yd) / k2
        return self.y


RB = word_beats("ryze")
PB = word_beats("pip")

# Real voice audio (from voices.py) retimes the scene: design-time keyframes are warped onto the real turn
# boundaries, and head bobs follow the actual loudness of each speaker's line.
DESIGN_TURNS = [(0.7, 4.8), (5.3, 7.5), (8.6, 9.1), (9.6, 12.4)]
VOICED = os.path.exists("out/timings.json")
if VOICED:
    import numpy as np, wave
    _tm = json.load(open("out/timings.json"))
    _d = [0] + [x for p in DESIGN_TURNS for x in p] + [DUR]
    DUR = _tm["dur"]
    _r = [0] + [x for tr in _tm["turns"] for x in (tr["start"], tr["end"])] + [DUR]
    with wave.open("out/dialogue.wav") as w:
        _pcm = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
    _hop = 24000 // 120
    _rms = np.sqrt(np.convolve((_pcm[: len(_pcm) // _hop * _hop].reshape(-1, _hop) ** 2).mean(1), np.ones(6) / 6, "same"))
    _rms /= np.percentile(_rms[_rms > 0], 95) or 1
    # Finer warp: match each scripted phrase to a spoken segment (sighs/breaths <0.45s ignored).
    _speech = _rms > 0.03
    _knots = []
    _groups = []
    for sp, t0, t1, _ in LINES:  # consecutive lines by one speaker = one voiced turn
        if _groups and _groups[-1][0] == sp:
            _groups[-1][1].append((t0, t1))
        else:
            _groups.append((sp, [(t0, t1)]))
    assert [g[0] for g in _groups] == [tr["speaker"] for tr in _tm["turns"]]
    for tr, (_, phrases) in zip(_tm["turns"], _groups):
        a, b = int(tr["start"] * 120), int(tr["end"] * 120)
        edges = np.flatnonzero(np.diff(np.r_[0, _speech[a:b].astype(int), 0]))
        segs = [((s + a) / 120, (e + a) / 120) for s, e in zip(edges[::2], edges[1::2])]
        merged = []
        for s, e in segs:  # bridge tiny dropouts inside words
            if merged and s - merged[-1][1] < 0.35:
                merged[-1] = (merged[-1][0], e)
            else:
                merged.append((s, e))
        merged = [g for g in merged if g[1] - g[0] >= 0.45]
        if len(merged) == len(phrases):
            _knots += [(d, r) for (d0, d1), (r0, r1) in zip(phrases, merged) for d, r in ((d0, r0), (d1, r1))]
        else:
            _knots += [(phrases[0][0], tr["start"]), (phrases[-1][1], tr["end"])]
    _knots = [(0, 0)] + _knots + [(_d[-1], DUR)]
    _d, _r = [k[0] for k in _knots], [k[1] for k in _knots]
    assert all(x < y for x, y in zip(_d, _d[1:])) and all(x < y for x, y in zip(_r, _r[1:])), "warp not monotonic"


def warp(t):
    """real time -> design time"""
    return float(np.interp(t, _r, _d)) if VOICED else t


def talk_env(t, speaker):
    if not VOICED:
        return envelope(t, RB) if speaker == "ryze" else envelope(t, PB, 0.06)
    if not any(tr["speaker"] == speaker and tr["start"] <= t <= tr["end"] for tr in _tm["turns"]):
        return 0.0
    return 1.3 * float(min(1.4, _rms[min(len(_rms) - 1, int(t * 120))]))


def ryze_targets(t, e):
    breathe = math.sin(2 * math.pi * t / 3.6)
    return {
        "hip_x": 3 * math.sin(2 * math.pi * t / 5.3) + key(t, [(2.9, 0), (3.4, -4), (5.0, -1)]),
        "hip_y": key(t, [(2.9, 0), (3.35, 7), (4.9, 2), (12.9, 2), (13.5, 5)]),
        "spine": 0.05 + 0.03 * e + key(t, [(2.9, 0), (3.35, 0.08), (4.9, 0.03), (8.4, 0.03), (8.7, 0.09), (9.6, 0.03), (12.9, 0.03), (13.5, 0.07)]),
        "chest_b": breathe,
        "head": -0.03 + 0.12 * e + key(t, [(2.9, 0), (3.35, 0.12), (4.6, 0.02), (12.9, 0.02), (13.5, 0.10)]),
        "yaw": key(t, [(3.7, 0), (3.85, 0.22), (4.05, -0.12), (4.25, 0.18), (4.45, -0.06), (4.7, 0),
                        (13.6, 0), (14.6, 0.95)]),
        "rifle": 0.22 + key(t, [(2.9, 0), (3.35, 0.10), (5.0, 0.03)]) + 0.01 * breathe,
    }


def pip_targets(t, e):
    breathe = math.sin(2 * math.pi * t / 3.1 + 1.3)
    hand = [(0, (24, -196)), (6.45, (24, -196)), (6.8, (54, -290)), (7.5, (54, -290)), (8.0, (24, -196)),
            (9.45, (24, -196)), (9.62, (20, -180)), (9.95, (100, -350)), (10.85, (100, -350)),
            (11.1, (96, -300)), (12.3, (96, -300)), (12.6, (108, -340))]
    return {
        "hip_x": 2 * math.sin(2 * math.pi * t / 4.4 + 0.7),
        "hip_y": key(t, [(5.1, 0), (5.25, 6), (5.45, -7), (5.8, 0), (9.45, 0), (9.6, 8), (9.85, -9), (10.3, -2)]),
        "spine": 0.0 + 0.03 * e + key(t, [(9.6, 0), (9.9, -0.07), (10.9, -0.07), (11.1, 0.03), (12.3, 0.03), (12.6, -0.08)]),
        "chest_b": breathe,
        "head": -0.06 + 0.14 * e + key(t, [(4.6, 0), (5.0, 0.08), (5.3, -0.08), (6.4, 0), (9.6, 0), (9.9, -0.14), (10.85, -0.10),
                                             (11.1, 0.22), (12.3, 0.20), (12.6, -0.14)]),
        "yaw": key(t, [(9.6, 0), (9.95, 0.15), (10.85, 0.1), (11.1, 0), (12.3, 0), (12.6, 0.3)]),
        "hand_x": key(t, [(a, p[0]) for a, p in hand]),
        "hand_y": key(t, [(a, p[1]) for a, p in hand]),
        "hand_a": key(t, [(6.45, 1.3), (6.8, 0.25), (7.5, 0.25), (8.0, 1.3), (9.62, 1.4), (9.95, -1.2), (10.85, -1.2),
                          (11.1, 0.05), (12.3, 0.05), (12.6, -0.85)]),
        "far_arm": 0.12 + 0.05 * breathe + key(t, [(9.6, 0), (9.9, 0.25), (10.6, 0.1)]),
    }


SPRINGS = {
    "ryze": {"hip_x": (1.2, 0.9, 0), "hip_y": (1.8, 0.7, 0), "spine": (1.5, 0.75, 0), "chest_b": (2, 1, 0),
             "head": (3.2, 0.5, 1.0), "yaw": (2.6, 0.65, 0.5), "rifle": (2.2, 0.7, 0)},
    "pip": {"hip_x": (1.4, 0.8, 0), "hip_y": (3.0, 0.38, 0), "spine": (2.0, 0.55, 0), "chest_b": (2, 1, 0),
            "head": (3.4, 0.38, 1.2), "yaw": (2.6, 0.55, 0.5), "hand_x": (2.6, 0.55, 0.4), "hand_y": (2.6, 0.55, 0.4),
            "hand_a": (2.4, 0.6, 0.3), "far_arm": (1.6, 0.4, 0)},
}


def bake():
    """Return per-frame dict of {char: {channel: value}} after spring smoothing (4 substeps/frame)."""
    sub = 4
    T = 1.0 / (FPS * sub)
    fns = {"ryze": ryze_targets, "pip": pip_targets}
    springs = {c: {k: Spring(*p, fns[c](0, 0)[k]) for k, p in SPRINGS[c].items()} for c in fns}
    # antenna follow-through: lags behind Pip's head and hips
    ant = Spring(2.2, 0.25, 0, 0.0)
    frames = []
    n = int(DUR * FPS)
    for i in range(n):
        for s in range(sub):
            t = (i + (s + 1) / sub) / FPS
            vals = {}
            u = warp(t)
            for c, fn in fns.items():
                tg = fn(u, talk_env(t, c))
                vals[c] = {k: springs[c][k].step(tg[k], T) for k in tg}
            drive = vals["pip"]["head"] * 40 + vals["pip"]["hip_y"]
            ant_v = ant.step(drive, T)
        vals["pip"]["antenna"] = (drive - ant_v) * 0.03
        frames.append(vals)
    return frames


if __name__ == "__main__":
    f = bake()
    assert len(f) == int(DUR * FPS)
    for k in ("hand_x", "hand_y", "head"):
        assert all(math.isfinite(fr["pip"][k]) for fr in f), k
    print("ok", len(f), "frames")
