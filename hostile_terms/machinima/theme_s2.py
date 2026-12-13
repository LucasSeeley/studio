"""Season 2 music (General MIDI via fluidsynth, plus a synthesized low-end hit): an over-serious military intro sting (web/theme_s2.wav)
and a title-card sting (web/outro_s2.wav). Cheap but sincere: dead serious on top, with a tuba button that gives the joke away.
Intro: 0.6 s snare roll -> big hit at 0.6 s -> bugle call -> final chord stab at HIT2 s (lands on the cut into the first line) -> tuba 'bomp' -> hall tail.
Outro: 0.8 s snare roll -> impact + decaying brass stab at OUT_HIT s (lands on the title card)."""
import subprocess, wave
import mido, numpy as np

SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'; TMP = '/tmp/ht_theme_s2'; BPM = 100; SPB = 60 / BPM
HIT2 = 4 * SPB  # 2.4 s: the intro's final chord
OUT_HIT = 0.8   # outro: impact this long after the roll starts
subprocess.run(['mkdir', '-p', TMP])

def render(name, parts, lows, length):
    B = 480; mid = mido.MidiFile(ticks_per_beat=B)
    for ch, prog, notes in parts:
        t = mido.MidiTrack(); mid.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM)))
        if ch != 9: t.append(mido.Message('program_change', program=prog, channel=ch))
        t.append(mido.Message('control_change', control=91, value=50, channel=ch))  # a little hall
        ev = []
        for s, l, p, v in notes: ev += [(round(s * B), 'note_on', p, v), (round((s + l) * B), 'note_off', p, 0)]
        now = 0
        for at, kind, p, v in sorted(ev, key=lambda e: (e[0], e[1] == 'note_on')): t.append(mido.Message(kind, note=p, velocity=v, channel=ch, time=at - now)); now = at
    mid.save(f'{TMP}/{name}.mid')
    subprocess.run(['fluidsynth', '-ni', '-g', '0.8', '-r', '48000', '-F', f'{TMP}/{name}_raw.wav', SF, f'{TMP}/{name}.mid'], check=True, capture_output=True)
    with wave.open(f'{TMP}/{name}_raw.wav') as w: x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768
    n = int(length * 48000); x = np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]
    t = np.arange(n) / 48000
    for at, k in lows:  # the felt-more-than-heard low hit: a 62->38 Hz drop with a fast decay
        u = np.clip(t - at, 0, None); env = (t >= at) * np.exp(-u * 4.5)
        x += (k * env * np.sin(2 * np.pi * (38 * u + 24 * (1 - np.exp(-u * 6)) / 6)))[:, None]
    x *= 0.89 / np.abs(x).max()
    with wave.open(f'{TMP}/{name}_mix.wav', 'wb') as w: w.setnchannels(2), w.setsampwidth(2), w.setframerate(48000), w.writeframes((x * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{TMP}/{name}_mix.wav', '-af', f'loudnorm=I=-16:TP=-1.5,afade=t=out:st={length - 0.6:.2f}:d=0.6',
                    '-ar', '48000', '-ac', '2', f'web/{name}.wav'], check=True)
    print(f'web/{name}.wav')

# ---- intro (beats at 100 bpm; the roll is beat 0-1) ----
Bb, F = 46, 41  # B-flat major, played straight-faced
roll = [(i / 8, 0.1, 38, 45 + i * 9) for i in range(8)]
march = [(b, 0.2, 38, 95) for b in (1.5, 2, 2.25, 2.5, 3, 3.5, 3.75)]
drums = roll + march + [(1, 0.5, 36, 125), (1, 1.0, 49, 112), (4, 0.6, 36, 127), (4, 1.5, 49, 118), (3.75, 0.2, 38, 110)]
call = [(1.5, 0.3, 65, 108), (1.83, 0.17, 65, 100), (2, 0.5, 70, 112), (2.5, 0.3, 74, 110), (2.83, 0.17, 74, 100), (3, 0.75, 77, 118), (3.75, 0.25, 74, 105)]
render('theme_s2', [
    (9, 0, drums),
    (0, 56, [(1, 0.4, 70, 120), (1, 0.4, 74, 115)] + call + [(4, 0.55, 82, 124), (4, 0.55, 77, 118)]),   # trumpets
    (1, 60, [(1, 0.45, 62, 110), (1, 0.45, 65, 105), (1.5, 2.3, 62, 90), (4, 0.55, 70, 115), (4, 0.55, 74, 110)]),   # horns
    (2, 57, [(1, 0.5, Bb + 12, 120), (1, 0.5, F + 12, 118), (2, 1.0, F + 12, 95), (3, 0.9, Bb + 12, 100), (4, 0.55, Bb + 12, 124), (4, 0.55, F + 24, 118)]),   # trombones
    (3, 58, [(1, 0.6, Bb, 125), (2, 0.4, F, 100), (3, 0.4, Bb, 105), (4, 0.55, 34, 127), (4.65, 0.28, 34, 112)]),   # tuba, and its little 'bomp' right after the big chord
    (4, 47, [(1, 0.5, 38, 120)] + [(3.5 + i / 16, 0.06, 41, 70 + i * 6) for i in range(8)] + [(4, 1.0, 34, 127)]),   # timpani: hit, roll, hit
], [(1 * SPB, 0.55), (4 * SPB, 0.75)], 5.0)

# ---- outro: short roll, then impact + a brass stab that rings out ----
o = OUT_HIT / SPB  # roll length in beats
render('outro_s2', [
    (9, 0, [(i * o / 12, 0.08, 38, 50 + i * 6) for i in range(12)] + [(o, 0.6, 36, 127), (o, 2.0, 49, 120), (o, 2.0, 57, 100)]),
    (0, 56, [(o, 1.0, 82, 124), (o, 1.0, 77, 118), (o, 1.0, 74, 112)]),
    (1, 61, [(o, 1.4, 70, 120), (o, 1.4, 65, 115)]),   # brass section
    (2, 57, [(o, 1.6, Bb + 12, 124), (o, 1.6, F + 12, 120)]),
    (3, 58, [(o, 1.8, Bb, 127)]),
    (4, 47, [(i * o / 12, 0.05, 41, 60 + i * 5) for i in range(12)] + [(o, 1.5, 34, 127)]),
], [(OUT_HIT, 0.85)], 3.6)
