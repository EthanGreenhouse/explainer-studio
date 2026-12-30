import React from "react";
import { Book, C, Card, FONT, Pill, ease, lerp, money, pop } from "./ui";
import { wordAt, type Segment } from "./timeline";

// Stage visuals. Each gets its segment (steps = local start of each beat, words = local word times) and `t`, the
// local time in seconds. One visual stays on stage across all its beats and changes state with each step, so the
// video morphs instead of cutting.

export type VisualProps = { seg: Segment; t: number };
const W = 1080; // stage width; stage height is 900

const Center: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", ...style }}>{children}</div>
);

// ---------------------------------------------------------------- price tag
const PriceTag: React.FC<VisualProps> = ({ seg, t }) => {
  const count = ease(t, 0.25, 1.6);
  const stamp = pop(t, wordAt(seg.words, "accident", 0, 2.6) - 0.05, 0.3);
  const sway = Math.sin(t * 1.4) * 5;
  return (
    <Center>
      <div style={{ position: "relative", transform: `translateY(${Math.sin(t * 2) * 8}px)` }}>
        <Book color="#2563eb" title={"Intro to\nEconomics"} sub="11TH EDITION" rotY={-24 + sway} w={430} h={560} />
        <div
          style={{
            position: "absolute",
            right: -120,
            top: 70,
            transform: `rotate(${-10 + Math.sin(t * 3) * 3}deg) scale(${pop(t, 0.1, 0.5)})`,
            background: C.yellow,
            color: "#1a1306",
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 92,
            padding: "18px 40px 18px 70px",
            borderRadius: "18px 26px 26px 18px",
            clipPath: "polygon(36px 0, 100% 0, 100% 100%, 36px 100%, 0 50%)",
            boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
          }}
        >
          <div style={{ position: "absolute", left: 30, top: "50%", width: 18, height: 18, marginTop: -9, borderRadius: 9, background: "#7a5a0c" }} />
          {money(300 * count)}
        </div>
        <div
          style={{
            position: "absolute",
            left: -40,
            bottom: 60,
            opacity: stamp,
            transform: `rotate(-13deg) scale(${lerp(1.8, 1, stamp)})`,
            border: `8px solid ${C.red}`,
            color: C.red,
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 64,
            padding: "8px 26px",
            borderRadius: 14,
            letterSpacing: 2,
            background: "rgba(13,13,16,0.75)",
          }}
        >
          NOT AN ACCIDENT
        </div>
      </div>
    </Center>
  );
};

// ---------------------------------------------------------------- compare bars
const CompareBars: React.FC<VisualProps> = ({ seg, t }) => {
  const H = 600;
  const a = ease(t, 0.3, 2.2);
  const b = ease(t, (seg.steps[1] ?? 4) + 0.1, 1.0);
  const bars = [
    { label: "Textbooks", v: 1041 * a, max: 1041, k: a, color: C.red, at: 0.3 },
    { label: "Everything else", v: 290 * b, max: 290, k: b, color: "#71717a", at: (seg.steps[1] ?? 4) },
  ];
  return (
    <Center>
      <Card style={{ width: 860, height: 820, position: "relative", padding: 50, boxSizing: "border-box" }}>
        <div style={{ fontSize: 34, color: C.dim, fontWeight: 600 }}>Price change, 1977 → 2015</div>
        {[0, 1, 2, 3].map((g) => (
          <div key={g} style={{ position: "absolute", left: 50, right: 50, bottom: 130 + (g * H) / 4, height: 2, background: "#26262f" }} />
        ))}
        {bars.map((x, i) => (
          <div key={i} style={{ position: "absolute", bottom: 130, left: 130 + i * 340, width: 260, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ fontSize: 62, fontWeight: 900, color: x.color === C.red ? C.text : "#d4d4d8", opacity: x.k > 0.02 ? pop(t, x.at + 0.1, 0.3) : 0, marginBottom: 14 }}>
              +{Math.round(x.v).toLocaleString("en-US")}%
            </div>
            <div
              style={{
                width: 220,
                height: Math.max(6, (x.v / 1041) * (H - 110)),
                borderRadius: "18px 18px 6px 6px",
                background: `linear-gradient(180deg, ${x.color}, ${x.color}99)`,
                boxShadow: x.color === C.red ? "0 0 60px rgba(239,68,68,0.35)" : "none",
              }}
            />
            <div style={{ position: "absolute", top: "100%", marginTop: 18, fontSize: 34, fontWeight: 700, color: C.dim, whiteSpace: "nowrap" }}>{x.label}</div>
          </div>
        ))}
      </Card>
    </Center>
  );
};

