"""Text normalization for TTS: spoken forms for numbers, handles and symbols; emoji stripping.

``to_spoken(text)`` returns one entry per whitespace-delimited *original* word so that TTS word
timings can be mapped back to the untouched script words.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

import yaml

PRONUNCIATIONS_FILE = Path(__file__).parent / "data" / "pronunciations.yaml"

_ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven",
         "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]
_SCALES = [(10**12, "trillion"), (10**9, "billion"), (10**6, "million"), (10**3, "thousand")]
_SUFFIX = {"k": "thousand", "m": "million", "b": "billion", "t": "trillion"}
_ORD = {"one": "first", "two": "second", "three": "third", "five": "fifth", "eight": "eighth",
        "nine": "ninth", "twelve": "twelfth"}

_SYMBOL_WORDS = {"&": "and", "+": "plus", "@": "at", "%": "percent"}
_EMOJI_RE = re.compile(
    "[\U0001F000-\U0001FAFF\U00002600-\U000027BF\U0001F1E6-\U0001F1FF\U00002B00-\U00002BFF"
    "\U0000FE0F\U0000200D\U000020E3\U00002190-\U000021FF\U00002300-\U000023FF]+"
)
_NUM_RE = re.compile(
    r"^(?P<cur>[$£€])?(?P<num>\d+(?:,\d{3})*(?:\.\d+)?)(?P<suf>[kKmMbBtT])?(?P<pct>%)?(?P<ord>st|nd|rd|th)?(?P<tail>\W*)$"
)


def int_to_words(n: int) -> str:
    """Cardinal number in English words (supports up to trillions, negative numbers)."""
    if n < 0:
        return "minus " + int_to_words(-n)
    if n < 20:
        return _ONES[n]
    if n < 100:
        return _TENS[n // 10] + (" " + _ONES[n % 10] if n % 10 else "")
    if n < 1000:
        return _ONES[n // 100] + " hundred" + (" " + int_to_words(n % 100) if n % 100 else "")
    for value, name in _SCALES:
        if n >= value:
            rest = n % value
            return int_to_words(n // value) + " " + name + (" " + int_to_words(rest) if rest else "")
    raise AssertionError("unreachable")


def _ordinal(words: str) -> str:
    head, _, last = words.rpartition(" ")
    if last in _ORD:
        last = _ORD[last]
    elif last.endswith("y"):
        last = last[:-1] + "ieth"
    else:
        last += "th"
    return (head + " " if head else "") + last


def _number_words(num: str) -> str:
    num = num.replace(",", "")
    if "." in num:
        whole, frac = num.split(".", 1)
        return f"{int_to_words(int(whole or '0'))} point " + " ".join(_ONES[int(d)] for d in frac)
    return int_to_words(int(num))


def _year_words(n: int) -> str:
    """1977 -> "nineteen seventy seven", 2005 -> "two thousand five", 2026 -> "twenty twenty six"."""
    if 2000 <= n < 2010:
        return int_to_words(n)
    hi, lo = divmod(n, 100)
    return int_to_words(hi) + " " + ("hundred" if lo == 0 else ("oh " + _ONES[lo] if lo < 10 else int_to_words(lo)))


@lru_cache(maxsize=1)
def load_pronunciations(path: Path = PRONUNCIATIONS_FILE) -> dict[str, str]:
    """Load the spoken-form override map (lowercase token -> spoken text)."""
    if not path.exists():
        return {}
    data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    return {str(k).lower(): str(v) for k, v in data.items()}


def _speak_token(token: str, pron: dict[str, str]) -> str:
    """Spoken form of one whitespace token (may contain several words, punctuation kept)."""
    m = _NUM_RE.match(token)
    if m:
        plain = not (m["cur"] or m["suf"] or m["pct"] or m["ord"])
        is_year = plain and re.fullmatch(r"1[1-9]\d\d|20\d\d", m["num"]) is not None
        words = _year_words(int(m["num"])) if is_year else _number_words(m["num"])
        suf = m["suf"]
        if suf:
            words += " " + _SUFFIX[suf.lower()]
        if m["ord"]:
            words = _ordinal(words)
        if m["pct"]:
            words += " percent"
        cents = re.fullmatch(r"([\d,]+)\.(\d\d)", m["num"])
        if m["cur"] and cents and not (m["suf"] or m["pct"]):
            # "$69.99" -> "sixty nine ninety nine", the way prices are said aloud
            c = int(cents[2])
            words = _number_words(cents[1]) + " " + ("oh " + _ONES[c] if 0 < c < 10 else int_to_words(c) if c else "even")
        elif m["cur"]:
            unit = {"$": "dollars", "£": "pounds", "€": "euros"}[m["cur"]]
            words += " " + unit
        return words + m["tail"]
    core = re.sub(r"^\W+|\W+$", "", token)
    if core.lower() in pron:
        lead = token[: token.index(core)] if core else ""
        trail = token[len(lead) + len(core):]
        return lead + pron[core.lower()] + trail
    # Embedded replacements inside a token (e.g. "24/7", "&").
    token = token.replace("&", " and ").replace("@", " at ").replace("+", " plus ")
    token = re.sub(r"(?<=\d)/(?=\d)", " slash ", token)
    return token.strip()


@dataclass(frozen=True)
class SpokenWord:
    """One original script word and its spoken form."""

    original: str   # token as written in the script, emoji removed
    spoken: str     # text fed to the TTS engine (may be several words)

    @property
    def spoken_words(self) -> list[str]:
        """Alphanumeric spoken words used for timing alignment."""
        return [w for w in re.findall(r"[A-Za-z0-9']+", self.spoken)]


def to_spoken(text: str, pronunciations: dict[str, str] | None = None) -> list[SpokenWord]:
    """Split ``text`` into original words with spoken forms. Emoji-only tokens are dropped."""
    pron = load_pronunciations() if pronunciations is None else pronunciations
    out: list[SpokenWord] = []
    for raw in text.split():
        cleaned = _EMOJI_RE.sub("", raw)
        if cleaned in _SYMBOL_WORDS:
            out.append(SpokenWord(original=cleaned, spoken=_SYMBOL_WORDS[cleaned]))
            continue
        if not re.search(r"\w", cleaned):
            # punctuation-only (or emoji-only) tokens are not words; keep punctuation-only text
            # attached to the previous word so nothing is lost
            if out and cleaned:
                prev = out[-1]
                out[-1] = SpokenWord(prev.original + cleaned, prev.spoken + cleaned)
            continue
        out.append(SpokenWord(original=cleaned, spoken=_speak_token(cleaned, pron)))
    return out


def spoken_text(words: list[SpokenWord]) -> str:
    """Join spoken forms into the string sent to the engine."""
    return " ".join(w.spoken for w in words)
