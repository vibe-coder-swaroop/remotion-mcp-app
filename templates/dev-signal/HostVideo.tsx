import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { DevSignalLogoMark, FrostGridBackground, KeynoteGridBackground, PixelSparkBurst, SignalSlashBackground } from "./components";
import { DEV_SIGNAL } from "./devSignalTheme";
import { FONTS, SCENES, SERIES } from "./data";

// Signal Host: the Pulse-Bot mascot presents every scene. It introduces the fact, then moves down
// and "speaks" the captions while the real page proves the claim. All copy comes from the scene data.

const C = DEV_SIGNAL.colors;
const DISPLAY = "'DSMontserrat', sans-serif";
const MONO = "'DSJetBrainsMono', monospace";
const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const COMMAND = /^(brew|npm|npx|pnpm|yarn|pip|uv|cargo|go|docker|git|curl|apt|winget) /;
const RED = "#F87171";

type Box = { x: number; y: number; w: number; h: number };
type Proof = { quote: string; stat?: string; label?: string; crossed?: string[]; box: Box };
type Mood = "happy" | "shock" | "code" | "question";
type World = "slash" | "frost" | "keynote" | "crt";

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

// The brand face. Same character as PulseBot, with a talking mouth and poses.
const Host: React.FC<{ size: number; mood: Mood; talking: boolean; wave?: boolean; point?: boolean }> = ({ size, mood, talking, wave, point }) => {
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

// Each scene has its own world, so the video keeps changing while the host stays the same.
const Stage: React.FC<{ world: World; children: React.ReactNode }> = ({ world, children }) => {
  const frame = useCurrentFrame();
  if (world === "slash") return <SignalSlashBackground accentColor={C.signalAmber}>{children}</SignalSlashBackground>;
  if (world === "frost") return <FrostGridBackground>{children}</FrostGridBackground>;
  if (world === "keynote") {
    return (
      <KeynoteGridBackground glowY="52%">
        {[0, 1, 2].map((i) => {
          const p = ((frame + i * 30) % 90) / 90;
          return <div key={i} style={{ position: "absolute", left: "50%", top: "52%", width: 300 + p * 1400, height: 300 + p * 1400, marginLeft: -(150 + p * 700), marginTop: -(150 + p * 700), borderRadius: "50%", border: `3px solid ${C.signalBlue}`, opacity: (1 - p) * 0.28 }} />;
        })}
        {children}
      </KeynoteGridBackground>
    );
  }
  return (
    <AbsoluteFill style={{ backgroundColor: "#04100C" }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, rgba(52,211,153,0.22), transparent 62%)" }} />
      <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(rgba(52,211,153,0.09) 0 2px, transparent 2px 9px)", backgroundPosition: `0px ${frame * 0.8}px` }} />
      {children}
    </AbsoluteFill>
  );
};

const countUp = (stat: string, p: number) => {
  const match = /^(\d+)(\D.*)?$/.exec(stat);
  return match ? `${Math.round(Number(match[1]) * p)}${match[2] ?? ""}` : stat;
};

// What the host presents before the page proves it.
const Exhibit: React.FC<{ proof: Proof; ink: string; vertical: boolean; length: number }> = ({ proof, ink, vertical, length }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (proof.crossed?.length) {
    return (
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 22 }}>
        {proof.crossed.map((word, i) => {
          const at = 4 + i * 6;
          const s = spring({ frame: frame - at, fps, config: { damping: 11, stiffness: 190 } });
          const strike = interpolate(frame, [at + 8, at + 14], [0, 104], CLAMP);
          return (
            <div key={word} style={{ position: "relative", padding: "18px 40px", borderRadius: 24, background: C.abyss, border: `4px solid ${RED}`, fontFamily: MONO, fontWeight: 800, fontSize: 56, color: C.white, opacity: Math.min(1, s * 1.5), transform: `translateY(${(1 - s) * -90}px) rotate(${(i % 2 ? 3 : -3) * s}deg)` }}>
              {word}
              <span style={{ position: "absolute", left: 20, top: "50%", height: 9, borderRadius: 9, width: `calc(${strike}% - ${strike > 0 ? 40 : 0}px)`, background: RED }} />
            </div>
          );
        })}
      </div>
    );
  }
  if (COMMAND.test(proof.quote)) {
    const typed = proof.quote.slice(0, Math.floor(interpolate(frame, [4, length - 12], [0, proof.quote.length], CLAMP)));
    return (
      <div style={{ width: vertical ? 840 : 1100, borderRadius: 26, overflow: "hidden", border: `3px solid ${C.signalMint}`, background: "#050912", boxShadow: "0 0 50px rgba(52,211,153,0.3)" }}>
        <div style={{ padding: "14px 24px", fontFamily: MONO, fontSize: 22, color: C.slate, borderBottom: "1px solid rgba(148,163,184,0.25)" }}>terminal</div>
        <div style={{ minHeight: 170, padding: "32px", fontFamily: MONO, fontWeight: 700, fontSize: 40, lineHeight: 1.45, color: C.white, wordBreak: "break-word" }}>
          <span style={{ color: C.signalMint }}>$ </span>
          {typed}
          <span style={{ display: "inline-block", width: 20, height: 40, marginLeft: 4, verticalAlign: "middle", background: C.signalMint, opacity: Math.floor(frame / 8) % 2 ? 0.25 : 1 }} />
        </div>
      </div>
    );
  }
  if (!proof.stat) return null;
  const s = spring({ frame: frame - 2, fps, config: { damping: 10, stiffness: 160 } });
  const count = interpolate(frame, [2, 24], [0, 1], { ...CLAMP, easing: Easing.out(Easing.cubic) });
  const size = Math.min(vertical ? 280 : 210, Math.floor((vertical ? 800 : 1100) / (proof.stat.length * 0.7)));
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: size, lineHeight: 1.05, color: C.signalAmber, whiteSpace: "nowrap", textShadow: "0 0 60px rgba(245,158,11,0.45)", transform: `scale(${0.4 + s * 0.6})` }}>{countUp(proof.stat, count)}</div>
      {proof.label ? <div style={{ maxWidth: 800, textAlign: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: 42, lineHeight: 1.2, color: ink }}>{proof.label}</div> : null}
    </div>
  );
};

