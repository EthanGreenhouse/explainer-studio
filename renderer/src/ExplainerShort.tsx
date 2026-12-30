import React, { useMemo } from "react";
import { AbsoluteFill, Composition, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from "remotion";
import { Captions } from "./Captions";
import { Mascot } from "./Mascot";
import { chunks, segments, type Script, type Timing } from "./timeline";
import { C } from "./ui";
import { VISUALS } from "./visuals";

// The explainer channel's short: near-black background, captions on top, one visual at a time in the middle (it
// zooms through to the next instead of cutting) and the host at the bottom reacting line by line.

export type ExplainerProps = { slug: string; script: Script | null; timing: Timing | null };

const FPS = 30;
const STAGE_TOP = 470;
const STAGE_H = 900;
const ENTER = 0.38;
const EXIT = 0.3;
// how much each visual is enlarged on the stage (they are drawn at a common base size)
const ZOOM: Record<string, number> = { price_tag: 1.25, compare_bars: 1.12, who_pays: 1, share_grid: 1.05, editions: 1.12, access_code: 1.12, tuition_bill: 1.12, checklist: 1.22, follow: 1.3 };

const Background: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: C.bg }}>
    <AbsoluteFill
      style={{
        backgroundImage: "radial-gradient(circle, #24242c 2px, transparent 2.5px)",
        backgroundSize: "54px 54px",
        backgroundPosition: `${(t * 6) % 54}px ${(t * 10) % 54}px`,
        opacity: 0.55,
        maskImage: "radial-gradient(ellipse at 50% 50%, black 20%, transparent 75%)",
      }}
    />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(59,130,246,0.10), transparent 60%)" }} />
  </AbsoluteFill>
);

export const ExplainerShort: React.FC<ExplainerProps> = ({ slug, script, timing }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const segs = useMemo(() => (script && timing ? segments(script, timing) : []), [script, timing]);
  const caps = useMemo(() => (script && timing ? chunks(script, timing) : []), [script, timing]);
  if (!script || !timing) return <AbsoluteFill style={{ background: C.bg }} />;
  const poses = script.beats.map((b, i) => ({ at: timing.beats[i].start - 0.08, pose: b.pose }));
  const allWords = timing.beats.flatMap((b) => b.words);

  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <Background t={t} />
      {segs.map((seg, i) => {
        const local = t - seg.start;
        const len = seg.end - seg.start;
        if (local < -ENTER || local > len + EXIT) return null;
        const V = VISUALS[seg.kind];
        const enter = interpolate(local, [-ENTER, 0.05], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const exit = i === segs.length - 1 ? 0 : interpolate(local, [len - 0.05, len + EXIT], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const eIn = 1 - Math.pow(1 - enter, 3);
        const eOut = exit * exit;
        const drift = 1 + 0.035 * Math.min(1, Math.max(0, local / Math.max(len, 1)));
        const scale = (0.72 + 0.28 * eIn) * (1 + 0.45 * eOut) * drift * (ZOOM[seg.kind] ?? 1);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              top: STAGE_TOP,
              width: 1080,
              height: STAGE_H,
              transform: `scale(${scale}) translateY(${(1 - eIn) * 60}px)`,
              opacity: eIn * (1 - eOut),
              filter: `blur(${(1 - eIn) * 14 + eOut * 18}px)`,
            }}
          >
            {V ? <V seg={seg} t={Math.max(0, local)} /> : null}
          </div>
        );
      })}
      {/* bottom fade so the host sits in front of the stage */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, transparent 72%, rgba(13,13,16,0.9) 86%)" }} />
      <div style={{ position: "absolute", left: 210, bottom: -130 }}>
        <Mascot t={t} poses={poses} words={allWords} />
      </div>
      <Captions chunks={caps} t={t} />

      <Html5Audio src={staticFile(`episodes/${slug}/voice.wav`)} />
      <Html5Audio src={staticFile("sfx/music_bed.mp3")} volume={0.07} loop />
      {segs.slice(1).map((seg, i) => (
        <Sequence key={i} from={Math.max(0, Math.round((seg.start - 0.25) * FPS))} durationInFrames={30}>
          <Html5Audio src={staticFile("sfx/whoosh.wav")} volume={0.18} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

const meta: CalculateMetadataFunction<ExplainerProps> = async ({ props }) => {
  const [script, timing] = await Promise.all([
    fetch(staticFile(`episodes/${props.slug}/script.json`)).then((r) => r.json() as Promise<Script>),
    fetch(staticFile(`episodes/${props.slug}/timing.json`)).then((r) => r.json() as Promise<Timing>),
  ]);
  return { durationInFrames: Math.ceil(timing.duration * FPS), fps: FPS, width: 1080, height: 1920, props: { ...props, script, timing } };
};

export const ExplainerCompositions: React.FC = () => (
  <Composition
    id="ExplainerShort"
    component={ExplainerShort}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={{ slug: "textbook-300", script: null, timing: null } as ExplainerProps}
    calculateMetadata={meta}
  />
);
