"""Hostile Terms 2D test: vector art, bone rig with IK, scene and captions (cairo)."""
import math, random
import cairo
from anim import CAPTIONS, SHOTS, key

W, H = 1920, 1080
GROUND = 830
OUT = (0.09, 0.08, 0.10)

CHARS = {
    "ryze": dict(x=760, facing=1, S=1.0, armor=(0.80, 0.31, 0.12), trim=(0.24, 0.23, 0.25),
                 suit=(0.16, 0.16, 0.19), helmet="crest"),
    "pip": dict(x=1165, facing=-1, S=1.0, armor=(0.93, 0.68, 0.17), trim=(0.26, 0.24, 0.24),
                suit=(0.16, 0.16, 0.19), helmet="antenna"),
}


# ---------- small helpers ----------
def mix(a, b, u):
    return tuple(x + (y - x) * u for x, y in zip(a, b))


def shade(c, k):
    return tuple(min(1, x * k) for x in c)


def rot(v, a):
    c, s = math.cos(a), math.sin(a)
    return (v[0] * c - v[1] * s, v[0] * s + v[1] * c)


def add(a, b):
    return (a[0] + b[0], a[1] + b[1])


def sub(a, b):
    return (a[0] - b[0], a[1] - b[1])


def ln(v):
    return math.hypot(*v)


def round_poly(ctx, pts, r):
    n = len(pts)
    for i in range(n):
        p0, p1, p2 = pts[i - 1], pts[i], pts[(i + 1) % n]
        d1, d2 = sub(p0, p1), sub(p2, p1)
        l1, l2 = ln(d1), ln(d2)
        rr = min(r, l1 / 2, l2 / 2)
        a = (p1[0] + d1[0] / l1 * rr, p1[1] + d1[1] / l1 * rr)
        b = (p1[0] + d2[0] / l2 * rr, p1[1] + d2[1] / l2 * rr)
        (ctx.move_to if i == 0 else ctx.line_to)(*a)
        ctx.curve_to(a[0] + 2 / 3 * (p1[0] - a[0]), a[1] + 2 / 3 * (p1[1] - a[1]),
                     b[0] + 2 / 3 * (p1[0] - b[0]), b[1] + 2 / 3 * (p1[1] - b[1]), *b)
    ctx.close_path()


def plate(ctx, pts, color, r=8, lw=3.2, dark=1.0, gloss=True):
    """Cel-shaded armor plate: shadow base, lit layer offset toward the sun, rim, outline."""
    color = shade(color, dark)
    ctx.new_path()
    round_poly(ctx, pts, r)
    path = ctx.copy_path()
    ctx.set_source_rgb(*shade(color, 0.62))
    ctx.fill()
    ctx.save()
    ctx.append_path(path)
    ctx.clip()
    dx, dy = ctx.device_to_user_distance(-7, -7)
    ctx.translate(dx, dy)
    ctx.append_path(path)
    ctx.set_source_rgb(*color)
    ctx.fill()
    if gloss:  # thin warm rim on the sun side: original minus a copy nudged away from the light
        ctx.translate(-dx, -dy)
        ctx.append_path(path)
        ctx.translate(-0.5 * dx, -0.5 * dy)
        ctx.append_path(path)
        ctx.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
        ctx.set_source_rgba(1, 0.93, 0.78, 0.4)
        ctx.fill()
    ctx.restore()
    ctx.append_path(path)
    ctx.set_source_rgb(*OUT)
    ctx.set_line_width(lw)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.stroke()


def tube(ctx, pts, w, color, lw=3.2):
    """Flexible undersuit: one smooth stroke through the joints so limbs bend instead of hinging."""
    def path():
        ctx.new_path()
        ctx.move_to(*pts[0])
        if len(pts) == 3:
            a, b, c = pts
            ctx.curve_to(a[0] + 0.75 * (b[0] - a[0]), a[1] + 0.75 * (b[1] - a[1]),
                         c[0] + 0.75 * (b[0] - c[0]), c[1] + 0.75 * (b[1] - c[1]), *c)
        else:
            for p in pts[1:]:
                ctx.line_to(*p)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    path()
    ctx.set_source_rgb(*OUT)
    ctx.set_line_width(w + 2 * lw)
    ctx.stroke()
    path()
    ctx.set_source_rgb(*color)
    ctx.set_line_width(w)
    ctx.stroke()


