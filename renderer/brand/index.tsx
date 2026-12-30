// Channel art (profile picture) and video covers, rendered with `npx remotion still brand/index.tsx <id> <out.png>`.
// Separate entry from src/index.ts so episode renders never bundle it.
// The mark is the caption selection box from the videos: blue frame, faint fill, white square handles.
import React from "react";
import { AbsoluteFill, Composition, Img, registerRoot, staticFile } from "remotion";
import { loadFonts } from "../src/fonts";
import { C } from "../src/ui";

loadFonts();

const S = 1080;
const STROKE = 14;
const HANDLE = 46;

const Backdrop: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: "#0b0b0e", alignItems: "center", justifyContent: "center", fontFamily: "Inter" }}>
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, rgba(59,130,246,0.16), transparent 50%)" }} />
    {children}
  </AbsoluteFill>
);

/** The selection box, with handles centred exactly on the stroke's corners. */
const SelectBox: React.FC<{ w: number; h: number; children?: React.ReactNode }> = ({ w, h, children }) => {
  const c = (x: number, y: number) => (
    <rect x={x - HANDLE / 2} y={y - HANDLE / 2} width={HANDLE} height={HANDLE} fill="white" stroke={C.blue} strokeWidth={9} />
  );
  return (
    <div style={{ position: "relative", width: w, height: h }}>
      <svg width={w + HANDLE} height={h + HANDLE} viewBox={`${-HANDLE / 2} ${-HANDLE / 2} ${w + HANDLE} ${h + HANDLE}`} style={{ position: "absolute", left: -HANDLE / 2, top: -HANDLE / 2, overflow: "visible" }}>
        <rect x={STROKE / 2} y={STROKE / 2} width={w - STROKE} height={h - STROKE} fill="rgba(59,130,246,0.12)" stroke={C.blue} strokeWidth={STROKE} />
        {c(STROKE / 2, STROKE / 2)}
        {c(w - STROKE / 2, STROKE / 2)}
        {c(STROKE / 2, h - STROKE / 2)}
        {c(w - STROKE / 2, h - STROKE / 2)}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</div>
    </div>
  );
};

/** Inter's own "?" (not a drawn path); the dot is recoloured yellow by clipping a second copy of the glyph. */
const Question: React.FC<{ size: number; dotColor: string; split: number; dy: number }> = ({ size, dotColor, split, dy }) => {
  const glyph = (color: string, clip: string) => (
    <span style={{ position: "absolute", inset: 0, color, clipPath: clip, textAlign: "center" }}>?</span>
  );
  return (
    <div style={{ position: "relative", width: size * 0.62, height: size, fontSize: size, fontWeight: 900, lineHeight: 1, transform: `translateY(${dy}px)` }}>
      {glyph(C.text, `inset(0 0 ${100 - split}% 0)`)}
      {glyph(dotColor, `inset(${split}% 0 0 0)`)}
    </div>
  );
};

/** A: the selected question mark with a yellow dot. */
const MarkA: React.FC = () => (
  <Backdrop>
    <SelectBox w={520} h={600}>
      <Question size={560} dotColor={C.yellow} split={64} dy={-3} />
    </SelectBox>
  </Backdrop>
);

/** B: the same on a square box, slightly smaller glyph, for a calmer look. */
const MarkB: React.FC = () => (
  <Backdrop>
    <SelectBox w={560} h={560}>
      <Question size={470} dotColor={C.yellow} split={64} dy={-3} />
    </SelectBox>
  </Backdrop>
);

/** C: abstract: the selection box around a single yellow dot ("the part that matters"). */
const MarkC: React.FC = () => (
  <Backdrop>
    <SelectBox w={520} h={520}>
      <div style={{ width: 150, height: 150, borderRadius: 75, background: C.yellow, boxShadow: "0 0 60px rgba(251,191,36,0.35)" }} />
    </SelectBox>
  </Backdrop>
);


/** Video cover (1080x1920): a frame from the episode up top, the title below it, with the key words in the
 * caption selection box. Title syntax: lines split by "\n", highlighted words in [brackets]. Text sits inside the
 * centre 3:4 band (y 240..1680) so the profile grid's crop never cuts it. */
type CoverProps = { bg: string; title: string };
const Hi: React.FC<{ children: React.ReactNode; size: number }> = ({ children, size }) => {
  const h = Math.round(size * 0.2);
  const stroke = Math.max(6, Math.round(size * 0.06));
  const handle = (pos: React.CSSProperties) => (
    <div style={{ position: "absolute", width: h, height: h, background: "white", border: `${Math.round(stroke * 0.6)}px solid ${C.blue}`, boxSizing: "border-box", ...pos }} />
  );
  return (
    <span style={{ position: "relative", display: "inline-block", padding: `0 ${size * 0.12}px`, margin: `0 ${size * 0.04}px`, border: `${stroke}px solid ${C.blue}`, background: "rgba(59,130,246,0.18)" }}>
      {children}
      {handle({ left: -h / 2 - stroke / 2, top: -h / 2 - stroke / 2 })}
      {handle({ right: -h / 2 - stroke / 2, top: -h / 2 - stroke / 2 })}
      {handle({ left: -h / 2 - stroke / 2, bottom: -h / 2 - stroke / 2 })}
      {handle({ right: -h / 2 - stroke / 2, bottom: -h / 2 - stroke / 2 })}
    </span>
  );
};
const Cover: React.FC<CoverProps> = ({ bg, title }) => {
  const lines = title.split("\n");
  // line width in em, from rough Inter Black glyph widths (wide W/M, narrow I and punctuation), plus the box padding
  const em = (l: string) => [...l.replace(/[[\]]/g, "")].reduce((a, ch) => a + (/[WM]/.test(ch) ? 0.98 : /[I1 ]/.test(ch) ? 0.32 : /[?.,']/.test(ch) ? 0.4 : 0.72), 0) + (l.includes("[") ? 0.4 : 0);
  const size = Math.min(150, Math.floor(960 / Math.max(...lines.map(em))));
  return (
    <AbsoluteFill style={{ background: "#0b0b0e", fontFamily: "Inter" }}>
      <Img src={staticFile(bg)} style={{ position: "absolute", left: 0, top: 150, width: 1080 }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(11,11,14,0.9) 0px, rgba(11,11,14,0) 360px, rgba(11,11,14,0) 900px, rgba(11,11,14,0.94) 1240px, #0b0b0e 1400px)" }} />
      <div style={{ position: "absolute", left: 50, right: 50, top: 1220, bottom: 260, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: size * 0.22 }}>
        {lines.map((l, n) => (
          <div key={n} style={{ fontSize: size, fontWeight: 900, lineHeight: 1.08, color: C.text, letterSpacing: -1, whiteSpace: "nowrap", textAlign: "center" }}>
            {l.split(/(\[[^\]]+\])/).map((part, k) =>
              part.startsWith("[") ? <Hi key={k} size={size}>{part.slice(1, -1)}</Hi> : <span key={k}>{part}</span>,
            )}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

registerRoot(() => (
  <>
    <Composition id="MarkA" component={MarkA} width={S} height={S} fps={30} durationInFrames={1} />
    <Composition id="MarkB" component={MarkB} width={S} height={S} fps={30} durationInFrames={1} />
    <Composition id="MarkC" component={MarkC} width={S} height={S} fps={30} durationInFrames={1} />
    <Composition id="Cover" component={Cover} width={1080} height={1920} fps={30} durationInFrames={1} defaultProps={{ bg: "covers/001-starbucks-bank.png", title: "STARBUCKS IS\nSECRETLY A [BANK]" }} />
  </>
));
