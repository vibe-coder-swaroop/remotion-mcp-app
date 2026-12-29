# Dev Signal (`@DevSignal_yt`) — "Signal Stage" Style Bible

> **One-sentence pitch:** Linear/Vercel dark-keynote precision meets live-evidence tech journalism — powered by a pulsing `>_~` signal motif, dual Midnight/Frost-Slate polarity, and the `Pulse-Bot` mascot living right inside the code windows.

## 1. Brand DNA & Semantic Color Law

- **Identity:** Dev Signal (`@DevSignal_yt`) — *"Open Source. Real Tools. Better Builders."*
- **Channel Logo:** [`assets/dev-signal-logo.jpg`](../assets/dev-signal-logo.jpg) (`1024x1024`; crop with `borderRadius: "50%"` and `objectFit: "cover"` for avatar badges and end cards)
- **Content Pillars:** GitHub Projects · AI Coding Agents · Self-Hosted Apps · Developer Workflows · Tech Tutorials.
- **Typography:** `Montserrat` (700–900 display/hooks/captions) + `JetBrains Mono` (`tabular-nums` stats, code windows, license files). Both are SIL OFL.

| Role | Token | Hex | Strict Usage Rule |
|---|---|---|---|
| Dark Stage (70%) | `midnight` / `abyss` | `#111827` / `#0B1120` | Hooks, demos, chapter slams, architecture, hero reveals, CTAs |
| Light Proof (30%) | `frostCanvas` | `#F1F5F9` | Roadmaps, license fine print, benchmarks, comparison resets |
| Primary Brand | `signalBlue` | `#38BDF8` | Solution, active focus, `BUILD` pill, sonar rings, primary CTA |
| Secondary Brand | `signalAmber` | `#F59E0B` | `LEARN` pill, shock stats, fine-print catches, benchmark highlights |
| Headlines | `white` | `#F8FAFC` | Crisp display text on dark stages |
| Dimmed Context | `slate` | `#94A3B8` | Inactive nodes, muted captions, metadata |
| Micro-Status (Win) | `signalMint` | `#34D399` | `• LIVE CAPTURE` dot, `MIT` license stamps, speed wins only |
| Micro-Status (Alert) | `signalCoral` | `#FB7185` | Rare error/bloat numbers (`366 MB`, CVEs) only |

## 2. Structural Retention Upgrades (Reference Grammar -> Unique Brand)

| Element | High-Retention Reference Pattern | Dev Signal ("Signal Stage") Signature |
|---|---|---|
| Color cohesion | Bounces across red, cobalt, orange, cream, purple | Locked dual-polarity **Midnight + Frost-Slate** with **Signal Blue + Amber** |
| Top progress bar | Flat solid bar | **Signal Heartbeat Bar** with traveling light sweep & `>_~` marker |
| Chapter slam | Crimson diagonal stripes | Midnight + **`-32°` Signal Blue slashes** + halftone dot corner |
| Hero tool reveal | Purple sunburst rays | **Expanding `#38BDF8` sonar / radar rings** behind tool icon |
| Mascot guide | Static corner robot | **`Pulse-Bot`** (`happy`, `shock`, `code`, `question`) + crisp pixel sparks |
| Captions | Flat orange/blue box highlight | 16:9 italic glass pill + **diagonal swoosh**; 9:16 **`-2.2°` active-word slam pill** |

## 3. Reusable Template Pack (`templates/dev-signal/`)

Use these original, zero-CSS-animation Remotion components directly or fetch them via the `get_dev_signal_kit` MCP tool:

