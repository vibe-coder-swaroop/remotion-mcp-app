import React from "react";
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { DEV_SIGNAL, type DevSignalPillar } from "./devSignalTheme";
import {
  DevSignalLogoMark,
  FrostGridBackground,
  HalftoneCorner,
  KeynoteGridBackground,
  MacWindowFrame,
  PillarBadge,
  PixelSparkBurst,
  PulseBot,
  ShortsCaptionSlam,
  SignalCaptionPill,
  SignalProgressBar,
  SignalSlashBackground,
} from "./components";

export const ChapterSlamScene: React.FC<{
  chapterLabel?: string;
  pillar?: DevSignalPillar;
  eyebrow: string;
  lineOne: string;
  lineTwo: string;
  accent?: "blue" | "amber";
  progress?: number;
}> = ({
  chapterLabel = "DEV SIGNAL / 01",
  pillar = "BUILD",
  eyebrow,
  lineOne,
  lineTwo,
  accent = "blue",
  progress = 0.2,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const slam = spring({ frame, fps, config: DEV_SIGNAL.motion.springCrisp });
  const lineTwoDelay = spring({
    frame: Math.max(0, frame - 5),
    fps,
    config: DEV_SIGNAL.motion.springPop,
  });
  const accentColor =
    accent === "amber" ? DEV_SIGNAL.colors.signalAmber : DEV_SIGNAL.colors.signalBlue;
  const barWidth = interpolate(frame, [8, 28], [0, isVertical ? 320 : 420], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <SignalSlashBackground accentColor={accentColor}>
      <SignalProgressBar progress={progress} label={chapterLabel} compact={isVertical} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          padding: isVertical ? "0 72px" : "0 120px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: isVertical ? 24 : 20,
            transform: `translateY(${(1 - slam) * 44}px)`,
            opacity: slam,
          }}
        >
          <PillarBadge pillar={pillar} size={isVertical ? "md" : "md"} />
          <div
            style={{
              fontFamily: DEV_SIGNAL.typography.display,
              fontSize: isVertical ? 30 : 28,
              fontWeight: 800,
              letterSpacing: "0.22em",
              color: DEV_SIGNAL.colors.signalAmber,
              textTransform: "uppercase",
              marginTop: 8,
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              fontFamily: DEV_SIGNAL.typography.display,
              fontSize: isVertical ? 112 : 128,
              fontWeight: 900,
              lineHeight: 0.94,
              letterSpacing: "-0.03em",
              color: DEV_SIGNAL.colors.white,
              textTransform: "uppercase",
            }}
          >
            {lineOne}
          </div>
          <div
            style={{
              fontFamily: DEV_SIGNAL.typography.display,
              fontSize: isVertical ? 112 : 128,
              fontWeight: 900,
              lineHeight: 0.94,
              letterSpacing: "-0.03em",
              color: accentColor,
              textTransform: "uppercase",
              textShadow: `0 0 60px ${accent === "amber" ? DEV_SIGNAL.colors.signalAmberGlow : DEV_SIGNAL.colors.signalBlueGlow}`,
              transform: `scale(${0.92 + lineTwoDelay * 0.08})`,
              opacity: lineTwoDelay,
            }}
          >
            {lineTwo}
          </div>
          <div
            style={{
              marginTop: 18,
              height: 10,
              width: barWidth,
              borderRadius: 999,
              background: `linear-gradient(90deg, ${DEV_SIGNAL.colors.signalAmber}, ${accentColor})`,
              transform: "skewX(-20deg)",
            }}
          />
        </div>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          right: isVertical ? 56 : 64,
          bottom: isVertical ? 64 : 44,
          display: "flex",
          alignItems: "center",
          gap: 14,
          fontFamily: DEV_SIGNAL.typography.mono,
          fontSize: isVertical ? 28 : 24,
          fontWeight: 700,
          color: DEV_SIGNAL.colors.slate,
        }}
      >
        <DevSignalLogoMark size={isVertical ? 52 : 44} glow={false} />
        {DEV_SIGNAL.brand.handle}
      </div>
    </SignalSlashBackground>
  );
};

