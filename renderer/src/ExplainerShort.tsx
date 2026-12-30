import React, { useMemo } from "react";
import { AbsoluteFill, Composition, Easing, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from "remotion";
import { Captions } from "./Captions";
import { chunks, cues, question, segments, type Script, type Segment, type Timing } from "./timeline";
import { C, FONT, ease, pop } from "./ui";
import { VISUALS as BASE_VISUALS } from "./visuals";
import { WORLDS } from "./worlds";

const VISUALS = { ...BASE_VISUALS, ...WORLDS };

// The explainer short: captions on top, one visual at a time below them. Something changes on every beat: a new
// visual flies in, or the camera moves to another part of the current one with a small punch-in. The camera also
// drifts the whole time and particles float behind, so no frame is ever still.

export type ExplainerProps = { slug: string; script: Script | null; timing: Timing | null };

const FPS = 30;
// Visuals are drawn in a 1080x900 box. All scaling (per-visual size, camera zoom, drift, punch) goes through CSS
// zoom, so text and 3D layers are laid out at full size rather than stretched.
const BOX_W = 1080;
const BOX_H = 900;
const STAGE_CY = 1000;
const ENTER = 0.34;
const EXIT = 0.28;
const ZOOM: Record<string, number> = {
  book: 1.3, counter: 1, number: 1, slam: 1, timeline: 1, edition_drop: 1.15, compare: 1.1,
  compare_bars: 1.2, who_pays: 1.05, share_grid: 1.3, access_code: 1.15, tuition_bill: 1.2, checklist: 1.1, follow: 1.4,
  phones: 1.12, data_web: 1.05, term: 1.05, doc: 1.12, list: 1.3, price_world: 1.0, vault_world: 1.0,
};
const SFX: Record<string, { file: string; volume: number }> = {
  whoosh: { file: "whoosh.wav", volume: 0.14 },
  pop: { file: "pop.wav", volume: 0.45 },
  cash: { file: "cash.wav", volume: 0.35 },
  punch: { file: "punch.wav", volume: 0.4 },
  ding: { file: "ding.wav", volume: 0.3 },
  glass: { file: "glass.wav", volume: 0.3 },
  scratch: { file: "scratch.wav", volume: 0.35 },
  sting: { file: "sting.wav", volume: 0.3 },
  type: { file: "type.wav", volume: 0.4 },
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const smooth = Easing.bezier(0.3, 0.9, 0.3, 1);

function rand(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** The episode's open question, pinned under the captions until the video answers it (then it turns green). */
const Question: React.FC<{ q: { text: string; from: number; answered: number }; t: number }> = ({ q, t }) => {
  const k = pop(t, q.from, 0.45);
  const done = ease(t, q.answered, 0.3);
  const gone = ease(t, q.answered + 2.2, 0.4);
  if (k <= 0 || gone >= 1) return null;
  const color = done > 0.5 ? C.green : C.yellow;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 438, display: "flex", justifyContent: "center", opacity: Math.min(1, k * 2) * (1 - gone) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "12px 28px 12px 14px", borderRadius: 999, background: "rgba(20,20,26,0.92)", border: `3px solid ${color}`, fontFamily: FONT, fontSize: 38, fontWeight: 800, color: C.text, transform: `scale(${k * (1 + 0.08 * Math.sin(Math.min(1, done) * Math.PI))})`, boxShadow: `0 0 40px ${color}55` }}>
        <div style={{ width: 48, height: 48, borderRadius: 24, background: color, color: "#111", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 900 }}>{done > 0.5 ? "✓" : "?"}</div>
        {q.text}
      </div>
    </div>
  );
};

