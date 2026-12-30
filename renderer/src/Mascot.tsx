import React from "react";
import { Easing, interpolate } from "remotion";
import type { Word } from "./timeline";

// Placeholder host (the real one gets rendered in Blender later): a flat 2D student in an orange hoodie and round
// glasses. Poses are hand targets solved with two-bone IK, so any pose eases into the next.

type Pt = [number, number];
type Hand = { at: Pt; kind?: "fist" | "point" | "palm" | "thumb" | "fingers"; dir?: number; n?: number; scale?: number };
type Pose = { L: Hand; R: Hand; tilt?: number; brow?: number; lean?: number };

const IDLE_L: Hand = { at: [178, 600] };
const IDLE_R: Hand = { at: [422, 600] };

export const POSES: Record<string, Pose> = {
  idle: { L: IDLE_L, R: IDLE_R },
  point_up: { L: IDLE_L, R: { at: [478, 205], kind: "point", dir: -80 }, brow: 6, tilt: -4 },
  hands_head: { L: { at: [206, 150], kind: "palm" }, R: { at: [394, 150], kind: "palm" }, brow: 16, lean: -6 },
  shrug: { L: { at: [100, 350], kind: "palm" }, R: { at: [500, 350], kind: "palm" }, brow: 12, tilt: -7 },
  think: { L: { at: [292, 470] }, R: { at: [338, 322], kind: "fist" }, brow: -4, tilt: 7 },
  point_viewer: { L: IDLE_L, R: { at: [366, 420], kind: "point", dir: -100, scale: 1.55 }, brow: 4, lean: 6 },
  three: { L: IDLE_L, R: { at: [462, 220], kind: "fingers", n: 3 }, brow: 6 },
  one: { L: IDLE_L, R: { at: [462, 220], kind: "fingers", n: 1 }, brow: 6 },
  facepalm: { L: IDLE_L, R: { at: [322, 226], kind: "palm", scale: 1.15 }, tilt: 9, brow: -6 },
  thumbs_up: { L: { at: [150, 400], kind: "thumb" }, R: { at: [450, 400], kind: "thumb" }, brow: 8 },
  wave: { L: IDLE_L, R: { at: [486, 190], kind: "palm" }, brow: 8, tilt: -5 },
};

const SHOULDER_L: Pt = [212, 372];
const SHOULDER_R: Pt = [388, 372];
const UPPER = 128;
const FORE = 120;

function ik(s: Pt, target: Pt, outward: number): { elbow: Pt; hand: Pt } {
  const dx = target[0] - s[0];
  const dy = target[1] - s[1];
  const d = Math.max(Math.abs(UPPER - FORE) + 1, Math.min(UPPER + FORE - 1, Math.hypot(dx, dy)));
  const base = Math.atan2(dy, dx);
  const a = Math.acos((UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d));
  const cands = [base + a, base - a].map((ang) => [s[0] + UPPER * Math.cos(ang), s[1] + UPPER * Math.sin(ang)] as Pt);
  // the elbow bends away from the body (and a little downward)
  const score = (p: Pt) => outward * (p[0] - 300) + p[1] * 0.25;
  const elbow = score(cands[0]) >= score(cands[1]) ? cands[0] : cands[1];
  const hand: Pt = [s[0] + d * Math.cos(base), s[1] + d * Math.sin(base)];
  return { elbow, hand };
}

const mixPt = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

const SKIN = "#e3a478";
const SKIN_DARK = "#c98a5f";
const HOOD = "#f97316";
const HOOD_DARK = "#c2560c";
const HAIR = "#2a1b14";

const HandShape: React.FC<{ h: Hand; at: Pt; side: number; t: number }> = ({ h, at, side, t }) => {
  const s = h.scale ?? 1;
  const dir = h.dir ?? -90;
  const wave = h.kind === "palm" && h.at[1] < 200 && h.at[0] > 470 ? Math.sin(t * 9) * 18 : 0;
  return (
    <g transform={`translate(${at[0]} ${at[1]}) scale(${s}) rotate(${wave})`}>
      {h.kind === "point" && (
        <rect x={-8} y={-62} width={16} height={46} rx={8} fill={SKIN} stroke={SKIN_DARK} strokeWidth={3} transform={`rotate(${dir + 90})`} />
      )}
      {h.kind === "thumb" && <rect x={-9} y={-60} width={18} height={40} rx={9} fill={SKIN} stroke={SKIN_DARK} strokeWidth={3} />}
      {h.kind === "fingers" &&
        Array.from({ length: h.n ?? 1 }, (_, i) => (
          <rect key={i} x={-26 + i * 18 + (3 - (h.n ?? 1)) * 9} y={-66} width={15} height={46} rx={7.5} fill={SKIN} stroke={SKIN_DARK} strokeWidth={3} />
        ))}
      {h.kind === "palm" &&
        [-24, -8, 8, 24].map((x, i) => (
          <rect key={i} x={x - 7} y={-58 + Math.abs(x) * 0.35} width={14} height={40} rx={7} fill={SKIN} stroke={SKIN_DARK} strokeWidth={3} transform={`rotate(${side * 0} 0 0)`} />
        ))}
      <circle r={30} fill={SKIN} stroke={SKIN_DARK} strokeWidth={3} />
    </g>
  );
};

