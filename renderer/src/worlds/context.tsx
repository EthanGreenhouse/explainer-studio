import React from "react";
import { at, beatState, hit, type VisualProps } from "../visuals";
import { C, Card, FONT, Pill, ease, lerp, pop } from "../ui";

// Context world: a chat transcript scrolling under a fixed-size "reading window". The AI re-reads everything inside
// the window on every message; when the chat outgrows it, the oldest messages (your first rule) fall out above.
// Beat state (carried forward): msgs (messages shown), read, window, trimmed, summary, nomem, study, memory.

const LINES: [boolean, string][] = [
  [true, "From now on, call me Captain."],
  [false, "Aye aye, Captain!"],
  [true, "Help me plan a trip to Lisbon."],
  [false, "Here's a 5-day plan. Day 1: Alfama..."],
  [true, "Cheaper hotels?"],
  [false, "Try these three near Baixa..."],
  [true, "What should I pack?"],
  [false, "Layers, comfy shoes, a rain jacket..."],
  [true, "Turn it into a checklist."],
  [false, "Passport, adapter, charger..."],
  [true, "Make day 3 shorter."],
  [false, "Done. Day 3 now ends at 4 pm."],
  [true, "Anything else I forgot?"],
  [false, "Sure thing, Sam! Don't forget..."],
];
const ROW = 110;
const BOTTOM = 800; // bottom edge of the newest message
const FIT = 6; // messages that fit in the reading window
const WIN_TOP = BOTTOM - FIT * ROW - 12;

