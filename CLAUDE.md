# Notes for Claude Code

How it fits together and the `script.json` format: `README.md`.

- Make an episode: `PYTHONUTF8=1 .venv/Scripts/python.exe -m explainer episodes/<slug>` (run it in the background).
- Check visual changes by eye: render, then look at frames (`ffmpeg ... -vf fps=1,tile=...`).
- Writing a script (what holds up in research on explainers and short video):
  - Plan each visual first, then write the line that goes with it.
  - Open in 1-3 s with the payoff image and a surprising claim, then promise what is coming ("three tricks, and the
    last one is the sneakiest") and pay it off.
  - Frame the episode as a question; number the parts so the viewer knows where they are.
  - A "wait, what?" surprise about every 10 s.
  - Something changes on screen every ~1.5 s: a new visual, a camera move (`focus`) or a hit on the key word.
  - Only what the viewer needs: cut any beat that doesn't move the answer forward.
  - Every key fact also shows on screen (number, stamp, label): many watch on mute.
  - End on a line that runs into the first one, over the first visual, so the video loops.
  - Put the claims to verify in `facts_to_check`.
- Checks: `uvx pyflakes explainer tests`, `.venv/Scripts/python.exe -m pytest -q`, `npx tsc --noEmit` in `renderer/`.
