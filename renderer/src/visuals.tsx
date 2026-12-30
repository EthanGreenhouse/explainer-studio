import React from "react";
import { Book, C, Card, FONT, Pill, ease, lerp, pop } from "./ui";
import type { Segment } from "./timeline";

// Stage visuals, drawn in a 1080x900 box. Each gets its segment and `t`, the local time in seconds. Props come from
// the script (`seg.props` = first beat's visual spec, `seg.stepProps[i]` = beat i's); `hit(i)` is when beat i's key
// word is spoken, so things land on the word. Everything idles in motion (float, sway, pulse) so nothing freezes.

export type VisualProps = { seg: Segment; t: number };
const hit = (seg: Segment, i: number) => seg.hits[i] ?? seg.steps[i] ?? 99;
const at = (seg: Segment, i: number) => seg.steps[i] ?? 99;
const float = (t: number, k = 1, ph = 0) => Math.sin(t * 1.7 + ph) * 9 * k;
const shake = (t: number, from: number, k = 14) => (t > from ? Math.sin((t - from) * 70) * k * Math.max(0, 1 - (t - from) * 4) : 0);

const Center: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", ...style }}>{children}</div>
);

const Rays: React.FC<{ t: number; color: string; k?: number }> = ({ t, color, k = 1 }) => (
  <svg width={1600} height={1600} viewBox="-800 -800 1600 1600" style={{ position: "absolute", left: -260, top: -350, opacity: 0.16 * k, transform: `rotate(${t * 12}deg)` }}>
    {Array.from({ length: 18 }, (_, i) => (
      <polygon key={i} points="0,0 -60,-800 60,-800" fill={color} transform={`rotate(${i * 20})`} />
    ))}
  </svg>
);