export const RoadmapAgendaScene: React.FC<{
  heading?: string;
  headingAccent?: string;
  eyebrow?: string;
  items: Array<{ num: string; label: string; pillar: DevSignalPillar }>;
  progress?: number;
}> = ({
  heading = "What you'll",
  headingAccent = "build",
  eyebrow = "IN THIS VIDEO",
  items,
  progress = 0.16,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <FrostGridBackground>
      <SignalProgressBar
        progress={progress}
        label="DEV SIGNAL / ROADMAP"
        polarity="light"
      />
      <AbsoluteFill
        style={{
          padding: "130px 96px 80px",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 56,
        }}
      >
        <div style={{ flex: 1, maxWidth: 1220 }}>
          <div
            style={{
              fontFamily: DEV_SIGNAL.typography.display,
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: "0.2em",
              color: DEV_SIGNAL.colors.signalBlueDeep,
              textTransform: "uppercase",
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              fontFamily: DEV_SIGNAL.typography.display,
              fontSize: 82,
              fontWeight: 900,
              letterSpacing: "-0.03em",
              color: DEV_SIGNAL.colors.frostInk,
              marginTop: 8,
              marginBottom: 38,
            }}
          >
            {heading}{" "}
            <span style={{ color: DEV_SIGNAL.colors.signalBlueDeep }}>
              {headingAccent}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            {items.map((item, idx) => {
              const cardEnter = spring({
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
                    padding: "26px 34px",
                    borderRadius: DEV_SIGNAL.chrome.radiusCard,
                    backgroundColor: DEV_SIGNAL.colors.frostCard,
                    border: `2px solid ${DEV_SIGNAL.colors.frostBorder}`,
                    boxShadow: "0 14px 36px rgba(15, 23, 42, 0.08)",
                    transform: `translateX(${(1 - cardEnter) * -48}px)`,
                    opacity: cardEnter,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
                    <span
                      style={{
                        fontFamily: DEV_SIGNAL.typography.mono,
                        fontSize: 30,
                        fontWeight: 800,
                        color: DEV_SIGNAL.colors.signalBlueDeep,
                      }}
                    >
                      {item.num}
                    </span>
                    <span
                      style={{
                        fontFamily: DEV_SIGNAL.typography.display,
                        fontSize: 38,
                        fontWeight: 800,
                        color: DEV_SIGNAL.colors.frostInk,
                      }}
                    >
                      {item.label}
                    </span>
                  </div>
                  <PillarBadge pillar={item.pillar} size="sm" />
                </div>
              );
            })}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-end",
            alignSelf: "flex-end",
            paddingBottom: 20,
            position: "relative",
          }}
        >
          <PixelSparkBurst size={220} startFrame={18} style={{ position: "absolute", top: -40 }} />
          <div
            style={{
              marginBottom: 14,
              padding: "8px 20px",
              borderRadius: 999,
              backgroundColor: DEV_SIGNAL.colors.midnight,
              color: DEV_SIGNAL.colors.signalBlue,
              fontFamily: DEV_SIGNAL.typography.mono,
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            Pulse-Bot
          </div>
          <PulseBot size={260} mood="happy" />
        </div>
      </AbsoluteFill>
    </FrostGridBackground>
  );
};

export const LicenseSpotlightScene: React.FC<{
  repoPath: string;
  dimmedTop: string;
  highlightLabel: string;
  highlightText: string;
  dimmedBottom: string;
  captionPrefix?: string;
  captionHighlight: string;
  captionSuffix?: string;
  captureLabel?: string;
  progress?: number;
}> = ({
  repoPath,
  dimmedTop,
  highlightLabel,
  highlightText,
  dimmedBottom,
  captionPrefix = "needs",
  captionHighlight,
  captionSuffix = "before commercial SaaS",
  captureLabel,
  progress = 0.48,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: DEV_SIGNAL.motion.springPop,
  });

  return (
    <FrostGridBackground>
      <SignalProgressBar
        progress={progress}
        label="DEV SIGNAL / THE FINE PRINT"
        polarity="light"
      />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          padding: "110px 120px 72px",
          gap: 38,
        }}
      >
        <MacWindowFrame
          title={`${repoPath} · LICENSE`}
          statusBadge={captureLabel}
          width={1420}
        >
          <div
            style={{
              padding: "46px 54px",
              fontFamily: DEV_SIGNAL.typography.mono,
              fontSize: 28,
              lineHeight: 1.55,
              display: "flex",
              flexDirection: "column",
              gap: 30,
            }}
          >
            <div style={{ color: DEV_SIGNAL.colors.slate, opacity: 0.36 }}>{dimmedTop}</div>
            <div
              style={{
                padding: "30px 36px",
                borderRadius: 16,
                backgroundColor: DEV_SIGNAL.colors.white,
                color: DEV_SIGNAL.colors.frostInk,
                border: `4px solid ${DEV_SIGNAL.colors.signalAmber}`,
                boxShadow: `0 0 ${Math.round(52 * pop)}px ${DEV_SIGNAL.colors.signalAmberGlow}`,
                transform: `scale(${0.95 + pop * 0.05})`,
              }}
            >
              <div
                style={{
                  fontFamily: DEV_SIGNAL.typography.display,
                  fontSize: 20,
                  fontWeight: 900,
                  letterSpacing: "0.14em",
                  color: DEV_SIGNAL.colors.signalAmberInk,
                  textTransform: "uppercase",
                  marginBottom: 12,
                }}
              >
                {highlightLabel}
              </div>
              <div style={{ fontWeight: 700 }}>{highlightText}</div>
            </div>
            <div style={{ color: DEV_SIGNAL.colors.slate, opacity: 0.28 }}>{dimmedBottom}</div>
          </div>
        </MacWindowFrame>

        <SignalCaptionPill
          prefix={captionPrefix}
          highlight={captionHighlight}
          suffix={captionSuffix}
          accent="amber"
          fontSize={34}
        />
      </AbsoluteFill>
    </FrostGridBackground>
  );
};