export const ContextWorld: React.FC<VisualProps> = ({ seg, t }) => {
  const { i, cur, prev } = beatState(seg, t);
  const since = (key: string) => {
    for (let n = i; n >= 0; n--) if (seg.stepProps[n][key] !== undefined) return seg.stepProps[n][key] ? hit(seg, n) - 0.1 : -1;
    return -1;
  };
  const on = (key: string, dur = 0.45) => {
    const s = since(key);
    return s < 0 ? 0 : ease(t, s, dur);
  };
  const scroll = ease(t, at(seg, i) - 0.05, 0.9);
  const n = lerp(prev.msgs ?? 2, cur.msgs ?? 2, scroll);
  const shown = Math.ceil(n - 0.01);
  const win = on("window");
  const trimmed = on("trimmed");
  const summary = on("summary");
  const reading = cur.read ? 1 : 0;
  const phase = (t * 0.9) % 1;
  const beamY = WIN_TOP + 12 + phase * (FIT * ROW);
  const full = Math.min(1, n / FIT);
  const memory = on("memory", 0.5);
  const study = on("study", 0.4);
  const nomem = on("nomem", 0.4);
  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT }}>
      {/* transcript */}
      {LINES.slice(0, shown).map(([you, text], m) => {
        const y = BOTTOM - (n - m) * ROW;
        if (y < -120) return null;
        const appear = Math.min(1, n - m + 0.0001);
        const outside = m < n - FIT - 0.5;
        const cut = outside ? trimmed : 0;
        const rule = m === 0;
        const forgot = m === 13;
        const lit = reading && !outside && Math.abs(y + 46 - beamY) < 70 ? 1 : 0;
        return (
          <div key={m} style={{ position: "absolute", left: you ? 150 : 40, top: y + Math.sin(t * 1.6 + m) * 3, width: 500, height: 92, opacity: Math.min(1, appear * 1.5) * (1 - cut * 0.6), transform: `translateX(${(1 - Math.min(1, appear)) * (you ? 60 : -60)}px)` }}>
            <div
              style={{
                height: 92,
                borderRadius: 26,
                padding: "0 28px",
                display: "flex",
                alignItems: "center",
                fontSize: 36,
                fontWeight: 700,
                whiteSpace: "nowrap",
                overflow: "hidden",
                color: you ? "white" : C.text,
                background: you ? (cut > 0.5 ? "#33415c" : "#2563eb") : forgot ? "#3a1212" : "#23232c",
                border: rule ? `4px solid ${cut > 0.5 ? "#6b7280" : C.yellow}` : forgot ? `4px solid ${C.red}` : `2px solid ${lit ? "#93c5fd" : "transparent"}`,
                boxShadow: rule && cut < 0.5 ? "0 0 40px rgba(251,191,36,0.45)" : lit ? "0 0 30px rgba(147,197,253,0.4)" : "none",
                textDecoration: cut > 0.5 ? "line-through" : "none",
              }}
            >
              {text}
            </div>
            {rule && (
              <div style={{ position: "absolute", right: -16, top: -26, transform: `rotate(6deg)` }}>
                <Pill color={cut > 0.5 ? C.red : C.yellow} style={{ fontSize: 28, background: cut > 0.5 ? "#2a0e0e" : "#2a2106", padding: "6px 14px" }}>
                  {cut > 0.5 ? "cut" : "your first rule"}
                </Pill>
              </div>
            )}
          </div>
        );
      })}
      {/* what happens to messages outside the window */}
      {trimmed > 0 && (
        <div style={{ position: "absolute", left: 40, top: WIN_TOP + FIT * ROW + 40, transform: `scale(${pop(t, since("trimmed"))})`, transformOrigin: "left" }}>
          <Pill color={C.red} style={{ fontSize: 32, background: "#2a0e0e" }}>{summary > 0.5 ? "outside: squashed into a summary" : "outside the window"}</Pill>
        </div>
      )}
      {/* the reading window */}
      {win > 0 && (
        <div style={{ position: "absolute", left: 22, top: WIN_TOP, width: 646, height: FIT * ROW + 22, borderRadius: 32, border: `5px solid ${full >= 0.99 ? C.red : C.blue}`, boxShadow: `0 0 60px ${full >= 0.99 ? "rgba(239,68,68,0.35)" : "rgba(59,130,246,0.35)"}`, opacity: win, transform: `scale(${lerp(1.08, 1, win)})` }}>
          <div style={{ position: "absolute", left: 24, top: -24, padding: "6px 16px", borderRadius: 12, background: full >= 0.99 ? C.red : C.blue, fontSize: 28, fontWeight: 900, letterSpacing: 2, color: "white" }}>READING WINDOW</div>
        </div>
      )}
      {/* the reading beam */}
      {reading > 0 && (
        <div style={{ position: "absolute", left: 32, top: beamY, width: 626, height: 7, borderRadius: 3, background: "linear-gradient(90deg, transparent, #93c5fd, transparent)", boxShadow: "0 0 30px #93c5fd" }} />
      )}
      {/* the AI panel */}
      <div style={{ position: "absolute", left: 685, top: 140, transform: `translateY(${Math.sin(t * 1.5) * 6}px) scale(${pop(t, 0.05)})` }}>
        <Card style={{ width: 370, padding: "28px 30px" }}>
          <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: 3, color: C.dim }}>THE AI</div>
          <div style={{ fontSize: 38, fontWeight: 800, marginTop: 14, lineHeight: 1.2 }}>{reading ? "Re-reading message" : "Waiting"}</div>
          <div style={{ fontSize: 100, fontWeight: 900, color: C.blue, fontVariantNumeric: "tabular-nums", lineHeight: 1.05 }}>
            {reading ? Math.min(shown, Math.floor(phase * shown) + 1) : "-"}
            <span style={{ fontSize: 42, color: C.dim }}> / {cur.label ?? shown}</span>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: C.dim, marginTop: 14 }}>WINDOW</div>
          <div style={{ height: 22, borderRadius: 11, background: "#26262f", marginTop: 8, overflow: "hidden" }}>
            <div style={{ width: `${full * 100}%`, height: "100%", background: full >= 0.99 ? C.red : C.blue, transition: "none" }} />
          </div>
          {nomem > 0 && (
            <div style={{ marginTop: 18, transform: `scale(${nomem})`, transformOrigin: "left" }}>
              <Pill color={C.red} style={{ fontSize: 30, background: "#2a0e0e" }}>memory of this chat: none</Pill>
            </div>
          )}
          {study > 0 && (
            <div style={{ marginTop: 14, transform: `scale(${study})`, transformOrigin: "left" }}>
              <Pill color={C.yellow} style={{ fontSize: 28, background: "#2a2106" }}>"Lost in the Middle", 2023</Pill>
            </div>
          )}
        </Card>
      </div>
      {/* saved memory: a separate note */}
      {memory > 0 && (
        <div style={{ position: "absolute", left: 690, top: 620, transform: `rotate(${-3 + Math.sin(t * 1.2) * 1.5}deg) scale(${memory})`, transformOrigin: "left top" }}>
          <div style={{ width: 360, padding: "24px 26px", borderRadius: 18, background: "#fef3c7", color: "#1c1406", boxShadow: "0 30px 60px rgba(0,0,0,0.6)" }}>
            <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 2, opacity: 0.7 }}>SAVED MEMORY</div>
            <div style={{ fontSize: 38, fontWeight: 900, marginTop: 6, lineHeight: 1.2 }}>Call the user "Captain".</div>
          </div>
        </div>
      )}
      <div style={{ position: "absolute", left: 60, bottom: 0, fontSize: 22, fontWeight: 600, color: "#5c6380" }}>Illustration</div>
    </div>
  );
};
