"""Make an episode: ``python -m explainer episodes/<slug>`` -> ``finished/<slug>.mp4``.

Voices ``script.json`` with Kokoro, stages the files where Remotion serves them (``renderer/public/episodes/<slug>/``),
renders ``ExplainerShort`` and normalises loudness to -14 LUFS.
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

from explainer.audio import postprocess
from explainer.voice import SAMPLE_RATE, build

ROOT = Path(__file__).resolve().parent.parent
RENDERER = ROOT / "renderer"
FINISHED = ROOT / "finished"


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("episode", type=Path, help="episode folder holding script.json")
    ap.add_argument("--skip-voice", action="store_true", help="reuse the staged voice (visual changes only)")
    a = ap.parse_args(argv)

    ep = a.episode.resolve()
    script = json.loads((ep / "script.json").read_text(encoding="utf-8"))
    slug = ep.name
    stage = RENDERER / "public" / "episodes" / slug
    stage.mkdir(parents=True, exist_ok=True)
    (stage / "script.json").write_text(json.dumps(script, indent=1), encoding="utf-8")

    if not a.skip_voice:
        track, timing = build(script)
        postprocess.write_wav(stage / "voice.wav", track, SAMPLE_RATE)
        (stage / "timing.json").write_text(json.dumps(timing, indent=1), encoding="utf-8")
        words = sum(len(b["words"]) for b in timing["beats"])
        print(f"voice: {timing['duration']:.1f}s, {words / timing['duration'] * 60:.0f} wpm")

    FINISHED.mkdir(exist_ok=True)
    out = FINISHED / f"{slug}.mp4"
    raw = FINISHED / f"{slug}.raw.mp4"
    npx = shutil.which("npx") or "npx"
    subprocess.run([npx, "remotion", "render", "src/index.ts", "ExplainerShort", str(raw),
                    f"--props={json.dumps({'slug': slug})}", "--log=error",
                    # lossless frames and a high-quality encode: text and thin edges stay sharp after platform re-encoding
                    "--image-format=png", "--crf=12", "--x264-preset=slow"], cwd=RENDERER, check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-c:v", "copy",
                    "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", str(out)], check=True)
    raw.unlink()
    print(out)


if __name__ == "__main__":
    sys.exit(main())