export const ArchitectureFlowScene: React.FC<{
  eyebrow?: string;
  heading?: string;
  headingAccent?: string;
  nodes: string[];
  activeIndex?: number;
  captionPrefix?: string;
  captionHighlight?: string;
  captionSuffix?: string;
  progress?: number;
}> = ({
  eyebrow = "HOW ALL THREE WORK",
  heading = "Signals on a",
  headingAccent = "canvas",
  nodes,
  activeIndex = 0,
  captionPrefix = "All three let you",
  captionHighlight = "build",
  captionSuffix = "AI workflows",
  progress = 0.68,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: DEV_SIGNAL.motion.springCrisp });
  const pulsePos = interpolate((frame * 2) % 90, [0, 90], [0, 100]);

  return (
    <KeynoteGridBackground glowX="26%" glowY="50%">
      <SignalProgressBar progress={progress} label="DEV SIGNAL / ARCHITECTURE" />
      <AbsoluteFill
        style={{
          padding: "130px 104px 72px",
          justifyContent: "space-between",
        }}
      >
        <div>
          <div
            style={{
              fontFamily: DEV_SIGNAL.typography.display,
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: "0.2em",
              color: DEV_SIGNAL.colors.signalBlue,
              textTransform: "uppercase",
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              fontFamily: DEV_SIGNAL.typography.display,
              fontSize: 80,
              fontWeight: 900,
              letterSpacing: "-0.03em",
              color: DEV_SIGNAL.colors.white,
              marginTop: 10,
            }}
          >
            {heading}{" "}
            <span style={{ color: DEV_SIGNAL.colors.signalBlue }}>{headingAccent}</span>
          </div>
        </div>

        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 48px",
            margin: "auto 0",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 160,
              right: 160,
              top: "50%",
              height: 4,
              transform: "translateY(-50%)",
              backgroundColor: "rgba(148,163,184,0.22)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: `${pulsePos - 20}%`,
                width: "26%",
                background: `linear-gradient(90deg, transparent, ${DEV_SIGNAL.colors.signalBlue}, transparent)`,
              }}
            />
          </div>

          {nodes.map((node, idx) => {
            const isActive = idx === activeIndex;
            const nodeSpring = spring({
              frame: Math.max(0, frame - idx * 5),
              fps,
              config: DEV_SIGNAL.motion.springPop,
            });
            return (
              <div
                key={`${node}-${idx}`}
                style={{
                  position: "relative",
                  zIndex: 10,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 20,
                  opacity: isActive ? enter : 0.34 * nodeSpring,
                  transform: `scale(${(isActive ? 1.08 : 0.94) * (0.88 + nodeSpring * 0.12)})`,
                }}
              >
                <div
                  style={{
                    width: isActive ? 220 : 184,
                    height: isActive ? 220 : 184,
                    borderRadius: 34,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: DEV_SIGNAL.typography.mono,
                    fontSize: isActive ? 34 : 26,
                    fontWeight: 800,
                    background: isActive
                      ? `linear-gradient(145deg, ${DEV_SIGNAL.colors.signalBlue}, ${DEV_SIGNAL.colors.signalBlueDeep})`
                      : DEV_SIGNAL.colors.slateSurface,
                    color: isActive ? DEV_SIGNAL.colors.abyss : DEV_SIGNAL.colors.white,
                    border: isActive
                      ? "3px solid rgba(248,250,252,0.45)"
                      : "2px solid rgba(148,163,184,0.35)",
                    boxShadow: isActive
                      ? `0 0 70px ${DEV_SIGNAL.colors.signalBlueGlow}`
                      : undefined,
                    transform: isActive ? "rotate(-4deg)" : undefined,
                  }}
                >
                  {node}
                </div>
                <span
                  style={{
                    padding: "8px 22px",
                    borderRadius: 999,
                    fontFamily: DEV_SIGNAL.typography.display,
                    fontSize: 22,
                    fontWeight: 800,
                    backgroundColor: isActive
                      ? DEV_SIGNAL.colors.signalBlue
                      : "rgba(30,41,59,0.8)",
                    color: isActive ? DEV_SIGNAL.colors.abyss : DEV_SIGNAL.colors.slate,
                  }}
                >
                  {isActive ? "ACTIVE" : `STEP ${idx + 1}`}
                </span>
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ width: 150 }} />
          <SignalCaptionPill
            prefix={captionPrefix}
            highlight={captionHighlight}
            suffix={captionSuffix}
            accent="blue"
            fontSize={36}
          />
          <PulseBot size={140} mood="code" />
        </div>
      </AbsoluteFill>
    </KeynoteGridBackground>
  );
};

