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

  // layout (box coords; the frame shows y 0..1370 at zoom 1): shelves + bank on top, register in the middle,
  // the two shoppers below. The study card and the gas sign take over the register's spot when they appear.
  const cover = Math.max(fed > 0 && cur.fed ? fed : 0, gas > 0 && cur.gas ? gas : 0);
  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT }}>
      {/* store shelves behind */}
      {[0, 1].map((r) => (
        <div key={r} style={{ position: "absolute", left: 30, right: 30, top: 90 + r * 120, height: 10, borderRadius: 5, background: "#262636" }}>
          {Array.from({ length: 12 }, (_, n) => (
            <div key={n} style={{ position: "absolute", left: 20 + n * 82, bottom: 10, width: 46, height: 50 + ((n * 7 + r * 5) % 4) * 10, borderRadius: 8, background: ["#7c3aed", "#0ea5e9", "#f97316", "#22c55e"][(n + r) % 4], opacity: 0.28 }} />
          ))}
        </div>
      ))}

      {/* the card bank */}
      <div style={{ position: "absolute", left: 770, top: 0, transform: `translateY(${float(t, 0.5, 2)}px)` }}>
        <Card style={{ width: 270, padding: "18px 20px", textAlign: "center", border: `3px solid ${C.blue}88` }}>
          <svg width={100} height={78} viewBox="0 0 90 70"><polygon points="45,4 86,26 4,26" fill="#93c5fd" />{[14, 34, 54, 74].map((x) => <rect key={x} x={x - 4} y={30} width={8} height={28} fill="#93c5fd" />)}<rect x={4} y={60} width={82} height={8} fill="#93c5fd" /></svg>
          <div style={{ fontSize: 32, fontWeight: 900, marginTop: 6 }}>CARD BANK</div>
        </Card>
      </div>

      {/* register with the total */}
      <div style={{ position: "absolute", left: 150, top: 300, opacity: 1 - 0.75 * cover, transform: `translateX(${shake(t, hit(seg, firstIdx("markup")), markup > 0 && i === firstIdx("markup") ? 12 : 0)}px)` }}>
        <div style={{ width: 780, height: 260, borderRadius: 30, background: "linear-gradient(180deg,#2a2a35,#1a1a22)", border: `3px solid ${C.line}`, boxShadow: "0 30px 70px rgba(0,0,0,0.6)", padding: "26px 40px", boxSizing: "border-box", position: "relative", textAlign: "center" }}>
          <div style={{ fontSize: 32, fontWeight: 900, letterSpacing: 4, color: C.dim }}>GROCERIES · TOTAL</div>
          <div style={{ fontSize: 156, fontWeight: 900, lineHeight: 1.1, color: priceUp ? C.red : C.text, fontVariantNumeric: "tabular-nums" }}>{money(price)}</div>
          <div style={{ position: "absolute", right: 28, top: 28, width: 24, height: 24, borderRadius: 12, background: Math.floor(t * 3) % 2 ? C.green : "#14532d", boxShadow: Math.floor(t * 3) % 2 ? "0 0 20px #22c55e" : "none" }} />
        </div>
        {/* conveyor belt with groceries rolling toward the register */}
        <div style={{ position: "relative", width: 900, height: 46, marginLeft: -60, marginTop: 80, borderRadius: 12, background: "repeating-linear-gradient(90deg,#3a3a48 0 30px,#30303c 30px 60px)", backgroundPosition: `${(t * 120) % 60}px 0`, overflow: "hidden" }} />
        <div style={{ position: "absolute", left: -60, top: 340, width: 900, height: 80, overflow: "hidden" }}>
          {Array.from({ length: 6 }, (_, n) => {
            const x = ((t * 120 + n * 160) % 960) - 60;
            const colors = ["#f97316", "#22c55e", "#eab308", "#ef4444", "#0ea5e9", "#a855f7"];
            return <div key={n} style={{ position: "absolute", left: x, bottom: 0, width: 60 + (n % 2) * 18, height: 44 + (n % 3) * 12, borderRadius: 12, background: colors[n], boxShadow: "0 10px 20px rgba(0,0,0,0.5)" }} />;
          })}
        </div>
      </div>
      {markup > 0 && cover < 0.5 && <Stamp text="+2% ON EVERY PRICE" k={markup} color={C.red} style={{ left: 150, top: 200, fontSize: 42 }} />}

      {/* streams: fees to the bank, rewards to you, cash payer's share to you */}
      <svg width={1080} height={1370} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {fee > 0 && stream(9, 880, 330, 905, 200, "#60a5fa", "%", 0.6, 120, fee)}
        {rewardFlow > 0 && stream(9, 1000, 200, 790, 820, "#fbbf24", "$", 0.45, -120, rewardFlow)}
        {cashflow > 0 && stream(10, 340, 900, 700, 900, "#4ade80", "$", 0.55, 120, cashflow)}
      </svg>

      {/* the cash payer behind you, and you */}
      {[
        { x: 70, label: "Behind you", sub: "pays cash", color: "#4ade80", ph: 0, show: (cur.price ?? 0) > 0 },
        { x: 590, label: "You", sub: "pay by card", color: C.blue, ph: 1.5, show: true },
      ].map((p) => (
        <div key={p.label} style={{ position: "absolute", left: p.x, top: 760, width: 420, textAlign: "center", color: C.text, transform: `translateY(${float(t, 0.6, p.ph)}px) scale(${p.show ? 1 : 0})` }}>
          <div style={{ display: "inline-block", transform: "scale(2)", transformOrigin: "top center", height: 280 }}><Person color={p.color} /></div>
          <div style={{ fontSize: 60, fontWeight: 900 }}>{p.label}</div>
          <div style={{ fontSize: 36, fontWeight: 700, color: C.dim }}>{p.sub}</div>
        </div>
      ))}
      {(cur.rewards ?? 0) > 0 && (
        <div style={{ position: "absolute", left: 590, width: 420, top: 1190, display: "flex", justifyContent: "center", transform: `scale(${pop(t, hit(seg, firstIdx("rewards")) - 0.1)})` }}>
          <Pill color={C.yellow} style={{ fontSize: 44, background: "#2a2106" }}>+{money(rewards)} back</Pill>
        </div>
      )}
      {cashflow > 0 && (
        <div style={{ position: "absolute", left: 70, width: 420, top: 1190, display: "flex", justifyContent: "center", opacity: cashflow }}>
          <Pill color={C.dim} style={{ fontSize: 40 }}>no rewards</Pill>
        </div>
      )}

      {/* the Boston Fed numbers, over the register */}
      {fed > 0 && cur.fed && (
        <div style={{ position: "absolute", left: 110, top: 260, transform: `scale(${fed})`, transformOrigin: "center" }}>
          <Card style={{ width: 860, padding: "30px 40px", boxSizing: "border-box", border: `3px solid ${C.yellow}99`, background: "#16161c" }}>
            <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: 4, color: C.yellow }}>BOSTON FED STUDY · 2010</div>
            <div style={{ display: "flex", gap: 40, marginTop: 14 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 32, fontWeight: 700, color: C.dim, lineHeight: 1.2 }}>Each cash household pays card users</div>
                <div style={{ fontSize: 110, fontWeight: 900, color: C.red }}>$149<span style={{ fontSize: 40 }}>/yr</span></div>
              </div>
              <div style={{ flex: 1, transform: `scale(${(cur.rich ?? false) ? pop(t, hit(seg, firstIdx("rich")) - 0.1) : 0})`, transformOrigin: "left" }}>
                <div style={{ fontSize: 32, fontWeight: 700, color: C.dim, lineHeight: 1.2 }}>Richest card households gain</div>
                <div style={{ fontSize: 110, fontWeight: 900, color: C.green }}>$750<span style={{ fontSize: 40 }}>/yr</span></div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* gas station sign, over the register */}
      {gas > 0 && cur.gas && (
        <div style={{ position: "absolute", left: 240, top: 230, transform: `scale(${gas}) translateY(${float(t, 0.4)}px)` }}>
          <div style={{ width: 600, padding: "28px 40px", boxSizing: "border-box", borderRadius: 26, background: "#111827", border: "7px solid #e5e7eb", boxShadow: "0 30px 70px rgba(0,0,0,0.7)" }}>
            <div style={{ fontSize: 34, fontWeight: 900, letterSpacing: 5, color: "#e5e7eb", textAlign: "center" }}>REGULAR</div>
            {[["CASH", "3.29", C.green], ["CREDIT", "3.39", C.red]].map(([l, v, c]) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 8 }}>
                <span style={{ fontSize: 46, fontWeight: 900, color: "#e5e7eb" }}>{l}</span>
                <span style={{ fontSize: 100, fontWeight: 900, color: c, fontFamily: "Consolas, monospace" }}>{v}<sup style={{ fontSize: 40 }}>9</sup></span>
              </div>
            ))}
          </div>
          {surcharge > 0 && cur.surcharge && (
            <div style={{ marginTop: 20, textAlign: "center", transform: `scale(${surcharge})` }}>
              <Pill color={C.red} style={{ fontSize: 44, background: "#2a0e0e" }}>Card surcharge: 3%</Pill>
            </div>
          )}
        </div>
      )}
      <div style={{ position: "absolute", left: 60, top: 1330, fontSize: 22, fontWeight: 600, color: "#5c6380" }}>Illustration · prices illustrative</div>
    </div>
  );
};