- [`templates/dev-signal/devSignalTheme.ts`](../templates/dev-signal/devSignalTheme.ts) — `DEV_SIGNAL` tokens, pillar pills (`BUILD`, `EXPLORE`, `AUTOMATE`, `LEARN`), spring configs, and recipe map.
- [`templates/dev-signal/components.tsx`](../templates/dev-signal/components.tsx) — `SignalProgressBar`, `SignalSlashBackground`, `KeynoteGridBackground`, `FrostGridBackground`, `HalftoneCorner`, `MacWindowFrame`, `PulseBot`, `PixelSparkBurst`, `DevSignalLogoMark`, `PillarBadge`, `SignalCaptionPill`, `ShortsCaptionSlam`.
- [`templates/dev-signal/scenes.tsx`](../templates/dev-signal/scenes.tsx) — `ChapterSlamScene`, `RoadmapAgendaScene`, `LicenseSpotlightScene`, `ArchitectureFlowScene`, `ShortsHookScene`, `HeroSonarRevealScene`, `BenchmarkFlipScene`, `ShortsCtaScene`.
- [`templates/dev-signal/DevSignalDemo.tsx`](../templates/dev-signal/DevSignalDemo.tsx) — 16:9 showcase composition (`1920x1080`, `30 fps`, `450 frames`).
- [`templates/dev-signal/DevSignalShortsDemo.tsx`](../templates/dev-signal/DevSignalShortsDemo.tsx) — 9:16 Shorts showcase composition (`1080x1920`, `30 fps`, `360 frames`).

## 4. Pacing Blueprints

### 9:16 YouTube Shorts (`DEV SIGNAL · TOOL OF THE DAY`, 30–45s)
1. **0.0–2.5s · Hook (`ShortsHookScene`)** — Dark Signal Slash + Amber shock stat + `-3°` tilted card.
2. **2.5–7.5s · Hero Reveal (`HeroSonarRevealScene`)** — Expanding `#38BDF8` sonar rings + `PixelSparkBurst` + `[MEET TOOL!]`.
3. **7.5–17s · Live Proof (`MacWindowFrame`)** — Real GitHub `README` GIF/capture + `• REAL · README DEMO GIF` badge.
4. **17–26s · Contrast Flip (`BenchmarkFlipScene`)** — Hard dark-to-light cut onto Frost-Slate grid with `tabular-nums` bars.
5. **26–32s · CTA (`ShortsCtaScene`)** — Brand Kit angled headline, Amber underline, Signal Blue `Follow @DevSignal_yt` pill.

### 16:9 Long-Form (6–14 min)
1. **Cold Open** — Proof frame + optional 1.5s `ascii-crt` flash -> `ChapterSlamScene`.
2. **Roadmap (`RoadmapAgendaScene`)** — Frost-Slate contrast breather + 4 pillar-tagged cards + `PulseBot`.
3. **Deep Dive & Demo** — `KeynoteGridBackground` + `MacWindowFrame` + `SignalCaptionPill`.
4. **Architecture (`ArchitectureFlowScene`)** — Focus-plus-dimming nodes (`circuit-board` pulse line; optional `react-three-rapier-physics`).
5. **Fine Print (`LicenseSpotlightScene`)** — Frost-Slate + dimmed doc + popped Amber commercial-catch card.
6. **Benchmarks & Verdict (`BenchmarkFlipScene`)** — Clean comparison bars + `MIT` (Mint) / `CAVEAT` (Amber) / `SKIP` (Coral) stamps.

## 5. Paired Engines & Lemo-Opuscar References

