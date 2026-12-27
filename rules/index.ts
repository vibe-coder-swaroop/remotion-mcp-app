export const RULE_INDEX = `# Remotion MCP — Project-Based Video Creation

Create videos using multi-file React/Remotion projects. The runtime is aligned with Remotion 4.0.551.

## Available Rules

Call these tools to learn specific Remotion topics:

- **rule_react_code** — Project file structure, imports, composition exports, props
- **rule_remotion_animations** — useCurrentFrame, frame-driven animations
- **rule_remotion_timing** — interpolate, spring, Easing, spring configs
- **rule_remotion_sequencing** — Sequence, durationInFrames, scene management
- **rule_remotion_transitions** — TransitionSeries, fade, slide, wipe, flip, crossZoom, filmBurn
- **rule_remotion_text_animations** — Typewriter effect, word highlighting
- **rule_remotion_trimming** — Trim start/end of animations with Sequence

## Rendering and Export

- **render_video** — Render the current project as an MP4 using \`local\`, \`lambda\`, or \`instabox\` mode
- **get_render_status** — Poll render progress and retrieve the browser Preview MP4 (\`/renders/:jobId/preview\`) and Download MP4 (\`/renders/:jobId\`) URLs when complete (auto-wakes sleeping InstaBox VMs)
- **instabox_wake** — Wake/resume/start a sleeping or stopped InstaBox VM and wait until running (surfaces cooldowns cleanly)
- **instabox_exec** — Run a command on the configured InstaBox VM (disabled unless \`INSTABOX_ENABLE_EXEC=true\`)

## Specialized Video Skills

- list_video_skills — List the specialized production workflows available to every connected AI agent (including \`dev-signal\`).
- get_video_skill — Load the complete instructions for film styles, Manim math, PixelFx pixel art, librosa beat sync, Video ShotCraft motion graphics, Blender 3D, React Three Rapier physics, or the Dev Signal channel kit.
- get_dev_signal_kit — Load the ready-to-compile Dev Signal ("Signal Stage") Remotion template files for \`longform\` (1920x1080) or \`shorts\` (1080x1920).

Call list_video_skills first, then get_video_skill with the selected skill ID before building the composition. Some engines require a separate local or Python worker; the skill explains the execution boundary and provides a Remotion-native fallback.

## Initialization (Call First)

- **initialize** — Wake up all connected backends (the \`librosa 1.1.0\` Vercel container and configured InstaBox render VM), warm JIT caches, and return the unified status map of all connections available in this single MCP server.

## Quick Start

1. Call **initialize** to wake connected workers/VMs and verify available services
2. Call **rule_react_code** for the project format reference and exact tool call shape
3. Build your project as a **files** map: { "/src/Video.tsx": "source code..." }
4. Call **create_video** with files (and optionally entryFile, title, fps, etc.)
5. Call **render_video** with \`mode: "instabox"\`, \`mode: "lambda"\`, or \`mode: "local"\` to export an MP4
6. Poll **get_render_status** with the returned job ID until complete, then open the Preview MP4 or Download MP4 URL
7. For edits, call **create_video** again with only the changed files — previous files are preserved automatically

## Important Rules

1. Use standard module imports (remotion and installed @remotion/* packages are supported)
2. Entry module must export a default React component
3. You may export calculateMetadata() to derive duration/fps/dimensions from props
4. Keep video-level fallback metadata in tool params (width, height, fps, durationInFrames)
5. Every Sequence must include durationInFrames to avoid scene stacking
6. Do not use CSS animations/transitions for timing; use frame-driven Remotion APIs
7. Default quality bar unless user asks otherwise: multi-scene structure, animated transitions, clear typography hierarchy, and purposeful motion (not static slides)
8. For edit requests, only send changed files — unchanged files are kept from the previous call
9. For edit requests, patch the existing project and keep unrelated scenes/styles unless user asks for a full redesign
10. Current core APIs available from \`remotion\` include \`Solid\`, \`CanvasImage\`, and \`HtmlInCanvas\`; use them when they materially improve the requested video
11. Do not invent imports for optional Remotion packages that are not installed; use \`remotion\` and \`@remotion/transitions\` unless the project guidance explicitly lists another package
`;
