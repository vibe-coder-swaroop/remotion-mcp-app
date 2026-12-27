export const DEV_SIGNAL_SKILL = `# Dev Signal ("Signal Stage") Channel Style Kit

Use this skill whenever generating long-form (1920x1080) or YouTube Shorts (1080x1920) videos for Dev Signal (@DevSignal_yt — "Open Source. Real Tools. Better Builders.").

## Channel Identity
- **Channel Name:** Dev Signal
- **Channel Username / Handle:** \`@DevSignal_yt\` (always use \`@DevSignal_yt\` in CTAs, watermarks, end cards, and metadata)
- **Channel Logo Asset:** \`assets/dev-signal-logo.jpg\` (1024x1024 glowing \`>_~\` emblem; display inside a circular crop with \`borderRadius: "50%"\` and \`objectFit: "cover"\`, or fall back to the scalable \`DevSignalLogoMark\` SVG inside lightweight virtual \`create_video\` bundles)

## Publishing rule (mandatory)
Every Dev Signal video must have a voiceover, word-timed captions and real screenshots.
Make it with \`create_dev_signal_video\`, which enforces all three:
1. Write one short script per scene, using only facts checked in the repo's README or docs.
2. Generate one voiceover file per scene (any text-to-speech) and pass its https URL or \`data:audio/...\` base64 URI.
3. Pass the github.com page to screenshot for each scene. The server (or configured auto-waking InstaBox VM) captures it, times the captions and renders.
4. Call \`get_render_status\` with the returned jobId for Preview MP4 and Download MP4 links.
\`get_dev_signal_kit\` scenes are layout demos with placeholder data. Do not publish them as they are.

## Quick Start
1. Call \`get_dev_signal_kit\` with \`format: "longform"\` or \`format: "shorts"\` to retrieve the ready-to-compile virtual file map (\`/src/devSignalTheme.ts\`, \`/src/components.tsx\`, \`/src/scenes.tsx\`, \`/src/Video.tsx\`), \`brandHandle\` (\`@DevSignal_yt\`), and \`logoAssetPath\` (\`assets/dev-signal-logo.jpg\`).
2. Replace demo copy and insert real repo screenshots/benchmarks in \`/src/Video.tsx\`, keeping the shared theme tokens, \`@DevSignal_yt\` handle, and frame-driven primitives intact.
3. Call \`create_video\` with \`files: JSON.stringify(kit.files)\` plus the kit's recommended \`width\`, \`height\`, \`fps\`, and \`durationInFrames\`.
4. Call \`render_video\` (\`instabox\`, \`lambda\`, or \`local\`) to export MP4.

## Visual Law
- **Dual-Polarity Rhythm:** 70% Midnight (\`#0B1120\` / \`#111827\`) for hooks, demos, reveals, architecture, and CTAs; 30% Frost-Slate (\`#F1F5F9\` drafting grid) for roadmaps, license fine print, and benchmarks.
- **Semantic Colors:** Signal Blue \`#38BDF8\` (BUILD / solution / active focus), Signal Amber \`#F59E0B\` (LEARN / shock stat / fine print / benchmark highlight), Signal Mint \`#34D399\` (LIVE CAPTURE / MIT micro-status only), Signal Coral \`#FB7185\` (bloat/CVE alerts only), White \`#F8FAFC\`, Slate \`#94A3B8\`.
- **Signature Motifs:** Traveling \`>_~\` SignalProgressBar, angled \`-32deg\` SignalSlashBackground + halftone corner, expanding sonar/radar HeroSonarRevealScene, PulseBot mascot with expressive visor moods + PixelSparkBurst, SignalCaptionPill (16:9 italic + diagonal swoosh), and ShortsCaptionSlam (9:16 tilted solid active-word pill).
- **Deterministic Motion Only:** Every animation is driven by \`useCurrentFrame()\`, \`useVideoConfig()\`, \`interpolate()\`, and \`spring()\` with zero CSS transitions/animations so MCP Player and Remotion MP4 renders stay frame-accurate.

## Paired Engines & Styles
Combine with \`video-shotcraft-motion\`, \`librosa-beat-sync\`, \`pixelfx-pixel-art\`, \`manim-math\`, \`react-three-rapier-physics\`, and inspiration from Lemo-Opuscar guides (\`dark-keynote\`, \`living-screencast\`, \`caption-news\`, \`swiss-motion\`, \`dark-documentary\`, \`visual-investigation\`, \`circuit-board\`, \`oscilloscope-math\`, \`ascii-crt\`, \`security-xray\`, \`glass-product\`, \`blueprint\`, \`teardown\`). Keep original Dev Signal components separate from CC BY-NC 4.0 upstream guide text.`;
