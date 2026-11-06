"""Voice lineup: the same short bit read by a few voice pairs, so the hosts' voices can be picked by ear.
Speaker A = Caboose-style (sweet, slow, dim, sincere); speaker B = Church/Tucker-style (sarcastic, cocky, exasperated).
One voice request per pair. Writes out/pair-<n>-<voiceA>-<voiceB>.mp3."""
import os, subprocess, sys, wave

sys.path.insert(0, os.path.dirname(__file__))
from make_episode import OUT, RATE, voice

PAIRS = [("Umbriel", "Algenib"), ("Achird", "Fenrir"), ("Puck", "Zubenelgenubi"), ("Enceladus", "Orus")]
A = "sweet, slow and sincere, a little dim and easily delighted, like a big friendly kid who means every word"
B = "sarcastic, cocky and exasperated, deadpan, laid-back until he snaps"
BIT = [
    ("A", "Good morning everybody! I made pancakes. They are shaped like Grand Theft Auto."),
    ("B", "That's a circle, dude. You made a circle."),
    ("A", "It is a very fast circle. It stole a car."),
    ("B", "Okay. GTA 6 is two weeks out and you're telling me the pancake committed a felony."),
    ("A", "I did not tell him to do that. He has his own life now."),
    ("B", "Great. Love that for the pancake. Can we please do the news before I lose my mind?"),
]

if __name__ == "__main__":
    key = os.environ["GEMINI_API_KEY"]
    os.makedirs(OUT, exist_ok=True)
    for n, (va, vb) in enumerate(PAIRS, 1):
        turns = [{"speaker": s, "text": t, "style": A if s == "A" else B} for s, t in BIT]
        pcm = voice(turns, key, {"A": va, "B": vb})
        wav = os.path.join(OUT, "pair.wav")
        with wave.open(wav, "wb") as w:
            w.setnchannels(1), w.setsampwidth(2), w.setframerate(RATE), w.writeframes(pcm)
        mp3 = os.path.join(OUT, f"pair-{n}-{va}-{vb}.mp3")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-b:a", "64k", mp3], check=True)
        print(f"made {mp3}", file=sys.stderr)