export const Mascot: React.FC<{ t: number; poses: { at: number; pose: string }[]; words: Word[] }> = ({ t, poses, words }) => {
  // current and previous pose, eased over 0.32 s
  let i = 0;
  while (i + 1 < poses.length && t >= poses[i + 1].at) i++;
  const cur = POSES[poses[i]?.pose] ?? POSES.idle;
  const prev = i > 0 ? POSES[poses[i - 1].pose] ?? POSES.idle : POSES.idle;
  const since = t - (poses[i]?.at ?? 0);
  const k = interpolate(since, [0, 0.32], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.back(1.4)) });
  const num = (a: number | undefined, b: number | undefined) => (a ?? 0) + ((b ?? 0) - (a ?? 0)) * k;
  const bounce = Math.exp(-since * 7) * Math.sin(since * 22) * 10; // little hop on every pose change
  const breathe = Math.sin(t * 2.2) * 3;
  const tilt = num(prev.tilt, cur.tilt);
  const brow = num(prev.brow, cur.brow);
  const lean = num(prev.lean, cur.lean);

  const talking = words.some((w) => t >= w.s && t <= w.e - 0.03);
  const mouth = talking ? 0.35 + 0.65 * Math.abs(Math.sin(t * 19)) : 0;
  const blink = t % 3.3 < 0.11 ? 0.1 : 1;

  const arm = (side: number, s: Pt, a: Hand, b: Hand) => {
    const target = mixPt(a.at, b.at, k);
    const { elbow, hand } = ik(s, target, side);
    const shownHand = k > 0.5 ? b : a;
    return { path: `M ${s[0]} ${s[1]} L ${elbow[0]} ${elbow[1]} L ${hand[0]} ${hand[1]}`, hand, shownHand };
  };
  const L = arm(-1, SHOULDER_L, prev.L, cur.L);
  const R = arm(1, SHOULDER_R, prev.R, cur.R);

  return (
    <svg viewBox="0 0 600 620" width={660} height={682} style={{ overflow: "visible" }}>
      <defs>
        <filter id="rim" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="0" stdDeviation="10" floodColor="#3b82f6" floodOpacity="0.35" />
        </filter>
      </defs>
      <g filter="url(#rim)" transform={`translate(0 ${bounce + breathe}) rotate(${lean * 0.4} 300 600)`}>
        {/* torso */}
        <path d="M 150 640 C 150 430 175 360 300 352 C 425 360 450 430 450 640 Z" fill={HOOD} />
        <path d="M 236 362 C 250 410 350 410 364 362" fill="none" stroke={HOOD_DARK} strokeWidth={10} strokeLinecap="round" />
        <line x1={278} y1={402} x2={272} y2={468} stroke="#fde7d4" strokeWidth={7} strokeLinecap="round" />
        <line x1={322} y1={402} x2={328} y2={468} stroke="#fde7d4" strokeWidth={7} strokeLinecap="round" />
        <rect x={232} y={500} width={136} height={70} rx={20} fill={HOOD_DARK} opacity={0.55} />
        {/* neck + head */}
        <rect x={272} y={300} width={56} height={70} rx={20} fill={SKIN_DARK} />
        <g transform={`rotate(${tilt} 300 330)`}>
          <ellipse cx={300} cy={222} rx={104} ry={112} fill={SKIN} />
          <ellipse cx={196} cy={232} rx={16} ry={24} fill={SKIN_DARK} />
          <ellipse cx={404} cy={232} rx={16} ry={24} fill={SKIN_DARK} />
          <path d="M 196 214 C 186 110 260 92 312 100 C 380 100 420 140 404 214 C 392 170 360 150 330 150 C 300 170 250 160 230 150 C 210 170 205 190 196 214 Z" fill={HAIR} />
          <path d="M 290 104 C 296 80 330 74 340 92" fill="none" stroke={HAIR} strokeWidth={18} strokeLinecap="round" />
          {/* eyes */}
          {[262, 338].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy={228} rx={14} ry={17 * blink} fill="#1b1b1f" />
              <circle cx={x + 4} cy={222} r={4 * blink} fill="white" />
            </g>
          ))}
          {/* glasses */}
          <circle cx={262} cy={228} r={36} fill="rgba(160,200,255,0.10)" stroke="#16161a" strokeWidth={8} />
          <circle cx={338} cy={228} r={36} fill="rgba(160,200,255,0.10)" stroke="#16161a" strokeWidth={8} />
          <line x1={298} y1={226} x2={302} y2={226} stroke="#16161a" strokeWidth={8} />
          {/* brows */}
          <path d={`M 236 ${182 - brow} Q 262 ${172 - brow * 1.3} 288 ${184 - brow}`} fill="none" stroke={HAIR} strokeWidth={9} strokeLinecap="round" />
          <path d={`M 312 ${184 - brow} Q 338 ${172 - brow * 1.3} 364 ${182 - brow}`} fill="none" stroke={HAIR} strokeWidth={9} strokeLinecap="round" />
          {/* mouth */}
          {mouth > 0 ? (
            <ellipse cx={300} cy={290} rx={24 - mouth * 4} ry={6 + mouth * 16} fill="#5a1d1d" />
          ) : (
            <path d="M 274 284 Q 300 304 326 284" fill="none" stroke="#5a1d1d" strokeWidth={8} strokeLinecap="round" />
          )}
        </g>
        {/* arms (drawn over the head so hands can touch it) */}
        {[L, R].map((a, n) => (
          <g key={n}>
            <path d={a.path} fill="none" stroke={HOOD_DARK} strokeWidth={58} strokeLinecap="round" strokeLinejoin="round" />
            <path d={a.path} fill="none" stroke={HOOD} strokeWidth={48} strokeLinecap="round" strokeLinejoin="round" />
            <HandShape h={a.shownHand} at={a.hand} side={n ? 1 : -1} t={t} />
          </g>
        ))}
      </g>
    </svg>
  );
};
