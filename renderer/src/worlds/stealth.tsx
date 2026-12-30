import React from "react";
import { C, FONT, Pill, ease, lerp, pop } from "../ui";
import { beatState, hit, type VisualProps } from "../visuals";

// Stealth world: a radar dish (bottom left) pinging a jet seen head-on, with real 2D ray tracing.
// Beat state (carried forward): mode (intro | round | facet | mirror | corner), tilt (mirror tilt in degrees),
// shrink (intro: the jet shrinks to a marble), source (F-117 pill), tails (highlight the leaning tails).
// round: an ordinary jet; its engine pods hang under the wing, and the pod side + wing underside make a corner
//        that throws pulses straight back to the dish (green rays), so the echo is loud.
// facet: a stealth jet's flat, tilted panels; every pulse glances off away from the dish.
// mirror: a flashlight and a mirror; facing it the beam comes back, tilted it lands on the wall.
// corner: a bike reflector (two faces at a right angle), which returns everything whatever its angle.

type V = { x: number; y: number };
type Seg = { a: V; b: V };
const D: V = { x: 170, y: 1150 }; // the dish
const J: V = { x: 640, y: 480 }; // the jet
const BACK = Math.atan2(D.y - J.y, D.x - J.x); // direction from the jet to the dish
const IN = { x: Math.cos(BACK + Math.PI), y: Math.sin(BACK + Math.PI) }; // pulses travel this way
const PERP = { x: -IN.y, y: IN.x };
const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;

const poly = (pts: [number, number][], at: V = J, k = 1): Seg[] =>
  pts.map((p, n) => {
    const q = pts[(n + 1) % pts.length];
    return { a: { x: at.x + p[0] * k, y: at.y + p[1] * k }, b: { x: at.x + q[0] * k, y: at.y + q[1] * k } };
  });
const circle = (cx: number, cy: number, r: number, n = 28): [number, number][] =>
  Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)]);

// head-on outlines, centred on the jet (px)
const ROUND_BODY = circle(0, 0, 72);
const ROUND_WING_L: [number, number][] = [[-340, -6], [-60, -10], [-60, 10], [-340, 6]];
const ROUND_WING_R: [number, number][] = [[60, -10], [340, -6], [340, 6], [60, 10]];
const POD = (cx: number): [number, number][] => [[cx - 34, 8], [cx + 34, 8], [cx + 34, 84], [cx - 34, 84]];
const ROUND_FIN: [number, number][] = [[-7, -70], [7, -70], [5, -210], [-5, -210]];
const FACET: [number, number][] = [[0, -84], [330, 22], [318, 38], [92, 50], [-92, 50], [-318, 38], [-330, 22]];
const VTAIL = (s: number): [number, number][] => [[s * 30, -60], [s * 42, -62], [s * 150, -196], [s * 138, -198]];

const shapes = (mode: string, tilt: number, spin: number): Seg[] => {
  if (mode === "round")
    return [...poly(ROUND_BODY), ...poly(ROUND_WING_L), ...poly(ROUND_WING_R), ...poly(POD(-180)), ...poly(POD(180)), ...poly(ROUND_FIN)];
  if (mode === "facet" || mode === "intro") return [...poly(FACET), ...poly(VTAIL(1)), ...poly(VTAIL(-1))];
  if (mode === "mirror") {
    const n = BACK + rad(tilt);
    const u = { x: -Math.sin(n), y: Math.cos(n) };
    return [{ a: { x: J.x - u.x * 170, y: J.y - u.y * 170 }, b: { x: J.x + u.x * 170, y: J.y + u.y * 170 } }];
  }
  // corner: vertex behind the centre, arms opening toward the dish
  const v = { x: J.x - Math.cos(BACK + spin) * 80, y: J.y - Math.sin(BACK + spin) * 80 };
  return [-1, 1].map((s) => {
    const a = BACK + spin + (s * Math.PI) / 4;
    return { a: v, b: { x: v.x + Math.cos(a) * 240, y: v.y + Math.sin(a) * 240 } };
  });
};

