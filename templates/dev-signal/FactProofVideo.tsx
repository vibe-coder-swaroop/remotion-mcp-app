import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { DEV_SIGNAL } from "./devSignalTheme";
import { FONTS, SCENES, SERIES } from "./data";

const C = DEV_SIGNAL.colors;
const DISPLAY = "'DSMontserrat', sans-serif";
const MONO = "'DSJetBrainsMono', monospace";
const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type Box = { x: number; y: number; w: number; h: number };
type Proof = { quote: string; stat?: string; label?: string; crossed?: string[]; box: Box };

const COMMAND = /^(brew|npm|npx|pnpm|yarn|pip|uv|cargo|go|docker|git|curl|apt|winget) /;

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

const Backdrop: React.FC<{ index: number }> = ({ index }) => {
  const frame = useCurrentFrame();
  const drift = frame * 0.6;
  const glowX = 20 + ((index * 37) % 60) + Math.sin(frame / 40) * 8;
  return (
    <AbsoluteFill style={{ backgroundColor: C.abyss }}>
      <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(56,189,248,0.09) 2px, transparent 2px), linear-gradient(90deg, rgba(56,189,248,0.09) 2px, transparent 2px)", backgroundSize: "90px 90px", backgroundPosition: `0px ${drift}px` }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${glowX}% 18%, rgba(56,189,248,0.30), transparent 42%), radial-gradient(circle at ${100 - glowX}% 86%, rgba(245,158,11,0.20), transparent 40%)` }} />
    </AbsoluteFill>
  );
};

// Words rise in one after another; the last one gets the accent colour and an underline swipe.
const Headline: React.FC<{ text: string; size: number }> = ({ text, size }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(" ");
  const swipe = interpolate(frame, [words.length * 3 + 6, words.length * 3 + 18], [0, 100], { ...CLAMP, easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ display: "flex", flexWrap: "wrap", columnGap: size * 0.26, fontFamily: DISPLAY, fontWeight: 900, fontSize: size, lineHeight: 1.08, color: C.white }}>
      {words.map((word, i) => {
        const s = spring({ frame: frame - i * 3, fps, config: { damping: 13, stiffness: 190, mass: 0.7 } });
        const last = i === words.length - 1;
        return (
          <span key={i} style={{ position: "relative", display: "inline-block", opacity: Math.min(1, s * 1.4), transform: `translateY(${(1 - s) * 60}px) rotate(${(1 - s) * 5}deg)`, color: last ? C.signalAmberLight : C.white, textShadow: "0 6px 30px rgba(2,6,23,0.7)" }}>
            {word}
            {last ? <span style={{ position: "absolute", left: 0, bottom: -10, height: 9, borderRadius: 9, width: `${swipe}%`, background: C.signalAmber }} /> : null}
          </span>
        );
      })}
    </div>
  );
};

const countUp = (stat: string, p: number) => {
  const match = /^(\d+)(\D.*)?$/.exec(stat);
  return match ? `${Math.round(Number(match[1]) * p)}${match[2] ?? ""}` : stat;
};

const FactCard: React.FC<{ proof: Proof; at: number }> = ({ proof, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: { damping: 12, stiffness: 160 } });
  const stamp = spring({ frame: frame - at - 14, fps, config: { damping: 9, stiffness: 220 } });
  const count = interpolate(frame, [at, at + 24], [0, 1], { ...CLAMP, easing: Easing.out(Easing.cubic) });
  if (frame < at) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24, padding: "18px 26px", borderRadius: 24, background: "linear-gradient(120deg, rgba(30,41,59,0.97), rgba(11,17,32,0.97))", border: `3px solid ${C.signalAmber}`, boxShadow: "0 20px 50px rgba(2,6,23,0.6), 0 0 34px rgba(245,158,11,0.35)", opacity: Math.min(1, s * 1.5), transform: `translateY(${(1 - s) * 70}px) scale(${0.85 + s * 0.15})` }}>
      {proof.stat ? <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 70, color: C.signalAmberLight, whiteSpace: "nowrap" }}>{countUp(proof.stat, count)}</div> : null}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 30, lineHeight: 1.15, color: C.white }}>{proof.label ?? "From the page"}</div>
        <div style={{ marginTop: 6, fontFamily: MONO, fontSize: 18, color: C.slate, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>“{proof.quote}”</div>
      </div>
      <div style={{ flexShrink: 0, padding: "10px 14px", borderRadius: 14, border: `3px solid ${C.signalMint}`, color: C.signalMint, fontFamily: MONO, fontWeight: 800, fontSize: 20, textAlign: "center", lineHeight: 1.25, opacity: Math.min(1, stamp * 2), transform: `rotate(-8deg) scale(${2.2 - Math.min(1.2, stamp * 1.2)})` }}>
        ✓ ON
        <br />
        PAGE
      </div>
    </div>
  );
};

