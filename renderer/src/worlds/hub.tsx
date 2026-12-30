import React from "react";
import { C, Card, FONT, Pill, ease, lerp, pop } from "../ui";
import { at, beatState, float, hit, type VisualProps } from "../visuals";

// Memphis hub: a night map of the US. Beats set `mode` (you, mesh, spokes, in, sort, out), `via` (your package's
// route through the hub), `clock` (minutes after 10 p.m.), `count` (packages), `track` (tracking card), `pill`.
type P = [number, number];
const MX = 40;
const MY = 60;
const proj = (lon: number, lat: number): P => [MX + ((lon + 125) / 58) * 1000, MY + ((49 - lat) / 24) * 600];
const HUB = proj(-90.05, 35.15);
const BOS = proj(-71.06, 42.36);
const WOR = proj(-71.8, 42.26);
const CITIES: P[] = [
  [-122.3, 47.6], [-122.7, 45.5], [-122.4, 37.8], [-118.2, 34], [-115.1, 36.2], [-112, 33.4], [-111.9, 40.8],
  [-105, 39.7], [-106.6, 35.1], [-96.8, 32.8], [-95.4, 29.8], [-98.5, 29.4], [-97.5, 35.5], [-94.6, 39.1],
  [-96, 41.3], [-93.3, 45], [-87.6, 41.9], [-90.2, 38.6], [-90.1, 30], [-86.8, 36.2], [-84.4, 33.7], [-81.4, 28.5],
  [-80.2, 25.8], [-80.8, 35.2], [-77, 38.9], [-74, 40.7], [-71.06, 42.36], [-83, 42.3], [-80, 40.4], [-86.2, 39.8],
].map(([lon, lat]) => proj(lon, lat));
const OUTLINE: P[] = [
  [40, 0], [30, 120], [40, 250], [70, 330], [120, 400], [160, 420], [230, 425], [319, 430], [400, 470], [474, 575],
  [500, 560], [530, 490], [600, 500], [650, 490], [690, 475], [733, 527], [772, 590], [800, 520], [758, 425],
  [841, 305], [870, 245], [905, 200], [975, 150], [985, 90], [940, 40], [860, 110], [780, 125], [720, 95], [640, 60],
  [600, 0],
].map(([x, y]) => [x + MX, y + MY]);

