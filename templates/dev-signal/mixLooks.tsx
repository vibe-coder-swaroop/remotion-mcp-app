import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { FrostGridBackground, KeynoteGridBackground, SignalSlashBackground } from "./components";
import { DEV_SIGNAL } from "./devSignalTheme";

// Background worlds ("looks") and scene transitions ("cuts") for mix videos.
const C = DEV_SIGNAL.colors;
const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type LookName = "slash" | "frost" | "keynote" | "crt" | "blueprint" | "halftone" | "spotlight";
export type CutName = "circle" | "slash" | "whip" | "zoom" | "glitch" | "blinds" | "flash";

export const isLight = (look: LookName) => look === "frost" || look === "halftone";

export const Look: React.FC<{ look: LookName; children: React.ReactNode }> = ({ look, children }) => {
  const frame = useCurrentFrame();
  if (look === "slash") return <SignalSlashBackground accentColor={C.signalAmber}>{children}</SignalSlashBackground>;
  if (look === "frost") return <FrostGridBackground>{children}</FrostGridBackground>;
  if (look === "keynote") return <KeynoteGridBackground glowY="52%">{children}</KeynoteGridBackground>;
  if (look === "crt") {
    return (
      <AbsoluteFill style={{ backgroundColor: "#04100C" }}>
        <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, rgba(52,211,153,0.22), transparent 62%)" }} />
        <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(rgba(52,211,153,0.09) 0 2px, transparent 2px 9px)", backgroundPosition: `0px ${frame * 0.8}px` }} />
        {children}
      </AbsoluteFill>
    );
  }
  if (look === "blueprint") {
    return (
      <AbsoluteFill style={{ backgroundColor: "#0B3A75" }}>
        <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.16) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.16) 2px, transparent 2px), linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)", backgroundSize: "180px 180px, 180px 180px, 36px 36px, 36px 36px", backgroundPosition: `${frame * 0.4}px 0px` }} />
        {children}
      </AbsoluteFill>
    );
  }
  if (look === "halftone") {
    return (
      <AbsoluteFill style={{ backgroundColor: "#FDE7B0" }}>
        <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(180,83,9,0.28) 5px, transparent 6px)", backgroundSize: "34px 34px", backgroundPosition: `${frame * 0.5}px ${frame * 0.5}px` }} />
        {children}
      </AbsoluteFill>
    );
  }
  const sweep = Math.sin(frame / 34) * 22;
  return (
    <AbsoluteFill style={{ backgroundColor: "#030508" }}>
      <AbsoluteFill style={{ background: `conic-gradient(from ${166 + sweep}deg at 50% -4%, transparent 0deg, rgba(56,189,248,0.34) 14deg, transparent 28deg)` }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 62%, rgba(56,189,248,0.20), transparent 46%)" }} />
      {children}
    </AbsoluteFill>
  );
};

// Wraps a scene and plays its entrance.
export const Cut: React.FC<{ cut: CutName | null; children: React.ReactNode }> = ({ cut, children }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 11], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.cubic) });
  if (!cut || p >= 1) return <AbsoluteFill>{children}</AbsoluteFill>;
  const move: React.CSSProperties =
    cut === "whip" ? { transform: `translateX(${(1 - p) * 100}%) skewX(${(1 - p) * -12}deg)`, filter: `blur(${(1 - p) * 22}px)` }
    : cut === "zoom" ? { transform: `scale(${1 + (1 - p) * 0.9})`, opacity: p, filter: `blur(${(1 - p) * 14}px)` }
    : cut === "glitch" ? { transform: `translateX(${Math.sin(frame * 2.7) * (1 - p) * 70}px)`, filter: `hue-rotate(${(1 - p) * 120}deg)` }
    : {};
  return (
    <AbsoluteFill>
      <AbsoluteFill style={move}>{children}</AbsoluteFill>
      {cut === "circle" ? <AbsoluteFill style={{ clipPath: `circle(${(1 - p) * 130}% at 20% 72%)`, background: C.signalAmber }} /> : null}
      {cut === "slash" ? <div style={{ position: "absolute", top: 0, bottom: 0, width: "130%", left: `${p * 150 - 20}%`, background: C.signalBlue, transform: "skewX(-14deg)" }} /> : null}
      {cut === "flash" ? <AbsoluteFill style={{ background: C.white, opacity: 1 - p }} /> : null}
      {cut === "glitch" ? [0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{ position: "absolute", left: Math.sin(frame * 3 + i) * 120, width: "100%", top: `${(i * 23 + frame * 11) % 100}%`, height: 18 + i * 9, background: i % 2 ? C.signalBlue : C.signalCoral, opacity: (1 - p) * 0.8 }} />
      )) : null}
      {cut === "blinds" ? Array.from({ length: 9 }, (_, i) => (
        <div key={i} style={{ position: "absolute", left: 0, right: 0, top: `${i * 11.12}%`, height: `${(1 - p) * 11.3}%`, background: C.abyss, borderBottom: `3px solid ${C.signalBlue}` }} />
      )) : null}
    </AbsoluteFill>
  );
};
