import cv2, numpy as np
from PIL import Image
from rembg import remove, new_session
SESS = new_session('isnet-general-use')
for name in ['brick','ryze','fitz','pip','jett','zane']:
    im = cv2.imread(f'{name}.jpg'); crop = im[:, 0:300].copy(); h, w = crop.shape[:2]
    up = cv2.resize(crop, (w * 3, h * 3), interpolation=cv2.INTER_LANCZOS4)
    a_ = np.array(remove(Image.fromarray(up[..., ::-1]), session=SESS, only_mask=True))
    m = cv2.resize(a_, (w, h), interpolation=cv2.INTER_AREA); m = np.where(m > 110, 255, 0).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m); keep = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 400]
    m = cv2.GaussianBlur((np.isin(lab, keep) * 255).astype(np.uint8), (3, 3), 0)
    ys, xs = np.where(m > 128); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    rgba = np.dstack([crop, m])[y0:y1 + 1, x0:x1 + 1]; ch, cw = rgba.shape[:2]; S = int(ch * 1.12)
    cv = np.zeros((S, S, 4), np.uint8); oy, ox = (S - ch) // 2, (S - cw) // 2; cv[oy:oy + ch, ox:ox + cw] = rgba
    cv2.imwrite(f'front/ht_s2_{name}.png', cv2.resize(cv, (1024, 1024), interpolation=cv2.INTER_LANCZOS4)); print(name, cw, ch, x0, x1)
