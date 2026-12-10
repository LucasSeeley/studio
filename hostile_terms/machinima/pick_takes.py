"""Usage: python3 pick_takes.py ep7 [branch ...]  (a later branch's pairs replace the same pairs from earlier ones, e.g. ep2 ep2p to re-record just Ryze_Pip)
Each pair was recorded several times, in chunks of a few lines (raw_<pair>_c<chunk>_t<take>.wav on branch ht-voices-out-<branch or ep>).
Cut every recording into lines, score how much each character sounds like their reference voice (voice_refs/<Name>) chunk by chunk, and keep
each character's best take for each chunk, so a voice that drifts partway through a recording never makes it in. Writes voices_<ep>/lines + lines.json."""
import glob, json, os, shutil, subprocess, sys, wave
from voicematch import emb, sim
EP = sys.argv[1]; BRS = ['ht-voices-out-' + b for b in (sys.argv[2:] or [EP])]
VD = f'voices_{EP}'; T = f'{VD}/takes'; S = '/home/claude/studio'
cfg = json.load(open(f'{S}/hostile_terms/{EP}.json'))
CH = cfg.get('chunk', 0)
shutil.rmtree(T, ignore_errors=True); shutil.rmtree(f'{VD}/lines', ignore_errors=True); os.makedirs(f'{VD}/lines')  # start clean so a missing chunk can't hide behind old lines
subprocess.run(['git', '-C', S, 'fetch', '-q', 'origin'], check=True)
src = {}  # raw file name -> branch it comes from
for BR in BRS:
    got = [n for n in subprocess.run(['git', '-C', S, 'ls-tree', '--name-only', 'origin/' + BR], capture_output=True, text=True, check=True).stdout.split() if n.startswith('raw_') and '_t' in n and '_c' in n]
    pairs = {n[4:-4].rsplit('_t', 1)[0].rsplit('_c', 1)[0] for n in got}
    src = {n: b for n, b in src.items() if n[4:-4].rsplit('_t', 1)[0].rsplit('_c', 1)[0] not in pairs} | {n: BR for n in got}
recs = {}  # (pair, chunk) -> [take dirs]
for n, BR in sorted(src.items()):  # raw_Ryze_Pip_c2_t3.wav
    rest, k = n[4:-4].rsplit('_t', 1); pair, c = rest.rsplit('_c', 1); c = int(c)
    pl = [l for l in cfg['lines'] if l[1] in pair.split('_')]
    part = pl[(c - 1) * CH:c * CH] if CH else pl
    d = f'{T}/{pair}_c{c}_t{k}'; os.makedirs(d)
    with open(f'{d}/raw_{pair}.wav', 'wb') as f: f.write(subprocess.run(['git', '-C', S, 'show', f'origin/{BR}:{n}'], capture_output=True, check=True).stdout)
    json.dump({**cfg, 'pairs': [pair.split('_')], 'lines': part}, open(f'{d}/cfg.json', 'w'))
    subprocess.run(['python3', 'align.py', f'{d}/cfg.json', d], capture_output=True)
    recs.setdefault((pair, c), []).append((d, part))
refs = {s: emb(sorted(glob.glob(f'voice_refs/{s}/*.wav'))) for s in {l[1] for l in cfg['lines']}}
for (pair, c), takes in sorted(recs.items()):
    for spk in pair.split('_'):
        ids = [l[0] for l in takes[0][1] if l[1] == spk]
        if not ids: continue
        scores = {d: round(sim(refs[spk], emb([f'{d}/lines/{i}.wav' for i in ids])), 3) for d, _ in takes if all(os.path.exists(f'{d}/lines/{i}.wav') for i in ids)}
        if not scores: sys.exit(f'{EP}: no usable take for {spk} in chunk {c}')
        best = max(scores, key=scores.get)
        for i in ids: shutil.copy(f'{best}/lines/{i}.wav', f'{VD}/lines/{i}.wav')
        print(f'{EP} {spk} chunk {c}: kept take {best.rsplit("_t", 1)[1]} {sorted(scores.values(), reverse=True)}')
missing = [l[0] for l in cfg['lines'] if not os.path.exists(f'{VD}/lines/{l[0]}.wav')]
if missing: sys.exit(f'{EP}: no audio for {missing}')
for f in glob.glob(f'{VD}/lines/*.wav'):  # tighten long dead air inside lines
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-af', 'silenceremove=stop_periods=-1:stop_duration=0.6:stop_threshold=-40dB:stop_silence=0.45',
                    '-ar', '24000', '-ac', '1', '-c:a', 'pcm_s16le', f + '.tmp.wav'], check=True); os.replace(f + '.tmp.wav', f)
json.dump({os.path.basename(f)[:-4]: round(wave.open(f).getnframes() / 24000, 2) for f in glob.glob(f'{VD}/lines/*.wav')}, open(f'{VD}/lines.json', 'w'))
