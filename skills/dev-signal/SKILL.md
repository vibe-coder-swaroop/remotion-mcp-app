---
name: dev-signal
description: Apply the Dev Signal ("Signal Stage") YouTube channel identity, dual-polarity Midnight/Frost-Slate rhythm, Pulse-Bot mascot, and reusable 16:9 / 9:16 Remotion templates.
---

# Dev Signal ("Signal Stage") Channel Style Kit

Use this skill whenever generating long-form (`1920x1080`) or YouTube Shorts (`1080x1920`) videos for **Dev Signal** (`@DevSignal_yt` — *"Open Source. Real Tools. Better Builders."*).

## Channel Identity
- **Channel Name:** Dev Signal
- **Channel Username / Handle:** `@DevSignal_yt` (always use `@DevSignal_yt` in CTAs, watermarks, end cards, and metadata)
- **Channel Logo Asset:** `assets/dev-signal-logo.jpg` (`1024x1024` glowing `>_~` circular emblem; crop with `borderRadius: "50%"` and `objectFit: "cover"` for avatar badges/end cards, or use the scalable `DevSignalLogoMark` SVG inside lightweight virtual `create_video` bundles when binary images aren't loaded)

## Publishing rule (mandatory)
Every Dev Signal video must have a voiceover, word-timed captions and real screenshots.
Make it with `create_dev_signal_video`, which enforces all three:
1. Write one short script per scene, using only facts checked in the repo's README or docs.
2. Generate one voiceover file per scene (any text-to-speech) and pass its https URL or `data:audio/...` base64 URI.
3. Pass the github.com page to screenshot for each scene. The server (or configured auto-waking InstaBox VM) captures it, times the captions and renders.
4. Call `get_render_status` with the returned jobId for Preview MP4 and Download MP4 links.
`get_dev_signal_kit` scenes are layout demos with placeholder data. Do not publish them as they are.

## Quick Start
1. Call `get_dev_signal_kit` with `format: "longform"` or `format: "shorts"` to retrieve the complete ready-to-compile virtual file map (`/src/devSignalTheme.ts`, `/src/components.tsx`, `/src/scenes.tsx`, `/src/Video.tsx`), `brandHandle` (`@DevSignal_yt`), and `logoAssetPath` (`assets/dev-signal-logo.jpg`).
2. Customize the props/copy/real screenshots in `/src/Video.tsx` (keep the shared theme and primitives intact, and keep `@DevSignal_yt` as the channel handle) and call `create_video` with `files: JSON.stringify(kit.files)` plus the kit's recommended `width`, `height`, `fps`, and `durationInFrames`.
3. Call `render_video` (`instabox`, `lambda`, or `local`) to export the MP4.

## Brand Identity & Visual Law
- **Dual-Polarity Rhythm (no rainbow chaos):**
  - **70% Midnight Stage** (`#0B1120` / `#111827`) — chapter slams, hooks, demos, architecture diagrams, hero reveals, CTAs.
  - **30% Frost-Slate Evidence Sheet** (`#F1F5F9` with crisp `64px` grid) — roadmaps, license fine print, benchmarks, comparisons. Flip polarity every 8–12s (Shorts) or each major section (Long-form).
- **Semantic Color System:**
  - `Signal Blue` `#38BDF8` — primary glow, `BUILD` pill, active focus node, solution, positive highlight.
  - `Signal Amber` `#F59E0B` — secondary brand accent (from the kit `LEARN` pill), shock stats, fine-print commercial catches, benchmark highlights.
  - `Signal Mint` `#34D399` — micro-status only (`• LIVE CAPTURE`, `MIT`, speedup deltas).
  - `Signal Coral` `#FB7185` — rare error/bloat alert values only (`366 MB`, CVEs).
  - `White` `#F8FAFC` / `Slate` `#94A3B8` — crisp headlines vs dimmed context.
- **Typography:** `Montserrat` (700–900 display/captions) + `JetBrains Mono` (`tabular-nums` metrics, code windows, license docs). Both are SIL OFL.
- **Signature Motifs:**
  - `SignalProgressBar` with traveling glowing `>_~` sweep blip.
  - `SignalSlashBackground` (`-32°` Signal Blue slashes + halftone dot corner).
  - `HeroSonarRevealScene` (expanding `#38BDF8` sonar/radar rings behind the real tool icon).
  - `PulseBot` SVG mascot (`happy | shock | code | question`) + deterministic `PixelSparkBurst`.
  - `SignalCaptionPill` (16:9 italic pill + diagonal swoosh) and `ShortsCaptionSlam` (9:16 tilted `-2.2°` solid active-word pill).

## Paired Repo Styles & Engines
- **Core engines:** `video-shotcraft-motion` (shots), `librosa-beat-sync` (beat cuts via `round(sec * fps)`), `pixelfx-pixel-art` (crisp pixel bursts), `manim-math` (latency/cost math), `react-three-rapier-physics` (3D bloat-vs-lean comparisons).
- **Lemo-Opuscar creative inspiration (`CC BY-NC 4.0`):** `dark-keynote`, `living-screencast`, `caption-news`, `swiss-motion`, `dark-documentary`, `visual-investigation`, `circuit-board`, `oscilloscope-math`, `ascii-crt`, `security-xray`, `glass-product`, `blueprint`, `teardown`.

## Licensing
The `templates/dev-signal/` components and `skills/dev-signal-kit.ts` templates are original Remotion code authored for this repository (no CC BY-NC upstream assets bundled). Keep third-party fonts, screenshots, and media properly licensed.

## Fact proof

Fact proof: give each factual scene a proof {quote, stat?, label?}. quote must be copied exactly from the pageUrl page (the render fails otherwise); it is zoomed, highlighted and stamped ON PAGE. stat must appear inside the quote.

Each scene with a proof opens on a full-card moment before the screenshot: `crossed` words struck out, a typed terminal for install commands, or a large `stat`. Give most scenes one of the three.