type Ray = { pts: V[]; back: boolean; len: number };
function trace(o: V, d: V, segs: Seg[], catchR = 95): Ray {
  const pts: V[] = [o];
  let p = o, dir = d, last = -1, back = false;
  for (let bounce = 0; bounce < 5; bounce++) {
    let best = Infinity, bi = -1, bn: V = { x: 0, y: 0 };
    segs.forEach((s, i) => {
      if (i === last) return;
      const ex = s.b.x - s.a.x, ey = s.b.y - s.a.y;
      const den = dir.x * ey - dir.y * ex;
      if (Math.abs(den) < 1e-9) return;
      const t = ((s.a.x - p.x) * ey - (s.a.y - p.y) * ex) / den;
      const u = ((s.a.x - p.x) * dir.y - (s.a.y - p.y) * dir.x) / den;
      if (t > 0.5 && u >= 0 && u <= 1 && t < best) {
        best = t; bi = i;
        const L = Math.hypot(ex, ey);
        let n = { x: -ey / L, y: ex / L };
        if (n.x * dir.x + n.y * dir.y > 0) n = { x: -n.x, y: -n.y };
        bn = n;
      }
    });
    if (bi < 0) break;
    p = { x: p.x + dir.x * best, y: p.y + dir.y * best };
    pts.push(p);
    const k = 2 * (dir.x * bn.x + dir.y * bn.y);
    dir = { x: dir.x - k * bn.x, y: dir.y - k * bn.y };
    last = bi;
  }
  if (pts.length > 1) {
    // heading back past the dish?
    const tx = D.x - p.x, ty = D.y - p.y;
    const along = tx * dir.x + ty * dir.y;
    const off = Math.abs(tx * dir.y - ty * dir.x);
    back = along > 0 && off < catchR;
    pts.push(back ? { x: p.x + dir.x * along, y: p.y + dir.y * along } : { x: p.x + dir.x * 1300, y: p.y + dir.y * 1300 });
  } else pts.push({ x: o.x + d.x * 1500, y: o.y + d.y * 1500 });
  let len = 0;
  for (let n = 1; n < pts.length; n++) len += Math.hypot(pts[n].x - pts[n - 1].x, pts[n].y - pts[n - 1].y);
  return { pts, back, len };
}
const fan = (segs: Seg[], spread: number, count: number, catchR = 95) =>
  Array.from({ length: count }, (_, n) => {
    const o = lerp(-spread, spread, n / (count - 1));
    const aim = { x: J.x + PERP.x * o, y: J.y + PERP.y * o };
    const L = Math.hypot(aim.x - D.x, aim.y - D.y);
    return trace(D, { x: (aim.x - D.x) / L, y: (aim.y - D.y) / L }, segs, catchR);
  });
/** The piece of a polyline between arc lengths s0 and s1. */
function piece(pts: V[], s0: number, s1: number): string {
  const out: string[] = [];
  let acc = 0;
  for (let n = 1; n < pts.length; n++) {
    const a = pts[n - 1], b = pts[n];
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const lo = Math.max(s0, acc), hi = Math.min(s1, acc + L);
    if (hi > lo) {
      const f0 = (lo - acc) / L, f1 = (hi - acc) / L;
      if (!out.length) out.push(`${a.x + (b.x - a.x) * f0},${a.y + (b.y - a.y) * f0}`);
      out.push(`${a.x + (b.x - a.x) * f1},${a.y + (b.y - a.y) * f1}`);
    }
    acc += L;
  }
  return out.join(" ");
}
const pathOf = (pts: [number, number][], at: V = J, k = 1) => "M " + pts.map((p) => `${at.x + p[0] * k} ${at.y + p[1] * k}`).join(" L ") + " Z";

// F-117 seen from above, nose up
const TOP: [number, number][] = [[0, -330], [60, -170], [290, 150], [200, 170], [150, 110], [80, 200], [0, 150], [-80, 200], [-150, 110], [-200, 170], [-290, 150], [-60, -170]];

const SPEED = 1150, PERIOD = 1.5;