def bone(ctx, origin, angle):
    ctx.save()
    ctx.translate(*origin)
    ctx.rotate(angle)


def ik(root, target, a, b, bend):
    """bend='arm' keeps the elbow low/back, 'leg' keeps the knee forward."""
    if isinstance(bend, str):
        sols = [ik(root, target, a, b, sg) for sg in (1, -1)]
        score = (lambda m: m[0][1] - 0.4 * m[0][0]) if bend == "arm" else (lambda m: m[0][0])
        return max(sols, key=score)
    d = sub(target, root)
    dist = max(1e-3, min(ln(d), a + b - 0.5))
    th = math.atan2(d[1], d[0])
    cos_al = max(-1, min(1, (a * a + dist * dist - b * b) / (2 * a * dist)))
    a1 = th + bend * math.acos(cos_al)
    mid = add(root, (a * math.cos(a1), a * math.sin(a1)))
    end = add(root, rot((dist, 0), th))
    a2 = math.atan2(end[1] - mid[1], end[0] - mid[0])
    return mid, end, a1, a2


# ---------- props ----------
RIFLE_GRIP, RIFLE_FORE = (-2, 14), (70, 4)


def draw_rifle(ctx):
    gun, acc = (0.27, 0.29, 0.32), (0.86, 0.44, 0.12)
    plate(ctx, [(-86, -10), (-36, -14), (-30, 6), (-62, 10), (-88, 14)], gun, r=4, lw=2.6)  # stock
    plate(ctx, [(-6, 2), (6, 2), (2, 28), (-10, 26)], shade(gun, 0.8), r=3, lw=2.6)  # pistol grip
    plate(ctx, [(10, 4), (24, 4), (30, 36), (16, 38)], shade(gun, 0.8), r=3, lw=2.6)  # magazine
    plate(ctx, [(50, -7), (128, -6), (128, 0), (50, 1)], shade(gun, 0.75), r=2, lw=2.4)  # barrel
    plate(ctx, [(-36, -16), (48, -16), (98, -12), (98, 6), (40, 8), (-34, 6)], gun, r=5, lw=2.8)  # body
    plate(ctx, [(-4, -24), (26, -24), (26, -16), (-4, -16)], shade(gun, 0.7), r=2, lw=2.4)  # sight
    plate(ctx, [(52, -10), (92, -9), (92, -4), (52, -5)], acc, r=2, lw=1.8, gloss=False)  # stripe


def draw_letter(ctx):
    ctx.save()
    ctx.translate(26, 0)
    plate(ctx, [(-4, -26), (52, -24), (54, 28), (-2, 26)], (0.96, 0.93, 0.84), r=3, lw=2.6, gloss=False)
    ctx.set_source_rgba(0.35, 0.3, 0.3, 0.55)
    ctx.set_line_width(1.6)
    ctx.move_to(-3, 1)
    ctx.line_to(53, 2)
    ctx.stroke()
    random.seed(4)
    for row in range(5):
        y = -18 + row * 9 + (6 if row > 1 else 0)
        ctx.move_to(4, y)
        x = 4
        while x < 44 - (14 if row == 4 else 0):
            x += random.uniform(4, 9)
            ctx.line_to(x, y + random.uniform(-1.5, 1.5))
        ctx.stroke()
    ctx.restore()


# ---------- character ----------
LEG_A, LEG_B, ARM_A, ARM_B = 100, 100, 80, 74


def draw_glove(ctx, suit, dark=1.0):
    plate(ctx, [(-8, -12), (14, -13), (20, -2), (16, 12), (-8, 12)], shade(suit, 1.25), r=6, lw=2.6, dark=dark, gloss=False)
    ctx.set_source_rgba(*OUT, 0.6)
    ctx.set_line_width(1.6)
    ctx.move_to(10, -10)
    ctx.line_to(12, 10)
    ctx.stroke()


