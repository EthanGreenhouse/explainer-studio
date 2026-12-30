# Explainer

Animated vertical explainers (1080x1920): captions on top, one visual at a time in the middle (it zooms through to
the next instead of cutting) and a reacting host at the bottom.

```
episodes/<slug>/script.json  ->  Kokoro voice + word timings  ->  Remotion  ->  episodes/<slug>/video.mp4
```

## Make an episode

```powershell
$env:PYTHONUTF8=1; .venv\Scripts\python.exe -m explainer episodes\textbook-300
```

`--skip-voice` re-renders with the last voice (for visual changes). Live preview: `cd renderer; npm run studio`.

## script.json

```json
{
  "title": "Why your textbook costs $300",
  "voice": "am_michael",
  "speed": 1.25,
  "facts_to_check": ["..."],
  "beats": [
    {"text": "Your textbook costs three hundred dollars, and that's not an accident.",
     "key": "accident", "visual": {"id": "price", "kind": "price_tag"}, "pose": "point_up"}
  ]
}
```

- `text`: one beat of narration (a caption changes every 1-3 words; the visual can change every beat).
- `key`: the word or phrase boxed in the caption.
- `visual`: consecutive beats with the same `id` keep one visual on stage and step it forward. Kinds are in
  `renderer/src/visuals.tsx` (`VISUALS`).
- `pose`: host pose, from `POSES` in `renderer/src/Mascot.tsx`.

## Layout

| Path | What it is |
|---|---|
| `explainer/` | `python -m explainer`: voice (`voice.py`), TTS, number words, word alignment, loudness (`audio/`) |
| `renderer/src/` | Remotion: `ExplainerShort.tsx` (layout, transitions), `visuals.tsx`, `Captions.tsx`, `Mascot.tsx`, `timeline.ts` |
| `renderer/public/sfx/` | music bed and transition whoosh |
| `episodes/` | one folder per episode (`script.json`; the video is not in git) |

## Setup (Windows)

Needs Python 3.13 with [uv](https://docs.astral.sh/uv/), Node.js and FFmpeg; an NVIDIA GPU speeds up Kokoro.

```powershell
uv sync
cd renderer; npm ci
```

Tests (offline): `.venv\Scripts\python.exe -m pytest -q`; renderer types: `cd renderer; npx tsc --noEmit`.