export const ShortsHookScene: React.FC<{
  lineOne: string;
  lineTwo: string;
  cardEyebrow: string;
  cardTitle: string;
  cardStat: string;
  captionLead?: string;
  captionHighlight?: string;
  progress?: number;
}> = ({
  lineOne,
  lineTwo,
  cardEyebrow,
  cardTitle,
  cardStat,
  captionLead = "Your stack is",
  captionHighlight = "bloated.",
  progress = 0.14,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: DEV_SIGNAL.motion.springPop,
  });

  return (
    <SignalSlashBackground accentColor={DEV_SIGNAL.colors.signalAmber}>
      <SignalProgressBar
        progress={progress}
        label={DEV_SIGNAL.brand.seriesShorts}
        compact
      />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          padding: "120px 150px 120px 70px",
          gap: 56,
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontFamily: DEV_SIGNAL.typography.display,
              fontSize: 108,
              fontWeight: 900,
              lineHeight: 0.94,
              letterSpacing: "-0.03em",
              color: DEV_SIGNAL.colors.white,
              textTransform: "uppercase",
            }}
          >
            {lineOne}
          </div>
          <div
            style={{
              fontFamily: DEV_SIGNAL.typography.display,
              fontSize: 112,
              fontWeight: 900,
              lineHeight: 0.96,
              letterSpacing: "-0.03em",
              color: DEV_SIGNAL.colors.signalAmber,
              textShadow: `0 0 54px ${DEV_SIGNAL.colors.signalAmberGlow}`,
              marginTop: 8,
            }}
          >
            {lineTwo}
          </div>
        </div>

        <div
          style={{
            width: "100%",
            maxWidth: 820,
            padding: "54px 58px",
            borderRadius: 34,
            backgroundColor: DEV_SIGNAL.colors.white,
            border: `5px solid ${DEV_SIGNAL.colors.signalAmber}`,
            boxShadow: "0 40px 100px rgba(2,6,23,0.5)",
            transform: `rotate(-3deg) scale(${0.86 + cardIn * 0.14})`,
            opacity: cardIn,
          }}
        >
          <div
            style={{
              fontFamily: DEV_SIGNAL.typography.display,
              fontSize: 28,
              fontWeight: 800,
              letterSpacing: "0.18em",
              color: DEV_SIGNAL.colors.frostMuted,
              textTransform: "uppercase",
            }}
          >
            {cardEyebrow}
          </div>
          <div
            style={{
              fontFamily: DEV_SIGNAL.typography.mono,
              fontSize: 58,
              fontWeight: 800,
              color: DEV_SIGNAL.colors.frostInk,
              marginTop: 18,
            }}
          >
            {cardTitle}
          </div>
          <div
            style={{
              fontFamily: DEV_SIGNAL.typography.mono,
              fontSize: 82,
              fontWeight: 900,
              color: DEV_SIGNAL.colors.signalCoral,
              marginTop: 14,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {cardStat}
          </div>
        </div>

        <ShortsCaptionSlam
          fontSize={54}
          words={[
            { text: captionLead },
            { text: captionHighlight, active: true, accent: "amber" },
          ]}
        />
      </AbsoluteFill>
    </SignalSlashBackground>
  );
};

