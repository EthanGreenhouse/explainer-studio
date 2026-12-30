"""Voice an episode: one Kokoro synth per beat, laid back to back -> ``voice.wav`` + ``timing.json``.

Beats flow like one breath (a short gap, a bit longer after a full stop), so visuals can change mid-sentence.
"""

from __future__ import annotations

import numpy as np

from explainer.audio import align, normalize, postprocess
from explainer.audio.tts import TTSEngine, get_engine

SAMPLE_RATE = 24000
TARGET_LUFS = -16.0
LEAD_IN_S = 0.15
GAP_S = 0.06        # between beats inside one sentence
STOP_GAP_S = 0.22   # after a beat that ends a sentence
TAIL_S = 0.6


def synth_beat(engine: TTSEngine, text: str, voice: str, speed: float) -> tuple[np.ndarray, list[tuple[str, float, float]]]:
    """One beat -> ``(trimmed, loudness-normalised mono audio, [(script_word, start_s, end_s)])``."""
    script = normalize.to_spoken(text)
    if not script:
        raise ValueError(f"beat has no speakable words: {text!r}")
    audio, eng_sr, word_times = engine.synthesize(normalize.spoken_text(script), voice, speed)
    audio = postprocess.resample(np.asarray(audio, dtype=np.float32).reshape(-1), eng_sr, SAMPLE_RATE)
    trimmed, offset = postprocess.trim_silence(audio, SAMPLE_RATE)
    trimmed = postprocess.normalize_loudness(trimmed, SAMPLE_RATE, TARGET_LUFS)
    timed = [(w, s - offset, e - offset) for w, s, e in word_times or []]  # none: words are spread evenly
    return trimmed, align.align_to_script(script, timed, len(trimmed) / SAMPLE_RATE)


def build(script: dict, engine: TTSEngine | None = None) -> tuple[np.ndarray, dict]:
    """The whole voice track and its timing: ``{"duration", "beats": [{"start", "end", "words": [{w, s, e}]}]}``."""
    eng = engine or get_engine()
    sr = SAMPLE_RATE
    chunks = [np.zeros(int(LEAD_IN_S * sr), dtype=np.float32)]
    cursor = len(chunks[0])
    beats = []
    for b in script["beats"]:
        audio, words = synth_beat(eng, b["text"], script["voice"], script["speed"])
        start = cursor / sr
        chunks.append(audio)
        cursor += len(audio)
        beats.append({"start": round(start, 3), "end": round(cursor / sr, 3),
                      "words": [{"w": w, "s": round(start + s, 3), "e": round(start + e, 3)} for w, s, e in words]})
        gap = int((STOP_GAP_S if b["text"].rstrip().endswith((".", "?", "!")) else GAP_S) * sr)
        chunks.append(np.zeros(gap, dtype=np.float32))
        cursor += gap
    chunks.append(np.zeros(int(TAIL_S * sr), dtype=np.float32))
    track = postprocess.normalize_loudness(np.concatenate(chunks), sr, TARGET_LUFS)
    return track, {"duration": round(len(track) / sr, 3), "beats": beats}
