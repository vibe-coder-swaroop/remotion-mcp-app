import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  DEV_SIGNAL,
  seededRand,
  type DevSignalPillar,
  type DevSignalPolarity,
} from "./devSignalTheme";

export const PillarBadge: React.FC<{
  pillar: DevSignalPillar;
  size?: "sm" | "md" | "lg";
  style?: React.CSSProperties;
}> = ({ pillar, size = "md", style }) => {
  const token = DEV_SIGNAL.pills[pillar];
  const pad =
    size === "lg"
      ? "10px 26px"
      : size === "sm"
        ? "5px 14px"
        : "8px 20px";
  const fontSize = size === "lg" ? 24 : size === "sm" ? 16 : 20;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        padding: pad,
        borderRadius: DEV_SIGNAL.chrome.radiusPill,
        backgroundColor: token.bg,
        color: token.fg,
        border: `2px solid ${token.border}`,
        fontFamily: DEV_SIGNAL.typography.display,
        fontWeight: 800,
        fontSize,
        letterSpacing: "0.08em",
        lineHeight: 1,
        textTransform: "uppercase",
        ...style,
      }}
    >
      {pillar}
    </span>
  );
};

export const DevSignalLogoMark: React.FC<{
  size?: number;
  glow?: boolean;
}> = ({ size = 72, glow = true }) => {
  const frame = useCurrentFrame();
  const pulse = 0.85 + Math.sin(frame * 0.14) * 0.15;
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        backgroundColor: DEV_SIGNAL.colors.abyss,
        border: `${Math.max(3, Math.round(size * 0.05))}px solid ${DEV_SIGNAL.colors.signalBlue}`,
        boxShadow: glow
          ? `0 0 ${Math.round(size * 0.45 * pulse)}px ${DEV_SIGNAL.colors.signalBlueGlow}`
          : undefined,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <svg viewBox="0 0 48 48" width={size * 0.68} height={size * 0.68} fill="none">
        <path
          d="M8 17L15.5 24L8 31"
          stroke={DEV_SIGNAL.colors.white}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M17.5 30H22L25.5 20.5L29.5 33L33.5 17.5L36.5 25H40.5"
          stroke={DEV_SIGNAL.colors.signalBlue}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

// Load the brand fonts so renders do not depend on what the machine has installed.
const useBrandFonts = () => {
  const [handle] = useState(() => delayRender("brand fonts"));
  useEffect(() => {
    if (document.querySelector('link[data-dev-signal-fonts="1"]')) {
      continueRender(handle);
      return;
    }
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.dataset.devSignalFonts = "1";
    link.href = "https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,600;0,700;0,800;0,900;1,800&family=JetBrains+Mono:wght@500;700;800&display=swap";
    const done = () => continueRender(handle);
    link.onload = () => Promise.all([document.fonts.load("900 40px Montserrat"), document.fonts.load("700 20px 'JetBrains Mono'")]).then(done, done);
    link.onerror = done;
    document.head.appendChild(link);
  }, [handle]);
};

export const SignalProgressBar: React.FC<{
  progress: number;
  label?: string;
  polarity?: DevSignalPolarity;
  compact?: boolean;
}> = ({
  progress,
  label = DEV_SIGNAL.brand.seriesLongform,
  polarity = "dark",
  compact = false,
}) => {
  useBrandFonts();
  const frame = useCurrentFrame();
  const clamped = Math.max(0, Math.min(1, progress));
  const isLight = polarity === "light";
  const sweepPct = ((frame * 2.8) % 140) - 20;
  const dotPulse = 0.6 + 0.4 * Math.sin(frame * 0.22);

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        padding: compact ? "150px 150px 0 70px" : "26px 56px 0",
        zIndex: 40,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          height: compact ? 8 : 6,
          width: "100%",
          borderRadius: 999,
          backgroundColor: isLight
            ? "rgba(15, 23, 42, 0.12)"
            : "rgba(248, 250, 252, 0.14)",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${clamped * 100}%`,
            borderRadius: 999,
            background: `linear-gradient(90deg, ${DEV_SIGNAL.colors.signalBlueDeep}, ${DEV_SIGNAL.colors.signalBlue})`,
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
              background:
                "linear-gradient(90deg, transparent, rgba(248,250,252,0.9), transparent)",
            }}
          />
        </div>
      </div>
      <div
        style={{
          marginTop: compact ? 16 : 14,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontFamily: DEV_SIGNAL.typography.display,
          fontSize: compact ? 24 : 20,
          fontWeight: 700,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: isLight ? DEV_SIGNAL.colors.frostMuted : DEV_SIGNAL.colors.slate,
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
          <span
            style={{
              width: compact ? 12 : 10,
              height: compact ? 12 : 10,
              borderRadius: "50%",
              backgroundColor: DEV_SIGNAL.colors.signalBlue,
              opacity: dotPulse,
              boxShadow: `0 0 14px ${DEV_SIGNAL.colors.signalBlue}`,
            }}
          />
          {label}
        </span>
        <span
          style={{
            fontFamily: DEV_SIGNAL.typography.mono,
            color: isLight ? DEV_SIGNAL.colors.frostInk : DEV_SIGNAL.colors.signalBlue,
            fontWeight: 700,
          }}
        >
          {">_~"}
        </span>
      </div>
    </div>
  );
};

export const HalftoneCorner: React.FC<{
  width?: number;
  height?: number;
  color?: string;
  opacity?: number;
  style?: React.CSSProperties;
}> = ({
  width = 340,
  height = 240,
  color = DEV_SIGNAL.colors.signalBlue,
  opacity = 0.36,
  style,
}) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      bottom: 0,
      width,
      height,
      opacity,
      backgroundImage: `radial-gradient(${color} 3px, transparent 3px)`,
      backgroundSize: "22px 22px",
      maskImage: "linear-gradient(45deg, black 0%, transparent 82%)",
      WebkitMaskImage: "linear-gradient(45deg, black 0%, transparent 82%)",
      pointerEvents: "none",
      ...style,
    }}
  />
);

export const SignalSlashBackground: React.FC<{
  accentColor?: string;
  children?: React.ReactNode;
}> = ({ accentColor = DEV_SIGNAL.colors.signalBlue, children }) => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, 300], [0, 96], {
    extrapolateRight: "extend",
  });
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 78% 22%, rgba(56,189,248,0.22), transparent 55%), linear-gradient(145deg, ${DEV_SIGNAL.colors.abyss} 0%, ${DEV_SIGNAL.colors.midnight} 56%, #091326 100%)`,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: "-25%",
          transform: `translateX(${(drift % 120) - 60}px) rotate(${DEV_SIGNAL.motion.slashAngleDeg}deg)`,
          backgroundImage: `repeating-linear-gradient(90deg, rgba(56,189,248,0.12) 0px, rgba(56,189,248,0.12) 52px, transparent 52px, transparent 116px)`,
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: -120,
          right: -120,
          width: 480,
          height: 480,
          borderRadius: "50%",
          border: `2px solid ${accentColor}`,
          opacity: 0.16,
          pointerEvents: "none",
        }}
      />
      <HalftoneCorner color={accentColor} />
      {children}
    </AbsoluteFill>
  );
};

