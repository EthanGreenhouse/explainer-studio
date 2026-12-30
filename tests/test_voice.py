import numpy as np

from explainer.audio import align, normalize
from explainer.audio.tts import TTSEngine
from explainer.voice import SAMPLE_RATE, build


class FakeEngine(TTSEngine):
    """0.3 s of tone per spoken word, with word timings."""

    name = "fake"
    sample_rate = SAMPLE_RATE

    def synthesize(self, text, voice, speed):
        words = text.split()
        n = int(0.3 * SAMPLE_RATE)
        audio = np.concatenate([0.2 * np.sin(np.arange(n) * 0.05) for _ in words]).astype(np.float32)
        return audio, SAMPLE_RATE, [(w, i * 0.3, i * 0.3 + 0.28) for i, w in enumerate(words)]


def test_build_lays_beats_back_to_back_with_word_times():
    script = {"voice": "am_michael", "speed": 1.0, "beats": [{"text": "Prices went up,"}, {"text": "a lot."}]}
    track, timing = build(script, FakeEngine())
    assert abs(timing["duration"] - len(track) / SAMPLE_RATE) < 0.01
    first, second = timing["beats"]
    assert [w["w"] for w in first["words"]] == ["Prices", "went", "up,"]
    assert first["end"] <= second["start"]
    for b in timing["beats"]:
        assert all(b["start"] <= w["s"] < w["e"] <= b["end"] + 1e-3 for w in b["words"])


def test_numbers_are_spoken_as_words():
    spoken = normalize.spoken_text(normalize.to_spoken("Since 1977, up 80%"))
    assert "nineteen" in spoken and "eighty percent" in spoken


def test_align_spreads_words_without_timings():
    script = normalize.to_spoken("one two three")
    out = align.align_to_script(script, [], 3.0)
    assert [w for w, _, _ in out] == ["one", "two", "three"]
    assert out[0][1] == 0 and out[-1][2] <= 3.0


def test_prices_with_cents_are_said_like_prices():
    assert normalize.spoken_text(normalize.to_spoken("$69.99 then $148")) == "sixty nine ninety nine then one hundred forty eight dollars"
