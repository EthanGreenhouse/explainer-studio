import React, { useMemo } from "react";
import { AbsoluteFill, Composition, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from "remotion";
import { Captions } from "./Captions";
import { chunks, segments, type Script, type Timing } from "./timeline";
import { C } from "./ui";
import { VISUALS } from "./visuals";

// The explainer channel's short: near-black background, captions on top, one visual at a time in the middle (it
// zooms through to the next instead of cutting) with nothing else on screen.

export type ExplainerProps = { slug: string; script: Script | null; timing: Timing | null };

const FPS = 30;
// Visuals are drawn in a 1080x900 box, enlarged with CSS zoom (laid out at full size, so text and 3D stay sharp)
// and centred between the captions and the platform UI at the bottom.
const BOX_W = 1080;
const BOX_H = 900;
const STAGE_CY = 1010;
const ENTER = 0.38;
const EXIT = 0.3;
// how much each visual is enlarged on the stage (they are drawn at a common base size)
const ZOOM: Record<string, number> = { price_tag: 1.4, compare_bars: 1.2, who_pays: 1.05, share_grid: 1.35, editions: 1.2, access_code: 1.15, tuition_bill: 1.2, checklist: 1.25, follow: 1.4 };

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
        const scale = (0.72 + 0.28 * eIn) * (1 + 0.45 * eOut) * drift;
        const zoom = ZOOM[seg.kind] ?? 1;
        const blur = (1 - eIn) * 10 + eOut * 12;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              inset: 0,
              transformOrigin: `540px ${STAGE_CY}px`,
              transform: `translateY(${(1 - eIn) * 60}px) scale(${scale})`,
              opacity: eIn * (1 - eOut),
              filter: blur > 0.05 ? `blur(${blur}px)` : "none",
            }}
          >
            <div style={{ position: "absolute", left: (1080 - BOX_W * zoom) / 2, top: STAGE_CY - (BOX_H * zoom) / 2 }}>
              <div style={{ position: "relative", width: BOX_W, height: BOX_H, zoom }}>{V ? <V seg={seg} t={Math.max(0, local)} /> : null}</div>
            </div>
          </div>
        );
      })}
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