const Scene: React.FC<{ scene: (typeof SCENES)[number]; index: number }> = ({ scene, index }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const vertical = height > width;
  const duration = Math.max(1, scene.durationInFrames);
  const local = Math.min(1, frame / duration);
  const proof = (scene as { proof?: Proof }).proof;
  const command = !!proof && COMMAND.test(proof.quote);
  const world: World = command ? "crt" : (["slash", "frost", "keynote"] as const)[index % 3];
  const light = world === "frost";
  const ink = light ? C.frostInk : C.white;
  const dim = light ? C.frostMuted : C.slate;
  const last = index === SCENES.length - 1;

  const t = frame / fps;
  const talking = scene.words.some((w) => t >= w.start && t <= w.end);
  const mood: Mood = command ? "code" : proof?.crossed?.length ? "shock" : scene.words.some((w) => w.text.includes("?")) ? "question" : proof?.stat ? "shock" : "happy";

  // Shorts keep everything inside x 70-930, y 140-1520, clear of YouTube's own controls.
  const L = vertical
    ? { left: 70, width: 860, head: 140, headline: 228, shotTop: 420, shotH: 700, hostSize: 230, hostTop: 1246, bubbleLeft: 320, bubbleTop: 1262, bubbleWidth: 610, caption: 50 }
    : { left: 120, width: 1680, head: 40, headline: 96, shotTop: 228, shotH: 540, hostSize: 180, hostTop: 850, bubbleLeft: 340, bubbleTop: 880, bubbleWidth: 1460, caption: 46 };

  // The host opens big in the middle, then drops to its corner as the page arrives.
  const hasExhibit = !!proof && !!(proof.crossed?.length || proof.stat || command);
  const intro = hasExhibit ? Math.round(Math.min(50, duration * 0.32)) : 0;
  const settle = intro ? interpolate(frame, [intro - 8, intro + 8], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.cubic) }) : 1;
  const bigSize = vertical ? 470 : 300;
  const hostSize = bigSize + (L.hostSize - bigSize) * settle;
  const bigLeft = L.left + (L.width - bigSize) / 2;
  const hostLeft = bigLeft + (L.left - bigLeft) * settle;
  const bigTop = vertical ? 820 : 520;
  const hostTop = bigTop + (L.hostTop - bigTop) * settle;
  const hop = spring({ frame, fps, config: { damping: 9, stiffness: 140 } });

  const card = spring({ frame: frame - (intro ? intro - 6 : 3), fps, config: DEV_SIGNAL.motion.springCrisp });
  const proofAt = intro ? intro + 10 : Math.round(Math.min(duration * 0.3, 34));
  const punch = proof ? interpolate(frame, [proofAt, proofAt + 20], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.cubic) }) : 0;
  const marker = interpolate(frame, [proofAt + 16, proofAt + 36], [0, 1], CLAMP);
  let zoom = 1 + 0.05 * local;
  let x = (L.width - L.width * zoom) / 2;
  let y = 0;
  if (proof) {
    const b = proof.box;
    const target = Math.max(1, Math.min(1.7, 0.94 / b.w));
    zoom = 1 + (target - 1) * punch + 0.04 * local * (1 - punch);
    const centre = (size: number, at: number) => Math.min(0, Math.max(size - size * zoom, size / 2 - at * size * zoom));
    x = centre(L.width, b.x + b.w / 2) * punch + ((L.width - L.width * zoom) / 2) * (1 - punch);
    y = centre(L.shotH, b.y + b.h / 2) * punch;
  }
  const sticker = spring({ frame: frame - proofAt - 24, fps, config: { damping: 9, stiffness: 200 } });
  const stickerAtTop = !!proof && (proof.box.y + proof.box.h / 2) * L.shotH * zoom + y > L.shotH * 0.62;

  const groups: (typeof scene.words)[] = [];
  for (let i = 0; i < scene.words.length; ) {
    const size = scene.words.length - i === 4 ? 2 : 3;
    groups.push(scene.words.slice(i, (i += size)));
  }
  const group = [...groups].reverse().find((g) => t >= g[0].start) ?? groups[0] ?? [];
  const active = [...group].reverse().find((w) => t >= w.start) ?? group[0];

  const enter = interpolate(frame, [0, 10], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.cubic) });
  const followAt = last ? Math.max(proofAt + 40, duration - 55) : duration + 1;
  const follow = spring({ frame: frame - followAt, fps, config: { damping: 11, stiffness: 170 } });

  return (
    <Stage world={world}>
      <Audio src={scene.audio} />

      <div style={{ position: "absolute", left: L.left, top: L.head, width: L.width, display: "flex", alignItems: "center", gap: 18 }}>
        <DevSignalLogoMark size={58} />
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 28, letterSpacing: "0.1em", color: ink, flex: 1 }}>{SERIES}</div>
        <div style={{ display: "flex", gap: 8 }}>
          {SCENES.map((_, i) => (
            <div key={i} style={{ width: 34, height: 10, borderRadius: 10, background: light ? "rgba(15,23,42,0.16)" : "rgba(248,250,252,0.2)", overflow: "hidden" }}>
              <div style={{ width: `${(i < index ? 1 : i === index ? local : 0) * 100}%`, height: 10, background: C.signalAmber }} />
            </div>
          ))}
        </div>
      </div>

      <div style={{ position: "absolute", left: L.left, top: L.headline, width: L.width, display: "flex", flexWrap: "wrap", justifyContent: vertical ? "center" : "flex-start", columnGap: 16, fontFamily: DISPLAY, fontWeight: 900, fontSize: vertical ? (scene.headline.length > 26 ? 60 : 72) : 70, lineHeight: 1.12, textAlign: "center" }}>
        {scene.headline.split(" ").map((word, i, all) => {
          const s = spring({ frame: frame - i * 3, fps, config: { damping: 12, stiffness: 200, mass: 0.7 } });
          const hot = i === all.length - 1;
          return (
            <span key={i} style={{ display: "inline-block", opacity: Math.min(1, s * 1.4), transform: `scale(${1.6 - Math.min(0.6, s * 0.6)})`, color: hot ? C.abyss : ink, background: hot ? C.signalAmber : "transparent", borderRadius: 14, padding: hot ? "0 16px" : 0 }}>
              {word}
            </span>
          );
        })}
      </div>

      {hasExhibit && settle < 1 ? (
        <div style={{ position: "absolute", left: L.left, width: L.width, top: vertical ? 430 : 210, height: vertical ? 380 : 300, display: "flex", alignItems: "center", justifyContent: "center", opacity: 1 - settle, transform: `translateY(${-settle * 80}px)` }}>
          <Exhibit proof={proof!} ink={ink} vertical={vertical} length={intro} />
        </div>
      ) : null}

      <div style={{ position: "absolute", left: L.left, top: L.shotTop, width: L.width }}>
        <div style={{ borderRadius: 26, overflow: "hidden", border: `4px solid ${light ? C.frostInk : C.signalBlue}`, background: C.midnight, opacity: Math.min(1, card * 1.5), transform: `translateY(${(1 - card) * 220}px) rotate(${(1 - card) * (index % 2 ? -6 : 6)}deg) scale(${0.85 + card * 0.15})`, boxShadow: light ? "0 30px 70px rgba(15,23,42,0.28)" : "0 30px 80px rgba(2,6,23,0.7)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "13px 20px" }}>
            {DEV_SIGNAL.chrome.macDots.map((dot) => (
              <span key={dot} style={{ width: 13, height: 13, borderRadius: "50%", background: dot }} />
            ))}
            <div style={{ marginLeft: 8, flex: 1, fontFamily: MONO, fontSize: 21, color: C.slate, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{scene.pageLabel}</div>
            <div style={{ fontFamily: MONO, fontSize: 18, color: C.signalMint, whiteSpace: "nowrap" }}>● {scene.capturedOn}</div>
          </div>
          <div style={{ position: "relative", height: L.shotH, overflow: "hidden", background: C.white }}>
            <div style={{ position: "absolute", width: L.width, height: L.shotH, transformOrigin: "0 0", transform: `translate(${x}px, ${y}px) scale(${zoom})` }}>
              <Img src={scene.screenshot} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />
              {proof ? (
                <div style={{ position: "absolute", left: proof.box.x * L.width - 6, top: proof.box.y * L.shotH - 4, width: proof.box.w * L.width + 12, height: proof.box.h * L.shotH + 8, borderRadius: 8, boxShadow: `0 0 0 3000px rgba(5,9,18,${0.6 * punch}), 0 0 0 ${3 * punch}px ${C.signalAmber}` }}>
                  <div style={{ width: `${marker * 100}%`, height: "100%", borderRadius: 8, background: "rgba(251,191,36,0.45)", mixBlendMode: "multiply" }} />
                </div>
              ) : null}
            </div>
            {proof && frame >= proofAt + 24 ? (
              <div style={{ position: "absolute", right: 22, ...(stickerAtTop ? { top: 22 } : { bottom: 22 }), maxWidth: "88%", display: "flex", alignItems: "center", gap: 18, padding: "16px 24px", borderRadius: 22, background: C.abyss, border: `4px solid ${C.signalMint}`, boxShadow: "0 16px 40px rgba(2,6,23,0.6)", transform: `rotate(-3deg) scale(${sticker})` }}>
                {proof.stat ? <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 50, color: C.signalAmberLight, whiteSpace: "nowrap" }}>{proof.stat}</span> : null}
                <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 28, lineHeight: 1.2, color: C.white }}>
                  {proof.label ? <>{proof.label}<br /></> : null}
                  <span style={{ fontFamily: MONO, fontSize: 22, color: C.signalMint }}>✓ quoted on this page</span>
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Speech bubble: the captions are the host talking. */}
      {group.length > 0 && settle > 0.6 ? (
        <div style={{ position: "absolute", left: L.bubbleLeft, top: L.bubbleTop, width: L.bubbleWidth, minHeight: vertical ? 196 : 130, boxSizing: "border-box", display: "flex", flexWrap: "wrap", alignContent: "center", justifyContent: "center", gap: 10, padding: "18px 22px", borderRadius: 34, background: C.white, border: `5px solid ${C.signalBlue}`, boxShadow: "0 18px 44px rgba(2,6,23,0.4)", fontFamily: DISPLAY, fontWeight: 900, fontSize: L.caption, lineHeight: 1.15, opacity: (settle - 0.6) / 0.4 }}>
          <div style={{ position: "absolute", left: -22, top: "50%", marginTop: -14, width: 32, height: 32, background: C.white, borderLeft: `5px solid ${C.signalBlue}`, borderBottom: `5px solid ${C.signalBlue}`, transform: "rotate(45deg)" }} />
          {group.map((w, i) => {
            const on = w === active;
            const pop = on ? spring({ frame: frame - Math.round(w.start * fps), fps, config: { damping: 10, stiffness: 240 } }) : 0;
            return (
              <span key={i} style={{ position: "relative", padding: "0 10px", borderRadius: 14, background: on ? C.signalAmber : "transparent", color: C.abyss, transform: `scale(${1 + 0.08 * pop}) rotate(${on ? -2 * pop : 0}deg)` }}>
                {w.text}
              </span>
            );
          })}
        </div>
      ) : null}

      <div style={{ position: "absolute", left: hostLeft, top: hostTop, transform: `scale(${0.6 + 0.4 * hop})`, transformOrigin: "50% 100%" }}>
        <Host size={hostSize} mood={mood} talking={talking} point={punch > 0.5 && !last} wave={last && frame >= followAt} />
      </div>
      {proof ? (
        <PixelSparkBurst size={L.hostSize * 1.5} startFrame={proofAt + 24} style={{ position: "absolute", left: L.left - L.hostSize * 0.25, top: L.hostTop - L.hostSize * 0.2 }} />
      ) : null}

      {last && frame >= followAt ? (
        <div style={{ position: "absolute", left: L.left, width: L.width, top: vertical ? 1478 : 760, display: "flex", justifyContent: vertical ? "center" : "flex-start", paddingLeft: vertical ? 0 : 24 }}>
          <div style={{ padding: "16px 44px", borderRadius: 50, background: C.signalBlue, border: `5px solid ${C.abyss}`, color: C.abyss, fontFamily: DISPLAY, fontWeight: 900, fontSize: 38, transform: `scale(${follow * (1 + 0.035 * Math.sin(frame / 5))})`, boxShadow: "0 0 44px rgba(56,189,248,0.7)" }}>
            ▶ Follow {DEV_SIGNAL.brand.handle}
          </div>
        </div>
      ) : null}

      {index > 0 && enter < 1 ? (
        <AbsoluteFill style={{ clipPath: `circle(${(1 - enter) * 120}% at ${vertical ? "17% 71%" : "11% 86%"})`, background: C.signalAmber }} />
      ) : null}
    </Stage>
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
