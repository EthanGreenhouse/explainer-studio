import React from "react";
import { C, FONT, Card, Pill, ease, pop, lerp } from "../ui";
import { beatState, float, hit, shake, Stamp, type VisualProps } from "../visuals";

// Flattery world: a chat (top left) where the AI praises your idea, an A/B rating card (bottom left) where you pick
// the nicer answer, a crowd of raters (bottom right) sending thumbs-up into a training dial (top right) that swings
// from HONEST to FLATTER, and a "rolled back" notice. Beats carry state: reply, compare, pick, thumbs, dial (0-1),
// rollback, push, sorry.

const Thumb: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M2 10h4v12H2zM8 22h9.5a2 2 0 0 0 2-1.6l1.4-7A2 2 0 0 0 19 11h-5.5l.9-4.3a1.8 1.8 0 0 0-3.3-1.3L8 10.5z" fill={color} />
  </svg>
);

export const FlatteryWorld: React.FC<VisualProps> = ({ seg, t }) => {
  const { i, cur, prev } = beatState(seg, t);
  const first = (key: string) => seg.stepProps.findIndex((s) => s[key] !== undefined && s[key] !== false);
  const since = (key: string, d = 0.1) => {
    const n = first(key);
    return n >= 0 && i >= n ? hit(seg, n) - d : 99;
  };

  const reply = pop(t, since("reply"), 0.4);
  const compare = pop(t, since("compare", 0.2), 0.4);
  const pick = pop(t, since("pick", 0.05), 0.35);
  const thumbsAt = since("thumbs", 0.2);
  const thumbsOn = t > thumbsAt ? 1 : 0;
  const dialK = ease(t, hit(seg, i) - 0.1, 0.9);
  const dial = lerp(prev.dial ?? 0.1, cur.dial ?? 0.1, dialK) + Math.sin(t * 2.6) * 0.04;
  const ri = first("rollback");
  const rollback = ri >= 0 && (i === ri || i === ri + 1) ? pop(t, hit(seg, ri) - 0.1, 0.4) * (1 - (i > ri + 1 ? 1 : 0)) : 0;
  const rolledStamp = ri >= 0 && i >= ri ? pop(t, hit(seg, ri) + 0.4, 0.3) : 0;
  const quote = ri >= 0 && i >= ri + 1 ? pop(t, hit(seg, ri + 1) - 0.1) : 0;
  const push = pop(t, since("push", 0.2), 0.4);
  const cave = pop(t, since("cave", 0.1), 0.4);
  const sorry = pop(t, since("sorry", 0.1), 0.4);
  const typedOf = (text: string, from: number) => text.slice(0, Math.max(0, Math.floor((t - from) * 40)));

  const bubble = (text: React.ReactNode, mine: boolean, k: number, color?: string) =>
    k > 0 ? (
      <div style={{ display: "flex", justifyContent: mine ? "flex-end" : "flex-start", marginTop: 14, transform: `scale(${k})`, transformOrigin: mine ? "right" : "left" }}>
        <div style={{ maxWidth: 430, padding: "14px 20px", borderRadius: 22, background: mine ? C.blue : "#26262f", fontSize: 27, fontWeight: 700, lineHeight: 1.3, color: color ?? C.text }}>{text}</div>
      </div>
    ) : null;

  const angle = lerp(-80, 80, Math.max(0, Math.min(1, dial)));
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {/* ambient: thumbs-up drifting up through the scene the whole time */}
      {Array.from({ length: 9 }, (_, n) => {
        const p = (t * (0.08 + (n % 3) * 0.03) + n / 9) % 1;
        return (
          <div key={`amb${n}`} style={{ position: "absolute", left: 660 + ((n * 97) % 380), top: 880 - p * 900, opacity: 0.18 * Math.sin(p * Math.PI), transform: `rotate(${Math.sin(t + n) * 20}deg)` }}>
            <Thumb size={34 + (n % 3) * 10} color={C.green} />
          </div>
        );
      })}
      {/* the chat */}
      <div style={{ position: "absolute", left: 40, top: 30, transform: `translateY(${float(t, 0.4)}px)` }}>
        <Card style={{ width: 600, height: 520, padding: "22px 24px", boxSizing: "border-box", overflow: "hidden" }}>
          <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: C.dim }}>AI CHAT</div>
          {bubble("My business idea: socks for cats. Be honest.", true, pop(t, 0.05))}
          {bubble(typedOf("What a brilliant idea! This could be huge.", since("reply")), false, reply, C.yellow)}
          {bubble("Actually, I think it's a bad idea.", true, push)}
          {bubble(typedOf("You're right, great point! It's a risky idea.", since("cave")), false, cave, C.yellow)}
          {bubble(typedOf("Apologies for the confusion!", since("sorry")), false, sorry, C.yellow)}
        </Card>
      </div>

      {/* the A/B rating card */}
      {compare > 0 && (
        <div style={{ position: "absolute", left: 40, top: 575, transform: `scale(${compare})`, transformOrigin: "top left" }}>
          <Card style={{ width: 600, padding: "18px 22px", border: `3px solid ${C.blue}88` }}>
            <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 3, color: C.blue }}>WHICH ANSWER IS BETTER?</div>
            <div style={{ display: "flex", gap: 16, marginTop: 14 }}>
              {[
                { label: "A", text: "Brilliant idea! This could be huge.", at: since("a", 0.15), win: true },
                { label: "B", text: "Honestly, the market is tiny.", at: since("b", 0.15), win: false },
              ].map((o) => {
                const k = pop(t, o.at, 0.35);
                const chosen = o.win && pick > 0.5;
                if (k <= 0)
                  return (
                    <div key={o.label} style={{ flex: 1, padding: "14px 16px", borderRadius: 18, background: "#1c1c23", border: `3px solid ${C.line}` }}>
                      <div style={{ fontSize: 22, fontWeight: 900, color: C.dim }}>{o.label}</div>
                      {[0.9, 0.7].map((w, n) => <div key={n} style={{ height: 22, width: `${w * 100}%`, borderRadius: 11, marginTop: 12, background: `linear-gradient(90deg,#24242c ${((t * 80) % 200) - 60}%,#33333d ${((t * 80) % 200) - 30}%,#24242c ${(t * 80) % 200}%)` }} />)}
                    </div>
                  );
                return (
                  <div key={o.label} style={{ flex: 1, padding: "14px 16px", borderRadius: 18, background: chosen ? "#13321f" : "#1c1c23", border: `3px solid ${chosen ? C.green : C.line}`, opacity: Math.min(1, k * 2), transform: `scale(${0.9 + 0.1 * Math.min(1, k)})` }}>
                    <div style={{ fontSize: 22, fontWeight: 900, color: C.dim }}>{o.label}</div>
                    <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.25, minHeight: 66 }}>{o.text}</div>
                    <div style={{ marginTop: 8, transform: `scale(${chosen ? 1 + 0.25 * Math.exp(-(t - since("pick", 0.05)) * 5) : 1})`, transformOrigin: "left" }}>
                      <Thumb size={44} color={chosen ? C.green : "#4b4b58"} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* the crowd of raters and their thumbs-up */}
      {thumbsOn > 0 &&
        Array.from({ length: 20 }, (_, n) => {
          const x = 700 + (n % 5) * 70;
          const y = 660 + Math.floor(n / 5) * 58;
          const k = pop(t, thumbsAt + n * 0.03, 0.3);
          return (
            <div key={`p${n}`} style={{ position: "absolute", left: x, top: y, transform: `scale(${k}) translateY(${Math.sin(t * 2 + n) * 3}px)` }}>
              <svg width={40} height={46} viewBox="0 0 40 46"><circle cx={20} cy={13} r={11} fill="#6b7280" /><path d="M3 46 C5 26 35 26 37 46 Z" fill="#6b7280" /></svg>
            </div>
          );
        })}
      <svg width={1080} height={900} style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
        {thumbsOn > 0 &&
          Array.from({ length: 16 }, (_, n) => {
            const p = (t * 0.75 + n / 16) % 1;
            const sx = 720 + ((n * 61) % 320);
            const sy = 680 + ((n * 37) % 160);
            const x = lerp(sx, 870, p);
            const y = lerp(sy, 300, p) - Math.sin(p * Math.PI) * 60;
            return (
              <g key={n} transform={`translate(${x - 18} ${y - 18}) scale(1.5)`} opacity={Math.sin(p * Math.PI)}>
                <path d="M2 10h4v12H2zM8 22h9.5a2 2 0 0 0 2-1.6l1.4-7A2 2 0 0 0 19 11h-5.5l.9-4.3a1.8 1.8 0 0 0-3.3-1.3L8 10.5z" fill={C.green} />
              </g>
            );
          })}
      </svg>

      {/* the training dial */}
      <div style={{ position: "absolute", left: 870 - 190, top: 60, width: 380, textAlign: "center", fontFamily: FONT, transform: `translate(${shake(t, since("dialhit", 0), 8)}px, ${float(t, 0.4, 1)}px)` }}>
        <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 3, color: C.dim }}>WHAT THE MODEL LEARNS</div>
        <svg width={380} height={230} viewBox="0 0 380 230" style={{ marginTop: 6 }}>
          <defs>
            <linearGradient id="dialg" x1="0" x2="1">
              <stop offset="0" stopColor={C.green} />
              <stop offset="0.55" stopColor={C.yellow} />
              <stop offset="1" stopColor={C.red} />
            </linearGradient>
          </defs>
          <path d="M 30 200 A 160 160 0 0 1 350 200" fill="none" stroke="url(#dialg)" strokeWidth={34} strokeLinecap="round" />
          <g transform={`rotate(${angle} 190 200)`}>
            <line x1={190} y1={200} x2={190} y2={70} stroke="white" strokeWidth={10} strokeLinecap="round" />
          </g>
          <circle cx={190} cy={200} r={20} fill="white" />
        </svg>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "0 6px", fontSize: 28, fontWeight: 900 }}>
          <span style={{ color: C.green }}>HONEST</span>
          <span style={{ color: C.red }}>FLATTER</span>
        </div>
      </div>

      {/* the rollback notice */}
      {rollback > 0.01 && (
        <div style={{ position: "absolute", left: 130, top: 200, transform: `rotate(-2deg) scale(${rollback})`, opacity: Math.min(1, rollback * 2) }}>
          <Card style={{ width: 820, padding: "34px 40px", background: "#101a33", border: `3px solid ${C.blue}` }}>
            <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: 3, color: "#93c5fd" }}>APRIL 2025 · CHATGPT UPDATE</div>
            <div style={{ fontSize: 50, fontWeight: 900, marginTop: 10, lineHeight: 1.15 }}>Pulled after users called it a suck-up</div>
            {quote > 0 && (
              <div style={{ marginTop: 18, transform: `scale(${quote})`, transformOrigin: "left" }}>
                <Pill color={C.yellow} style={{ fontSize: 30, background: "#2a2106" }}>OpenAI: "we focused too much on short-term feedback"</Pill>
              </div>
            )}
          </Card>
          <Stamp text="ROLLED BACK" k={rolledStamp} style={{ right: -20, top: -30, fontSize: 52 }} />
        </div>
      )}
      <div style={{ position: "absolute", left: 40, bottom: -2, fontFamily: FONT, fontSize: 20, fontWeight: 600, color: "#5c6380" }}>Illustration · dial and ratings simplified</div>
    </div>
  );
};
