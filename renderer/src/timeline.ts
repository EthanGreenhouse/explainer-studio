// Explainer timeline: script beats + word timings -> visual segments and caption chunks (all times in seconds).

export type Word = { w: string; s: number; e: number };
export type ScriptBeat = { text: string; key: string; visual: { id: string; kind: string }; pose: string };
export type Script = { slug: string; title: string; beats: ScriptBeat[] };
export type Timing = { duration: number; beats: { start: number; end: number; words: Word[] }[] };

/** One visual on the stage: consecutive beats that share a visual id. Times inside are relative to `start`. */
export type Segment = {
  id: string;
  kind: string;
  start: number;
  end: number;
  steps: number[]; // start of each beat in the segment
  words: Word[]; // every word of the segment
};

export type Chunk = { start: number; end: number; words: { w: string; key: boolean; s: number }[] };

export function segments(script: Script, timing: Timing): Segment[] {
  const out: Segment[] = [];
  script.beats.forEach((b, i) => {
    const t = timing.beats[i];
    const last = out[out.length - 1];
    if (last && last.id === b.visual.id) {
      last.steps.push(t.start);
      last.words.push(...t.words);
    } else {
      out.push({ id: b.visual.id, kind: b.visual.kind, start: t.start, end: t.end, steps: [t.start], words: [...t.words] });
    }
  });
  out.forEach((seg, i) => {
    seg.start = i === 0 ? 0 : seg.start - 0.12; // a visual lands just before its first word
    seg.end = i + 1 < out.length ? out[i + 1].steps[0] - 0.12 : timing.duration;
    seg.steps = seg.steps.map((s) => Math.max(0, s - seg.start));
    seg.words = seg.words.map((w) => ({ ...w, s: w.s - seg.start, e: w.e - seg.start }));
  });
  return out;
}

const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");

/** Caption chunks of 1-3 words, broken at punctuation; the beat's key phrase stays in one chunk. */
export function chunks(script: Script, timing: Timing): Chunk[] {
  const out: Chunk[] = [];
  script.beats.forEach((b, i) => {
    const words = timing.beats[i].words;
    const key = b.key.split(/\s+/).map(norm);
    const keyAt = words.findIndex((_, j) => key.every((k, n) => norm(words[j + n]?.w ?? "") === k));
    let cur: Chunk["words"] = [];
    const flush = () => {
      if (cur.length) out.push({ start: cur[0].s, end: 0, words: cur });
      cur = [];
    };
    words.forEach((w, j) => {
      const inKey = keyAt >= 0 && j >= keyAt && j < keyAt + key.length;
      if (j === keyAt && cur.length + key.length > 3) flush();
      if (cur.length >= 3 && !(inKey && j > keyAt)) flush();
      cur.push({ w: w.w.replace(/[.,!:;]+$/, ""), key: inKey, s: w.s });
      if (/[.,?!:;]$/.test(w.w) && !(inKey && j < keyAt + key.length - 1)) flush();
    });
    flush();
  });
  out.forEach((c, i) => (c.end = i + 1 < out.length ? out[i + 1].start : timing.duration));
  return out;
}

/** Local start time of the first word matching `word` at or after `from` (or `fallback`). */
export function wordAt(words: Word[], word: string, from = 0, fallback = 0): number {
  const hit = words.find((w) => w.s >= from - 0.01 && norm(w.w).startsWith(norm(word)));
  return hit ? hit.s : fallback;
}