// ---------------------------------------------------------------- who picks / who pays
const Person: React.FC<{ color: string; cap?: boolean }> = ({ color, cap }) => (
  <svg width={140} height={140} viewBox="0 0 120 120">
    <circle cx={60} cy={60} r={58} fill={`${color}22`} stroke={`${color}aa`} strokeWidth={3} />
    <circle cx={60} cy={48} r={20} fill={color} />
    <path d="M 24 102 C 28 76 92 76 96 102 Z" fill={color} />
    {cap && <path d="M 30 30 L 60 16 L 90 30 L 60 44 Z" fill="#e4e4e7" />}
  </svg>
);

const Arrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; k: number; color: string; label: string; dashed?: boolean }> = ({ x1, y1, x2, y2, k, color, label, dashed }) => {
  const x = lerp(x1, x2, k);
  const y = lerp(y1, y2, k);
  const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <>
      <svg style={{ position: "absolute", inset: 0, overflow: "visible" }} width={W} height={900}>
        <line x1={x1} y1={y1} x2={x} y2={y} stroke={color} strokeWidth={8} strokeDasharray={dashed ? "18 14" : undefined} strokeLinecap="round" />
        {k > 0.05 && <polygon points="0,-18 30,0 0,18" fill={color} transform={`translate(${x} ${y}) rotate(${ang})`} />}
      </svg>
      <div style={{ position: "absolute", left: (x1 + x2) / 2 - 120, top: (y1 + y2) / 2 - 34, width: 240, textAlign: "center", opacity: k }}>
        <Pill color={color}>{label}</Pill>
      </div>
    </>
  );
};

