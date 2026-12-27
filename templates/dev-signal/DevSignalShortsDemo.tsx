import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import {
  BenchmarkFlipScene,
  HeroSonarRevealScene,
  ShortsCtaScene,
  ShortsHookScene,
} from "./scenes";

export const DEV_SIGNAL_SHORTS_DURATION = 360;

export default function DevSignalShortsDemo() {
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={90}>
        <ShortsHookScene
          lineOne="LAYOUT"
          lineTwo="EXAMPLE"
          cardEyebrow="PLACEHOLDER"
          cardTitle="your-tool"
          cardStat="00 MB"
          captionLead="Replace with"
          captionHighlight="real data."
          progress={0.2}
        />
      </Sequence>

      <Sequence from={90} durationInFrames={90}>
        <HeroSonarRevealScene
          toolName="DevTool"
          subtitle="Open-source drop-in replacement"
          badgeText="MEET DEVTOOL!"
          progress={0.48}
        />
      </Sequence>

      <Sequence from={180} durationInFrames={90}>
        <BenchmarkFlipScene
          headline="Example"
          headlineAccent="benchmark"
          oldLabel="Tool A (example)"
          oldValue={100}
          newLabel="Tool B (example)"
          newValue={25}
          unit="ms"
          badgeText="EXAMPLE NUMBERS"
          progress={0.76}
        />
      </Sequence>

      <Sequence from={270} durationInFrames={90}>
        <ShortsCtaScene progress={0.98} />
      </Sequence>
    </AbsoluteFill>
  );
}
