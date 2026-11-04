"""Render the Hostile Terms test scene in RvB-style limited animation: held drawn poses that pop between beats,
helmets that bob on the voice, hard cuts between shots.
python episode.py          -> episode.mp4
python episode.py 5 12.5   -> stills at those seconds (/tmp/claude-0/ep_<t>.png)"""
import json, math, os, re, subprocess, sys, wave
import cairo
import numpy as np
from PIL import Image, ImageFilter
from poses import cut_sheet

FPS, W, H = 30, 1920, 1080
EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../series/hostile-terms/ep-test")
ART = os.path.join(EP, "art3")
TM = json.load(open("out/timings.json"))
DUR = TM["dur"]
TURNS = [(t["speaker"], t["start"], t["end"]) for t in TM["turns"]]
SCENE = json.load(open(os.path.join(EP, "scene.json")))
CAPS = [(sp, s, e, " ".join(re.sub(r"<[^>]*>", " ", t["text"]).split()))
        for t, (sp, s, e) in zip(SCENE["turns"], TURNS)]


def tt(i, frac=0.0):
    return TURNS[i][1] + frac * (TURNS[i][2] - TURNS[i][1])


def smoother(u):
    u = min(1.0, max(0.0, u))
    return u * u * u * (u * (u * 6 - 15) + 10)


def key(t, pts):
    if t <= pts[0][0]:
        return pts[0][1]
    for (t0, v0), (t1, v1) in zip(pts, pts[1:]):
        if t <= t1:
            return v0 + (v1 - v0) * smoother((t - t0) / max(1e-6, t1 - t0))
    return pts[-1][1]


def step(t, pts):
    v = pts[0][1]
    for t0, v0 in pts:
        if t >= t0:
            v = v0
    return v


class Spring:
    def __init__(self, f, z, r, x0=0.0):
        self.k1, self.k2, self.k3 = z / (math.pi * f), 1 / ((2 * math.pi * f) ** 2), r * z / (2 * math.pi * f)
        self.y, self.yd, self.xp = x0, 0.0, x0

    def step(self, x, dt):
        xd = (x - self.xp) / dt
        self.xp = x
        k2 = max(self.k2, dt * dt / 2 + dt * self.k1 / 2, dt * self.k1)
        self.y += dt * self.yd
        self.yd += dt * (x + self.k3 * xd - self.y - self.k1 * self.yd) / k2
        return self.y


with wave.open("out/dialogue.wav") as w:
    _pcm = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
