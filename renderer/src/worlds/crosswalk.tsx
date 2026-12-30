import React from "react";
import { beatState, hit, shake, type VisualProps } from "../visuals";
import { C, Card, FONT, Pill, ease, lerp, pop } from "../ui";

// Crosswalk world: an intersection from above running on a fixed timer, a close-up of the button with a hand
// hammering it, the wire behind it (cut, or connected at a quiet intersection), a timer box and a stats card.
// Beat state (carried forward): press, cut, timer, stat (0 none, 1 NYC 2004, 2 NYC 9%), connected, patient, night.

const CYCLE = 9; // seconds: walk 0-3.5, flashing countdown 3.5-6, don't walk 6-9
function phase(t: number) {
  const c = t % CYCLE;
  if (c < 3.5) return { walk: true, flash: false, left: Math.ceil(6 - c) };
  if (c < 6) return { walk: false, flash: true, left: Math.ceil(6 - c) };
  return { walk: false, flash: false, left: 0 };
}

const Signal: React.FC<{ x: number; y: number; t: number; forced: number }> = ({ x, y, t, forced }) => {
  const p = phase(t);
  const walk = forced > 0.5 || p.walk;
  const hand = !walk && (!p.flash || Math.floor(t * 2) % 2 === 0);
  return (
    <div style={{ position: "absolute", left: x - 62, top: y - 40, width: 124, height: 80, borderRadius: 14, background: "#0b0b0e", border: "3px solid #3a3a46", display: "flex", alignItems: "center", justifyContent: "space-around", fontFamily: FONT, boxShadow: "0 10px 30px rgba(0,0,0,0.6)" }}>
      <svg width={44} height={56} viewBox="0 0 22 28">
        {walk ? (
          <g fill="#f1f5f9"><circle cx={11} cy={4} r={3} /><path d="M9 8 L13 8 L15 15 L19 18 L17 20 L13 16 L14 22 L17 27 L14 28 L11 23 L8 28 L5 27 L9 19 L9 13 L6 16 L4 14 Z" /></g>
        ) : hand ? (
          <path d="M6 26 L4 14 L6 13 L8 18 L8 6 L10 6 L11 15 L11 3 L13 3 L14 15 L14 4 L16 4 L17 15 L17 7 L19 7 L19 20 L16 26 Z" fill="#f97316" />
        ) : null}
      </svg>
      <div style={{ fontSize: 34, fontWeight: 900, color: "#f97316", width: 40, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>{p.flash && forced < 0.5 ? p.left : ""}</div>
    </div>
  );
};

export const CrosswalkWorld: React.FC<VisualProps> = ({ seg, t }) => {
  const { i, cur } = beatState(seg, t);
  const since = (key: string) => {
    for (let n = i; n >= 0; n--) if (seg.stepProps[n][key] !== undefined) return seg.stepProps[n][key] ? hit(seg, n) - 0.1 : -1;
    return -1;
  };
  const on = (key: string, dur = 0.45) => {
    const s = since(key);
    return s < 0 ? 0 : ease(t, s, dur);
  };
  const pressStart = since("press");
  const pressing = pressStart >= 0 && t >= pressStart;
  const taps = pressing ? Math.floor((t - pressStart) * 3.2) : 0;
  const tapK = pressing ? Math.abs(Math.sin((t - pressStart) * 3.2 * Math.PI)) : 0;
  const cut = on("cut");
  const connected = on("connected");
  const timer = on("timer");
  const stat = cur.stat ?? 0;
  const firstStat = seg.stepProps.findIndex((x) => x.stat);
  const statK = firstStat >= 0 && i >= firstStat ? pop(t, hit(seg, firstStat) - 0.1) : 0;
  const lastStat = (() => { for (let n = i; n >= 0; n--) if (seg.stepProps[n].stat) return n; return -1; })();
  const statPulse = lastStat > firstStat ? Math.exp(-Math.max(0, t - hit(seg, lastStat)) * 5) * (t > hit(seg, lastStat) - 0.05 ? 1 : 0) : 0;
  const patient = on("patient");
  const night = on("night", 0.8);
  // a connected button makes the light change a moment after a press
  const forced = connected > 0.5 && pressing && (t - pressStart) % 3 > 0.8 ? 1 : 0;
  const p = phase(t);
  const carsGo = !(p.walk || forced);
  void carsGo;
  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT }}>
      {/* the intersection from above */}
      <svg width={1080} height={900} style={{ position: "absolute", inset: 0 }}>
        <rect x={0} y={0} width={1080} height={900} fill="#1d2230" rx={30} />
        {[[0, 0, 420, 240], [660, 0, 420, 240], [0, 480, 420, 420], [660, 480, 420, 420]].map(([x, y, w, h], n) => (
          <rect key={n} x={x} y={y} width={w} height={h} fill="#2c3242" />
        ))}
        <rect x={0} y={240} width={1080} height={240} fill="#15171f" />
        <rect x={420} y={0} width={240} height={900} fill="#15171f" />
        {/* zebra stripes */}
        {Array.from({ length: 7 }, (_, n) => (
          <g key={n} fill="#e5e7eb" opacity={0.85}>
            <rect x={432 + n * 32} y={200} width={18} height={34} />
            <rect x={432 + n * 32} y={486} width={18} height={34} />
            <rect x={380} y={252 + n * 32} width={34} height={18} />
            <rect x={666} y={252 + n * 32} width={34} height={18} />
          </g>
        ))}
        {/* lane lines */}
        {Array.from({ length: 6 }, (_, n) => (
          <g key={n} fill="#fbbf24" opacity={0.6}>
            <rect x={20 + n * 70} y={357} width={40} height={6} />
            <rect x={700 + n * 70} y={357} width={40} height={6} />
          </g>
        ))}
        {/* cars on the main road: they stop while people cross */}
        {[0, 1, 2, 3, 4].map((n) => {
          const speed = 170 + (n % 3) * 40;
          const base = (n * 260 + t * speed) % 1300;
          const east = n % 2 === 0;
          const x = east ? base - 120 : 1180 - base;
          return <rect key={n} x={x} y={east ? 262 + (n % 4) * 20 : 380 + (n % 3) * 14} width={86} height={44} rx={10} fill={["#60a5fa", "#f472b6", "#34d399", "#fbbf24", "#a78bfa"][n]} opacity={carsGo || (east ? x > 440 || x < 300 : x < 640 || x > 780) ? 1 : 0.95} />;
        })}
        {[0, 1, 2].map((n) => {
          const y = ((n * 330 + t * 150) % 1100) - 100;
          return <rect key={`v${n}`} x={n % 2 ? 560 : 450} y={n % 2 ? 900 - y : y} width={44} height={86} rx={10} fill={["#f87171", "#22d3ee", "#e5e7eb"][n]} />;
        })}
      </svg>
      <Signal x={360} y={170} t={t} forced={forced} />
      <Signal x={720} y={560} t={t} forced={forced} />
      {/* pedestrians waiting / crossing */}
      {[0, 1, 2].map((n) => {
        const crossing = p.walk || forced;
        const y = crossing ? 520 - ((t % CYCLE) / 3.5) * 320 : 540;
        return <div key={n} style={{ position: "absolute", left: 455 + n * 50, top: Math.max(200, y) + Math.sin(t * 6 + n) * 2, width: 26, height: 26, borderRadius: 13, background: "#fde68a", border: "4px solid #92400e" }} />;
      })}
      {/* the button close-up */}
      <div style={{ position: "absolute", left: 40, top: 560, transform: `translateX(${shake(t, hit(seg, Math.max(0, seg.stepProps.findIndex((s) => s.cut))), 8) * cut}px)` }}>
        <div style={{ width: 300, height: 320, borderRadius: 26, background: "linear-gradient(160deg,#facc15,#ca8a04)", boxShadow: "0 30px 60px rgba(0,0,0,0.6)", position: "relative", padding: 22, boxSizing: "border-box" }}>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#1c1406", lineHeight: 1.15, textAlign: "center" }}>PUSH BUTTON<br />FOR WALK SIGNAL</div>
          <div style={{ position: "absolute", left: 90, top: 120, width: 120, height: 120, borderRadius: 60, background: tapK > 0.6 ? "#e5e7eb" : "#9ca3af", border: "10px solid #4b5563", boxShadow: tapK > 0.6 ? "0 0 40px rgba(255,255,255,0.7)" : "none", transform: `scale(${1 - tapK * 0.06})` }} />
          {pressing && (
            <div style={{ position: "absolute", left: 150 - 80 * (((t - pressStart) * 3.2) % 1) - 60, top: 180 - 80 * (((t - pressStart) * 3.2) % 1) - 60, width: 120 + 160 * (((t - pressStart) * 3.2) % 1), height: 120 + 160 * (((t - pressStart) * 3.2) % 1), borderRadius: 999, border: "5px solid rgba(255,255,255,0.8)", opacity: 1 - (((t - pressStart) * 3.2) % 1) }} />
          )}
          {pressing && (
            <div style={{ position: "absolute", left: 120, top: 40 + (1 - tapK) * -60, width: 64, height: 150, borderRadius: 32, background: "#e3a478", border: "4px solid #c98a5f", opacity: 0.95 }} />
          )}
        </div>
        <div style={{ marginTop: 12, fontSize: 30, fontWeight: 900, color: C.text }}>
          Presses: <span style={{ color: C.yellow, fontVariantNumeric: "tabular-nums" }}>{taps}</span>
        </div>
      </div>
      {/* the wire behind the button */}
      {(cut > 0 || connected > 0) && (
        <svg width={1080} height={900} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <path d="M 340 700 C 480 700 520 640 600 640" fill="none" stroke={connected > 0.5 ? C.green : "#9ca3af"} strokeWidth={10} strokeLinecap="round" strokeDasharray={connected > 0.5 ? "16 12" : undefined} strokeDashoffset={-t * 60} />
          {connected < 0.5 && <path d="M 640 640 C 700 640 720 560 760 520" fill="none" stroke="#9ca3af" strokeWidth={10} strokeLinecap="round" opacity={cut} />}
          {connected > 0.5 && <path d="M 600 640 C 700 640 720 560 760 520" fill="none" stroke={C.green} strokeWidth={10} strokeLinecap="round" strokeDasharray="16 12" strokeDashoffset={-t * 60} />}
          {connected < 0.5 && cut > 0 && Array.from({ length: 6 }, (_, n) => {
            const a = n * 1.1 + t * 7;
            return <circle key={n} cx={620 + Math.cos(a) * 18 * ((t * 3 + n) % 1)} cy={640 + Math.sin(a) * 18 * ((t * 3 + n) % 1)} r={4} fill="#fbbf24" />;
          })}
          {connected < 0.5 && cut > 0 && <text x={620} y={612} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={30} fill={C.red}>disconnected</text>}
        </svg>
      )}
      {/* the timer box */}
      {timer > 0 && (
        <div style={{ position: "absolute", left: 760, top: 30, transform: `scale(${timer})`, transformOrigin: "right top" }}>
          <Card style={{ width: 280, padding: "18px 22px", textAlign: "center" }}>
            <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 2, color: C.dim }}>SIGNAL TIMER</div>
            <svg width={130} height={130} viewBox="0 0 130 130" style={{ margin: "8px auto 0", display: "block" }}>
              <circle cx={65} cy={65} r={56} fill="none" stroke="#26262f" strokeWidth={12} />
              <circle cx={65} cy={65} r={56} fill="none" stroke={C.blue} strokeWidth={12} strokeDasharray={`${((t % CYCLE) / CYCLE) * 352} 352`} transform="rotate(-90 65 65)" />
              <text x={65} y={76} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={30} fill="white">{connected > 0.5 ? "ON CALL" : "FIXED"}</text>
            </svg>
            <div style={{ fontSize: 24, fontWeight: 800, color: connected > 0.5 ? C.green : C.red, marginTop: 6 }}>{connected > 0.5 ? "listens to the button" : "ignores the button"}</div>
          </Card>
        </div>
      )}
      {/* the stats */}
      {statK > 0 && stat > 0 && (
        <div style={{ position: "absolute", left: 720, top: 600, transform: `scale(${statK * (1 + 0.12 * statPulse)})`, transformOrigin: "left top" }}>
          <Card style={{ width: 320, padding: "20px 24px" }}>
            <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 2, color: C.dim }}>NEW YORK CITY</div>
            <div style={{ fontSize: 76, fontWeight: 900, color: C.red, lineHeight: 1.05 }}>{stat === 1 ? "750" : "~9%"}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: C.text, lineHeight: 1.2 }}>{stat === 1 ? "of 3,250 buttons still worked" : "of buttons actually work"}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: C.yellow, marginTop: 8 }}>{stat === 1 ? "New York Times, 2004" : "NYC DOT to ABC News, 2014"}</div>
          </Card>
        </div>
      )}
      {patient > 0 && (
        <div style={{ position: "absolute", left: 40, top: 480, transform: `scale(${patient})`, transformOrigin: "left" }}>
          <Pill color={C.green} style={{ fontSize: 28, background: "#0f2a18" }}>pressing passes the time</Pill>
        </div>
      )}
      <div style={{ position: "absolute", right: 24, bottom: 4, fontSize: 22, fontWeight: 600, color: "#7c849c" }}>Illustration</div>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 900, pointerEvents: "none", background: `rgba(5,8,25,${0.35 * night})`, boxShadow: `inset 0 0 ${lerp(0, 160, night)}px rgba(0,0,20,0.8)`, borderRadius: 30 }} />
    </div>
  );
};
