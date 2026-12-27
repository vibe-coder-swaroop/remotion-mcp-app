import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { DEV_SIGNAL } from "./devSignalTheme";
import { FONTS, SCENES, SERIES } from "./data";

const C = DEV_SIGNAL.colors;
const DISPLAY = "'DSMontserrat', sans-serif";
const MONO = "'DSJetBrainsMono', monospace";

const useFonts = () => {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    Promise.all(
      ([["DSMontserrat", FONTS.display], ["DSJetBrainsMono", FONTS.mono]] as const).map(([name, src]) =>
        new FontFace(name, `url(${src})`, { weight: "100 900" }).load().then((face) => (document.fonts as any).add(face)),
      ),
    )
      .catch(() => undefined)
      .finally(() => continueRender(handle));
  }, [handle]);
};

function getKenBurns(index: number, p: number) {
  const eased = Easing.inOut(Easing.sin)(p);
  const mode = index % 3;
  let scale = 1.0;
  let tx = 0;
  let ty = 0;
  if (mode === 0) {
    scale = interpolate(eased, [0, 1], [1.0, 1.07]);
    tx = 0;
    ty = interpolate(eased, [0, 1], [0, -2.5]);
  } else if (mode === 1) {
    scale = interpolate(eased, [0, 1], [1.04, 1.08]);
    tx = interpolate(eased, [0, 1], [-0.8, 0.8]);
    ty = interpolate(eased, [0, 1], [-1.0, -3.0]);
  } else {
    scale = interpolate(eased, [0, 1], [1.07, 1.01]);
    tx = interpolate(eased, [0, 1], [0.6, 0]);
    ty = interpolate(eased, [0, 1], [-2.8, 0]);
  }
  // Keep every edge inside the viewport (transformOrigin: 50% 0%) so no margin/border gaps appear.
  const maxTx = Math.max(0, (scale - 1) * 50);
  const minTy = -Math.max(0, (scale - 1) * 100);
  return {
    scale,
    tx: Math.max(-maxTx, Math.min(maxTx, tx)),
    ty: Math.max(minTy, Math.min(0, ty)),
  };
}