// A full-card moment that runs before the screenshot proves it.
const Opener: React.FC<{ proof: Proof; height: number; length: number }> = ({ proof, height, length }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = interpolate(frame, [length - 6, length + 4], [0, 1], CLAMP);
  const enter = spring({ frame: frame - 3, fps, config: { damping: 11, stiffness: 150 } });
  if (out >= 1) return null;
  let body: React.ReactNode = null;
  if (proof.crossed?.length) {
    body = proof.crossed.map((word, i) => {
      const at = 5 + i * 7;
      const s = spring({ frame: frame - at, fps, config: { damping: 11, stiffness: 190 } });
      const strike = interpolate(frame, [at + 8, at + 15], [0, 104], CLAMP);
      return (
        <div key={word} style={{ display: "flex", alignItems: "center", gap: 28, padding: "22px 46px", borderRadius: 24, background: "rgba(30,41,59,0.96)", border: "3px solid rgba(248,113,113,0.75)", fontFamily: MONO, fontWeight: 800, fontSize: 64, color: C.white, opacity: Math.min(1, s * 1.5), transform: `translateX(${(1 - s) * (i % 2 ? -260 : 260)}px)` }}>
          <span style={{ color: "#F87171" }}>✕</span>
          <span style={{ position: "relative" }}>
            {word}
            <span style={{ position: "absolute", left: -2, top: "52%", height: 9, borderRadius: 9, width: `${strike}%`, background: "#F87171" }} />
          </span>
        </div>
      );
    });
  } else if (COMMAND.test(proof.quote)) {
    const typed = proof.quote.slice(0, Math.floor(interpolate(frame, [6, length - 14], [0, proof.quote.length], CLAMP)));
    body = (
      <div style={{ width: "92%", borderRadius: 26, overflow: "hidden", border: `3px solid ${C.signalMint}`, background: "#050912", boxShadow: "0 0 50px rgba(52,211,153,0.3)", transform: `scale(${0.8 + enter * 0.2})` }}>
        <div style={{ padding: "16px 24px", fontFamily: MONO, fontSize: 24, color: C.slate, borderBottom: "1px solid rgba(148,163,184,0.25)" }}>terminal</div>
        <div style={{ minHeight: 250, padding: "40px 34px", fontFamily: MONO, fontWeight: 700, fontSize: 46, lineHeight: 1.45, color: C.white, wordBreak: "break-word" }}>
          <span style={{ color: C.signalMint }}>$ </span>
          {typed}
          <span style={{ display: "inline-block", width: 24, height: 48, marginLeft: 4, verticalAlign: "middle", background: C.signalMint, opacity: Math.floor(frame / 8) % 2 ? 0.25 : 1 }} />
        </div>
      </div>
    );
  } else if (proof.stat) {
    const count = interpolate(frame, [3, 26], [0, 1], { ...CLAMP, easing: Easing.out(Easing.cubic) });
    body = (
      <>
        {[0, 1, 2].map((ring) => {
          const p = interpolate(frame, [4 + ring * 8, 36 + ring * 8], [0, 1], CLAMP);
          return <div key={ring} style={{ position: "absolute", width: 260 + p * 640, height: 260 + p * 640, borderRadius: "50%", border: `5px solid ${C.signalAmber}`, opacity: (1 - p) * 0.8 }} />;
        })}
        <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: Math.min(290, Math.floor(820 / (proof.stat.length * 0.7))), whiteSpace: "nowrap", lineHeight: 1, color: C.signalAmberLight, textShadow: "0 0 70px rgba(245,158,11,0.55)", transform: `scale(${0.4 + enter * 0.6})` }}>{countUp(proof.stat, count)}</div>
        {proof.label ? <div style={{ maxWidth: "88%", textAlign: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: 46, lineHeight: 1.2, color: C.white, opacity: enter }}>{proof.label}</div> : null}
      </>
    );
  }
  return (
    <div style={{ width: "100%", height, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 34, opacity: 1 - out, transform: `scale(${1 + out * 0.25})` }}>{body}</div>
  );
};