export const KeynoteGridBackground: React.FC<{
  glowX?: string;
  glowY?: string;
  glowColor?: string;
  children?: React.ReactNode;
}> = ({
  glowX = "50%",
  glowY = "36%",
  glowColor = "rgba(56, 189, 248, 0.18)",
  children,
}) => (
  <AbsoluteFill
    style={{
      backgroundColor: DEV_SIGNAL.colors.abyss,
      backgroundImage: `radial-gradient(circle at ${glowX} ${glowY}, ${glowColor}, transparent 52%), linear-gradient(rgba(248,250,252,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(248,250,252,0.04) 1px, transparent 1px)`,
      backgroundSize: `100% 100%, ${DEV_SIGNAL.motion.gridModulePx}px ${DEV_SIGNAL.motion.gridModulePx}px, ${DEV_SIGNAL.motion.gridModulePx}px ${DEV_SIGNAL.motion.gridModulePx}px`,
      overflow: "hidden",
    }}
  >
    {children}
  </AbsoluteFill>
);

export const FrostGridBackground: React.FC<{
  children?: React.ReactNode;
}> = ({ children }) => (
  <AbsoluteFill
    style={{
      backgroundColor: DEV_SIGNAL.colors.frostCanvas,
      backgroundImage: `radial-gradient(circle at 80% 18%, rgba(56,189,248,0.14), transparent 52%), linear-gradient(${DEV_SIGNAL.colors.frostGridLine} 1.5px, transparent 1.5px), linear-gradient(90deg, ${DEV_SIGNAL.colors.frostGridLine} 1.5px, transparent 1.5px)`,
      backgroundSize: "100% 100%, 64px 64px, 64px 64px",
      overflow: "hidden",
    }}
  >
    {children}
  </AbsoluteFill>
);