_hop = 24000 // 100
_rms = np.sqrt(np.convolve((_pcm[: len(_pcm) // _hop * _hop].reshape(-1, _hop) ** 2).mean(1), np.ones(4) / 4, "same"))
_rms /= np.percentile(_rms[_rms > 0], 95)


def talk(t, who):
    if not any(sp == who and s <= t <= e for sp, s, e in TURNS):
        return 0.0
    return float(min(1.3, _rms[min(len(_rms) - 1, int(t * 100))]))


# ---------------- art ----------------
def surf(img):
    a = np.asarray(img.convert("RGBA")).astype(np.float32)
    a[..., :3] *= a[..., 3:4] / 255  # cairo wants premultiplied BGRA
    a = a[..., [2, 1, 0, 3]].astype(np.uint8).copy()
    s = cairo.ImageSurface.create_for_data(memoryview(a), cairo.FORMAT_ARGB32, img.width, img.height)
    _KEEP.append(a)
    return s


_KEEP = []
POSES = {}
for ch in ("ryze", "pip"):
    POSES[ch] = []
    for p in cut_sheet(os.path.join(ART, f"poses_{ch}.png")):
        m = np.asarray(p["body"])[..., 3] > 128
        rows = np.flatnonzero(m.any(1))
        foot_x = float(np.mean(np.nonzero(m[rows[-1] - 12: rows[-1]])[1]))
        cols = np.flatnonzero(m.any(0))
        right = np.nonzero(m[:, cols[-1] - 30:])  # the outstretched hand, for props
        POSES[ch].append({**p, "body_s": surf(p["body"]), "head_s": surf(p["head"]), "foot": (foot_x, float(rows[-1])),
                          "hand": (float(cols[-1] - 30 + right[1].mean()), float(right[0].mean()))})
R_HIPS, R_CROSS, R_POINT, R_FIST, R_GRAB, R_SLUMP = range(6)
P_IDLE, P_THUMB, P_CHIN, P_SHRUG, P_OFFER, P_BOW = range(6)

_bg = Image.open(os.path.join(ART, "bg.png")).convert("RGBA")
BG = {r: surf(_bg.filter(ImageFilter.GaussianBlur(r)) if r else _bg) for r in (0, 2, 4)}

# ---------------- acting (pose per beat) ----------------
RYZE = [(0.0, R_CROSS), (tt(1) - 0.05, R_GRAB), (tt(2), R_HIPS), (tt(3), R_CROSS), (tt(5), R_HIPS), (tt(7), R_POINT),
        (tt(8), R_HIPS), (tt(9), R_SLUMP), (tt(10), R_CROSS), (tt(11, 0.55), R_FIST)]
PIP = [(0.0, P_THUMB), (tt(2), P_OFFER), (tt(3), P_IDLE), (tt(4), P_THUMB), (tt(6), P_SHRUG), (tt(7), P_IDLE),
       (tt(8), P_CHIN), (tt(9), P_IDLE), (tt(10), P_OFFER), (tt(11), P_IDLE)]
UNDIES = [(tt(2) + 0.1, tt(3)), (tt(10) + 0.1, tt(11) + 0.6)]
CUTAWAY = (tt(6, 0.42), tt(7))  # stink cloud over the Bolt bunker
END = tt(11, 1) + 0.5  # hard cut to black right on the button
GROUND, K = 800.0, 0.95
RYZE_X = 470.0
PIP_X = [(0.0, 1420.0), (1.5, 835.0)]  # runs in during his first line

# (start, end, cx, cy, zoom0, zoom1, bg blur)
SHOTS = [
    (0.0, tt(1), 672, 500, 1.0, 1.04, 0),
    (tt(1), tt(2), 470, 545, 2.3, 2.45, 2),
    (tt(2), tt(3), 760, 575, 1.6, 1.66, 0),
    (tt(3), tt(4), 470, 560, 2.0, 2.05, 2),
    (tt(4), tt(5), 835, 560, 2.0, 2.05, 2),
    (tt(5), tt(6), 470, 560, 2.0, 2.25, 2),
    (tt(6), CUTAWAY[0], 835, 560, 2.0, 2.05, 2),
    (CUTAWAY[0], CUTAWAY[1], 1078, 190, 2.9, 3.1, 0),
    (tt(7), tt(8), 652, 560, 1.45, 1.5, 0),
    (tt(8), tt(9), 835, 560, 2.15, 2.2, 2),
    (tt(9), tt(10), 470, 545, 1.9, 2.6, 2),
    (tt(10), tt(11), 835, 575, 1.75, 1.8, 0),
    (tt(11), DUR, 672, 500, 1.04, 1.0, 0),
]


def pop(t, keys):
    """Squash-and-settle for a few frames after each pose snap (keeps snaps from feeling dead)."""
    for t0, _ in keys[1:]:
        if 0 <= t - t0 < 0.22:
            u = (t - t0) / 0.22
            return 1 + 0.035 * math.sin(u * math.pi * 2) * (1 - u)
    return 1.0


def bake():
    """Spring-smoothed head nod per character (driven by the voice) at 4 substeps a frame."""
    sp = {c: (Spring(4.5, 0.45, 0.4), Spring(4.5, 0.45, 0.4)) for c in ("ryze", "pip")}
    out = []
    dt = 1 / (FPS * 4)
    for i in range(int(DUR * FPS)):
        for s in range(4):
            t = (i + (s + 1) / 4) / FPS
            v = {}
            for c in sp:
                e = talk(t, c)
                v[c] = (sp[c][0].step(0.06 * e, dt), sp[c][1].step(5.0 * e, dt))
        out.append(v)
    return out


def draw_char(ctx, who, pose_i, x, facing, t, nod, scale=K, hop=0.0):
    p = POSES[who][pose_i]
    keys = RYZE if who == "ryze" else PIP
    sq = pop(t, keys)
    breathe = 1 + 0.006 * math.sin(2 * math.pi * t / 3.4 + (0 if who == "ryze" else 1.3))
    ctx.save()
    ctx.translate(x, GROUND)
    ctx.save()
    ctx.scale(1, 0.14)
    ctx.arc(0, 0, 130 * scale, 0, 2 * math.pi)
    ctx.set_source_rgba(0.25, 0.1, 0.05, 0.3)
    ctx.fill()
    ctx.restore()
    ctx.translate(0, -hop)
    ctx.scale(facing * scale / sq ** 0.5, scale * sq * breathe)
    ctx.translate(-p["foot"][0], -p["foot"][1])
    ctx.set_source_surface(p["body_s"], 0, 0)
    ctx.paint()
    ang, dy = nod
    px, py = p["pivot"]
    ctx.translate(px, py + dy)
    ctx.rotate(ang)
    ctx.translate(-px, -py)
    ctx.set_source_surface(p["head_s"], 0, 0)
    ctx.paint()
    ctx.restore()


def hand_world(who, pose_i, x, facing):
    p = POSES[who][pose_i]
    return (x + facing * (p["hand"][0] - p["foot"][0]) * K, GROUND + (p["hand"][1] - p["foot"][1]) * K)


def ink(ctx, fill, lw=4):
    ctx.set_source_rgb(*fill)
    ctx.fill_preserve()
    ctx.set_source_rgb(0.08, 0.06, 0.06)
    ctx.set_line_width(lw)
    ctx.stroke()


def undies(ctx, pos, t):
    """Fitz's 'white' briefs dangling from Pip's hand, with stink lines."""
    ctx.save()
    ctx.translate(pos[0], pos[1] + 6)
    ctx.rotate(0.12 * math.sin(t * 3.1))
    ctx.move_to(-34, 0)
    ctx.line_to(34, 0)
    ctx.line_to(30, 22)
    ctx.curve_to(18, 26, 10, 36, 6, 50)
    ctx.line_to(-6, 50)
    ctx.curve_to(-10, 36, -18, 26, -30, 22)
    ctx.close_path()
    ink(ctx, (0.93, 0.89, 0.72))
    ctx.rectangle(-34, 0, 68, 8)
    ink(ctx, (0.85, 0.8, 0.62), 3)
    for cx, cy, r in ((-12, 28, 7), (14, 18, 5), (2, 40, 4)):
        ctx.arc(cx, cy, r, 0, 2 * math.pi)
        ctx.set_source_rgba(0.55, 0.42, 0.18, 0.8)
        ctx.fill()
    ctx.set_line_width(4)
    ctx.set_source_rgb(0.45, 0.72, 0.25)
    for j, x in enumerate((-18, 2, 22)):
        ph = t * 4 + j * 2
        ctx.move_to(x, -14)
        for k in range(1, 6):
            ctx.line_to(x + 7 * math.sin(ph + k), -14 - 9 * k)
        ctx.stroke()
    ctx.restore()


def stink_cloud(ctx, t, u):
    """Green gas puffing up out of the Bolt bunker for the cutaway."""
    for j in range(14):
        age = (t * 0.9 + j / 14) % 1.0  # each puff rises, grows and fades on a loop
        if age > u:
            continue
        x = 1078 + 16 * math.sin(j * 2.1 + t) + 14 * age * math.sin(j)
        y = 214 - 70 * age
        r = 5 + 13 * age
        ctx.arc(x, y, r, 0, 2 * math.pi)
        ctx.set_source_rgba(0.52, 0.78, 0.28, 0.9 * (1 - age * 0.6))
        ctx.fill_preserve()
        ctx.set_source_rgba(0.1, 0.12, 0.06, 0.8 * (1 - age * 0.6))
        ctx.set_line_width(1.2)
        ctx.stroke()


def flies(ctx, t):
    for j in range(4):
        a = t * (5 + j) + j * 1.7
        ctx.arc(905 + 45 * math.cos(a) + 15 * math.sin(a * 2.3), 285 + 18 * math.sin(a * 1.4), 2.4, 0, 2 * math.pi)
        ctx.set_source_rgb(0.08, 0.06, 0.06)
        ctx.fill()


def caption(ctx, t):
    for who, s, e, text in CAPS:
        if s <= t <= e:
            a = min(1, (t - s) / 0.1, (e - t) / 0.1)
            ctx.select_font_face("Inter Display", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
            ctx.set_font_size(44)
            ext = ctx.text_extents(text)
            ctx.new_path()
            ctx.move_to((W - ext.width) / 2 - ext.x_bearing, 1015)
            ctx.text_path(text)
            ctx.set_line_join(cairo.LINE_JOIN_ROUND)
            ctx.set_source_rgba(0.05, 0.04, 0.05, 0.9 * a)
            ctx.set_line_width(8)
            ctx.stroke_preserve()
            ctx.set_source_rgba(1, 1, 1, a)
            ctx.fill()


def frame(ctx, t, nods):
    for t0, t1, cx, cy, z0, z1, blur in SHOTS:
        if t0 <= t < t1 or t1 == DUR:
            break
    z = W / _bg.width * (z0 + (z1 - z0) * smoother((t - t0) / (t1 - t0)))
    ctx.save()
    ctx.translate(W / 2, H / 2)
    ctx.scale(z, z)
    ctx.translate(-cx, -cy)
    ctx.set_source_surface(BG[blur], 0, 0)
    ctx.get_source().set_extend(cairo.EXTEND_PAD)
    ctx.paint()
    if not CUTAWAY[0] <= t < CUTAWAY[1]:
        flies(ctx, t)
    rp = step(t, RYZE)
    draw_char(ctx, "ryze", rp, RYZE_X, 1, t, nods["ryze"])
    px = key(t, PIP_X)
    hop = abs(math.sin(t * 9.0)) * 16 if t < PIP_X[-1][0] else 0.0
    draw_char(ctx, "pip", step(t, PIP), px, -1, t, nods["pip"], hop=hop)
    if any(a <= t < b for a, b in UNDIES):
        undies(ctx, hand_world("pip", P_OFFER, px, -1), t)
    if CUTAWAY[0] <= t < CUTAWAY[1]:
        stink_cloud(ctx, t, 0.15 + 0.85 * smoother((t - CUTAWAY[0]) / 0.5))
    ctx.restore()
    caption(ctx, t)
    fade = 1.0 if t >= END else max(0.0, 1 - t / 0.35)
    if fade > 0:
        ctx.set_source_rgba(0, 0, 0, fade)
        ctx.paint()


def main():
    nods = bake()
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(s)
    if len(sys.argv) > 1:
        for ts in sys.argv[1:]:
            t = float(ts)
            frame(ctx, t, nods[min(len(nods) - 1, int(t * FPS))])
            s.write_to_png(f"/tmp/claude-0/ep_{ts}.png")
        return
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-i", "out/dialogue.wav", "-map", "0:v", "-map", "1:a",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", "episode_tmp.mp4"],
                          stdin=subprocess.PIPE)
    for i, n in enumerate(nods):
        frame(ctx, i / FPS, n)
        s.flush()
        ff.stdin.write(bytes(s.get_data()))
    ff.stdin.close()
    assert ff.wait() == 0
    os.replace("episode_tmp.mp4", "episode.mp4")
    print("done", len(nods))


if __name__ == "__main__":
    main()