const WhoPays: React.FC<VisualProps> = ({ seg, t }) => {
  const [s0, s1 = 1.5, s2 = 3, s3 = 4.5] = seg.steps;
  const prof = pop(t, s1 - 0.05);
  const you = pop(t, s2 - 0.05);
  const blind = pop(t, wordAt(seg.words, "never", s3, s3 + 0.5) - 0.05);
  const shop = pop(t, wordAt(seg.words, "shop", s3, s3 + 1.5) - 0.05);
  const node = (left: number, top: number, k: number, children: React.ReactNode) => (
    <div style={{ position: "absolute", left, top, transform: `scale(${k})`, opacity: Math.min(1, k * 2) }}>{children}</div>
  );
  const who = (color: string, cap: boolean, name: string, sub: string, pill: React.ReactNode) => (
    <Card style={{ width: 600, padding: "30px 34px", display: "flex", gap: 26, alignItems: "center", position: "relative" }}>
      <Person color={color} cap={cap} />
      <div>
        <div style={{ fontSize: 58, fontWeight: 900 }}>{name}</div>
        <div style={{ fontSize: 36, color: C.dim, fontWeight: 600 }}>{sub}</div>
      </div>
      <div style={{ position: "absolute", left: 34, bottom: -40 }}>{pill}</div>
    </Card>
  );
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {node(380, 250, pop(t, s0 + 0.05), <Book color="#2563eb" title={"Intro to\nEcon"} sub="11TH ED." w={300} h={400} depth={56} rotY={-20 + Math.sin(t * 1.2) * 4} />)}
      <Arrow x1={300} y1={250} x2={390} y2={330} k={ease(t, s1 + 0.25, 0.4)} color={C.blue} label="picks" dashed />
      <Arrow x1={700} y1={560} x2={760} y2={640} k={ease(t, s2 + 0.25, 0.4)} color={C.red} label="$300" />
      {node(40, 20, prof, who(C.blue, true, "Professor", "chooses the book", <div style={{ transform: `scale(${blind})`, transformOrigin: "left" }}><Pill color={C.yellow} style={{ fontSize: 34, background: "#2a2106" }}>never sees the price</Pill></div>))}
      {node(440, 660, you, who(C.red, false, "You", "pay for it", <div style={{ transform: `scale(${shop})`, transformOrigin: "left" }}><Pill color={C.red} style={{ fontSize: 34, background: "#2a0e0e" }}>can't shop around</Pill></div>))}
    </div>
  );
};

// ---------------------------------------------------------------- market share grid
const ShareGrid: React.FC<VisualProps> = ({ seg, t }) => {
  const s1 = seg.steps[1] ?? 2.5;
  const fill = ease(t, s1 + 0.1, 1.2);
  const cos = [
    { n: 35, color: C.blue, name: "Publisher A" },
    { n: 25, color: C.red, name: "Publisher B" },
    { n: 20, color: C.yellow, name: "Publisher C" },
  ];
  const colorOf = (i: number) => {
    let acc = 0;
    for (const c of cos) {
      acc += c.n;
      if (i < acc) return c.color;
    }
    return null;
  };
  const three = pop(t, wordAt(seg.words, "three", 0, 1) - 0.05);
  return (
    <Center style={{ flexDirection: "column", gap: 34 }}>
      <div style={{ display: "flex", gap: 16, opacity: three, transform: `translateY(${(1 - three) * 20}px)` }}>
        {cos.map((c) => (
          <Pill key={c.name} color={c.color}>
            {c.name}
          </Pill>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 58px)", gap: 11, transform: "perspective(1600px) rotateX(18deg)" }}>
        {Array.from({ length: 100 }, (_, i) => {
          const row = Math.floor(i / 10);
          const col = i % 10;
          const appear = pop(t, 0.05 + (row + col) * 0.025, 0.35);
          const lit = colorOf(i) && fill * 100 > i;
          const color = lit ? colorOf(i)! : "#26262f";
          return (
            <div
              key={i}
              style={{
                width: 58,
                height: 58,
                borderRadius: 10,
                background: color,
                boxShadow: lit ? `0 0 22px ${color}66` : "inset 0 0 0 2px #31313c",
                transform: `scale(${appear})`,
              }}
            />
          );
        })}
      </div>
      <div style={{ fontFamily: FONT, fontSize: 96, fontWeight: 900, color: C.text, opacity: ease(t, s1, 0.3) }}>
        {Math.round(80 * fill)}%<span style={{ fontSize: 40, color: C.dim, fontWeight: 600 }}> of new books</span>
      </div>
    </Center>
  );
};

// ---------------------------------------------------------------- editions
const Editions: React.FC<VisualProps> = ({ seg, t }) => {
  const [s0, s1 = 2, s2 = 4.5, s3 = 7] = seg.steps;
  const used = pop(t, s0 + 0.2);
  const zero = pop(t, wordAt(seg.words, "nothing", s1, s1 + 1) - 0.08);
  const drop = ease(t, s2 + 0.3, 0.55);
  const dead = ease(t, wordAt(seg.words, "useless", s3, s3 + 2) - 0.05, 0.3);
  const diff = pop(t, s3 + 0.1);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {/* old (used) edition */}
      <div
        style={{
          position: "absolute",
          left: lerp(320, 120, drop),
          top: lerp(170, 250, drop),
          transform: `scale(${lerp(1, 0.82, drop)})`,
          filter: `grayscale(${dead}) brightness(${1 - dead * 0.45})`,
        }}
      >
        <Book color="#16a34a" title="Intro to Economics" sub="9TH EDITION" w={400} h={520} rotY={-22 + Math.sin(t * 1.3) * 4} />
        <div style={{ position: "absolute", right: -70, top: 40, transform: `rotate(8deg) scale(${used})` }}>
          <Pill color={C.green} style={{ fontSize: 40, background: "#0f2a18" }}>
            USED · $40
          </Pill>
        </div>
        {dead > 0 && (
          <svg width={400} height={520} style={{ position: "absolute", left: 0, top: 0 }}>
            <line x1={40} y1={60} x2={40 + 320 * dead} y2={60 + 400 * dead} stroke={C.red} strokeWidth={26} strokeLinecap="round" />
            <line x1={360} y1={60} x2={360 - 320 * dead} y2={60 + 400 * dead} stroke={C.red} strokeWidth={26} strokeLinecap="round" />
          </svg>
        )}
      </div>
      {/* publisher earns */}
      <div style={{ position: "absolute", right: 60, top: 40, transform: `scale(${zero * (1 - drop)})`, opacity: 1 - drop }}>
        <Card style={{ padding: "26px 40px", textAlign: "center" }}>
          <div style={{ fontSize: 30, color: C.dim, fontWeight: 700 }}>Publisher earns</div>
          <div style={{ fontSize: 120, fontWeight: 900, color: C.red, lineHeight: 1.05 }}>$0</div>
        </Card>
      </div>
      {/* new edition drops in */}
      {t > s2 && (
        <div style={{ position: "absolute", left: 560, top: lerp(-700, 130, drop), transform: `rotate(${lerp(-14, 0, drop)}deg)` }}>
          <Book color="#7c3aed" title="Intro to Economics" sub="10TH EDITION" w={400} h={520} rotY={-16 + Math.sin(t * 1.1) * 4} />
          <div style={{ position: "absolute", right: -40, top: 30, transform: `rotate(-6deg) scale(${pop(t, s2 + 0.7)})` }}>
            <Pill color={C.yellow} style={{ fontSize: 40, background: "#2a2106" }}>
              NEW · $300
            </Pill>
          </div>
        </div>
      )}
      {/* page diff */}
      <div style={{ position: "absolute", left: 140, right: 140, bottom: 10, transform: `scale(${diff})`, opacity: diff }}>
        <Card style={{ padding: "22px 34px", display: "flex", justifyContent: "space-around", alignItems: "center", fontSize: 40, fontWeight: 800 }}>
          <span style={{ color: C.dim }}>Ch. 4 · p. 214</span>
          <span style={{ color: C.dim }}>→</span>
          <span>Ch. 4 · p. 231</span>
        </Card>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- access code
const CODE = "XK7T-92PL-QM4R";
const AccessCode: React.FC<VisualProps> = ({ seg, t }) => {
  const [s0, s1 = 2, s2 = 5] = seg.steps;
  const ticket = pop(t, s0 + 0.25);
  const type1 = ease(t, s1 + 0.3, 1.1);
  const ok = pop(t, wordAt(seg.words, "once", s1, s1 + 2.4) - 0.1);
  const type2 = ease(t, s2 + 0.2, 0.9);
  const bad = pop(t, wordAt(seg.words, "already", s2, s2 + 2) - 0.05, 0.3);
  const second = t >= s2;
  const typed = second ? CODE.slice(0, Math.round(type2 * CODE.length)) : CODE.slice(0, Math.round(type1 * CODE.length));
  const shake = second ? Math.sin(t * 60) * 14 * Math.max(0, 1 - (t - (s2 + 1.2)) * 3) * bad : 0;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 90, top: 20, transform: `translateX(${shake}px) perspective(1800px) rotateY(10deg) rotateX(4deg)` }}>
        <Card style={{ width: 860, height: 560, overflow: "hidden", position: "relative" }}>
          <div style={{ height: 70, background: "#111116", borderBottom: `2px solid ${C.line}`, display: "flex", alignItems: "center", gap: 12, padding: "0 26px" }}>
            {["#ef4444", "#f59e0b", "#22c55e"].map((c) => (
              <div key={c} style={{ width: 20, height: 20, borderRadius: 10, background: c }} />
            ))}
            <div style={{ marginLeft: 24, flex: 1, height: 40, borderRadius: 20, background: "#1d1d24", color: C.dim, fontSize: 24, display: "flex", alignItems: "center", paddingLeft: 22 }}>
              homework.example.edu/econ-101
            </div>
          </div>
          <div style={{ padding: 50 }}>
            <div style={{ fontSize: 48, fontWeight: 800 }}>{second ? "Student 2" : "Econ 101 homework"}</div>
            <div style={{ fontSize: 30, color: C.dim, fontWeight: 600, marginTop: 6 }}>Enter your access code to continue</div>
            <div
              style={{
                marginTop: 40,
                height: 96,
                borderRadius: 18,
                border: `3px solid ${second && bad > 0.5 ? C.red : !second && ok > 0.5 ? C.green : "#3a3a46"}`,
                background: "#111116",
                display: "flex",
                alignItems: "center",
                padding: "0 30px",
                fontSize: 50,
                fontWeight: 800,
                letterSpacing: 4,
                fontFamily: "Consolas, monospace",
              }}
            >
              {typed}
              <span style={{ opacity: Math.floor(t * 2.5) % 2 ? 1 : 0, color: C.blue }}>|</span>
            </div>
            <div style={{ marginTop: 34, height: 80 }}>
              {!second && ok > 0 && (
                <div style={{ transform: `scale(${ok})`, transformOrigin: "left" }}>
                  <Pill color={C.green} style={{ fontSize: 38 }}>✓ Access granted</Pill>
                </div>
              )}
              {second && bad > 0 && (
                <div style={{ transform: `scale(${bad})`, transformOrigin: "left" }}>
                  <Pill color={C.red} style={{ fontSize: 38 }}>✕ This code has already been used</Pill>
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
      {/* the code card */}
      <div style={{ position: "absolute", left: 250, top: 640, transform: `rotate(-5deg) scale(${ticket})` }}>
        <div
          style={{
            width: 580,
            padding: "26px 34px",
            borderRadius: 22,
            background: "linear-gradient(135deg,#fef3c7,#fcd34d)",
            color: "#1c1406",
            fontFamily: FONT,
            boxShadow: "0 30px 60px rgba(0,0,0,0.6)",
            position: "relative",
          }}
        >
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: 3, opacity: 0.7 }}>ACCESS CODE · SINGLE USE</div>
          <div style={{ fontSize: 56, fontWeight: 900, fontFamily: "Consolas, monospace", letterSpacing: 3 }}>{CODE}</div>
          <div
            style={{
              position: "absolute",
              right: 20,
              top: 24,
              transform: `rotate(14deg) scale(${lerp(2, 1, bad)})`,
              opacity: bad,
              border: `6px solid ${C.red}`,
              color: C.red,
              fontWeight: 900,
              fontSize: 48,
              padding: "2px 16px",
              borderRadius: 10,
            }}
          >
            USED
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- tuition bill
const TuitionBill: React.FC<VisualProps> = ({ seg, t }) => {
  const [s0, s1 = 2.5, s2 = 5.5] = seg.steps;
  const mark = ease(t, wordAt(seg.words, "inclusive", s1, s1 + 0.3), 0.5);
  const auto = pop(t, wordAt(seg.words, "default", s1, s1 + 2) - 0.1);
  const toggle = pop(t, s2 + 0.15);
  const flip = ease(t, wordAt(seg.words, "opt", s2, s2 + 1.6) - 0.05, 0.3);
  const rows: [string, string, boolean][] = [
    ["Tuition", "$18,450", false],
    ["Housing", "$6,200", false],
    ["Student fees", "$640", false],
    ["Course materials (inclusive access)", "$289", true],
  ];
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 120, top: 10, transform: `perspective(1800px) rotateX(10deg) rotateZ(-2deg) scale(${pop(t, s0)})` }}>
        <div style={{ width: 840, padding: "50px 56px", borderRadius: 16, background: "#f6f5f0", color: "#18181b", fontFamily: FONT, boxShadow: "0 40px 90px rgba(0,0,0,0.7)" }}>
          <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: 3, color: "#71717a" }}>SPRING STATEMENT</div>
          <div style={{ fontSize: 50, fontWeight: 900, marginTop: 6, marginBottom: 26 }}>Amount due</div>
          {rows.map(([name, amt, hot], i) => {
            const k = pop(t, s0 + 0.15 + i * 0.12, 0.35);
            return (
              <div key={name} style={{ position: "relative", display: "flex", justifyContent: "space-between", fontSize: 36, fontWeight: hot ? 800 : 600, padding: "20px 0", borderTop: "2px solid #e4e4e7", opacity: k, transform: `translateX(${(1 - k) * 40}px)` }}>
                {hot && <div style={{ position: "absolute", left: -14, right: lerp(840, -14, mark), top: 10, bottom: 10, background: "rgba(251,191,36,0.55)", borderRadius: 8 }} />}
                <span style={{ position: "relative", textDecoration: hot && flip > 0.5 ? "line-through" : "none" }}>{name}</span>
                <span style={{ position: "relative", textDecoration: hot && flip > 0.5 ? "line-through" : "none" }}>{amt}</span>
                {hot && (
                  <div style={{ position: "absolute", right: 0, top: -30, transform: `rotate(4deg) scale(${auto})` }}>
                    <Pill color="#dc2626" style={{ background: "#fee2e2", fontSize: 26 }}>auto-enrolled</Pill>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ position: "absolute", left: 220, top: 650, transform: `scale(${toggle})`, opacity: toggle }}>
        <Card style={{ width: 640, padding: "30px 40px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 40, fontWeight: 800 }}>Opt out</div>
            <div style={{ fontSize: 28, color: C.dim, fontWeight: 600 }}>Course materials</div>
          </div>
          <div style={{ width: 150, height: 84, borderRadius: 42, background: flip > 0.5 ? C.green : "#3f3f46", position: "relative" }}>
            <div style={{ position: "absolute", top: 8, left: lerp(8, 74, flip), width: 68, height: 68, borderRadius: 34, background: "white" }} />
          </div>
        </Card>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- checklist
const Checklist: React.FC<VisualProps> = ({ seg, t }) => {
  const [s0, s1 = 2, s2 = 4.5] = seg.steps;
  const items = [
    { label: "Library copy", at: wordAt(seg.words, "library", s1, s1 + 0.6) },
    { label: "Old edition OK?", at: wordAt(seg.words, "edition", s1, s1 + 1.8) },
    { label: "Need the code?", at: wordAt(seg.words, "code", s2, s2 + 1.2) },
    { label: "Opt out", at: wordAt(seg.words, "opt", s2 + 1, s2 + 2.2) },
  ];
  return (
    <Center>
      <Card style={{ width: 820, padding: "44px 50px" }}>
        <div style={{ fontSize: 46, fontWeight: 900, marginBottom: 24, opacity: pop(t, s0) }}>
          Before you pay <span style={{ color: C.yellow }}>$300</span>
        </div>
        {items.map((it, i) => {
          const k = pop(t, s0 + 0.2 + i * 0.1, 0.35);
          const on = ease(t, it.at, 0.25);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "24px 0", borderTop: `2px solid ${C.line}`, opacity: k, transform: `translateY(${(1 - k) * 20}px)` }}>
              <span style={{ fontSize: 42, fontWeight: 700, color: on > 0.5 ? C.text : C.dim }}>{it.label}</span>
              <div style={{ width: 120, height: 66, borderRadius: 33, background: on > 0.5 ? C.green : "#3f3f46", position: "relative", boxShadow: on > 0.5 ? "0 0 30px rgba(34,197,94,0.45)" : "none" }}>
                <div style={{ position: "absolute", top: 6, left: lerp(6, 60, on), width: 54, height: 54, borderRadius: 27, background: "white" }} />
              </div>
            </div>
          );
        })}
      </Card>
    </Center>
  );
};

// ---------------------------------------------------------------- follow
const Follow: React.FC<VisualProps> = ({ t }) => {
  const click = 0.55;
  const pressed = t > click;
  const cx = lerp(900, 640, ease(t, 0, click));
  const cy = lerp(780, 500, ease(t, 0, click));
  return (
    <Center>
      <div style={{ transform: `scale(${pop(t, 0) * (pressed && t < click + 0.12 ? 0.94 : 1)})` }}>
        <div
          style={{
            padding: "40px 110px",
            borderRadius: 999,
            background: pressed ? "#27272a" : C.blue,
            color: "white",
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 84,
            boxShadow: pressed ? "none" : "0 0 80px rgba(59,130,246,0.55)",
          }}
        >
          {pressed ? "✓ Following" : "+ Follow"}
        </div>
      </div>
      <svg width={70} height={90} viewBox="0 0 24 30" style={{ position: "absolute", left: cx, top: cy }}>
        <path d="M2 2 L2 24 L8 18 L12 28 L16 26 L12 17 L20 17 Z" fill="white" stroke="#111" strokeWidth={1.6} />
      </svg>
    </Center>
  );
};

export const VISUALS: Record<string, React.FC<VisualProps>> = {
  price_tag: PriceTag,
  compare_bars: CompareBars,
  who_pays: WhoPays,
  share_grid: ShareGrid,
  editions: Editions,
  access_code: AccessCode,
  tuition_bill: TuitionBill,
  checklist: Checklist,
  follow: Follow,
};
