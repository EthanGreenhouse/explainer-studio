import React from "react";
import { C, Card, FONT, Pill, ease, lerp, pop } from "../ui";
import { Person, Stamp, beatState, float, hit, shake, type VisualProps } from "../visuals";

// Checkout world: a store register with you (paying by card) and the person behind you (paying cash). Fees stream
// from the register to the card bank, rewards stream from the bank to you, and later part of the cash payer's money
// streams to you too. Beat state (carried forward): price, fee, rewards, markup, cashflow, fed, gas, surcharge.

const money = (v: number) => `$${v.toFixed(2)}`;

export const CheckoutWorld: React.FC<VisualProps> = ({ seg, t }) => {
  const { i, cur, prev } = beatState(seg, t);
  const k = ease(t, hit(seg, i) - 0.1, 0.8);
  const num = (key: string) => lerp(prev[key] ?? 0, cur[key] ?? 0, k);
  const firstIdx = (key: string) => seg.stepProps.findIndex((s) => s[key] !== undefined && s[key] !== false);
  const on = (key: string) => {
    const n = firstIdx(key);
    return n >= 0 && i >= n && cur[key] ? ease(t, hit(seg, n) - 0.15, 0.5) : 0;
  };
  const price = num("price");
  const rewards = num("rewards");
  const fee = on("fee");
  const markup = on("markup");
  const cashflow = on("cashflow");
  const fed = on("fed");
  const gas = on("gas");
  const surcharge = on("surcharge");
  const rewardFlow = (cur.rewards ?? 0) > 0 ? ease(t, hit(seg, firstIdx("rewards")) - 0.15, 0.5) : 0;
  const priceUp = (cur.price ?? 0) > (seg.stepProps[firstIdx("price")]?.price ?? 0) + 0.01;
  const stream = (n: number, sx: number, sy: number, ex: number, ey: number, color: string, label: string, speed: number, amp: number, alpha: number) =>
    Array.from({ length: n }, (_, j) => {
      const p = (t * speed + j / n) % 1;
      const x = lerp(sx, ex, p);
      const y = lerp(sy, ey, p) - Math.sin(p * Math.PI) * amp;
      return (
        <g key={`${label}${j}`} transform={`translate(${x} ${y})`} opacity={Math.sin(p * Math.PI) * alpha}>
          <circle r={15} fill={color} stroke="#0d0d10" strokeWidth={3} />
          <text x={0} y={6} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={16} fill="#0d0d10">{label}</text>
        </g>
      );
    });

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {/* store shelves behind */}
      {[0, 1, 2].map((r) => (
        <div key={r} style={{ position: "absolute", left: 30, right: 30, top: 40 + r * 110, height: 10, borderRadius: 5, background: "#262636" }}>
          {Array.from({ length: 12 }, (_, n) => (
            <div key={n} style={{ position: "absolute", left: 20 + n * 82, bottom: 10, width: 46, height: 50 + ((n * 7 + r * 5) % 4) * 10, borderRadius: 8, background: ["#7c3aed", "#0ea5e9", "#f97316", "#22c55e"][(n + r) % 4], opacity: 0.28 }} />
          ))}
        </div>
      ))}

      {/* the card bank */}
      <div style={{ position: "absolute", left: 790, top: 40, transform: `translateY(${float(t, 0.5, 2)}px)` }}>
        <Card style={{ width: 240, padding: "18px 20px", textAlign: "center", border: `3px solid ${C.blue}88` }}>
          <svg width={90} height={70} viewBox="0 0 90 70"><polygon points="45,4 86,26 4,26" fill="#93c5fd" />{[14, 34, 54, 74].map((x) => <rect key={x} x={x - 4} y={30} width={8} height={28} fill="#93c5fd" />)}<rect x={4} y={60} width={82} height={8} fill="#93c5fd" /></svg>
          <div style={{ fontSize: 28, fontWeight: 900, marginTop: 6 }}>CARD BANK</div>
        </Card>
      </div>

      {/* register with the total */}
      <div style={{ position: "absolute", left: 300, top: 250, transform: `translateX(${shake(t, hit(seg, firstIdx("markup")), markup > 0 && i === firstIdx("markup") ? 10 : 0)}px)` }}>
        <div style={{ width: 480, height: 230, borderRadius: 26, background: "linear-gradient(180deg,#2a2a35,#1a1a22)", border: `3px solid ${C.line}`, boxShadow: "0 30px 70px rgba(0,0,0,0.6)", padding: "24px 32px", boxSizing: "border-box", fontFamily: FONT, position: "relative" }}>
          <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: 3, color: C.dim }}>GROCERIES · TOTAL</div>
          <div style={{ fontSize: 118, fontWeight: 900, color: priceUp ? C.red : C.text, fontVariantNumeric: "tabular-nums" }}>{money(price)}</div>
          <div style={{ position: "absolute", right: 26, top: 26, width: 22, height: 22, borderRadius: 11, background: Math.floor(t * 3) % 2 ? C.green : "#14532d", boxShadow: Math.floor(t * 3) % 2 ? "0 0 20px #22c55e" : "none" }} />
        </div>
        {/* conveyor belt with groceries rolling toward the register */}
        <div style={{ position: "relative", width: 700, height: 44, marginLeft: -110, marginTop: 70, borderRadius: 12, background: "repeating-linear-gradient(90deg,#3a3a48 0 30px,#30303c 30px 60px)", backgroundPosition: `${(t * 120) % 60}px 0`, overflow: "visible" }}>
          {Array.from({ length: 5 }, (_, n) => {
            const x = ((t * 120 + n * 150) % 750) - 60;
            const colors = ["#f97316", "#22c55e", "#eab308", "#ef4444", "#0ea5e9"];
            return <div key={n} style={{ position: "absolute", left: x, bottom: 34, width: 52 + (n % 2) * 16, height: 38 + (n % 3) * 10, borderRadius: 10, background: colors[n], boxShadow: "0 10px 20px rgba(0,0,0,0.5)" }} />;
          })}
        </div>
        {markup > 0 && <Stamp text="+2% ON EVERY PRICE" k={markup} color={C.red} style={{ left: 20, top: -110, fontSize: 46 }} />}
      </div>

      {/* streams: fees to the bank, rewards to you, cash payer's share to you */}
      <svg width={1080} height={900} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {fee > 0 && stream(9, 700, 270, 900, 170, "#60a5fa", "%", 0.6, 70, fee)}
        {rewardFlow > 0 && stream(9, 900, 200, 500, 660, "#fbbf24", "$", 0.5, 140, rewardFlow)}
        {cashflow > 0 && stream(10, 200, 680, 450, 680, "#4ade80", "$", 0.55, 110, cashflow)}
      </svg>

      {/* the cash payer behind you, and you */}
      {[
        { x: 30, label: "Behind you", sub: "pays cash", color: "#4ade80", ph: 0, show: (cur.price ?? 0) > 0 },
        { x: 360, label: "You", sub: "pay by card", color: C.blue, ph: 1.5, show: true },
      ].map((p) => (
        <div key={p.label} style={{ position: "absolute", left: p.x, top: 590, width: 280, textAlign: "center", fontFamily: FONT, transform: `translateY(${float(t, 0.6, p.ph)}px) scale(${p.show ? 1 : 0})` }}>
          <div style={{ display: "inline-block", transform: "scale(1.6)", transformOrigin: "top center", height: 224 }}><Person color={p.color} /></div>
          <div style={{ fontSize: 48, fontWeight: 900 }}>{p.label}</div>
          <div style={{ fontSize: 30, fontWeight: 700, color: C.dim }}>{p.sub}</div>
        </div>
      ))}
      {(cur.rewards ?? 0) > 0 && (
        <div style={{ position: "absolute", left: 400, top: 900, transform: `scale(${pop(t, hit(seg, firstIdx("rewards")) - 0.1)})` }}>
          <Pill color={C.yellow} style={{ fontSize: 36, background: "#2a2106" }}>+{money(rewards)} back</Pill>
        </div>
      )}
      {cashflow > 0 && (
        <div style={{ position: "absolute", left: 70, top: 900, opacity: cashflow }}>
          <Pill color={C.dim} style={{ fontSize: 30 }}>no rewards</Pill>
        </div>
      )}

      {/* the Boston Fed numbers */}
      {fed > 0 && cur.fed && (
        <div style={{ position: "absolute", left: 680, top: 560, transform: `scale(${fed})`, transformOrigin: "top right" }}>
          <Card style={{ width: 390, padding: "22px 26px", border: `3px solid ${C.yellow}99` }}>
            <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 3, color: C.yellow }}>BOSTON FED, 2010 STUDY</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: C.dim, marginTop: 10 }}>Each cash household pays card users</div>
            <div style={{ fontSize: 76, fontWeight: 900, color: C.red }}>$149<span style={{ fontSize: 30 }}>/yr</span></div>
            {(cur.rich ?? false) && (
              <div style={{ transform: `scale(${pop(t, hit(seg, firstIdx("rich")) - 0.1)})`, transformOrigin: "left" }}>
                <div style={{ fontSize: 26, fontWeight: 700, color: C.dim }}>Richest households gain</div>
                <div style={{ fontSize: 64, fontWeight: 900, color: C.green }}>$750<span style={{ fontSize: 28 }}>/yr</span></div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* gas station sign */}
      {gas > 0 && cur.gas && (
        <div style={{ position: "absolute", left: 330, top: 30, transform: `scale(${gas}) translateY(${float(t, 0.4)}px)` }}>
          <div style={{ width: 420, padding: "24px 30px", borderRadius: 22, background: "#111827", border: "6px solid #e5e7eb", fontFamily: FONT, boxShadow: "0 30px 70px rgba(0,0,0,0.7)" }}>
            <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: 4, color: "#e5e7eb", textAlign: "center" }}>REGULAR</div>
            {[["CASH", "3.29", C.green], ["CREDIT", "3.39", C.red]].map(([l, v, c]) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 8 }}>
                <span style={{ fontSize: 34, fontWeight: 900, color: "#e5e7eb" }}>{l}</span>
                <span style={{ fontSize: 72, fontWeight: 900, color: c, fontFamily: "Consolas, monospace" }}>{v}<sup style={{ fontSize: 30 }}>9</sup></span>
              </div>
            ))}
          </div>
          {surcharge > 0 && cur.surcharge && (
            <div style={{ marginTop: 16, textAlign: "center", transform: `scale(${surcharge})` }}>
              <Pill color={C.red} style={{ fontSize: 34, background: "#2a0e0e" }}>Card surcharge: 3%</Pill>
            </div>
          )}
        </div>
      )}
      <div style={{ position: "absolute", left: 30, bottom: 6, fontFamily: FONT, fontSize: 22, fontWeight: 600, color: "#5c6380" }}>Illustration · prices illustrative</div>
    </div>
  );
};
