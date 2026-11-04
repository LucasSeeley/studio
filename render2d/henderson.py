"""Hostile Terms test v2 "Henderson": drawn puppets (rig.py) on the painted background, 10 shots, voiced.
python henderson.py            -> henderson.mp4
python henderson.py 5.5 22.4   -> stills at those seconds"""
import json, math, os, subprocess, sys, wave
import cairo
import numpy as np
from PIL import Image, ImageFilter
import rig

FPS, W, H = 30, 1920, 1080
EP = os.path.join(os.path.dirname(__file__), "../series/hostile-terms/ep-test")
TM = json.load(open("out/timings.json"))
DUR = TM["dur"]
TURNS = [(t["speaker"], t["start"], t["end"]) for t in TM["turns"]]
SCENE = json.load(open(os.path.join(EP, "scene.json")))
CAPS = [(t["speaker"].lower(), s, e, " ".join(w for w in t["text"].replace("<short pause>", "").replace("<sigh>", "").split()))
        for t, (_, s, e) in zip(SCENE["turns"], TURNS)]
T = [s for _, s, _ in TURNS]  # turn start times, used to anchor the acting


def tt(i, frac=0.0):
    return TURNS[i][1] + frac * (TURNS[i][2] - TURNS[i][1])


# ---------------- timing helpers ----------------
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
    """Second-order dynamics: gives follow-through/overlap instead of rigid tweening."""

    def __init__(self, f, z, r, x0):
        self.k1, self.k2, self.k3 = z / (math.pi * f), 1 / ((2 * math.pi * f) ** 2), r * z / (2 * math.pi * f)
        self.y, self.yd, self.xp = x0, 0.0, x0

    def step(self, x, dt):
        xd = (x - self.xp) / dt
        self.xp = x
        k2 = max(self.k2, dt * dt / 2 + dt * self.k1 / 2, dt * self.k1)
        self.y += dt * self.yd
        self.yd += dt * (x + self.k3 * xd - self.y - self.k1 * self.yd) / k2
        return self.y


# ---------------- voice envelope ----------------
with wave.open("out/dialogue.wav") as w:
    _pcm = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
