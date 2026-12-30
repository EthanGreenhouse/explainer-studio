import React from "react";
import { C, Card, FONT, Pill, ease, lerp, pop } from "../ui";
import { Phone, beatState, float, hit, type VisualProps } from "../visuals";

// Fake traffic jam: a city grid where every car is a phone dot. Beats carry state forward:
// red (the empty street shows red), wagon (99 phones in a handcart), phone (the map app), you (your car),
// send (your phone reports location + speed), anon (every phone reports), reroute, crash, pill.
const XS = [110, 320, 540, 760, 970];
const YS = [150, 330, 600, 780];
const TY = 465; // the empty street
const SERVER: [number, number] = [540, 40];

type Car = { h: boolean; road: number; dir: number; speed: number; off: number };
const CARS: Car[] = Array.from({ length: 70 }, (_, n) => {
  const r = Math.sin(n * 12.9898) * 43758.5453;
  const f = r - Math.floor(r);
  const h = n % 2 === 0;
  return { h, road: n % (h ? YS.length : XS.length), dir: n % 3 === 0 ? -1 : 1, speed: 70 + f * 80, off: f * 1000 };
});
function carPos(c: Car, t: number): [number, number] {
  const len = c.h ? 900 : 680;
  const s = (((c.off + c.dir * t * c.speed) % len) + len) % len;
  return c.h ? [80 + s, YS[c.road]] : [XS[c.road], 120 + s];
}

const MiniMap: React.FC<{ red: number; t: number }> = ({ red, t }) => (
  <svg width={340} height={360} viewBox="0 0 1080 900">
    <rect width={1080} height={900} fill="#1d2433" />
    {YS.map((y) => <line key={y} x1={60} y1={y} x2={1020} y2={y} stroke="#22c55e" strokeWidth={26} strokeLinecap="round" />)}
    {XS.map((x) => <line key={x} x1={x} y1={100} x2={x} y2={830} stroke="#22c55e" strokeWidth={26} strokeLinecap="round" />)}
    <line x1={60} y1={TY} x2={1020} y2={TY} stroke="#4b5563" strokeWidth={26} />
    <line x1={60} y1={TY} x2={lerp(60, 1020, red)} y2={TY} stroke="#ef4444" strokeWidth={30} strokeLinecap="round" opacity={0.75 + 0.25 * Math.sin(t * 6)} />
  </svg>
);