export const MacWindowFrame: React.FC<{
  title: string;
  statusBadge?: string;
  statusColor?: string;
  width?: number | string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({
  title,
  statusBadge,
  statusColor = DEV_SIGNAL.colors.signalMint,
  width = "100%",
  style,
  children,
}) => {
  const frame = useCurrentFrame();
  const dotPulse = 0.55 + 0.45 * Math.sin(frame * 0.24);
  return (
    <div
      style={{
        width,
        borderRadius: DEV_SIGNAL.chrome.radiusWindow,
        backgroundColor: DEV_SIGNAL.colors.midnight,
        border: "1.5px solid rgba(148, 163, 184, 0.28)",
        boxShadow: "0 36px 90px rgba(2, 6, 23, 0.42)",
        overflow: "hidden",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 24px",
          backgroundColor: DEV_SIGNAL.colors.abyss,
          borderBottom: "1px solid rgba(148, 163, 184, 0.18)",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          {DEV_SIGNAL.chrome.macDots.map((dot: string) => (
            <span
              key={dot}
              style={{
                width: 14,
                height: 14,
                borderRadius: "50%",
                backgroundColor: dot,
                flexShrink: 0,
              }}
            />
          ))}
          <span
            style={{
              marginLeft: 14,
              fontFamily: DEV_SIGNAL.typography.mono,
              fontSize: 20,
              color: DEV_SIGNAL.colors.slate,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {title}
          </span>
        </div>
        {statusBadge ? (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              fontFamily: DEV_SIGNAL.typography.mono,
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: statusColor,
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                backgroundColor: statusColor,
                opacity: dotPulse,
              }}
            />
            {statusBadge}
          </span>
        ) : null}
      </div>
      <div>{children}</div>
    </div>
  );
};

export const PixelSparkBurst: React.FC<{
  size?: number;
  startFrame?: number;
  color?: string;
  secondaryColor?: string;
  count?: number;
  style?: React.CSSProperties;
}> = ({
  size = 180,
  startFrame = 0,
  color = DEV_SIGNAL.colors.signalBlue,
  secondaryColor = DEV_SIGNAL.colors.signalAmber,
  count = 16,
  style,
}) => {
  const frame = useCurrentFrame();
  const local = frame - startFrame;
  if (local < 0 || local > 42) return null;
  const life = local / 42;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.42;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      style={{ pointerEvents: "none", ...style }}
    >
      {Array.from({ length: count }, (_, i) => {
        const angle = seededRand(i + 3) * Math.PI * 2;
        const speed = 0.55 + seededRand(i + 37) * 0.55;
        const dist = radius * speed * (1 - Math.pow(1 - life, 2));
        const px = Math.round(cx + Math.cos(angle) * dist);
        const py = Math.round(cy + Math.sin(angle) * dist);
        const sq = Math.max(4, Math.round((1 - life) * (8 + seededRand(i + 91) * 10)));
        return (
          <rect
            key={i}
            x={px - sq / 2}
            y={py - sq / 2}
            width={sq}
            height={sq}
            fill={i % 3 === 0 ? secondaryColor : color}
            opacity={1 - life}
          />
        );
      })}
    </svg>
  );
};

export type PulseBotMood = "happy" | "shock" | "code" | "question";

export const PulseBot: React.FC<{
  size?: number;
  mood?: PulseBotMood;
  wave?: boolean;
  style?: React.CSSProperties;
}> = ({ size = 180, mood = "happy", wave = true, style }) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame * 0.1) * 7;
  const blink = frame % 78 >= 74;
  const armAngle = wave ? -14 + Math.sin(frame * 0.16) * 12 : 0;

  let eyeMarkup: React.ReactNode;
  if (blink) {
    eyeMarkup = (
      <>
        <line x1="25" y1="35" x2="35" y2="35" stroke={DEV_SIGNAL.colors.signalBlue} strokeWidth="3" strokeLinecap="round" />
        <line x1="45" y1="35" x2="55" y2="35" stroke={DEV_SIGNAL.colors.signalBlue} strokeWidth="3" strokeLinecap="round" />
      </>
    );
  } else if (mood === "shock") {
    eyeMarkup = (
      <>
        <circle cx="30" cy="34" r="4.2" fill={DEV_SIGNAL.colors.signalAmber} />
        <circle cx="50" cy="34" r="4.2" fill={DEV_SIGNAL.colors.signalAmber} />
      </>
    );
  } else if (mood === "code") {
    eyeMarkup = (
      <text
        x="40"
        y="39"
        textAnchor="middle"
        fill={DEV_SIGNAL.colors.signalBlue}
        fontFamily={DEV_SIGNAL.typography.mono}
        fontSize="14"
        fontWeight="700"
      >
        {">_"}
      </text>
    );
  } else if (mood === "question") {
    eyeMarkup = (
      <text
        x="40"
        y="39"
        textAnchor="middle"
        fill={DEV_SIGNAL.colors.signalAmber}
        fontFamily={DEV_SIGNAL.typography.display}
        fontSize="16"
        fontWeight="800"
      >
        ? ?
      </text>
    );
  } else {
    eyeMarkup = (
      <>
        <path d="M25 36 Q30 29 35 36" stroke={DEV_SIGNAL.colors.signalBlue} strokeWidth="3.2" strokeLinecap="round" fill="none" />
        <path d="M45 36 Q50 29 55 36" stroke={DEV_SIGNAL.colors.signalBlue} strokeWidth="3.2" strokeLinecap="round" fill="none" />
      </>
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size * 1.1,
        transform: `translateY(${bob}px)`,
        filter: "drop-shadow(0 20px 30px rgba(2, 6, 23, 0.35))",
        ...style,
      }}
    >
      <svg viewBox="0 0 80 88" width="100%" height="100%">
        <line x1="40" y1="6" x2="40" y2="16" stroke={DEV_SIGNAL.colors.signalBlue} strokeWidth="3" strokeLinecap="round" />
        <circle cx="40" cy="6" r="4.5" fill={DEV_SIGNAL.colors.signalAmber} />
        <rect x="8" y="27" width="6" height="16" rx="3" fill={DEV_SIGNAL.colors.signalBlue} />
        <rect x="66" y="27" width="6" height="16" rx="3" fill={DEV_SIGNAL.colors.signalBlue} />
        <rect
          x="13"
          y="16"
          width="54"
          height="38"
          rx="14"
          fill={DEV_SIGNAL.colors.white}
          stroke={DEV_SIGNAL.colors.signalBlue}
          strokeWidth="2.5"
        />
        <rect x="20" y="23" width="40" height="24" rx="8" fill={DEV_SIGNAL.colors.abyss} />
        {eyeMarkup}
        {mood !== "code" ? (
          <path
            d={mood === "shock" ? "M35 43 Q40 40 45 43" : "M33 42 Q40 46 47 42"}
            stroke={DEV_SIGNAL.colors.white}
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
        ) : null}
        <g transform={`translate(22 62) rotate(${armAngle})`}>
          <rect x="-14" y="-3" width="14" height="6" rx="3" fill={DEV_SIGNAL.colors.white} stroke={DEV_SIGNAL.colors.signalBlue} strokeWidth="1.5" />
        </g>
        <rect x="24" y="57" width="32" height="24" rx="9" fill={DEV_SIGNAL.colors.slateSurface} stroke={DEV_SIGNAL.colors.signalBlue} strokeWidth="2" />
        <circle cx="40" cy="69" r="5" fill={mood === "shock" ? DEV_SIGNAL.colors.signalAmber : DEV_SIGNAL.colors.signalBlue} />
      </svg>
    </div>
  );
};

