import React from "react";
import { C, FONT, Pill, ease, pop } from "../ui";
import { beatState, hit, type VisualProps } from "../visuals";

// Tank world: a tank drives over rolling ground (side view, the camera follows it), with a gunner's sight inset.
// Beat state (carried forward): mode (on | off | chicken | phone), gyro (show the gyroscope and the readout),
// drop (a big dip arrives under the tank at this beat's hit), ghost (faint copies of the last second: the hull
// rocks, the barrels stay parallel), source (Sherman pill).
// off: the gun is bolted to the hull, so every bump swings it and the sight's dot leaves the target.
// on: stabilized, the gun's angle in the world stays fixed and the motor drives it opposite to the hull's tilt.
// chicken: a hand moves a chicken's body around; the head stays locked in place.
// phone: a gimbal handle shakes; the phone stays level.

const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;
const TX = 330; // tank's screen x
const K = 1.35; // tank drawing scale
const SPEED = 240; // px per second of ground
const HALF = 200; // half wheelbase
const AIM = rad(-3); // gun angle when on target
const MAG = 1100; // sight magnification: px of dot travel per radian

const bumps = (x: number) => 30 * Math.sin(x / 95) + 16 * Math.sin(x / 41 + 1) + 36 * Math.sin(x / 230 + 2);

type Pose = { hy: number; pitch: number; px: number; py: number };

