import React, { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { DEV_SIGNAL, type DevSignalPillar } from "./devSignalTheme";
import {
  DevSignalLogoMark,
  FrostGridBackground,
  HalftoneCorner,
  KeynoteGridBackground,
  PixelSparkBurst,
  PulseBot,
  SignalSlashBackground,
} from "./components";
import { FONTS, SCENES, SERIES } from "./data";

const C = DEV_SIGNAL.colors;
const DISPLAY = "'DSMontserrat', sans-serif";
const MONO = "'DSJetBrainsMono', monospace";

type Tone = "blue" | "amber" | "coral" | "mint" | "slate";
type Layout =
  | "chapter-slam"
  | "proof-spotlight"
  | "architecture-flow"
  | "benchmark-flip"
  | "roadmap-agenda"
  | "cta-outro"
  | "hook-stat"
  | "light-cards"
  | "flow"
  | "vs-split"
  | "checklist"
  | "screenshot";

type CompareBar = {
  label: string;
  valueLabel?: string;
  detail?: string;
  ratio?: number;
  tone?: Tone;
};

type SceneVisual = {
  layout?: Layout;
  kicker?: string;
  pillar?: DevSignalPillar;
  eyebrow?: string;
  lineOne?: string;
  lineTwo?: string;
  statValue?: string;
  statLabel?: string;
  accent?: "blue" | "amber" | "coral" | "mint";
  mood?: "happy" | "shock" | "code" | "question";
  badge?: string;
  windowTag?: string;
  highlightLabel?: string;
  highlightText?: string;
  tags?: string[];
  captionPrefix?: string;
  captionHighlight?: string;
  captionSuffix?: string;
  activeIndex?: number;
  dangerIndex?: number;
  cards?: Array<{
    tag?: string;
    title: string;
    subtitle?: string;
    tone?: Tone;
    pillar?: DevSignalPillar;
  }>;
  vsLeft?: { label: string; title: string; detail: string };
  vsRight?: { label: string; title: string; detail: string };
  compareTop?: CompareBar;
  compareBottom?: CompareBar;
  resultBadge?: string;
  resultLabel?: string;
  note?: string;
  steps?: string[];
  checklist?: string[];
  hideProof?: boolean;
  showEndCta?: boolean;
  ctaHeadlineTop?: string;
  ctaHeadlineAccent?: string;
  ctaHeadlineBottom?: string;
  ctaText?: string;
};

type CanonicalLayout =
  | "chapter-slam"
  | "proof-spotlight"
  | "architecture-flow"
  | "benchmark-flip"
  | "roadmap-agenda"
  | "cta-outro"
  | "screenshot";

const TONE_MAP: Record<Tone, { main: string; soft: string; glow: string; ink: string; border: string }> = {
  blue: { main: C.signalBlue, soft: "rgba(56,189,248,0.14)", glow: "rgba(56,189,248,0.38)", ink: C.abyss, border: C.signalBlue },
  amber: { main: C.signalAmber, soft: "rgba(245,158,11,0.15)", glow: "rgba(245,158,11,0.36)", ink: C.abyss, border: C.signalAmber },
  coral: { main: C.signalCoral, soft: "rgba(251,113,133,0.18)", glow: "rgba(251,113,133,0.4)", ink: C.abyss, border: "#FDA4AF" },
  mint: { main: C.signalMint, soft: "rgba(52,211,153,0.15)", glow: "rgba(52,211,153,0.35)", ink: C.abyss, border: C.signalMint },
  slate: { main: C.slate, soft: "rgba(148,163,184,0.16)", glow: "rgba(148,163,184,0.24)", ink: C.abyss, border: C.frostBorder },
};

const DEFAULT_LAYOUTS: CanonicalLayout[] = [
  "chapter-slam",
  "proof-spotlight",
  "architecture-flow",
  "benchmark-flip",
  "roadmap-agenda",
];

const PILLAR_ORDER: DevSignalPillar[] = ["EXPLORE", "BUILD", "AUTOMATE", "LEARN"];

function canonicalLayout(layout: Layout | undefined, index: number): CanonicalLayout {
  switch (layout) {
    case "chapter-slam":
    case "hook-stat":
      return "chapter-slam";
    case "proof-spotlight":
      return "proof-spotlight";
    case "architecture-flow":
    case "flow":
      return "architecture-flow";
    case "benchmark-flip":
    case "vs-split":
      return "benchmark-flip";
    case "roadmap-agenda":
    case "checklist":
    case "light-cards":
      return "roadmap-agenda";
    case "cta-outro":
      return "cta-outro";
    case "screenshot":
      return "screenshot";
    default:
      return DEFAULT_LAYOUTS[index % DEFAULT_LAYOUTS.length];
  }
}

function splitHeadline(text: string): [string, string] {
  const colonIdx = text.indexOf(":");
  if (colonIdx > 0 && colonIdx < text.length - 1) {
    return [text.slice(0, colonIdx + 1).trim(), text.slice(colonIdx + 1).trim()];
  }
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return [text.trim(), ""];
  if (words.length === 2) return [words[0], words[1]];
  const cut = Math.ceil(words.length / 2);
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

function splitAccentWord(text: string): [string, string] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return ["", text.trim()];
  if (words.length === 2) return [words[0], words[1]];
  const cut = Math.max(1, words.length - 2);
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

function inferPillar(raw: string | undefined, fallbackIdx: number): DevSignalPillar {
  const upper = (raw ?? "").toUpperCase().trim();
  if (upper === "BUILD" || upper === "EXPLORE" || upper === "AUTOMATE" || upper === "LEARN") {
    return upper;
  }
  return PILLAR_ORDER[fallbackIdx % PILLAR_ORDER.length];
}

function parseNumericValue(text: string | undefined): number | null {
  if (!text) return null;
  const m = text.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : null;
}

const useFonts = () => {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    Promise.all(
      ([
        ["DSMontserrat", FONTS.display],
        ["DSJetBrainsMono", FONTS.mono],
      ] as const).map(([name, src]) =>
        new FontFace(name, `url(${src})`, { weight: "100 900" })
          .load()
          .then((face) => (document.fonts as unknown as { add: (f: FontFace) => void }).add(face)),
      ),
    )
      .catch(() => undefined)
      .finally(() => continueRender(handle));
  }, [handle]);
};

