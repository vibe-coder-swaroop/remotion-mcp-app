import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import {
  ArchitectureFlowScene,
  BenchmarkFlipScene,
  ChapterSlamScene,
  LicenseSpotlightScene,
  RoadmapAgendaScene,
} from "./scenes";

export const DEV_SIGNAL_LONGFORM_DURATION = 450;

export default function DevSignalDemo() {
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={90}>
        <ChapterSlamScene
          chapterLabel="DEV SIGNAL / 01 BUILD AI VISUALLY"
          pillar="BUILD"
          eyebrow="OPEN SOURCE AI WORKFLOW BUILDERS"
          lineOne="BUILD AI"
          lineTwo="VISUALLY"
          progress={0.2}
        />
      </Sequence>

      <Sequence from={90} durationInFrames={90}>
        <RoadmapAgendaScene
          progress={0.38}
          items={[
            { num: "01", label: "Licences & fine print", pillar: "EXPLORE" },
            { num: "02", label: "RAG, MCP & self-hosting", pillar: "BUILD" },
            { num: "03", label: "What the free tier omits", pillar: "AUTOMATE" },
            { num: "04", label: "A pick for your stack", pillar: "LEARN" },
          ]}
        />
      </Sequence>

      <Sequence from={180} durationInFrames={90}>
        <LicenseSpotlightScene
          repoPath="github.com/org/repo"
          dimmedTop="Licensed under a modified Apache License 2.0, with additional conditions:"
          highlightLabel="Commercial Catch"
          highlightText="Multi-tenant service: written permission is required to host isolated customer workspaces."
          dimmedBottom="Tenant Definition: One tenant corresponds to one workspace."
          captionPrefix="needs"
          captionHighlight="written"
          captionSuffix="permission per tenant"
          progress={0.58}
        />
      </Sequence>

      <Sequence from={270} durationInFrames={90}>
        <ArchitectureFlowScene
          nodes={[">_ IN", "ROUTER", "RAG", "AGENT"]}
          activeIndex={0}
          progress={0.78}
        />
      </Sequence>

      <Sequence from={360} durationInFrames={90}>
        <BenchmarkFlipScene
          headline="Example"
          headlineAccent="benchmark"
          oldLabel="Tool A (example)"
          oldValue={100}
          newLabel="Tool B (example)"
          newValue={25}
          unit="ms"
          badgeText="EXAMPLE NUMBERS"
          progress={0.96}
        />
      </Sequence>
    </AbsoluteFill>
  );
}
