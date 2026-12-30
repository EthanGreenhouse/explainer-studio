import React from "react";
import { C, FONT, ease, pop } from "./ui";
import type { Chunk } from "./timeline";

/**
 * Top captions: 1-3 words at a time. Plain words are light grey, the beat's key word is bold white inside a blue
 * selection box (with corner handles) that draws itself as the word is spoken.
 */
export const Captions: React.FC<{ chunks: Chunk[]; t: number }> = ({ chunks, t }) => {
  const c = chunks.find((x) => t >= x.start - 0.04 && t < x.end);
  if (!c) return null;
  const k = pop(t, c.start - 0.04, 0.28);
  const firstKey = c.words.findIndex((w) => w.key);
  const keyWords = c.words.filter((w) => w.key);
  const plainBefore = firstKey < 0 ? c.words : c.words.slice(0, firstKey);
  const plainAfter = firstKey < 0 ? [] : c.words.slice(firstKey + keyWords.length);
  const box = firstKey < 0 ? 0 : ease(t, keyWords[0].s - 0.05, 0.22);
  const plain = (ws: Chunk["words"]) =>
    ws.map((w, i) => (
      <span key={i} style={{ color: t >= w.s - 0.02 ? "#c9c9d1" : "#6b6b75", fontWeight: 500 }}>
        {w.w}{" "}
      </span>
    ));
  return (
    <div
      style={{
        position: "absolute",
        top: 250,
        left: 70,
        right: 70,
        textAlign: "center",
        fontFamily: FONT,
        fontSize: 66,
        lineHeight: 1.25,
        letterSpacing: -0.5,
        transform: `translateY(${(1 - k) * 18}px) scale(${0.94 + 0.06 * k})`,
        opacity: Math.min(1, k * 1.5),
        textShadow: "0 4px 18px rgba(0,0,0,0.8)",
      }}
    >
      {plain(plainBefore)}
      {keyWords.length > 0 && (
        <span style={{ position: "relative", display: "inline-block", fontWeight: 800, color: C.text, padding: "0 10px" }}>
          <span
            style={{
              position: "absolute",
              inset: "4px 0 2px 0",
              border: `3px solid ${C.blue}`,
              background: "rgba(59,130,246,0.16)",
              clipPath: `inset(0 ${(1 - box) * 100}% 0 0)`,
            }}
          />
          {[0, 1, 2, 3].map((n) => (
            <span
              key={n}
              style={{
                position: "absolute",
                width: 13,
                height: 13,
                background: "white",
                border: `3px solid ${C.blue}`,
                left: n % 2 ? undefined : -6,
                right: n % 2 ? -6 : undefined,
                top: n < 2 ? -3 : undefined,
                bottom: n < 2 ? undefined : -5,
                opacity: box,
                transform: `scale(${box})`,
              }}
            />
          ))}
          <span style={{ position: "relative" }}>{keyWords.map((w) => w.w).join(" ")}</span>
        </span>
      )}
      {keyWords.length > 0 && " "}
      {plain(plainAfter)}
    </div>
  );
};
