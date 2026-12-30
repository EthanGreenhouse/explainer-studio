import React from "react";
import { C, FONT, Pill, ease, lerp, pop } from "../ui";
import { beatState, hit, type VisualProps } from "../visuals";

// Pursuit world: a top-down radar sky where a missile chases a jet, simulated for real.
// Beat state (carried forward): mode (chase | pn | ball | sea), sim (simulation time reached by the end of the beat),
// clock (show the clock ring around the missile), source (Sidewinder pill).
// chase: the missile points straight at the jet (pure pursuit, limited turn rate) and overshoots when the jet turns.
// pn: proportional navigation, the missile turns N times the line-of-sight rotation, so the line's angle freezes;
//     the faint copies of the line left behind stay parallel while it holds and swing when the jet dodges.
// ball: side view, an outfielder runs so the angle up to the ball stays the same (gaze heuristic).
// sea: two ships, one holding a constant bearing to the other (collision course).

type Sample = { t: number; tx: number; ty: number; th: number; mx: number; my: number; hm: number; lam: number; rate: number };
type Run = { samples: Sample[]; hitT: number | null };

const DT = 1 / 120;
const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;
const wrap = (a: number) => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

const cache = new Map<string, Run>();
function simulate(mode: "chase" | "pn"): Run {
  const got = cache.get(mode);
  if (got) return got;
  const p = mode === "pn" ? { dodge: 3.0, turn: -90, dur: 1.4 } : { dodge: 1.5, turn: -120, dur: 1.2 };
  const vt = 95, vm = 190, N = 4, maxTurn = rad(15), T = 9;
  let tx = 980, ty = 260, th = rad(190), mx = 260, my = 1180;
  let lam = Math.atan2(ty - my, tx - mx);
  let hm = mode === "pn" ? lam + Math.asin((vt / vm) * Math.sin(th - lam)) : lam;
  let lp = lam;
  const samples: Sample[] = [];
  let hitT: number | null = null;
  for (let t = 0; t < T; t += DT) {
    samples.push({ t, tx, ty, th, mx, my, hm, lam, rate: 0 });
    if (t >= p.dodge && t < p.dodge + p.dur) th += rad(p.turn) * DT;
    tx += vt * Math.cos(th) * DT;
    ty += vt * Math.sin(th) * DT;
    lam = Math.atan2(ty - my, tx - mx);
    const d = wrap(lam - lp);
    lp = lam;
    samples[samples.length - 1].rate = d / DT;
    if (mode === "pn") hm += N * d;
    else hm += Math.max(-maxTurn * DT, Math.min(maxTurn * DT, wrap(lam - hm)));
    mx += vm * Math.cos(hm) * DT;
    my += vm * Math.sin(hm) * DT;
    if (mode === "pn" && Math.hypot(tx - mx, ty - my) < 18) {
      hitT = t;
      samples.push({ t: t + DT, tx, ty, th, mx, my, hm, lam, rate: 0 });
      break;
    }
  }
  const run = { samples, hitT };
  cache.set(mode, run);
  return run;
}
const sampleAt = (run: Run, s: number) => run.samples[Math.max(0, Math.min(run.samples.length - 1, Math.round(s / DT)))];

