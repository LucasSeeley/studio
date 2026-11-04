"""Render the test clip. `python render.py` -> clip.mp4; `python render.py 1.2 9.9` -> still PNGs."""
import subprocess, sys
import cairo
from anim import bake, FPS, warp, VOICED
from draw import W, H, frame

frames = bake()
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
ctx = cairo.Context(surf)

if len(sys.argv) > 1:
    for ts in sys.argv[1:]:
        t = float(ts)
        frame(ctx, warp(t), frames[min(len(frames) - 1, int(t * FPS))])
        surf.write_to_png(f"still_{ts}.png")
    sys.exit()

out = "clip_tmp.mp4"
ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}",
                       "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
                       "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
for i, ch in enumerate(frames):
    frame(ctx, warp(i / FPS), ch)
    surf.flush()
    ff.stdin.write(bytes(surf.get_data()))
ff.stdin.close()
assert ff.wait() == 0
import os
if VOICED:  # add the dialogue track without re-encoding video
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", out, "-i", "out/dialogue.wav", "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "clip_av.mp4"], check=True)
    os.replace("clip_av.mp4", out)
os.replace(out, "clip.mp4")
print("done", len(frames))