export const SignalCaptionPill: React.FC<{
  prefix?: string;
  highlight: string;
  suffix?: string;
  accent?: "blue" | "amber";
  fontSize?: number;
  style?: React.CSSProperties;
}> = ({
  prefix = "",
  highlight,
  suffix = "",
  accent = "blue",
  fontSize = 36,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: DEV_SIGNAL.motion.springCrisp });
  const accentColor =
    accent === "amber" ? DEV_SIGNAL.colors.signalAmber : DEV_SIGNAL.colors.signalBlue;
  const swooshWidth = interpolate(frame, [4, 18], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "16px 38px",
        borderRadius: DEV_SIGNAL.chrome.radiusPill,
        backgroundColor: "rgba(11, 17, 32, 0.92)",
        border: `1.5px solid ${accent === "amber" ? "rgba(245,158,11,0.5)" : "rgba(56,189,248,0.42)"}`,
        boxShadow: "0 18px 46px rgba(2, 6, 23, 0.45)",
        fontFamily: DEV_SIGNAL.typography.display,
        fontSize,
        fontWeight: 800,
        fontStyle: "italic",
        color: DEV_SIGNAL.colors.white,
        transform: `translateY(${(1 - enter) * 18}px)`,
        opacity: enter,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {prefix ? <span style={{ color: DEV_SIGNAL.colors.white }}>{prefix}</span> : null}
        <span style={{ color: accentColor }}>{highlight}</span>
        {suffix ? <span style={{ color: DEV_SIGNAL.colors.slate }}>{suffix}</span> : null}
      </div>
      <div
        style={{
          marginTop: 4,
          height: 4,
          width: `${swooshWidth * 0.48}%`,
          minWidth: swooshWidth > 0 ? 48 : 0,
          borderRadius: 999,
          backgroundColor: accentColor,
          transform: "skewX(-24deg)",
        }}
      />
    </div>
  );
};