/** Top view of a fighter jet, nose along +x. */
const Jet: React.FC<{ x: number; y: number; a: number; k?: number }> = ({ x, y, a, k = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${deg(a)}) scale(${k})`}>
    <path d="M 46 0 L 18 -6 L -4 -40 L -16 -40 L -8 -7 L -30 -6 L -40 -20 L -48 -20 L -44 0 L -48 20 L -40 20 L -30 6 L -8 7 L -16 40 L -4 40 L 18 6 Z" fill="#e2e8f0" stroke="#0b0b0e" strokeWidth={2} />
    <path d="M 34 0 L 20 -4 L 20 4 Z" fill="#1e293b" />
  </g>
);
/** Top view of a missile with its flame, nose along +x. */
const Missile: React.FC<{ x: number; y: number; a: number; t: number; k?: number }> = ({ x, y, a, t, k = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${deg(a)}) scale(${k})`}>
    <path d={`M -26 0 L ${-48 - 10 * Math.abs(Math.sin(t * 30))} -5 L ${-58 - 12 * Math.abs(Math.sin(t * 23))} 0 L ${-48 - 10 * Math.abs(Math.sin(t * 30))} 5 Z`} fill="#fb923c" />
    <rect x={-28} y={-4} width={52} height={8} rx={4} fill="white" />
    <path d="M 24 -4 L 34 0 L 24 4 Z" fill="#cbd5e1" />
    <path d="M -24 -4 L -30 -12 L -20 -4 Z M -24 4 L -30 12 L -20 4 Z M 6 -4 L 2 -9 L 12 -4 Z M 6 4 L 2 9 L 12 4 Z" fill="#94a3b8" />
  </g>
);
const Ship: React.FC<{ x: number; y: number; a: number; color: string; t: number }> = ({ x, y, a, color, t }) => (
  <g transform={`translate(${x} ${y}) rotate(${deg(a)})`}>
    {[1, 2, 3].map((n) => (
      <path key={n} d={`M ${-40 - n * 34} ${-10 - n * 9} Q ${-50 - n * 34} 0 ${-40 - n * 34} ${10 + n * 9}`} fill="none" stroke="#93c5fd" strokeWidth={3} opacity={0.35 - n * 0.08 + 0.05 * Math.sin(t * 4 + n)} />
    ))}
    <path d="M 60 0 L 30 -22 L -50 -22 L -50 22 L 30 22 Z" fill={color} stroke="#0b0b0e" strokeWidth={3} />
    <rect x={-30} y={-12} width={40} height={24} rx={4} fill="#e2e8f0" />
  </g>
);

