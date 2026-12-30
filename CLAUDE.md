# Notes for Claude Code

How it fits together and the `script.json` format: `README.md`.

- Make an episode: `PYTHONUTF8=1 .venv/Scripts/python.exe -m explainer episodes/<slug>` (run it in the background).
- Check visual changes by eye: render, then look at frames (`ffmpeg ... -vf fps=1,tile=...`).
- Checks: `uvx pyflakes explainer tests`, `.venv/Scripts/python.exe -m pytest -q`, `npx tsc --noEmit` in `renderer/`.