def draw_arm(ctx, c, shoulder, hand, a_hand, dark, held=None):
    mid, end, a1, a2 = ik(shoulder, hand, ARM_A, ARM_B, "arm")
    tube(ctx, [shoulder, mid, end], 31, shade(c["suit"], dark))
    bone(ctx, mid, a2)
    plate(ctx, [(10, -18), (60, -18), (70, 0), (60, 18), (10, 19), (2, 0)], c["armor"], dark=dark)
    ctx.restore()
    bone(ctx, end, a_hand if a_hand is not None else a2)
    if held:
        held(ctx)
    draw_glove(ctx, c["suit"], dark)
    ctx.restore()
    bone(ctx, shoulder, a1)
    plate(ctx, [(-22, -34), (26, -38), (46, -10), (40, 28), (-16, 34), (-32, 2)], c["armor"], r=14, dark=dark)
    ctx.restore()


def draw_leg(ctx, c, hip, ankle, dark):
    mid, end, a1, a2 = ik(hip, ankle, LEG_A, LEG_B, "leg")
    tube(ctx, [hip, mid, end], 40, shade(c["suit"], dark))
    bone(ctx, hip, a1)
    plate(ctx, [(4, -27), (78, -22), (88, 0), (78, 22), (4, 27), (-6, 0)], c["armor"], dark=dark)
    ctx.restore()
    bone(ctx, mid, a2)
    plate(ctx, [(12, -24), (84, -19), (92, 0), (84, 18), (12, 20), (6, 0)], c["armor"], dark=dark)
    plate(ctx, [(-16, -30), (14, -32), (22, -8), (10, 8), (-18, 6)], c["trim"], r=8, dark=dark)  # knee pad
    ctx.restore()
    ctx.save()
    ctx.translate(*end)
    plate(ctx, [(-26, -16), (20, -18), (50, 2), (52, 16), (-28, 16)], c["trim"], r=7, dark=dark)  # boot
    ctx.restore()


def draw_head(ctx, c, ch):
    yaw = max(-0.3, min(1.0, ch["yaw"]))
    dome = [(-44, -8), (-38, -38), (-10, -52), (22, -48), (44, -28), (50, 0), (46, 26), (24, 40), (-14, 40), (-40, 26)]
    if c["helmet"] == "antenna":
        a = -0.35 + ch.get("antenna", 0)
        base = (-28 + 6 * yaw, -40)
        tip = add(base, rot((0, -46), a))
        ctx.set_source_rgb(*OUT)
        ctx.set_line_width(5.5)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.move_to(*base)
        ctx.line_to(*tip)
        ctx.stroke()
        ctx.arc(*tip, 6, 0, 2 * math.pi)
        ctx.set_source_rgb(0.95, 0.45, 0.12)
        ctx.fill_preserve()
        ctx.set_source_rgb(*OUT)
        ctx.set_line_width(2.4)
        ctx.stroke()
    plate(ctx, dome, c["armor"], r=16)
    if c["helmet"] == "crest":
        cx = -10 * yaw
        plate(ctx, [(cx - 34, -44), (cx - 22, -64), (cx + 12, -62), (cx + 24, -48)], c["trim"], r=6)
    # ear piece slides back as the head turns toward camera
    ex = -8 - 26 * yaw
    if yaw < 0.8:
        plate(ctx, [(ex - 10, -10), (ex + 10, -10), (ex + 12, 12), (ex - 10, 14)], c["trim"], r=6)
    # visor: position/width driven by yaw -> 2.5D head turn
    vx, vw = 22 - 22 * yaw, 40 + 34 * yaw
    vis = [(vx - vw / 2, -22), (vx + vw / 2, -24), (vx + vw / 2 + 4, 6), (vx + vw / 2 - 8, 14), (vx - vw / 2 + 2, 12)]
    ctx.save()
    ctx.new_path()
    round_poly(ctx, dome, 16)
    ctx.clip()
    ctx.new_path()
    round_poly(ctx, vis, 9)
    path = ctx.copy_path()
    g = cairo.LinearGradient(0, -24, 0, 14)
    g.add_color_stop_rgb(0, 0.10, 0.20, 0.26)
    g.add_color_stop_rgb(0.55, 0.04, 0.06, 0.09)
    g.add_color_stop_rgb(1, 0.55, 0.28, 0.12)
    ctx.set_source(g)
    ctx.fill()
    ctx.append_path(path)
    ctx.clip()
    ctx.set_source_rgba(0.55, 0.9, 1.0, 0.55)  # glint
    ctx.move_to(vx - vw / 2 + 6, -12)
    ctx.line_to(vx - vw / 2 + 18, -22)
    ctx.line_to(vx - vw / 2 + 26, -22)
    ctx.line_to(vx - vw / 2 + 12, -6)
    ctx.fill()
    ctx.restore()
    ctx.append_path(path)
    ctx.set_source_rgb(*OUT)
    ctx.set_line_width(3.2)
    ctx.stroke()
    jx = 6 - 18 * yaw
    plate(ctx, [(jx, 18), (jx + 36, 14), (jx + 32, 34), (jx + 2, 38)], c["trim"], r=6)