export const ShortsCaptionSlam: React.FC<{
  words: Array<{ text: string; active?: boolean; accent?: "blue" | "amber" }>;
  fontSize?: number;
  lightSurface?: boolean;
}> = ({ words, fontSize = 56, lightSurface = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: DEV_SIGNAL.motion.springPop });

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
        fontFamily: DEV_SIGNAL.typography.display,
        fontSize,
        fontWeight: 900,
        letterSpacing: "-0.02em",
        transform: `scale(${0.92 + pop * 0.08})`,
        opacity: pop,
      }}
    >
      {words.map((word, idx) => {
        if (word.active) {
          const bg =
            word.accent === "amber"
              ? DEV_SIGNAL.colors.signalAmber
              : DEV_SIGNAL.colors.signalBlue;
          return (
            <span
              key={`${word.text}-${idx}`}
              style={{
                padding: "6px 24px",
                borderRadius: 16,
                backgroundColor: bg,
                color: DEV_SIGNAL.colors.abyss,
                transform: "rotate(-2.2deg)",
                boxShadow: `0 12px 30px ${word.accent === "amber" ? DEV_SIGNAL.colors.signalAmberGlow : DEV_SIGNAL.colors.signalBlueGlow}`,
              }}
            >
              {word.text}
            </span>
          );
        }
        return (
          <span
            key={`${word.text}-${idx}`}
            style={{
              color: lightSurface ? DEV_SIGNAL.colors.frostInk : DEV_SIGNAL.colors.white,
              opacity: idx === 0 ? 1 : 0.78,
            }}
          >
            {word.text}
          </span>
        );
      })}
    </div>
  );
};