function bez(a: P, b: P, k: number, lift: number): P {
  const c: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - lift];
  const u = 1 - k;
  return [u * u * a[0] + 2 * u * k * c[0] + k * k * b[0], u * u * a[1] + 2 * u * k * c[1] + k * k * b[1]];
}
const bezPath = (a: P, b: P, lift: number, upTo = 1) => {
  const pts = Array.from({ length: 25 }, (_, n) => bez(a, b, (n / 24) * upTo, lift));
  return pts.map((p, n) => `${n ? "L" : "M"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
};

const Plane: React.FC<{ a: P; b: P; k: number; lift: number; color?: string }> = ({ a, b, k, lift, color = "#fde68a" }) => {
  const p = bez(a, b, Math.min(0.999, k), lift);
  const q = bez(a, b, Math.min(1, k + 0.01), lift);
  const ang = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
  return (
    <g transform={`translate(${p[0]} ${p[1]}) rotate(${ang})`}>
      <path d="M 15 0 L -11 -10 L -5 0 L -11 10 Z" fill={color} />
      <circle cx={-14} cy={0} r={4} fill={color} opacity={0.4} />
    </g>
  );
};

const clockText = (min: number) => {
  const total = 22 * 60 + Math.round(min);
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 && h < 24 && h !== 0 ? "PM" : "AM"}`;
};

export const HubWorld: React.FC<VisualProps> = ({ seg, t }) => {
  const { i, cur, prev } = beatState(seg, t);
  const mode: string = cur.mode ?? "you";
  const first = (key: string) => seg.stepProps.findIndex((s) => s[key] !== undefined);
  const firstMode = (m: string) => seg.stepProps.findIndex((s) => s.mode === m);
  const reached = (m: string) => firstMode(m) >= 0 && i >= firstMode(m);

  const meshIn = reached("mesh") ? ease(t, hit(seg, firstMode("mesh")) - 0.2, 1.4) : 0;
  const meshOut = reached("spokes") ? ease(t, at(seg, firstMode("spokes")), 0.6) : 0;
  const mesh = meshIn * (1 - meshOut);
  const spokes = reached("spokes") ? ease(t, hit(seg, firstMode("spokes")) - 0.1, 1.0) : 0;
  const vi = first("via");
  const via = vi >= 0 && i >= vi ? ease(t, hit(seg, vi) - 0.1, 1.4) : 0;
  const clockK = ease(t, hit(seg, i) - 0.1, 1.6);
  const clock = lerp(prev.clock ?? 0, cur.clock ?? 0, clockK);
  const count = lerp(prev.count ?? 0, cur.count ?? 0, ease(t, hit(seg, i) - 0.1, 1.4));
  const showClock = first("clock") >= 0 && i >= first("clock");
  const inK = reached("in") ? ease(t, at(seg, firstMode("in")), 1) : 0;
  const outStart = firstMode("out") >= 0 ? hit(seg, firstMode("out")) - 0.2 : 999;
  const sortI = firstMode("sort");
  const sortK = sortI >= 0 && i >= sortI && mode === "sort" ? pop(t, hit(seg, sortI) - 0.15, 0.4) : sortI >= 0 && prev.mode === "sort" && mode !== "sort" ? 1 - ease(t, at(seg, i), 0.35) : 0;
  const ti = first("track");
  const track = ti >= 0 && i >= ti ? pop(t, hit(seg, ti) - 0.1) : 0;
  const pills: { text: string; at: number }[] = [];
  seg.stepProps.forEach((s, n) => s.pill !== undefined && pills.push({ text: s.pill, at: hit(seg, n) - 0.1 }));
  const pill = pills.filter((p) => t >= p.at).pop();
  // lower-panel phases (the map is wide, so the space under it carries the numbers)
  const meshI = firstMode("mesh"), spokesI = firstMode("spokes"), inI = firstMode("in");
  const phase = (from: number, to: number) => {
    if (from < 0 || i < from) return 0;
    const a = ease(t, hit(seg, from) - 0.15, 0.4);
    return to >= 0 && i >= to ? a * (1 - ease(t, at(seg, to), 0.3)) : a;
  };
  const compareK = phase(vi, meshI);
  const routesK = phase(meshI, inI);
  const routes = spokesI >= 0 && i >= spokesI ? lerp(435, 30, ease(t, hit(seg, spokesI) - 0.1, 0.9)) : lerp(0, 435, ease(t, hit(seg, meshI) - 0.1, 1.6));
  const full = spokesI >= 0 && i >= spokesI ? lerp(0.45, 0.96, ease(t, hit(seg, spokesI), 0.9)) : 0.45;
  const glow = 30 + 40 * inK * (1 - ease(t, outStart + 1.5, 1)) + Math.sin(t * 3) * 6;

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg width={1080} height={1370} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <pattern id="hubdots" width={18} height={18} patternUnits="userSpaceOnUse">
            <circle cx={9} cy={9} r={3.2} fill="#2f4a80" />
          </pattern>
          <radialGradient id="hubglow">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.9} />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity={0} />
          </radialGradient>
        </defs>
        {/* the country */}
        <polygon points={OUTLINE.map((p) => p.join(",")).join(" ")} fill="#101b33" stroke="#3b5b9a" strokeWidth={4} />
        <polygon points={OUTLINE.map((p) => p.join(",")).join(" ")} fill="url(#hubdots)" opacity={0.8} />
        {/* every city to every city */}
        {mesh > 0.01 &&
          CITIES.flatMap((a, n) =>
            CITIES.slice(n + 1).map((b, m) => {
              const k = Math.min(1, Math.max(0, mesh * 1.6 - ((n * 7 + m) % 30) / 50));
              return k > 0 ? <path key={`${n}-${m}`} d={bezPath(a, b, 30, k)} fill="none" stroke="#60a5fa" strokeWidth={2} opacity={0.35 * mesh} /> : null;
            }),
          )}
        {/* every city to the hub */}
        {spokes > 0.01 &&
          CITIES.map((a, n) => (
            <path key={n} d={bezPath(a, HUB, 40, Math.min(1, spokes * 1.4 - n / 60))} fill="none" stroke="#fbbf24" strokeWidth={3} strokeDasharray="10 10" strokeDashoffset={-t * 30} opacity={0.55} />
          ))}
        {/* cities */}
        {CITIES.map((c, n) => (
          <circle key={n} cx={c[0]} cy={c[1]} r={7 + Math.sin(t * 2 + n) * 1.5} fill="#93c5fd" />
        ))}
        {/* your package's route */}
        {via > 0 && (
          <>
            <path d={bezPath(BOS, HUB, 90, Math.min(1, via * 2))} fill="none" stroke={C.red} strokeWidth={7} strokeLinecap="round" />
            {via > 0.5 && <path d={bezPath(HUB, WOR, 70, (via - 0.5) * 2)} fill="none" stroke={C.red} strokeWidth={7} strokeLinecap="round" />}
          </>
        )}
        {/* the normal night: planes flying point to point before the hub story */}
        {inK < 1 &&
          Array.from({ length: 14 }, (_, n) => {
            const a = CITIES[(n * 7) % CITIES.length];
            const b = CITIES[(n * 11 + 5) % CITIES.length];
            const k = (t * 0.22 + n / 14) % 1;
            return <g key={`amb${n}`} opacity={(1 - inK) * Math.sin(k * Math.PI)}><Plane a={a} b={b} k={k} lift={50} color="#bfdbfe" /></g>;
          })}
        {/* planes coming in, then going out */}
        {inK > 0 &&
          CITIES.map((c, n) => {
            const arrive = ease(t, at(seg, firstMode("in")) + (n % 10) * 0.12, 1.6);
            const leave = ease(t, outStart + (n % 10) * 0.1, 1.6);
            if (leave > 0) return <Plane key={n} a={HUB} b={c} k={leave} lift={60} color="#86efac" />;
            if (arrive >= 1) {
              const a = t * 1.2 + (n / CITIES.length) * Math.PI * 2;
              const r = 46 + (n % 4) * 14;
              return <circle key={n} cx={HUB[0] + Math.cos(a) * r} cy={HUB[1] + Math.sin(a) * r * 0.6} r={5} fill="#fde68a" />;
            }
            return <Plane key={n} a={c} b={HUB} k={arrive} lift={60} />;
          })}
        {/* the hub */}
        <circle cx={HUB[0]} cy={HUB[1]} r={glow * 2.2} fill="url(#hubglow)" />
        <circle cx={HUB[0]} cy={HUB[1]} r={16} fill="#fbbf24" stroke="white" strokeWidth={5} />
        <text x={HUB[0]} y={HUB[1] + 52} textAnchor="middle" fontFamily="Inter" fontWeight={900} fontSize={30} fill="white">MEMPHIS</text>
        {/* you and your friend */}
        <circle cx={BOS[0]} cy={BOS[1]} r={13} fill={C.blue} stroke="white" strokeWidth={4} />
        <circle cx={WOR[0]} cy={WOR[1]} r={13} fill={C.green} stroke="white" strokeWidth={4} />
      </svg>
      {/* labels near Boston (HTML so they stay crisp) */}
      <div style={{ position: "absolute", left: BOS[0] - 30, top: BOS[1] - 92, transform: `translateY(${float(t, 0.4)}px)` }}>
        <Pill color={C.blue} style={{ fontSize: 26, background: "#0d1a33" }}>Boston</Pill>
      </div>
      <div style={{ position: "absolute", left: WOR[0] - 150, top: WOR[1] + 26, transform: `translateY(${float(t, 0.4, 2)}px)` }}>
        <Pill color={C.green} style={{ fontSize: 26, background: "#0d2a18" }}>Worcester · 40 mi</Pill>
      </div>
      {/* your package: the drive vs the flight */}
      {compareK > 0.01 && (
        <div style={{ position: "absolute", left: 90, top: 800, opacity: compareK, transform: `translateY(${(1 - compareK) * 40}px)` }}>
          <Card style={{ width: 900, padding: "28px 36px", boxSizing: "border-box" }}>
            <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: 4, color: C.dim }}>BOSTON → WORCESTER</div>
            {[
              { l: "By road", v: 40, c: C.green, k: 1 },
              { l: "Via Memphis, both legs", v: 2200, c: C.red, k: via },
            ].map((r) => (
              <div key={r.l} style={{ marginTop: 22 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 40, fontWeight: 900 }}>
                  <span>{r.l}</span>
                  <span style={{ color: r.c, fontVariantNumeric: "tabular-nums" }}>~{Math.round(r.v * r.k).toLocaleString("en-US")} mi</span>
                </div>
                <div style={{ marginTop: 10, height: 30, borderRadius: 15, background: "#23232c" }}>
                  <div style={{ height: 30, borderRadius: 15, width: `${Math.max(2, (r.v * r.k) / 22)}%`, background: r.c, boxShadow: `0 0 24px ${r.c}88` }} />
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}
      {/* routes needed, and how full the planes fly */}
      {routesK > 0.01 && (
        <div style={{ position: "absolute", left: 90, top: 790, opacity: routesK, transform: `translateY(${(1 - routesK) * 40}px)` }}>
          <Card style={{ width: 900, padding: "26px 36px", boxSizing: "border-box", display: "flex", gap: 40, alignItems: "center" }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: 4, color: C.dim }}>30 CITIES NEED</div>
              <div style={{ fontSize: 120, fontWeight: 900, lineHeight: 1.05, color: routes > 100 ? "#60a5fa" : "#fbbf24", fontVariantNumeric: "tabular-nums" }}>{Math.round(routes)}</div>
              <div style={{ fontSize: 36, fontWeight: 800, color: C.dim }}>routes</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: 4, color: C.dim }}>EACH PLANE</div>
              <svg width={380} height={150} viewBox="0 0 380 150" style={{ marginTop: 10 }}>
                <path d="M 20 75 Q 20 45 60 45 L 320 45 Q 370 45 370 75 Q 370 105 320 105 L 60 105 Q 20 105 20 75 Z" fill="#23232c" stroke="#4b4b58" strokeWidth={4} />
                {Array.from({ length: 12 }, (_, n) => (
                  <rect key={n} x={50 + n * 23} y={58} width={16} height={34} rx={4} fill={n / 12 < full ? (full > 0.8 ? C.green : "#fbbf24") : "#33333d"} />
                ))}
              </svg>
              <div style={{ fontSize: 40, fontWeight: 900, color: full > 0.8 ? C.green : "#fbbf24" }}>{full > 0.8 ? "flies full" : "half empty"}</div>
            </div>
          </Card>
        </div>
      )}
      {/* clock and package counter */}
      {showClock && (
        <div style={{ position: "absolute", left: 90, top: 700, transform: `scale(${pop(t, hit(seg, first("clock")) - 0.2)})`, transformOrigin: "left top" }}>
          <Card style={{ padding: "16px 30px", width: 440, boxSizing: "border-box", whiteSpace: "nowrap" }}>
            <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: 3, color: C.dim }}>MEMPHIS TIME</div>
            <div style={{ fontSize: 70, fontWeight: 900, fontVariantNumeric: "tabular-nums", color: "#fde68a" }}>{clockText(clock)}</div>
          </Card>
        </div>
      )}
      {(cur.count ?? 0) > 0 && (
        <div style={{ position: "absolute", right: 90, top: 700, transform: `scale(${pop(t, hit(seg, first("count")) - 0.2)})`, transformOrigin: "right top" }}>
          <Card style={{ padding: "16px 30px", width: 440, boxSizing: "border-box", textAlign: "right", whiteSpace: "nowrap" }}>
            <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: 3, color: C.dim }}>PACKAGES TONIGHT</div>
            <div style={{ fontSize: 70, fontWeight: 900, fontVariantNumeric: "tabular-nums" }}>{Math.round(count).toLocaleString("en-US")}</div>
          </Card>
        </div>
      )}
      {/* inside the hub: the night sort */}
      {sortK > 0.01 && (
        <div style={{ position: "absolute", left: 90, top: 900, transform: `scale(${sortK})`, opacity: Math.min(1, sortK * 2) }}>
          <Card style={{ width: 900, height: 420, position: "relative", overflow: "hidden", border: "3px solid #fbbf2488" }}>
            <div style={{ position: "absolute", left: 30, top: 22, fontSize: 30, fontWeight: 900, letterSpacing: 3, color: "#fbbf24" }}>INSIDE THE HUB · NIGHT SORT</div>
            <svg width={900} height={420} style={{ position: "absolute", inset: 0 }}>
              {[0, 1, 2, 3].map((b) => {
                const y = 100 + b * 70;
                return (
                  <g key={b}>
                    <rect x={-20} y={y} width={940} height={40} rx={8} fill="#2a2a33" transform={`rotate(${(b - 1.5) * 4} 450 ${y})`} />
                    <line x1={-20} y1={y + 20} x2={940} y2={y + 20} stroke="#44444f" strokeWidth={4} strokeDasharray="14 12" strokeDashoffset={-t * 140} transform={`rotate(${(b - 1.5) * 4} 450 ${y})`} />
                    {Array.from({ length: 7 }, (_, n) => {
                      const x = ((t * 200 + n * 150 + b * 47) % 1050) - 70;
                      return <rect key={n} x={x} y={y + 3} width={52} height={34} rx={4} fill={["#d6a76c", "#c08b52", "#e2b97f"][n % 3]} transform={`rotate(${(b - 1.5) * 4} 450 ${y})`} />;
                    })}
                  </g>
                );
              })}
              <rect x={440} y={80} width={16} height={340} fill="#ef4444" opacity={0.35 + 0.3 * Math.abs(Math.sin(t * 8))} />
            </svg>
            <div style={{ position: "absolute", right: 26, bottom: 22 }}>
              <Pill color="#fbbf24" style={{ fontSize: 38, background: "#2a2106" }}>84 miles of conveyor</Pill>
            </div>
          </Card>
        </div>
      )}
      {/* tracking card */}
      {track > 0 && (
        <div style={{ position: "absolute", left: 140, top: 890, transform: `scale(${track}) rotate(-1.5deg)`, transformOrigin: "left top" }}>
          <Card style={{ padding: "26px 36px", width: 800, boxSizing: "border-box" }}>
            <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: 4, color: C.dim }}>TRACKING</div>
            {[
              { p: "Boston, MA", s: "9:40 PM · Picked up", c: C.blue, k: 1 },
              { p: "Memphis, TN", s: "2:04 AM · In transit", c: "#fbbf24", k: pop(t, hit(seg, ti) + 0.3) },
              { p: "Worcester, MA", s: "Out for delivery", c: C.green, k: pop(t, hit(seg, ti) + 0.8) },
            ].map((r, n) => (
              <div key={r.p} style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 18, opacity: Math.min(1, r.k * 2), transform: `translateX(${(1 - Math.min(1, r.k)) * 30}px)` }}>
                <div style={{ width: 26, height: 26, borderRadius: 13, background: r.c, boxShadow: n === 1 ? `0 0 ${16 + 8 * Math.sin(t * 5)}px ${r.c}` : "none" }} />
                <div>
                  <div style={{ fontSize: 48, fontWeight: 900 }}>{r.p}</div>
                  <div style={{ fontSize: 32, fontWeight: 700, color: n === 1 ? "#fde68a" : C.dim }}>{r.s}</div>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}
      {pill && pill.text && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 960, display: "flex", justifyContent: "center", transform: `scale(${pop(t, pill.at)})` }}>
          <Pill color="#fbbf24" style={{ fontSize: 38, background: "#2a2106" }}>{pill.text}</Pill>
        </div>
      )}
      <div style={{ position: "absolute", left: 60, top: 1330, fontFamily: FONT, fontSize: 22, fontWeight: 600, color: "#5c6380" }}>Illustration · simplified map</div>
    </div>
  );
};