- **Primary Engines:** `video-shotcraft-motion` (shots), `librosa-beat-sync` (beat cuts via `round(seconds * fps)`), `pixelfx-pixel-art` (pixel sparks), `manim-math` (cost/latency derivations), `react-three-rapier-physics` (3D bloat-vs-lean physics).
- **Lemo-Opuscar Style Inspiration:** `dark-keynote` (#67), `living-screencast` (#68), `caption-news` (#01), `swiss-motion` (#36), `dark-documentary` (#92), `visual-investigation` (#05), `circuit-board` (#73), `oscilloscope-math` (#76), `ascii-crt` (#62), `security-xray` (#91), `glass-product` (#82), `blueprint` (#44), `teardown` (#46).

## 6. Licensing Guardrail

The reusable `templates/dev-signal/` components and `skills/dev-signal-kit.ts` sources are original Remotion code authored for this repository (safe for monetized YouTube). Bundled `third_party/lemo-opuscar/styles/*/STYLE.md` guides remain **CC BY-NC 4.0** — use them strictly as conceptual references and keep your rendered brand components original.

## 7. Locked Brand Voice (Single Gemini TTS Model)

Source of truth: [`skills/dev-signal/voice-profile.json`](../skills/dev-signal/voice-profile.json) · helper: [`scripts/dev-signal-tts.mjs`](../scripts/dev-signal-tts.mjs).

**Never mix TTS models or voices across scenes or uploads** (`allowFallbackModels: false`) — if the locked model hits a transient 429, wait and retry the same model so `@DevSignal_yt` keeps one recognizable brand voice.

| Setting | Locked Value | Notes |
|---|---|---|
| API key env | `GEMINI_API_KEY_1` | Never print or hardcode |
| Model | `gemini-3.8-flash-lite-tts` | GA, production-friendly, avoids 10-RPD `gemini-3.8-flash-tts` cap and `gemini-3.1-flash-tts-preview` shutdown (Jan 30, 2027) |
| Voice | `Puck` (`prebuiltVoiceConfig.voiceName`) | Swap only when upgrading to a permanent Voice Design `voice_<id>` |
| Language | `en-US` (`speechConfig.languageCode`) | Explicit BCP-47 tag |
| Style metadata | `"crisp, confident tech analyst, slightly brisk"` | Sent in `part.speechMetadata.style` — NEVER inside `part.text` (3.8 reads `text` verbatim) |
| Pause tags | `<short pause>`, `<long pause>` | Angle brackets only (not `[pause]`) |
| Omitted params | `temperature`, `topP`, `topK`, `candidateCount`, `systemInstruction` | Unsupported on Gemini 3.8 TTS |
| Mastering (`ffmpeg`) | `atempo=1.08` (`1.00–1.18`), `highpass=f=85`, `loudnorm=I=-14:TP=-1.5:LRA=7`, `48 kHz` mono MP3 `96k` | Consistent mobile + desktop loudness |

## 8. Next 10 Shorts Experiment Rules (Retention & Engagement)

Every one of the next **10** `@DevSignal_yt` Shorts must satisfy all 5 rules (engineered from Dec 2026 Analytics showing the `5–10s` cliff on `9zCDR7Hw2a4` and strong late-retention / desktop developer share):

1. **Duration:** `35–55 seconds` tight cut (zero filler intro).
2. **First 2 seconds:** Put the **surprising result / contradiction** immediately in the opening visual + spoken line.
3. **Real proof:** Show **real benchmarks, terminal output, or actual code** — never hype-only screenshots.
4. **One concept:** Explain **one technical concept** per video.
5. **Discussion CTA:** End with a **specific question that encourages technical discussion** in the comments (alongside `@DevSignal_yt`).

Also keep publishing metadata clean: **0–1 hashtag in titles**, no `<` or `>` characters in descriptions (YouTube strips them), and no off-topic keywords from other uploads.

## 9. Planned Video Topic Queue

| # | Status | Working Title | Format | Concept / Proof Focus |
|---|---|---|---|---|
| 1 | `queued` | **I Tested 3 Rust Container Runtimes — Here's What Happened** | Short (`35–55s`) + optional 16:9 | Sequel to top performer `Kiri` (`9zCDR7Hw2a4`); real cold-start/memory/throughput numbers + terminal output across 3 Rust runtimes |
| 2 | `queued` | **How Much GPU Memory Does an LLM Really Need?** | Short (`35–55s`) + optional 16:9 | Weights + KV cache + activations breakdown; real VRAM formula / `nvidia-smi` or calculation across FP16 vs Q4/Q8 quantization |
| 3 | `done` | WinRust Isn't 46 MB (Check the Fine Print First) | Short (`38.1s`) | `46 MB` shell + `53 MB` search index = `99 MB` vs Explorer `366 MB`; `winrust.com` warning; `v0.9.0` |
| 4 | `done` | Rusty Teams / Muelle / Rusty Files trio | Shorts | Signal Stage rendered & verified |

