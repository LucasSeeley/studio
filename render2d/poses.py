"""Cut a ChatGPT pose sheet (2 rows x 3 full-body poses on flat gray) into RGBA poses, each split into
body + helmet so the helmet can bob while talking (RvB-style limited animation)."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd


def cut_sheet(path):
    a = np.asarray(Image.open(path).convert("RGB")).astype(np.int16)
    bg = np.median(np.concatenate([a[:10].reshape(-1, 3), a[:, :10].reshape(-1, 3)]), 0)
    fg = np.abs(a - bg).sum(2) > 30
    fg[-8:] = False  # screenshot capture leaves a light strip on the last rows
    lab, _ = nd.label(nd.binary_dilation(fg, iterations=3))
    figs = [(s, i + 1) for i, s in enumerate(nd.find_objects(lab))
            if (lab[s] == i + 1).sum() > 20000 and s[1].stop - s[1].start < a.shape[1] * 0.6]
    assert len(figs) == 6, f"{path}: found {len(figs)} poses"
    figs.sort(key=lambda f: (f[0][0].start > a.shape[0] / 2, f[0][1].start))
    poses = []
    for s, idx in figs:
        m = fg[s] & (lab[s] == idx)
        m = nd.binary_closing(m, iterations=2)
        holes = nd.binary_fill_holes(m) & ~m
        hl, hn = nd.label(holes)  # fill only pinholes, keep real gaps (between legs, under arms)
        if hn:
            sizes = nd.sum(holes, hl, range(1, hn + 1))
            m |= np.isin(hl, 1 + np.flatnonzero(sizes < 300))
        big, n = nd.label(m)  # keep only the figure itself, not the drawn motion lines
        if n > 1:
            m = big == (np.argmax(nd.sum(m, big, range(1, n + 1))) + 1)
        rgb = a[s].clip(0, 255).astype(np.uint8)
        poses.append(split_head(rgb, m))
    return poses


def split_head(rgb, m):
    """Find the visor (biggest near-black blob in the top third) and carve the helmet around it."""
    h, w = m.shape
    dark = (rgb.max(2) < 45) & m
    dark[int(h * 0.35):] = False
    dark = nd.binary_opening(dark, iterations=4)  # drop the ink outlines, keep the solid visor
    lab, n = nd.label(dark)
    assert n, "no visor found"
    vis = lab == (np.argmax(nd.sum(dark, lab, range(1, n + 1))) + 1)
    ys, xs = np.nonzero(vis)
    vx0, vx1, vy0, vy1 = xs.min(), xs.max(), ys.min(), ys.max()
    vw, vh = vx1 - vx0, vy1 - vy0
    hx0, hx1 = int(vx0 - 0.75 * vw), int(vx1 + 0.3 * vw)
    hy1 = int(vy1 + 0.55 * vh)
    box = np.zeros_like(m)
    box[: max(0, hy1), max(0, hx0): hx1] = True
    head = m & box
    lab2, n2 = nd.label(head)  # the helmet is the box piece that contains the visor
    head = np.isin(lab2, np.unique(lab2[vis & head]))
    head = nd.binary_fill_holes(head)
    pivot = ((vx0 + vx1) / 2 - 0.15 * vw, hy1 - 0.15 * vh)
    soft = lambda mm: (nd.gaussian_filter(mm.astype(np.float32), 0.6) * 255).astype(np.uint8)
    body = m & ~(head & (np.arange(h)[:, None] < vy1))  # lower helmet stays on the body as filler when the head bobs
    body_rgba = np.dstack([rgb, soft(body)])
    head_rgba = np.dstack([rgb, soft(head)])
    return {"body": Image.fromarray(body_rgba, "RGBA"), "head": Image.fromarray(head_rgba, "RGBA"),
            "head_mask": head, "pivot": pivot, "size": (w, h)}


if __name__ == "__main__":
    import sys
    from PIL import ImageDraw
    for ch in ("ryze", "pip"):
        ps = cut_sheet(f"{sys.argv[1]}/poses_{ch}.png")
        tiles = []
        for p in ps:
            t = Image.new("RGB", p["size"], (60, 140, 80))
            t.paste(p["body"], (0, 0), p["body"])
            red = Image.new("RGBA", p["size"], (255, 0, 0, 0))
            red.putalpha(Image.fromarray((p["head_mask"] * 110).astype(np.uint8)))
            t.paste(red, (0, 0), red)
            d = ImageDraw.Draw(t)
            x, y = p["pivot"]
            d.ellipse([x - 6, y - 6, x + 6, y + 6], outline=(0, 255, 255), width=3)
            tiles.append(t)
        out = Image.new("RGB", (sum(t.width for t in tiles), max(t.height for t in tiles)), (255, 255, 255))
        x = 0
        for t in tiles:
            out.paste(t, (x, 0))
            x += t.width
        out.save(f"/tmp/claude-0/poses_{ch}.png")