export const TrafficWorld: React.FC<VisualProps> = ({ seg, t }) => {
  const { i, cur } = beatState(seg, t);
  const first = (key: string) => seg.stepProps.findIndex((s) => s[key] !== undefined && s[key] !== false);
  const on = (key: string) => first(key) >= 0 && i >= first(key) && cur[key] !== false;
  const k = (key: string, dur = 0.5) => (on(key) ? ease(t, hit(seg, first(key)) - 0.1, dur) : 0);

  const red = k("red", 0.9);
  const wagonT = on("wagon") ? t - (hit(seg, first("wagon")) - 0.2) : -1;
  const wagonX = wagonT >= 0 ? lerp(140, 930, Math.min(1, wagonT / 16)) : -999;
  const phone = on("phone") ? pop(t, hit(seg, first("phone")) - 0.15) : 0;
  const you = k("you");
  const send = on("send");
  const anon = k("anon");
  const reroute = k("reroute", 0.8);
  const crash = k("crash", 0.6);
  const pills: { text: string; at: number }[] = [];
  seg.stepProps.forEach((s, n) => s.pill !== undefined && pills.push({ text: s.pill, at: hit(seg, n) - 0.1 }));
  const pill = pills.filter((p) => t >= p.at).pop();
  const youY = 230 + Math.sin(t * 0.8) * 30;
  const routeA = `M 320 ${youY} L 320 ${TY} L 900 ${TY}`;
  const routeB = `M 320 ${youY} L 320 600 L 900 600 L 900 ${TY}`;

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg width={1080} height={900} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <rect x={40} y={90} width={1000} height={770} rx={36} fill="#151c2b" />
        {/* city blocks */}
        {XS.slice(0, -1).map((x, a) =>
          [100, ...YS].slice(0, -1).map((y, b) => {
            const y2 = [100, ...YS][b + 1];
            return <rect key={`${a}-${b}`} x={x + 24} y={y + 24} width={XS[a + 1] - x - 48} height={y2 - y - 48} rx={14} fill="#1c2638" />;
          }),
        )}
        {/* streets: green where phones move fast */}
        {YS.map((y) => <line key={y} x1={70} y1={y} x2={1010} y2={y} stroke="#14532d" strokeWidth={30} strokeLinecap="round" />)}
        {XS.map((x) => <line key={x} x1={x} y1={110} x2={x} y2={840} stroke="#14532d" strokeWidth={30} strokeLinecap="round" />)}
        {YS.map((y) => <line key={`g${y}`} x1={70} y1={y} x2={1010} y2={y} stroke="#22c55e" strokeWidth={6} strokeDasharray="20 16" strokeDashoffset={-t * 60} opacity={0.6} />)}
        {XS.map((x) => <line key={`g${x}`} x1={x} y1={110} x2={x} y2={840} stroke="#22c55e" strokeWidth={6} strokeDasharray="20 16" strokeDashoffset={-t * 60} opacity={0.6} />)}
        {/* the empty street */}
        <line x1={70} y1={TY} x2={1010} y2={TY} stroke="#2a3245" strokeWidth={34} strokeLinecap="round" />
        {red > 0 && <line x1={70} y1={TY} x2={lerp(70, 1010, red)} y2={TY} stroke="#ef4444" strokeWidth={36} strokeLinecap="round" opacity={0.7 + 0.2 * Math.sin(t * 6)} />}
        {/* a crash: phones stopped on one block */}
        {crash > 0 && (
          <>
            <line x1={760} y1={160} x2={760} y2={320} stroke="#f97316" strokeWidth={36} strokeLinecap="round" opacity={crash * (0.75 + 0.2 * Math.sin(t * 7))} />
            {Array.from({ length: 9 }, (_, n) => <circle key={n} cx={760 + ((n % 2) * 2 - 1) * 7} cy={180 + n * 16} r={7} fill="#fed7aa" opacity={crash} />)}
            <polygon points="760,95 790,145 730,145" fill="#f97316" opacity={crash} />
            <text x={760} y={138} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={34} fill="#111" opacity={crash}>!</text>
          </>
        )}
        {/* data streaming to the map service */}
        {(send || anon > 0) &&
          CARS.slice(0, send && anon === 0 ? 0 : Math.round(anon * 24)).map((c, n) => {
            const [x, y] = carPos(c, t);
            const p = (t * 0.8 + n * 0.17) % 1;
            return <circle key={n} cx={lerp(x, SERVER[0], p)} cy={lerp(y, SERVER[1], p)} r={5} fill="#93c5fd" opacity={Math.sin(p * Math.PI) * 0.8} />;
          })}
        {/* cars = phones */}
        {CARS.map((c, n) => {
          const [x, y] = carPos(c, t);
          return <circle key={n} cx={x} cy={y} r={8} fill="#e0f2fe" stroke="#3b82f6" strokeWidth={3} />;
        })}
        {/* your car and route */}
        {you > 0 && (
          <>
            <path d={reroute > 0.5 ? routeB : routeA} fill="none" stroke={C.blue} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" opacity={0.85 * you} strokeDasharray="1600" strokeDashoffset={1600 * (1 - (reroute > 0 && reroute < 1 ? (reroute < 0.5 ? 1 - reroute * 2 : (reroute - 0.5) * 2) : 1))} />
            <circle cx={900} cy={TY} r={18} fill={C.blue} stroke="white" strokeWidth={5} opacity={you} />
            <circle cx={320} cy={youY} r={20 + Math.sin(t * 4) * 3} fill={C.blue} stroke="white" strokeWidth={6} opacity={you} />
            {send &&
              [0, 1, 2].map((n) => {
                const p = (t * 0.9 + n / 3) % 1;
                return <circle key={n} cx={lerp(320, SERVER[0], p)} cy={lerp(youY, SERVER[1], p)} r={9} fill="#60a5fa" opacity={Math.sin(p * Math.PI)} />;
              })}
          </>
        )}
        {/* the wagon with 99 phones */}
        {wagonX > -900 && (
          <g transform={`translate(${wagonX} ${TY})`}>
            <line x1={-70} y1={0} x2={-110} y2={-8} stroke="#9ca3af" strokeWidth={6} />
            <circle cx={-128} cy={-30} r={14} fill="#e5e7eb" />
            <line x1={-128} y1={-16} x2={-124} y2={20} stroke="#e5e7eb" strokeWidth={8} strokeLinecap="round" />
            <rect x={-70} y={-34} width={120} height={56} rx={8} fill="#b91c1c" stroke="#fecaca" strokeWidth={3} />
            {Array.from({ length: 99 }, (_, n) => (
              <rect key={n} x={-64 + (n % 11) * 10.4} y={-29 + Math.floor(n / 11) * 5.4} width={7} height={4} rx={1} fill="#e0f2fe" opacity={0.75 + 0.25 * Math.sin(t * 5 + n)} />
            ))}
            <circle cx={-48} cy={28} r={9} fill="#374151" />
            <circle cx={30} cy={28} r={9} fill="#374151" />
          </g>
        )}
      </svg>
      {/* the map service */}
      {(send || anon > 0) && (
        <div style={{ position: "absolute", left: SERVER[0] - 130, top: SERVER[1] - 34, transform: `scale(${pop(t, hit(seg, first("send") >= 0 ? first("send") : first("anon")) - 0.1)})` }}>
          <Card style={{ width: 260, padding: "10px 0", textAlign: "center", fontSize: 26, fontWeight: 900, letterSpacing: 2, color: "#93c5fd", border: `2px solid ${C.blue}` }}>MAP SERVICE</Card>
        </div>
      )}
      {you > 0 && (
        <div style={{ position: "absolute", left: 350, top: youY - 30, transform: `scale(${you})`, transformOrigin: "left" }}>
          <Pill color={C.blue} style={{ fontSize: 28, background: "#0d1a33" }}>{send ? "YOU · 41 mph" : "YOU"}</Pill>
        </div>
      )}
      {reroute > 0.5 && (
        <div style={{ position: "absolute", left: 520, top: 620, transform: `scale(${pop(t, hit(seg, first("reroute")) + 0.3)})` }}>
          <Pill color={C.blue} style={{ fontSize: 30, background: "#0d1a33" }}>Faster route found</Pill>
        </div>
      )}
      {/* the map app */}
      {phone > 0 && (
        <div style={{ position: "absolute", left: 700, top: 80, transform: `scale(${phone})`, transformOrigin: "right top" }}>
          <div style={{ zoom: 0.62 }}>
            <Phone tilt={-8} t={t} ph={2}>
              <div style={{ position: "absolute", inset: 0, padding: "70px 18px 0" }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: C.dim, letterSpacing: 2, marginLeft: 12 }}>MAPS</div>
                <div style={{ marginTop: 14, borderRadius: 24, overflow: "hidden" }}>
                  <MiniMap red={red} t={t} />
                </div>
                <div style={{ marginTop: 22, padding: "16px 20px", borderRadius: 20, background: red > 0.5 ? "#3a1212" : "#13301f", fontSize: 32, fontWeight: 900, color: red > 0.5 ? C.red : C.green }}>
                  {red > 0.5 ? "Heavy traffic ahead" : "Traffic is light"}
                </div>
              </div>
            </Phone>
          </div>
        </div>
      )}
      {pill && pill.text && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 800, display: "flex", justifyContent: "center", transform: `scale(${pop(t, pill.at)}) translateY(${float(t, 0.3)}px)` }}>
          <Pill color="#fbbf24" style={{ fontSize: 34, background: "#2a2106" }}>{pill.text}</Pill>
        </div>
      )}
      <div style={{ position: "absolute", left: 50, bottom: 4, fontFamily: FONT, fontSize: 22, fontWeight: 600, color: "#5c6380" }}>Illustration</div>
    </div>
  );
};
