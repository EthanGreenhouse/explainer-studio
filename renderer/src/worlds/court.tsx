import React from "react";
import { C, FONT, Card, Pill, ease, pop, lerp } from "../ui";
import { at, beatState, float, hit, Stamp, type VisualProps } from "../visuals";

// Court world: an AI chat (left) where a citation types itself word by word while a "next word" panel shows the
// odds it picked from, beside the court filing (right) that ends up stamped DOES NOT EXIST. Beats carry state:
// typing, cites (0-6), stamp, ask, reply, fine, bars, retype, red, conf, search.

const WORDS = ["Varghese", "v.", "China", "Southern", "Airlines,", "925", "F.3d", "1339", "(11th", "Cir.", "2019)"];
const ALTS = [
  ["Martinez", "Petersen"], ["vs.", "and"], ["Delta", "United"], ["Eastern", "Air"], ["Co.,", "Inc.,"], ["174", "905"],
  ["F.2d", "F. Supp."], ["366", "121"], ["(2d", "(D.C."], ["Cir.)", "Ct."], ["2018)", "2012)"],
];
const CASES = [
  "Varghese v. China Southern Airlines",
  "Shaboon v. Egyptair",
  "Petersen v. Iran Air",
  "Martinez v. Delta Airlines",
  "Estate of Durden v. KLM",
  "Miller v. United Airlines",
];
const prob = (n: number) => 0.42 + ((n * 37) % 30) / 100;

