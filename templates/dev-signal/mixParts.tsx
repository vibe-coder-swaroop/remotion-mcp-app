import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { DEV_SIGNAL } from "./devSignalTheme";

// Mascot, openers and caption styles for mix videos. All words shown come from the scene data.
const C = DEV_SIGNAL.colors;
export const DISPLAY = "'DSMontserrat', sans-serif";
export const MONO = "'DSJetBrainsMono', monospace";
const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const RED = "#F87171";

export type Box = { x: number; y: number; w: number; h: number };
export type Proof = { quote: string; stat?: string; label?: string; crossed?: string[]; box: Box };
export type Mood = "happy" | "shock" | "code" | "question";
export type OpenerName = "none" | "headline-slam" | "host" | "big-stat" | "crossed" | "terminal" | "quote-type";
export type CaptionName = "pop" | "bubble" | "slam" | "underline";
export type Word = { text: string; start: number; end: number };
export const COMMAND = /^(brew|npm|npx|pnpm|yarn|pip|uv|cargo|go|docker|git|curl|apt|winget) /;
// The brand face. Same character as PulseBot, with a talking mouth and poses.
export const Host: React.FC<{ size: number; mood: Mood; talking: boolean; wave?: boolean; point?: boolean }> = ({ size, mood, talking, wave, point }) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame * 0.11) * size * 0.022;
  const blink = frame % 82 >= 78;
  const mouth = talking ? 1.6 + Math.abs(Math.sin(frame * 0.95)) * 4.2 : 0;
  const rightArm = wave ? -115 + Math.sin(frame * 0.4) * 22 : point ? -128 + Math.sin(frame * 0.12) * 5 : 28;
  const leftArm = mood === "shock" ? 115 : -28 + Math.sin(frame * 0.11) * 6;
  const eye = mood === "shock" || mood === "question" ? C.signalAmber : mood === "code" ? C.signalMint : C.signalBlue;
  const eyes = (x: number) => {
    if (blink) return <rect x={x - 6} y={46} width={12} height={3} rx={1.5} fill={eye} />;
    if (mood === "shock") return <circle cx={x} cy={46} r={6.5} fill={eye} />;
    if (mood === "code") return <text x={x} y={52} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={17} fill={eye}>{x < 60 ? ">" : "_"}</text>;
    if (mood === "question") return <text x={x} y={53} textAnchor="middle" fontFamily={DISPLAY} fontWeight={900} fontSize={20} fill={eye}>?</text>;
    return <path d={`M${x - 7} 49 Q${x} 38 ${x + 7} 49`} stroke={eye} strokeWidth={4.2} strokeLinecap="round" fill="none" />;
  };
  const arm = (x: number, angle: number, dir: number) => (
    <g transform={`translate(${x} 92) rotate(${angle * dir})`}>
      <rect x={-4.5} y={-3} width={9} height={30} rx={4.5} fill={C.white} stroke={C.signalBlue} strokeWidth={2} />
      <circle cx={0} cy={29} r={6.5} fill={C.signalBlue} />
    </g>
  );
  return (
    <div style={{ width: size, height: size * 1.17, transform: `translateY(${bob}px)`, filter: "drop-shadow(0 22px 28px rgba(2,6,23,0.45))" }}>
      <svg viewBox="0 0 120 140" width="100%" height="100%" overflow="visible">
        <ellipse cx={60} cy={134} rx={30 - bob * 0.05} ry={4} fill={C.signalBlue} opacity={0.35} />
        <line x1={60} y1={8} x2={60} y2={22} stroke={C.signalBlue} strokeWidth={4} strokeLinecap="round" />
        <circle cx={60} cy={8} r={talking ? 6 + Math.abs(Math.sin(frame * 0.5)) * 2.5 : 6} fill={C.signalAmber} />
        {arm(38, leftArm, -1)}
        {arm(82, rightArm, 1)}
        <rect x={40} y={82} width={40} height={38} rx={15} fill={C.slateSurface} stroke={C.signalBlue} strokeWidth={3} />
        <path d="M49 96 L55 101 L49 106" stroke={C.white} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M58 106 H62 L65 97 L69 108 L72 101" stroke={C.signalBlue} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <rect x={6} y={38} width={11} height={26} rx={5.5} fill={C.signalBlue} />
        <rect x={103} y={38} width={11} height={26} rx={5.5} fill={C.signalBlue} />
        <rect x={14} y={20} width={92} height={64} rx={26} fill={C.white} stroke={C.signalBlue} strokeWidth={3.5} />
        <rect x={25} y={30} width={70} height={45} rx={15} fill={C.abyss} />
        {eyes(45)}
        {eyes(75)}
        {talking ? <ellipse cx={60} cy={64} rx={7} ry={mouth} fill={C.white} /> : <path d={mood === "shock" ? "M52 65 Q60 60 68 65" : "M51 62 Q60 69 69 62"} stroke={C.white} strokeWidth={3} strokeLinecap="round" fill="none" />}
      </svg>
    </div>
  );
};