const Stamp: React.FC<{ text: string; k: number; color?: string; style?: React.CSSProperties }> = ({ text, k, color = C.red, style }) =>
  k <= 0 ? null : (
    <div
      style={{
        position: "absolute",
        opacity: Math.min(1, k * 2),
        transform: `rotate(-12deg) scale(${lerp(2.2, 1, Math.min(1, k))})`,
        border: `9px solid ${color}`,
        color,
        fontFamily: FONT,
        fontWeight: 900,
        fontSize: 66,
        padding: "6px 28px",
        borderRadius: 14,
        letterSpacing: 2,
        background: "rgba(13,13,16,0.82)",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {text}
    </div>
  );

const Tag: React.FC<{ text: string; color: string; k: number; t: number }> = ({ text, color, k, t }) => (
  <div
    style={{
      position: "absolute",
      right: -170,
      top: 60,
      transform: `rotate(${-9 + Math.sin(t * 3) * 3}deg) scale(${k})`,
      background: color,
      color: "#140f04",
      fontFamily: FONT,
      fontWeight: 900,
      fontSize: 84,
      padding: "16px 40px 16px 74px",
      clipPath: "polygon(38px 0, 100% 0, 100% 100%, 38px 100%, 0 50%)",
      borderRadius: 18,
      whiteSpace: "nowrap",
      boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
    }}
  >
    <div style={{ position: "absolute", left: 30, top: "50%", width: 18, height: 18, marginTop: -9, borderRadius: 9, background: "rgba(0,0,0,0.45)" }} />
    {text}
  </div>
);

// ---------------------------------------------------------------- book: flies in; tag, stamp or cross land on the key word
const BookV: React.FC<VisualProps> = ({ seg, t }) => {
  const p = seg.props;
  const fly = ease(t, 0, 0.7);
  const si = seg.stepProps.findIndex((s) => s.stamp);
  const ci = seg.stepProps.findIndex((s) => s.cross);
  const stamp = si >= 0 ? pop(t, hit(seg, si) - 0.05, 0.3) : 0;
  const dead = ci >= 0 ? ease(t, hit(seg, ci) - 0.05, 0.3) : 0;
  const tag = p.tag ? pop(t, hit(seg, 0) - 0.08, 0.4) : 0;
  const hitAt = si >= 0 ? hit(seg, si) : ci >= 0 ? hit(seg, ci) : 99;
  return (
    <Center>
      <div style={{ position: "relative", transform: `translate(${shake(t, hitAt)}px, ${float(t)}px)` }}>
        <div style={{ filter: dead > 0 ? `grayscale(${dead}) brightness(${1 - dead * 0.45})` : "none" }}>
          <Book color={p.color} title={p.title} sub={p.edition} w={440} h={580} rotY={lerp(-75, -22, fly) + Math.sin(t * 1.2) * 6} rotX={lerp(30, 8, fly)} />
        </div>
        {p.tag && <Tag text={p.tag} color={p.tagColor ?? C.yellow} k={tag} t={t} />}
        {dead > 0 && (
          <svg width={440} height={580} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <line x1={30} y1={50} x2={30 + 380 * dead} y2={50 + 480 * dead} stroke={C.red} strokeWidth={30} strokeLinecap="round" />
            <line x1={410} y1={50} x2={410 - 380 * dead} y2={50 + 480 * dead} stroke={C.red} strokeWidth={30} strokeLinecap="round" />
          </svg>
        )}
        {si >= 0 && <Stamp text={seg.stepProps[si].stamp} k={stamp} style={{ left: -80, bottom: 70 }} />}
      </div>
    </Center>
  );
};

// ---------------------------------------------------------------- counter: a year (or any number) rolling
const Counter: React.FC<VisualProps> = ({ seg, t }) => {
  const p = seg.props;
  const k = ease(t, 0.15, Math.max(0.8, seg.len - 0.3));
  const v = Math.round(lerp(p.from, p.to, k));
  return (
    <Center style={{ flexDirection: "column" }}>
      <div style={{ fontFamily: FONT, fontSize: 40, fontWeight: 800, letterSpacing: 6, color: C.dim, opacity: pop(t, 0.05) }}>{p.label}</div>
      <div style={{ fontFamily: FONT, fontSize: 300, fontWeight: 900, color: C.text, fontVariantNumeric: "tabular-nums", letterSpacing: -8, transform: `scale(${pop(t, 0, 0.4)})` }}>{v}</div>
      <div style={{ width: 760, height: 14, borderRadius: 7, background: "#24242d", overflow: "hidden" }}>
        <div style={{ width: `${k * 100}%`, height: "100%", background: `linear-gradient(90deg, ${C.blue}, ${C.red})` }} />
      </div>
      <div style={{ width: 760, display: "flex", justifyContent: "space-between", fontFamily: FONT, fontSize: 34, fontWeight: 700, color: C.dim, marginTop: 14 }}>
        <span>{p.from}</span>
        <span>{p.to}</span>
      </div>
    </Center>
  );
};

// ---------------------------------------------------------------- number: a big figure that counts and lands with a burst
const NumberV: React.FC<VisualProps> = ({ seg, t }) => {
  const p = seg.props;
  const land = Math.min(hit(seg, 0) + 0.15, Math.max(0.7, seg.len - 0.4));
  const k = ease(t, 0.05, land - 0.05);
  const v = Math.round(lerp(p.from ?? 0, p.to, k));
  const burst = ease(t, land, 0.6);
  const color = p.color ?? C.blue;
  return (
    <Center style={{ flexDirection: "column" }}>
      <Rays t={t} color={color} k={0.6 + burst} />
      <svg width={900} height={900} style={{ position: "absolute", opacity: (1 - burst) * (burst > 0 ? 1 : 0) }}>
        <circle cx={450} cy={450} r={180 + burst * 300} fill="none" stroke={color} strokeWidth={10} />
      </svg>
      <div
        style={{
          fontFamily: FONT,
          fontSize: String(v).length > 3 ? 250 : 300,
          fontWeight: 900,
          color,
          letterSpacing: -6,
          fontVariantNumeric: "tabular-nums",
          textShadow: `0 0 60px ${color}88`,
          transform: `translateX(${shake(t, land, 12)}px) scale(${pop(t, 0, 0.4) * (1 + 0.08 * Math.exp(-(t - land) * 6) * (t > land ? 1 : 0))})`,
        }}
      >
        {p.prefix ?? ""}
        {v.toLocaleString("en-US")}
        {p.suffix ?? ""}
      </div>
      <div style={{ fontFamily: FONT, fontSize: 46, fontWeight: 700, color: C.dim, opacity: pop(t, 0.2), marginTop: -10 }}>{p.label}</div>
    </Center>
  );
};

// ---------------------------------------------------------------- slam: a word or two hitting the screen
const Slam: React.FC<VisualProps> = ({ seg, t }) => {
  const p = seg.props;
  const at0 = Math.max(0, hit(seg, 0) - 0.12);
  const k = ease(t, at0, 0.16);
  const color = p.color ?? C.yellow;
  return (
    <Center>
      <Rays t={t} color={color} k={k} />
      <div
        style={{
          fontFamily: FONT,
          fontSize: Math.min(230, 1500 / Math.max(...String(p.text).split("\n").map((l: string) => l.length))),
          lineHeight: 0.92,
          fontWeight: 900,
          textAlign: "center",
          whiteSpace: "pre-line",
          color,
          letterSpacing: -6,
          opacity: k,
          textShadow: `0 0 80px ${color}66`,
          transform: `translate(${shake(t, at0 + 0.16, 18)}px, 0) rotate(${-4 + Math.sin(t * 2) * 1.5}deg) scale(${lerp(3, 1, k) * (1 + 0.025 * Math.sin(t * 5))})`,
        }}
      >
        {p.text}
      </div>
    </Center>
  );
};

// ---------------------------------------------------------------- timeline: markers arriving along a moving line
const TimelineV: React.FC<VisualProps> = ({ seg, t }) => {
  const pts: { year: string; label: string }[] = seg.props.points;
  const span = Math.max(0.9, seg.len - 0.3);
  const gap = 420;
  const shift = ease(t, 0, span) * (pts.length - 1) * gap;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 540 - shift, top: 470, width: (pts.length - 1) * gap + 2000, height: 10, marginLeft: -1000, background: "linear-gradient(90deg, transparent, #34343f 20%, #34343f 80%, transparent)" }} />
      {pts.map((p, i) => {
        const k = pop(t, (i * span) / pts.length, 0.4);
        return (
          <div key={i} style={{ position: "absolute", left: 540 - shift + i * gap - 160, top: 260, width: 320, textAlign: "center", fontFamily: FONT, transform: `scale(${k})`, opacity: Math.min(1, k * 2) }}>
            <div style={{ fontSize: 110, fontWeight: 900, color: C.text }}>{p.year}</div>
            <div style={{ width: 46, height: 46, borderRadius: 23, background: C.blue, margin: "28px auto 34px", boxShadow: `0 0 40px ${C.blue}` }} />
            <Pill color={[C.green, C.purple, C.yellow][i % 3]} style={{ fontSize: 40 }}>{p.label}</Pill>
          </div>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------- edition drop: the new edition slams onto the old one
const EditionDrop: React.FC<VisualProps> = ({ seg, t }) => {
  const land = hit(seg, 0);
  const drop = ease(t, land - 0.35, 0.35);
  const impact = shake(t, land, 16);
  return (
    <div style={{ position: "absolute", inset: 0, transform: `translateY(${impact}px)` }}>
      <div style={{ position: "absolute", left: lerp(330, 110, drop), top: lerp(170, 260, drop), transform: `scale(${lerp(1, 0.8, drop)})`, filter: drop > 0.5 ? "brightness(0.7)" : "none" }}>
        <Book color="#16a34a" title={"Intro to\nEconomics"} sub="9TH EDITION" w={400} h={520} rotY={-22 + Math.sin(t * 1.3) * 4} />
      </div>
      <div style={{ position: "absolute", left: 540, top: lerp(-800, 120, drop), transform: `rotate(${lerp(-18, 0, drop)}deg)` }}>
        <Book color="#7c3aed" title={"Intro to\nEconomics"} sub="10TH EDITION" w={420} h={550} rotY={-16 + Math.sin(t * 1.1) * 4} />
        <div style={{ position: "absolute", right: -50, top: 30, transform: `rotate(-6deg) scale(${pop(t, land + 0.1)})` }}>
          <Pill color={C.yellow} style={{ fontSize: 44, background: "#2a2106" }}>NEW · $300</Pill>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- compare: two cards with = or ≠, flipping on each beat
const Compare: React.FC<VisualProps> = ({ seg, t }) => {
  let i = 0;
  while (i + 1 < seg.steps.length && t >= at(seg, i + 1)) i++;
  const flip = i > 0 ? Math.abs(Math.cos(Math.min(1, Math.max(0, (t - at(seg, i)) / 0.3)) * Math.PI)) : 1;
  const shown = i > 0 && t - at(seg, i) < 0.15 ? seg.stepProps[i - 1] : seg.stepProps[i];
  const same = shown.same;
  const sign = pop(t, hit(seg, i) - 0.05, 0.35);
  const card = (text: string, label: string, ph: number, k: number) => (
    <div style={{ textAlign: "center", transform: `translateY(${float(t, 1, ph)}px) scale(${k})` }}>
      <Card style={{ width: 380, height: 300, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 92, fontWeight: 900, transform: `scaleX(${flip})` }}>{text}</Card>
      <div style={{ fontFamily: FONT, fontSize: 38, fontWeight: 700, color: C.dim, marginTop: 22 }}>{label}</div>
    </div>
  );
  return (
    <Center style={{ gap: 40 }}>
      {card(shown.left, seg.props.leftLabel, 0, pop(t, 0.02))}
      <div style={{ fontFamily: FONT, fontSize: 170, fontWeight: 900, color: same ? C.green : C.red, transform: `scale(${sign}) rotate(${(1 - sign) * 90}deg)`, width: 120, textAlign: "center" }}>
        {same ? "=" : "≠"}
      </div>
      {card(shown.right, seg.props.rightLabel, 1.5, pop(t, 0.12))}
    </Center>
  );
};

// ---------------------------------------------------------------- compare bars
const CompareBars: React.FC<VisualProps> = ({ seg, t }) => {
  const H = 600;
  const a = ease(t, 0.05, 0.6);
  const b = ease(t, hit(seg, 0) - 0.1, 0.7);
  const bars = [
    { label: "Textbooks", v: 1041 * a, k: a, color: C.red },
    { label: "Everything else", v: 290 * b, k: b, color: "#8b8b96" },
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
            <div style={{ fontSize: 62, fontWeight: 900, opacity: x.k > 0.02 ? 1 : 0, marginBottom: 14 }}>+{Math.round(x.v).toLocaleString("en-US")}%</div>
            <div style={{ width: 220, height: Math.max(6, (x.v / 1041) * (H - 110)), borderRadius: "18px 18px 6px 6px", background: `linear-gradient(180deg, ${x.color}, ${x.color}99)`, boxShadow: i === 0 ? "0 0 60px rgba(239,68,68,0.35)" : "none" }} />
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

const Arrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; k: number; color: string; label: string; dashed?: boolean; t: number }> = ({ x1, y1, x2, y2, k, color, label, dashed, t }) => {
  const x = lerp(x1, x2, k);
  const y = lerp(y1, y2, k);
  const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <>
      <svg style={{ position: "absolute", inset: 0, overflow: "visible" }} width={1080} height={900}>
        <line x1={x1} y1={y1} x2={x} y2={y} stroke={color} strokeWidth={9} strokeDasharray={dashed ? "18 14" : undefined} strokeDashoffset={-t * 40} strokeLinecap="round" />
        {k > 0.05 && <polygon points="0,-20 34,0 0,20" fill={color} transform={`translate(${x} ${y}) rotate(${ang})`} />}
      </svg>
      <div style={{ position: "absolute", left: (x1 + x2) / 2 - 190, top: (y1 + y2) / 2 - 36, width: 240, textAlign: "center", opacity: k }}>
        <Pill color={color} style={{ fontSize: 34, background: "#0d0d10" }}>{label}</Pill>
      </div>
    </>
  );
};

const WhoPays: React.FC<VisualProps> = ({ seg, t }) => {
  const prof = pop(t, at(seg, 1) - 0.1);
  const you = pop(t, at(seg, 2) - 0.1);
  const blind = pop(t, hit(seg, 3) - 0.05);
  const shop = pop(t, hit(seg, 4) - 0.05);
  const node = (left: number, top: number, k: number, ph: number, children: React.ReactNode) => (
    <div style={{ position: "absolute", left, top, transform: `translateY(${float(t, 0.6, ph)}px) scale(${k})`, opacity: Math.min(1, k * 2) }}>{children}</div>
  );
  const who = (color: string, cap: boolean, name: string, sub: string, pill: React.ReactNode) => (
    <Card style={{ width: 600, padding: "30px 34px", display: "flex", gap: 26, alignItems: "center", position: "relative" }}>
      <Person color={color} cap={cap} />
      <div>
        <div style={{ fontSize: 58, fontWeight: 900 }}>{name}</div>
        <div style={{ fontSize: 36, color: C.dim, fontWeight: 600 }}>{sub}</div>
      </div>
      <div style={{ position: "absolute", left: 34, bottom: -42 }}>{pill}</div>
    </Card>
  );
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {node(380, 250, pop(t, 0.02), 0, <Book color="#2563eb" title={"Intro to\nEcon"} sub="11TH ED." w={300} h={400} depth={56} rotY={-20 + Math.sin(t * 1.2) * 5} />)}
      <Arrow x1={300} y1={250} x2={390} y2={330} k={ease(t, at(seg, 1) + 0.2, 0.4)} color={C.blue} label="picks" dashed t={t} />
      <Arrow x1={700} y1={560} x2={760} y2={640} k={ease(t, at(seg, 2) + 0.2, 0.4)} color={C.red} label="$300" t={t} />
      {node(40, 20, prof, 0.5, who(C.blue, true, "Professor", "chooses the book", <div style={{ transform: `scale(${blind})`, transformOrigin: "left" }}><Pill color={C.yellow} style={{ fontSize: 36, background: "#2a2106" }}>never sees the price</Pill></div>))}
      {node(440, 660, you, 2, who(C.red, false, "You", "pay for it", <div style={{ transform: `scale(${shop})`, transformOrigin: "left" }}><Pill color={C.red} style={{ fontSize: 36, background: "#2a0e0e" }}>can't shop around</Pill></div>))}
    </div>
  );
};

// ---------------------------------------------------------------- market share grid
const ShareGrid: React.FC<VisualProps> = ({ seg, t }) => {
  const last = seg.steps.length - 1;
  const fill = ease(t, hit(seg, last) - 0.1, 0.9);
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
  const three = pop(t, last > 0 ? hit(seg, last) - 0.1 : 0.15);
  return (
    <Center style={{ flexDirection: "column", gap: 34 }}>
      <div style={{ display: "flex", gap: 16, opacity: Math.min(1, three * 2), transform: `translateY(${(1 - three) * 30}px)` }}>
        {cos.map((c) => (
          <Pill key={c.name} color={c.color}>{c.name}</Pill>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 58px)", gap: 11, transform: `perspective(1600px) rotateX(${18 + Math.sin(t) * 4}deg) rotateZ(${Math.sin(t * 0.7) * 2}deg)` }}>
        {Array.from({ length: 100 }, (_, i) => {
          const row = Math.floor(i / 10);
          const col = i % 10;
          const appear = pop(t, 0.02 + (row + col) * 0.022, 0.35);
          const lit = colorOf(i) && fill * 100 > i;
          const color = lit ? colorOf(i)! : "#26262f";
          const wave = lit ? 0 : Math.sin(t * 4 - (row + col) * 0.5) * 3;
          return <div key={i} style={{ width: 58, height: 58, borderRadius: 10, background: color, boxShadow: lit ? `0 0 22px ${color}66` : "inset 0 0 0 2px #31313c", transform: `translateY(${wave}px) scale(${appear})` }} />;
        })}
      </div>
    </Center>
  );
};

// ---------------------------------------------------------------- access code
const CODE = "XK7T-92PL-QM4R";
const AccessCode: React.FC<VisualProps> = ({ seg, t }) => {
  const ticket = pop(t, 0.02);
  const browser = pop(t, at(seg, 1) - 0.1);
  const type1 = ease(t, at(seg, 2) + 0.05, 0.7);
  const ok = pop(t, hit(seg, 2) - 0.05);
  const second = t >= at(seg, 3);
  const type2 = ease(t, at(seg, 3) + 0.05, 0.7);
  const bad = pop(t, hit(seg, 4) - 0.05, 0.3);
  const typed = second ? CODE.slice(0, Math.round(type2 * CODE.length)) : CODE.slice(0, Math.round(type1 * CODE.length));
  const jolt = shake(t, hit(seg, 4), 16);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 90, top: 20, opacity: Math.min(1, browser * 2), transform: `translate(${jolt}px, ${float(t, 0.4)}px) scale(${browser}) perspective(1800px) rotateY(${8 + Math.sin(t * 0.8) * 3}deg) rotateX(4deg)` }}>
        <Card style={{ width: 860, height: 560, overflow: "hidden", position: "relative" }}>
          <div style={{ height: 70, background: "#111116", borderBottom: `2px solid ${C.line}`, display: "flex", alignItems: "center", gap: 12, padding: "0 26px" }}>
            {["#ef4444", "#f59e0b", "#22c55e"].map((c) => (
              <div key={c} style={{ width: 20, height: 20, borderRadius: 10, background: c }} />
            ))}
            <div style={{ marginLeft: 24, flex: 1, height: 40, borderRadius: 20, background: "#1d1d24", color: C.dim, fontSize: 24, display: "flex", alignItems: "center", paddingLeft: 22 }}>homework.example.edu/econ-101</div>
          </div>
          <div style={{ padding: 50 }}>
            <div style={{ fontSize: 48, fontWeight: 800 }}>{second ? "Next student" : "Econ 101 homework"}</div>
            <div style={{ fontSize: 30, color: C.dim, fontWeight: 600, marginTop: 6 }}>Enter your access code to continue</div>
            <div style={{ marginTop: 40, height: 96, borderRadius: 18, border: `3px solid ${second && bad > 0.5 ? C.red : !second && ok > 0.5 ? C.green : "#3a3a46"}`, background: "#111116", display: "flex", alignItems: "center", padding: "0 30px", fontSize: 50, fontWeight: 800, letterSpacing: 4, fontFamily: "Consolas, monospace" }}>
              {typed}
              <span style={{ opacity: Math.floor(t * 2.5) % 2 ? 1 : 0, color: C.blue }}>|</span>
            </div>
            <div style={{ marginTop: 34, height: 80 }}>
              {!second && ok > 0 && (
                <div style={{ transform: `scale(${ok})`, transformOrigin: "left" }}>
                  <Pill color={C.green} style={{ fontSize: 40 }}>✓ Access granted</Pill>
                </div>
              )}
              {second && bad > 0 && (
                <div style={{ transform: `scale(${bad})`, transformOrigin: "left" }}>
                  <Pill color={C.red} style={{ fontSize: 40 }}>✕ Code already used</Pill>
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
      <div style={{ position: "absolute", left: 250, top: 640, transform: `translateY(${float(t, 0.8, 1)}px) rotate(${-5 + Math.sin(t * 1.4) * 2}deg) scale(${ticket})` }}>
        <div style={{ width: 580, padding: "26px 34px", borderRadius: 22, background: "linear-gradient(135deg,#fef3c7,#fcd34d)", color: "#1c1406", fontFamily: FONT, boxShadow: "0 30px 60px rgba(0,0,0,0.6)", position: "relative" }}>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: 3, opacity: 0.7 }}>ACCESS CODE · SINGLE USE</div>
          <div style={{ fontSize: 56, fontWeight: 900, fontFamily: "Consolas, monospace", letterSpacing: 3 }}>{CODE}</div>
          <div style={{ position: "absolute", right: 20, top: 24, transform: `rotate(14deg) scale(${lerp(2.2, 1, Math.min(1, bad))})`, opacity: bad, border: `7px solid ${C.red}`, color: C.red, fontWeight: 900, fontSize: 50, padding: "2px 16px", borderRadius: 10 }}>USED</div>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- tuition bill
const TuitionBill: React.FC<VisualProps> = ({ seg, t }) => {
  const mark = ease(t, hit(seg, 1) - 0.1, 0.45);
  const named = pop(t, hit(seg, 2) - 0.05);
  const auto = pop(t, hit(seg, 3) - 0.05, 0.3);
  const rule = pop(t, at(seg, 4) - 0.05) * (1 - ease(t, at(seg, 5) + 0.4, 0.3));
  const toggle = pop(t, at(seg, 5) - 0.05);
  const flip = ease(t, hit(seg, 5) - 0.05, 0.3);
  const rows: [string, string, boolean][] = [
    ["Tuition", "$18,450", false],
    ["Housing", "$6,200", false],
    ["Student fees", "$640", false],
    ["Course materials", "$289", true],
  ];
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 120, top: 10, transform: `translateX(${shake(t, hit(seg, 3), 10)}px) perspective(1800px) rotateX(${8 + Math.sin(t * 0.7) * 3}deg) rotateZ(${-2 + Math.sin(t * 0.5)}deg) scale(${pop(t, 0.02)})` }}>
        <div style={{ width: 840, padding: "50px 56px", borderRadius: 16, background: "#f6f5f0", color: "#18181b", fontFamily: FONT, boxShadow: "0 40px 90px rgba(0,0,0,0.7)" }}>
          <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: 3, color: "#71717a" }}>SPRING STATEMENT</div>
          <div style={{ fontSize: 50, fontWeight: 900, marginTop: 6, marginBottom: 26 }}>Amount due</div>
          {rows.map(([name, amt, hot], i) => {
            const k = pop(t, 0.1 + i * 0.1, 0.35);
            const strike = hot && flip > 0.5 ? "line-through" : "none";
            return (
              <div key={name} style={{ position: "relative", display: "flex", justifyContent: "space-between", fontSize: 38, fontWeight: hot ? 800 : 600, padding: "22px 0", borderTop: "2px solid #e4e4e7", opacity: k, transform: `translateX(${(1 - k) * 40}px)` }}>
                {hot && <div style={{ position: "absolute", left: -14, right: lerp(840, -14, mark), top: 10, bottom: 10, background: "rgba(251,191,36,0.6)", borderRadius: 8 }} />}
                <span style={{ position: "relative", textDecoration: strike }}>{name}</span>
                <span style={{ position: "relative", textDecoration: strike }}>{amt}</span>
                {hot && (
                  <>
                    <div style={{ position: "absolute", left: 0, top: 84, transform: `scale(${named})`, transformOrigin: "left" }}>
                      <Pill color="#2563eb" style={{ background: "#dbeafe", fontSize: 30 }}>inclusive access</Pill>
                    </div>
                    <div style={{ position: "absolute", right: 0, top: -34, transform: `rotate(5deg) scale(${lerp(2, 1, Math.min(1, auto))})`, opacity: Math.min(1, auto * 2) }}>
                      <Pill color="#dc2626" style={{ background: "#fee2e2", fontSize: 32 }}>AUTO-ENROLLED</Pill>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {rule > 0.01 && (
        <div style={{ position: "absolute", left: 150, top: 230, transform: `rotate(2deg) scale(${rule})`, opacity: Math.min(1, rule * 2) }}>
          <Card style={{ width: 780, padding: "40px 46px", background: "#101a33", border: `2px solid ${C.blue}` }}>
            <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: 3, color: "#93c5fd" }}>FEDERAL RULE · 34 CFR 668.164</div>
            <div style={{ fontSize: 50, fontWeight: 800, marginTop: 14, lineHeight: 1.2 }}>Students must be able to <span style={{ color: C.green }}>opt out</span>.</div>
          </Card>
        </div>
      )}
      <div style={{ position: "absolute", left: 220, top: 650, transform: `scale(${toggle})`, opacity: toggle }}>
        <Card style={{ width: 640, padding: "30px 40px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 44, fontWeight: 800 }}>Opt out</div>
            <div style={{ fontSize: 30, color: C.dim, fontWeight: 600 }}>Course materials</div>
          </div>
          <div style={{ width: 150, height: 84, borderRadius: 42, background: flip > 0.5 ? C.green : "#3f3f46", position: "relative", boxShadow: flip > 0.5 ? "0 0 40px rgba(34,197,94,0.5)" : "none" }}>
            <div style={{ position: "absolute", top: 8, left: lerp(8, 74, flip), width: 68, height: 68, borderRadius: 34, background: "white" }} />
          </div>
        </Card>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- checklist
const Checklist: React.FC<VisualProps> = ({ seg, t }) => {
  const items: string[] = seg.props.items ?? [];
  return (
    <Center>
      <Card style={{ width: 820, padding: "44px 50px", transform: `translateY(${float(t, 0.5)}px)` }}>
        <div style={{ fontSize: 50, fontWeight: 900, marginBottom: 24, opacity: pop(t, 0.02) }}>
          {seg.props.title}
        </div>
        {items.map((label, i) => {
          const k = pop(t, 0.12 + i * 0.08, 0.35);
          const on = ease(t, hit(seg, i + 1) - 0.05, 0.22);
          const bump = on > 0 && on < 1 ? 1.06 : 1;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "26px 0", borderTop: `2px solid ${C.line}`, opacity: k, transform: `translateY(${(1 - k) * 20}px) scale(${bump})` }}>
              <span style={{ fontSize: 46, fontWeight: 800, color: on > 0.5 ? C.text : C.dim }}>{label}</span>
              <div style={{ width: 124, height: 68, borderRadius: 34, background: on > 0.5 ? C.green : "#3f3f46", position: "relative", boxShadow: on > 0.5 ? "0 0 30px rgba(34,197,94,0.45)" : "none" }}>
                <div style={{ position: "absolute", top: 6, left: lerp(6, 62, on), width: 56, height: 56, borderRadius: 28, background: "white" }} />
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
      <Rays t={t} color={C.blue} k={pressed ? 1 : 0.4} />
      <div style={{ transform: `scale(${pop(t, 0) * (pressed && t < click + 0.12 ? 0.94 : 1 + 0.02 * Math.sin(t * 4))})` }}>
        <div style={{ padding: "40px 110px", borderRadius: 999, background: pressed ? "#27272a" : C.blue, color: "white", fontFamily: FONT, fontWeight: 900, fontSize: 84, boxShadow: pressed ? "none" : "0 0 80px rgba(59,130,246,0.55)" }}>
          {pressed ? "✓ Following" : "+ Follow"}
        </div>
      </div>
      <svg width={70} height={90} viewBox="0 0 24 30" style={{ position: "absolute", left: cx, top: cy }}>
        <path d="M2 2 L2 24 L8 18 L12 28 L16 26 L12 17 L20 17 Z" fill="white" stroke="#111" strokeWidth={1.6} />
      </svg>
    </Center>
  );
};

// ---------------------------------------------------------------- phones: you and a friend, same item, different prices
const Phone: React.FC<{ children: React.ReactNode; tilt: number; t: number; ph: number }> = ({ children, tilt, t, ph }) => (
  <div style={{ perspective: 1800, transform: `translateY(${float(t, 0.8, ph)}px)` }}>
    <div style={{ width: 400, height: 790, borderRadius: 66, background: "#08080a", border: "3px solid #3a3a46", padding: 14, boxSizing: "border-box", boxShadow: "0 40px 90px rgba(0,0,0,0.7)", transform: `rotateY(${tilt + Math.sin(t * 0.9 + ph) * 3}deg)` }}>
      <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 52, overflow: "hidden", background: "linear-gradient(180deg,#17171d,#0f0f13)", fontFamily: FONT, color: C.text }}>
        <div style={{ position: "absolute", left: "50%", top: 14, width: 110, height: 30, marginLeft: -55, borderRadius: 15, background: "#000" }} />
        <div style={{ position: "absolute", left: 30, top: 16, fontSize: 22, fontWeight: 700 }}>9:41</div>
        {children}
      </div>
    </div>
  </div>
);

const Skeleton: React.FC<{ w: number; t: number }> = ({ w, t }) => (
  <div style={{ width: w, height: 70, borderRadius: 14, background: `linear-gradient(90deg,#24242c ${((t * 80) % 200) - 60}%,#33333d ${((t * 80) % 200) - 30}%,#24242c ${(t * 80) % 200}%)` }} />
);

const Phones: React.FC<VisualProps> = ({ seg, t }) => {
  const p = seg.props;
  const ri = seg.stepProps.findIndex((s) => s.reveal);
  const reveal = p.revealed ? 1 : ri >= 0 ? pop(t, hit(seg, ri) - 0.05, 0.35) : 0;
  const bi = seg.stepProps.findIndex((s) => s.banner);
  const li = seg.stepProps.findIndex((s) => s.leak);
  const leakAt = li >= 0 ? hit(seg, li) - 0.2 : 99;
  const LEAK = ["ZIP code", "iPhone", "2 items in cart", "searched 3x", "location", "battery 12%"];
  const banner = bi >= 0 ? ease(t, hit(seg, bi) - 0.1, 0.4) : 0;
  const screen = (who: { label: string; price: string }, mine: boolean) => (
    <div style={{ position: "absolute", inset: 0, padding: "70px 30px 0" }}>
      <div style={{ fontSize: 24, fontWeight: 800, color: C.dim, letterSpacing: 2 }}>{p.app}</div>
      <div style={{ fontSize: 56, fontWeight: 900, marginTop: 18, lineHeight: 1.05 }}>{p.item}</div>
      <div style={{ fontSize: 26, fontWeight: 600, color: C.dim, marginTop: 10 }}>{p.sub}</div>
      <div style={{ height: 2, background: C.line, margin: "34px 0" }} />
      <div style={{ fontSize: 26, fontWeight: 700, color: C.dim }}>Total</div>
      <div style={{ height: 120, display: "flex", alignItems: "center" }}>
        {reveal > 0 ? (
          <div style={{ fontSize: 104, fontWeight: 900, color: mine ? C.red : C.green, transform: `scale(${reveal})`, transformOrigin: "left", textShadow: `0 0 40px ${mine ? C.red : C.green}66` }}>{who.price}</div>
        ) : (
          <Skeleton w={260} t={t} />
        )}
      </div>
      {mine && reveal > 0 && p.diff && (
        <div style={{ transform: `scale(${pop(t, hit(seg, ri) + 0.25)})`, transformOrigin: "left" }}>
          <Pill color={C.red} style={{ fontSize: 30, background: "#2a0e0e" }}>{p.diff}</Pill>
        </div>
      )}
      <div style={{ position: "absolute", left: 30, right: 30, bottom: 40, height: 84, borderRadius: 42, background: C.blue, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, fontWeight: 800 }}>Book</div>
      {mine && banner > 0 && (
        <div style={{ position: "absolute", left: 14, right: 14, top: lerp(-260, 56, banner), padding: "20px 22px", borderRadius: 24, background: "#fef3c7", color: "#1c1406", fontSize: 27, fontWeight: 800, lineHeight: 1.25, boxShadow: "0 20px 40px rgba(0,0,0,0.6)" }}>
          {seg.stepProps[bi].banner}
        </div>
      )}
    </div>
  );
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {[p.you, p.friend].map((who: { label: string; price: string }, i: number) => (
        <div key={i} style={{ position: "absolute", left: i ? 600 : 80, top: 0, transform: `scale(${pop(t, 0.02 + i * 0.12)})` }}>
          <Phone tilt={i ? -10 : 10} t={t} ph={i * 2}>{screen(who, i === 0)}</Phone>
          {i === 0 &&
            LEAK.map((d, n) => {
              const age = t - leakAt - n * 0.18;
              if (age < 0) return null;
              const k = (age % 1.6) / 1.6;
              return (
                <div key={d} style={{ position: "absolute", left: 200 + Math.sin(n * 2.3) * 170 - 110, top: 300 - k * 420, width: 220, textAlign: "center", opacity: Math.min(1, k * 6) * (1 - k), transform: `scale(${0.8 + k * 0.4})` }}>
                  <Pill color={C.red} style={{ fontSize: 30, background: "#2a0e0e" }}>{d}</Pill>
                </div>
              );
            })}
          <div style={{ textAlign: "center", marginTop: 20, fontFamily: FONT, fontSize: 40, fontWeight: 800, color: i ? C.dim : C.text }}>{who.label}</div>
        </div>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------- data web: pieces of your data flow into your price
const SLOTS: [number, number][] = [[250, 170], [830, 170], [250, 740], [830, 740], [170, 455], [910, 455]];
const DataWeb: React.FC<VisualProps> = ({ seg, t }) => {
  const p = seg.props;
  const chips: { text: string; at: number; note?: string; noteAt?: number }[] = (p.pre ?? []).map((text: string) => ({ text, at: 0.05 }));
  seg.stepProps.forEach((s, i) => {
    if (s.chip) chips.push({ text: s.chip, at: hit(seg, i) - 0.1 });
    if (s.note && chips.length) Object.assign(chips[chips.length - 1], { note: s.note, noteAt: hit(seg, i) - 0.1 });
  });
  const shown = chips.reduce((n, c) => n + ease(t, c.at + 0.2, 0.5), 0);
  const price = Math.round(lerp(p.from, p.to, chips.length ? shown / chips.length : 0));
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg width={1080} height={900} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {chips.map((c, i) => {
          const k = ease(t, c.at + 0.05, 0.35);
          const [x, y] = SLOTS[i % SLOTS.length];
          return k > 0 ? <line key={i} x1={x} y1={y} x2={lerp(x, 540, k)} y2={lerp(y, 455, k)} stroke={C.blue} strokeWidth={6} strokeDasharray="14 12" strokeDashoffset={t * 60} opacity={0.7} /> : null;
        })}
      </svg>
      <div style={{ position: "absolute", left: 540 - 250, top: 455 - 150, transform: `scale(${pop(t, 0.02) * (1 + 0.03 * Math.sin(t * 5))})` }}>
        <Card style={{ width: 500, height: 300, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", border: `3px solid ${C.red}88`, boxShadow: "0 0 80px rgba(239,68,68,0.3)" }}>
          <div style={{ fontSize: 30, fontWeight: 800, color: C.dim, letterSpacing: 3 }}>YOUR PRICE</div>
          <div style={{ fontSize: 150, fontWeight: 900, color: C.red, fontVariantNumeric: "tabular-nums" }}>${price}</div>
        </Card>
      </div>
      {chips.map((c, i) => {
        const k = pop(t, c.at, 0.4);
        const [x, y] = SLOTS[i % SLOTS.length];
        return (
          <div key={i} style={{ position: "absolute", left: x - 210, top: y - 60, width: 420, textAlign: "center", transform: `translateY(${float(t, 0.6, i)}px) scale(${k})`, opacity: Math.min(1, k * 2) }}>
            <Card style={{ padding: "24px 24px", fontSize: 46, fontWeight: 900, border: `3px solid ${C.blue}aa` }}>{c.text}</Card>
            {c.note && (
              <div style={{ marginTop: 12, transform: `scale(${pop(t, c.noteAt ?? 99)})` }}>
                <Pill color={C.yellow} style={{ fontSize: 34, background: "#2a2106" }}>{c.note}</Pill>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------- term: a dictionary card for a new word
const Term: React.FC<VisualProps> = ({ seg, t }) => {
  const p = seg.props;
  const word: string = p.word;
  const def = ease(t, hit(seg, 0) + 0.1, 0.4);
  return (
    <Center>
      <Card style={{ width: 900, padding: "60px 60px", transform: `translateY(${float(t, 0.5)}px) rotate(${-1.5 + Math.sin(t) * 0.8}deg) scale(${pop(t, 0.02)})` }}>
        <div style={{ fontSize: 30, fontWeight: 700, color: C.dim, fontStyle: "italic" }}>{p.kind ?? "noun"}</div>
        <div style={{ fontSize: 92, fontWeight: 900, lineHeight: 1.05, marginTop: 10 }}>
          {word.split("").map((ch, i) => (
            <span key={i} style={{ opacity: ease(t, 0.1 + i * 0.03, 0.15) }}>{ch}</span>
          ))}
        </div>
        <div style={{ height: 4, width: `${def * 100}%`, background: C.blue, margin: "30px 0", borderRadius: 2 }} />
        <div style={{ fontSize: 46, fontWeight: 700, color: "#d4d4dc", opacity: def, lineHeight: 1.25 }}>{p.def}</div>
      </Card>
    </Center>
  );
};

// ---------------------------------------------------------------- doc: an official notice with names popping in and a stamp
const Doc: React.FC<VisualProps> = ({ seg, t }) => {
  const p = seg.props;
  const names: string[] = p.names ?? [];
  const si = seg.stepProps.findIndex((s) => s.stamp);
  const stamp = si >= 0 ? pop(t, hit(seg, si) - 0.05, 0.3) : 0;
  const start = hit(seg, 0) - 0.15;
  return (
    <Center>
      <div style={{ position: "relative", transform: `translate(${shake(t, si >= 0 ? hit(seg, si) : 99, 10)}px, ${float(t, 0.5)}px) perspective(1800px) rotateX(${6 + Math.sin(t * 0.7) * 3}deg) scale(${pop(t, 0.02)})` }}>
        <Card style={{ width: 900, overflow: "hidden" }}>
          <div style={{ background: "#13306b", padding: "26px 44px", fontSize: 30, fontWeight: 900, letterSpacing: 4, color: "#bfdbfe" }}>{p.header}</div>
          <div style={{ padding: "36px 44px 44px" }}>
            <div style={{ fontSize: 54, fontWeight: 900, lineHeight: 1.1 }}>{p.title}</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginTop: 34 }}>
              {names.map((n, i) => {
                const k = pop(t, start + i * 0.07, 0.3);
                return (
                  <div key={n} style={{ transform: `scale(${k})`, opacity: Math.min(1, k * 2), padding: "18px 0", borderRadius: 16, background: "#1f1f27", border: `2px solid ${C.line}`, textAlign: "center", fontSize: 34, fontWeight: 800 }}>
                    {n}
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
        {si >= 0 && <Stamp text={seg.stepProps[si].stamp} k={stamp} color={C.yellow} style={{ right: -30, bottom: 60 }} />}
      </div>
    </Center>
  );
};

// ---------------------------------------------------------------- list: rows that land one per beat (badge on the right)
const ListV: React.FC<VisualProps> = ({ seg, t }) => {
  const p = seg.props;
  const items: { label: string; badge: string; color: string; step?: number }[] = p.items ?? [];
  return (
    <Center>
      <Card style={{ width: 790, padding: "40px 46px", transform: `translateY(${float(t, 0.5)}px) rotate(${Math.sin(t * 0.6) * 1}deg)` }}>
        <div style={{ fontSize: 50, fontWeight: 900, marginBottom: 20, opacity: pop(t, 0.02) }}>{p.title}</div>
        {items.map((it, i) => {
          const at0 = it.step === undefined ? 0.1 + i * 0.08 : hit(seg, it.step) - 0.1;
          const k = pop(t, at0, 0.4);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "26px 0", borderTop: `2px solid ${C.line}`, opacity: Math.min(1, k * 2), transform: `translateX(${(1 - Math.min(1, k)) * 60}px)` }}>
              <span style={{ fontSize: 48, fontWeight: 900 }}>{it.label}</span>
              <span style={{ transform: `scale(${pop(t, at0 + 0.15, 0.35)})` }}>
                <Pill color={it.color} style={{ fontSize: 32 }}>{it.badge}</Pill>
              </span>
            </div>
          );
        })}
      </Card>
    </Center>
  );
};

export const VISUALS: Record<string, React.FC<VisualProps>> = {
  phones: Phones,
  data_web: DataWeb,
  term: Term,
  doc: Doc,
  list: ListV,
  book: BookV,
  counter: Counter,
  number: NumberV,
  slam: Slam,
  timeline: TimelineV,
  edition_drop: EditionDrop,
  compare: Compare,
  compare_bars: CompareBars,
  who_pays: WhoPays,
  share_grid: ShareGrid,
  access_code: AccessCode,
  tuition_bill: TuitionBill,
  checklist: Checklist,
  follow: Follow,
};