export const CourtWorld: React.FC<VisualProps> = ({ seg, t }) => {
  const { i, cur } = beatState(seg, t);
  const first = (key: string) => seg.stepProps.findIndex((s) => s[key] !== undefined && s[key] !== false);
  const on = (key: string) => {
    const n = first(key);
    return n >= 0 && i >= n ? n : -1;
  };

  // typing: fast the first time, slow (word by word, with the odds panel) when it retypes
  const ti = first("typing");
  const ri = on("retype");
  const typeFrom = ri >= 0 ? at(seg, ri) + 0.2 : ti >= 0 ? at(seg, ti) + 0.3 : 99;
  const rate = ri >= 0 ? 2.1 : 6;
  const typedF = Math.max(0, (t - typeFrom) * rate);
  const typed = Math.min(WORDS.length, Math.floor(typedF));
  const wordK = typedF - Math.floor(typedF);
  const curWord = Math.min(WORDS.length - 1, typed);

  const citesN: number = cur.cites ?? 0;
  const citesAt = first("cites") >= 0 ? hit(seg, first("cites")) - 0.15 : 99;
  const si = on("stamp");
  const stamp = si >= 0 ? pop(t, hit(seg, si) - 0.05, 0.3) : 0;
  const ask = on("ask") >= 0 ? pop(t, hit(seg, on("ask")) - 0.2) : 0;
  const reply = on("reply") >= 0 ? pop(t, hit(seg, on("reply")) - 0.1) : 0;
  const fine = on("fine") >= 0 ? pop(t, hit(seg, on("fine")) - 0.05, 0.35) : 0;
  const bars = on("bars") >= 0 ? pop(t, hit(seg, on("bars")) - 0.1) : 0;
  const red = on("red") >= 0 ? ease(t, hit(seg, on("red")) - 0.05, 0.3) : 0;
  const conf = on("conf") >= 0 ? ease(t, hit(seg, on("conf")) - 0.1, 0.7) : 0;
  const search = on("search") >= 0 ? ease(t, hit(seg, on("search")) - 0.1, 0.3) : 0;
  const nomatch = on("search") >= 0 ? pop(t, hit(seg, on("search")) + 1.4) : 0;

  const bubble = (text: React.ReactNode, mine: boolean, k: number, extra?: React.CSSProperties) =>
    k > 0 ? (
      <div style={{ display: "flex", justifyContent: mine ? "flex-end" : "flex-start", marginTop: 16, transform: `scale(${k})`, transformOrigin: mine ? "right" : "left" }}>
        <div style={{ maxWidth: 400, padding: "16px 20px", borderRadius: 22, background: mine ? C.blue : "#26262f", fontSize: 26, fontWeight: 700, lineHeight: 1.3, ...extra }}>{text}</div>
      </div>
    ) : null;

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {/* the chat */}
      <div style={{ position: "absolute", left: 40, top: 30, transform: `translateY(${float(t, 0.4)}px)` }}>
        <Card style={{ width: 520, height: 600, padding: "22px 24px", boxSizing: "border-box", overflow: "hidden", position: "relative" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 3, color: C.dim }}>AI CHAT</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 20, fontWeight: 800, color: search > 0.5 ? C.green : C.dim }}>
              Search the web
              <div style={{ width: 62, height: 34, borderRadius: 17, background: search > 0.5 ? C.green : "#3f3f46", position: "relative" }}>
                <div style={{ position: "absolute", top: 4, left: lerp(4, 32, search), width: 26, height: 26, borderRadius: 13, background: "white" }} />
              </div>
            </div>
          </div>
          <div style={{ transform: `translateY(${-search * 190}px)` }}>
          {bubble("Find cases where an airline was sued over an injury.", true, pop(t, 0.05))}
          {ti >= 0 && t > typeFrom - 0.2 &&
            bubble(
              <span>
                {WORDS.slice(0, typed).map((w, n) => (
                  <span key={n} style={{ color: red > 0.5 ? "#fca5a5" : C.text, textDecoration: red > 0.5 ? "line-through" : "none" }}>{w} </span>
                ))}
                {typed < WORDS.length && <span style={{ opacity: Math.floor(t * 3) % 2 ? 1 : 0.2, color: C.blue }}>▍</span>}
              </span>,
              false,
              1,
              { border: red > 0.5 ? `2px solid ${C.red}` : "2px solid transparent", minHeight: 60 },
            )}
          {conf > 0 && (
            <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 12, fontSize: 20, fontWeight: 800, color: C.dim }}>
              SOUNDS SURE
              <div style={{ flex: 1, height: 14, borderRadius: 7, background: "#26262f", overflow: "hidden" }}>
                <div style={{ width: `${conf * 100}%`, height: "100%", background: C.yellow }} />
              </div>
              <span style={{ color: C.yellow }}>{Math.round(conf * 100)}%</span>
            </div>
          )}
          {bubble("Are these cases real?", true, ask)}
          {bubble("Yes. They're real and can be found in reputable legal databases.", false, reply)}
          {search > 0 && (
            <div style={{ marginTop: 16, padding: "14px 18px", borderRadius: 18, background: "#14141a", border: `2px solid ${nomatch > 0.5 ? C.red : C.line}`, fontSize: 24, fontWeight: 800, opacity: search }}>
              {nomatch > 0.5 ? <span style={{ color: C.red }}>✕ No court record found</span> : <span style={{ color: C.dim }}>Searching court records{".".repeat(1 + (Math.floor(t * 3) % 3))}</span>}
            </div>
          )}
          </div>
        </Card>
      </div>

      {/* the next-word panel */}
      {bars > 0 && (
        <div style={{ position: "absolute", left: 40, top: 650, transform: `scale(${bars})`, transformOrigin: "top left" }}>
          <Card style={{ width: 520, padding: "18px 24px", border: `3px solid ${C.blue}88` }}>
            <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 3, color: C.blue }}>NEXT WORD, BY ODDS</div>
            {[WORDS[curWord], ...ALTS[curWord]].map((w, n) => {
              const p = n === 0 ? prob(curWord) : n === 1 ? (1 - prob(curWord)) * 0.62 : (1 - prob(curWord)) * 0.38;
              const grow = ease(wordK, 0, 0.5);
              const chosen = n === 0 && wordK > 0.6;
              return (
                <div key={n} style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 10 }}>
                  <div style={{ width: 150, fontSize: 26, fontWeight: 800, color: chosen ? C.text : C.dim, fontFamily: "Consolas, monospace" }}>{w}</div>
                  <div style={{ flex: 1, height: 24, borderRadius: 12, background: "#22222a", overflow: "hidden" }}>
                    <div style={{ width: `${p * 100 * (0.3 + 0.7 * grow)}%`, height: "100%", borderRadius: 12, background: n === 0 ? C.blue : "#4b4b58", boxShadow: chosen ? `0 0 20px ${C.blue}` : "none" }} />
                  </div>
                  <div style={{ width: 60, fontSize: 22, fontWeight: 800, color: C.dim, textAlign: "right" }}>{Math.round(p * 100)}%</div>
                </div>
              );
            })}
          </Card>
        </div>
      )}

      {/* the court filing */}
      <div style={{ position: "absolute", left: 600, top: 40, transform: `translateY(${float(t, 0.5, 2)}px) rotate(${1.5 + Math.sin(t * 0.6)}deg)` }}>
        <div style={{ position: "relative", width: 440, height: 800, padding: "34px 34px", boxSizing: "border-box", borderRadius: 10, background: "#f6f5f0", color: "#18181b", fontFamily: FONT, boxShadow: "0 40px 90px rgba(0,0,0,0.7)" }}>
          <div style={{ fontSize: 18, fontWeight: 900, letterSpacing: 2, textAlign: "center" }}>UNITED STATES DISTRICT COURT</div>
          <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: 2, textAlign: "center", color: "#52525b" }}>SOUTHERN DISTRICT OF NEW YORK</div>
          <div style={{ fontSize: 30, fontWeight: 900, textAlign: "center", marginTop: 18 }}>Mata v. Avianca, Inc.</div>
          <div style={{ height: 2, background: "#d4d4d8", margin: "18px 0" }} />
          {[0.9, 1, 0.8, 0.95, 0.7].map((w, n) => <div key={n} style={{ height: 10, width: `${w * 100}%`, borderRadius: 5, background: "#d4d4d8", marginTop: 10 }} />)}
          <div style={{ fontSize: 20, fontWeight: 900, marginTop: 26, letterSpacing: 1 }}>CASES CITED</div>
          {CASES.map((c, n) => {
            const k = n < citesN ? pop(t, citesAt + n * 0.12, 0.3) : 0;
            return (
              <div key={c} style={{ marginTop: 12, fontSize: 22, fontWeight: 700, fontStyle: "italic", opacity: Math.min(1, k * 2), transform: `translateX(${(1 - Math.min(1, k)) * 30}px)`, color: stamp > 0.5 ? "#a1a1aa" : "#18181b", textDecoration: stamp > 0.5 ? "line-through" : "none" }}>
                {c}
              </div>
            );
          })}
          {fine > 0 && (
            <div style={{ position: "absolute", left: 34, bottom: 34, transform: `scale(${fine})`, transformOrigin: "left" }}>
              <Pill color="#b91c1c" style={{ background: "#fee2e2", fontSize: 28 }}>Fine: $5,000 each lawyer</Pill>
            </div>
          )}
          <Stamp text="DOES NOT EXIST" k={stamp} style={{ left: 20, top: 470, fontSize: 56 }} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 40, bottom: -2, fontFamily: FONT, fontSize: 20, fontWeight: 600, color: "#5c6380" }}>Illustration · cases from the Mata v. Avianca sanctions order (2023)</div>
    </div>
  );
};
