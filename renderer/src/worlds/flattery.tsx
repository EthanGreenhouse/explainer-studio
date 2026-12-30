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
      <div style={{ maxHeight: Math.min(1, k) * 260, overflow: "visible", display: "flex", justifyContent: mine ? "flex-end" : "flex-start", marginTop: 18 * Math.min(1, k), transform: `scale(${k})`, transformOrigin: mine ? "right" : "left" }}>
        <div style={{ maxWidth: 680, padding: "18px 28px", borderRadius: 30, background: mine ? C.blue : "#26262f", fontSize: 40, fontWeight: 800, lineHeight: 1.25, color: color ?? C.text }}>{text}</div>
      </div>
    ) : null;

  // the chat card grows with the thread (like a real chat), up to its full height
  const chatH = Math.min(570, 120 + [1, Math.min(1, reply), Math.min(1, push), Math.min(1, cave), Math.min(1, sorry)].reduce((a, k, n) => a + k * (n === 4 ? 104 : 154), 0));
  // layout (box coords; the frame shows y 0..1370 at zoom 1): raters + dial on top, the chat in the middle, A/B card at the bottom
  const DX = 790, DY = 250; // dial pivot
  const angle = lerp(-80, 80, Math.max(0, Math.min(1, dial)));
  const crowd = Array.from({ length: 18 }, (_, n) => ({ x: 90 + (n % 6) * 68, y: 70 + Math.floor(n / 6) * 74 }));
  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT }}>
      {/* ambient: thumbs-up drifting up through the scene the whole time */}
      {Array.from({ length: 10 }, (_, n) => {
        const p = (t * (0.07 + (n % 3) * 0.03) + n / 10) % 1;
        return (
          <div key={`amb${n}`} style={{ position: "absolute", left: 40 + ((n * 211) % 1000), top: 1340 - p * 1400, opacity: 0.14 * Math.sin(p * Math.PI), transform: `rotate(${Math.sin(t + n) * 20}deg)` }}>
            <Thumb size={40 + (n % 3) * 14} color={C.green} />
          </div>
        );
      })}

      {/* the raters: waiting grey, then each one lights up and votes */}
      <div style={{ position: "absolute", left: 90, top: 0, fontSize: 24, fontWeight: 900, letterSpacing: 3, color: thumbsOn ? C.green : C.dim }}>PEOPLE RATING ANSWERS</div>
      {crowd.map((c, n) => {
        const k = pop(t, thumbsAt + n * 0.04, 0.3);
        return (
          <div key={`p${n}`} style={{ position: "absolute", left: c.x, top: c.y, transform: `translateY(${Math.sin(t * 2 + n) * 3 - k * 6}px) scale(${1 + 0.12 * Math.min(1, k)})` }}>
            <svg width={52} height={60} viewBox="0 0 40 46"><circle cx={20} cy={13} r={11} fill={k > 0.5 ? "#9ca3af" : "#3a3a46"} /><path d="M3 46 C5 26 35 26 37 46 Z" fill={k > 0.5 ? "#9ca3af" : "#3a3a46"} /></svg>
            {k > 0 && <div style={{ position: "absolute", left: 30, top: -14, transform: `scale(${k})` }}><Thumb size={28} color={C.green} /></div>}
          </div>
        );
      })}
      <svg width={1080} height={1370} style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
        {thumbsOn > 0 &&
          Array.from({ length: 14 }, (_, n) => {
            const p = (t * 0.8 + n / 14) % 1;
            const c = crowd[(n * 5) % crowd.length];
            const x = lerp(c.x + 26, DX, p);
            const y = lerp(c.y, DY - 60, p) - Math.sin(p * Math.PI) * 110;
            return (
              <g key={n} transform={`translate(${x - 20} ${y - 20}) scale(1.7)`} opacity={Math.sin(p * Math.PI)}>
                <path d="M2 10h4v12H2zM8 22h9.5a2 2 0 0 0 2-1.6l1.4-7A2 2 0 0 0 19 11h-5.5l.9-4.3a1.8 1.8 0 0 0-3.3-1.3L8 10.5z" fill={C.green} />
              </g>
            );
          })}
      </svg>

      {/* the training dial */}
      <div style={{ position: "absolute", left: DX - 240, top: -10, width: 480, textAlign: "center", transform: `translate(${shake(t, since("dialhit", 0), 10)}px, ${float(t, 0.3, 1)}px)` }}>
        <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: 3, color: C.dim }}>WHAT THE MODEL LEARNS</div>
        <svg width={440} height={250} viewBox="0 0 380 216" style={{ marginTop: 4 }}>
          <defs>
            <linearGradient id="dialg" x1="0" x2="1">
              <stop offset="0" stopColor={C.green} />
              <stop offset="0.55" stopColor={C.yellow} />
              <stop offset="1" stopColor={C.red} />
            </linearGradient>
          </defs>
          <path d="M 30 196 A 160 160 0 0 1 350 196" fill="none" stroke="url(#dialg)" strokeWidth={34} strokeLinecap="round" />
          <g transform={`rotate(${angle} 190 196)`}>
            <line x1={190} y1={196} x2={190} y2={66} stroke="white" strokeWidth={10} strokeLinecap="round" />
          </g>
          <circle cx={190} cy={196} r={20} fill="white" />
        </svg>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "0 10px", fontSize: 34, fontWeight: 900 }}>
          <span style={{ color: C.green }}>HONEST</span>
          <span style={{ color: C.red }}>FLATTER</span>
        </div>
      </div>

      {/* the chat: newest message at the bottom, older ones scroll up and out */}
      <div style={{ position: "absolute", left: 60, top: 370, transform: `translateY(${float(t, 0.3)}px)` }}>
        <Card style={{ width: 960, height: chatH, padding: "24px 30px", boxSizing: "border-box", overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: 3, color: C.dim, flexShrink: 0 }}>AI CHAT</div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", overflow: "hidden" }}>
            {bubble("My business idea: socks for cats. Be honest.", true, pop(t, 0.05))}
            {bubble(typedOf("What a brilliant idea! This could be huge.", since("reply")), false, reply, C.yellow)}
            {bubble("Actually, I think it's a bad idea.", true, push)}
            {bubble(typedOf("You're right, great point! It's a risky idea.", since("cave")), false, cave, C.yellow)}
            {bubble(typedOf("Apologies for the confusion!", since("sorry")), false, sorry, C.yellow)}
          </div>
        </Card>
      </div>

      {/* the A/B rating card: placeholder outline until it opens */}
      <div style={{ position: "absolute", left: 60, top: 980 }}>
        {compare <= 0 && <div style={{ width: 960, height: 330, borderRadius: 28, border: `3px dashed ${C.line}`, opacity: 0.5 }} />}
        {compare > 0 && (
          <div style={{ transform: `scale(${compare})`, transformOrigin: "top center" }}>
            <Card style={{ width: 960, padding: "22px 26px", boxSizing: "border-box", border: `3px solid ${C.blue}88` }}>
              <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: 3, color: C.blue }}>WHICH ANSWER IS BETTER?</div>
              <div style={{ display: "flex", gap: 20, marginTop: 16 }}>
                {[
                  { label: "A", text: "Brilliant idea! This could be huge.", at: since("a", 0.15), win: true },
                  { label: "B", text: "Honestly, the market is tiny.", at: since("b", 0.15), win: false },
                ].map((o) => {
                  const k = pop(t, o.at, 0.35);
                  const chosen = o.win && pick > 0.5;
                  if (k <= 0)
                    return (
                      <div key={o.label} style={{ flex: 1, padding: "16px 20px", borderRadius: 22, background: "#1c1c23", border: `3px solid ${C.line}` }}>
                        <div style={{ fontSize: 28, fontWeight: 900, color: C.dim }}>{o.label}</div>
                        {[0.9, 0.7, 0.5].map((w, n) => <div key={n} style={{ height: 28, width: `${w * 100}%`, borderRadius: 14, marginTop: 14, background: `linear-gradient(90deg,#24242c ${((t * 80) % 200) - 60}%,#33333d ${((t * 80) % 200) - 30}%,#24242c ${(t * 80) % 200}%)` }} />)}
                      </div>
                    );
                  return (
                    <div key={o.label} style={{ flex: 1, padding: "16px 20px", borderRadius: 22, background: chosen ? "#13321f" : "#1c1c23", border: `3px solid ${chosen ? C.green : C.line}`, opacity: Math.min(1, k * 2), transform: `scale(${0.9 + 0.1 * Math.min(1, k)})` }}>
                      <div style={{ fontSize: 28, fontWeight: 900, color: C.dim }}>{o.label}</div>
                      <div style={{ fontSize: 38, fontWeight: 800, lineHeight: 1.2, minHeight: 92 }}>{o.text}</div>
                      <div style={{ marginTop: 10, transform: `scale(${chosen ? 1 + 0.3 * Math.exp(-(t - since("pick", 0.05)) * 5) : 1})`, transformOrigin: "left" }}>
                        <Thumb size={60} color={chosen ? C.green : "#4b4b58"} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* the rollback notice, over the chat */}
      {rollback > 0.01 && (
        <div style={{ position: "absolute", left: 70, top: 420, transform: `rotate(-2deg) scale(${rollback})`, opacity: Math.min(1, rollback * 2) }}>
          <Card style={{ width: 940, padding: "38px 44px", boxSizing: "border-box", background: "#101a33", border: `3px solid ${C.blue}` }}>
            <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: 3, color: "#93c5fd" }}>APRIL 2025 · CHATGPT UPDATE</div>
            <div style={{ fontSize: 60, fontWeight: 900, marginTop: 12, lineHeight: 1.12 }}>Pulled after users called it a suck-up</div>
            {quote > 0 && (
              <div style={{ marginTop: 22, transform: `scale(${quote})`, transformOrigin: "left" }}>
                <Pill color={C.yellow} style={{ fontSize: 32, background: "#2a2106" }}>OpenAI: "we focused too much on short-term feedback"</Pill>
              </div>
            )}
          </Card>
          <Stamp text="ROLLED BACK" k={rolledStamp} style={{ right: -10, top: -40, fontSize: 60 }} />
        </div>
      )}
      <div style={{ position: "absolute", left: 60, top: 1330, fontSize: 22, fontWeight: 600, color: "#5c6380" }}>Illustration · dial and ratings simplified</div>
    </div>
  );
};
