import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { DevSignalLogoMark, PixelSparkBurst } from "./components";
import { DEV_SIGNAL } from "./devSignalTheme";
import { Cut, Look, isLight, type CutName, type LookName } from "./mixLooks";
import { COMMAND, Captions, DISPLAY, Host, MONO, Opener, type CaptionName, type Mood, type OpenerName, type Proof } from "./mixParts";
import { FONTS, SCENES, SERIES } from "./data";

// Mix videos: every scene carries a "shot" (opener, page frame, cut, look, captions, host) and this file assembles it.
const C = DEV_SIGNAL.colors;
const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type FrameName = "card" | "full" | "tilt" | "magnify" | "lift";
type Shot = { opener: OpenerName; frame: FrameName; cut: CutName; look: LookName; caption: CaptionName; host: "left" | "right" | "none" };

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

// The real screenshot with the quoted line, shown the way the shot asks.
const Page: React.FC<{ kind: FrameName; src: string; label: string; date: string; proof?: Proof; width: number; ratio: number; proofAt: number; light: boolean }> = ({ kind, src, label, date, proof, width, ratio, proofAt, light }) => {
  const frame = useCurrentFrame();
  const height = Math.round(width * ratio);
  const zoomed = kind === "card" || kind === "full" || kind === "tilt";
  const punch = proof ? interpolate(frame, [proofAt, proofAt + 20], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.cubic) }) : 0;
  const marker = interpolate(frame, [proofAt + 16, proofAt + 36], [0, 1], CLAMP);
  let zoom = 1 + frame * 0.0003;
  let x = (width - width * zoom) / 2;
  let y = 0;
  if (proof && zoomed) {
    const target = Math.max(1, Math.min(1.7, 0.94 / proof.box.w));
    zoom = 1 + (target - 1) * punch + frame * 0.0003 * (1 - punch);
    const centre = (size: number, at: number) => Math.min(0, Math.max(size - size * zoom, size / 2 - at * size * zoom));
    x = centre(width, proof.box.x + proof.box.w / 2) * punch + ((width - width * zoom) / 2) * (1 - punch);
    y = centre(height, proof.box.y + proof.box.h / 2) * punch;
  }
  const lift = proof && kind === "lift" ? punch : 0;
  const view = (
    <div style={{ position: "relative", width, height, overflow: "hidden", background: C.white }}>
      <div style={{ position: "absolute", width, height, transformOrigin: "0 0", transform: zoomed ? `translate(${x}px, ${y}px) scale(${zoom})` : undefined }}>
        <Img src={src} style={{ width, height, objectFit: "cover", objectPosition: "top" }} />
        {proof ? (
          <div style={{ position: "absolute", left: proof.box.x * width - 6, top: proof.box.y * height - 4, width: proof.box.w * width + 12, height: proof.box.h * height + 8, borderRadius: 8, boxShadow: `0 0 0 3000px rgba(5,9,18,${0.6 * punch}), 0 0 0 ${3 * punch}px ${C.signalAmber}` }}>
            <div style={{ width: `${marker * 100}%`, height: "100%", borderRadius: 8, background: "rgba(251,191,36,0.45)", mixBlendMode: "multiply" }} />
          </div>
        ) : null}
      </div>
    </div>
  );

  let extra: React.ReactNode = null;
  if (proof && kind === "lift") {
    // The quoted line comes out of the page as one big strip.
    const b = proof.box;
    const w = b.w * width;
    const h = b.h * height;
    const k = Math.min(1.9, (width * 1.02) / w);
    const fromTop = b.y * height;
    const toTop = Math.min(Math.max(20, fromTop - (h * k) / 2), height - h * k - 20);
    const scale = 1 + (k - 1) * lift;
    extra = (
      <div style={{ position: "absolute", left: b.x * width + ((width - w * scale) / 2 - b.x * width) * lift, top: fromTop + (toTop - fromTop) * lift + (kind === "lift" ? 52 : 0), width: w * scale, height: h * scale, overflow: "hidden", borderRadius: 14, border: `5px solid ${C.signalAmber}`, background: C.white, opacity: lift > 0.02 ? 1 : 0, boxShadow: `0 ${30 * lift}px ${60 * lift}px rgba(2,6,23,0.7)`, transform: `rotate(${-2 * lift}deg)` }}>
        <Img src={src} style={{ position: "absolute", width: width * scale, height: height * scale, left: -b.x * width * scale, top: -b.y * height * scale }} />
      </div>
    );
  }
  if (proof && kind === "magnify" && frame >= proofAt) {
    // A lens travels along the quoted line.
    const b = proof.box;
    const d = Math.min(360, width * 0.42);
    const travel = interpolate(frame, [proofAt + 6, proofAt + 60], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.cubic) });
    const cx = (b.x + b.w * (0.12 + 0.76 * travel)) * width;
    const cy = (b.y + b.h / 2) * height;
    const k = 2.1;
    extra = (
      <div style={{ position: "absolute", left: Math.min(width - d, Math.max(0, cx - d / 2)), top: cy - d / 2 + 52, width: d, height: d, borderRadius: "50%", overflow: "hidden", border: `10px solid ${C.signalBlue}`, background: C.white, boxShadow: "0 24px 60px rgba(2,6,23,0.65)", transform: `scale(${Math.min(1, punch * 1.6)})`, boxSizing: "border-box" }}>
        <Img src={src} style={{ position: "absolute", width: width * k, height: height * k, left: d / 2 - cx * k - 10, top: d / 2 - cy * k - 10 }} />
      </div>
    );
  }

  const bar = (
    <div style={{ height: 52, display: "flex", alignItems: "center", gap: 10, padding: "0 20px", background: C.midnight }}>
      {DEV_SIGNAL.chrome.macDots.map((dot) => (
        <span key={dot} style={{ width: 13, height: 13, borderRadius: "50%", background: dot }} />
      ))}
      <div style={{ marginLeft: 8, flex: 1, fontFamily: MONO, fontSize: 21, color: C.slate, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</div>
      <div style={{ fontFamily: MONO, fontSize: 18, color: C.signalMint, whiteSpace: "nowrap" }}>● {date}</div>
    </div>
  );
  const settle = interpolate(frame, [proofAt - 20, proofAt + 30], [1, 0], { ...CLAMP, easing: Easing.inOut(Easing.cubic) });
  return (
    <div style={{ position: "relative", width, transform: kind === "tilt" ? `perspective(1800px) rotateY(${-7 - settle * 19}deg) rotateX(${3 + settle * 9}deg)` : undefined }}>
      <div style={{ borderRadius: kind === "full" ? 0 : 26, overflow: "hidden", border: kind === "full" ? `6px solid ${C.signalAmber}` : `4px solid ${light ? C.frostInk : C.signalBlue}`, margin: -4, boxShadow: "0 30px 80px rgba(2,6,23,0.55)" }}>
        {bar}
        {view}
      </div>
      {extra}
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
  const shot = (scene as unknown as { shot: Shot }).shot;
  const light = isLight(shot.look);
  const ink = light ? C.frostInk : C.white;
  const last = index === SCENES.length - 1;
  const t = frame / fps;
  const talking = scene.words.some((w) => t >= w.start && t <= w.end);
  const command = !!proof && COMMAND.test(proof.quote);
  const mood: Mood = command ? "code" : scene.words.some((w) => w.text.includes("?")) ? "question" : proof?.crossed || proof?.stat ? "shock" : "happy";

  // Shorts keep text inside x 70-930, y 140-1520, clear of YouTube's own controls.
  const ratio = vertical ? 489 / 600 : 418 / 1300;
  const pageWidth = vertical ? (shot.frame === "full" ? 950 : 860) : 1680;
  const pageLeft = vertical ? (shot.frame === "full" ? 65 : 70) : 120;
  const pageTop = vertical ? 420 : 228;
  const safe = vertical ? { left: 70, width: 860 } : { left: 120, width: 1680 };
  const bandTop = vertical ? 1262 : 868;
  const hostSize = vertical ? 230 : 170;
  const captionWidth = shot.host === "none" ? safe.width : safe.width - hostSize - 20;
  const captionLeft = shot.host === "left" ? safe.left + hostSize + 20 : safe.left;
  const hostLeft = shot.host === "right" ? safe.left + safe.width - hostSize : safe.left;

  const intro = shot.opener === "none" ? 0 : Math.round(Math.min(52, duration * 0.34));
  const settle = intro ? interpolate(frame, [intro - 7, intro + 7], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.cubic) }) : 1;
  const enter = spring({ frame: frame - (intro ? intro - 5 : 3), fps, config: DEV_SIGNAL.motion.springCrisp });
  const proofAt = intro ? intro + 10 : Math.round(Math.min(duration * 0.3, 34));
  const hop = spring({ frame, fps, config: { damping: 9, stiffness: 140 } });

  // With the "host" opener the mascot starts big in the middle, then walks to its place.
  const presents = shot.opener === "host" && shot.host !== "none";
  const bigSize = vertical ? 470 : 300;
  const size = presents ? bigSize + (hostSize - bigSize) * settle : hostSize;
  const hx = presents ? safe.left + (safe.width - bigSize) / 2 + (hostLeft - safe.left - (safe.width - bigSize) / 2) * settle : hostLeft;
  const hy = presents ? (vertical ? 850 : 540) + (bandTop - 16 - (vertical ? 850 : 540)) * settle : bandTop - 16;

  const stickerIn = spring({ frame: frame - proofAt - 24, fps, config: { damping: 9, stiffness: 200 } });
  const followAt = last ? Math.max(proofAt + 40, duration - 55) : duration + 1;
  const follow = spring({ frame: frame - followAt, fps, config: { damping: 11, stiffness: 170 } });
  const enterFrom = ["translateY(240px) rotate(5deg)", "translateX(420px)", "scale(0.6)", "translateX(-420px) rotate(-5deg)"][index % 4];
  const pageHeight = Math.round(pageWidth * ratio) + 52;

  return (
    <Cut cut={index === 0 ? null : shot.cut}>
      <Look look={shot.look}>
        <Audio src={scene.audio} />
        <div style={{ position: "absolute", left: safe.left, top: vertical ? 140 : 40, width: safe.width, display: "flex", alignItems: "center", gap: 18 }}>
          <DevSignalLogoMark size={58} />
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 28, letterSpacing: "0.1em", color: ink, flex: 1 }}>{SERIES}</div>
          <div style={{ display: "flex", gap: 8 }}>
            {SCENES.map((_, i) => (
              <div key={i} style={{ width: 34, height: 10, borderRadius: 10, background: light ? "rgba(15,23,42,0.18)" : "rgba(248,250,252,0.2)", overflow: "hidden" }}>
                <div style={{ width: `${(i < index ? 1 : i === index ? local : 0) * 100}%`, height: 10, background: light ? C.frostInk : C.signalAmber }} />
              </div>
            ))}
          </div>
        </div>

        {shot.opener !== "headline-slam" || settle > 0.5 ? (
          <div style={{ position: "absolute", left: safe.left, top: vertical ? 228 : 96, width: safe.width, display: "flex", flexWrap: "wrap", justifyContent: vertical ? "center" : "flex-start", columnGap: 16, fontFamily: DISPLAY, fontWeight: 900, fontSize: vertical ? (scene.headline.length > 26 ? 60 : 72) : 70, lineHeight: 1.12, textAlign: "center" }}>
            {scene.headline.split(" ").map((word, i, all) => (
              <span key={i} style={{ color: i === all.length - 1 ? C.abyss : ink, background: i === all.length - 1 ? C.signalAmber : "transparent", borderRadius: 14, padding: i === all.length - 1 ? "0 16px" : 0 }}>{word}</span>
            ))}
          </div>
        ) : null}

        {intro && settle < 1 ? (
          <div style={{ position: "absolute", left: safe.left, width: safe.width, top: vertical ? 420 : 220, height: presents ? (vertical ? 420 : 310) : vertical ? 780 : 600, display: "flex", alignItems: "center", justifyContent: "center", opacity: 1 - settle, transform: `scale(${1 + settle * 0.2})` }}>
            <Opener name={shot.opener} proof={proof} headline={scene.headline} ink={ink} vertical={vertical} length={intro} />
          </div>
        ) : null}

        {!intro || frame >= intro - 5 ? (
          <div style={{ position: "absolute", left: pageLeft, top: pageTop, width: pageWidth, opacity: Math.min(1, enter * 1.5), transform: enter < 0.999 ? enterFrom.replace(/-?\d+(\.\d+)?/g, (n) => String(n === "0.6" ? 0.6 + 0.4 * enter : Number(n) * (1 - enter))) : undefined }}>
            <Page kind={shot.frame} src={scene.screenshot} label={scene.pageLabel} date={scene.capturedOn} proof={proof} width={pageWidth} ratio={ratio} proofAt={proofAt} light={light} />
          </div>
        ) : null}

        {proof && (proof.stat || proof.label) && frame >= proofAt + 24 ? (
          <div style={{ position: "absolute", left: safe.left, width: safe.width, top: proof.box.y + proof.box.h / 2 > 0.62 ? pageTop + 66 : pageTop + pageHeight - 108, display: "flex", justifyContent: index % 2 ? "flex-start" : "flex-end" }}>
            <div style={{ maxWidth: "88%", display: "flex", alignItems: "center", gap: 18, padding: "14px 24px", borderRadius: 22, background: C.abyss, border: `4px solid ${C.signalMint}`, boxShadow: "0 16px 40px rgba(2,6,23,0.6)", transform: `rotate(${index % 2 ? 3 : -3}deg) scale(${stickerIn})` }}>
              {proof.stat ? <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 50, color: C.signalAmberLight, whiteSpace: "nowrap" }}>{proof.stat}</span> : null}
              <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 28, lineHeight: 1.2, color: C.white }}>
                {proof.label ? <>{proof.label}<br /></> : null}
                <span style={{ fontFamily: MONO, fontSize: 22, color: C.signalMint }}>✓ quoted on this page</span>
              </span>
            </div>
          </div>
        ) : null}

        {settle > 0.6 ? (
          <div style={{ position: "absolute", left: captionLeft, top: bandTop, width: captionWidth, opacity: (settle - 0.6) / 0.4 }}>
            <Captions style={shot.caption} words={scene.words} ink={ink} width={captionWidth} tail={shot.host === "right" ? "right" : "left"} />
          </div>
        ) : null}

        {shot.host !== "none" ? (
          <div style={{ position: "absolute", left: hx, top: hy, transform: `scale(${0.6 + 0.4 * hop})`, transformOrigin: "50% 100%" }}>
            <Host size={size} mood={mood} talking={talking} point={!last && frame > proofAt} wave={last && frame >= followAt} />
          </div>
        ) : null}
        {proof && shot.host !== "none" ? (
          <PixelSparkBurst size={hostSize * 1.5} startFrame={proofAt + 24} style={{ position: "absolute", left: hostLeft - hostSize * 0.25, top: bandTop - hostSize * 0.2 }} />
        ) : null}

        {last && frame >= followAt ? (
          <div style={{ position: "absolute", left: safe.left, width: safe.width, top: vertical ? 1478 : 150, display: "flex", justifyContent: vertical ? "center" : "flex-end" }}>
            <div style={{ padding: "14px 40px", borderRadius: 50, background: C.signalBlue, border: `5px solid ${C.abyss}`, color: C.abyss, fontFamily: DISPLAY, fontWeight: 900, fontSize: 38, transform: `scale(${follow * (1 + 0.035 * Math.sin(frame / 5))})`, boxShadow: "0 0 44px rgba(56,189,248,0.7)" }}>
              ▶ Follow {DEV_SIGNAL.brand.handle}
            </div>
          </div>
        ) : null}
      </Look>
    </Cut>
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
