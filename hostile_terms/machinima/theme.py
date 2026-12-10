"""Makes the Hostile Terms intro sting (web/theme.wav): a snare roll into an over-serious brass fanfare, about 6 s, General MIDI via fluidsynth."""
import subprocess
import mido

BEAT = 480; mid = mido.MidiFile(ticks_per_beat=BEAT)
def track(prog, ch):
    t = mido.MidiTrack(); mid.tracks.append(t)
    t.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(112)))
    if ch != 9: t.append(mido.Message('program_change', program=prog, channel=ch))
    return t
def play(t, ch, notes):  # notes: (start_beat, length_beat, pitch, velocity), any order
    ev = []
    for s, l, p, v in notes: ev += [(round(s * BEAT), 'note_on', p, v), (round((s + l) * BEAT), 'note_off', p, 0)]
    now = 0
    for at, kind, p, v in sorted(ev, key=lambda e: (e[0], e[1] == 'note_on')):
        t.append(mido.Message(kind, note=p, velocity=v, channel=ch, time=at - now)); now = at

# snare: a one-bar roll getting louder, then march hits under the fanfare
play(track(0, 9), 9, [(i / 4, 0.2, 38, 40 + i * 5) for i in range(16)] + [(b, 0.25, 38, 100) for b in (4, 5, 5.5, 6, 7)] + [(8, 0.5, 49, 110), (8, 0.5, 36, 120)])
# trumpets: rising call, then the big held note
play(track(56, 0), 0, [(4, 0.5, 67, 105), (4.5, 0.5, 72, 108), (5, 0.5, 76, 110), (5.5, 1.5, 79, 115), (7, 0.33, 76, 100), (7.33, 0.33, 77, 100), (7.66, 0.34, 79, 105), (8, 3.0, 84, 120)])
play(track(56, 1), 1, [(5.5, 1.5, 72, 95), (8, 3.0, 76, 105)])
# trombones + tuba: the floor under it
play(track(57, 2), 2, [(4, 1.5, 48, 100), (5.5, 1.5, 55, 100), (7, 1, 53, 95), (8, 3.0, 48, 110), (8, 3.0, 55, 105)])
play(track(58, 3), 3, [(4, 1.5, 36, 105), (5.5, 1.5, 43, 100), (8, 3.0, 36, 115)])
# timpani on the downbeats
play(track(47, 4), 4, [(4, 0.5, 43, 110), (6, 0.5, 43, 100), (7.5, 0.25, 43, 90), (7.75, 0.25, 43, 100), (8, 1.0, 36, 127)])

mid.save('/tmp/claude-0/s/979662946243/scratchpad/theme.mid')
subprocess.run(['fluidsynth', '-ni', '-g', '0.9', '-r', '48000', '-F', '/tmp/claude-0/s/979662946243/scratchpad/theme_raw.wav',
                '/usr/share/sounds/sf2/FluidR3_GM.sf2', '/tmp/claude-0/s/979662946243/scratchpad/theme.mid'], check=True, capture_output=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/claude-0/s/979662946243/scratchpad/theme_raw.wav',
                '-af', 'silenceremove=start_periods=1:start_threshold=-60dB,areverse,silenceremove=start_periods=1:start_threshold=-60dB,areverse,loudnorm=I=-16:TP=-1.5,afade=t=out:st=6.6:d=1.2',
                '-ar', '48000', '-ac', '2', 'web/theme.wav'], check=True)
print('web/theme.wav')