def draw_character(ctx, name, ch, cam_zoom):
    c = CHARS[name]
    f = c["facing"]
    ctx.save()
    ctx.translate(c["x"] + ch["hip_x"] * f, GROUND)
    # ground shadow (not affected by facing)
    ctx.save()
    ctx.scale(1, 0.14)
    ctx.arc(0, 0, 82, 0, 2 * math.pi)
    ctx.set_source_rgba(0.25, 0.12, 0.05, 0.28)
    ctx.fill()
    ctx.restore()
    ctx.scale(f * c["S"], c["S"])
    ctx.translate(-ch["hip_x"], 0)  # feet stay planted; hips move above them
    hip = (ch["hip_x"], -205 + ch["hip_y"])
    s = ch["spine"]
    up = lambda a: (math.sin(a), -math.cos(a))
    chest = add(hip, tuple(105 * v for v in up(s)))
    chest = add(chest, (0, -1.5 * ch["chest_b"]))
    neck = add(chest, tuple(54 * v for v in up(s)))
    h = s + ch["head"]
    head = add(neck, tuple(40 * v for v in up(h)))
    sh_near, sh_far = add(chest, rot((6, -30), s)), add(chest, rot((-14, -34), s))
    hp_near, hp_far = add(hip, (4, 6)), add(hip, (-10, 4))
    ft_near, ft_far = (22, -14), (-22, -14)
    DARK = 0.72

    # far arm
    if name == "ryze":
        r_org = add(chest, rot((28, 24), s))
        r_ang = s + ch["rifle"]
        grip = add(r_org, rot(RIFLE_GRIP, r_ang))
        fore = add(r_org, rot(RIFLE_FORE, r_ang))
        draw_arm(ctx, c, sh_far, fore, r_ang + 1.35, DARK)
    else:
        a = ch["far_arm"]
        elbow = add(sh_far, (ARM_A * math.sin(a), ARM_A * math.cos(a)))
        wrist = add(elbow, (ARM_B * math.sin(a + 0.35), ARM_B * math.cos(a + 0.35)))
        draw_arm(ctx, c, sh_far, wrist, None, DARK)
    draw_leg(ctx, c, hp_far, ft_far, DARK)
    draw_leg(ctx, c, hp_near, ft_near, 1.0)
    # torso
    bone(ctx, chest, s)
    plate(ctx, [(-74, -56), (-36, -62), (-30, 18), (-70, 22)], c["trim"], r=10)  # pack
    ctx.restore()
    tube(ctx, [hip, chest], 66, c["suit"])
    tube(ctx, [chest, neck], 30, c["suit"])
    bone(ctx, hip, 0)
    plate(ctx, [(-44, -16), (42, -18), (44, 18), (-42, 20)], c["trim"], r=9)
    plate(ctx, [(16, -8), (44, -6), (40, 22), (18, 26)], c["armor"], r=7)
    ctx.restore()
    bone(ctx, add(hip, tuple(52 * v for v in up(s * 0.6))), s * 0.6)
    plate(ctx, [(-32, -20), (34, -22), (38, 14), (-32, 16)], c["trim"], r=9)  # abs
    ctx.restore()
    bone(ctx, chest, s)
    plate(ctx, [(-42, -68), (22, -74), (52, -52), (58, -10), (50, 30), (4, 42), (-40, 32), (-52, -24)], c["armor"], r=18)
    plate(ctx, [(-30, -78), (16, -82), (26, -66), (-26, -64)], c["trim"], r=7)  # collar
    ctx.restore()
    bone(ctx, head, h)
    draw_head(ctx, c, ch)
    ctx.restore()
    # prop + near arm
    if name == "ryze":
        bone(ctx, r_org, r_ang)
        draw_rifle(ctx)
        ctx.restore()
        draw_arm(ctx, c, sh_near, grip, r_ang + 1.45, 1.0)
    else:
        draw_arm(ctx, c, sh_near, (ch["hand_x"], ch["hand_y"]), ch["hand_a"], 1.0, held=draw_letter)
    ctx.restore()


