<p align="center">
  <a href="https://github.com/mcp-use/remotion-mcp-app/releases/download/v1.0.0/ClaudeRemotionDemo.mp4">
    <img src="assets/demo-claude.gif" alt="Remotion MCP App Demo" width="100%"/>
  </a>
</p>

# Remotion MCP App

An [MCP App](https://mcp-use.com) for AI-powered video creation. It combines an MCP server with an interactive View — the model writes React/[Remotion](https://remotion.dev) code, the server compiles it in real-time, and a live video player renders the result directly inside the chat.

This fork extends the base Remotion MCP App into a single unified hub deployed on Vercel with:

- **`initialize` tool** that wakes connected backends (`librosa 1.1.0` Vercel container + auto-waking InstaBox render VM), warms JIT caches, and reports all live connections
- **Dev Signal (`@DevSignal_yt`) channel kit & narrated video pipeline** (`get_dev_signal_kit`, `create_dev_signal_video`)
- **Auto-waking cloud MP4 rendering on InstaBox** (`mode: "instabox"`, `instabox_wake`, `instabox_exec`) alongside `local` and AWS Remotion Lambda (`mode: "lambda"`)
- **In-chat interactive preview AND browser MP4 preview + download** (`/renders/:jobId/preview` HTML5 player + `/renders/:jobId?inline=1` inline stream + `/renders/:jobId` attachment download)
- **99 Lemo-Opuscar film styles** and cross-agent video-production skills

## Try it now

Connect to the live Vercel deployment:

```
https://remotion-mcp-app-sigma.vercel.app/mcp
```

Landing page / health JSON: `https://remotion-mcp-app-sigma.vercel.app/`

### Setup on ChatGPT

1. Open **Settings** > **Apps and Connectors** > **Advanced Settings** and enable **Developer Mode**
2. Go to **Connectors** > **Create**, name it "Remotion", paste the URL above
3. In a new chat, click **+** > **More** and select the Remotion connector

> Requires ChatGPT Pro, Team, Enterprise, or Edu. [Full guide](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt/)

### Setup on Claude

1. Open **Settings** > **Connectors** > **Add custom connector**
2. Paste the URL above and save
3. The Remotion tools will be available in new conversations

> Requires Claude Pro, Max, Team, or Enterprise. [Full guide](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp)

## Unified setup & `initialize` tool

Call **`initialize`** first in a new session. It wakes up connected backends in parallel, warms JIT caches, and returns a JSON map of every capability available in this server:

- **Core MCP App (Vercel — `remotion-mcp-app`):** esbuild compiler, inline Remotion Player View, 99 Lemo-Opuscar styles, Dev Signal kit, and signing/URL status.
- **Audio analysis worker (Vercel — `remotion-librosa-worker`):** serverless FastAPI app (`worker-librosa/`) running `librosa 1.1.0` for beat, onset, and audio feature analysis. `initialize` hits `/healthz`, `/v1/capabilities`, and `/v1/warmup` so cold starts and numba/librosa kernels are warmed up before jobs run.
- **Cloud MP4 rendering VM (InstaBox — `mode: "instabox"`):** checks `GET /v1/machines/{id}` without waking first, calls the exact lifecycle endpoint (`/wake` for auto-pause, `/resume` for manual/max-run pause, `/start` for stopped), waits until running, and reports cooldown info (`retryable: true`) cleanly when the free plan hits a cooldown.
- **AWS Remotion Lambda (`mode: "lambda"`):** reported as configured when `REMOTION_LAMBDA_REGION`, `REMOTION_LAMBDA_FUNCTION_NAME`, and `REMOTION_LAMBDA_BUCKET_NAME` are set.
- **Blender MCP:** remains a separate external MCP service (GPL-3.0, requires a running Blender instance).

## Preview & download workflow

This server supports **two ways to preview videos**:

1. **In-chat interactive preview (`create_video`):** compiles React/Remotion code with esbuild in sub-second time and mounts the live Remotion Player View directly inside compatible MCP App clients (ChatGPT, Claude, or the MCP Inspector). Use `update_video` (ephemeral View tool) or call `create_video` again with only changed files to iterate in place.
2. **Rendered MP4 browser preview & download (`render_video` / `create_dev_signal_video` → `get_render_status`):** once a render job finishes, `get_render_status` returns both links:
   - **`Preview MP4`:** `GET /renders/:jobId/preview` — serves a dark-themed Dev Signal HTML5 `<video controls playsinline preload="metadata">` player with a **Download MP4** button and raw stream link.
   - **`Download MP4`:** `GET /renders/:jobId` — downloads the MP4 as an attachment (`Content-Disposition: attachment`).
   - **Inline raw stream:** append `?inline=1` (or `?preview=1`) to `/renders/:jobId` to stream the raw MP4 with `Content-Disposition: inline`. For InstaBox jobs, HTTP `Range` headers are forwarded when present for seeking if supported upstream.

For `instabox-<uuid>` jobs, both preview and download URLs are HMAC-SHA256 signed with a **15-minute expiry** (verified via `ENGINE_DOWNLOAD_SECRET`, falling back to `PYTHON_WORKER_TOKEN` if unset). Call `get_render_status` again at any time to mint a fresh pair of links — completed MP4s persist on the VM's `/data` volume across Vercel cold starts and VM sleep cycles.

## Demos

### ChatGPT + Remotion MCP App

[![OpenAI demo](assets/demo-openai.gif)](https://github.com/mcp-use/remotion-mcp-app/releases/download/v1.0.0/openairemotion.mp4)

### Claude + Remotion MCP App

[![Claude demo](assets/demo-claude.gif)](https://github.com/mcp-use/remotion-mcp-app/releases/download/v1.0.0/ClaudeRemotionDemo.mp4)

> Click the previews above to watch the full demos.

## How it works

This is an **MCP App** — an MCP server paired with a UI View. The two pieces work together:

1. **MCP Server** -- exposes `initialize`, `create_video`, rule tools, skill/style tools, engine worker tools, InstaBox VM tools, narrated Dev Signal rendering, and MP4 preview/download routes
2. **View** -- a Remotion Player that renders inline in the chat and receives compiled bundles from the server

The flow:

1. Call `initialize` to wake connected containers/VMs and verify backend availability
2. The model calls `create_video` with React/Remotion source files
3. The server compiles the project with esbuild (sub-second)
4. The compiled bundle is sent back as `structuredContent`, and the View renders it as a playable video
5. For edits, the mounted View exposes `update_video`; it sends only changed files through the server compiler and swaps the player in place
6. For final export, call `render_video` (`mode: "instabox"`, `"lambda"`, or `"local"`) or `create_dev_signal_video`, poll `get_render_status`, and open the **Preview MP4** or **Download MP4** link

```
Model                     MCP App (Server + View)                 Backends
  |                          |                                       |
  |-- initialize() --------->|-- wake + warmup --------------------->| librosa worker + InstaBox VM
  |-- create_video({files}) ->|                                      |
  |                          |-- esbuild compile                     |
  |<- structuredContent -----|-- View renders video inline           |
  |-- update_video({edits}) ->|  (View tool merges + recompiles)     |
  |-- render_video({mode}) ->|-- dispatch render job --------------->| InstaBox / Lambda / Local
  |-- get_render_status() -->|-- check status + sign 15m links       |
  |<- Preview + Download URLs|   /renders/:jobId/preview & /:jobId   |
```

### Rule tools

The server includes teaching tools derived from the [remotion-best-practices](https://github.com/remotion-dev/skills) skill that the model can call to learn Remotion patterns:

| Tool | Topic |
|------|-------|
| `rule_react_code` | Project structure, imports, entry file contract |
| `rule_remotion_animations` | `useCurrentFrame`, frame-driven animation |
| `rule_remotion_timing` | `interpolate`, `spring`, `Easing` configs |
| `rule_remotion_sequencing` | `Sequence`, scene management, duration |
| `rule_remotion_transitions` | `TransitionSeries`, fade, slide, wipe |
| `rule_remotion_text_animations` | Typewriter effect, word highlighting |
| `rule_remotion_trimming` | Trimming with negative `Sequence` from |

### View (the "App" part)

The Remotion Player View is what makes this an MCP App rather than a plain MCP server. It runs inside the chat interface and features:

- Live video playback with controls
- Animated loading state with shader gradient while the model writes code
- Editing overlay (blur + gradient) when updating an existing video
- Ephemeral `update_video` View tool for in-place agent edits
- Fullscreen mode
- Error display with compilation error details

## Creative video skills for every connected agent

The MCP exposes discovery tools in addition to the Remotion rule tools:

- `list_video_skills` — lists all production disciplines and their runtime requirements.
- `get_video_skill` — returns the complete workflow for the selected skill.
- `get_video_engine_example` — returns a ready-to-adapt Remotion component or exact worker workflow for each engine.

Available skills:

| Skill | What it enables | Runtime |
|---|---|---|
| Film direction and visual styles | Cinematic direction, documentary, illustration, game, data, and 99-style exploration | Remotion-native; Lemo-Opuscar is a linked reference |
| Dev Signal channel kit | Branded "Signal Stage" 16:9 and 9:16 templates, logo, and narrated Shorts/longform workflow | Remotion-native + InstaBox or local narrated render |
| Manim math | Visual proofs, equations, geometry, and 3Blue1Brown-inspired explanations | External ManimCE worker or Remotion fallback |
| PixelFx | Pixel-art effects, VFX, sprite animation, and sprite sheets | Original deterministic SVG/Canvas Remotion template; upstream catalog remains available in the pinned submodule |
| librosa beat sync | Tempo, onset, beat maps, phrase-aware cuts, and music synchronization | Serverless Python/librosa worker (`worker-librosa/`); Remotion consumes timing data |
| Video ShotCraft | Product promos, shot recipes, parallax, kinetic type, and sound design | Original Remotion promo template and reusable shot workflow |
| Blender 3D | Procedural modeling, rigging, materials, lighting, and offline rendering | Separate Blender MCP connection required |
| React Three Rapier | Three.js scenes, rigid bodies, colliders, joints, and physics-driven shots | Installed React Three Fiber/Rapier runtime with a starter scene; bake transforms when deterministic seeking is required |

See [THIRD_PARTY_INTEGRATIONS.md](./THIRD_PARTY_INTEGRATIONS.md) for upstream links, compatibility, and license boundaries.

## Lemo-Opuscar styles and Python engines

- `list_film_styles` searches all 99 bundled Lemo-Opuscar styles; `get_film_style` loads the complete upstream style guide and attribution. The bundled guides remain CC BY-NC 4.0; see `third_party/lemo-opuscar/LICENSE`.
- `get_video_engine_example` returns an executable starter and exact workflow for Lemo-Opuscar, Manim, PixelFX-style effects, librosa, ShotCraft, Blender MCP, and React Three Rapier.
- `get_engine_capabilities`, `submit_engine_job`, `get_engine_job_status`, `get_engine_job_output`, and `cancel_engine_job` expose the complete ManimCE/librosa worker lifecycle. The included `worker-librosa/` FastAPI project deploys separately on Vercel for `librosa 1.1.0` beat/onset/feature analysis and audio processing (ManimCE requires a full Docker worker).
- `create_video` accepts optional `styleId`; select one of the 99 styles with `list_film_styles`, load its guide with `get_film_style`, then compile the original Remotion implementation with the style identifier attached. The compiler validates the style slug but does not automatically judge visual fidelity.
- Use Manim MP4s, librosa timing maps, PixelFX/ShotCraft Remotion components, and Rapier scenes as inputs to the same Remotion composition and final `render_video` export path. Blender remains a separately connected MCP service because its upstream implementation is GPL-3.0 and requires a running Blender instance.

## Dev Signal ("Signal Stage") YouTube channel kit

<p align="center">
  <img src="docs/dev-signal-preview.jpg" alt="Dev Signal preview frame" width="100%"/>
</p>

This repository includes an original, reusable YouTube channel design system for **Dev Signal** (`@DevSignal_yt` — *"Open Source. Real Tools. Better Builders."*):

- Channel logo: [assets/dev-signal-logo.jpg](./assets/dev-signal-logo.jpg) (also served publicly at `/dev-signal-logo.jpg`)
- Style bible: [docs/dev-signal-style-bible.md](./docs/dev-signal-style-bible.md)
- Reusable Remotion templates: [templates/dev-signal/](./templates/dev-signal/) (`devSignalTheme.ts`, `components.tsx`, `scenes.tsx`, `DevSignalDemo.tsx`, `DevSignalShortsDemo.tsx`, `NarratedVideo.tsx`)
- MCP skill & tools:
  - `get_video_skill({ skillId: "dev-signal" })`
  - `get_dev_signal_kit({ format: "longform" | "shorts" })` — returns a ready-to-compile virtual file map for `create_video`
  - `create_dev_signal_video` — produces narrated Dev Signal MP4s with real `github.com` screenshots, word-level captions via `faster-whisper`, and Montserrat / JetBrains Mono fonts (SIL OFL 1.1)
- Smoke check: `node tests/dev-signal-smoke.mjs` (set `RUN_REMOTION_RENDER=1` after `npx remotion browser ensure` to render sample 16:9 and 9:16 MP4 frames)

### Narrated video pipeline (InstaBox vs local)

- **When InstaBox is configured (`INSTABOX_API_KEY` + `INSTABOX_MACHINE_ID`):** `create_dev_signal_video` runs **end-to-end on the persistent InstaBox VM** (`instabox-narrated.ts`). It requires `render: true` and reuses cached dependencies under `INSTABOX_RENDER_ROOT` (default `/data/home/remotion-mcp-render`): Remotion + bundled `ffmpeg`/`ffprobe`, a persistent Python venv with `faster-whisper==1.2.1` (`base.en` model cache), Google fonts, and a single-session `chrome-headless-shell` JPEG capture pipeline for real `github.com` screenshots.
- **When InstaBox is not configured (local fallback):** `create_dev_signal_video` runs locally (`dev-signal-narrated.ts`) and needs `ffmpeg`, `ffprobe`, Chromium, and Python with `scripts/requirements.txt`. Set `WHISPER_PYTHON` to that Python, `WHISPER_MODEL_DIR` to persist the model between restarts, and `CHROMIUM_PATH` if Chromium is not on `PATH`.

## MP4 rendering

Three MP4 export backends are available via `render_video`:

- **`mode: "instabox"` (auto-waking cloud VM):** persistent Linux VM with Remotion, Chromium, activity leases, automatic `/wake` / `/resume` / `/start` handling, cooldown reporting, and HMAC-signed 15-minute `/renders/instabox-<uuid>/preview` and `/renders/instabox-<uuid>` URLs. Use `instabox_wake` to wake the VM; `instabox_exec` is disabled unless `INSTABOX_ENABLE_EXEC=true`.
- **`mode: "lambda"` (AWS Remotion Lambda):** deploys a per-render site to S3, renders on Lambda, and exposes `/renders/:jobId/preview` and `/renders/:jobId`.
- **`mode: "local"`:** bundles and renders on the MCP server host (requires Node.js, Chromium dependencies, and FFmpeg; not available inside Vercel Functions).

See [RENDERING.md](./RENDERING.md) for full setup, lifecycle endpoints, cooldown handling, and preview/download details.

## Environment variables

Copy `.env.example` to `.env` for local development or configure these in Vercel Project Settings (never commit secrets):

| Variable | Purpose |
|---|---|
| `PUBLIC_MCP_BASE_URL` | Public base URL used to build absolute signed preview/download URLs and logo links |
| `REMOTION_MCP_PUBLIC_URL` | Base URL for `local`/`lambda` `/renders/:jobId` and `/renders/:jobId/preview` links |
| `REMOTION_OUTPUT_DIR` | Optional directory for local/Lambda MP4 outputs (defaults to OS temp dir) |
| `ENGINE_DOWNLOAD_SECRET` | Recommended HMAC-SHA256 signing secret for 15-min InstaBox preview/download links (falls back to `PYTHON_WORKER_TOKEN`) |
| `PYTHON_WORKER_URL` | Base URL of the `worker-librosa/` Vercel deployment or ManimCE/librosa Docker worker |
| `PYTHON_WORKER_TOKEN` | Bearer token matching `WORKER_API_TOKEN` on the Python worker |
| `INSTABOX_API_KEY` | InstaBox API key (`machines:read`, `machines:write`) for `mode: "instabox"` and narrated Dev Signal renders |
| `INSTABOX_MACHINE_ID` | InstaBox machine ID (`m_...`) or machine name |
| `INSTABOX_API_BASE_URL` | Optional override (default `https://api.instabox.sh`) |
| `INSTABOX_RENDER_ROOT` | Optional persistent VM root (default `/data/home/remotion-mcp-render`) |
| `INSTABOX_ENABLE_EXEC` | Set to `true` to enable `instabox_exec` (off by default because this server has no sign-in) |
| `REMOTION_LAMBDA_REGION` | AWS region for `mode: "lambda"` |
| `REMOTION_LAMBDA_FUNCTION_NAME` | Pre-deployed Remotion Lambda function name |
| `REMOTION_LAMBDA_BUCKET_NAME` | Existing Remotion Lambda S3 bucket name |
| `POSTHOG_PROJECT_TOKEN` / `POSTHOG_HOST` | Optional PostHog MCP analytics (`observability.ts`) |

## Local development

### Prerequisites

- Node.js 22.22.2+
- npm or pnpm

### Setup

```bash
git clone https://github.com/vibe-coder-swaroop/remotion-mcp-app.git
cd remotion-mcp-app
npm install
npm run dev
```

`npm run dev` builds the View inline before opening the embedded Inspector. This keeps the v2 View compatible with the Inspector sandbox, so the animated gradient loading state mounts instead of getting stuck on the host's fallback `Compiling...` spinner. Use `npm run dev:hmr` when testing outside that embedded sandbox and Vite hot reload is more useful.

The server starts at `http://localhost:3000/mcp`.

### Connect a client

Point any MCP client at `http://localhost:3000/mcp`. For example with [mcp-use](https://mcp-use.com):

```json
{
  "mcpServers": {
    "remotion": {
      "url": "http://localhost:3000/mcp"
    }
  }
}
```

### Build and verify

```bash
npm run typecheck
npm run build:inline
node tests/dev-signal-smoke.mjs
node tests/video-engine-smoke.mjs
```

### Deploy

Pushing to `main` auto-deploys to Vercel via `api/index.mjs`. To deploy the companion librosa worker, create a separate Vercel project pointing at `worker-librosa/` and set `WORKER_API_TOKEN` to match `PYTHON_WORKER_TOKEN`. For mcp-use hosting, you can still run `npm run build && npm run deploy`.

## Project structure

```
api/index.mjs                -- Vercel serverless entrypoint + branded landing page
index.ts                     -- MCP server, tool definitions, /renders/:jobId & /preview routes
utils.ts                     -- esbuild compilation, session state, response helpers
types.ts                     -- Shared types (VideoProjectData, VideoMeta)
rendering.ts                 -- Local & AWS Remotion Lambda MP4 renderer
instabox.ts                  -- Auto-waking InstaBox VM client, leases, & render runner
instabox-narrated.ts         -- End-to-end Dev Signal narrated render runner on InstaBox
dev-signal-narrated.ts       -- Local fallback for narrated Dev Signal videos
observability.ts             -- Optional PostHog MCP tool-call telemetry
rules/                       -- Remotion teaching content served by rule tools
skills/                      -- Cross-agent skills, Lemo-Opuscar catalog, Dev Signal kit & assets
templates/dev-signal/        -- Reusable Dev Signal Remotion compositions & theme tokens
scripts/                     -- align_words.py (faster-whisper) & Python requirements
worker-librosa/              -- Separate Vercel FastAPI project for librosa 1.1.0 analysis
worker/                      -- Full Docker worker reference (ManimCE + librosa)
tests/                       -- Dev Signal & video engine smoke tests
docs/                        -- Dev Signal style bible & preview image
views/remotion-player/       -- MCP App View (React + Remotion Player)
  view.tsx                   -- Main View component
  types.ts                   -- Browser-only View types and runtime constants
  components/
    CodeComposition.tsx      -- CSP-safe blob module compiler + runtime shim
```

## Tool schema

```typescript
create_video({
  files: string,            // REQUIRED -- JSON string of {path: code}
  entryFile?: string,       // Default: "/src/Video.tsx"
  title?: string,
  styleId?: string,         // Optional Lemo-Opuscar slug/name
  durationInFrames?: number, // Default: 150
  fps?: number,             // Default: 30
  width?: number,           // Default: 1920
  height?: number,          // Default: 1080
})
```

The `files` parameter is a JSON string mapping virtual file paths to source code:

```json
{
  "/src/Video.tsx": "import {AbsoluteFill} from \"remotion\";\nexport default function Video() { return <AbsoluteFill />; }"
}
```

## Session behavior

- ChatGPT conversations maintain isolated project state; other clients fall back to caller or transport identity
- Calling `create_video` merges new files with the previous project
- Metadata (title, fps, dimensions) carries forward unless overridden
- Sessions are capped at 250 concurrent projects with LRU eviction

## License and attribution

This repository contains multiple license scopes; the root [LICENSE](LICENSE) remains MIT for the inherited mcp-use Remotion MCP code and files covered by that grant. It does not relicense all bundled material:

- New standalone original Python worker and adapter code is covered by [LICENSES/PROPRIETARY-ADDITIONS.txt](LICENSES/PROPRIETARY-ADDITIONS.txt), only where identified there.
- The 99 bundled Lemo-Opuscar `STYLE.md` guides remain **CC BY-NC 4.0**. Preserve the upstream credit and license; see [third_party/lemo-opuscar/LICENSE](third_party/lemo-opuscar/LICENSE) and [THIRD_PARTY_INTEGRATIONS.md](THIRD_PARTY_INTEGRATIONS.md).
- Third-party dependencies, fonts, media, models, trademarks and assets retain their own licenses and terms.

[Remotion](https://remotion.dev) is a dependency with its own license. Free for individuals and companies with up to 3 employees. Larger organizations need a [company license](https://www.remotion.pro/license).

---

Built with [mcp-use](https://mcp-use.com) and [Remotion](https://remotion.dev). Rule tools adapted from the [remotion-best-practices](https://github.com/remotion-dev/skills) skill by Remotion.