const Scene: React.FC<{ scene: (typeof SCENES)[number]; index: number }> = ({ scene, index }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const vertical = height > width;
  const sceneDuration = Math.max(1, scene.durationInFrames);
  const localProgress = Math.min(1, Math.max(0, frame / sceneDuration));

  // Shorts: keep text inside x 70-930, y 140-1520 so YouTube's own controls do not cover it.
  const box = vertical ? { left: 70, top: 150, width: 860 } : { left: 120, top: 60, width: 1680 };
  const shot = vertical ? { top: 430, height: 740 } : { top: 260, height: 540 };
  const captionTop = vertical ? 1310 : 930;
  const t = frame / fps;
  const groups: (typeof scene.words)[] = [];
  // Three words per caption; when four are left, split them 2 + 2 so no word is stranded alone.
  for (let i = 0; i < scene.words.length; ) {
    const size = scene.words.length - i === 4 ? 2 : 3;
    groups.push(scene.words.slice(i, (i += size)));
  }
  const group = [...groups].reverse().find((g) => t >= g[0].start) ?? groups[0] ?? [];
  const active = [...group].reverse().find((w) => t >= w.start) ?? group[0];
  const progress = (index + localProgress) / SCENES.length;

  const enter = interpolate(frame, [0, 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cardSpring = spring({ frame, fps, config: DEV_SIGNAL.motion.springCrisp });
  const cardY = (1 - cardSpring) * 64;
  const cardScale = 0.92 + cardSpring * 0.08;
  const cardTiltX = (1 - cardSpring) * 8;
  const cardFloat = Math.sin(t * 1.6) * 4 * interpolate(frame, [12, 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lockGlow = interpolate(frame, [0, 10, 34], [0, 1, 0.28], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // Alternating gap-free Ken Burns pan + zoom inside the browser viewport.
  const { scale, tx, ty } = getKenBurns(index, localProgress);

  // Diagonal glass sheen & vertical Signal Blue scan line when the screenshot locks in.
  const sheenX = interpolate(frame, [6, 30], [-45, 145], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const sheenOpacity = interpolate(frame, [6, 12, 25, 30], [0, 0.42, 0.42, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scanY = interpolate(frame, [8, 36], [-6, 106], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const scanOpacity = interpolate(frame, [8, 12, 30, 36], [0, 0.9, 0.9, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const bracketInset = interpolate(frame, [2, 16], [28, 12], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const bracketOpacity = interpolate(frame, [2, 10, 28, 42], [0, 0.95, 0.95, 0.45], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const liveDotOpacity = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(frame * 0.25));

  return (
    <AbsoluteFill style={{ backgroundColor: C.abyss, backgroundImage: "radial-gradient(rgba(56,189,248,0.14) 2px, transparent 2px)", backgroundSize: "48px 48px" }}>
      <Audio src={scene.audio} />
      <div style={{ position: "absolute", left: box.left, top: box.top, width: box.width }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 30, letterSpacing: "0.12em", color: C.slate }}>
          <span style={{ color: C.signalBlue }}>{">_"}</span> {SERIES}
        </div>
        <div style={{ marginTop: 16, height: 8, borderRadius: 8, background: "rgba(248,250,252,0.14)" }}>
          <div style={{ width: `${progress * 100}%`, height: 8, borderRadius: 8, background: C.signalBlue, boxShadow: `0 0 16px ${C.signalBlue}` }} />
        </div>
        <div style={{ marginTop: 34, fontFamily: DISPLAY, fontWeight: 900, fontSize: vertical ? 70 : 76, lineHeight: 1.04, color: C.white, opacity: enter, transform: `translateY(${(1 - enter) * 24}px)` }}>
          {scene.headline}
        </div>
      </div>
      <div style={{ position: "absolute", left: box.left, top: shot.top, width: box.width, perspective: 1200 }}>
        <div
          style={{
            borderRadius: 22,
            overflow: "hidden",
            border: `2px solid rgba(56,189,248,${(0.28 + lockGlow * 0.52).toFixed(3)})`,
            background: C.midnight,
            opacity: enter,
            transform: `translateY(${cardY + cardFloat}px) rotateX(${cardTiltX}deg) scale(${cardScale})`,
            transformOrigin: "50% 60%",
            boxShadow: `0 34px 90px rgba(2,6,23,0.6), 0 0 ${Math.round(18 + lockGlow * 42)}px rgba(56,189,248,${(0.14 + lockGlow * 0.34).toFixed(3)})`,
          }}
        >
          <div style={{ padding: "14px 22px", background: C.midnight, borderBottom: "1px solid rgba(148,163,184,0.18)", display: "flex", alignItems: "center", gap: 10 }}>
            {DEV_SIGNAL.chrome.macDots.map((dot: string) => (
              <span key={dot} style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: dot, flexShrink: 0 }} />
            ))}
            <div style={{ marginLeft: 10, fontFamily: MONO, fontSize: 22, color: C.slate, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {scene.pageLabel}
            </div>
          </div>
          <div style={{ position: "relative", height: shot.height, overflow: "hidden", backgroundColor: C.abyss }}>
            <Img
              src={scene.screenshot}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "top",
                transform: `translate(${tx}%, ${ty}%) scale(${scale})`,
                transformOrigin: "50% 0%",
              }}
            />
            {/* Signal Blue vertical scan beam */}
            {scanOpacity > 0 ? (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: `${scanY}%`,
                  height: 3,
                  opacity: scanOpacity,
                  background: `linear-gradient(90deg, transparent, ${C.signalBlue}, transparent)`,
                  boxShadow: `0 0 24px 6px rgba(56,189,248,0.55)`,
                  pointerEvents: "none",
                }}
              />
            ) : null}
            {/* Diagonal glass sheen sweep */}
            {sheenOpacity > 0 ? (
              <div
                style={{
                  position: "absolute",
                  top: "-25%",
                  bottom: "-25%",
                  left: `${sheenX}%`,
                  width: "26%",
                  opacity: sheenOpacity,
                  background: "linear-gradient(90deg, transparent, rgba(56,189,248,0.22), rgba(248,250,252,0.55), transparent)",
                  transform: "skewX(-22deg)",
                  pointerEvents: "none",
                }}
              />
            ) : null}
            {/* Corner HUD lock brackets */}
            {(
              [
                { top: bracketInset, left: bracketInset, borderTop: "3px solid", borderLeft: "3px solid" },
                { top: bracketInset, right: bracketInset, borderTop: "3px solid", borderRight: "3px solid" },
                { bottom: bracketInset, left: bracketInset, borderBottom: "3px solid", borderLeft: "3px solid" },
                { bottom: bracketInset, right: bracketInset, borderBottom: "3px solid", borderRight: "3px solid" },
              ] as const
            ).map((pos, idx) => (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  width: 26,
                  height: 26,
                  opacity: bracketOpacity,
                  pointerEvents: "none",
                  ...pos,
                  borderColor: C.signalBlue,
                }}
              />
            ))}
          </div>
          <div style={{ padding: "12px 24px", background: C.midnight, borderTop: "1px solid rgba(148,163,184,0.16)", display: "flex", alignItems: "center", gap: 10, fontFamily: MONO, fontSize: 20, color: C.signalMint }}>
            <span style={{ width: 9, height: 9, borderRadius: "50%", backgroundColor: C.signalMint, boxShadow: `0 0 10px ${C.signalMint}`, opacity: liveDotOpacity }} />
            SCREENSHOT · {scene.capturedOn}
          </div>
          <div style={{ height: 4, width: "100%", backgroundColor: "rgba(56,189,248,0.14)" }}>
            <div style={{ height: "100%", width: `${localProgress * 100}%`, background: `linear-gradient(90deg, ${C.signalBlueDeep}, ${C.signalBlue})` }} />
          </div>
        </div>
      </div>
      {group.length > 0 ? (
        <div style={{ position: "absolute", left: box.left, top: captionTop, width: box.width, display: "flex", justifyContent: "center" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14, padding: "18px 28px", borderRadius: 26, background: "rgba(5,9,18,0.94)", fontFamily: DISPLAY, fontWeight: 800, fontSize: 50, color: C.white }}>
            {group.map((w, i) => (
              <span key={i} style={{ padding: "0 10px", borderRadius: 12, background: w === active ? C.signalBlue : "transparent", color: w === active ? C.abyss : C.white }}>
                {w.text}
              </span>
            ))}
          </div>
        </div>
      ) : null}
      {index === SCENES.length - 1 ? (
        <div style={{ position: "absolute", left: box.left, top: vertical ? 1500 : 1018, width: box.width, textAlign: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 38, color: C.signalBlue }}>
          Follow {DEV_SIGNAL.brand.handle}
        </div>
      ) : null}
    </AbsoluteFill>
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