# ---------- scene ----------
random.seed(11)
DUST = [(random.uniform(0, 2200), random.uniform(380, 900), random.uniform(1, 3), random.uniform(6, 22)) for _ in range(70)]
SCRUB = [(random.uniform(0, 1920), random.uniform(700, 1000), random.uniform(0.6, 1.3)) for _ in range(16)]
PEBBLES = [(random.uniform(0, 1920), random.uniform(640, 1060), random.uniform(3, 9)) for _ in range(60)]


def poly(ctx, pts, color, r=10, lw=0):
    ctx.new_path()
    round_poly(ctx, pts, r)
    ctx.set_source_rgb(*color)
    if lw:
        ctx.fill_preserve()
        ctx.set_source_rgb(*OUT)
        ctx.set_line_width(lw)
        ctx.stroke()
    else:
        ctx.fill()


def draw_background(ctx, t):
    # mesas (hazy far -> nearer)
    poly(ctx, [(-100, 640), (-100, 520), (120, 512), (180, 470), (420, 466), (470, 520), (760, 528), (820, 488), (1060, 484),
               (1110, 540), (1380, 548), (1440, 452), (1760, 446), (1800, 520), (2100, 530), (2100, 640)], (0.86, 0.58, 0.47), r=6)
    poly(ctx, [(-100, 660), (-100, 580), (260, 574), (320, 540), (560, 538), (610, 592), (1180, 600), (1230, 556), (1500, 552),
               (1560, 600), (2100, 604), (2100, 660)], (0.73, 0.43, 0.33), r=6)
    # Bolt bunker on the far ridge
    poly(ctx, [(1640, 556), (1720, 556), (1716, 528), (1648, 528)], (0.52, 0.50, 0.50), r=3)
    poly(ctx, [(1652, 540), (1712, 540), (1712, 546), (1652, 546)], (0.20, 0.42, 0.85), r=1)
    # ground
    g = cairo.LinearGradient(0, 600, 0, 1100)
    g.add_color_stop_rgb(0, 0.90, 0.66, 0.42)
    g.add_color_stop_rgb(1, 0.78, 0.50, 0.29)
    ctx.rectangle(-200, 600, 2400, 600)
    ctx.set_source(g)
    ctx.fill()
    for y0, k in ((650, 0.94), (700, 0.92), (770, 0.95), (900, 0.93)):
        ctx.move_to(-200, y0)
        for x in range(-200, 2300, 200):
            ctx.curve_to(x + 60, y0 - 10, x + 140, y0 + 12, x + 200, y0)
        ctx.line_to(2200, y0 + 18)
        ctx.line_to(-200, y0 + 18)
        ctx.close_path()
        ctx.set_source_rgba(0.55, 0.30, 0.15, 0.10)
        ctx.fill()
    for x, y, r in PEBBLES:
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(1, 0.55)
        ctx.arc(0, 0, r, 0, 2 * math.pi)
        ctx.restore()
        ctx.set_source_rgba(0.45, 0.27, 0.16, 0.45)
        ctx.fill()
    # broken tank
    ctx.save()
    ctx.translate(1660, 700)
    ctx.rotate(-0.06)
    poly(ctx, [(-130, 0), (-150, -30), (-120, -52), (120, -52), (150, -30), (130, 0)], (0.36, 0.37, 0.33), r=10, lw=3)
    for i in range(6):
        ctx.arc(-100 + i * 40, -16, 13, 0, 2 * math.pi)
        ctx.set_source_rgb(0.22, 0.22, 0.21)
        ctx.fill()
    poly(ctx, [(-110, -52), (-90, -80), (100, -80), (120, -52)], (0.48, 0.49, 0.43), r=8, lw=3)
    poly(ctx, [(-60, -80), (-40, -112), (40, -112), (60, -80)], (0.44, 0.45, 0.40), r=8, lw=3)
    ctx.restore()
    ctx.save()
    ctx.translate(1660 + 40, 700 - 108)
    ctx.rotate(0.55)
    poly(ctx, [(0, -6), (90, -6), (90, 6), (0, 6)], (0.34, 0.35, 0.31), r=2, lw=3)  # snapped barrel
    ctx.restore()
    poly(ctx, [(1790, 706), (1855, 690), (1860, 700), (1800, 712)], (0.34, 0.35, 0.31), r=2, lw=3)
    # big rock
    poly(ctx, [(1350, 720), (1330, 640), (1390, 560), (1500, 540), (1580, 590), (1600, 680), (1570, 726)],
         (0.58, 0.44, 0.38), r=26, lw=3.5)
    poly(ctx, [(1500, 548), (1580, 594), (1600, 680), (1570, 724), (1520, 720), (1540, 640)], (0.47, 0.34, 0.30), r=20)
    # Knack bunker
    poly(ctx, [(-60, 790), (-60, 470), (300, 460), (410, 520), (430, 790)], (0.60, 0.56, 0.51), r=10, lw=3.5)
    poly(ctx, [(300, 462), (410, 520), (430, 790), (330, 790)], (0.48, 0.44, 0.40), r=8)
    poly(ctx, [(30, 560), (250, 556), (250, 586), (30, 590)], (0.10, 0.10, 0.12), r=8)  # slit window
    poly(ctx, [(110, 630), (170, 650), (110, 670), (130, 650)], (0.92, 0.48, 0.12), r=2)  # chevron
    poly(ctx, [(150, 630), (210, 650), (150, 670), (170, 650)], (0.92, 0.48, 0.12), r=2)
    for i in range(7):  # sandbags
        x = -20 + i * 62
        poly(ctx, [(x, 790), (x + 4, 760), (x + 60, 758), (x + 64, 790)], (0.74, 0.62, 0.44), r=12, lw=2.6)
    # Knack flag on the bunker roof
    ctx.set_source_rgb(*OUT)
    ctx.set_line_width(5)
    ctx.move_to(250, 466)
    ctx.line_to(250, 330)
    ctx.stroke()
    ctx.new_path()
    ctx.move_to(250, 336)
    for i in range(1, 11):
        x = 250 + i * 10
        ctx.line_to(x, 336 + 5 * math.sin(t * 5 - i * 0.7) * i / 10)
    for i in range(10, -1, -1):
        x = 250 + i * 10
        ctx.line_to(x, 386 + 5 * math.sin(t * 5 - i * 0.7) * i / 10)
    ctx.close_path()
    ctx.set_source_rgb(0.92, 0.48, 0.12)
    ctx.fill_preserve()
    ctx.set_source_rgb(*OUT)
    ctx.set_line_width(2.6)
    ctx.stroke()
    # scrub
    for x, y, k in SCRUB:
        if 640 < x < 1290 and y < 860:
            continue
        ctx.set_source_rgba(0.42, 0.36, 0.18, 0.9)
        ctx.set_line_width(2.4)
        for j in range(7):
            a = -math.pi / 2 + (j - 3) * 0.32 + 0.05 * math.sin(t * 2 + x)
            ctx.move_to(x, y)
            ctx.line_to(x + 26 * k * math.cos(a), y + 26 * k * math.sin(a))
        ctx.stroke()