_hop = 24000 // 100
_rms = np.sqrt(np.convolve((_pcm[: len(_pcm) // _hop * _hop].reshape(-1, _hop) ** 2).mean(1), np.ones(5) / 5, "same"))
_rms /= np.percentile(_rms[_rms > 0], 95)


def talk(t, who):
    if not any(sp == who and s <= t <= e for sp, s, e in TURNS):
        return 0.0
    return float(min(1.3, _rms[min(len(_rms) - 1, int(t * 100))]))


# ---------------- poses ----------------
STAND = dict(spine=0.0, neck=0.0, hip_y=0.0, thigh_near=0.05, knee_near=-0.05, thigh_far=-0.08, knee_far=0.0,
             foot_near=0.0, foot_far=0.0)
HIPS = dict(arm_near=-0.42, elbow_near=1.75, wrist_near=0.5, arm_far=-0.3, elbow_far=1.6, wrist_far=0.5)  # hands on hips
HANG = dict(arm_near=0.06, elbow_near=0.25, wrist_near=0.0, arm_far=-0.05, elbow_far=0.2, wrist_far=0.0)
P = lambda *ds, **kw: {k: v for d in ds + (kw,) for k, v in d.items()}

RYZE_KEYS = [
    (0.0, P(STAND, HIPS, neck=-0.06)),
    # S1: scanning the horizon, irritated
    (0.9, P(neck=-0.12, spine=-0.02)), (2.2, P(neck=0.02, spine=0.02)), (3.2, P(neck=-0.04)),
    (tt(0, 0.85), P(neck=0.06, spine=0.04)),  # turns attention to Pip
    # S3 "Doin' what?": lean in, head cocked
    (tt(2) - 0.25, P(spine=0.03, neck=0.0)), (tt(2) + 0.25, P(spine=0.09, neck=0.18)), (tt(2, 1) + 0.6, P(spine=0.07, neck=0.14)),
    # beat: looks toward the rock
    (13.6, P(neck=0.05, spine=0.04)), (14.3, P(neck=-0.05)),
    # S6: sigh, deflate, then "forty bucks" fist
    (tt(4) - 0.05, P(spine=0.03, neck=0.0, hip_y=0.0)), (tt(4) + 0.7, P(spine=0.14, neck=0.32, hip_y=6.0)),
    (tt(4, 0.45), P(spine=0.08, neck=0.12, hip_y=2.0)),
    (tt(4, 0.55), P(HIPS)), (tt(4, 0.66), P(arm_near=0.9, elbow_near=1.75, wrist_near=-0.2, spine=0.1)),
    (tt(4, 1) + 0.2, P(arm_near=0.9, elbow_near=1.75, spine=0.08)), (tt(4, 1) + 0.6, P(HIPS, spine=0.04, neck=0.06)),
    # S7: eyes on the cash
    (tt(5, 0.5), P(neck=0.2, spine=0.06)),
    # S8: snatch, pocket
    (tt(6) + 0.2, P(neck=0.16)), (tt(6) + 0.38, P(arm_near=1.25, elbow_near=0.15, wrist_near=0.0, spine=0.12, neck=0.1)),
    (tt(6) + 0.55, P(arm_near=1.3, elbow_near=0.12)),
    (tt(6) + 0.95, P(arm_near=-0.1, elbow_near=1.0, wrist_near=0.3, spine=0.04, neck=0.04)),
    (tt(6) + 1.55, P(arm_near=-0.25, elbow_near=0.6, wrist_near=0.2)), (tt(6) + 2.2, P(HIPS)),
    (tt(6, 1), P(neck=0.08, spine=0.03)),
    # S10 "Yeah." nod, then point at the rock
    (tt(8) + 0.05, P(neck=0.08)), (tt(8) + 0.3, P(neck=0.3)), (tt(8) + 0.75, P(neck=0.05)),
    (tt(8, 0.3) - 0.35, P(HIPS)), (tt(8, 0.3) + 0.05, P(arm_near=1.5, elbow_near=0.05, wrist_near=0.0, spine=0.02)),
    (tt(8, 1) + 0.3, P(arm_near=1.45, elbow_near=0.08)), (tt(8, 1) + 0.9, P(HIPS, neck=0.04)),
]
RYZE_HANDS = [(0.0, "fist"), (tt(6) + 0.3, "hand_open"), (tt(6) + 0.52, "fist"), (tt(8, 0.3) - 0.2, "point"), (tt(8, 1) + 0.7, "fist")]

PIP_KEYS = [
    (0.0, P(STAND, HANG, neck=0.0)),
    (4.7, P(STAND, HANG)),
    # S2 "Found him, Sarge!" bounce + thumb back at the rock
    (tt(1) - 0.05, P(hip_y=0.0, spine=0.0)), (tt(1) + 0.12, P(hip_y=10.0, spine=0.06, neck=0.08)),
    (tt(1) + 0.35, P(hip_y=-8.0, spine=-0.05, neck=-0.1)), (tt(1) + 0.7, P(hip_y=0.0, spine=0.0, neck=-0.02)),
    (tt(1, 0.42), P(HANG)), (tt(1, 0.55), P(arm_near=-1.15, elbow_near=0.35, wrist_near=-0.5, spine=0.04, neck=-0.12)),
    (tt(1, 1) + 0.15, P(arm_near=-1.1, elbow_near=0.4)), (tt(1, 1) + 0.6, P(HANG, neck=0.0, spine=0.0)),
    # S4 thinking (hand to chin), then the shrug on "mostly"
    (tt(3) - 0.2, P(HANG)), (tt(3) + 0.35, P(arm_near=0.35, elbow_near=2.35, wrist_near=-0.6, neck=-0.16, spine=-0.03)),
    (tt(3, 0.62), P(arm_near=0.38, elbow_near=2.3, neck=-0.2)),
    (tt(3, 0.72), P(arm_near=0.55, elbow_near=0.85, wrist_near=-0.9, arm_far=0.5, elbow_far=0.8, wrist_far=-0.9,
                    neck=0.14, spine=-0.04, hip_y=-4.0)),
    (tt(3, 1) + 0.25, P(arm_near=0.5, elbow_near=0.8, arm_far=0.45, elbow_far=0.75, neck=0.1, hip_y=0.0)),
    (tt(3, 1) + 0.8, P(HANG, neck=0.04, spine=0.0)),
    # S7 holds out the bills
    (tt(5) - 0.1, P(HANG)), (tt(5) + 0.45, P(arm_near=1.05, elbow_near=0.45, wrist_near=-0.7, neck=0.1)),
    (tt(6) + 0.38, P(arm_near=1.05, elbow_near=0.45)), (tt(6) + 0.55, P(arm_near=0.95, elbow_near=0.5)),
    (tt(6) + 1.3, P(HANG, neck=0.18)),
    # S9 sincere: head down, hands clasped
    (tt(7) - 0.4, P(HANG)), (tt(7) + 0.5, P(arm_near=0.42, elbow_near=1.0, wrist_near=-0.2, arm_far=0.4, elbow_far=1.05,
                                             wrist_far=-0.2, neck=0.32, spine=0.06)),
    (tt(7, 1) + 0.3, P(neck=0.28)), (tt(8) + 0.4, P(HANG, neck=0.05, spine=0.0)),
]
PIP_HANDS = [(0.0, "fist"), (tt(1, 0.5), "point"), (tt(1, 1) + 0.5, "fist"), (tt(3, 0.68), "hand_open"),
             (tt(3, 1) + 0.7, "fist"), (tt(5), "hand_open"), (tt(6) + 1.0, "fist")]
PIP_FAR_HANDS = [(0.0, "fist"), (tt(3, 0.68), "hand_open"), (tt(3, 1) + 0.7, "fist")]

# Pip walks in during Ryze's opening line and walks off to the rock at the end.
PIP_X = [(0.0, 1290.0), (1.4, 1290.0), (4.5, 905.0), (tt(8, 1) + 0.55, 905.0), (DUR, 1180.0)]
PIP_WALK = [(1.4, 4.5), (tt(8, 1) + 0.55, DUR)]
PIP_TURN = tt(8, 1) + 0.25  # flips to face the rock
RYZE_X = 585.0
GROUND = 985.0
K = 0.5  # puppet px -> background px

SPR = dict(spine=(1.6, 0.8, 0), neck=(2.6, 0.5, 0.6), hip_y=(3.0, 0.45, 0),
           arm_near=(2.4, 0.62, 0.3), elbow_near=(2.2, 0.55, 0.2), wrist_near=(2.8, 0.5, 0.5),
           arm_far=(2.0, 0.65, 0.2), elbow_far=(1.9, 0.6, 0.2), wrist_far=(2.4, 0.5, 0.4))


def channels(keys):
    names = sorted({c for _, d in keys for c in d})
    return {c: [(t, d[c]) for t, d in keys if c in d] for c in names}


RC, PC = channels(RYZE_KEYS), channels(PIP_KEYS)


def walking(t):
    return max([min(1.0, (t - a) / 0.25, (b - t) / 0.25) for a, b in PIP_WALK if a - 0.3 <= t <= b + 0.3] + [0.0])


def bake():
    sub = 4
    dt = 1 / (FPS * sub)
    spr = {who: {c: Spring(*SPR.get(c, (4.0, 1.0, 0)), ch[c][0][1]) for c in ch} for who, ch in (("ryze", RC), ("pip", PC))}
    frames = []
    for i in range(int(DUR * FPS)):
        for s in range(sub):
            t = (i + (s + 1) / sub) / FPS
            out = {}
            for who, ch in (("ryze", RC), ("pip", PC)):
                tg = {c: key(t, pts) for c, pts in ch.items()}
                e = talk(t, who)
                ph = 0.8 if who == "pip" else 0.0
                tg["spine"] += 0.012 * math.sin(2 * math.pi * t / 3.6 + ph) + 0.025 * e
                tg["neck"] += 0.07 * e - 0.01 * math.sin(2 * math.pi * t / 4.3 + ph)
                out[who] = {c: spr[who][c].step(v, dt) for c, v in tg.items()}
        frames.append(out)
    return frames


def apply_walk(p, t, x_now):
    w = walking(t)
    if w <= 0:
        return p
    ph = x_now / 62.0  # stride-locked phase so feet don't skate
    a = 0.42 * w
    p["thigh_near"] = a * math.sin(ph)
    p["thigh_far"] = -a * math.sin(ph)
    p["knee_near"] = -0.65 * w * max(0.0, math.sin(ph + 1.2))
    p["knee_far"] = -0.65 * w * max(0.0, -math.sin(ph + 1.2))
    p["arm_near"] += -0.3 * w * math.sin(ph)
    p["arm_far"] += 0.3 * w * math.sin(ph)
    p["hip_y"] += -9 * w * abs(math.cos(ph))
    p["spine"] += 0.06 * w
    return p


# ---------------- drawing ----------------
PUP = {"ryze": rig.Puppet("ryze"), "pip": rig.Puppet("pip")}
HIPH = PUP["ryze"].hip_height()
_bg = Image.open(os.path.join(EP, "art/bg_wide.png")).convert("RGB")
BG, _KEEP = {}, []
for r in (0, 3, 6):
    im = _bg.filter(ImageFilter.GaussianBlur(r)) if r else _bg
    a = np.dstack([np.asarray(im)[..., ::-1], np.full(im.size[::-1], 255, np.uint8)]).copy()
    BG[r] = cairo.ImageSurface.create_for_data(memoryview(a), cairo.FORMAT_RGB24, im.width, im.height)
    _KEEP.append(a)  # cairo surface borrows this buffer

# (start, end, cx, cy, zoom0, zoom1, bg blur)
SHOTS = [
    (0.0, 5.0, 770, 590, 1.00, 1.05, 0),
    (5.0, 8.35, 965, 640, 1.8, 1.88, 3),
    (8.35, 10.45, 560, 600, 2.5, 2.58, 6),
    (10.45, 13.65, 965, 600, 2.5, 2.62, 6),
    (13.65, 14.85, 905, 430, 1.45, 1.55, 0),
    (14.85, 18.65, 610, 615, 1.9, 1.98, 3),
    (18.65, 21.7, 760, 650, 1.55, 1.62, 3),
    (21.7, 25.45, 575, 610, 2.25, 2.34, 6),
    (25.45, 29.3, 950, 630, 1.9, 2.0, 3),
    (29.3, DUR, 770, 590, 1.08, 1.0, 0),
]
OTS = 5  # shot index with Pip as the out-of-focus foreground shoulder


def shot(t):
    for i, s in enumerate(SHOTS):
        if s[0] <= t < s[1]:
            return i, s
    return len(SHOTS) - 1, SHOTS[-1]


def draw_bills(ctx, wrist, ang, k=1.0):
    ctx.save()
    ctx.translate(*wrist)
    ctx.rotate(math.atan2(math.cos(ang), math.sin(ang)))
    ctx.translate(48, -26)
    ctx.scale(k, k)
    for j, (dx, dy, r) in enumerate(((0, 0, -0.2), (10, -8, 0.15), (-6, -14, 0.4))):
        ctx.save()
        ctx.translate(dx, dy)
        ctx.rotate(r)
        ctx.move_to(-34, -16)
        for x, y in ((-10, -20), (12, -14), (36, -18), (32, 0), (38, 16), (10, 12), (-14, 18), (-36, 14), (-30, -2)):
            ctx.line_to(x, y)
        ctx.close_path()
        ctx.set_source_rgb(*((0.55, 0.68, 0.45) if j % 2 else (0.47, 0.6, 0.39)))
        ctx.fill_preserve()
        ctx.set_source_rgb(0.1, 0.08, 0.08)
        ctx.set_line_width(3.5)
        ctx.stroke()
        ctx.restore()
    ctx.restore()


def draw_char(ctx, who, p, t, x, facing, hands, scale=K, ground=GROUND, bills=False):
    pup = PUP[who]
    ctx.save()
    ctx.translate(x, ground)
    ctx.save()  # contact shadow
    ctx.scale(1, 0.16)
    ctx.arc(0, 0, 70, 0, 2 * math.pi)
    ctx.set_source_rgba(0.22, 0.08, 0.04, 0.35)
    ctx.fill()
    ctx.restore()
    ctx.scale(facing * scale, scale)
    ctx.push_group()
    pose = dict(p, root=(0.0, -HIPH + p.get("hip_y", 0.0)))
    out = pup.draw(ctx, pose, hand=hands[0], far_hand=hands[1])
    if bills:
        draw_bills(ctx, out["hand"], out["hand_dir"])
    grp = ctx.pop_group()
    ctx.set_source(grp)
    ctx.paint()
    ctx.set_operator(cairo.OPERATOR_MULTIPLY)  # sunset grade so the art sits in the painting
    ctx.set_source_rgba(1.0, 0.86, 0.74, 1.0)
    ctx.mask(grp)
    ctx.set_operator(cairo.OPERATOR_OVER)
    ctx.restore()


def caption(ctx, t):
    for who, s, e, text in CAPS:
        if s - 0.05 <= t <= e + 0.25:
            a = min(1, (t - s + 0.05) / 0.12, (e + 0.25 - t) / 0.12)
            ctx.select_font_face("Inter Display", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
            ctx.set_font_size(44)
            ext = ctx.text_extents(text)
            ctx.new_path()
            ctx.move_to((W - ext.width) / 2 - ext.x_bearing, 1015)
            ctx.text_path(text)
            ctx.set_line_join(cairo.LINE_JOIN_ROUND)
            ctx.set_source_rgba(0.05, 0.04, 0.05, 0.85 * a)
            ctx.set_line_width(8)
            ctx.stroke_preserve()
            ctx.set_source_rgba(*((1, 0.78, 0.55) if who == "ryze" else (1, 0.92, 0.6)), a)
            ctx.fill()


def flies(ctx, t):
    for j in range(4):
        a = t * (5 + j) + j * 1.7
        x, y = 905 + 55 * math.cos(a) + 20 * math.sin(a * 2.3), 330 + 22 * math.sin(a * 1.4)
        ctx.arc(x, y, 2.6, 0, 2 * math.pi)
        ctx.set_source_rgb(0.08, 0.06, 0.06)
        ctx.fill()


def frame(ctx, t, ch):
    i, (t0, t1, cx, cy, z0, z1, blur) = shot(t)
    z = 1.25 * (z0 + (z1 - z0) * smoother((t - t0) / (t1 - t0)))
    ctx.save()
    ctx.translate(W / 2, H / 2)
    ctx.scale(z, z)
    ctx.translate(-cx, -cy)
    ctx.set_source_surface(BG[blur], 0, 0)
    ctx.get_source().set_extend(cairo.EXTEND_PAD)
    ctx.paint()
    flies(ctx, t)
    px = key(t, PIP_X)
    turn = smoother((t - PIP_TURN) / 0.18)
    pip_face = -1 + 2 * turn
    pp = apply_walk(dict(ch["pip"]), t, px)
    bills_pip = tt(5) + 0.3 <= t < tt(6) + 0.5
    bills_ryze = tt(6) + 0.5 <= t < tt(6) + 1.25
    rh = step(t, RYZE_HANDS)
    draw_char(ctx, "ryze", ch["ryze"], t, RYZE_X, 1, (rh, "fist"), bills=bills_ryze)
    if i != OTS:
        squash = max(0.08, abs(pip_face))
        draw_char(ctx, "pip", pp, t, px, math.copysign(squash, pip_face), (step(t, PIP_HANDS), step(t, PIP_FAR_HANDS)),
                  bills=bills_pip)
    ctx.restore()
    if i == OTS:  # Pip big, out of focus and in shadow in the foreground
        s = 3
        small = cairo.ImageSurface(cairo.FORMAT_ARGB32, W // s, H // s)
        c2 = cairo.Context(small)
        c2.scale(1 / s, 1 / s)
        draw_char(c2, "pip", pp, t, 1760, -1, ("fist", "fist"), scale=K * 2.9, ground=1950)
        c2.set_operator(cairo.OPERATOR_ATOP)
        c2.set_source_rgba(0.08, 0.03, 0.02, 0.6)
        c2.paint()
        small.flush()
        arr = np.ndarray((H // s, small.get_stride() // 4, 4), np.uint8, small.get_data())
        blurred = np.asarray(Image.fromarray(arr.copy(), "RGBA").filter(ImageFilter.GaussianBlur(4)))
        arr[:] = blurred  # premultiplied channels blur together, so edges stay clean
        small.mark_dirty()
        ctx.save()
        ctx.scale(s, s)
        ctx.set_source_surface(small, 0, 0)
        ctx.paint()
        ctx.restore()
    vg = cairo.RadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 1250)
    vg.add_color_stop_rgba(0, 0, 0, 0, 0)
    vg.add_color_stop_rgba(1, 0.06, 0.02, 0.02, 0.5)
    ctx.rectangle(0, 0, W, H)
    ctx.set_source(vg)
    ctx.fill()
    caption(ctx, t)
    fade = min(1.0, max(0.0, (t - (DUR - 0.9)) / 0.8), max(0.0, 1 - t / 0.4))
    if fade > 0:
        ctx.set_source_rgba(0, 0, 0, fade)
        ctx.paint()


def main():
    frames = bake()
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surf)
    if len(sys.argv) > 1:
        for ts in sys.argv[1:]:
            t = float(ts)
            frame(ctx, t, frames[min(len(frames) - 1, int(t * FPS))])
            surf.write_to_png(f"/tmp/claude-0/h_{ts}.png")
        return
    tmp = "henderson_tmp.mp4"
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-i", "out/dialogue.wav", "-map", "0:v", "-map", "1:a",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", tmp], stdin=subprocess.PIPE)
    for i, ch in enumerate(frames):
        frame(ctx, i / FPS, ch)
        surf.flush()
        ff.stdin.write(bytes(surf.get_data()))
    ff.stdin.close()
    assert ff.wait() == 0
    os.replace(tmp, "henderson.mp4")
    print("done", len(frames))


if __name__ == "__main__":
    main()