const Background: React.FC<{ t: number; accent: string }> = ({ t, accent }) => (
  <AbsoluteFill style={{ background: C.bg }}>
    <AbsoluteFill
      style={{
        backgroundImage: "radial-gradient(circle, #23232c 2px, transparent 2.5px)",
        backgroundSize: "54px 54px",
        backgroundPosition: `${(t * 8) % 54}px ${(t * 14) % 54}px`,
        opacity: 0.5,
        maskImage: "radial-gradient(ellipse at 50% 52%, black 20%, transparent 75%)",
      }}
    />
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 60% 35% at ${50 + Math.sin(t * 0.4) * 12}% ${52 + Math.cos(t * 0.3) * 6}%, ${accent}2e, transparent 70%)`,
      }}
    />
    {Array.from({ length: 46 }, (_, i) => {
      const depth = 0.3 + rand(i) * 0.7;
      const y = ((rand(i + 100) * 2200 - t * 60 * depth) % 2200 + 2200) % 2200 - 140;
      const x = rand(i + 200) * 1080 + Math.sin(t * 0.8 * depth + i) * 30;
      const size = 3 + depth * 7;
      return (
        <div
          key={i}
          style={{ position: "absolute", left: x, top: y, width: size, height: size, borderRadius: size, background: i % 5 === 0 ? accent : "#cfd3ff", opacity: 0.08 + depth * 0.22 }}
        />
      );
    })}
  </AbsoluteFill>
);

type Cam = { x: number; y: number; z: number };
const CENTER: Cam = { x: BOX_W / 2, y: BOX_H / 2, z: 1 };

/** Camera inside a segment: eases to each beat's focus, drifts, and punches in a little on every beat. */
function camera(seg: Segment, local: number): Cam & { rot: number } {
  let i = 0;
  while (i + 1 < seg.steps.length && local >= seg.steps[i + 1] - 0.05) i++;
  const want = (k: number): Cam => {
    const f = seg.focus[k];
    return f ? { x: f[0], y: f[1], z: f[2] } : k > 0 ? want(k - 1) : CENTER;
  };
  const cur = want(i);
  const prev = i > 0 ? want(i - 1) : cur;
  const k = interpolate(local, [seg.steps[i] - 0.05, seg.steps[i] + 0.5], [0, 1], { ...clamp, easing: smooth });
  const since = local - seg.steps[i];
  const punch = i > 0 ? 0.045 * Math.exp(-since * 5) * Math.sin(Math.min(1, since / 0.18) * Math.PI * 0.5) : 0;
  const drift = 1 + 0.05 * Math.min(1, Math.max(0, local / Math.max(seg.len, 1.5)));
  return {
    x: prev.x + (cur.x - prev.x) * k + Math.sin(local * 0.9 + seg.index) * 10,
    y: prev.y + (cur.y - prev.y) * k + Math.cos(local * 0.7 + seg.index) * 8,
    z: (prev.z + (cur.z - prev.z) * k) * drift * (1 + punch),
    rot: Math.sin(local * 0.6 + seg.index * 2) * 0.7,
  };
}

export const ExplainerShort: React.FC<ExplainerProps> = ({ slug, script, timing }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const segs = useMemo(() => (script && timing ? segments(script, timing) : []), [script, timing]);
  const caps = useMemo(() => (script && timing ? chunks(script, timing) : []), [script, timing]);
  const sounds = useMemo(() => (script && timing ? cues(script, timing) : []), [script, timing]);
  const q = useMemo(() => (script && timing ? question(script, timing) : null), [script, timing]);
  if (!script || !timing) return <AbsoluteFill style={{ background: C.bg }} />;
  const live = segs.find((s) => t >= s.start && t < s.end) ?? segs[0];
  const accent = (live?.props.accent as string) ?? (live?.props.color as string) ?? C.blue;

  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <Background t={t} accent={accent} />
      {/* the stage fades out above y=430 so a zoomed-in visual never runs under the captions */}
      <AbsoluteFill style={{ maskImage: "linear-gradient(180deg, transparent 0px, transparent 420px, black 540px)" }}>
      {segs.map((seg, i) => {
        const local = t - seg.start;
        if (local < -ENTER || local > seg.len + EXIT) return null;
        const V = VISUALS[seg.kind];
        const eIn = 1 - Math.pow(1 - interpolate(local, [-ENTER, 0.04], [0, 1], clamp), 3);
        const out = i === segs.length - 1 ? 0 : interpolate(local, [seg.len - 0.04, seg.len + EXIT], [0, 1], clamp);
        const eOut = out * out;
        // alternate how visuals arrive: zoom through, from the side, from below
        const style = seg.kind === "slam" ? 0 : i % 3;
        const dx = style === 1 ? (1 - eIn) * 900 - eOut * 1000 : 0;
        const dy = style === 2 ? (1 - eIn) * 700 - eOut * 800 : (1 - eIn) * 40;
        const scale = style === 0 ? (0.7 + 0.3 * eIn) * (1 + 0.5 * eOut) : 1;
        const blur = (1 - eIn) * 10 + eOut * 12;
        const cam = camera(seg, Math.max(0, local));
        const z = (ZOOM[seg.kind] ?? 1) * cam.z * scale;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              inset: 0,
              opacity: Math.min(1, eIn * 1.4) * (1 - eOut),
              transform: `translate(${dx}px, ${dy}px) rotate(${cam.rot}deg)`,
              filter: blur > 0.05 ? `blur(${blur}px)` : "none",
            }}
          >
            <div style={{ position: "absolute", left: BOX_W / 2 - cam.x * z, top: STAGE_CY - cam.y * z }}>
              <div style={{ position: "relative", width: BOX_W, height: BOX_H, zoom: z }}>{V ? <V seg={seg} t={Math.max(0, local)} /> : null}</div>
            </div>
          </div>
        );
      })}
      </AbsoluteFill>
      {q && <Question q={q} t={t} />}
      <Captions chunks={caps} t={t} />

      <Html5Audio src={staticFile(`episodes/${slug}/voice.wav`)} />
      <Html5Audio src={staticFile("sfx/music_bed.mp3")} volume={0.1} loop />
      {sounds.map((c, i) =>
        SFX[c.name] ? (
          <Sequence key={i} from={Math.round(c.at * FPS)} durationInFrames={FPS * 3}>
            <Html5Audio src={staticFile(`sfx/${SFX[c.name].file}`)} volume={SFX[c.name].volume} />
          </Sequence>
        ) : null,
      )}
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