def draw_sky(ctx):
    g = cairo.LinearGradient(0, 0, 0, 650)
    g.add_color_stop_rgb(0, 0.10, 0.18, 0.34)
    g.add_color_stop_rgb(0.55, 0.62, 0.42, 0.40)
    g.add_color_stop_rgb(0.85, 0.96, 0.60, 0.30)
    g.add_color_stop_rgb(1, 0.99, 0.80, 0.48)
    ctx.rectangle(0, 0, W, H)
    ctx.set_source(g)
    ctx.fill()


def draw_sun(ctx):
    rg = cairo.RadialGradient(560, 470, 10, 560, 470, 420)
    rg.add_color_stop_rgba(0, 1, 0.92, 0.7, 0.9)
    rg.add_color_stop_rgba(0.12, 1, 0.80, 0.45, 0.55)
    rg.add_color_stop_rgba(1, 1, 0.65, 0.3, 0)
    ctx.arc(560, 470, 420, 0, 2 * math.pi)
    ctx.set_source(rg)
    ctx.fill()


def draw_dust(ctx, t):
    for x, y, r, sp in DUST:
        xx = (x + t * sp) % 2200 - 140
        yy = y + 6 * math.sin(t * 0.8 + x)
        ctx.arc(xx, yy, r, 0, 2 * math.pi)
        ctx.set_source_rgba(1, 0.9, 0.7, 0.22)
        ctx.fill()