const countUp = (stat: string, p: number) => {
  const match = /^(\d+)(\D.*)?$/.exec(stat);
  return match ? `${Math.round(Number(match[1]) * p)}${match[2] ?? ""}` : stat;
};

const Stat: React.FC<{ proof: Proof; ink: string; max: number; width: number }> = ({ proof, ink, max, width }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - 2, fps, config: { damping: 10, stiffness: 160 } });
  const count = interpolate(frame, [2, 24], [0, 1], { ...CLAMP, easing: Easing.out(Easing.cubic) });
  const stat = proof.stat!;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: Math.min(max, Math.floor(width / (stat.length * 0.7))), lineHeight: 1.05, whiteSpace: "nowrap", color: C.signalAmber, WebkitTextStroke: `3px ${C.abyss}`, textShadow: "0 0 60px rgba(245,158,11,0.45)", transform: `scale(${0.4 + s * 0.6})` }}>{countUp(stat, count)}</div>
      {proof.label ? <div style={{ maxWidth: width, textAlign: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: 44, lineHeight: 1.2, color: ink }}>{proof.label}</div> : null}
    </div>
  );
};

const Crossed: React.FC<{ words: string[] }> = ({ words }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
      {words.map((word, i) => {
        const at = 3 + i * 6;
        const s = spring({ frame: frame - at, fps, config: { damping: 11, stiffness: 190 } });
        const strike = interpolate(frame, [at + 8, at + 14], [0, 100], CLAMP);
        return (
          <div key={word} style={{ padding: "18px 40px", borderRadius: 24, background: C.abyss, border: `4px solid ${RED}`, fontFamily: MONO, fontWeight: 800, fontSize: 58, color: C.white, opacity: Math.min(1, s * 1.5), transform: `translateX(${(1 - s) * (i % 2 ? -300 : 300)}px) rotate(${(i % 2 ? 3 : -3) * s}deg)` }}>
            <span style={{ position: "relative" }}>
              {word}
              <span style={{ position: "absolute", left: 0, top: "50%", height: 9, borderRadius: 9, width: `${strike}%`, background: RED }} />
            </span>
          </div>
        );
      })}
    </div>
  );
};

const Terminal: React.FC<{ command: string; width: number; length: number }> = ({ command, width, length }) => {
  const frame = useCurrentFrame();
  const typed = command.slice(0, Math.floor(interpolate(frame, [4, length - 12], [0, command.length], CLAMP)));
  return (
    <div style={{ width, borderRadius: 26, overflow: "hidden", border: `3px solid ${C.signalMint}`, background: "#050912", boxShadow: "0 0 50px rgba(52,211,153,0.3)" }}>
      <div style={{ padding: "14px 24px", fontFamily: MONO, fontSize: 22, color: C.slate, borderBottom: "1px solid rgba(148,163,184,0.25)" }}>terminal</div>
      <div style={{ minHeight: 190, padding: 32, fontFamily: MONO, fontWeight: 700, fontSize: 42, lineHeight: 1.45, color: C.white, wordBreak: "break-word" }}>
        <span style={{ color: C.signalMint }}>$ </span>
        {typed}
        <span style={{ display: "inline-block", width: 20, height: 40, marginLeft: 4, verticalAlign: "middle", background: C.signalMint, opacity: Math.floor(frame / 8) % 2 ? 0.25 : 1 }} />
      </div>
    </div>
  );
};

// Huge words that land one after another.
const Slam: React.FC<{ text: string; ink: string; size: number; width: number; length: number }> = ({ text, ink, size, width, length }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(" ");
  const step = Math.max(2, Math.floor((length * 0.6) / words.length));
  return (
    <div style={{ width, display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: size * 0.25, fontFamily: DISPLAY, fontWeight: 900, fontSize: size, lineHeight: 1.12, textAlign: "center" }}>
      {words.map((word, i) => {
        const s = spring({ frame: frame - i * step, fps, config: { damping: 11, stiffness: 220, mass: 0.6 } });
        return (
          <span key={i} style={{ display: "inline-block", opacity: frame >= i * step ? 1 : 0, transform: `scale(${2.4 - Math.min(1.4, s * 1.4)}) rotate(${(i % 2 ? 2 : -2)}deg)`, color: i % 2 ? C.signalAmber : ink, WebkitTextStroke: i % 2 ? `3px ${C.abyss}` : undefined }}>
            {word}
          </span>
        );
      })}
    </div>
  );
};

