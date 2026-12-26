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
          lineOne="EXPLORER"
          lineTwo="366 MB?!"
          cardEyebrow="SHELL MEMORY"
          cardTitle="explorer.exe"
          cardStat="366 MB"
          captionLead="Your taskbar is"
          captionHighlight="bloated."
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
          headline="Search all of"
          headlineAccent="C:"
          oldLabel="Legacy shell"
          oldValue={2260}
          newLabel="Rust engine"
          newValue={45}
          unit="ms"
          progress={0.76}
        />
      </Sequence>

      <Sequence from={270} durationInFrames={90}>
        <ShortsCtaScene progress={0.98} />
      </Sequence>
    </AbsoluteFill>
  );
}