def camera(t):
    for t0, t1, (cx, cy, z0, z1) in SHOTS:
        if t0 <= t < t1:
            return cx, cy, z0 + (z1 - z0) * (t - t0) / (t1 - t0)
    return SHOTS[-1][2][0], SHOTS[-1][2][1], SHOTS[-1][2][3]


def draw_caption(ctx, t):
    for sp, t0, t1, text in CAPTIONS:
        if t0 <= t <= t1:
            a = min(1, (t - t0) / 0.12, (t1 - t) / 0.12)
            ctx.select_font_face("Inter Display", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
            ctx.set_font_size(46)
            ext = ctx.text_extents(text)
            x, y = (W - ext.width) / 2 - ext.x_bearing, 1010
            ctx.new_path()
            ctx.move_to(x, y)
            ctx.text_path(text)
            ctx.set_line_join(cairo.LINE_JOIN_ROUND)
            ctx.set_source_rgba(0.05, 0.04, 0.05, 0.85 * a)
            ctx.set_line_width(8)
            ctx.stroke_preserve()
            col = (1, 0.80, 0.55) if sp == "ryze" else (1, 0.93, 0.62)
            ctx.set_source_rgba(*col, a)
            ctx.fill()


def frame(ctx, t, chans):
    cx, cy, z = camera(t)
    draw_sky(ctx)
    ctx.save()
    ctx.translate(W / 2, H / 2)
    ctx.scale(z, z)
    ctx.translate(-cx, -cy)
    ctx.save()  # sun/sky details get a little parallax
    ctx.translate(cx * 0.3, cy * 0.15)
    draw_sun(ctx)
    ctx.restore()
    draw_background(ctx, t)
    draw_character(ctx, "ryze", chans["ryze"], z)
    draw_character(ctx, "pip", chans["pip"], z)
    draw_dust(ctx, t)
    ctx.restore()
    # warm grade + vignette
    vg = cairo.RadialGradient(W / 2, H / 2, 400, W / 2, H / 2, 1250)
    vg.add_color_stop_rgba(0, 0, 0, 0, 0)
    vg.add_color_stop_rgba(1, 0.08, 0.03, 0.02, 0.45)
    ctx.rectangle(0, 0, W, H)
    ctx.set_source(vg)
    ctx.fill()
    draw_caption(ctx, t)
