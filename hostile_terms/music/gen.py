# Makes theme-song takes with ACE-Step 1.5 (open source, MIT) on the runner's CPU.
# Reads job.json, writes out/<name>.mp3 and out/log.txt.
import json, os, sys, time, inspect, traceback, shutil, glob
ROOT = os.environ["ACE_ROOT"]; OUT = os.path.abspath(os.environ.get("OUT", "out"))
os.makedirs(OUT, exist_ok=True)
def log(*a):
    s = " ".join(str(x) for x in a); print(s, flush=True)
    open(os.path.join(OUT, "log.txt"), "a").write(s + "\n")
sys.path.insert(0, ROOT)
import torch
torch.set_num_threads(os.cpu_count())
from acestep.handler import AceStepHandler
from acestep.llm_inference import LLMHandler
from acestep.inference import GenerationParams, GenerationConfig, generate_music
def kw(fn, d):
    p = inspect.signature(fn).parameters
    if any(v.kind == v.VAR_KEYWORD for v in p.values()): return d
    return {k: v for k, v in d.items() if k in p}
job = json.load(open(os.environ.get("JOB", "job.json")))
for f in (AceStepHandler.initialize_service, LLMHandler.initialize, GenerationParams, GenerationConfig, generate_music):
    try: log("SIG", getattr(f, "__name__", f), inspect.signature(f))
    except Exception as e: log("SIG?", f, e)
ck = os.path.join(ROOT, "checkpoints")
t0 = time.time()
dit = AceStepHandler()
r = dit.initialize_service(**kw(AceStepHandler.initialize_service, dict(project_root=ROOT, config_path=job.get("dit", "acestep-v15-turbo"), device="cpu")))
log("dit init", str(r)[:400], round(time.time() - t0))
llm = LLMHandler()
if job.get("lm"):
    t0 = time.time()
    try:
        r = llm.initialize(**kw(LLMHandler.initialize, dict(checkpoint_dir=ck, lm_model_path=job["lm"], backend="pt", device="cpu")))
        log("lm init", str(r)[:400], round(time.time() - t0))
    except Exception:
        log("lm init failed", traceback.format_exc()[-1500:])
for t in job["takes"]:
    t0 = time.time()
    try:
        d = dict(caption=t["caption"], lyrics=t.get("lyrics", "[Instrumental]"), duration=t.get("duration", 60),
                 inference_steps=t.get("steps", 8), seed=t.get("seed", 1), thinking=t.get("thinking", False), shift=t.get("shift", 3.0))
        for k in ("bpm", "keyscale", "timesignature", "vocal_language", "guidance_scale"):
            if k in t: d[k] = t[k]
        params = GenerationParams(**kw(GenerationParams, d))
        config = GenerationConfig(**kw(GenerationConfig, dict(batch_size=1, use_random_seed=False, audio_format="wav")))
        sd = os.path.join(OUT, "raw_" + t["name"]); os.makedirs(sd, exist_ok=True)
        res = generate_music(dit, llm, params, config, save_dir=sd)
        ok = getattr(res, "success", None)
        log("take", t["name"], "ok" if ok else "FAIL", getattr(res, "error", ""), round(time.time() - t0), "s")
        files = sorted(glob.glob(sd + "/**/*.wav", recursive=True) + glob.glob(sd + "/**/*.flac", recursive=True))
        for i, f in enumerate(files):
            dst = os.path.join(OUT, f"{t['name']}{'' if i == 0 else '_' + str(i)}.mp3")
            os.system(f'ffmpeg -loglevel error -y -i "{f}" -b:a 192k "{dst}"')
        shutil.rmtree(sd, ignore_errors=True)
    except Exception:
        log("take", t["name"], "ERROR", traceback.format_exc()[-2500:])
log("done")