// Rendered with embedded FONTS (never SignalProgressBar from components.tsx, which calls Google Fonts).
const SignalBar: React.FC<{
  progress: number;
  label: string;
  polarity?: "dark" | "light";
  compact?: boolean;
}> = ({ progress, label, polarity = "dark", compact = true }) => {
  const frame = useCurrentFrame();
  const clamped = Math.max(0, Math.min(1, progress));
  const isLight = polarity === "light";
  const sweepPct = ((frame * 2.8) % 140) - 20;
  const dotPulse = 0.6 + 0.4 * Math.sin(frame * 0.22);

  return (
    <div style={{ width: "100%" }}>
      <div
        style={{
          height: compact ? 8 : 6,
          width: "100%",
          borderRadius: 999,
          backgroundColor: isLight ? "rgba(15, 23, 42, 0.12)" : "rgba(248, 250, 252, 0.14)",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${clamped * 100}%`,
            borderRadius: 999,
            background: `linear-gradient(90deg, ${C.signalBlueDeep}, ${C.signalBlue})`,
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: `${sweepPct}%`,
              width: "24%",
              background: "linear-gradient(90deg, transparent, rgba(248,250,252,0.9), transparent)",
            }}
          />
        </div>
      </div>
      <div
        style={{
          marginTop: compact ? 14 : 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontFamily: DISPLAY,
          fontSize: compact ? 22 : 19,
          fontWeight: 700,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: isLight ? C.frostMuted : C.slate,
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 11, minWidth: 0 }}>
          <span
            style={{
              width: compact ? 11 : 10,
              height: compact ? 11 : 10,
              borderRadius: "50%",
              backgroundColor: C.signalBlue,
              opacity: dotPulse,
              boxShadow: `0 0 12px ${C.signalBlue}`,
              flexShrink: 0,
            }}
          />
          <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {label}
          </span>
        </span>
        <span
          style={{
            fontFamily: MONO,
            color: isLight ? C.frostInk : C.signalBlue,
            fontWeight: 700,
            flexShrink: 0,
            marginLeft: 12,
          }}
        >
          {">_~"}
        </span>
      </div>
    </div>
  );
};

const PillarChip: React.FC<{
  pillar: DevSignalPillar;
  size?: "sm" | "md";
}> = ({ pillar, size = "md" }) => {
  const token = DEV_SIGNAL.pills[pillar];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        padding: size === "sm" ? "7px 18px" : "9px 26px",
        borderRadius: 999,
        backgroundColor: token.bg,
        color: token.fg,
        border: `2px solid ${token.border}`,
        fontFamily: DISPLAY,
        fontWeight: 800,
        fontSize: size === "sm" ? 18 : 22,
        letterSpacing: "0.09em",
        lineHeight: 1,
        textTransform: "uppercase",
        flexShrink: 0,
      }}
    >
      {pillar}
    </span>
  );
};

const ItalicCaptionPill: React.FC<{
  prefix?: string;
  highlight: string;
  suffix?: string;
  accent?: "blue" | "amber" | "coral" | "mint";
  fontSize?: number;
  startFrame?: number;
}> = ({
  prefix = "",
  highlight,
  suffix = "",
  accent = "amber",
  fontSize = 29,
  startFrame = 8,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: DEV_SIGNAL.motion.springCrisp,
  });
  const accentColor = TONE_MAP[accent].main;
  const swooshWidth = interpolate(frame, [startFrame + 4, startFrame + 18], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "13px 30px",
        borderRadius: 999,
        backgroundColor: "rgba(11, 17, 32, 0.94)",
        border: `1.5px solid ${accentColor}88`,
        boxShadow: "0 18px 42px rgba(2, 6, 23, 0.42)",
        fontFamily: DISPLAY,
        fontSize,
        fontWeight: 800,
        fontStyle: "italic",
        color: C.white,
        maxWidth: "100%",
        transform: `translateY(${(1 - enter) * 16}px)`,
        opacity: enter,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap", textAlign: "center", lineHeight: 1.15 }}>
        {prefix ? <span style={{ color: C.white }}>{prefix}</span> : null}
        <span style={{ color: accentColor }}>{highlight}</span>
        {suffix ? <span style={{ color: C.slate }}>{suffix}</span> : null}
      </div>
      <div
        style={{
          marginTop: 5,
          height: 4,
          width: `${swooshWidth * 0.46}%`,
          minWidth: swooshWidth > 0 ? 54 : 0,
          borderRadius: 999,
          backgroundColor: accentColor,
          transform: "skewX(-24deg)",
        }}
      />
    </div>
  );
};

const SlamBadgeLine: React.FC<{
  badge: string;
  label?: string;
  accent?: "amber" | "blue" | "coral" | "mint";
  fontSize?: number;
  lightSurface?: boolean;
  startFrame?: number;
}> = ({ badge, label, accent = "amber", fontSize = 48, lightSurface = true, startFrame = 12 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: DEV_SIGNAL.motion.springPop,
  });
  const tone = TONE_MAP[accent];

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexWrap: "wrap",
        gap: 18,
        fontFamily: DISPLAY,
        fontSize,
        fontWeight: 900,
        letterSpacing: "-0.02em",
        transform: `scale(${0.9 + pop * 0.1})`,
        opacity: pop,
      }}
    >
      <span
        style={{
          padding: "8px 24px",
          borderRadius: 16,
          backgroundColor: tone.main,
          color: C.abyss,
          transform: "rotate(-2.4deg)",
          boxShadow: `0 12px 30px ${tone.glow}`,
        }}
      >
        {badge}
      </span>
      {label ? (
        <span style={{ color: lightSurface ? C.frostInk : C.white, textTransform: "uppercase" }}>
          {label}
        </span>
      ) : null}
    </div>
  );
};

const ProofStrip: React.FC<{
  src: string;
  windowTitle: string;
  capturedOn: string;
  viewportHeight: number;
  accentColor: string;
  lightSurface?: boolean;
  localProgress: number;
  startFrame?: number;
  dimmed?: boolean;
  objectFit?: "cover" | "contain";
  maxScrollPct?: number;
  children?: React.ReactNode;
}> = ({
  src,
  windowTitle,
  capturedOn,
  viewportHeight,
  accentColor,
  lightSurface = false,
  localProgress,
  startFrame = 6,
  dimmed = false,
  objectFit = "cover",
  maxScrollPct = 22,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: DEV_SIGNAL.motion.springCrisp,
  });
  const scanY = interpolate(frame, [startFrame + 6, startFrame + 30], [-6, 106], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const scanOpacity = interpolate(
    frame,
    [startFrame + 6, startFrame + 10, startFrame + 24, startFrame + 30],
    [0, 0.72, 0.72, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const scrollPct = interpolate(
    Easing.inOut(Easing.sin)(localProgress),
    [0, 1],
    [0, maxScrollPct],
  );
  const liveDotOpacity = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(frame * 0.24));

  return (
    <div
      style={{
        borderRadius: DEV_SIGNAL.chrome.radiusWindow,
        overflow: "hidden",
        border: dimmed
          ? "1.5px solid rgba(148,163,184,0.34)"
          : `2px solid ${accentColor}`,
        background: C.midnight,
        opacity: enter,
        transform: `translateY(${(1 - enter) * 26}px) scale(${0.97 + enter * 0.03})`,
        boxShadow: lightSurface
          ? "0 30px 76px rgba(15,23,42,0.28), 0 0 0 1px rgba(15,23,42,0.08)"
          : `0 26px 64px rgba(2,6,23,0.62), 0 0 28px ${accentColor}2A`,
      }}
    >
      <div
        style={{
          height: 44,
          padding: "0 18px",
          background: C.abyss,
          borderBottom: "1px solid rgba(148,163,184,0.18)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          {DEV_SIGNAL.chrome.macDots.map((dot: string) => (
            <span
              key={dot}
              style={{ width: 11, height: 11, borderRadius: "50%", backgroundColor: dot, flexShrink: 0 }}
            />
          ))}
          <span
            style={{
              marginLeft: 8,
              fontFamily: MONO,
              fontSize: 17,
              color: C.slate,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {windowTitle}
          </span>
        </div>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            fontFamily: MONO,
            fontSize: 14,
            fontWeight: 700,
            color: C.signalMint,
            flexShrink: 0,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              backgroundColor: C.signalMint,
              boxShadow: `0 0 8px ${C.signalMint}`,
              opacity: liveDotOpacity,
            }}
          />
          {capturedOn}
        </span>
      </div>
      <div
        style={{
          position: "relative",
          height: viewportHeight,
          overflow: "hidden",
          backgroundColor: dimmed ? C.abyss : "#FFFFFF",
        }}
      >
        {/* scale stays 1.0 with gentle vertical drift only so left/right GitHub margins never clip. */}
        <Img
          src={src}
          style={{
            width: "100%",
            height: "100%",
            objectFit,
            objectPosition: objectFit === "cover" ? `50% ${scrollPct}%` : "50% 50%",
            opacity: dimmed ? 0.44 : 1,
            filter: dimmed ? "contrast(0.96) brightness(0.88)" : undefined,
          }}
        />
        {dimmed ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(11,17,32,0.16) 0%, rgba(11,17,32,0.62) 40%, rgba(11,17,32,0.7) 64%, rgba(11,17,32,0.34) 100%)",
              pointerEvents: "none",
            }}
          />
        ) : null}
        {scanOpacity > 0 ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: `${scanY}%`,
              height: 3,
              opacity: scanOpacity,
              background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
              boxShadow: `0 0 18px 5px ${accentColor}88`,
              pointerEvents: "none",
            }}
          />
        ) : null}
        {!dimmed
          ? (
              [
                { top: 10, left: 10, borderTop: "3px solid", borderLeft: "3px solid" },
                { top: 10, right: 10, borderTop: "3px solid", borderRight: "3px solid" },
                { bottom: 10, left: 10, borderBottom: "3px solid", borderLeft: "3px solid" },
                { bottom: 10, right: 10, borderBottom: "3px solid", borderRight: "3px solid" },
              ] as const
            ).map((pos, idx) => (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  width: 18,
                  height: 18,
                  opacity: 0.72,
                  pointerEvents: "none",
                  ...pos,
                  borderColor: accentColor,
                }}
              />
            ))
          : null}
        {children}
      </div>
    </div>
  );
};

const WordCaptions: React.FC<{
  words: Array<{ text: string; start: number; end: number }>;
  time: number;
  activeBg: string;
  lightSurface: boolean;
  vertical: boolean;
  top: number;
  left: number;
  width: number;
}> = ({ words, time, activeBg, lightSurface, vertical, top, left, width }) => {
  if (!words.length) return null;
  const groups: Array<typeof words> = [];
  for (let i = 0; i < words.length; ) {
    const size = words.length - i === 4 ? 2 : 3;
    groups.push(words.slice(i, (i += size)));
  }
  const group = [...groups].reverse().find((g) => time >= g[0].start) ?? groups[0] ?? [];
  const active = [...group].reverse().find((w) => time >= w.start) ?? group[0];
  if (!group.length) return null;

  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width,
        display: "flex",
        justifyContent: "center",
        zIndex: 30,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          gap: 12,
          padding: vertical ? "14px 26px" : "12px 26px",
          borderRadius: 24,
          background: "rgba(5,9,18,0.95)",
          border: `1.5px solid ${lightSurface ? "rgba(15,23,42,0.22)" : "rgba(56,189,248,0.28)"}`,
          boxShadow: "0 18px 40px rgba(2,6,23,0.48)",
          fontFamily: DISPLAY,
          fontWeight: 900,
          fontSize: vertical ? 46 : 42,
          color: C.white,
        }}
      >
        {group.map((w, i) => {
          const isAct = w === active;
          return (
            <span
              key={`${i}-${w.text}`}
              style={{
                padding: "2px 14px",
                borderRadius: 12,
                background: isAct ? activeBg : "transparent",
                color: isAct ? C.abyss : C.white,
                transform: isAct ? "rotate(-2deg)" : undefined,
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const ShortsCtaView: React.FC<{
  visual: SceneVisual;
  progress: number;
  vertical: boolean;
  localFrame: number;
  sparkStartFrame: number;
  hasWords: boolean;
}> = ({ visual, progress, vertical, localFrame, sparkStartFrame, hasWords }) => {
  const { fps } = useVideoConfig();
  const pop = spring({
    frame: Math.max(0, localFrame),
    fps,
    config: DEV_SIGNAL.motion.springPop,
  });
  const btnPop = spring({
    frame: Math.max(0, localFrame - 6),
    fps,
    config: DEV_SIGNAL.motion.springPop,
  });

  const headlineTop = visual.ctaHeadlineTop ?? "Discover";
  const headlineAccent = visual.ctaHeadlineAccent ?? "Amazing";
  const headlineBottom = visual.ctaHeadlineBottom ?? "GitHub Repos!";
  const ctaText = visual.ctaText ?? `Follow ${DEV_SIGNAL.brand.handle}`;

  return (
    <SignalSlashBackground accentColor={C.signalBlue}>
      <HalftoneCorner color={C.signalBlue} opacity={0.34} width={340} height={260} />
      <div
        style={{
          position: "absolute",
          left: vertical ? 68 : 120,
          top: vertical ? 120 : 48,
          width: vertical ? 872 : 1680,
          zIndex: 20,
        }}
      >
        <SignalBar progress={progress} label="DEV SIGNAL · FOLLOW" polarity="dark" compact={vertical} />
      </div>

      <div
        style={{
          position: "absolute",
          left: vertical ? 68 : 120,
          width: vertical ? 872 : 1680,
          top: vertical ? 242 : 152,
          bottom: hasWords ? (vertical ? 650 : 210) : vertical ? 360 : 90,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 15,
        }}
      >
        <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <PixelSparkBurst
            size={vertical ? 300 : 260}
            startFrame={sparkStartFrame}
            color={C.signalBlue}
            secondaryColor={C.signalAmber}
            style={{ position: "absolute" }}
          />
          <div style={{ transform: `scale(${0.72 + pop * 0.28})` }}>
            <DevSignalLogoMark size={vertical ? 174 : 150} glow />
          </div>
        </div>

        <div
          style={{
            marginTop: vertical ? 50 : 34,
            textAlign: "center",
            fontFamily: DISPLAY,
            fontSize: vertical ? 82 : 76,
            fontWeight: 900,
            lineHeight: 0.98,
            letterSpacing: "-0.03em",
            transform: `rotate(-3deg) scale(${0.9 + pop * 0.1})`,
          }}
        >
          <div style={{ color: C.white }}>{headlineTop}</div>
          <div style={{ color: C.signalBlue, textShadow: `0 0 46px ${C.signalBlueGlow}` }}>{headlineAccent}</div>
          <div style={{ color: C.white }}>{headlineBottom}</div>
        </div>

        <div
          style={{
            marginTop: vertical ? 24 : 20,
            width: vertical ? 480 : 440,
            height: 14,
            borderRadius: 999,
            backgroundColor: C.signalAmber,
            boxShadow: `0 0 28px ${C.signalAmberGlow}`,
            transform: "rotate(-3deg)",
          }}
        />

        <div
          style={{
            marginTop: vertical ? 66 : 48,
            display: "inline-flex",
            alignItems: "center",
            gap: 18,
            padding: vertical ? "26px 56px" : "22px 52px",
            borderRadius: 28,
            backgroundColor: C.signalBlue,
            color: C.abyss,
            fontFamily: DISPLAY,
            fontSize: vertical ? 44 : 40,
            fontWeight: 900,
            boxShadow: `0 0 60px ${C.signalBlueGlow}`,
            transform: `scale(${0.86 + btnPop * 0.14})`,
            opacity: btnPop,
          }}
        >
          <span>{"▶"}</span>
          <span>{ctaText}</span>
        </div>

        <div
          style={{
            marginTop: vertical ? 44 : 32,
            fontFamily: DISPLAY,
            fontSize: vertical ? 28 : 26,
            fontWeight: 700,
            color: C.slate,
            letterSpacing: "0.04em",
            textAlign: "center",
          }}
        >
          {DEV_SIGNAL.brand.hashtags.join("   ")}
        </div>
      </div>
    </SignalSlashBackground>
  );
};

const Scene: React.FC<{ scene: (typeof SCENES)[number]; index: number }> = ({ scene, index }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const vertical = height > width;
  const visual = ((scene as unknown as { visual?: SceneVisual }).visual ?? {}) as SceneVisual;
  const mode = canonicalLayout(visual.layout, index);

  const sceneDuration = Math.max(1, scene.durationInFrames);
  const localProgress = Math.min(1, Math.max(0, frame / sceneDuration));
  const progress = (index + localProgress) / SCENES.length;
  const t = frame / fps;

  // On the closing scene of a multi-beat narrated video, smoothly flip to the Dark ShortsCta beat for the last ~3.1s.
  const isClosingScene = index === SCENES.length - 1;
  const autoEndCta =
    isClosingScene &&
    mode !== "cta-outro" &&
    visual.showEndCta !== false &&
    sceneDuration >= 210;
  const ctaStartFrame = autoEndCta
    ? Math.max(Math.round(sceneDuration * 0.68), sceneDuration - Math.round(fps * 3.1))
    : Infinity;
  const inEndCta = autoEndCta && frame >= ctaStartFrame;

  const isLight =
    !inEndCta &&
    (mode === "proof-spotlight" || mode === "benchmark-flip" || mode === "roadmap-agenda");

  const defaultAccent: "blue" | "amber" | "coral" | "mint" =
    mode === "proof-spotlight" || mode === "benchmark-flip"
      ? "amber"
      : mode === "chapter-slam"
        ? "blue"
        : "blue";
  const accentKey: "blue" | "amber" | "coral" | "mint" = visual.accent ?? defaultAccent;
  const accent = TONE_MAP[accentKey].main;
  const activeCaptionBg =
    inEndCta
      ? C.signalBlue
      : mode === "benchmark-flip" || mode === "proof-spotlight"
        ? C.signalAmber
        : accentKey === "coral"
          ? C.signalAmber
          : accent;

  // Shorts safe zone: x 68..940 (width 872), y 120..1560.
  const box = vertical
    ? { left: 68, top: 120, width: 872 }
    : { left: 120, top: 48, width: 1680 };
  const captionTop = vertical ? 1290 : 912;

  const flashOpacity = interpolate(frame, [0, 2, 7], [index === 0 ? 0.22 : 0.42, 0.18, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ctaFlashOpacity = inEndCta
    ? interpolate(frame - ctaStartFrame, [0, 2, 8], [0.5, 0.2, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  if (mode === "cta-outro" || inEndCta) {
    const localFrame = mode === "cta-outro" ? frame : frame - ctaStartFrame;
    return (
      <AbsoluteFill>
        <Audio src={scene.audio} />
        <ShortsCtaView
          visual={visual}
          progress={mode === "cta-outro" ? Math.max(0.92, progress) : Math.max(progress, 0.96)}
          vertical={vertical}
          localFrame={localFrame}
          sparkStartFrame={mode === "cta-outro" ? 0 : ctaStartFrame}
          hasWords={scene.words.length > 0}
        />
        <WordCaptions
          words={scene.words}
          time={t}
          activeBg={C.signalBlue}
          lightSurface={false}
          vertical={vertical}
          top={captionTop}
          left={box.left}
          width={box.width}
        />
        {(inEndCta ? ctaFlashOpacity : flashOpacity) > 0 ? (
          <AbsoluteFill
            style={{
              backgroundColor: C.signalBlue,
              opacity: inEndCta ? ctaFlashOpacity : flashOpacity,
              pointerEvents: "none",
              zIndex: 50,
            }}
          />
        ) : null}
      </AbsoluteFill>
    );
  }

  // 1. CHAPTER-SLAM (Dark diagonal blue slashes, centered PillarBadge, 2-line massive white + cyan/amber headline, optional live repo proof & PulseBot)
  if (mode === "chapter-slam") {
    const [autoOne, autoTwo] = splitHeadline(scene.headline);
    const lineOne = visual.lineOne ?? autoOne;
    const lineTwo = visual.lineTwo ?? autoTwo;
    const pillar: DevSignalPillar = visual.pillar ?? "EXPLORE";
    const eyebrow = visual.eyebrow ?? visual.kicker ?? "OPEN SOURCE CHECK";
    const slam = spring({ frame, fps, config: DEV_SIGNAL.motion.springCrisp });
    const lineTwoPop = spring({
      frame: Math.max(0, frame - 5),
      fps,
      config: DEV_SIGNAL.motion.springPop,
    });
    const barWidth = interpolate(frame, [8, 26], [0, vertical ? 340 : 420], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const maxLen = Math.max(lineOne.length, lineTwo.length, 6);
    const heroFont = vertical
      ? maxLen <= 10
        ? 96
        : maxLen <= 13
          ? 82
          : maxLen <= 16
            ? 68
            : 56
      : maxLen <= 12
        ? 112
        : 88;
    const accentGlow =
      accentKey === "amber"
        ? C.signalAmberGlow
        : accentKey === "coral"
          ? TONE_MAP.coral.glow
          : accentKey === "mint"
            ? TONE_MAP.mint.glow
            : C.signalBlueGlow;

    const showStatRow = Boolean(visual.statValue || visual.badge || visual.mood);
    const showProof = !visual.hideProof;
    const cardPop = spring({ frame: Math.max(0, frame - 6), fps, config: DEV_SIGNAL.motion.springPop });
    const badgePop = spring({ frame: Math.max(0, frame - 12), fps, config: DEV_SIGNAL.motion.springPop });

    return (
      <SignalSlashBackground accentColor={accent}>
        <Audio src={scene.audio} />
        <div style={{ position: "absolute", left: box.left, top: box.top, width: box.width, zIndex: 10 }}>
          <SignalBar
            progress={progress}
            label={visual.kicker ?? SERIES}
            polarity="dark"
            compact={vertical}
          />
        </div>

        <div
          style={{
            position: "absolute",
            left: box.left,
            top: vertical ? 202 : 126,
            width: box.width,
            height: vertical ? 1058 : 756,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: showProof ? "space-between" : "center",
            gap: vertical ? 22 : 24,
            zIndex: 10,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              gap: vertical ? 14 : 16,
              transform: `translateY(${(1 - slam) * 34}px)`,
              opacity: slam,
            }}
          >
            <PillarChip pillar={pillar} size="md" />
            <div
              style={{
                fontFamily: DISPLAY,
                fontSize: vertical ? 23 : 24,
                fontWeight: 800,
                letterSpacing: "0.2em",
                color: C.signalAmber,
                textTransform: "uppercase",
                marginTop: 4,
              }}
            >
              {eyebrow}
            </div>
            <div
              style={{
                fontFamily: DISPLAY,
                fontSize: heroFont,
                fontWeight: 900,
                lineHeight: 0.94,
                letterSpacing: "-0.03em",
                color: C.white,
                textTransform: "uppercase",
              }}
            >
              {lineOne}
            </div>
            {lineTwo ? (
              <div
                style={{
                  fontFamily: DISPLAY,
                  fontSize: heroFont,
                  fontWeight: 900,
                  lineHeight: 0.94,
                  letterSpacing: "-0.03em",
                  color: accent,
                  textTransform: "uppercase",
                  textShadow: `0 0 54px ${accentGlow}`,
                  transform: `scale(${0.92 + lineTwoPop * 0.08})`,
                  opacity: lineTwoPop,
                }}
              >
                {lineTwo}
              </div>
            ) : null}
            <div
              style={{
                marginTop: 6,
                height: 10,
                width: barWidth,
                borderRadius: 999,
                background: `linear-gradient(90deg, ${C.signalAmber}, ${accent})`,
                transform: "skewX(-20deg)",
              }}
            />
          </div>

          {vertical ? (
            <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 28 }}>
              {showStatRow ? (
                <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
                  <div style={{ position: "relative", flex: 1 }}>
                    <div
                      style={{
                        padding: "20px 28px 28px",
                        borderRadius: 24,
                        background: `linear-gradient(135deg, ${C.midnight} 0%, #172033 100%)`,
                        border: `3px solid ${visual.badge ? C.signalAmber : accent}`,
                        boxShadow: `0 22px 54px rgba(2,6,23,0.58), 0 0 34px ${accentGlow}`,
                        transform: `rotate(${-1.8 * cardPop}deg) scale(${0.9 + cardPop * 0.1})`,
                        opacity: cardPop,
                      }}
                    >
                      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 18, color: C.slate, letterSpacing: "0.06em" }}>
                        {visual.statLabel ?? scene.pageLabel}
                      </div>
                      <div
                        style={{
                          marginTop: 6,
                          fontFamily: DISPLAY,
                          fontWeight: 900,
                          fontSize: (visual.statValue ?? "").length > 10 ? 50 : 62,
                          lineHeight: 1.0,
                          color: C.white,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {visual.statValue ?? "LIVE"}
                      </div>
                    </div>
                    {visual.badge ? (
                      <div
                        style={{
                          position: "absolute",
                          left: 22,
                          bottom: -20,
                          padding: "8px 22px",
                          borderRadius: 12,
                          backgroundColor: C.signalAmber,
                          color: C.abyss,
                          fontFamily: DISPLAY,
                          fontWeight: 900,
                          fontSize: 22,
                          letterSpacing: "0.05em",
                          textTransform: "uppercase",
                          transform: `rotate(-3deg) scale(${badgePop})`,
                          boxShadow: `0 10px 26px ${C.signalAmberGlow}`,
                        }}
                      >
                        {visual.badge}
                      </div>
                    ) : null}
                  </div>
                  <div style={{ position: "relative", flexShrink: 0, width: 146, display: "flex", justifyContent: "center" }}>
                    <PixelSparkBurst
                      size={186}
                      startFrame={10}
                      color={C.signalBlue}
                      secondaryColor={C.signalAmber}
                      style={{ position: "absolute", top: -24 }}
                    />
                    <PulseBot size={130} mood={visual.mood ?? "shock"} wave />
                  </div>
                </div>
              ) : null}

              {showProof ? (
                <ProofStrip
                  src={scene.screenshot}
                  windowTitle={`${scene.pageLabel}${visual.windowTag ? ` · ${visual.windowTag}` : ""}`}
                  capturedOn={scene.capturedOn}
                  viewportHeight={showStatRow ? 344 : 520}
                  accentColor={C.signalBlue}
                  localProgress={localProgress}
                  startFrame={10}
                  maxScrollPct={24}
                />
              ) : null}
            </div>
          ) : showProof ? (
            <div style={{ width: 1180 }}>
              <ProofStrip
                src={scene.screenshot}
                windowTitle={`${scene.pageLabel}${visual.windowTag ? ` · ${visual.windowTag}` : ""}`}
                capturedOn={scene.capturedOn}
                viewportHeight={360}
                accentColor={C.signalBlue}
                localProgress={localProgress}
                startFrame={10}
                objectFit="contain"
              />
            </div>
          ) : null}
        </div>

        <WordCaptions
          words={scene.words}
          time={t}
          activeBg={activeCaptionBg}
          lightSurface={false}
          vertical={vertical}
          top={captionTop}
          left={box.left}
          width={box.width}
        />

        {!isClosingScene ? (
          <div
            style={{
              position: "absolute",
              right: vertical ? 140 : 64,
              top: vertical ? 1492 : 1004,
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontFamily: MONO,
              fontSize: vertical ? 24 : 22,
              fontWeight: 700,
              color: C.slate,
              zIndex: 15,
            }}
          >
            <DevSignalLogoMark size={vertical ? 44 : 40} glow={false} />
            {DEV_SIGNAL.brand.handle}
          </div>
        ) : null}

        {flashOpacity > 0 ? (
          <AbsoluteFill style={{ backgroundColor: C.signalBlue, opacity: flashOpacity, pointerEvents: "none", zIndex: 50 }} />
        ) : null}
      </SignalSlashBackground>
    );
  }

  // 2. PROOF-SPOTLIGHT (Light Frost-Slate grid! Dark Mac window with dimmed real GitHub screenshot behind popped glowing Amber callout card + italic SignalCaptionPill!)
  if (mode === "proof-spotlight") {
    const pop = spring({
      frame: Math.max(0, frame - 8),
      fps,
      config: DEV_SIGNAL.motion.springPop,
    });
    const highlightLabel = visual.highlightLabel ?? visual.badge ?? "THE FINE PRINT";
    const highlightText = visual.highlightText ?? visual.note ?? scene.headline;
    const spotlightTone = TONE_MAP[visual.accent ?? "amber"];
    const labelColor = visual.accent === "blue" ? C.signalBlueDeep : visual.accent === "coral" ? "#BE123C" : visual.accent === "mint" ? "#047857" : C.signalAmberInk;

    return (
      <FrostGridBackground>
        <HalftoneCorner color={C.signalBlueDeep} opacity={0.1} width={280} height={220} />
        <Audio src={scene.audio} />
        <div style={{ position: "absolute", left: box.left, top: box.top, width: box.width, zIndex: 10 }}>
          <SignalBar
            progress={progress}
            label={visual.kicker ?? "DEV SIGNAL / THE FINE PRINT"}
            polarity="light"
            compact={vertical}
          />
        </div>

        <div
          style={{
            position: "absolute",
            left: box.left,
            top: vertical ? 202 : 124,
            width: box.width,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: vertical ? 24 : 26,
            zIndex: 10,
          }}
        >
          <div
            style={{
              fontFamily: DISPLAY,
              fontSize: vertical ? 54 : 58,
              fontWeight: 900,
              lineHeight: 1.04,
              letterSpacing: "-0.025em",
              color: C.frostInk,
              textAlign: "center",
            }}
          >
            {visual.lineOne ? (
              <>
                {visual.lineOne}{" "}
                <span style={{ color: visual.accent === "blue" ? C.signalBlueDeep : C.signalAmber }}>
                  {visual.lineTwo ?? ""}
                </span>
              </>
            ) : (
              scene.headline
            )}
          </div>

          <div style={{ width: vertical ? "100%" : 1420 }}>
            <ProofStrip
              src={scene.screenshot}
              windowTitle={`${scene.pageLabel} · ${visual.windowTag ?? "PROOF"}`}
              capturedOn={scene.capturedOn}
              viewportHeight={vertical ? 644 : 456}
              accentColor={spotlightTone.main}
              lightSurface
              dimmed
              localProgress={localProgress}
              startFrame={2}
              maxScrollPct={14}
              objectFit={vertical ? "cover" : "contain"}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: vertical ? "28px 34px" : "36px 76px",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    padding: vertical ? "30px 34px" : "34px 42px",
                    borderRadius: 18,
                    backgroundColor: C.white,
                    color: C.frostInk,
                    border: `4.5px solid ${spotlightTone.main}`,
                    boxShadow: `0 0 ${Math.round(58 * pop)}px ${spotlightTone.glow}, 0 24px 56px rgba(2,6,23,0.52)`,
                    transform: `scale(${0.92 + pop * 0.08})`,
                    opacity: pop,
                  }}
                >
                  <div
                    style={{
                      fontFamily: DISPLAY,
                      fontSize: vertical ? 20 : 21,
                      fontWeight: 900,
                      letterSpacing: "0.14em",
                      color: labelColor,
                      textTransform: "uppercase",
                      marginBottom: 14,
                    }}
                  >
                    {highlightLabel}
                  </div>
                  <div
                    style={{
                      fontFamily: MONO,
                      fontSize: vertical ? 27 : 29,
                      fontWeight: 700,
                      lineHeight: 1.42,
                      color: C.frostInk,
                    }}
                  >
                    {highlightText}
                  </div>
                  {visual.tags?.length ? (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 18 }}>
                      {visual.tags.map((tag, i) => (
                        <span
                          key={i}
                          style={{
                            padding: "6px 14px",
                            borderRadius: 999,
                            backgroundColor: "rgba(245,158,11,0.14)",
                            border: `1.5px solid ${C.signalAmber}`,
                            fontFamily: MONO,
                            fontSize: 18,
                            fontWeight: 800,
                            color: C.signalAmberInk,
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            </ProofStrip>
          </div>

          {visual.captionHighlight ? (
            <ItalicCaptionPill
              prefix={visual.captionPrefix}
              highlight={visual.captionHighlight}
              suffix={visual.captionSuffix}
              accent={visual.accent ?? "amber"}
              fontSize={vertical ? 30 : 32}
              startFrame={12}
            />
          ) : (
            <div
              style={{
                padding: "9px 22px",
                borderRadius: 999,
                backgroundColor: C.midnight,
                color: C.slate,
                fontFamily: MONO,
                fontSize: 19,
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              {`SCREENSHOT · ${scene.capturedOn}`}
            </div>
          )}
        </div>

        <WordCaptions
          words={scene.words}
          time={t}
          activeBg={activeCaptionBg}
          lightSurface
          vertical={vertical}
          top={captionTop}
          left={box.left}
          width={box.width}
        />

        {flashOpacity > 0 ? (
          <AbsoluteFill style={{ backgroundColor: C.white, opacity: flashOpacity, pointerEvents: "none", zIndex: 50 }} />
        ) : null}
      </FrostGridBackground>
    );
  }

  // 3. ARCHITECTURE-FLOW (Dark 48px keynote grid! Glowing active cyan node + dimmed slate neighbor nodes + pulse line + PulseBot + compact real proof inset!)
  if (mode === "architecture-flow") {
    const steps = (visual.steps ?? [scene.headline, "Verify source", "Check issue", "Apply fix"]).slice(0, 4);
    const activeIndex =
      typeof visual.activeIndex === "number"
        ? Math.min(steps.length - 1, Math.max(0, visual.activeIndex))
        : Math.min(steps.length - 1, Math.floor(localProgress * steps.length));
    const dangerIdx = typeof visual.dangerIndex === "number" ? visual.dangerIndex : -1;
    const [autoHead, autoAccent] = splitAccentWord(scene.headline);
    const headOne = visual.lineOne ?? autoHead;
    const headTwo = visual.lineTwo ?? autoAccent;
    const glowCoords =
      vertical && steps.length === 4
        ? (
            [
              ["28%", "30%"],
              ["72%", "30%"],
              ["28%", "46%"],
              ["72%", "46%"],
            ] as const
          )[activeIndex]
        : ([`${18 + activeIndex * (64 / Math.max(1, steps.length - 1))}%`, "48%"] as const);
    const pulseOffset = -((frame * 6) % 240);

    const renderNodeCard = (label: string, idx: number, nodeW: number | string, nodeH: number) => {
      const isActive = idx === activeIndex;
      const isDanger = idx === dangerIdx;
      const nodeSpring = spring({
        frame: Math.max(0, frame - idx * 5),
        fps,
        config: DEV_SIGNAL.motion.springPop,
      });
      const activeMain = isDanger ? C.signalCoral : C.signalBlue;
      const activeDeep = isDanger ? "#E11D48" : C.signalBlueDeep;
      const activeGlow = isDanger ? TONE_MAP.coral.glow : C.signalBlueGlow;

      return (
        <div
          key={`${label}-${idx}`}
          style={{
            width: nodeW,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
            position: "relative",
            zIndex: 10,
            opacity: isActive ? 0.99 : isDanger ? 0.72 : 0.44,
            transform: `scale(${(isActive ? 1.04 : 0.96) * (0.9 + nodeSpring * 0.1)})`,
          }}
        >
          <div
            style={{
              width: "100%",
              height: nodeH,
              borderRadius: 28,
              padding: vertical ? "16px 22px" : "20px 22px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              gap: 8,
              background: isActive
                ? `linear-gradient(145deg, ${activeMain}, ${activeDeep})`
                : C.slateSurface,
              color: isActive ? C.abyss : C.white,
              border: isActive
                ? "3px solid rgba(248,250,252,0.52)"
                : isDanger
                  ? `2.5px solid ${C.signalCoral}`
                  : "2px solid rgba(148,163,184,0.36)",
              boxShadow: isActive ? `0 0 56px ${activeGlow}` : "0 12px 26px rgba(2,6,23,0.45)",
              transform: isActive ? "rotate(-3deg)" : undefined,
            }}
          >
            <span
              style={{
                fontFamily: MONO,
                fontSize: 18,
                fontWeight: 800,
                opacity: isActive ? 0.85 : 0.65,
                letterSpacing: "0.08em",
              }}
            >
              {`0${idx + 1}`}
            </span>
            <span
              style={{
                fontFamily: DISPLAY,
                fontSize: vertical ? (label.length > 22 ? 25 : 29) : 26,
                fontWeight: 900,
                lineHeight: 1.12,
              }}
            >
              {label}
            </span>
          </div>
          <span
            style={{
              padding: "6px 20px",
              borderRadius: 999,
              fontFamily: DISPLAY,
              fontSize: 17,
              fontWeight: 800,
              letterSpacing: "0.08em",
              backgroundColor: isActive ? activeMain : "rgba(30,41,59,0.92)",
              color: isActive ? C.abyss : isDanger ? C.signalCoral : C.slate,
              border: !isActive && isDanger ? `1px solid ${C.signalCoral}88` : undefined,
            }}
          >
            {isActive ? (isDanger ? "ALERT" : "ACTIVE") : `STEP ${idx + 1}`}
          </span>
        </div>
      );
    };

    return (
      <KeynoteGridBackground glowX={glowCoords[0]} glowY={glowCoords[1]} glowColor={activeIndex === dangerIdx ? "rgba(251,113,133,0.22)" : "rgba(56,189,248,0.22)"}>
        <Audio src={scene.audio} />
        <div style={{ position: "absolute", left: box.left, top: box.top, width: box.width, zIndex: 10 }}>
          <SignalBar
            progress={progress}
            label={visual.kicker ?? "DEV SIGNAL / ARCHITECTURE"}
            polarity="dark"
            compact={vertical}
          />
        </div>

        <div
          style={{
            position: "absolute",
            left: box.left,
            top: vertical ? 202 : 124,
            width: box.width,
            zIndex: 10,
          }}
        >
          <div
            style={{
              fontFamily: DISPLAY,
              fontSize: vertical ? 22 : 24,
              fontWeight: 800,
              letterSpacing: "0.2em",
              color: C.signalBlue,
              textTransform: "uppercase",
            }}
          >
            {visual.eyebrow ?? "HOW IT BREAKS"}
          </div>
          <div
            style={{
              marginTop: 6,
              fontFamily: DISPLAY,
              fontSize: vertical ? 54 : 68,
              fontWeight: 900,
              lineHeight: 1.04,
              letterSpacing: "-0.025em",
              color: C.white,
            }}
          >
            {headOne}{" "}
            <span style={{ color: C.signalBlue }}>{headTwo}</span>
          </div>
        </div>

        {vertical ? (
          <>
            {steps.length === 4 ? (
              <div
                style={{
                  position: "absolute",
                  left: box.left,
                  top: 342,
                  width: box.width,
                  height: 462,
                  zIndex: 10,
                }}
              >
                <svg
                  width={872}
                  height={462}
                  viewBox="0 0 872 462"
                  style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 2 }}
                >
                  <path
                    d="M 196 80 L 676 80 L 676 232 L 196 232 L 196 336 L 676 336"
                    fill="none"
                    stroke="rgba(148,163,184,0.28)"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 196 80 L 676 80 L 676 232 L 196 232 L 196 336 L 676 336"
                    fill="none"
                    stroke={activeIndex === dangerIdx ? C.signalCoral : C.signalBlue}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="110 220"
                    strokeDashoffset={pulseOffset}
                  />
                </svg>
                <div style={{ position: "absolute", left: 0, top: 0 }}>{renderNodeCard(steps[0], 0, 392, 160)}</div>
                <div style={{ position: "absolute", left: 480, top: 0 }}>{renderNodeCard(steps[1], 1, 392, 160)}</div>
                <div style={{ position: "absolute", left: 0, top: 256 }}>{renderNodeCard(steps[2], 2, 392, 160)}</div>
                <div style={{ position: "absolute", left: 480, top: 256 }}>{renderNodeCard(steps[3], 3, 392, 160)}</div>
              </div>
            ) : (
              <div
                style={{
                  position: "absolute",
                  left: box.left,
                  top: 396,
                  width: box.width,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  zIndex: 10,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: 80,
                    right: 80,
                    top: 90,
                    height: 4,
                    backgroundColor: "rgba(148,163,184,0.24)",
                    overflow: "hidden",
                    zIndex: 2,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      bottom: 0,
                      left: `${((frame * 2.2) % 120) - 20}%`,
                      width: "28%",
                      background: `linear-gradient(90deg, transparent, ${C.signalBlue}, transparent)`,
                    }}
                  />
                </div>
                {steps.map((s, i) => renderNodeCard(s, i, Math.floor((872 - (steps.length - 1) * 28) / steps.length), 184))}
              </div>
            )}

            <div
              style={{
                position: "absolute",
                left: box.left,
                top: 822,
                width: box.width,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 20,
                zIndex: 10,
              }}
            >
              {!visual.hideProof ? (
                <div style={{ width: 690 }}>
                  <ProofStrip
                    src={scene.screenshot}
                    windowTitle={`${scene.pageLabel}${visual.windowTag ? ` · ${visual.windowTag}` : ""}`}
                    capturedOn={scene.capturedOn}
                    viewportHeight={300}
                    accentColor={C.signalBlue}
                    localProgress={localProgress}
                    startFrame={10}
                    maxScrollPct={26}
                  />
                </div>
              ) : (
                <div style={{ flex: 1 }} />
              )}
              <div style={{ width: 162, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, flexShrink: 0 }}>
                <div
                  style={{
                    padding: "6px 14px",
                    borderRadius: 999,
                    backgroundColor: C.midnight,
                    border: `1px solid ${C.signalBlue}55`,
                    color: C.signalBlue,
                    fontFamily: MONO,
                    fontSize: 15,
                    fontWeight: 700,
                  }}
                >
                  Pulse-Bot
                </div>
                <PulseBot size={132} mood={visual.mood ?? "code"} wave />
              </div>
            </div>

            {visual.captionHighlight ? (
              <div
                style={{
                  position: "absolute",
                  left: box.left,
                  top: 1188,
                  width: box.width,
                  display: "flex",
                  justifyContent: "center",
                  zIndex: 15,
                }}
              >
                <ItalicCaptionPill
                  prefix={visual.captionPrefix}
                  highlight={visual.captionHighlight}
                  suffix={visual.captionSuffix}
                  accent={visual.accent ?? "blue"}
                  fontSize={27}
                  startFrame={10}
                />
              </div>
            ) : null}
          </>
        ) : (
          <>
            <div
              style={{
                position: "absolute",
                left: box.left,
                top: 320,
                width: box.width,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 40px",
                zIndex: 10,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 140,
                  right: 140,
                  top: 108,
                  height: 4,
                  backgroundColor: "rgba(148,163,184,0.22)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    bottom: 0,
                    left: `${((frame * 2.2) % 120) - 20}%`,
                    width: "26%",
                    background: `linear-gradient(90deg, transparent, ${C.signalBlue}, transparent)`,
                  }}
                />
              </div>
              {steps.map((s, i) => renderNodeCard(s, i, 268, 212))}
            </div>
            <div
              style={{
                position: "absolute",
                left: box.left,
                top: 660,
                width: box.width,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                zIndex: 10,
              }}
            >
              <div style={{ width: 150 }} />
              {visual.captionHighlight ? (
                <ItalicCaptionPill
                  prefix={visual.captionPrefix}
                  highlight={visual.captionHighlight}
                  suffix={visual.captionSuffix}
                  accent={visual.accent ?? "blue"}
                  fontSize={34}
                />
              ) : (
                <div />
              )}
              <PulseBot size={140} mood={visual.mood ?? "code"} wave />
            </div>
          </>
        )}

        <WordCaptions
          words={scene.words}
          time={t}
          activeBg={activeCaptionBg}
          lightSurface={false}
          vertical={vertical}
          top={captionTop}
          left={box.left}
          width={box.width}
        />

        {flashOpacity > 0 ? (
          <AbsoluteFill style={{ backgroundColor: C.signalBlue, opacity: flashOpacity, pointerEvents: "none", zIndex: 50 }} />
        ) : null}
      </KeynoteGridBackground>
    );
  }

  // 4. BENCHMARK-FLIP (Light Frost-Slate grid! Bold title with Amber keyword, two rounded comparison bars — muted Coral risky/slow vs glowing Blue/Mint safe/fast — dark pill + solid Amber badge!)
  if (mode === "benchmark-flip") {
    const barProgress = spring({
      frame: Math.max(0, frame - 6),
      fps,
      config: DEV_SIGNAL.motion.springCrisp,
    });
    const [autoHead, autoAmber] = splitAccentWord(scene.headline);
    const headOne = visual.lineOne ?? autoHead;
    const headTwo = visual.lineTwo ?? autoAmber;

    // Derive clean top (risky/slow) and bottom (safe/fast) bars from compareTop/compareBottom or vsLeft/vsRight.
    const leftIsDanger = /WARN|FAKE|BAD|RISK|SLOW|OLD|AVOID|CLONE/i.test(visual.vsLeft?.label ?? "");
    const defaultRisky = leftIsDanger ? visual.vsLeft : visual.vsRight;
    const defaultSafe = leftIsDanger ? visual.vsRight : visual.vsLeft;

    const topNum = parseNumericValue(visual.compareTop?.valueLabel ?? defaultRisky?.title);
    const botNum = parseNumericValue(visual.compareBottom?.valueLabel ?? defaultSafe?.title);
    const hasPairNumbers =
      topNum !== null && botNum !== null && !visual.compareTop?.ratio && !visual.compareBottom?.ratio &&
      !(defaultRisky?.title ?? "").includes(".");
    const maxNum = hasPairNumbers ? Math.max(1, topNum!, botNum!) : 1;

    const topBar: CompareBar = visual.compareTop ?? {
      label: defaultRisky?.title ?? "Risky clone / slow path",
      valueLabel: defaultRisky?.label ?? "WARNING",
      detail: defaultRisky?.detail ?? "Avoid untrusted mirror domains",
      ratio: hasPairNumbers ? Math.max(0.12, topNum! / maxNum) : 0.94,
      tone: "coral",
    };
    const botBar: CompareBar = visual.compareBottom ?? {
      label: defaultSafe?.title ?? "Official source",
      valueLabel: defaultSafe?.label ?? "OFFICIAL",
      detail: defaultSafe?.detail ?? scene.pageLabel,
      ratio: hasPairNumbers ? Math.max(0.12, botNum! / maxNum) : 0.28,
      tone: "blue",
    };

    const topTone = TONE_MAP[topBar.tone ?? "coral"];
    const botTone = TONE_MAP[botBar.tone ?? "blue"];
    const topRatio = Math.max(0.08, Math.min(1, topBar.ratio ?? 0.94));
    const botRatio = Math.max(0.08, Math.min(1, botBar.ratio ?? 0.28));
    const showProof = !visual.hideProof && vertical;
    const darkPill = visual.note ?? visual.badge ?? "VERIFIED COMPARISON";
    const resultBadge =
      visual.resultBadge ??
      (hasPairNumbers ? `${Math.max(1, Math.round(maxNum / Math.max(1, Math.min(topNum!, botNum!))))}x` : "CHECK");
    const resultLabel = visual.resultLabel ?? (hasPairNumbers ? "DIFFERENCE" : "");

    return (
      <FrostGridBackground>
        <HalftoneCorner color={C.signalBlueDeep} opacity={0.1} width={280} height={220} />
        <Audio src={scene.audio} />
        <div style={{ position: "absolute", left: box.left, top: box.top, width: box.width, zIndex: 10 }}>
          <SignalBar
            progress={progress}
            label={visual.kicker ?? "DEV SIGNAL · BENCHMARK"}
            polarity="light"
            compact={vertical}
          />
        </div>

        <div
          style={{
            position: "absolute",
            left: box.left,
            top: vertical ? 202 : 132,
            width: box.width,
            height: vertical ? 1060 : 750,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: showProof ? "flex-start" : "center",
            gap: vertical ? 22 : 34,
            zIndex: 10,
          }}
        >
          <div
            style={{
              fontFamily: DISPLAY,
              fontSize: vertical ? 58 : 78,
              fontWeight: 900,
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
              color: C.frostInk,
              textAlign: "center",
            }}
          >
            {headOne}{" "}
            <span style={{ color: C.signalAmber }}>{headTwo}</span>
          </div>

          <div
            style={{
              width: "100%",
              maxWidth: vertical ? 872 : 1280,
              display: "flex",
              flexDirection: "column",
              gap: vertical ? 20 : 28,
            }}
          >
            <div
              style={{
                padding: vertical ? "24px 30px" : "30px 42px",
                borderRadius: 26,
                backgroundColor: C.frostCard,
                border: `2.5px solid ${topTone.border}`,
                opacity: 0.86,
                boxShadow: "0 14px 32px rgba(15,23,42,0.06)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 14,
                  fontFamily: MONO,
                  fontSize: vertical ? 31 : 32,
                  fontWeight: 800,
                  color: C.frostMuted,
                }}
              >
                <span style={{ wordBreak: "break-word" }}>{topBar.label}</span>
                {topBar.valueLabel ? (
                  <span style={{ color: topTone.main, fontVariantNumeric: "tabular-nums", flexShrink: 0, fontSize: vertical ? 24 : 28 }}>
                    {topBar.valueLabel}
                  </span>
                ) : null}
              </div>
              {topBar.detail ? (
                <div style={{ marginTop: 6, fontFamily: MONO, fontSize: vertical ? 20 : 22, fontWeight: 600, color: C.frostMuted }}>
                  {topBar.detail}
                </div>
              ) : null}
              <div
                style={{
                  marginTop: 18,
                  height: vertical ? 22 : 22,
                  width: "100%",
                  borderRadius: 999,
                  backgroundColor: "rgba(251,113,133,0.14)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    borderRadius: 999,
                    width: `${barProgress * topRatio * 100}%`,
                    backgroundColor: topBar.tone === "coral" || !topBar.tone ? "#FECDD3" : `${topTone.main}66`,
                    borderRight: `6px solid ${topTone.main}`,
                  }}
                />
              </div>
            </div>

            <div
              style={{
                padding: vertical ? "26px 32px" : "34px 44px",
                borderRadius: 26,
                backgroundColor: C.frostCard,
                border: `5px solid ${botTone.main}`,
                boxShadow: `0 22px 58px ${botTone.glow.replace(/0\.\d+\)$/, "0.2)")}`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 14,
                  fontFamily: MONO,
                  fontSize: vertical ? 33 : 34,
                  fontWeight: 800,
                  color: C.frostInk,
                }}
              >
                <span style={{ wordBreak: "break-word" }}>{botBar.label}</span>
                {botBar.valueLabel ? (
                  <span style={{ color: botBar.tone === "mint" ? "#059669" : C.signalBlueDeep, fontVariantNumeric: "tabular-nums", flexShrink: 0, fontSize: vertical ? 25 : 30 }}>
                    {botBar.valueLabel}
                  </span>
                ) : null}
              </div>
              {botBar.detail ? (
                <div style={{ marginTop: 6, fontFamily: MONO, fontSize: vertical ? 20 : 22, fontWeight: 700, color: "#334155" }}>
                  {botBar.detail}
                </div>
              ) : null}
              <div
                style={{
                  marginTop: 18,
                  height: vertical ? 24 : 24,
                  width: "100%",
                  borderRadius: 999,
                  backgroundColor: "rgba(56,189,248,0.14)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    borderRadius: 999,
                    width: `${barProgress * botRatio * 100}%`,
                    backgroundColor: botTone.main,
                  }}
                />
              </div>
            </div>
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              padding: "12px 28px",
              borderRadius: 999,
              backgroundColor: C.midnight,
              color: C.white,
              fontFamily: MONO,
              fontSize: vertical ? 20 : 23,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textAlign: "center",
              maxWidth: "100%",
            }}
          >
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: "50%",
                backgroundColor: C.signalAmber,
                flexShrink: 0,
              }}
            />
            <span>{darkPill}</span>
          </div>

          <SlamBadgeLine
            badge={resultBadge}
            label={resultLabel}
            accent="amber"
            fontSize={vertical ? 42 : 48}
            lightSurface
            startFrame={14}
          />

          {showProof ? (
            <div style={{ width: "100%", marginTop: 2 }}>
              <ProofStrip
                src={scene.screenshot}
                windowTitle={`${scene.pageLabel}${visual.windowTag ? ` · ${visual.windowTag}` : ""}`}
                capturedOn={scene.capturedOn}
                viewportHeight={276}
                accentColor={C.signalCoral}
                lightSurface
                localProgress={localProgress}
                startFrame={12}
                maxScrollPct={24}
              />
            </div>
          ) : null}
        </div>

        <WordCaptions
          words={scene.words}
          time={t}
          activeBg={activeCaptionBg}
          lightSurface
          vertical={vertical}
          top={captionTop}
          left={box.left}
          width={box.width}
        />

        {flashOpacity > 0 ? (
          <AbsoluteFill style={{ backgroundColor: C.white, opacity: flashOpacity, pointerEvents: "none", zIndex: 50 }} />
        ) : null}
      </FrostGridBackground>
    );
  }

  // 5. ROADMAP-AGENDA (Light Frost-Slate grid! Left-aligned blue kicker + bold title with colored keyword, 3-4 elevated white numbered cards with pillar badges, waving PulseBot!)
  if (mode === "roadmap-agenda") {
    const items: Array<{ num: string; title: string; subtitle?: string; pillar: DevSignalPillar }> = visual.cards?.length
      ? visual.cards.map((c, i) => ({
          num: c.tag && /^\d+$/.test(c.tag) ? c.tag.padStart(2, "0") : `0${i + 1}`,
          title: c.title,
          subtitle: c.subtitle,
          pillar: c.pillar ?? inferPillar(c.tag, i),
        }))
      : (visual.checklist ?? ["Download from official repo", "Verify SHA-256 hash", "Check VirusTotal report", "Skip default takeover"]).map((label, i) => ({
          num: `0${i + 1}`,
          title: label,
          pillar: PILLAR_ORDER[i % PILLAR_ORDER.length],
        }));

    const [autoOne, autoTwo] = splitHeadline(scene.headline);
    const titleOne = visual.lineOne ?? autoOne;
    const titleTwo = visual.lineTwo ?? autoTwo;
    const eyebrow = visual.eyebrow ?? "IN THIS CHECKLIST";
    const showProof = !visual.hideProof && vertical;
    const proofViewport = items.length >= 4 ? 304 : 368;

    return (
      <FrostGridBackground>
        <HalftoneCorner color={C.signalBlueDeep} opacity={0.1} width={280} height={220} />
        <Audio src={scene.audio} />
        <div style={{ position: "absolute", left: box.left, top: box.top, width: box.width, zIndex: 10 }}>
          <SignalBar
            progress={progress}
            label={visual.kicker ?? "DEV SIGNAL / ROADMAP"}
            polarity="light"
            compact={vertical}
          />
        </div>

        {vertical ? (
          <div
            style={{
              position: "absolute",
              left: box.left,
              top: 202,
              width: box.width,
              display: "flex",
              flexDirection: "column",
              gap: 18,
              zIndex: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontFamily: DISPLAY,
                    fontSize: 21,
                    fontWeight: 800,
                    letterSpacing: "0.18em",
                    color: C.signalBlueDeep,
                    textTransform: "uppercase",
                  }}
                >
                  {eyebrow}
                </div>
                <div
                  style={{
                    marginTop: 6,
                    fontFamily: DISPLAY,
                    fontSize: 54,
                    fontWeight: 900,
                    lineHeight: 1.03,
                    letterSpacing: "-0.028em",
                    color: C.frostInk,
                  }}
                >
                  {titleOne}{" "}
                  <span style={{ color: C.signalBlueDeep }}>{titleTwo}</span>
                </div>
              </div>
              <div
                style={{
                  position: "relative",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  flexShrink: 0,
                  width: 150,
                }}
              >
                <PixelSparkBurst
                  size={170}
                  startFrame={14}
                  color={C.signalBlue}
                  secondaryColor={C.signalAmber}
                  style={{ position: "absolute", top: -18 }}
                />
                <div
                  style={{
                    marginBottom: 4,
                    padding: "4px 12px",
                    borderRadius: 999,
                    backgroundColor: C.midnight,
                    color: C.signalBlue,
                    fontFamily: MONO,
                    fontSize: 14,
                    fontWeight: 700,
                    zIndex: 2,
                  }}
                >
                  Pulse-Bot
                </div>
                <PulseBot size={108} mood={visual.mood ?? "happy"} wave />
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {items.map((item, idx) => {
                const enter = spring({
                  frame: Math.max(0, frame - idx * 6),
                  fps,
                  config: DEV_SIGNAL.motion.springCrisp,
                });
                return (
                  <div
                    key={`${item.num}-${idx}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 16,
                      padding: items.length >= 4 ? "20px 24px" : "24px 26px",
                      borderRadius: DEV_SIGNAL.chrome.radiusCard,
                      backgroundColor: C.frostCard,
                      border: `2px solid ${C.frostBorder}`,
                      boxShadow: "0 14px 32px rgba(15,23,42,0.08)",
                      transform: `translateX(${(1 - enter) * -44}px)`,
                      opacity: enter,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 20, minWidth: 0 }}>
                      <span
                        style={{
                          fontFamily: MONO,
                          fontSize: 28,
                          fontWeight: 800,
                          color: C.signalBlueDeep,
                          flexShrink: 0,
                        }}
                      >
                        {item.num}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontFamily: DISPLAY,
                            fontSize: 30,
                            fontWeight: 800,
                            color: C.frostInk,
                            lineHeight: 1.14,
                          }}
                        >
                          {item.title}
                        </div>
                        {item.subtitle ? (
                          <div
                            style={{
                              marginTop: 2,
                              fontFamily: MONO,
                              fontSize: 17,
                              fontWeight: 600,
                              color: C.frostMuted,
                            }}
                          >
                            {item.subtitle}
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <PillarChip pillar={item.pillar} size="sm" />
                  </div>
                );
              })}
            </div>

            {showProof ? (
              <div style={{ marginTop: 4 }}>
                <ProofStrip
                  src={scene.screenshot}
                  windowTitle={`${scene.pageLabel}${visual.windowTag ? ` · ${visual.windowTag}` : ""}`}
                  capturedOn={scene.capturedOn}
                  viewportHeight={proofViewport}
                  accentColor={C.signalBlueDeep}
                  lightSurface
                  localProgress={localProgress}
                  startFrame={14}
                  maxScrollPct={22}
                />
              </div>
            ) : null}
          </div>
        ) : (
          <div
            style={{
              position: "absolute",
              left: box.left,
              top: 132,
              width: box.width,
              height: 750,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 56,
              zIndex: 10,
            }}
          >
            <div style={{ flex: 1, maxWidth: 1240 }}>
              <div
                style={{
                  fontFamily: DISPLAY,
                  fontSize: 26,
                  fontWeight: 800,
                  letterSpacing: "0.2em",
                  color: C.signalBlueDeep,
                  textTransform: "uppercase",
                }}
              >
                {eyebrow}
              </div>
              <div
                style={{
                  fontFamily: DISPLAY,
                  fontSize: 78,
                  fontWeight: 900,
                  letterSpacing: "-0.03em",
                  color: C.frostInk,
                  marginTop: 8,
                  marginBottom: 34,
                }}
              >
                {titleOne}{" "}
                <span style={{ color: C.signalBlueDeep }}>{titleTwo}</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                {items.map((item, idx) => {
                  const enter = spring({
                    frame: Math.max(0, frame - idx * 6),
                    fps,
                    config: DEV_SIGNAL.motion.springCrisp,
                  });
                  return (
                    <div
                      key={`${item.num}-${idx}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "24px 34px",
                        borderRadius: DEV_SIGNAL.chrome.radiusCard,
                        backgroundColor: C.frostCard,
                        border: `2px solid ${C.frostBorder}`,
                        boxShadow: "0 14px 36px rgba(15,23,42,0.08)",
                        transform: `translateX(${(1 - enter) * -48}px)`,
                        opacity: enter,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
                        <span style={{ fontFamily: MONO, fontSize: 30, fontWeight: 800, color: C.signalBlueDeep }}>
                          {item.num}
                        </span>
                        <span style={{ fontFamily: DISPLAY, fontSize: 36, fontWeight: 800, color: C.frostInk }}>
                          {item.title}
                        </span>
                      </div>
                      <PillarChip pillar={item.pillar} size="sm" />
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", position: "relative" }}>
              <PixelSparkBurst size={220} startFrame={16} color={C.signalBlue} secondaryColor={C.signalAmber} style={{ position: "absolute", top: -40 }} />
              <div
                style={{
                  marginBottom: 14,
                  padding: "8px 20px",
                  borderRadius: 999,
                  backgroundColor: C.midnight,
                  color: C.signalBlue,
                  fontFamily: MONO,
                  fontSize: 20,
                  fontWeight: 700,
                }}
              >
                Pulse-Bot
              </div>
              <PulseBot size={250} mood={visual.mood ?? "happy"} wave />
            </div>
          </div>
        )}

        <WordCaptions
          words={scene.words}
          time={t}
          activeBg={activeCaptionBg}
          lightSurface
          vertical={vertical}
          top={captionTop}
          left={box.left}
          width={box.width}
        />

        {flashOpacity > 0 ? (
          <AbsoluteFill style={{ backgroundColor: C.white, opacity: flashOpacity, pointerEvents: "none", zIndex: 50 }} />
        ) : null}
      </FrostGridBackground>
    );
  }

  // 6. SCREENSHOT (Dark Repo-of-the-Day MacWindow screenshot matching image.png top panels 3 & 4)
  return (
    <KeynoteGridBackground glowX="50%" glowY="40%" glowColor="rgba(56,189,248,0.18)">
      <Audio src={scene.audio} />
      <div style={{ position: "absolute", left: box.left, top: box.top, width: box.width, zIndex: 10 }}>
        <SignalBar
          progress={progress}
          label={visual.kicker ?? SERIES}
          polarity="dark"
          compact={vertical}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: box.left,
          top: vertical ? 202 : 124,
          width: box.width,
          display: "flex",
          flexDirection: "column",
          gap: 24,
          zIndex: 10,
        }}
      >
        <div
          style={{
            fontFamily: DISPLAY,
            fontSize: vertical ? 58 : 64,
            fontWeight: 900,
            lineHeight: 1.04,
            letterSpacing: "-0.025em",
            color: C.white,
          }}
        >
          {scene.headline}
        </div>
        <ProofStrip
          src={scene.screenshot}
          windowTitle={`${scene.pageLabel}${visual.windowTag ? ` · ${visual.windowTag}` : ""}`}
          capturedOn={scene.capturedOn}
          viewportHeight={vertical ? 688 : 540}
          accentColor={accent}
          localProgress={localProgress}
          startFrame={2}
          maxScrollPct={24}
          objectFit={vertical ? "cover" : "contain"}
        />
        <div
          style={{
            fontFamily: MONO,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: "0.08em",
            color: C.slate,
            textAlign: "center",
          }}
        >
          {`SCREENSHOT · ${scene.capturedOn}`}
        </div>
      </div>

      <WordCaptions
        words={scene.words}
        time={t}
        activeBg={activeCaptionBg}
        lightSurface={false}
        vertical={vertical}
        top={captionTop}
        left={box.left}
        width={box.width}
      />

      {flashOpacity > 0 ? (
        <AbsoluteFill style={{ backgroundColor: C.signalBlue, opacity: flashOpacity, pointerEvents: "none", zIndex: 50 }} />
      ) : null}
    </KeynoteGridBackground>
  );
};

export default function Video() {
  useFonts();
  let from = 0;
  return (
    <AbsoluteFill>
      {SCENES.map((scene, index) => {
        const start = from;
        from += scene.durationInFrames;
        return (
          <Sequence key={index} from={start} durationInFrames={scene.durationInFrames}>
            <Scene scene={scene} index={index} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}
