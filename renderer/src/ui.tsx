import React from "react";
import { Easing, interpolate } from "remotion";

export const C = {
  bg: "#0d0d10",
  card: "linear-gradient(180deg, #1d1d24 0%, #15151a 100%)",
  line: "#2c2c37",
  text: "#f4f4f6",
  dim: "#8b8b96",
  blue: "#3b82f6",
  green: "#22c55e",
  red: "#ef4444",
  yellow: "#fbbf24",
  purple: "#a855f7",
};
export const FONT = "Inter, sans-serif";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0 -> 1 from `at` over `dur` seconds with an overshoot (things pop in). */
export const pop = (t: number, at: number, dur = 0.45) =>
  interpolate(t, [at, at + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.7)) });
/** 0 -> 1 from `at` over `dur` seconds, smooth. */
export const ease = (t: number, at: number, dur = 0.5) =>
  interpolate(t, [at, at + dur], [0, 1], { ...clamp, easing: Easing.bezier(0.25, 0.8, 0.25, 1) });
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export const Card: React.FC<{ style?: React.CSSProperties; children?: React.ReactNode }> = ({ style, children }) => (
  <div
    style={{
      background: C.card,
      border: `2px solid ${C.line}`,
      borderRadius: 30,
      boxShadow: "0 40px 90px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.06)",
      fontFamily: FONT,
      color: C.text,
      ...style,
    }}
  >
    {children}
  </div>
);

export const Pill: React.FC<{ color: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ color, children, style }) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 10,
      padding: "10px 22px",
      borderRadius: 999,
      background: `${color}22`,
      border: `2px solid ${color}88`,
      color,
      fontFamily: FONT,
      fontWeight: 800,
      fontSize: 30,
      ...style,
    }}
  >
    {children}
  </div>
);

/** A hardback book drawn in CSS 3D (front cover + spine + page edge). */
export const Book: React.FC<{
  w?: number;
  h?: number;
  depth?: number;
  color: string;
  title: string;
  sub: string;
  rotY?: number;
  rotX?: number;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({ w = 380, h = 500, depth = 70, color, title, sub, rotY = -28, rotX = 8, style, children }) => (
  <div style={{ width: w, height: h, perspective: 1800, ...style }}>
    <div style={{ position: "relative", width: w, height: h, transformStyle: "preserve-3d", transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)` }}>
      {/* pages */}
      <div style={{ position: "absolute", width: depth, height: h - 16, top: 8, left: w - depth / 2 - 6, background: "repeating-linear-gradient(90deg,#e9e5da 0 3px,#d6d1c4 3px 5px)", transform: `rotateY(90deg)` }} />
      {/* cover */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translateZ(${depth / 2}px)`,
          borderRadius: "6px 14px 14px 6px",
          background: `linear-gradient(150deg, ${color} 0%, #0b0b14 130%)`,
          boxShadow: "inset 10px 0 18px rgba(0,0,0,0.35), 0 30px 60px rgba(0,0,0,0.6)",
          padding: 34,
          boxSizing: "border-box",
          fontFamily: FONT,
          color: "white",
        }}
      >
        <div style={{ fontSize: w * 0.05, fontWeight: 600, opacity: 0.75, letterSpacing: 3 }}>{sub}</div>
        <div style={{ fontSize: w * 0.12, fontWeight: 800, lineHeight: 1.02, marginTop: 14, whiteSpace: "pre-line" }}>{title}</div>
        <div style={{ position: "absolute", left: 34, right: 34, bottom: 40, height: 6, background: "rgba(255,255,255,0.35)", borderRadius: 3 }} />
        {children}
      </div>
    </div>
  </div>
);

export const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