export const PursuitWorld: React.FC<VisualProps> = ({ seg, t }) => {
  const { i, cur, prev } = beatState(seg, t);
  const mode: string = cur.mode ?? "chase";
  // simulation time: linear from the previous beat's sim (same mode) to this beat's, across the beat
  const start = seg.steps[i] ?? 0;
  const end = seg.steps[i + 1] ?? seg.len;
  const from = prev.mode === mode && i > 0 ? (prev.sim ?? 0) : 0;
  const u = Math.max(0, Math.min(1, (t - start) / Math.max(0.2, end - start)));
  const sim = lerp(from, cur.sim ?? from, u);
  const firstOf = (key: string, v?: any) => seg.stepProps.findIndex((s) => (v === undefined ? s[key] !== undefined : s[key] === v));
  const modeIn = ease(t, (seg.steps[firstOf("mode", mode)] ?? 0) - 0.05, 0.45);

  const sky = mode === "chase" || mode === "pn";
  const run = sky ? simulate(mode as "chase" | "pn") : null;
  const s = run ? sampleAt(run, sim) : null;
  const hitT = run?.hitT ?? null;
  const done = hitT !== null && sim >= hitT;

  // trails and the frozen-angle line copies
  const trail = (pick: (q: Sample) => [number, number], upTo: number, color: string, w: number) => {
    if (!run) return null;
    const pts: string[] = [];
    for (let q = 0; q <= upTo; q += 0.04) {
      const sm = sampleAt(run, q);
      const [x, y] = pick(sm);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />;
  };
  const losCopies: React.ReactNode[] = [];
  if (run && mode === "pn") {
    for (let q = 0; q <= Math.min(sim, hitT ?? 99) - 0.05; q += 0.45) {
      const sm = sampleAt(run, q);
      losCopies.push(<line key={q} x1={sm.mx} y1={sm.my} x2={sm.tx} y2={sm.ty} stroke={C.yellow} strokeWidth={4} opacity={0.2 + 0.3 * (q / Math.max(0.5, sim))} />);
    }
  }
  const bearing = s ? ((deg(s.lam) + 90) % 360 + 360) % 360 : 0;
  const sliding = s ? Math.abs(deg(s.rate)) > 2.5 : false;
  const gap0 = run ? Math.hypot(run.samples[0].tx - run.samples[0].mx, run.samples[0].ty - run.samples[0].my) : 1;
  const gap = s ? (done ? 0 : Math.hypot(s.tx - s.mx, s.ty - s.my)) : 0;

  // clock ring around the missile (12 o'clock = the way it is flying)
  const clockK = cur.clock ? pop(t, hit(seg, firstOf("clock", true)) - 0.1, 0.4) : 0;
  const rel = s ? wrap(s.lam - s.hm) : 0;
  const clockHour = (((Math.round(deg(rel) / 30) % 12) + 12) % 12) || 12;

  // outfielder (side view): constant gaze angle, the fielder meets the ball as it comes down
  const ALPHA = rad(40);
  const ballS = Math.min(1, sim);
  const ball = (q: number) => ({ x: 150 + 400 * q, h: 650 * (1 - q * q) });
  const fielderX = (q: number) => ball(q).x + ball(q).h / Math.tan(ALPHA);
  const GROUND = 1150, EYE = 306; // eye height of the (1.8x) fielder

  // ships: you head up the screen, the other ship crosses from the right, same arrival point
  const shipYou = { x: 540, y: 1180 - 60 * sim };
  const SHIP_V = 710 / 11; // reaches the meeting point when you do: constant bearing
  const shipThem = { x: 1250 - SHIP_V * sim, y: 520 };
  const shipBearing = ((deg(Math.atan2(shipThem.y - shipYou.y, shipThem.x - shipYou.x)) + 90) % 360 + 360) % 360;

  const source = cur.source ? pop(t, hit(seg, firstOf("source", true)) - 0.1) : 0;

  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT }}>
      {/* radar grid: range rings and bearing lines, slowly sweeping */}
      <svg width={1080} height={1370} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <radialGradient id="sweep" cx="0" cy="0" r="1">
            <stop offset="0" stopColor="#22c55e" stopOpacity={0.18} />
            <stop offset="1" stopColor="#22c55e" stopOpacity={0} />
          </radialGradient>
        </defs>
        {mode !== "ball" && (
          <g opacity={mode === "sea" ? 0.35 : 1}>
            {[200, 400, 600, 800].map((r) => (
              <circle key={r} cx={540} cy={680} r={r} fill="none" stroke="#1f3a2a" strokeWidth={2} />
            ))}
            {Array.from({ length: 12 }, (_, n) => (
              <line key={n} x1={540} y1={680} x2={540 + Math.cos((n * Math.PI) / 6) * 820} y2={680 + Math.sin((n * Math.PI) / 6) * 820} stroke="#16291e" strokeWidth={2} />
            ))}
            <path d={`M 540 680 L ${540 + Math.cos(t * 0.9) * 820} ${680 + Math.sin(t * 0.9) * 820} A 820 820 0 0 0 ${540 + Math.cos(t * 0.9 - 0.5) * 820} ${680 + Math.sin(t * 0.9 - 0.5) * 820} Z`} fill="#22c55e" opacity={0.07} />
          </g>
        )}
        {mode === "sea" && <rect x={-200} y={-200} width={1480} height={1770} fill="#0b2342" opacity={0.55 * modeIn} />}
      </svg>

      {/* the sky: chase and proportional navigation */}
      {sky && s && run && (
        <svg width={1080} height={1370} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: modeIn }}>
          {losCopies}
          {trail((q) => [q.tx, q.ty], Math.min(sim, hitT ?? 99), "#94a3b8", 7)}
          {trail((q) => [q.mx, q.my], Math.min(sim, hitT ?? 99), "#e5e7eb", 10)}
          {!done && mode === "chase" && (
            <line x1={s.mx} y1={s.my} x2={s.mx + Math.cos(s.hm) * 2000} y2={s.my + Math.sin(s.hm) * 2000} stroke={C.red} strokeWidth={6} strokeDasharray="20 14" opacity={0.7} />
          )}
          {!done && mode === "pn" && <line x1={s.mx} y1={s.my} x2={s.tx} y2={s.ty} stroke={sliding ? C.yellow : C.green} strokeWidth={8} strokeDasharray="22 12" strokeDashoffset={-t * 60} />}
          {!done && <Jet x={s.tx} y={s.ty} a={s.th} k={2.3} />}
          {!done && <Missile x={s.mx} y={s.my} a={s.hm} t={t} k={2.1} />}
          {done && (
            <g transform={`translate(${s.tx} ${s.ty})`}>
              {[0, 1, 2].map((n) => {
                const k = ((t * 0.8 + n / 3) % 1);
                return <circle key={n} r={20 + k * 140} fill="none" stroke={C.yellow} strokeWidth={6 * (1 - k)} opacity={1 - k} />;
              })}
              <circle r={18 + 6 * Math.sin(t * 6)} fill="#fde68a" />
            </g>
          )}
          {/* clock ring around the missile */}
          {clockK > 0.01 && !done && (
            <g transform={`translate(${s.mx} ${s.my}) rotate(${deg(s.hm) + 90}) scale(${clockK})`} opacity={Math.min(1, clockK * 2)}>
              <circle r={110} fill="rgba(11,11,14,0.55)" stroke="#e5e7eb" strokeWidth={3} />
              {Array.from({ length: 12 }, (_, n) => {
                const a = (n * Math.PI) / 6 - Math.PI / 2;
                const on = n === clockHour % 12;
                return <line key={n} x1={Math.cos(a) * 92} y1={Math.sin(a) * 92} x2={Math.cos(a) * (on ? 126 : 108)} y2={Math.sin(a) * (on ? 126 : 108)} stroke={on ? C.yellow : "#94a3b8"} strokeWidth={on ? 10 : 4} strokeLinecap="round" />;
              })}
              <text y={-62} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={26} fill="#94a3b8">12</text>
            </g>
          )}
        </svg>
      )}
      {sky && s && !done && mode === "chase" && sim > 2.6 && (
        <div style={{ position: "absolute", left: s.mx - 80, top: s.my + 40, transform: `scale(${pop(t, start + 0.8)})` }}>
          <Pill color={C.red} style={{ fontSize: 44, background: "#2a0e0e" }}>MISS</Pill>
        </div>
      )}
      {sky && !(mode === "chase") && done && s && (
        <div style={{ position: "absolute", left: s.tx - 150, top: s.ty + 90, width: 300, textAlign: "center", transform: `scale(${0.9 + 0.1 * Math.sin(t * 4)})` }}>
          <Pill color={C.yellow} style={{ fontSize: 44, background: "#2a2106" }}>INTERCEPT</Pill>
        </div>
      )}
      {/* labels ride on the action so they are always in frame */}
      {mode === "chase" && s && !done && sim < 2.6 && (
        <div style={{ position: "absolute", left: s.mx + 40, top: s.my - 30, opacity: modeIn, whiteSpace: "nowrap" }}>
          <Pill color={C.red} style={{ fontSize: 40, background: "#2a0e0e" }}>Aiming at the jet</Pill>
        </div>
      )}
      {mode === "pn" && s && !done && (
        <div style={{ position: "absolute", left: (s.mx + s.tx) / 2 + 50, top: (s.my + s.ty) / 2 + 30, opacity: modeIn, transform: "translateX(-50%)", whiteSpace: "nowrap" }}>
          <Pill color={sliding ? C.yellow : C.green} style={{ fontSize: 46, background: sliding ? "#2a2106" : "#0f2a18" }}>{Math.round(bearing)}° · {sliding ? "SLIDING" : "FROZEN"}</Pill>
        </div>
      )}
      {source > 0.01 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1240, display: "flex", justifyContent: "center", transform: `scale(${source})` }}>
          <Pill color={C.blue} style={{ fontSize: 36, background: "#0d1a33" }}>AIM-9 Sidewinder · first fired 1953</Pill>
        </div>
      )}

      {/* outfielder */}
      {mode === "ball" && (
        <svg width={1080} height={1370} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: modeIn }}>
          <rect x={-200} y={GROUND} width={1480} height={400} fill="#14532d" />
          {Array.from({ length: 14 }, (_, n) => <rect key={n} x={-200 + n * 110} y={GROUND} width={55} height={400} fill="#166534" opacity={0.6} />)}
          {(() => {
            const pts: string[] = [];
            for (let q = 0; q <= ballS; q += 0.02) pts.push(`${ball(q).x},${GROUND - EYE - ball(q).h}`);
            const b = ball(ballS);
            const fx = fielderX(ballS);
            const by = GROUND - EYE - b.h;
            const run2 = Math.sin(t * 14) * (ballS < 1 ? 1 : 0);
            return (
              <>
                <polyline points={pts.join(" ")} fill="none" stroke="#e5e7eb" strokeWidth={4} strokeDasharray="4 12" strokeLinecap="round" opacity={0.6} />
                <line x1={fx} y1={GROUND - EYE} x2={b.x} y2={by} stroke={C.green} strokeWidth={5} strokeDasharray="18 10" />
                <path d={`M ${fx - 90} ${GROUND - EYE} A 90 90 0 0 1 ${fx - Math.cos(ALPHA) * 90} ${GROUND - EYE - Math.sin(ALPHA) * 90}`} fill="none" stroke={C.yellow} strokeWidth={6} />
                <line x1={fx} y1={GROUND - EYE} x2={fx - 120} y2={GROUND - EYE} stroke="#94a3b8" strokeWidth={3} />
                {/* fielder */}
                <g transform={`translate(${fx} ${GROUND}) scale(1.8) translate(0 0)`}>
                  <circle cx={0} cy={-170 - 6} r={22} fill="#fde68a" />
                  <rect x={-18} y={-170 + 18} width={36} height={80} rx={14} fill={C.blue} />
                  <line x1={-8} y1={-170 + 92} x2={-8 - 26 * run2} y2={-4} stroke="#e5e7eb" strokeWidth={12} strokeLinecap="round" />
                  <line x1={8} y1={-170 + 92} x2={8 + 26 * run2} y2={-4} stroke="#e5e7eb" strokeWidth={12} strokeLinecap="round" />
                  <line x1={-14} y1={-170 + 34} x2={-46} y2={-170 - 20} stroke={C.blue} strokeWidth={12} strokeLinecap="round" />
                </g>
                <circle cx={b.x} cy={by} r={24} fill="white" stroke="#ef4444" strokeWidth={4} />
              </>
            );
          })()}
        </svg>
      )}

      {mode === "ball" && (
        <div style={{ position: "absolute", left: fielderX(ballS) - 60, top: GROUND - EYE - 150, transform: "translateX(-100%)", whiteSpace: "nowrap", opacity: modeIn }}>
          <Pill color={C.green} style={{ fontSize: 46, background: "#0f2a18" }}>40° · {ballS >= 1 ? "CAUGHT" : "STEADY"}</Pill>
        </div>
      )}
      {/* ships */}
      {mode === "sea" && (
        <svg width={1080} height={1370} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: modeIn }}>
          {[0, 1, 2, 3, 4].map((n) => {
            const q = Math.max(0, sim - n * 1.4);
            const a = { x: 540, y: 1180 - 60 * q };
            const b = { x: 1250 - SHIP_V * q, y: 520 };
            return <line key={n} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={C.yellow} strokeWidth={4} opacity={n === 0 ? 0 : 0.15 + 0.07 * (5 - n)} />;
          })}
          <line x1={shipYou.x} y1={shipYou.y} x2={shipThem.x} y2={shipThem.y} stroke={C.red} strokeWidth={8} strokeDasharray="22 12" strokeDashoffset={-t * 60} />
          <circle cx={540} cy={520} r={30 + 6 * Math.sin(t * 5)} fill="none" stroke={C.red} strokeWidth={5} opacity={0.8} />
          <g transform={`translate(${shipYou.x} ${shipYou.y}) scale(1.7) translate(${-shipYou.x} ${-shipYou.y})`}><Ship x={shipYou.x} y={shipYou.y} a={-Math.PI / 2} color={C.blue} t={t} /></g>
          <g transform={`translate(${shipThem.x} ${shipThem.y}) scale(1.7) translate(${-shipThem.x} ${-shipThem.y})`}><Ship x={shipThem.x} y={shipThem.y} a={Math.PI} color="#f97316" t={t} /></g>
        </svg>
      )}
      {mode === "sea" && (
        <div style={{ position: "absolute", left: (shipYou.x + shipThem.x) / 2 + 40, top: (shipYou.y + shipThem.y) / 2 + 40, opacity: modeIn, whiteSpace: "nowrap", transform: "translateX(-50%)" }}>
          <Pill color={C.red} style={{ fontSize: 44, background: "#2a0e0e" }}>{Math.round(shipBearing)}° · SAME BEARING</Pill>
        </div>
      )}
      <div style={{ position: "absolute", left: 60, top: 1330, fontSize: 22, fontWeight: 600, color: "#5c6380" }}>Illustration · simplified 2D simulation</div>
    </div>
  );
};
