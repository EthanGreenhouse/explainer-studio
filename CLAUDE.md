# Notes for Claude Code

How it fits together and the `script.json` format: `README.md`.

- Make an episode: `PYTHONUTF8=1 .venv/Scripts/python.exe -m explainer finished/<slug>` (run it in the background).
- Check visual changes by eye: render, then look at frames (`ffmpeg ... -vf fps=1,tile=...`).
- Writing a script (from 10M-view explainers in `Examples/` and research on explainers):
  - Open on a contradiction the viewer has lived ("reacts to a light brush, ignores a pen pressed hard"), then
    within ~5 s a twist that reframes it ("it isn't feeling pressure, it's measuring your body's electricity").
  - Ask the episode's question in the first line (`question` in script.json pins it under the captions) and answer
    it outright near the end (mark that beat `"answer": true`); tease, don't answer, in between.
  - Explain one mechanism as a chain of cause and effect. No lists, no numbered parts.
  - Carry it with an "imagine" scene ("Imagine you're texting a friend and just typed T, I, M").
  - One visual world that persists and evolves (zoom in, zoom out, live numbers); cut away from it rarely.
  - Plan each visual first, then write the line that goes with it.
  - After the mechanism, 2-3 "that's also why..." payoffs the viewer has experienced.
  - Credibility on screen: "Illustration", "Values illustrative", a named source.
  - Something changes on screen every ~1.5 s: a new state, a camera move (`focus`) or a hit on the key word.
  - Every key fact also shows on screen: many watch on mute.
  - End with a one-line reframe, then a share prompt aimed at someone specific ("send this to the friend who...")
    or a comment question with two sides.
  - Put the claims to verify in `facts_to_check`.
- Checks: `uvx pyflakes explainer tests`, `.venv/Scripts/python.exe -m pytest -q`, `npx tsc --noEmit` in `renderer/`.
