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

## Video styles
Pick one with the `style` input of `create_dev_signal_video`.

| style | look | per-scene input |
| --- | --- | --- |
| `signal-stage` (default) | Signal Stage layouts | `visual` |
| `fact-proof` | quoted line zoomed and highlighted on the real page, with a fact card | `proof` |
| `signal-host` | Pulse-Bot is the brand face: presents the fact, then speaks the captions | `proof` |

`proof` is `{ quote, stat?, label?, crossed? }`. The quote must be exact words on `pageUrl`, or the render fails.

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

## Locked Brand Voice (Gemini TTS — One Fixed Model)
- Read `skills/dev-signal/voice-profile.json` (or run `scripts/dev-signal-tts.mjs`) for every voiceover — **no fallback model switching** (`allowFallbackModels: false`).
- **Model:** `gemini-3.8-flash-lite-tts` (`GEMINI_API_KEY_1`) · **Voice:** `Puck` · **Language:** `en-US`
- **Style:** `part.speechMetadata.style = "crisp, confident tech analyst, slightly brisk"` (never put stage directions in `part.text`; omit `temperature`/`topP`/`topK`/`candidateCount`/`systemInstruction`; use `<short pause>` / `<long pause>` if needed).
- **Mastering:** `ffmpeg` `atempo=1.08` (`1.00–1.18`), `highpass=f=85`, `loudnorm=I=-14:TP=-1.5:LRA=7`, `48 kHz` mono MP3 `96k`.

## Next 10 Shorts Experiment Rules
1. Keep videos **35–55 seconds**.
2. Put the **surprising result in the first 2 seconds**.
3. Show **real benchmarks, terminal output, or code**.
4. Explain **one technical concept per video**.
5. End with a **technical discussion question** for comments.
- Keep titles clean (**0–1 hashtag**) and avoid `<` / `>` in descriptions.

## Active Topic Queue
- **I Tested 3 Rust Container Runtimes — Here's What Happened** (sequel to `Kiri` `9zCDR7Hw2a4`)
- **How Much GPU Memory Does an LLM Really Need?** (weights + KV cache + quantization math)

## Licensing
The `templates/dev-signal/` components and `skills/dev-signal-kit.ts` templates are original Remotion code authored for this repository (no CC BY-NC upstream assets bundled). Keep third-party fonts, screenshots, and media properly licensed.