export const HeroSonarRevealScene: React.FC<{
  toolName: string;
  subtitle: string;
  badgeText?: string;
  logoSrc?: string;
  progress?: number;
}> = ({
  toolName,
  subtitle,
  logoSrc,
  badgeText = `MEET ${toolName.toUpperCase()}!`,
  progress = 0.36,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const iconPop = spring({ frame, fps, config: DEV_SIGNAL.motion.springPop });
  const ring1 = ((frame * 0.02) % 1);
  const ring2 = (((frame * 0.02) + 0.5) % 1);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 42%, rgba(56,189,248,0.28), ${DEV_SIGNAL.colors.abyss} 68%)`,
        overflow: "hidden",
      }}
    >
      <SignalProgressBar
        progress={progress}
        label={DEV_SIGNAL.brand.seriesShorts}
        compact
      />
      {[ring1, ring2].map((r, idx) => (
        <div
          key={idx}
          style={{
            position: "absolute",
            left: "50%",
            top: "42%",
            width: 340 + r * 540,
            height: 340 + r * 540,
            transform: "translate(-50%, -50%)",
            borderRadius: "50%",
            border: `4px solid ${DEV_SIGNAL.colors.signalBlue}`,
            opacity: (1 - r) * 0.55,
            pointerEvents: "none",
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "42%",
          width: 680,
          height: 680,
          transform: "translate(-50%, -50%)",
          borderRadius: "50%",
          border: `2px dashed rgba(56, 189, 248, 0.28)`,
          pointerEvents: "none",
        }}
      />

      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          padding: "120px 150px 120px 70px",
        }}
      >
        <PixelSparkBurst size={420} startFrame={6} style={{ position: "absolute", top: "24%" }} />
        <div
          style={{
            width: 280,
            height: 280,
            borderRadius: 68,
            backgroundColor: DEV_SIGNAL.colors.white,
            border: `7px solid ${DEV_SIGNAL.colors.signalBlue}`,
            boxShadow: `0 0 84px ${DEV_SIGNAL.colors.signalBlueGlow}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: `scale(${0.68 + iconPop * 0.32})`,
          }}
        >
          {logoSrc ? (
            <Img src={logoSrc} style={{ width: 200, height: 200, objectFit: "contain" }} />
          ) : (
            <span style={{ fontFamily: DEV_SIGNAL.typography.display, fontSize: 150, fontWeight: 900, color: DEV_SIGNAL.colors.midnight }}>
              {toolName.charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        <div
          style={{
            marginTop: 52,
            fontFamily: DEV_SIGNAL.typography.display,
            fontSize: 122,
            fontWeight: 900,
            letterSpacing: "-0.03em",
            color: DEV_SIGNAL.colors.white,
          }}
        >
          {toolName}
        </div>
        <div
          style={{
            marginTop: 22,
            padding: "20px 44px",
            borderRadius: 999,
            backgroundColor: DEV_SIGNAL.colors.midnight,
            border: "2px solid rgba(56, 189, 248, 0.45)",
            fontFamily: DEV_SIGNAL.typography.display,
            fontSize: 38,
            fontWeight: 700,
            color: DEV_SIGNAL.colors.white,
          }}
        >
          {subtitle}
        </div>

        <div style={{ marginTop: 112 }}>
          <ShortsCaptionSlam
            fontSize={58}
            words={badgeText.split(" ").map((w, idx, arr) => ({
              text: w,
              active: idx === arr.length - 1,
              accent: "blue",
            }))}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const BenchmarkFlipScene: React.FC<{
  headline: string;
  headlineAccent: string;
  oldLabel: string;
  oldValue: number;
  newLabel: string;
  newValue: number;
  unit?: string;
  badgeText?: string;
  resultLabel?: string;
  progress?: number;
}> = ({
  headline,
  headlineAccent,
  oldLabel,
  oldValue,
  newLabel,
  newValue,
  unit = "ms",
  badgeText = "README BENCHMARK",
  resultLabel = "DIFFERENCE",
  progress = 0.72,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const barProgress = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: DEV_SIGNAL.motion.springCrisp,
  });
  const maxValue = Math.max(1, oldValue, newValue);
  const oldRatio = Math.max(0.06, Math.min(1, oldValue / maxValue));
  const newRatio = Math.max(0.06, Math.min(1, newValue / maxValue));
  const foldChange = Math.max(1, Math.round(maxValue / Math.max(1, Math.min(oldValue, newValue))));
  const shownOld = Math.round(oldValue * barProgress);
  const shownNew = Math.round(newValue * barProgress);

  return (
    <FrostGridBackground>
      <SignalProgressBar
        progress={progress}
        label="DEV SIGNAL · BENCHMARK"
        polarity="light"
        compact={isVertical}
      />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          padding: isVertical ? "120px 150px 120px 70px" : "120px 140px",
          gap: isVertical ? 54 : 42,
        }}
      >
        <div
          style={{
            fontFamily: DEV_SIGNAL.typography.display,
            fontSize: isVertical ? 82 : 84,
            fontWeight: 900,
            letterSpacing: "-0.03em",
            color: DEV_SIGNAL.colors.frostInk,
            textAlign: "center",
          }}
        >
          {headline}{" "}
          <span style={{ color: DEV_SIGNAL.colors.signalAmber }}>{headlineAccent}</span>
        </div>

        <div
          style={{
            width: "100%",
            maxWidth: isVertical ? 900 : 1280,
            display: "flex",
            flexDirection: "column",
            gap: isVertical ? 34 : 28,
          }}
        >
          <div
            style={{
              padding: isVertical ? "38px 42px" : "32px 42px",
              borderRadius: 28,
              backgroundColor: DEV_SIGNAL.colors.frostCard,
              border: `2px solid ${DEV_SIGNAL.colors.frostBorder}`,
              opacity: 0.72,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontFamily: DEV_SIGNAL.typography.mono,
                fontSize: isVertical ? 38 : 34,
                fontWeight: 700,
                color: DEV_SIGNAL.colors.frostMuted,
              }}
            >
              <span>{oldLabel}</span>
              <span style={{ color: DEV_SIGNAL.colors.signalCoral, fontVariantNumeric: "tabular-nums" }}>
                {shownOld.toLocaleString()} {unit}
              </span>
            </div>
            <div
              style={{
                marginTop: 22,
                height: isVertical ? 26 : 22,
                borderRadius: 999,
                width: `${barProgress * oldRatio * 100}%`,
                backgroundColor: "#FECDD3",
              }}
            />
          </div>

          <div
            style={{
              padding: isVertical ? "42px 44px" : "36px 44px",
              borderRadius: 28,
              backgroundColor: DEV_SIGNAL.colors.frostCard,
              border: `5px solid ${DEV_SIGNAL.colors.signalBlue}`,
              boxShadow: `0 22px 60px rgba(2, 132, 199, 0.16)`,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontFamily: DEV_SIGNAL.typography.mono,
                fontSize: isVertical ? 42 : 36,
                fontWeight: 800,
                color: DEV_SIGNAL.colors.frostInk,
              }}
            >
              <span>{newLabel}</span>
              <span style={{ color: DEV_SIGNAL.colors.signalBlueDeep, fontVariantNumeric: "tabular-nums" }}>
                {shownNew.toLocaleString()} {unit}
              </span>
            </div>
            <div
              style={{
                marginTop: 22,
                height: isVertical ? 28 : 24,
                borderRadius: 999,
                width: `${barProgress * newRatio * 100}%`,
                backgroundColor: DEV_SIGNAL.colors.signalBlue,
              }}
            />
          </div>
        </div>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 14,
            padding: "14px 32px",
            borderRadius: 999,
            backgroundColor: DEV_SIGNAL.colors.midnight,
            color: DEV_SIGNAL.colors.white,
            fontFamily: DEV_SIGNAL.typography.mono,
            fontSize: isVertical ? 28 : 24,
            fontWeight: 700,
            letterSpacing: "0.08em",
          }}
        >
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              backgroundColor: DEV_SIGNAL.colors.signalAmber,
            }}
          />
          {badgeText}
        </div>

        <ShortsCaptionSlam
          fontSize={isVertical ? 56 : 52}
          lightSurface
          words={[
            { text: `${foldChange}x`, active: true, accent: "amber" },
            { text: resultLabel },
          ]}
        />
      </AbsoluteFill>
    </FrostGridBackground>
  );
};

