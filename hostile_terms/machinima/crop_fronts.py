import cv2, numpy as np, sys
from PIL import Image
from rembg import remove, new_session
SESS = new_session('isnet-general-use')
sheets = {"Ryze (Knack) and Zane (Bolt).png": ("ryze", "zane"),
          "Fitz (Knack) and Jett (Bolt).png": ("fitz", "jett"),
          "Pip (Knack) and Brick (Bolt).png": ("pip", "brick")}
for f, names in sheets.items():
    im = cv2.imread(f)
    for row, name in enumerate(names):
        y0, y1 = (0, 495) if row == 0 else (495, 1024)
        crop = im[y0:y1, 315:590].copy()
        h, w = crop.shape[:2]
        up = cv2.resize(crop, (w * 3, h * 3), interpolation=cv2.INTER_LANCZOS4)
        a_ = np.array(remove(Image.fromarray(up[..., ::-1]), session=SESS, only_mask=True))
        m = cv2.resize(a_, (w, h), interpolation=cv2.INTER_AREA)
        m = np.where(m > 110, 255, 0).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(m)
        keep = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 400]
        m = np.isin(lab, keep).astype(np.uint8) * 255
        m = cv2.GaussianBlur(m, (3, 3), 0)
        ys, xs = np.where(m > 128)
        x0, x1, yy0, yy1 = xs.min(), xs.max(), ys.min(), ys.max()
        rgba = np.dstack([crop, m])[yy0:yy1 + 1, x0:x1 + 1]
        ch, cw = rgba.shape[:2]
        S = int(ch * 1.12)
        canvas = np.zeros((S, S, 4), np.uint8)
        oy, ox = (S - ch) // 2, (S - cw) // 2
        canvas[oy:oy + ch, ox:ox + cw] = rgba
        canvas = cv2.resize(canvas, (1024, 1024), interpolation=cv2.INTER_LANCZOS4)
        cv2.imwrite(f"front/ht_s_{name}.png", canvas)
        print(name, (cw, ch))
