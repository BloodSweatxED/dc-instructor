"""Records the read-aloud clips for the "3D pictures" view.

Run this after changing the wording in src/injury/*-words.js. Clips are named
after their words, so only new lines are recorded and unused ones are removed.

  pip install kokoro-onnx soundfile        (also needs node and ffmpeg)
  python scripts/record-voice.py <kokoro-v1.0.onnx> <voices-v1.0.bin>

Both files come from the "model-files-v1.0" release of
https://github.com/thewh1teagle/kokoro-onnx. Kokoro is Apache 2.0 licensed.
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import soundfile
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/voice"
VOICES = {"en": ("af_heart", "en-us"), "es": ("ef_dora", "es-419")}
SPEED = 0.92
# Say a line a little differently than it is written, where that is clearer.
SAY = {
    "Ice it and lift it": "Ice it, and lift it.",
    "Your X-ray shows no broken bones.": "Your X-ray shows, no broken bones.",
}
# Even loudness, little dead air, and a short pause after each line. Trim
# gently: a higher threshold cuts off soft sounds such as the "r" in "Regrese".
TRIM = "silenceremove=start_periods=1:start_silence=0.06:start_threshold=-55dB,areverse"
CLEAN = (f"{TRIM},{TRIM},"
         "loudnorm=I=-16:TP=-1.5,adelay=60,apad=pad_dur=0.4")

listing = subprocess.run(
    ["node", "--input-type=module", "-e", """
import { allLines, clipName } from './src/injury/content.js';
console.log(JSON.stringify(['en', 'es'].flatMap((lang) => allLines(lang).map((line) => ({ lang, line, name: clipName(lang, line) })))));
"""], cwd=ROOT, capture_output=True, text=True, check=True).stdout
lines = json.loads(listing)

OUT.mkdir(parents=True, exist_ok=True)
for old in set(OUT.glob("*.mp3")) - {OUT / f"{x['name']}.mp3" for x in lines}:
    old.unlink()

kokoro = Kokoro(*sys.argv[1:3])
for x in lines:
    target = OUT / f"{x['name']}.mp3"
    if target.exists():
        continue
    voice, accent = VOICES[x["lang"]]
    line = SAY.get(x["line"], x["line"])
    if line[-1] not in ".?!":
        line += ":" if line.endswith((" if", " si")) else "."  # "if" leads into the list
    audio, rate = kokoro.create(line, voice=voice, speed=SPEED, lang=accent)
    with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
        soundfile.write(wav.name, audio, rate)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav.name, "-af", CLEAN, "-ar", "24000",
                        "-ac", "1", "-b:a", "64k", target], check=True)
    print(target.name, x["line"])