export const ShortsCtaScene: React.FC<{
  headlineTop?: string;
  headlineAccent?: string;
  headlineBottom?: string;
  ctaText?: string;
  progress?: number;
}> = ({
  headlineTop = "Discover",
  headlineAccent = "Amazing",
  headlineBottom = "GitHub Repos!",
  ctaText = `Follow ${DEV_SIGNAL.brand.handle}`,
  progress = 0.98,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: DEV_SIGNAL.motion.springPop });

  return (
    <SignalSlashBackground>
      <SignalProgressBar progress={progress} label="DEV SIGNAL · FOLLOW" compact />
      <HalftoneCorner />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          padding: "140px 150px 140px 70px",
        }}
      >
        <DevSignalLogoMark size={180} />
        <div
          style={{
            marginTop: 58,
            textAlign: "center",
            fontFamily: DEV_SIGNAL.typography.display,
            fontSize: 84,
            fontWeight: 900,
            lineHeight: 0.98,
            transform: `rotate(-3deg) scale(${0.9 + pop * 0.1})`,
          }}
        >
          <div style={{ color: DEV_SIGNAL.colors.white }}>{headlineTop}</div>
          <div style={{ color: DEV_SIGNAL.colors.signalBlue }}>{headlineAccent}</div>
          <div style={{ color: DEV_SIGNAL.colors.white }}>{headlineBottom}</div>
        </div>
        <div
          style={{
            marginTop: 28,
            width: 520,
            height: 14,
            borderRadius: 999,
            backgroundColor: DEV_SIGNAL.colors.signalAmber,
            transform: "rotate(-3deg)",
          }}
        />
        <div
          style={{
            marginTop: 72,
            display: "inline-flex",
            alignItems: "center",
            gap: 20,
            padding: "30px 64px",
            borderRadius: 28,
            backgroundColor: DEV_SIGNAL.colors.signalBlue,
            color: DEV_SIGNAL.colors.abyss,
            fontFamily: DEV_SIGNAL.typography.display,
            fontSize: 48,
            fontWeight: 900,
            boxShadow: `0 0 60px ${DEV_SIGNAL.colors.signalBlueGlow}`,
          }}
        >
          <span>▶</span>
          {ctaText}
        </div>
        <div
          style={{
            marginTop: 54,
            fontFamily: DEV_SIGNAL.typography.display,
            fontSize: 30,
            fontWeight: 700,
            color: DEV_SIGNAL.colors.slate,
            letterSpacing: "0.04em",
          }}
        >
          {DEV_SIGNAL.brand.hashtags.join("   ")}
        </div>
      </AbsoluteFill>
    </SignalSlashBackground>
  );
};