export const StealthWorld: React.FC<VisualProps> = ({ seg, t }) => {
  const { i, cur, prev } = beatState(seg, t);
  const mode: string = cur.mode ?? "intro";
  const firstOf = (key: string, v?: any) => seg.stepProps.findIndex((s) => (v === undefined ? s[key] !== undefined : s[key] === v));
  const modeAt = seg.steps[firstOf("mode", mode)] ?? 0;
  const modeIn = ease(t, modeAt - 0.05, 0.45);
  const start = seg.steps[i] ?? 0;

  const tilt = lerp(prev.tilt ?? 0, cur.tilt ?? 0, ease(t, start + 0.2, 0.7));
  const spin = rad(22) * Math.sin(t * 1.3);
  const segs = shapes(mode, tilt, spin);
  const radar = mode === "round" || mode === "facet" || mode === "corner";
  const rays = mode === "intro" ? [] : mode === "mirror" ? fan(segs, 70, 9) : mode === "corner" ? fan(segs, 50, 9, 170) : fan(segs, 380, 27);
  const backs = rays.filter((r) => r.back).length;
  const echo = rays.length ? backs / rays.length : 0;

  // pulses: each ray carries a bright dash; returns flash the dish
  const phase = ((t - modeAt) % PERIOD + PERIOD) % PERIOD;
  const s = phase * SPEED;
  const flash = radar && rays.some((r) => r.back && s > r.len - 60 && s < r.len + 160) ? 1 : 0;

  const shrink = mode === "intro" && cur.shrink ? ease(t, hit(seg, firstOf("shrink", true)) - 0.1, 0.9) : 0;
  const source = cur.source ? pop(t, hit(seg, firstOf("source", true)) - 0.1) : 0;
  const tails = mode === "facet" && cur.tails ? 0.5 + 0.5 * Math.sin(t * 8) : 0;
  const sees = mode === "round" ? "a fighter jet" : "a marble";

  const jetDrawing =
    mode === "round" ? (
      <g>
        <path d={pathOf(ROUND_WING_L)} fill="#cbd5e1" stroke="#0b0b0e" strokeWidth={3} />
        <path d={pathOf(ROUND_WING_R)} fill="#cbd5e1" stroke="#0b0b0e" strokeWidth={3} />
        <path d={pathOf(ROUND_FIN)} fill="#cbd5e1" stroke="#0b0b0e" strokeWidth={3} />
        <path d={pathOf(POD(-180))} fill="#94a3b8" stroke="#0b0b0e" strokeWidth={3} />
        <path d={pathOf(POD(180))} fill="#94a3b8" stroke="#0b0b0e" strokeWidth={3} />
        <circle cx={J.x - 180} cy={J.y + 46} r={22} fill="#1e293b" />
        <circle cx={J.x + 180} cy={J.y + 46} r={22} fill="#1e293b" />
        <circle cx={J.x} cy={J.y} r={72} fill="#e2e8f0" stroke="#0b0b0e" strokeWidth={3} />
        <circle cx={J.x} cy={J.y - 20} r={30} fill="#1e293b" />
      </g>
    ) : mode === "facet" ? (
      <g>
        {[1, -1].map((k) => (
          <path key={k} d={pathOf(VTAIL(k))} fill={tails ? `rgba(251,191,36,${0.5 + 0.5 * tails})` : "#475569"} stroke={tails ? C.yellow : "#0b0b0e"} strokeWidth={tails ? 5 : 3} />
        ))}
        <path d={pathOf(FACET)} fill="#334155" stroke="#0b0b0e" strokeWidth={3} />
        {/* panel seams */}
        <path d={`M ${J.x} ${J.y - 84} L ${J.x - 92} ${J.y + 50} M ${J.x} ${J.y - 84} L ${J.x + 92} ${J.y + 50} M ${J.x - 160} ${J.y - 34} L ${J.x - 200} ${J.y + 44} M ${J.x + 160} ${J.y - 34} L ${J.x + 200} ${J.y + 44}`} stroke="#64748b" strokeWidth={3} />
        <path d={`M ${J.x - 34} ${J.y - 30} L ${J.x} ${J.y - 60} L ${J.x + 34} ${J.y - 30} Z`} fill="#0f172a" />
      </g>
    ) : null;

  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT }}>
      <svg width={1080} height={1370} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {/* faint range rings around the dish */}
        {[300, 600, 900, 1200].map((r) => (
          <circle key={r} cx={D.x} cy={D.y} r={r} fill="none" stroke="#1c2433" strokeWidth={2} />
        ))}
        {mode === "mirror" && (
          <g opacity={modeIn}>
            <rect x={-200} y={-200} width={1480} height={1770} fill="#050507" opacity={0.6} />
            <line x1={24} y1={80} x2={24} y2={1260} stroke="#3a3a48" strokeWidth={8} />
          </g>
        )}

        {/* intro: the F-117 from above, then it shrinks to a marble on the scope */}
        {mode === "intro" && (
          <g opacity={modeIn}>
            <g transform={`translate(${lerp(560, 640, shrink)} ${lerp(560, 480, shrink)}) scale(${lerp(1.25, 0.03, shrink)})`}>
              <path d={pathOf(TOP, { x: 0, y: 0 })} fill="#334155" stroke="#94a3b8" strokeWidth={4} />
              <path d="M 0 -330 L 0 150 M -60 -170 L -150 110 M 60 -170 L 150 110" stroke="#475569" strokeWidth={4} />
              <path d="M -30 -230 L 0 -290 L 30 -230 Z" fill="#0f172a" />
              <path d="M -40 120 L -110 40 M 40 120 L 110 40" stroke="#94a3b8" strokeWidth={10} strokeLinecap="round" />
            </g>
            {shrink < 0.2 && (
              <g opacity={1 - shrink * 5}>
                <line x1={940} y1={147} x2={940} y2={810} stroke={C.yellow} strokeWidth={5} />
                <line x1={910} y1={147} x2={970} y2={147} stroke={C.yellow} strokeWidth={5} />
                <line x1={910} y1={810} x2={970} y2={810} stroke={C.yellow} strokeWidth={5} />
              </g>
            )}
            {shrink > 0.5 && (
              <g opacity={ease(t, hit(seg, firstOf("shrink", true)) + 0.6, 0.4)}>
                <circle cx={640} cy={480} r={16} fill="#93c5fd" />
                <circle cx={640} cy={480} r={16 + ((t * 60) % 120)} fill="none" stroke="#93c5fd" strokeWidth={4} opacity={1 - ((t * 60) % 120) / 120} />
              </g>
            )}
          </g>
        )}

        {/* rays: faint paths, bright pulses (radar) or a solid beam (flashlight) */}
        <g opacity={modeIn}>
          {rays.map((r, n) => (
            <polyline key={`p${n}`} points={r.pts.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={r.back ? C.green : "#64748b"} strokeWidth={r.back ? 4 : 2} opacity={r.back ? 0.55 : 0.28} />
          ))}
          {radar &&
            rays.map((r, n) => (
              <polyline key={`q${n}`} points={piece(r.pts, s - 150, s)} fill="none" stroke={r.back && s > 760 ? C.green : "#e0f2fe"} strokeWidth={r.back ? 9 : 6} strokeLinecap="round" />
            ))}
          {mode === "mirror" &&
            rays.map((r, n) => (
              <polyline key={`b${n}`} points={piece(r.pts, 0, Math.min(r.len, (t - modeAt) * 1600))} fill="none" stroke="#fde68a" strokeWidth={7} strokeLinecap="round" opacity={0.85} />
            ))}
          {mode === "mirror" && !rays.some((r) => r.back) && (() => {
            const r = rays[Math.floor(rays.length / 2)];
            const a = r.pts[r.pts.length - 2], b = r.pts[r.pts.length - 1];
            const f = (24 - a.x) / (b.x - a.x);
            const wy = f > 0 && f < 1 ? a.y + (b.y - a.y) * f : null;
            return wy !== null ? <ellipse cx={30} cy={wy} rx={26} ry={60} fill="#fde68a" opacity={0.85} /> : null;
          })()}
        </g>

        {/* the target */}
        <g opacity={modeIn}>
          {jetDrawing}
          {mode === "mirror" && segs.map((sg, n) => <line key={n} x1={sg.a.x} y1={sg.a.y} x2={sg.b.x} y2={sg.b.y} stroke="#e0f2fe" strokeWidth={14} strokeLinecap="round" />)}
          {mode === "corner" && (
            <g>
              <path d={`M ${segs[0].b.x} ${segs[0].b.y} L ${segs[0].a.x} ${segs[0].a.y} L ${segs[1].b.x} ${segs[1].b.y}`} fill="rgba(239,68,68,0.25)" stroke={C.red} strokeWidth={14} strokeLinejoin="miter" />
            </g>
          )}
        </g>

        {/* the dish (or flashlight) */}
        <g opacity={mode === "intro" ? 0 : 1}>
          {mode === "mirror" ? (
            <g transform={`translate(${D.x} ${D.y}) rotate(${deg(BACK) + 180})`}>
              <rect x={-90} y={-26} width={90} height={52} rx={10} fill="#475569" stroke="#0b0b0e" strokeWidth={3} />
              <path d="M 0 -34 L 26 -44 L 26 44 L 0 34 Z" fill="#94a3b8" stroke="#0b0b0e" strokeWidth={3} />
            </g>
          ) : (
            <g>
              <line x1={D.x} y1={D.y} x2={D.x - 30} y2={D.y + 110} stroke="#475569" strokeWidth={12} />
              <line x1={D.x} y1={D.y} x2={D.x + 40} y2={D.y + 110} stroke="#475569" strokeWidth={12} />
              <g transform={`translate(${D.x} ${D.y}) rotate(${deg(BACK) + 180})`}>
                <path d="M -20 -80 Q 40 0 -20 80" fill="none" stroke="#e2e8f0" strokeWidth={14} strokeLinecap="round" />
                <line x1={10} y1={0} x2={70} y2={0} stroke="#e2e8f0" strokeWidth={6} />
                <circle cx={72} cy={0} r={9} fill="#e2e8f0" />
              </g>
            </g>
          )}
          {(flash > 0 || (mode === "mirror" && rays.some((r) => r.back))) && (
            <circle cx={D.x} cy={D.y} r={mode === "mirror" ? 150 + 10 * Math.sin(t * 9) : 120} fill={mode === "mirror" ? "#fde68a" : C.green} opacity={mode === "mirror" ? 0.35 : 0.3} />
          )}
        </g>
      </svg>

      {/* labels */}
      {mode === "intro" && shrink < 0.2 && (
        <div style={{ position: "absolute", left: 960, top: 440, opacity: modeIn * (1 - shrink * 5), whiteSpace: "nowrap", transform: "translateX(-100%) translateX(-40px)" }}>
          <Pill color={C.yellow} style={{ fontSize: 52, background: "#2a2106" }}>20 m</Pill>
        </div>
      )}
      {mode === "intro" && shrink > 0.5 && (
        <div style={{ position: "absolute", left: 640, top: 560, transform: `translateX(-50%) scale(${pop(t, hit(seg, firstOf("shrink", true)) + 0.7)})`, whiteSpace: "nowrap" }}>
          <Pill color="#93c5fd" style={{ fontSize: 50, background: "#0d1a33" }}>On radar: a marble</Pill>
        </div>
      )}
      {radar && (
        <div style={{ position: "absolute", left: 290, top: 1090, opacity: modeIn, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ fontSize: 30, fontWeight: 800, color: "#94a3b8", letterSpacing: 2 }}>ECHO</div>
            <div style={{ width: 300, height: 26, borderRadius: 13, background: "#1c2433", overflow: "hidden" }}>
              <div style={{ width: `${Math.min(100, Math.max(3, echo * 400))}%`, height: "100%", borderRadius: 13, background: echo > 0.1 ? C.green : "#64748b", }} />
            </div>
          </div>
          {mode !== "corner" && (
            <Pill color={echo > 0.1 ? C.green : "#93c5fd"} style={{ fontSize: 40, background: echo > 0.1 ? "#0f2a18" : "#0d1a33", alignSelf: "flex-start" }}>Radar sees: {sees}</Pill>
          )}
        </div>
      )}
      {mode === "corner" && (
        <div style={{ position: "absolute", left: J.x, top: J.y - 290, transform: "translateX(-50%)", whiteSpace: "nowrap", opacity: modeIn }}>
          <Pill color={C.red} style={{ fontSize: 44, background: "#2a0e0e" }}>Right angle · sends it back</Pill>
        </div>
      )}
      {mode === "mirror" && (
        <div style={{ position: "absolute", left: J.x, top: J.y - 280, transform: "translateX(-50%)", whiteSpace: "nowrap", opacity: modeIn }}>
          <Pill color={C.yellow} style={{ fontSize: 46, background: "#2a2106" }}>{Math.round(tilt) === 0 ? "Facing you · comes back" : `Tilted ${Math.round(tilt)}° · misses you`}</Pill>
        </div>
      )}
      {mode === "facet" && tails > 0 && (
        <div style={{ position: "absolute", left: J.x, top: J.y - 300, transform: "translateX(-50%)", whiteSpace: "nowrap" }}>
          <Pill color={C.yellow} style={{ fontSize: 44, background: "#2a2106" }}>No right angles</Pill>
        </div>
      )}
      {source > 0.01 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 160, display: "flex", justifyContent: "center", transform: `scale(${source})` }}>
          <Pill color={C.blue} style={{ fontSize: 36, background: "#0d1a33" }}>Lockheed F-117 Nighthawk · first flew 1981</Pill>
        </div>
      )}
      <div style={{ position: "absolute", left: 60, top: 1330, fontSize: 22, fontWeight: 600, color: "#5c6380" }}>Illustration · simplified 2D, values illustrative</div>
    </div>
  );
};
