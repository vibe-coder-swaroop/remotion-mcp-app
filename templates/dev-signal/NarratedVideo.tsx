import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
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

const Scene: React.FC<{ scene: (typeof SCENES)[number]; index: number }> = ({ scene, index }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const vertical = height > width;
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
  const progress = (index + frame / durationInFrames) / SCENES.length;
  const enter = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" });
  const zoom = interpolate(frame, [0, durationInFrames], [1, 1.03]);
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
        <div style={{ marginTop: 34, fontFamily: DISPLAY, fontWeight: 900, fontSize: vertical ? 70 : 76, lineHeight: 1.04, color: C.white, opacity: enter }}>
          {scene.headline}
        </div>
      </div>
      <div style={{ position: "absolute", left: box.left, top: shot.top, width: box.width, borderRadius: 22, overflow: "hidden", border: "2px solid rgba(148,163,184,0.35)", background: C.midnight, opacity: enter }}>
        <div style={{ padding: "16px 24px", background: C.midnight, fontFamily: MONO, fontSize: 22, color: C.slate, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {scene.pageLabel}
        </div>
        <div style={{ height: shot.height, overflow: "hidden" }}>
          <Img src={scene.screenshot} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top", transform: `scale(${zoom})`, transformOrigin: "50% 0%" }} />
        </div>
        <div style={{ padding: "12px 24px", background: C.midnight, fontFamily: MONO, fontSize: 20, color: C.signalMint }}>
          SCREENSHOT · {scene.capturedOn}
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
        <div style={{ position: "absolute", left: box.left, top: vertical ? 1448 : 1006, width: box.width, textAlign: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 38, color: C.signalBlue }}>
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
