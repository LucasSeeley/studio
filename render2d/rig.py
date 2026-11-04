"""2D cut-out puppet built from the ChatGPT parts sheets (side view, facing right).
pose angles (radians): limbs 0 = hanging straight down, + = swung forward. spine/neck 0 = upright, + = lean forward."""
import json, math, os
import cairo

ART = os.path.join(os.path.dirname(__file__), "../series/hostile-terms/ep-test/art/parts")

# Joint pivots in each part image (px). Limb ends come from parts.py; the rest were placed by eye on the sheet.
MANUAL = {
    "torso": {"waist": (195, 362), "neck": (200, 32), "shoulder": (92, 228), "shoulder_far": (150, 215), "pack": (30, 175)},
    "helmet": {"neck": (125, 196)},
    "backpack": {"mount": (185, 150)},
}
# Pauldron gets redrawn over the near arm so the arm tucks under it.
PAULDRON = [(4, 192), (8, 118), (44, 68), (110, 44), (172, 50), (216, 96), (230, 170), (208, 218), (150, 222), (62, 206)]
# Per-part scale so the parts match the turnaround sheet proportions.
SCALE = {"helmet": 1.0, "torso": 0.92, "pelvis": 0.9, "backpack": 0.85, "upper_arm": 0.88, "forearm": 0.86,
         "hand_open": 0.72, "fist": 0.72, "point": 0.72, "thigh": 0.8, "shin": 0.72, "boot": 0.74}


class Puppet:
    def __init__(self, name):
        self.meta = json.load(open(os.path.join(ART, name + ".json")))
        self.img = {k: cairo.ImageSurface.create_from_png(os.path.join(ART, name, k + ".png")) for k in self.meta}
        for k, m in self.meta.items():
            m["p0"], m["p1"] = tuple(m["p0"]), tuple(m["p1"])
        self.name = name

    def hip_height(self):
        """Hip-to-sole distance for straight legs (puppet px)."""
        b = self.meta["boot"]
        return self.length("thigh") + self.length("shin") + (b["size"][1] - b["p0"][1]) * SCALE["boot"] - 8

    def length(self, part):
        m = self.meta[part]
        return math.dist(m["p0"], m["p1"]) * SCALE[part]

    def blit(self, ctx, part, anchor_px, world, rot, clip=None):
        ctx.save()
        ctx.translate(*world)
        ctx.rotate(rot)
        k = SCALE[part]
        ctx.scale(k, k)
        ctx.translate(-anchor_px[0], -anchor_px[1])
        if clip:
            ctx.new_path()
            ctx.move_to(*clip[0])
            for p in clip[1:]:
                ctx.line_to(*p)
            ctx.close_path()
            ctx.clip()
        ctx.set_source_surface(self.img[part], 0, 0)
        ctx.paint()
        ctx.restore()

    def limb(self, ctx, part, start, theta, draw=True):
        """Place a limb part from joint `start` pointing along theta. Returns the far joint."""
        m = self.meta[part]
        (x0, y0), (x1, y1) = m["p0"], m["p1"]
        dir_w = math.atan2(math.cos(theta), math.sin(theta))
        rot = dir_w - math.atan2(y1 - y0, x1 - x0)
        if draw:
            self.blit(ctx, part, m["p0"], start, rot)
        L = self.length(part)
        return (start[0] + L * math.sin(theta), start[1] + L * math.cos(theta))

    def local(self, part, px, origin_px, world, rot):
        """World position of pixel px of a part placed with origin_px at world, rotated by rot."""
        k = SCALE[part]
        dx, dy = (px[0] - origin_px[0]) * k, (px[1] - origin_px[1]) * k
        c, s = math.cos(rot), math.sin(rot)
        return (world[0] + dx * c - dy * s, world[1] + dx * s + dy * c)

    def draw(self, ctx, p, hand="fist", far_hand="fist", prop=None, prop_far=None):
        """p: dict of pose angles + root (hip) position. Draws back to front."""
        hip = p["root"]
        pel = self.meta["pelvis"]
        pel_rot = p.get("pelvis", 0.0)
        waist = self.local("pelvis", pel["p0"], pel["p1"], hip, pel_rot)
        T = MANUAL["torso"]
        spine = p["spine"]
        trot = spine  # torso image axis is upright already
        neck = self.local("torso", T["neck"], T["waist"], waist, trot)
        sh_near = self.local("torso", T["shoulder"], T["waist"], waist, trot)
        sh_far = self.local("torso", T["shoulder_far"], T["waist"], waist, trot)
        pack = self.local("torso", T["pack"], T["waist"], waist, trot)

        def leg(side, dark):
            knee = self.limb(ctx, "thigh", hip_side(side), p[f"thigh_{side}"])
            ankle = self.limb(ctx, "shin", knee, p[f"thigh_{side}"] + p[f"knee_{side}"])
            b = self.meta["boot"]
            self.blit(ctx, "boot", b["p0"], ankle, p.get(f"foot_{side}", 0.0))

        def hip_side(side):
            return (hip[0] + (-6 if side == "far" else 4), hip[1] + (-4 if side == "far" else 0))

        def arm(side, handpart, held):
            sh = sh_far if side == "far" else sh_near
            elbow = self.limb(ctx, "upper_arm", sh, p[f"arm_{side}"])
            fa = p[f"arm_{side}"] + p[f"elbow_{side}"]
            wrist = self.limb(ctx, "forearm", elbow, fa)
            h = self.meta[handpart]
            hand_dir = fa + p.get(f"wrist_{side}", 0.0)
            rot = math.atan2(math.cos(hand_dir), math.sin(hand_dir)) - math.atan2(h["p1"][1] - h["p0"][1], h["p1"][0] - h["p0"][0])
            if held:
                held(ctx, wrist, hand_dir)
            self.blit(ctx, handpart, h["p0"], wrist, rot)
            return wrist, hand_dir

        # back to front; far-side limbs get shaded so the body reads in depth
        ctx.push_group()
        arm("far", far_hand, prop_far)
        leg("far", True)
        far = ctx.pop_group()
        ctx.set_source(far)
        ctx.paint()
        ctx.set_source_rgba(0.12, 0.05, 0.08, 0.38)
        ctx.mask(far)
        self.blit(ctx, "backpack", MANUAL["backpack"]["mount"], pack, trot)
        self.blit(ctx, "pelvis", pel["p1"], hip, pel_rot)
        leg("near", False)
        self.blit(ctx, "torso", T["waist"], waist, trot)
        hrot = trot + p["neck"]
        self.blit(ctx, "helmet", MANUAL["helmet"]["neck"], neck, hrot)
        out = arm("near", hand, prop)
        self.blit(ctx, "torso", T["waist"], waist, trot, clip=PAULDRON)
        return {"neck": neck, "hand": out[0], "hand_dir": out[1], "waist": waist}


def rest(root):
    return {"root": root, "spine": 0.0, "neck": 0.0, "pelvis": 0.0,
            "thigh_near": 0.05, "knee_near": -0.05, "thigh_far": -0.08, "knee_far": 0.0,
            "arm_near": 0.08, "elbow_near": 0.25, "arm_far": -0.05, "elbow_far": 0.2}
