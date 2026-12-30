import React from "react";
import { C, Card, FONT, Pill, ease, lerp, pop } from "../ui";
import { beatState, float, hit, shake, type VisualProps } from "../visuals";

// Airline world: a plane flying through clouds, your rewards card below piping cash up into it, a counter of what the
// card bank pays the airline, and (later) bars comparing the miles program with the whole airline's stock value.
// Beat state (carried forward): miles, flow, bank, bankLabel, costs, printing, compare, appraisal, market, pill, pitch.

const fmtB = (v: number) => (v >= 1e9 ? `$${(v / 1e9).toFixed(1)}B` : `$${Math.round(v / 1e6)}M`);

export const AirlineWorld: React.FC<VisualProps> = ({ seg, t }) => {
  const { i, cur, prev } = beatState(seg, t);
  const k = ease(t, hit(seg, i) - 0.1, 0.9);
  const num = (key: string) => lerp(prev[key] ?? 0, cur[key] ?? 0, k);
  const firstIdx = (key: string) => seg.stepProps.findIndex((s) => s[key] !== undefined && s[key] !== false);
  const on = (key: string) => {
    const n = firstIdx(key);
    return n >= 0 && i >= n && cur[key] ? ease(t, hit(seg, n) - 0.15, 0.5) : 0;
  };
  const miles = num("miles");
  const bank = num("bank");
  const flow = on("flow");
  const costs = on("costs");
  const printing = on("printing");
  const compare = on("compare");
  const pitch = on("pitch");
  const appraisal = num("appraisal");
  const market = num("market");
  const bob = Math.sin(t * 1.3) * 10;
  const lastHit = hit(seg, i);

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {/* sky: clouds drifting past */}
      {Array.from({ length: 8 }, (_, n) => {
        const speed = 40 + (n % 3) * 30;
        const x = ((n * 173 - t * speed) % 1300 + 1300) % 1300 - 160;
        const y = 30 + ((n * 97) % 420);
        const w = 140 + (n % 4) * 50;
        return <div key={n} style={{ position: "absolute", left: x, top: y, width: w, height: w * 0.36, borderRadius: w, background: "#25304d", opacity: 0.55 + (n % 3) * 0.15 }} />;
      })}

      {/* the plane */}
      <div style={{ position: "absolute", left: 110, top: 110, transform: `translateY(${bob}px) rotate(${Math.sin(t * 0.9) * 1.2}deg)` }}>
        <svg width={860} height={320} viewBox="0 0 860 320" style={{ overflow: "visible" }}>
          {/* tail */}
          <path d="M 70 160 L 20 40 L 95 40 L 170 140 Z" fill="#2563eb" />
          {/* far wing */}
          <path d="M 420 150 L 520 60 L 575 60 L 520 150 Z" fill="#94a3b8" />
          {/* fuselage */}
          <rect x={50} y={130} width={720} height={110} rx={55} fill="#e5e7eb" />
          <ellipse cx={765} cy={185} rx={70} ry={55} fill="#e5e7eb" />
          <path d="M 760 150 Q 805 160 815 185 L 760 185 Z" fill="#1e293b" />
          <rect x={50} y={205} width={760} height={12} fill="#2563eb" />
          {Array.from({ length: 13 }, (_, n) => (
            <rect key={n} x={150 + n * 44} y={158} width={22} height={26} rx={9} fill="#334155" />
          ))}
          <text x={300} y={233} fontFamily="Inter" fontWeight={900} fontSize={22} fill="white" letterSpacing={6}>AIRLINE</text>
          {/* near wing and engine */}
          <path d="M 380 215 L 560 310 L 630 310 L 520 215 Z" fill="#cbd5e1" />
          <rect x={470} y={250} width={110} height={46} rx={23} fill="#64748b" />
          <ellipse cx={470} cy={273} rx={10} ry={20} fill={`rgba(251,146,60,${0.4 + 0.3 * Math.abs(Math.sin(t * 9))})`} />
        </svg>
      </div>

      {/* what flying costs (red, going out) */}
      {costs > 0 &&
        ["Fuel", "Crew", "Planes"].map((c, n) => (
          <div key={c} style={{ position: "absolute", left: 180 + n * 200, top: 40, transform: `translateY(${-((t * 30 + n * 20) % 40)}px) scale(${pop(t, hit(seg, firstIdx("costs")) - 0.1 + n * 0.12)})`, opacity: cur.costs ? 1 : 0 }}>
            <Pill color={C.red} style={{ fontSize: 34, background: "#2a0e0e" }}>− {c}</Pill>
          </div>
        ))}

      {/* cash streaming from the card up into the plane */}
      <svg width={1080} height={900} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {flow > 0 &&
          Array.from({ length: 14 }, (_, n) => {
            const p = (t * 0.55 + n / 14) % 1;
            const x = lerp(260, 560, p) + Math.sin(p * Math.PI * 2 + n) * 18;
            const y = lerp(560, 330 + bob, p) - Math.sin(p * Math.PI) * 80;
            return (
              <g key={n} transform={`translate(${x} ${y}) rotate(${(n * 37 + t * 60) % 360})`} opacity={Math.sin(p * Math.PI) * flow}>
                <rect x={-22} y={-12} width={44} height={24} rx={4} fill="#16a34a" stroke="#bbf7d0" strokeWidth={2} />
                <text x={0} y={7} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={16} fill="#dcfce7">$</text>
              </g>
            );
          })}
        {/* miles printed by the airline, raining onto the card */}
        {printing > 0 &&
          Array.from({ length: 12 }, (_, n) => {
            const p = (t * 0.7 + n / 12) % 1;
            const x = lerp(520, 250, p) + Math.sin(n * 2.1) * 90;
            const y = lerp(250 + bob, 600, p);
            return (
              <g key={n} transform={`translate(${x} ${y})`} opacity={Math.sin(p * Math.PI) * printing}>
                <circle r={20} fill="#fbbf24" stroke="#b45309" strokeWidth={3} />
                <text x={0} y={7} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={20} fill="#78350f">M</text>
              </g>
            );
          })}
      </svg>

      {/* your rewards card */}
      <div style={{ position: "absolute", left: 60, top: 520, transform: `translate(${shake(t, lastHit, cur.miles !== prev.miles ? 8 : 0)}px, ${float(t, 0.7, 1)}px) rotate(${-6 + Math.sin(t * 0.8) * 2}deg)` }}>
        <div style={{ width: 390, height: 245, borderRadius: 26, background: "linear-gradient(135deg,#fde68a,#d97706 60%,#92400e)", boxShadow: "0 30px 70px rgba(0,0,0,0.6)", padding: "26px 30px", boxSizing: "border-box", fontFamily: FONT, color: "#1c1406", position: "relative" }}>
          <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: 4 }}>REWARDS CARD</div>
          <div style={{ width: 62, height: 46, borderRadius: 10, background: "linear-gradient(135deg,#fef3c7,#ca8a04)", marginTop: 26 }} />
          <div style={{ position: "absolute", left: 30, bottom: 24, fontSize: 30, fontWeight: 800, letterSpacing: 4 }}>•••• 4821</div>
        </div>
      </div>
      {(cur.miles ?? 0) > 0 && (
        <div style={{ position: "absolute", left: 80, top: 800, transform: `scale(${pop(t, hit(seg, firstIdx("miles")) - 0.1)})`, transformOrigin: "left" }}>
          <Pill color={C.yellow} style={{ fontSize: 40, background: "#2a2106" }}>+{Math.round(miles).toLocaleString("en-US")} miles</Pill>
        </div>
      )}

      {/* what the card bank pays the airline */}
      {(cur.bank ?? 0) > 0 && compare < 1 && (
        <div style={{ position: "absolute", left: 590, top: 480, opacity: 1 - compare, transform: `scale(${pop(t, hit(seg, firstIdx("bank")) - 0.1)})`, transformOrigin: "top left" }}>
          <Card style={{ width: 450, padding: "24px 30px", border: `3px solid ${C.green}88`, boxShadow: "0 0 60px rgba(34,197,94,0.25)" }}>
            <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: C.green }}>PAID TO THE AIRLINE BY ITS CARD BANK</div>
            <div style={{ fontSize: 110, fontWeight: 900, fontVariantNumeric: "tabular-nums", lineHeight: 1.05 }}>{fmtB(bank)}</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: C.dim }}>{cur.bankLabel ?? ""}</div>
          </Card>
        </div>
      )}

      {/* miles program vs the whole airline */}
      {compare > 0 && (
        <div style={{ position: "absolute", left: 600, top: 420, width: 440, height: 460, opacity: compare, fontFamily: FONT }}>
          {[
            { v: appraisal, max: 31.5e9, label: "Its miles program", sub: "2020 appraisal", color: "#fbbf24" },
            { v: market, max: 31.5e9, label: "The whole airline", sub: "stock market value", color: "#8b8b96" },
          ].map((b, n) => (
            <div key={n} style={{ position: "absolute", left: n * 225, bottom: 90, width: 200, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ fontSize: 46, fontWeight: 900, color: b.color, opacity: b.v > 1e8 ? 1 : 0 }}>{n === 1 && cur.market ? "<" : ""}{fmtB(b.v)}</div>
              <div style={{ width: 150, height: Math.max(6, (b.v / b.max) * 270), borderRadius: "16px 16px 4px 4px", background: `linear-gradient(180deg, ${b.color}, ${b.color}88)`, boxShadow: n === 0 ? "0 0 50px rgba(251,191,36,0.4)" : "none" }} />
              <div style={{ position: "absolute", top: "100%", marginTop: 12, textAlign: "center", width: 220 }}>
                <div style={{ fontSize: 28, fontWeight: 900, color: C.text }}>{b.label}</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: C.dim }}>{b.sub}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* the card pitch on board */}
      {pitch > 0 && cur.pitch && (
        <div style={{ position: "absolute", left: 420, top: 10, transform: `translateY(${bob}px) scale(${pitch})`, transformOrigin: "bottom center" }}>
          <div style={{ width: 480, padding: "18px 26px", borderRadius: 26, background: "white", color: "#111", fontFamily: FONT, fontSize: 34, fontWeight: 900, textAlign: "center", boxShadow: "0 20px 40px rgba(0,0,0,0.5)" }}>{cur.pitch}</div>
        </div>
      )}

      {/* source pill */}
      {cur.pill && (
        <div style={{ position: "absolute", left: 60, top: 20, transform: `scale(${pop(t, hit(seg, seg.stepProps.findIndex((s) => s.pill === cur.pill)) - 0.1)})`, transformOrigin: "left" }}>
          <Pill color={C.yellow} style={{ fontSize: 30, background: "#2a2106" }}>{cur.pill}</Pill>
        </div>
      )}
      <div style={{ position: "absolute", left: 30, bottom: 6, fontFamily: FONT, fontSize: 22, fontWeight: 600, color: "#5c6380" }}>Illustration</div>
    </div>
  );
};
