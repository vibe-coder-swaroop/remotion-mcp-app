<p align="center">
  <a href="https://github.com/mcp-use/remotion-mcp-app/releases/download/v1.0.0/ClaudeRemotionDemo.mp4">
    <img src="assets/demo-claude.gif" alt="Remotion MCP App Demo" width="100%"/>
  </a>
</p>

# Remotion MCP App

An [MCP App](https://mcp-use.com) for AI-powered video creation. It combines an MCP server with an interactive View — the model writes React/[Remotion](https://remotion.dev) code, the server compiles it in real-time, and a live video player renders the result directly inside the chat.

Unlike a standard MCP server that only returns text, an **MCP App** bundles a full UI View alongside its tools. The Remotion Player View renders inline in any compatible client (ChatGPT, Claude, or custom apps built with [mcp-use](https://mcp-use.com)), giving the model a visual canvas it can iterate on.

## Try it now

Connect to the hosted instance:

```
https://still-feather-l5mwy.run.mcp-use.com/mcp
```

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

## Demos

### ChatGPT + Remotion MCP App

[![OpenAI demo](assets/demo-openai.gif)](https://github.com/mcp-use/remotion-mcp-app/releases/download/v1.0.0/openairemotion.mp4)

### Claude + Remotion MCP App

[![Claude demo](assets/demo-claude.gif)](https://github.com/mcp-use/remotion-mcp-app/releases/download/v1.0.0/ClaudeRemotionDemo.mp4)

> Click the previews above to watch the full demos.

## How it works

This is an **MCP App** — an MCP server paired with a UI View. The two pieces work together:

1. **MCP Server** -- exposes `create_video` tool + rule tools for teaching Remotion patterns
2. **View** -- a Remotion Player that renders inline in the chat and receives compiled bundles from the server

The flow:

1. The model calls `create_video` with React/Remotion source files
2. The server compiles the project with esbuild (sub-second)
3. The compiled bundle is sent back as `structuredContent`, and the View renders it as a playable video
4. For edits, the mounted View exposes `update_video`; it sends only changed files through the server compiler and swaps the player in place

```
Model                     MCP App (Server + View)
  |                          |
  |-- create_video({files}) ->|
  |                          |-- esbuild compile
  |<- structuredContent -----|
  |                          |-- View renders video inline
  |                          |
  |-- update_video({edits}) ->|  (View tool)
  |                          |-- create_video merges + recompiles
  |                          |-- existing View swaps the player in place
```

### Single tool design

The server exposes `create_video` for the initial composition, plus engine discovery and execution tools for the additional production workflows. Once its View is mounted, the View exposes an ephemeral `update_video` tool. That tool reuses the server compiler, merges only the changed files with the current session project, and replaces the mounted player without creating another View result.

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

The MCP exposes two discovery tools in addition to the Remotion rule tools:

- `list_video_skills` — lists all production disciplines and their runtime requirements.
- `get_video_skill` — returns the complete workflow for the selected skill.
- `get_video_engine_example` — returns a ready-to-adapt Remotion component or exact worker workflow for each engine.

Available skills:

| Skill | What it enables | Runtime |
|---|---|---|
| Film direction and visual styles | Cinematic direction, documentary, illustration, game, data, and 99-style exploration | Remotion-native; Lemo-Opuscar is a linked reference |
| Manim math | Visual proofs, equations, geometry, and 3Blue1Brown-inspired explanations | External ManimCE worker or Remotion fallback |
| PixelFx | Pixel-art effects, VFX, sprite animation, and sprite sheets | Original deterministic SVG/Canvas Remotion template; upstream catalog remains available in the pinned submodule |
| librosa beat sync | Tempo, onset, beat maps, phrase-aware cuts, and music synchronization | External Python/librosa worker; Remotion consumes timing data |
| Video ShotCraft | Product promos, shot recipes, parallax, kinetic type, and sound design | Original Remotion promo template and reusable shot workflow |
| Blender 3D | Procedural modeling, rigging, materials, lighting, and offline rendering | Separate Blender MCP connection required |
| React Three Rapier | Three.js scenes, rigid bodies, colliders, joints, and physics-driven shots | Installed React Three Fiber/Rapier runtime with a starter scene; bake transforms when deterministic seeking is required |

The guides are authored for this MCP and are available to any compatible agent through the same server. They explain which capabilities run inside the hosted server and which require a separately connected tool or worker; the server does not pretend that Blender, Manim, or librosa are installed when they are not.

See [THIRD_PARTY_INTEGRATIONS.md](./THIRD_PARTY_INTEGRATIONS.md) for upstream links, compatibility, and license boundaries.


## Lemo-Opuscar styles and Python engines

- `list_film_styles` searches all 99 bundled Lemo-Opuscar styles; `get_film_style` loads the complete upstream style guide and attribution. The bundled guides remain CC BY-NC 4.0; see `third_party/lemo-opuscar/LICENSE`.
- `get_video_engine_example` returns an executable starter and exact workflow for Lemo-Opuscar, Manim, PixelFX-style effects, librosa, ShotCraft, Blender MCP, and React Three Rapier.
- `get_engine_capabilities`, `submit_engine_job`, `get_engine_job_status`, `get_engine_job_output`, and `cancel_engine_job` expose the complete ManimCE/librosa worker lifecycle. Manim supports all worker scene templates, optional sandboxed scene source, multi-scene output, and render settings. Librosa supports beat/onset/feature analysis and audio processing.
- `create_video` accepts optional `styleId`; select one of the 99 styles with `list_film_styles`, load its guide with `get_film_style`, then compile the original Remotion implementation with the style identifier attached. The compiler validates the style slug but does not automatically judge visual fidelity.
- Use Manim MP4s, librosa timing maps, PixelFX/ShotCraft Remotion components, and Rapier scenes as inputs to the same Remotion composition and final `render_video` export path. Blender remains a separately connected MCP service because its upstream implementation is GPL-3.0 and requires a running Blender instance.

## Dev Signal ("Signal Stage") YouTube channel kit

This repository includes an original, reusable YouTube channel design system for **Dev Signal** (`@DevSignal_yt` — *"Open Source. Real Tools. Better Builders."*):

- Channel logo: [assets/dev-signal-logo.jpg](./assets/dev-signal-logo.jpg) (`@DevSignal_yt`)
- Style bible: [docs/dev-signal-style-bible.md](./docs/dev-signal-style-bible.md)
- Reusable Remotion templates: [templates/dev-signal/](./templates/dev-signal/) (`devSignalTheme.ts`, `components.tsx`, `scenes.tsx`, `DevSignalDemo.tsx`, `DevSignalShortsDemo.tsx`)
- MCP skill & tool: `get_video_skill({ skillId: "dev-signal" })` and `get_dev_signal_kit({ format: "longform" | "shorts" })` (returns a ready-to-compile virtual file map for `create_video`)
- Smoke check: `node tests/dev-signal-smoke.mjs` (set `RUN_REMOTION_RENDER=1` after `npx remotion browser ensure` to render sample 16:9 and 9:16 MP4 frames)

## Local development

### Prerequisites

- Node.js 22.22.2+
- npm or pnpm

### Setup

```bash
git clone https://github.com/mcp-use/remotion-mcp-app.git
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

### Build and deploy

```bash
npm run build
npm run deploy
```

## Project structure

```
index.ts                     -- MCP server, tool definitions, handler
utils.ts                     -- esbuild compilation, session state, response helpers
types.ts                     -- Shared types (VideoProjectData, VideoMeta)
rules/                       -- Remotion teaching content served by rule tools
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

## MP4 rendering

Both local and AWS Remotion Lambda MP4 export modes are available. See [RENDERING.md](./RENDERING.md) for setup, environment variables, progress polling, and downloads.

## Dev Signal narrated videos

`create_dev_signal_video` needs, on the server: `ffmpeg`, `ffprobe`, Chromium, and Python with `scripts/requirements.txt`.
Brand fonts (Montserrat and JetBrains Mono, SIL OFL 1.1) are downloaded on first use. Set `WHISPER_PYTHON` to that Python, `WHISPER_MODEL_DIR` to keep the model between restarts, and `CHROMIUM_PATH` if Chromium is not on `PATH`.