const Scene: React.FC<{ scene: (typeof SCENES)[number]; index: number }> = ({ scene, index }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const vertical = height > width;
  const duration = Math.max(1, scene.durationInFrames);
  const local = Math.min(1, frame / duration);
  const proof = (scene as { proof?: Proof }).proof;

  // Shorts: keep text inside x 70-930, y 140-1520 so YouTube's own controls do not cover it.
  const box = vertical ? { left: 70, top: 150, width: 860 } : { left: 120, top: 56, width: 1680 };
  const shot = vertical ? { top: 410, height: 700 } : { top: 250, height: 540 };
  const captionTop = vertical ? 1380 : 930;
  const t = frame / fps;
  const groups: (typeof scene.words)[] = [];
  // Three words per caption; when four are left, split them 2 + 2 so no word is stranded alone.
  for (let i = 0; i < scene.words.length; ) {
    const size = scene.words.length - i === 4 ? 2 : 3;
    groups.push(scene.words.slice(i, (i += size)));
  }
  const group = [...groups].reverse().find((g) => t >= g[0].start) ?? groups[0] ?? [];
  const active = [...group].reverse().find((w) => t >= w.start) ?? group[0];

  const hasOpener = !!proof && !!(proof.crossed?.length || proof.stat || COMMAND.test(proof.quote));
  const opener = hasOpener ? Math.round(Math.min(48, duration * 0.32)) : 0;
  const card = spring({ frame: frame - (opener ? opener - 4 : 4), fps, config: DEV_SIGNAL.motion.springCrisp });
  const side = index % 2 ? -1 : 1;

  // Camera punches in on the quoted line, then a marker sweeps across it.
  const proofAt = opener ? opener + 10 : Math.round(Math.min(duration * 0.3, 36));
  const punch = proof ? interpolate(frame, [proofAt, proofAt + 20], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.cubic) }) : 0;
  const marker = interpolate(frame, [proofAt + 16, proofAt + 36], [0, 1], CLAMP);
  let zoom = 1 + 0.05 * local;
  let x = (box.width - box.width * zoom) / 2;
  let y = 0;
  if (proof) {
    const b = proof.box;
    const target = Math.max(1, Math.min(1.7, 0.94 / b.w));
    zoom = 1 + (target - 1) * punch + 0.04 * local * (1 - punch);
    const centre = (size: number, at: number) => Math.min(0, Math.max(size - size * zoom, size / 2 - at * size * zoom));
    x = centre(box.width, b.x + b.w / 2) * punch + ((box.width - box.width * zoom) / 2) * (1 - punch);
    y = centre(shot.height, b.y + b.h / 2) * punch;
  }

  const wipe = interpolate(frame, [0, 11], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.cubic) });

  return (
    <AbsoluteFill>
      <Backdrop index={index} />
      <Audio src={scene.audio} />
      <div style={{ position: "absolute", left: box.left, top: box.top, width: box.width }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontFamily: DISPLAY, fontWeight: 700, fontSize: 28, letterSpacing: "0.1em", color: C.slate }}>
          <div>
            <span style={{ color: C.signalBlue }}>{">_"}</span> {SERIES}
          </div>
          <div style={{ padding: "6px 16px", borderRadius: 30, background: C.signalBlue, color: C.abyss, fontWeight: 900 }}>
            {index + 1}/{SCENES.length}
          </div>
        </div>
        <div style={{ marginTop: 16, display: "flex", gap: 10 }}>
          {SCENES.map((_, i) => (
            <div key={i} style={{ flex: 1, height: 9, borderRadius: 9, background: "rgba(248,250,252,0.16)", overflow: "hidden" }}>
              <div style={{ width: `${(i < index ? 1 : i === index ? local : 0) * 100}%`, height: 9, background: C.signalBlue }} />
            </div>
          ))}
        </div>
        <div style={{ marginTop: 34 }}>
          <Headline text={scene.headline} size={vertical ? 70 : 72} />
        </div>
      </div>

      <div style={{ position: "absolute", left: box.left, top: shot.top, width: box.width, perspective: 1600 }}>
        <div style={{ borderRadius: 24, overflow: "hidden", border: "3px solid rgba(56,189,248,0.65)", background: C.midnight, opacity: Math.min(1, card * 1.5), transform: `translateX(${(1 - card) * 160 * side}px) rotateY(${(1 - card) * -18 * side}deg) scale(${0.9 + card * 0.1})`, boxShadow: "0 34px 90px rgba(2,6,23,0.65), 0 0 46px rgba(56,189,248,0.28)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 22px", borderBottom: "1px solid rgba(148,163,184,0.2)" }}>
            {DEV_SIGNAL.chrome.macDots.map((dot: string) => (
              <span key={dot} style={{ width: 12, height: 12, borderRadius: "50%", background: dot }} />
            ))}
            <div style={{ marginLeft: 10, fontFamily: MONO, fontSize: 21, color: C.slate, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{scene.pageLabel}</div>
          </div>
          <div style={{ position: "relative", height: shot.height, overflow: "hidden", background: C.white }}>
            <div style={{ position: "absolute", width: box.width, height: shot.height, transformOrigin: "0 0", transform: `translate(${x}px, ${y}px) scale(${zoom})` }}>
              <Img src={scene.screenshot} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />
              {proof ? (
                <div style={{ position: "absolute", left: proof.box.x * box.width - 6, top: proof.box.y * shot.height - 4, width: proof.box.w * box.width + 12, height: proof.box.h * shot.height + 8, borderRadius: 8, boxShadow: `0 0 0 3000px rgba(5,9,18,${0.55 * punch}), 0 0 0 ${3 * punch}px ${C.signalAmber}` }}>
                  <div style={{ width: `${marker * 100}%`, height: "100%", background: "rgba(251,191,36,0.45)", mixBlendMode: "multiply", borderRadius: 8 }} />
                </div>
              ) : null}
            </div>
          </div>
          <div style={{ padding: "11px 24px", fontFamily: MONO, fontSize: 19, color: C.signalMint }}>● SCREENSHOT · {scene.capturedOn}</div>
        </div>
      </div>

      {proof && opener ? (
        <div style={{ position: "absolute", left: box.left, top: shot.top, width: box.width }}>
          <Opener proof={proof} height={shot.height + 60} length={opener} />
        </div>
      ) : null}

      {proof ? (
        <div style={{ position: "absolute", left: vertical ? box.left : box.left + box.width - 780, top: vertical ? 1232 : 700, width: vertical ? box.width : 760 }}>
          <FactCard proof={proof} at={proofAt + 8} />
        </div>
      ) : null}

      {group.length > 0 ? (
        <div style={{ position: "absolute", left: box.left, top: captionTop, width: box.width, display: "flex", justifyContent: "center" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, padding: "16px 26px", borderRadius: 26, background: "rgba(5,9,18,0.92)", fontFamily: DISPLAY, fontWeight: 900, fontSize: 52 }}>
            {group.map((w, i) => {
              const on = w === active;
              const pop = on ? spring({ frame: frame - Math.round(w.start * fps), fps, config: { damping: 10, stiffness: 240 } }) : 0;
              return (
                <span key={i} style={{ padding: "0 12px", borderRadius: 14, background: on ? C.signalAmber : "transparent", color: on ? C.abyss : C.white, transform: `scale(${1 + 0.09 * pop}) rotate(${on ? -2 * pop : 0}deg)` }}>
                  {w.text}
                </span>
              );
            })}
          </div>
        </div>
      ) : null}

      {index === SCENES.length - 1 ? (
        <div style={{ position: "absolute", left: box.left, top: vertical ? 1496 : 1008, width: box.width, display: "flex", justifyContent: "center" }}>
          <div style={{ padding: "10px 34px", borderRadius: 40, background: C.signalBlue, color: C.abyss, fontFamily: DISPLAY, fontWeight: 900, fontSize: 36, transform: `scale(${1 + 0.035 * Math.sin(frame / 5)})`, boxShadow: "0 0 34px rgba(56,189,248,0.55)" }}>
            ▶ Follow {DEV_SIGNAL.brand.handle}
          </div>
        </div>
      ) : null}

      {/* Two-colour wipe between scenes */}
      {index > 0 && wipe < 1 ? (
        <AbsoluteFill>
          <div style={{ position: "absolute", top: 0, bottom: 0, left: `${wipe * 140 - 20}%`, width: "140%", background: C.signalBlue, transform: "skewX(-10deg)" }} />
          <div style={{ position: "absolute", top: 0, bottom: 0, left: `${wipe * 140 - 8}%`, width: "140%", background: C.abyss, transform: "skewX(-10deg)", opacity: 1 - wipe }} />
        </AbsoluteFill>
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