export const TankWorld: React.FC<VisualProps> = ({ seg, t }) => {
  const { cur } = beatState(seg, t);
  const mode: string = cur.mode ?? "on";
  const firstOf = (key: string, v?: any) => seg.stepProps.findIndex((s) => (v === undefined ? s[key] !== undefined : s[key] === v));
  const modeAt = seg.steps[firstOf("mode", mode)] ?? 0;
  const modeIn = ease(t, modeAt - 0.05, 0.45);
  const dropI = firstOf("drop", true);
  const dropT = dropI >= 0 ? hit(seg, dropI) : -99;
  const dropX = SPEED * dropT + TX + HALF; // the dip's world x: reaches the front wheels at dropT

  const ground = (wx: number) => 960 + bumps(wx) + 95 * Math.exp(-(((wx - dropX) / 120) ** 2));
  const pose = (q: number): Pose => {
    const wx = SPEED * q + TX;
    const yF = ground(wx + HALF), yR = ground(wx - HALF);
    const pitch = Math.atan2(yF - yR, 2 * HALF);
    const hy = (yF + yR) / 2 - 58 * K;
    // gun pivot on the turret, in the hull frame (20, -96)
    const px = TX + K * (20 * Math.cos(pitch) + 96 * Math.sin(pitch));
    const py = hy + K * (20 * Math.sin(pitch) - 96 * Math.cos(pitch));
    return { hy, pitch, px, py };
  };
  const p = pose(t);
  const stab = mode !== "off";
  const gunA = (ps: Pose) => (stab ? AIM : AIM + ps.pitch);
  const g = gunA(p);
  const err = g - AIM;
  const miss = Math.abs(err * MAG) > 60;
  const scroll = SPEED * t;

  const gyro = cur.gyro ? pop(t, hit(seg, firstOf("gyro", true)) - 0.1) : 0;
  const ghost = cur.ghost ? ease(t, hit(seg, firstOf("ghost", true)) - 0.1, 0.5) : 0;
  const source = cur.source ? pop(t, hit(seg, firstOf("source", true)) - 0.1) : 0;
  const sky = mode === "on" || mode === "off";
  // the sight hides while the camera is in close (it would be cut off at the edge)
  const scopeI = seg.stepProps.slice(0, beatState(seg, t).i + 1).map((s, n) => (s.scope !== undefined ? n : -1)).filter((n) => n >= 0).pop();
  const scopeAt = scopeI !== undefined ? (seg.steps[scopeI] ?? 0) : -99;
  const scopeK = cur.scope === false ? 1 - ease(t, scopeAt - 0.1, 0.3) : scopeI !== undefined ? ease(t, scopeAt - 0.1, 0.3) : 1;

  const Tank: React.FC<{ ps: Pose; ga: number; faint?: number }> = ({ ps, ga, faint }) => {
    const f = faint ?? 1;
    const solid = faint === undefined;
    return (
      <g opacity={f}>
        <g transform={`translate(${TX} ${ps.hy}) rotate(${deg(ps.pitch)}) scale(${K})`}>
          {solid && <rect x={-200} y={18} width={400} height={64} rx={32} fill="#1f2937" stroke="#0b0b0e" strokeWidth={4} />}
          {solid &&
            [-150, -90, -30, 30, 90, 150].map((wx) => (
              <g key={wx} transform={`translate(${wx} 50) rotate(${(scroll * 1.6) % 360})`}>
                <circle r={24} fill="#4b5563" stroke="#0b0b0e" strokeWidth={3} />
                <line x1={-18} y1={0} x2={18} y2={0} stroke="#1f2937" strokeWidth={5} />
              </g>
            ))}
          <path d="M -210 18 L -180 -40 L 190 -40 L 230 18 Z" fill={solid ? "#4d5b3a" : "none"} stroke={solid ? "#0b0b0e" : "#94a3b8"} strokeWidth={solid ? 4 : 3} />
          <path d="M -110 -40 L -90 -110 L 80 -110 L 120 -40 Z" fill={solid ? "#5f6f47" : "none"} stroke={solid ? "#0b0b0e" : "#94a3b8"} strokeWidth={solid ? 4 : 3} />
        </g>
        {/* the barrel: its angle is in world terms */}
        <g transform={`translate(${ps.px} ${ps.py}) rotate(${deg(ga)}) scale(${K})`}>
          <rect x={0} y={-11} width={340} height={22} rx={6} fill={solid ? "#3f4a2f" : "none"} stroke={solid ? "#0b0b0e" : C.yellow} strokeWidth={solid ? 4 : 3} />
          {solid && <rect x={300} y={-15} width={48} height={30} rx={6} fill="#2f3824" stroke="#0b0b0e" strokeWidth={3} />}
        </g>
      </g>
    );
  };

  // chicken: the body is moved around, the head stays put
  const HEAD = { x: 640, y: 560 };
  const body = { x: 470 + 70 * Math.sin(t * 1.9), y: 840 + 80 * Math.sin(t * 2.6 + 1), a: 14 * Math.sin(t * 1.4) };
  const neckBase = { x: body.x + 70 * Math.cos(rad(body.a - 40)), y: body.y + 70 * Math.sin(rad(body.a - 40)) };
  // phone gimbal: the handle shakes, the phone stays level
  const shakeA = 9 * Math.sin(t * 7) + 5 * Math.sin(t * 13 + 1);
  const hand = { x: 540 + 34 * Math.sin(t * 5.3), y: 1080 + 26 * Math.sin(t * 8.1) };

  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT }}>
      <svg width={1080} height={1370} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {sky && (
          <g opacity={modeIn}>
            {/* far hills, slow parallax */}
            <path
              d={`M -200 ${1500} ` + Array.from({ length: 80 }, (_, n) => { const x = -200 + n * 20; return `L ${x} ${720 + 40 * Math.sin((x + scroll * 0.2) / 160) + 20 * Math.sin((x + scroll * 0.2) / 61)}`; }).join(" ") + ` L 1400 1500 Z`}
              fill="#151a22"
            />
            {/* ground */}
            <path
              d={`M -200 1500 ` + Array.from({ length: 75 }, (_, n) => { const x = -200 + n * 20; return `L ${x} ${ground(scroll + x)}`; }).join(" ") + ` L 1300 1500 Z`}
              fill="#2a2418"
              stroke="#6b5b3a"
              strokeWidth={5}
            />
            {Array.from({ length: 26 }, (_, n) => {
              const x = ((n * 97 - scroll) % 1400 + 1400) % 1400 - 160;
              return <circle key={n} cx={x} cy={ground(scroll + x) + 40 + (n % 3) * 26} r={5 + (n % 4)} fill="#4a3f2a" />;
            })}
            {/* ghost copies of the last second */}
            {ghost > 0 &&
              [1.2, 0.9, 0.6, 0.3].map((back) => {
                const q = t - back;
                const ps = pose(q);
                return <Tank key={back} ps={ps} ga={gunA(ps)} faint={ghost * (0.55 - back * 0.3)} />;
              })}
            <Tank ps={p} ga={g} />
            {/* laser line from the muzzle */}
            <line x1={p.px + Math.cos(g) * 350 * K} y1={p.py + Math.sin(g) * 350 * K} x2={p.px + Math.cos(g) * 1400} y2={p.py + Math.sin(g) * 1400} stroke={stab ? C.green : C.red} strokeWidth={5} strokeDasharray="20 12" strokeDashoffset={-t * 80} opacity={0.8} />
            {/* gyroscope on the turret */}
            {gyro > 0.01 && (
              <g transform={`translate(${TX - 10 + 60 * Math.sin(p.pitch)} ${p.hy - 200}) scale(${gyro})`}>
                <circle r={46} fill="#0d1a33" stroke={C.blue} strokeWidth={5} />
                <ellipse rx={34} ry={34 * Math.abs(Math.cos(t * 9))} fill="none" stroke="#93c5fd" strokeWidth={5} />
                <ellipse rx={34 * Math.abs(Math.sin(t * 9))} ry={34} fill="none" stroke="#93c5fd" strokeWidth={3} opacity={0.6} />
                <circle r={7} fill="#e0f2fe" />
              </g>
            )}
          </g>
        )}

        {mode === "chicken" && (
          <g opacity={modeIn}>
            {[0.6, 0.3].map((back) => {
              const q = t - back;
              const b = { x: 470 + 70 * Math.sin(q * 1.9), y: 840 + 80 * Math.sin(q * 2.6 + 1), a: 14 * Math.sin(q * 1.4) };
              return <ellipse key={back} cx={b.x} cy={b.y} rx={150} ry={105} transform={`rotate(${b.a} ${b.x} ${b.y})`} fill="none" stroke="#94a3b8" strokeWidth={3} opacity={0.35 - back * 0.3} />;
            })}
            {/* hand holding the body */}
            <path d={`M ${body.x - 30} ${body.y + 150} L ${body.x - 60} 1400`} stroke="#d6a77a" strokeWidth={70} strokeLinecap="round" />
            <g transform={`rotate(${body.a} ${body.x} ${body.y})`}>
              <path d={`M ${body.x - 150} ${body.y - 20} L ${body.x - 230} ${body.y - 90} L ${body.x - 200} ${body.y + 10} Z`} fill="#f1f5f9" stroke="#0b0b0e" strokeWidth={4} />
              <ellipse cx={body.x} cy={body.y} rx={150} ry={105} fill="#f8fafc" stroke="#0b0b0e" strokeWidth={4} />
              <path d={`M ${body.x - 70} ${body.y - 10} Q ${body.x + 10} ${body.y + 50} ${body.x + 70} ${body.y - 10}`} fill="none" stroke="#cbd5e1" strokeWidth={6} />
            </g>
            <path d={`M ${neckBase.x} ${neckBase.y} Q ${(neckBase.x + HEAD.x) / 2 - 40} ${(neckBase.y + HEAD.y) / 2 + 30} ${HEAD.x - 10} ${HEAD.y + 30}`} fill="none" stroke="#f8fafc" strokeWidth={56} strokeLinecap="round" />
            <path d={`M ${HEAD.x - 18} ${HEAD.y - 48} q 12 -30 24 0 q 12 -30 24 0 q 10 -24 18 6`} fill={C.red} stroke="#0b0b0e" strokeWidth={3} />
            <circle cx={HEAD.x} cy={HEAD.y} r={52} fill="#f8fafc" stroke="#0b0b0e" strokeWidth={4} />
            <path d={`M ${HEAD.x + 46} ${HEAD.y - 6} L ${HEAD.x + 92} ${HEAD.y + 8} L ${HEAD.x + 44} ${HEAD.y + 20} Z`} fill={C.yellow} stroke="#0b0b0e" strokeWidth={3} />
            <path d={`M ${HEAD.x + 30} ${HEAD.y + 26} q 10 30 -6 44 q -14 -12 -6 -40`} fill={C.red} />
            <circle cx={HEAD.x + 16} cy={HEAD.y - 10} r={9} fill="#0b0b0e" />
            {/* lock box */}
            <g stroke={C.green} strokeWidth={6} fill="none">
              <path d={`M ${HEAD.x - 90} ${HEAD.y - 60} v -30 h 30 M ${HEAD.x + 110} ${HEAD.y - 60} v -30 h -30 M ${HEAD.x - 90} ${HEAD.y + 70} v 30 h 30 M ${HEAD.x + 110} ${HEAD.y + 70} v 30 h -30`} />
            </g>
          </g>
        )}

        {mode === "phone" && (
          <g opacity={modeIn}>
            <g transform={`rotate(${shakeA} ${hand.x} ${hand.y})`}>
              <rect x={hand.x - 30} y={hand.y - 260} width={60} height={300} rx={26} fill="#1f2937" stroke="#0b0b0e" strokeWidth={4} />
              <circle cx={hand.x} cy={hand.y - 180} r={14} fill={C.red} />
              <path d={`M ${hand.x - 60} ${hand.y - 40} q -30 80 10 160`} stroke="#d6a77a" strokeWidth={80} strokeLinecap="round" fill="none" />
            </g>
            {/* the arm bends to keep the phone where it is */}
            {(() => {
              const top = { x: hand.x + Math.sin(rad(shakeA)) * 260, y: hand.y - Math.cos(rad(shakeA)) * 260 };
              return (
                <>
                  <path d={`M ${top.x} ${top.y} L ${top.x + 10} ${640} L 540 ${640}`} fill="none" stroke="#9ca3af" strokeWidth={18} strokeLinejoin="round" strokeLinecap="round" />
                  <circle cx={top.x} cy={top.y} r={20} fill="#6b7280" stroke="#0b0b0e" strokeWidth={3} />
                  <circle cx={top.x + 10} cy={640} r={18} fill="#6b7280" stroke="#0b0b0e" strokeWidth={3} />
                </>
              );
            })()}
            <rect x={390} y={460} width={300} height={170} rx={24} fill="#0b0b0e" stroke="#e2e8f0" strokeWidth={6} />
            <rect x={406} y={476} width={268} height={138} rx={14} fill="#1e3a5f" />
            <rect x={406} y={560} width={268} height={54} fill="#365314" />
            <circle cx={620} cy={510} r={18} fill="#fde68a" />
            <line x1={406} y1={560} x2={674} y2={560} stroke={C.green} strokeWidth={3} />
          </g>
        )}
      </svg>

      {/* gunner's sight */}
      {sky && (
        <div style={{ position: "absolute", left: 640, top: 200, width: 320, height: 320, opacity: modeIn * scopeK }}>
          <svg width={320} height={320} style={{ overflow: "visible" }}>
            <defs>
              <clipPath id="scope"><circle cx={160} cy={160} r={150} /></clipPath>
            </defs>
            <g clipPath="url(#scope)">
              <rect width={320} height={320} fill="#0f1a12" />
              {/* the target, far away: it moves in the sight when the gun swings */}
              <g transform={`translate(160 ${160 - err * MAG})`}>
                <rect x={-200} y={40} width={400} height={300} fill="#2a2418" />
                <circle r={44} fill="#e5e7eb" />
                <circle r={30} fill={C.red} />
                <circle r={14} fill="#e5e7eb" />
              </g>
              <line x1={160} y1={0} x2={160} y2={320} stroke={stab ? C.green : C.red} strokeWidth={3} />
              <line x1={0} y1={160} x2={320} y2={160} stroke={stab ? C.green : C.red} strokeWidth={3} />
            </g>
            <circle cx={160} cy={160} r={150} fill="none" stroke="#9ca3af" strokeWidth={8} />
          </svg>
          <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
            <Pill color={miss ? C.red : C.green} style={{ fontSize: 34, background: miss ? "#2a0e0e" : "#0f2a18", whiteSpace: "nowrap" }}>{miss ? "OFF TARGET" : "ON TARGET"} · 1 mile</Pill>
          </div>
        </div>
      )}
      {sky && gyro > 0.01 && (
        <div style={{ position: "absolute", left: TX, top: p.hy - 400, transform: `translateX(-50%) scale(${gyro})`, whiteSpace: "nowrap" }}>
          <Pill color={C.yellow} style={{ fontSize: 42, background: "#2a2106" }}>
            Hull {deg(-p.pitch) >= 0 ? "+" : "−"}{Math.abs(deg(p.pitch)).toFixed(1)}° · Motor {deg(-p.pitch) >= 0 ? "−" : "+"}{Math.abs(deg(p.pitch)).toFixed(1)}°
          </Pill>
        </div>
      )}
      {sky && !stab && (
        <div style={{ position: "absolute", left: TX, top: p.hy - 340, transform: "translateX(-50%)", whiteSpace: "nowrap", opacity: modeIn }}>
          <Pill color={C.red} style={{ fontSize: 42, background: "#2a0e0e" }}>Gun bolted to the hull</Pill>
        </div>
      )}
      {mode === "chicken" && (
        <div style={{ position: "absolute", left: 650, top: 360, transform: "translateX(-50%)", whiteSpace: "nowrap", opacity: modeIn }}>
          <Pill color={C.green} style={{ fontSize: 44, background: "#0f2a18" }}>Head: locked</Pill>
        </div>
      )}
      {mode === "phone" && (
        <div style={{ position: "absolute", left: 540, top: 340, transform: "translateX(-50%)", whiteSpace: "nowrap", opacity: modeIn }}>
          <Pill color={C.green} style={{ fontSize: 44, background: "#0f2a18" }}>Picture: level</Pill>
        </div>
      )}
      {source > 0.01 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1250, display: "flex", justifyContent: "center", transform: `scale(${source})` }}>
          <Pill color={C.blue} style={{ fontSize: 36, background: "#0d1a33" }}>M4 Sherman · gun stabilizer, 1942</Pill>
        </div>
      )}
      <div style={{ position: "absolute", left: 60, top: 1330, fontSize: 22, fontWeight: 600, color: "#5c6380" }}>Illustration · not to scale</div>
    </div>
  );
};

