"""Cut a ChatGPT parts sheet (12 separated parts on flat gray) into RGBA part images + joint pivots.
Usage: python parts.py ../series/hostile-terms/ep-test/art  -> art/parts/<char>/<part>.png + art/parts/<char>.json"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

# Sheet layout ChatGPT produced (row 1 then row 2, left to right).
ORDER = ["helmet", "torso", "pelvis", "backpack", "upper_arm", "forearm", "hand_open", "fist", "point", "thigh", "shin", "boot"]


def cut(sheet):
    a = np.asarray(Image.open(sheet).convert("RGB")).astype(np.int16)
    bg = np.median(np.concatenate([a[:20].reshape(-1, 3), a[-20:].reshape(-1, 3)]), 0)
    fg = nd.binary_closing(np.abs(a - bg).sum(2) > 28, iterations=2)
    lab, _ = nd.label(nd.binary_dilation(fg, iterations=4))
    comps = [(s, i + 1) for i, s in enumerate(nd.find_objects(lab)) if (lab[s] == i + 1).sum() > 1500]
    assert len(comps) == len(ORDER), f"{sheet}: found {len(comps)} parts, expected {len(ORDER)}"
    row = lambda s: 0 if (s[0].start + s[0].stop) / 2 < a.shape[0] / 2 else 1
    comps.sort(key=lambda c: (row(c[0]), c[0][1].start))
    parts = {}
    for name, (s, idx) in zip(ORDER, comps):
        m = nd.binary_fill_holes(fg & (lab == idx))[s]
        alpha = nd.gaussian_filter(m.astype(np.float32), 0.7)  # soften the cut edge by ~1px
        rgba = np.dstack([a[s].clip(0, 255).astype(np.uint8), (alpha * 255).astype(np.uint8)])
        parts[name] = (Image.fromarray(rgba, "RGBA"), m)
    return parts


def ends(m):
    """Centres of the rounded joint caps at the top and bottom of a vertical limb part."""
    h = m.shape[0]
    rows = np.flatnonzero(m.any(1))
    top, bot = rows[0], rows[-1]
    band = max(3, int(0.12 * h))
    cx = lambda r0, r1: float(np.mean(np.nonzero(m[r0:r1])[1]))
    return (cx(top, top + band), top + band * 1.1), (cx(bot - band, bot), bot - band * 1.1)


def main(art):
    for ch in ("ryze", "pip"):
        out = os.path.join(art, "parts", ch)
        os.makedirs(out, exist_ok=True)
        meta = {}
        for name, (img, m) in cut(os.path.join(art, f"parts_{ch}.png")).items():
            img.save(os.path.join(out, name + ".png"))
            h, w = m.shape
            if name in ("upper_arm", "forearm", "thigh", "shin", "pelvis"):
                p0, p1 = ends(m)
            elif name in ("hand_open", "fist", "point"):  # wrist cuff on the left, fingers right
                cols = np.flatnonzero(m.any(0))
                ys = np.nonzero(m[:, cols[0]:cols[0] + 12])[0]
                p0, p1 = (cols[0] + 14.0, float(ys.mean())), (float(w), float(ys.mean()))
            elif name == "boot":  # ankle = centre of the top cylinder
                p0, p1 = ends(m)[0], (float(w), float(h))
            else:
                p0, p1 = (w / 2, h), (w / 2, 0.0)
            meta[name] = {"size": [w, h], "p0": [round(v, 1) for v in p0], "p1": [round(v, 1) for v in p1]}
        json.dump(meta, open(os.path.join(art, "parts", ch + ".json"), "w"), indent=1)
        print(ch, {k: v["size"] for k, v in meta.items()})


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../series/hostile-terms/ep-test/art")
