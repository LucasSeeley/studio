# Hostile Terms machinima

Episodes are rendered in a cloud session with no PC: a three.js scene (`web/film.html`) runs in headless Chromium,
`render_ep.js` steps through an episode file frame by frame and mixes the voices, and ffmpeg writes the mp4.

1. Voices: put the episode's lines in `hostile_terms/epN.json`, write `epN` into `hostile_terms/current.txt`, push the `ht-voices` branch.
   The workflow voices them with Gemini (key is a GitHub secret) and pushes the audio to branch `ht-voices-out-epN`.
2. `python3 align.py epN voices_epN` cuts the audio into lines (needs `pip install pocketsphinx`).
3. `node render_ep.js episodes/epN.js --stills` for a staging check, then without `--stills` for the full video.

Needs `npm install` (three) and Playwright's Chromium. Soldier model: three.js example `Soldier.glb`.