// The moment before the page appears.
export const Opener: React.FC<{ name: OpenerName; proof?: Proof; headline: string; ink: string; vertical: boolean; length: number }> = ({ name, proof, headline, ink, vertical, length }) => {
  const width = vertical ? 840 : 1200;
  if (name === "headline-slam") return <Slam text={headline} ink={ink} size={vertical ? 128 : 120} width={width} length={length} />;
  if (!proof) return null;
  if (name === "quote-type") return <Slam text={`“${proof.quote}”`} ink={ink} size={proof.quote.length > 70 ? 58 : 76} width={width} length={length} />;
  if (name === "big-stat" && proof.stat) return <Stat proof={proof} ink={ink} max={vertical ? 330 : 260} width={width} />;
  if (name === "crossed" && proof.crossed) return <Crossed words={proof.crossed} />;
  if (name === "terminal") return <Terminal command={proof.quote} width={width} length={length} />;
  // "host": the mascot presents whatever the proof has.
  if (proof.crossed) return <Crossed words={proof.crossed.slice(0, 2)} />;
  if (proof.stat) return <Stat proof={proof} ink={ink} max={vertical ? 230 : 170} width={width} />;
  if (COMMAND.test(proof.quote)) return <Terminal command={proof.quote} width={width} length={length} />;
  return <Slam text={proof.label ?? headline} ink={ink} size={70} width={width} length={length} />;
};

export const Captions: React.FC<{ style: CaptionName; words: Word[]; ink: string; width: number; tail: "left" | "right" }> = ({ style, words, ink, width, tail }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const groups: Word[][] = [];
  for (let i = 0; i < words.length; ) {
    const size = words.length - i === 4 ? 2 : 3;
    groups.push(words.slice(i, (i += size)));
  }
  const group = [...groups].reverse().find((g) => t >= g[0].start) ?? groups[0] ?? [];
  const active = [...group].reverse().find((w) => t >= w.start) ?? group[0];
  if (!active) return null;
  const popOf = (w: Word) => spring({ frame: frame - Math.round(w.start * fps), fps, config: { damping: 10, stiffness: 240 } });
  const base: React.CSSProperties = { width, boxSizing: "border-box", display: "flex", flexWrap: "wrap", alignContent: "center", justifyContent: "center", gap: 12, fontFamily: DISPLAY, fontWeight: 900, fontSize: 52, lineHeight: 1.15, minHeight: 180 };

  if (style === "slam") {
    return (
      <div style={base}>
        <span style={{ fontSize: active.text.length > 10 ? 76 : 108, color: C.signalAmber, WebkitTextStroke: `4px ${C.abyss}`, transform: `scale(${0.6 + popOf(active) * 0.4}) rotate(-3deg)`, textShadow: "0 10px 24px rgba(2,6,23,0.5)" }}>{active.text}</span>
      </div>
    );
  }
  const bubble = style === "bubble";
  const underline = style === "underline";
  const box: React.CSSProperties = bubble
    ? { padding: "18px 22px", borderRadius: 34, background: C.white, border: `5px solid ${C.signalBlue}`, boxShadow: "0 18px 44px rgba(2,6,23,0.4)" }
    : underline ? { padding: "18px 8px" } : { padding: "16px 24px", borderRadius: 26, background: "rgba(5,9,18,0.92)" };
  return (
    <div style={{ ...base, ...box, position: "relative" }}>
      {bubble ? <div style={{ position: "absolute", [tail]: -22, top: "50%", marginTop: -14, width: 32, height: 32, background: C.white, borderLeft: tail === "left" ? `5px solid ${C.signalBlue}` : undefined, borderBottom: tail === "left" ? `5px solid ${C.signalBlue}` : undefined, borderRight: tail === "right" ? `5px solid ${C.signalBlue}` : undefined, borderTop: tail === "right" ? `5px solid ${C.signalBlue}` : undefined, transform: "rotate(45deg)" }} /> : null}
      {group.map((w, i) => {
        const on = w === active;
        const pop = on ? popOf(w) : 0;
        return (
          <span key={i} style={{ position: "relative", padding: "0 10px", borderRadius: 14, background: on && !underline ? C.signalAmber : "transparent", color: underline ? ink : on || bubble ? C.abyss : C.white, fontSize: underline ? 60 : undefined, transform: `scale(${1 + 0.08 * pop}) rotate(${on && !underline ? -2 * pop : 0}deg)` }}>
            {w.text}
            {underline && on ? <span style={{ position: "absolute", left: 6, bottom: -12, height: 12, borderRadius: 12, width: `calc(${pop * 100}% - 12px)`, background: C.signalAmber }} /> : null}
          </span>
        );
      })}
    </div>
  );
};
