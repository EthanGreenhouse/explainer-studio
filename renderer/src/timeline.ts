// Explainer timeline: script beats + word timings -> visual segments, caption chunks and sound cues (seconds).

export type Word = { w: string; s: number; e: number };
export type VisualSpec = { id: string; kind: string; [prop: string]: unknown };
export type ScriptBeat = { text: string; key: string; visual: VisualSpec; focus?: [number, number, number]; sfx?: string; answer?: boolean };
export type Script = { title: string; question?: string; beats: ScriptBeat[] };
export type Timing = { duration: number; beats: { start: number; end: number; words: Word[] }[] };

/** One visual on the stage: consecutive beats that share a visual id. Times inside are relative to `start`. */
export type Segment = {
  id: string;
  kind: string;
  index: number;
  start: number;
  end: number;
  len: number;
  props: Record<string, any>; // the first beat's visual spec
  stepProps: Record<string, any>[]; // each beat's visual spec
  steps: number[]; // start of each beat
  hits: number[]; // when each beat's key word is spoken
  focus: ([number, number, number] | null)[]; // camera target per beat: x, y in the 1080x900 box, zoom
  words: Word[];
};

export type Chunk = { start: number; end: number; words: { w: string; key: boolean; s: number }[] };
export type Cue = { at: number; name: string };

const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");

/** Index of the first word of `key` in `words` (-1 when absent). */
function keyIndex(words: Word[], key: string): number {
  const k = key.split(/\s+/).map(norm);
  return words.findIndex((_, j) => k.every((x, n) => norm(words[j + n]?.w ?? "") === x));
}

export function segments(script: Script, timing: Timing): Segment[] {
  const out: Segment[] = [];
  script.beats.forEach((b, i) => {
    const t = timing.beats[i];
    const ki = keyIndex(t.words, b.key);
    const hit = ki >= 0 ? t.words[ki].s : t.start;
    const last = out[out.length - 1];
    if (last && last.id === b.visual.id) {
      last.stepProps.push(b.visual);
      last.steps.push(t.start);
      last.hits.push(hit);
      last.focus.push(b.focus ?? null);
      last.words.push(...t.words);
    } else {
      out.push({
        id: b.visual.id, kind: b.visual.kind, index: out.length, start: t.start, end: t.end, len: 0,
        props: b.visual, stepProps: [b.visual], steps: [t.start], hits: [hit], focus: [b.focus ?? null], words: [...t.words],
      });
    }
  });
  out.forEach((seg, i) => {
    seg.start = i === 0 ? 0 : seg.start - 0.12; // a visual lands just before its first word
    seg.end = i + 1 < out.length ? out[i + 1].steps[0] - 0.12 : timing.duration;
    seg.len = seg.end - seg.start;
    seg.steps = seg.steps.map((s) => Math.max(0, s - seg.start));
    seg.hits = seg.hits.map((s) => Math.max(0, s - seg.start));
    seg.words = seg.words.map((w) => ({ ...w, s: w.s - seg.start, e: w.e - seg.start }));
  });
  return out;
}

/** Caption chunks of 1-3 words, broken at punctuation; the beat's key phrase stays in one chunk. */
export function chunks(script: Script, timing: Timing): Chunk[] {
  const out: Chunk[] = [];
  script.beats.forEach((b, i) => {
    const words = timing.beats[i].words;
    const keyLen = b.key.split(/\s+/).length;
    const keyAt = keyIndex(words, b.key);
    let cur: Chunk["words"] = [];
    const flush = () => {
      if (cur.length) out.push({ start: cur[0].s, end: 0, words: cur });
      cur = [];
    };
    words.forEach((w, j) => {
      const inKey = keyAt >= 0 && j >= keyAt && j < keyAt + keyLen;
      if (j === keyAt && cur.length + keyLen > 3) flush();
      if (cur.length >= 3 && !(inKey && j > keyAt)) flush();
      cur.push({ w: w.w.replace(/[.,!:;]+$/, ""), key: inKey, s: w.s });
      if (/[.,?!:;]$/.test(w.w) && !(inKey && j < keyAt + keyLen - 1)) flush();
    });
    flush();
  });
  out.forEach((c, i) => (c.end = i + 1 < out.length ? out[i + 1].start : timing.duration));
  return out;
}

/**
 * Sound cues: a soft whoosh into every new visual (camera moves inside a visual stay silent), plus the beat's own
 * `sfx` ("name" at the beat start, "name@word" when that word is spoken).
 */
export function cues(script: Script, timing: Timing): Cue[] {
  const out: Cue[] = [];
  script.beats.forEach((b, i) => {
    const t = timing.beats[i];
    if (i > 0) {
      if (script.beats[i - 1].visual.id !== b.visual.id) out.push({ at: t.start - 0.32, name: "whoosh" });
    }
    for (const s of (b.sfx ?? "").split(/\s+/).filter(Boolean)) {
      const [name, word] = s.split("@");
      const hit = word ? t.words.find((w) => norm(w.w).startsWith(norm(word))) : undefined;
      out.push({ at: hit ? hit.s - 0.04 : t.start, name });
    }
  });
  return out.map((c) => ({ ...c, at: Math.max(0, c.at) }));
}

/** The opening question: shown from the end of the first beat until the answer beat's key word lands. */
export function question(script: Script, timing: Timing): { text: string; from: number; answered: number } | null {
  if (!script.question) return null;
  const ai = script.beats.findIndex((b) => b.answer);
  const end = timing.beats[timing.beats.length - 1].end;
  if (ai < 0) return { text: script.question, from: timing.beats[0].end, answered: end + 99 };
  const ki = keyIndex(timing.beats[ai].words, script.beats[ai].key);
  return { text: script.question, from: timing.beats[0].end, answered: ki >= 0 ? timing.beats[ai].words[ki].s : timing.beats[ai].start };
}
