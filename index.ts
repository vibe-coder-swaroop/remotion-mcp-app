import { MCPServer } from "mcp-use";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import {
  ensureInstaboxAwake,
  execInstabox,
  fetchInstaboxRenderDownload,
  getInstaboxMachine,
  getInstaboxRenderStatus,
  isInstaboxConfigured,
  isInstaboxJobId,
  startInstaboxRender,
} from "./instabox.js";
import { startInstaboxNarratedRender } from "./instabox-narrated.js";
import { observeMcpToolCall, posthog } from "./observability.js";
import { RULE_INDEX } from "./rules/index.js";
import { RULE_REACT_CODE } from "./rules/react-code.js";
import { RULE_REMOTION_ANIMATIONS } from "./rules/remotion-animations.js";
import { RULE_REMOTION_TIMING } from "./rules/remotion-timing.js";
import { RULE_REMOTION_SEQUENCING } from "./rules/remotion-sequencing.js";
import { RULE_REMOTION_TRANSITIONS } from "./rules/remotion-transitions.js";
import { RULE_REMOTION_TEXT_ANIMATIONS } from "./rules/remotion-text-animations.js";
import { RULE_REMOTION_TRIMMING } from "./rules/remotion-trimming.js";
import { getRenderDownload, getRenderStatus, renderDownloadUrl, startRender } from "./rendering.js";
import { VIDEO_SKILL_CATALOG, VIDEO_SKILLS, VIDEO_SKILL_IDS } from "./skills/index.js";
import { getLemoOpuscarStyle, searchLemoOpuscarStyles } from "./skills/lemo-opuscar.js";
import { getVideoEngineExampleContent, VIDEO_ENGINE_EXAMPLE_IDS } from "./skills/engine-examples.js";
import { planShots } from "./dev-signal-shots.js";
import { getDevSignalKit } from "./skills/dev-signal-kit.js";
import { buildNarratedProject, narratedVideoSchema } from "./dev-signal-narrated.js";
import {
  DEFAULT_META,
  compileAndRespondWithProject,
  failProject,
  formatZodIssues,
  getSessionProject,
} from "./utils.js";

const server = new MCPServer({
  name: "remotion-mcp",
  title: "Remotion Video Creator",
  version: "2.0.0",
  host: "0.0.0.0",
  description:
    "Create Remotion videos from multi-file React projects with props-first composition design.",
});

if (posthog) {
  server.use("mcp:tools/call", observeMcpToolCall);
}

process.on("SIGTERM", async () => {
  if (posthog) await posthog.shutdown();
  process.exit(0);
});

// --- Initialization & unified connection status ---

function getPublicBaseUrl(): string | null {
  const configured =
    process.env.PUBLIC_MCP_BASE_URL?.trim() ||
    process.env.REMOTION_MCP_PUBLIC_URL?.trim() ||
    "";
  if (configured) {
    return `${configured.startsWith("http://") || configured.startsWith("https://") ? "" : "https://"}${configured.replace(/\/+$/, "")}`;
  }
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  return vercelUrl ? `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}` : null;
}

const initializeToolSchema = z.object({
  warmAudio: z.boolean().optional().default(true).describe("When true, pre-warm the connected Python/librosa container's JIT kernels via /v1/warmup."),
  wakeInstabox: z.boolean().optional().default(true).describe("When true, wake/resume/start the configured InstaBox render VM if it is sleeping or stopped."),
});

export const initializeWorkspace = server.tool(
  {
    name: "initialize",
    description:
      "Call this FIRST to wake up all connected backends (the librosa Vercel container and configured InstaBox render VM), warm JIT caches, and return the complete unified map of every tool, style library, channel kit, and backend connection available in this single MCP server.",
    inputSchema: initializeToolSchema,
  },
  async ({ warmAudio, wakeInstabox }) => {
    const startedAt = Date.now();
    const publicBaseUrl = getPublicBaseUrl();
    const workerUrl = process.env.PYTHON_WORKER_URL?.trim().replace(/\/+$/, "") || "";
    const workerToken = process.env.PYTHON_WORKER_TOKEN?.trim() || "";
    const workerConfigured = Boolean(workerUrl && workerToken);

    let librosaStatus: Record<string, unknown> = {
      configured: workerConfigured,
      awake: false,
      warmed: false,
      supportedFormats: ["wav", "mp3", "flac", "ogg"],
      maxAudioMb: 20,
    };
    let manimStatus: Record<string, unknown> = {
      available: false,
      detail: workerConfigured
        ? "Pending worker capability check."
        : "PYTHON_WORKER_URL/PYTHON_WORKER_TOKEN not configured.",
    };

    const instaboxConfigured = isInstaboxConfigured();
    let instaboxStatus: Record<string, unknown> = {
      configured: instaboxConfigured,
      awake: false,
      state: instaboxConfigured ? "unknown" : "not_configured",
    };

    const librosaTask = (async () => {
      if (!workerUrl) return;
      const wakeStart = Date.now();
      try {
        const healthResp = await fetch(`${workerUrl}/healthz`, { signal: AbortSignal.timeout(30000) });
        const healthJson = (await healthResp.json().catch(() => ({}))) as Record<string, unknown>;
        librosaStatus = {
          ...librosaStatus,
          url: workerUrl,
          healthOk: healthResp.ok,
          awake: healthResp.ok,
          runtime: healthJson.runtime ?? "unknown",
          latencyMs: Date.now() - wakeStart,
        };

        if (workerToken) {
          const capResp = await fetch(`${workerUrl}/v1/capabilities`, {
            headers: { Authorization: `Bearer ${workerToken}` },
            signal: AbortSignal.timeout(25000),
          });
          if (capResp.ok) {
            const caps = (await capResp.json().catch(() => ({}))) as Record<string, any>;
            const libCaps = caps.engines?.librosa ?? {};
            const manimCaps = caps.engines?.manim ?? {};
            librosaStatus = {
              ...librosaStatus,
              awake: true,
              available: Boolean(libCaps.available),
              version: libCaps.version ?? null,
              m4a: Boolean(libCaps.m4a),
              operations: libCaps.operations ?? ["analyze", "process"],
              maxAudioMb: libCaps.max_audio_mb ?? 20,
            };
            manimStatus = {
              available: Boolean(manimCaps.available),
              detail: manimCaps.detail ?? (manimCaps.available ? "Ready." : "Unavailable on this worker."),
            };

            if (warmAudio && libCaps.available) {
              const warmStart = Date.now();
              const warmResp = await fetch(`${workerUrl}/v1/warmup`, {
                method: "POST",
                headers: { Authorization: `Bearer ${workerToken}` },
                signal: AbortSignal.timeout(45000),
              });
              if (warmResp.ok) {
                const warmJson = (await warmResp.json().catch(() => ({}))) as Record<string, unknown>;
                librosaStatus = {
                  ...librosaStatus,
                  warmed: Boolean(warmJson.warmed ?? true),
                  alreadyWarm: Boolean(warmJson.already_warm),
                  warmupMs: warmJson.warmup_ms ?? (Date.now() - warmStart),
                };
              } else if (warmResp.status === 404 || warmResp.status === 405) {
                librosaStatus = { ...librosaStatus, warmed: false, warmupNote: "Worker has no /v1/warmup endpoint (older Docker worker)." };
              } else {
                librosaStatus = { ...librosaStatus, warmed: false, warmupError: `HTTP ${warmResp.status}` };
              }
            }
          } else {
            librosaStatus = { ...librosaStatus, authOk: false, error: `Capabilities returned HTTP ${capResp.status}` };
          }
          librosaStatus.latencyMs = Date.now() - wakeStart;
        }
      } catch (error) {
        librosaStatus = {
          ...librosaStatus,
          url: workerUrl,
          awake: false,
          latencyMs: Date.now() - wakeStart,
          error: (error as Error).message,
        };
      }
    })();

    const instaboxTask = (async () => {
      if (!instaboxConfigured) return;
      const ibStart = Date.now();
      try {
        if (wakeInstabox) {
          const wake = await ensureInstaboxAwake({ waitSeconds: 90 });
          instaboxStatus = { ...wake };
        } else {
          const machine = await getInstaboxMachine();
          instaboxStatus = {
            configured: true,
            machineId: String(machine.id ?? process.env.INSTABOX_MACHINE_ID ?? ""),
            state: String(machine.state ?? "unknown"),
            awake: machine.state === "running",
            action: "checked",
            autoSuspendedAt: machine.autoSuspendedAt ?? null,
            autoSuspendAfterSeconds:
              typeof machine.autoSuspendAfterSeconds === "number" ? machine.autoSuspendAfterSeconds : null,
            cooldownUntil: machine.cooldownUntil ?? null,
            latencyMs: Date.now() - ibStart,
          };
        }
      } catch (error) {
        instaboxStatus = {
          configured: true,
          awake: false,
          state: "unknown",
          action: "error",
          latencyMs: Date.now() - ibStart,
          error: (error as Error).message,
        };
      }
    })();

    await Promise.all([librosaTask, instaboxTask]);

    const lambdaConfigured = Boolean(
      process.env.REMOTION_LAMBDA_REGION?.trim() &&
      process.env.REMOTION_LAMBDA_FUNCTION_NAME?.trim() &&
      process.env.REMOTION_LAMBDA_BUCKET_NAME?.trim()
    );

    const report = {
      ok: true,
      server: "remotion-mcp",
      version: "2.0.0",
      mcpEndpoint: publicBaseUrl ? `${publicBaseUrl}/mcp` : "/mcp",
      elapsedMs: Date.now() - startedAt,
      connections: {
        core: {
          ready: true,
          esbuildCompiler: true,
          inlinePlayerView: true,
          lemoOpuscarStyles: 99,
          skillsCount: VIDEO_SKILL_IDS.length,
          skills: [...VIDEO_SKILL_IDS],
          channelKit: {
            id: "dev-signal",
            name: "Dev Signal",
            handle: "@DevSignal_yt",
            logoAssetPath: "assets/dev-signal-logo.jpg",
            logoUrl: publicBaseUrl ? `${publicBaseUrl}/dev-signal-logo.jpg` : "/dev-signal-logo.jpg",
          },
        },
        librosa: librosaStatus,
        manim: manimStatus,
        instabox: instaboxStatus,
        remotionRender: {
          instabox: { configured: instaboxConfigured },
          createDevSignalVideo: { mode: instaboxConfigured ? "instabox" : "local" },
          lambda: { configured: lambdaConfigured },
          local: { available: false, note: "Requires a host with Chromium + FFmpeg (not available inside Vercel Functions)." },
        },
        blender: {
          connectedHere: false,
          mode: "external-mcp",
          note: "Blender is GPL-3.0 and requires a separately connected local Blender MCP server.",
        },
        observability: {
          posthogConfigured: Boolean(process.env.POSTHOG_PROJECT_TOKEN?.trim()),
        },
        signing: {
          engineDownloadSecretConfigured: Boolean(process.env.ENGINE_DOWNLOAD_SECRET?.trim()),
          publicBaseUrlConfigured: Boolean(publicBaseUrl),
        },
      },
      nextTools: [
        "read_me",
        "list_video_skills",
        "get_dev_signal_kit",
        "list_film_styles",
        "create_video",
        "submit_engine_job",
        "instabox_wake",
        "instabox_exec",
        "render_video",
      ],
    };

    return { content: [{ type: "text" as const, text: JSON.stringify(report, null, 2) }] };
  }
);

// --- Rule tools ---

export const readMe = server.tool(
  { name: "read_me", description: "Returns the guide overview and lists all available rule tools. Call initialize first to wake Vercel containers and check connections." },
  async () => ({ content: [{ type: "text", text: RULE_INDEX }] })
);

export const ruleReactCode = server.tool(
  { name: "rule_react_code", description: "Project code reference: file structure, supported imports, component/props patterns" },
  async () => ({ content: [{ type: "text", text: RULE_REACT_CODE }] })
);

export const ruleRemotionAnimations = server.tool(
  { name: "rule_remotion_animations", description: "Remotion animations: useCurrentFrame, frame-driven animation fundamentals" },
  async () => ({ content: [{ type: "text", text: RULE_REMOTION_ANIMATIONS }] })
);

export const ruleRemotionTiming = server.tool(
  { name: "rule_remotion_timing", description: "Remotion timing: interpolate, spring, Easing, spring configs, delay, duration" },
  async () => ({ content: [{ type: "text", text: RULE_REMOTION_TIMING }] })
);

export const ruleRemotionSequencing = server.tool(
  { name: "rule_remotion_sequencing", description: "Remotion sequencing: Sequence, delay, nested timing, local frames" },
  async () => ({ content: [{ type: "text", text: RULE_REMOTION_SEQUENCING }] })
);

export const ruleRemotionTransitions = server.tool(
  { name: "rule_remotion_transitions", description: "Remotion transitions: TransitionSeries, fade, slide, wipe, flip, duration calculation" },
  async () => ({ content: [{ type: "text", text: RULE_REMOTION_TRANSITIONS }] })
);

export const ruleRemotionTextAnimations = server.tool(
  { name: "rule_remotion_text_animations", description: "Remotion text: typewriter effect, word highlighting, string slicing" },
  async () => ({ content: [{ type: "text", text: RULE_REMOTION_TEXT_ANIMATIONS }] })
);

export const ruleRemotionTrimming = server.tool(
  { name: "rule_remotion_trimming", description: "Remotion trimming: cut start/end of animations with negative Sequence from" },
  async () => ({ content: [{ type: "text", text: RULE_REMOTION_TRIMMING }] })
);

// --- Cross-agent creative video skills ---

export const listVideoSkills = server.tool(
  {
    name: "list_video_skills",
    description: "List all specialized video-production skills available to every connected MCP client, including their engines and execution requirements.",
  },
  async () => ({ content: [{ type: "text" as const, text: JSON.stringify(VIDEO_SKILL_CATALOG, null, 2) }] })
);

export const getVideoSkill = server.tool(
  {
    name: "get_video_skill",
    description: "Load the complete workflow for a specialized video skill before creating a film, math animation, pixel effect, beat edit, motion-graphics shot, Blender scene, or physics-driven 3D scene.",
    inputSchema: z.object({ skillId: z.enum(VIDEO_SKILL_IDS).describe("Skill identifier returned by list_video_skills.") }),
  },
  async ({ skillId }) => ({ content: [{ type: "text" as const, text: VIDEO_SKILLS[skillId] }] })
);

const videoEngineExampleSchema = z.object({
  engine: z.enum(VIDEO_ENGINE_EXAMPLE_IDS),
  styleId: z.string().min(1).max(100).optional(),
});
export const getVideoEngineExample = server.tool({
  name: "get_video_engine_example",
  description: "Return a runnable integration example and exact next-step tools for one of the seven video-production engines or the 99-style Lemo-Opuscar workflow. Use this before implementing a selected engine.",
  inputSchema: videoEngineExampleSchema,
}, async ({ engine, styleId }) => {
  const example = getVideoEngineExampleContent(engine);
  if (engine === "lemo-opuscar" && styleId) {
    const style = getLemoOpuscarStyle(styleId);
    if (!style) return { isError: true, content: [{ type: "text" as const, text: `Unknown style "${styleId}". Call list_film_styles to find one of the 99 styles.` }] };
    return { content: [{ type: "text" as const, text: JSON.stringify({ ...example, selectedStyle: style }, null, 2) }] };
  }
  return { content: [{ type: "text" as const, text: JSON.stringify(example, null, 2) }] };
});

const devSignalKitSchema = z.object({
  format: z.enum(["longform", "shorts"]).optional().default("longform").describe('Target YouTube format: "longform" (1920x1080) or "shorts" (1080x1920).'),
});
export const getDevSignalKitTool = server.tool({
  name: "get_dev_signal_kit",
  description: 'Return the Dev Signal ("Signal Stage") YouTube channel theme tokens, reusable Remotion primitives, scenes, and starter composition ready to pass directly into create_video.',
  inputSchema: devSignalKitSchema,
}, async ({ format }) => {
  const kit = getDevSignalKit(format);
  const publicBaseUrl = getPublicBaseUrl();
  return {
    content: [{
      type: "text" as const,
      text: JSON.stringify({
        ...kit,
        logoUrl: publicBaseUrl ? `${publicBaseUrl}/dev-signal-logo.jpg` : "/dev-signal-logo.jpg",
      }, null, 2),
    }],
  };
});

export const createDevSignalVideo = server.tool({
  name: "create_dev_signal_video",
  description: 'Required way to make a publishable Dev Signal video. Every scene needs a voiceover file, its exact script and a github.com page: the server (or configured auto-waking InstaBox VM) screenshots the real page, times the captions with faster-whisper, and renders the MP4. Returns a render jobId for get_render_status.',
  inputSchema: narratedVideoSchema,
}, async (params: z.infer<typeof narratedVideoSchema>) => {
  try {
    if (isInstaboxConfigured()) {
      if (!params.render) {
        return {
          isError: true,
          content: [{ type: "text" as const, text: "When running via InstaBox on Vercel, set render: true (dry-run validation without rendering requires a local ffmpeg/whisper host)." }],
        };
      }
      const job = await startInstaboxNarratedRender(params);
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            jobId: job.id,
            mode: job.mode,
            machineId: job.machineId,
            status: job.status,
            scenes: params.scenes.length,
            format: params.format,
            ...(params.style === "mix" ? { shots: planShots(params) } : {}),
            next: "Call get_render_status with this jobId (auto-wakes if the VM sleeps; first run sets up faster-whisper base.en once on /data).",
          }),
        }],
      };
    }
    const project = await buildNarratedProject(params);
    const parsed = projectVideoSchema.parse(project);
    const summary = { seconds: Math.round((parsed.durationInFrames / parsed.fps) * 10) / 10, scenes: params.scenes.length, width: parsed.width, height: parsed.height, ...(params.style === "mix" ? { shots: planShots(params) } : {}) };
    if (!params.render) return { content: [{ type: "text" as const, text: JSON.stringify({ ...summary, rendered: false }) }] };
    const job = await startRender(parsed, "local");
    return { content: [{ type: "text" as const, text: JSON.stringify({ ...summary, jobId: job.id, next: "Call get_render_status with this jobId." }) }] };
  } catch (error) {
    return { isError: true, content: [{ type: "text" as const, text: (error as Error).message }] };
  }
});

// --- Lemo-Opuscar style discovery (99 styles) ---
const listFilmStylesSchema = z.object({
  query: z.string().max(120).optional(),
  category: z.string().max(80).optional(),
  page: z.number().int().min(1).max(20).optional().default(1),
  pageSize: z.number().int().min(1).max(50).optional().default(25),
});
export const listFilmStyles = server.tool({
  name: "list_film_styles",
  description: "Search and paginate the complete 99-style Lemo-Opuscar catalog by name, alias, category, film example, or use case. Call get_film_style to load the full selected STYLE.md guide before authoring a Remotion composition.",
  inputSchema: listFilmStylesSchema,
}, async (params) => {
  const result = searchLemoOpuscarStyles(params);
  return { content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }] };
});
const getFilmStyleSchema = z.object({ styleId: z.string().min(1).max(100).describe("Style slug, English name, Chinese name, or alias returned by list_film_styles.") });
export const getFilmStyle = server.tool({
  name: "get_film_style",
  description: "Load the full upstream Lemo-Opuscar STYLE.md guide for one of the 99 styles, including visual direction, production workflow, attribution, and CC BY-NC 4.0 documentation license.",
  inputSchema: getFilmStyleSchema,
}, async ({ styleId }) => {
  const style = getLemoOpuscarStyle(styleId);
  if (!style) return { isError: true, content: [{ type: "text" as const, text: `Unknown Lemo-Opuscar style: ${styleId}. Call list_film_styles to search the catalog.` }] };
  return { content: [{ type: "text" as const, text: JSON.stringify(style, null, 2) }] };
});

// --- Video tool ---

const projectVideoSchema = z.object({
  title: z.string().max(200).optional().default(DEFAULT_META.title),
  compositionId: z.string().min(1).max(128).optional().default(DEFAULT_META.compositionId),
  width: z.number().int().min(1).max(7680).optional().default(DEFAULT_META.width),
  height: z.number().int().min(1).max(4320).optional().default(DEFAULT_META.height),
  fps: z.number().min(1).max(120).optional().default(DEFAULT_META.fps),
  durationInFrames: z.number().int().min(1).max(216000).optional().default(DEFAULT_META.durationInFrames),
  entryFile: z.string().min(1).max(512).optional().default("/src/Video.tsx"),
  files: z.record(z.string().max(512), z.string().max(25 * 1024 * 1024)),
  defaultProps: z.record(z.string(), z.unknown()).optional().default({}),
  inputProps: z.record(z.string(), z.unknown()).optional().default({}),
});

const createVideoSchema = z.object({
  files: z.string().max(30 * 1024 * 1024).describe(
    'REQUIRED. A JSON string of {path: code} mapping file paths to source code. Example: \'{"\/src\/Video.tsx":"import {AbsoluteFill} from \"remotion\";\nexport default function Video(){return <AbsoluteFill\/>;}"}\'. For edits, only include changed files — unchanged files are kept from the previous call.'
  ),
  entryFile: z.string().optional().describe('Entry file path (default: "/src/Video.tsx"). Must match a key in files.'),
  title: z.string().optional().describe("Title shown in the video player"),
  styleId: z.string().min(1).max(100).optional().describe("Optional Lemo-Opuscar style slug/name. Call get_film_style first; the supplied Remotion code must implement the selected guide."),
  durationInFrames: z.number().optional().describe("Total duration in frames (default: 150)"),
  fps: z.number().optional().describe("Frames per second (default: 30)"),
  width: z.number().optional().describe("Width in pixels (default: 1920)"),
  height: z.number().optional().describe("Height in pixels (default: 1080)"),
});

const createVideoOutputSchema = z.object({
  videoProject: z.string().describe("Serialized compiled Remotion project consumed by the player view"),
});

export const createVideo = server.tool(
  {
    name: "create_video",
    description:
      "Create or update a video. The `files` param is a JSON string (not an object) mapping file paths to source code. " +
      'Pass it as: files: JSON.stringify({"/src/Video.tsx": "...your code..."}). ' +
      "Optional styleId selects and validates one of the 99 bundled Lemo-Opuscar guides; call get_film_style first and author the supplied code to match it. For edits, only include changed files — previous files are preserved automatically.",
    inputSchema: createVideoSchema,
    outputSchema: createVideoOutputSchema,
    view: {
      name: "remotion-player",
      description: "Interactive Remotion video player",
      prefersBorder: false,
      csp: {
        resourceDomains: ["https://images.unsplash.com", "https://picsum.photos", "https://fonts.googleapis.com", "https://fonts.gstatic.com"],
      },
    },
  },
  async (rawParams: z.infer<typeof createVideoSchema>, ctx) => {
    const caller = ctx.client.user();
    const sessionId =
      caller?.conversationId ??
      caller?.subject ??
      ctx.request?.header("mcp-session-id");
    if (!sessionId) {
      return failProject("This MCP client did not provide a stable session identity. Reconnect using a client that supports MCP session IDs so projects cannot be shared between unrelated callers.");
    }

    const selectedStyle = rawParams.styleId ? getLemoOpuscarStyle(rawParams.styleId) : null;
    if (rawParams.styleId && !selectedStyle) {
      return failProject(`Unknown Lemo-Opuscar style "${rawParams.styleId}". Call list_film_styles to browse the 99-style catalog.`);
    }

    // Parse files from JSON string
    let files: Record<string, string>;
    try {
      const parsed = JSON.parse(rawParams.files);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return failProject('files must be a JSON object like {"\/src\/Video.tsx": "...code..."}');
      }
      files = parsed as Record<string, string>;
    } catch {
      return failProject('files must be a valid JSON string, e.g. \'{"\/src\/Video.tsx":"...code..."}\'');
    }

    if (Object.keys(files).length === 0) {
      return failProject('files must contain at least one file entry.');
    }
    if (Object.keys(files).length > 250) {
      return failProject("The project exceeds the 250-file limit.");
    }
    const incomingBytes = Object.values(files).reduce((sum, source) => sum + (typeof source === "string" ? Buffer.byteLength(source, "utf8") : 0), 0);
    if (incomingBytes > 25 * 1024 * 1024) {
      return failProject("The project exceeds the 25 MB source limit.");
    }

    // Merge with previous session state (if any)
    const previous = getSessionProject(sessionId);
    const mergedFiles = previous
      ? { ...previous.files, ...files }
      : files;
    const mergedEntries = Object.entries(mergedFiles);
    if (mergedEntries.length > 250) {
      return failProject("The merged project exceeds the 250-file limit.");
    }
    const mergedBytes = mergedEntries.reduce((sum, [, source]) => sum + Buffer.byteLength(source, "utf8"), 0);
    if (mergedBytes > 25 * 1024 * 1024) {
      return failProject("The merged project exceeds the 25 MB source limit.");
    }

    const project = {
      title: rawParams.title ?? previous?.title,
      compositionId: previous?.compositionId,
      width: rawParams.width ?? previous?.width,
      height: rawParams.height ?? previous?.height,
      fps: rawParams.fps ?? previous?.fps,
      durationInFrames: rawParams.durationInFrames ?? previous?.durationInFrames,
      entryFile: rawParams.entryFile ?? previous?.entryFile,
      files: mergedFiles,
      defaultProps: previous?.defaultProps,
      inputProps: previous?.inputProps,
    };

    const parseResult = projectVideoSchema.safeParse(project);
    if (!parseResult.success) {
      return failProject(`Invalid input: ${formatZodIssues(parseResult.error)}`);
    }

    const statusLines: string[] = [];
    if (previous) {
      statusLines.push("Merged with previous project.");
    }
    if (selectedStyle) {
      statusLines.push(`Selected Lemo-Opuscar style: ${selectedStyle.name} (${selectedStyle.category}, ID: ${selectedStyle.id}).`);
      statusLines.push("Style guide: CC BY-NC 4.0. Credit Lemo-Opuscar by Lemomo (LemoLab); identify modifications. The renderer validates code, not visual fidelity to the guide.");
    }

    return compileAndRespondWithProject(parseResult.data, sessionId, statusLines, "create_video");
  }
);


// --- Python engine worker: ManimCE and librosa ---
function getEngineWorkerConfig() {
  const baseUrl = process.env.PYTHON_WORKER_URL?.replace(/\/+$/, "");
  const token = process.env.PYTHON_WORKER_TOKEN;
  if (!baseUrl || !token) throw new Error("Python worker is not configured. Set PYTHON_WORKER_URL and PYTHON_WORKER_TOKEN.");
  return { baseUrl, token };
}
async function callEngineWorker(path: string, init: RequestInit = {}, timeoutMs = 30000) {
  const { baseUrl, token } = getEngineWorkerConfig();
  const response = await fetch(`${baseUrl}${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(timeoutMs) });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof payload.detail === "string" ? payload.detail : `Python worker returned HTTP ${response.status}`);
  return payload as Record<string, any>;
}
function engineDownloadSignature(jobId: string, expires: number, secret: string, index = 0) {
  return createHmac("sha256", secret).update(`${jobId}.${expires}.${index}`).digest("hex");
}
const submitEngineJobSchema = z.object({
  engine: z.enum(["manim", "librosa"]),
  sceneType: z.enum(["title_card", "equation", "equation_steps", "number_line", "function_plot", "vector_field", "geometry"]).optional(),
  title: z.string().max(120).optional(),
  text: z.string().max(240).optional(),
  equation: z.string().max(400).optional(),
  steps: z.array(z.string().max(400)).max(12).optional(),
  numberValue: z.number().min(-5).max(5).optional(),
  expression: z.string().max(160).optional(),
  xRange: z.tuple([z.number(), z.number()]).optional(),
  field: z.enum(["inward", "outward", "rotation"]).optional(),
  source: z.string().max(200_000).optional().describe("Optional complete Manim scene source; runs only inside the worker's Linux sandbox."),
  scenes: z.array(z.string().regex(/^[A-Za-z_]\w{0,80}$/)).max(20).optional(),
  combine: z.boolean().optional(),
  render: z.object({
    width: z.number().int().min(128).max(3840).multipleOf(2).optional(),
    height: z.number().int().min(128).max(2160).multipleOf(2).optional(),
    fps: z.number().int().min(5).max(60).optional(),
    format: z.enum(["mp4", "webm", "mov", "gif"]).optional(),
    transparent: z.boolean().optional(),
    timeout: z.number().int().min(10).max(900).optional(),
  }).optional(),
  audioBase64: z.string().max(28 * 1024 * 1024).optional(),
  audioFormat: z.enum(["wav", "mp3", "flac", "ogg", "m4a"]).optional(),
  operation: z.enum(["analyze", "process"]).optional(),
  features: z.array(z.enum(["rms", "silence", "spectral", "spectrogram", "mfcc", "chroma", "segments"])).max(7).optional(),
  maxSeconds: z.number().int().min(1).max(600).optional(),
  process: z.object({
    time_stretch: z.number().min(0.5).max(2).optional(),
    pitch_steps: z.number().min(-12).max(12).optional(),
    trim_silence_db: z.number().min(10).max(80).nullable().optional(),
    normalize: z.boolean().optional(),
  }).optional(),
});
export const submitEngineJob = server.tool({
  name: "submit_engine_job",
  description: "Submit a sandboxed ManimCE render or librosa audio-analysis/processing job. Manim supports all worker templates, optional sandboxed source, multiple scenes, and render settings. Librosa supports analysis features and processing. Audio must be supplied as base64; remote URLs and shell commands are not accepted.",
  inputSchema: submitEngineJobSchema,
}, async (params) => {
  try {
    const body: Record<string, unknown> = { engine: params.engine };
    if (params.engine === "manim") {
      Object.assign(body, {
        scene_type: params.sceneType ?? "title_card",
        title: params.title ?? "Mathematical idea",
        text: params.text ?? "",
        equation: params.equation ?? "",
        number_value: params.numberValue ?? 1,
        ...(params.steps ? { steps: params.steps } : {}),
        ...(params.expression ? { expression: params.expression } : {}),
        ...(params.xRange ? { x_range: params.xRange } : {}),
        ...(params.field ? { field: params.field } : {}),
        ...(params.source !== undefined ? { source: params.source } : {}),
        ...(params.scenes ? { scenes: params.scenes } : {}),
        ...(params.combine !== undefined ? { combine: params.combine } : {}),
        ...(params.render ? { render: params.render } : {}),
      });
    } else {
      if (!params.audioBase64 || !params.audioFormat) return { isError: true, content: [{ type: "text" as const, text: "For librosa, provide audioBase64 and audioFormat. Maximum decoded audio size is 20 MB." }] };
      Object.assign(body, {
        audio_base64: params.audioBase64,
        audio_format: params.audioFormat,
        operation: params.operation ?? "analyze",
        features: params.features ?? ["rms", "silence", "segments"],
        max_seconds: params.maxSeconds ?? 240,
        process: params.process ?? {},
      });
    }
    const job = await callEngineWorker("/v1/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, 55000);
    return { content: [{ type: "text" as const, text: JSON.stringify({ jobId: job.job_id, engine: job.engine, status: job.status, ...(job.status === "completed" && job.output_kind === "json" && job.result ? { result: job.result } : {}), statusTool: "get_engine_job_status", outputTool: "get_engine_job_output" }, null, 2) }] };
  } catch (error) { return { isError: true, content: [{ type: "text" as const, text: `Could not submit Python engine job: ${(error as Error).message}` }] }; }
});
const engineJobIdSchema = z.object({ jobId: z.string().uuid() });
export const getEngineJobStatus = server.tool({
  name: "get_engine_job_status",
  description: "Get status/progress for a Manim or librosa worker job. Completed librosa jobs include beat/onset analysis JSON.",
  inputSchema: engineJobIdSchema,
}, async ({ jobId }) => {
  try { const job = await callEngineWorker(`/v1/jobs/${jobId}`); return { content: [{ type: "text" as const, text: JSON.stringify(job, null, 2) }] }; }
  catch (error) { return { isError: true, content: [{ type: "text" as const, text: `Could not read engine job: ${(error as Error).message}` }] }; }
});
export const getEngineCapabilities = server.tool({
  name: "get_engine_capabilities",
  description: "Check whether the configured Python worker is reachable, sandboxing is available, and ManimCE/librosa dependencies are installed.",
}, async () => {
  try {
    const capabilities = await callEngineWorker("/v1/capabilities");
    return { content: [{ type: "text" as const, text: JSON.stringify(capabilities, null, 2) }] };
  } catch (error) {
    return { isError: true, content: [{ type: "text" as const, text: `Could not read engine capabilities: ${(error as Error).message}` }] };
  }
});
export const cancelEngineJob = server.tool({
  name: "cancel_engine_job",
  description: "Cancel a queued or running Manim/librosa worker job. The worker terminates the sandboxed process group.",
  inputSchema: engineJobIdSchema,
}, async ({ jobId }) => {
  try {
    const job = await callEngineWorker(`/v1/jobs/${jobId}/cancel`, { method: "POST" });
    return { content: [{ type: "text" as const, text: JSON.stringify(job, null, 2) }] };
  } catch (error) {
    return { isError: true, content: [{ type: "text" as const, text: `Could not cancel engine job: ${(error as Error).message}` }] };
  }
});
export const getEngineJobOutput = server.tool({
  name: "get_engine_job_output",
  description: "Retrieve completed librosa analysis JSON or a 15-minute signed download URL for a rendered Manim output. Set index for multi-scene jobs and PUBLIC_MCP_BASE_URL for an absolute URL.",
  inputSchema: engineJobIdSchema.extend({ index: z.number().int().min(0).max(100).optional().default(0) }),
}, async ({ jobId, index }) => {
  try {
    const job = await callEngineWorker(`/v1/jobs/${jobId}`);
    if (job.status !== "completed") return { isError: true, content: [{ type: "text" as const, text: `Job is ${job.status}; call get_engine_job_status again after it completes.` }] };
    if (job.output_kind === "json") return { content: [{ type: "text" as const, text: JSON.stringify(job.result, null, 2) }] };
    const secret = process.env.ENGINE_DOWNLOAD_SECRET?.trim() || process.env.PYTHON_WORKER_TOKEN?.trim();
    if (!secret) throw new Error("Set ENGINE_DOWNLOAD_SECRET to sign secure MP4 download links.");
    const expires = Math.floor(Date.now() / 1000) + 900;
    const signature = engineDownloadSignature(jobId, expires, secret, index);
    const base = getPublicBaseUrl();
    const path = `/engine-jobs/${jobId}/output?index=${index}&expires=${expires}&signature=${signature}`;
    return { content: [{ type: "text" as const, text: JSON.stringify({ jobId, fileName: job.files?.[index]?.name ?? job.file_name ?? "manim-render.mp4", outputIndex: index, downloadUrl: base ? `${base}${path}` : path, expiresInSeconds: 900 }, null, 2) }] };
  } catch (error) { return { isError: true, content: [{ type: "text" as const, text: `Could not retrieve engine output: ${(error as Error).message}` }] }; }
});
const STRICT_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
server.get("/engine-jobs/:jobId/output", async (c) => {
  const jobId = c.req.param("jobId");
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "no-referrer");
  if (!STRICT_UUID_RE.test(jobId)) return c.text("Invalid job ID.", 400);
  const expires = Number(c.req.query("expires"));
  const index = Number(c.req.query("index") ?? "0");
  const signature = c.req.query("signature") ?? "";
  const secret = process.env.ENGINE_DOWNLOAD_SECRET?.trim() || process.env.PYTHON_WORKER_TOKEN?.trim() || "";
  const now = Math.floor(Date.now() / 1000);
  if (!secret || !Number.isSafeInteger(expires) || expires < now || expires > now + 901 || !Number.isSafeInteger(index) || index < 0 || index > 100 || !/^[a-f0-9]{64}$/i.test(signature)) return c.text("Download link is invalid or expired.", 403);
  const expected = engineDownloadSignature(jobId, expires, secret, index);
  if (!timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"))) return c.text("Download link is invalid or expired.", 403);
  try {
    const { baseUrl, token } = getEngineWorkerConfig();
    const upstream = await fetch(`${baseUrl}/v1/jobs/${jobId}/output?index=${index}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(60000) });
    if (!upstream.ok || !upstream.body) return c.text("Engine output is unavailable or expired.", upstream.status === 404 ? 404 : 502);
    const rawDisp = upstream.headers.get("content-disposition")?.replace(/[\r\n]/g, "") ?? `attachment; filename="manim-${jobId}.mp4"`;
    const inline = c.req.query("inline") === "1" || c.req.query("preview") === "1";
    const disp = inline ? rawDisp.replace(/^attachment;/i, "inline;") : rawDisp;
    c.header("Content-Type", upstream.headers.get("content-type") ?? "video/mp4");
    c.header("Content-Disposition", disp);
    c.header("Cache-Control", "private, no-store");
    return c.body(upstream.body);
  } catch (error) { return c.text(`Could not proxy engine output: ${(error as Error).message}`, 502); }
});

// --- InstaBox cloud VM control tools ---
const instaboxWakeSchema = z.object({
  machineId: z.string().optional().describe("Optional InstaBox machine ID (m_...) or name override. Defaults to INSTABOX_MACHINE_ID."),
  waitSeconds: z.number().int().min(10).max(600).optional().default(120).describe("How long to wait for the machine to reach running state."),
});
export const instaboxWake = server.tool({
  name: "instabox_wake",
  description: "Check an InstaBox VM without waking first, then call the exact lifecycle endpoint (/wake for auto-pause, /resume for manual/max-run pause, /start for stopped) and wait until running. Returns retryable cooldown info cleanly when in free-plan cooldown.",
  inputSchema: instaboxWakeSchema,
}, async ({ machineId, waitSeconds }) => {
  try {
    const result = await ensureInstaboxAwake({ machineId, waitSeconds });
    return {
      isError: !result.awake && result.action !== "cooldown",
      content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
    };
  } catch (error) {
    return { isError: true, content: [{ type: "text" as const, text: `Could not wake InstaBox VM: ${(error as Error).message}` }] };
  }
});

const instaboxExecSchema = z.object({
  cmd: z.string().min(1).max(20_000).describe("Shell command to execute inside the InstaBox VM."),
  cwd: z.string().optional().describe("Optional working directory inside the VM."),
  timeoutSeconds: z.number().int().min(1).max(600).optional().default(120).describe("Command timeout in seconds (1-600)."),
  machineId: z.string().optional().describe("Optional InstaBox machine ID (m_...) or name override. Defaults to INSTABOX_MACHINE_ID."),
});
export const instaboxExec = server.tool({
  name: "instabox_exec",
  description: "Disabled unless INSTABOX_ENABLE_EXEC=true is set on the server. Execute a command on the configured InstaBox VM. Automatically wakes/resumes/starts the VM first and holds an activity lease for the duration of the command.",
  inputSchema: instaboxExecSchema,
}, async ({ cmd, cwd, timeoutSeconds, machineId }) => {
  // This server has no sign-in, so arbitrary shell execution stays off unless explicitly opted in.
  if (process.env.INSTABOX_ENABLE_EXEC !== "true") {
    return {
      isError: true,
      content: [
        {
          type: "text" as const,
          text: "instabox_exec is disabled. Set INSTABOX_ENABLE_EXEC=true only on a server that untrusted callers cannot reach.",
        },
      ],
    };
  }
  try {
    const result = await execInstabox(cmd, {
      machineId,
      cwd,
      timeoutSeconds,
      leaseTaskId: `exec-${randomUUID()}`,
    });
    return { content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }] };
  } catch (error) {
    return { isError: true, content: [{ type: "text" as const, text: `Could not execute InstaBox command: ${(error as Error).message}` }] };
  }
});

// --- Video rendering and export tools ---
const renderVideoSchema = z.object({
  mode: z.enum(["local", "lambda", "instabox"]).default("local").describe("Render locally on this MCP server, via AWS Remotion Lambda, or on the configured auto-waking InstaBox VM."),
  fileName: z.string().optional().describe("Optional MP4 filename for the exported video."),
});
export const renderVideo = server.tool({
  name: "render_video",
  description: "Render the current session's Remotion project to an MP4. Choose instabox (auto-waking persistent cloud VM), lambda (AWS Remotion Lambda), or local rendering. Returns a job ID; call get_render_status to track progress and obtain the download URL.",
  inputSchema: renderVideoSchema,
}, async (params, ctx) => {
  const caller = ctx.client.user();
  const sessionId = caller?.conversationId ?? caller?.subject ?? ctx.request?.header("mcp-session-id");
  if (!sessionId) return { isError: true, content: [{ type: "text" as const, text: "This MCP client did not provide a stable session identity. Reconnect using MCP session IDs before rendering." }] };
  const project = getSessionProject(sessionId);
  if (!project) return { isError: true, content: [{ type: "text" as const, text: "No video project exists in this session. Call create_video first." }] };
  try {
    if (params.mode === "instabox") {
      const job = await startInstaboxRender(project, params.fileName);
      return { content: [{ type: "text" as const, text: `Render job created.\nJob ID: ${job.id}\nMode: ${job.mode}\nMachine ID: ${job.machineId}\nStatus: ${job.status}\nCall get_render_status with jobId "${job.id}" to track progress and retrieve the signed MP4 download link (auto-wakes if the VM sleeps).` }] };
    }
    const job = await startRender(project, params.mode, params.fileName);
    return { content: [{ type: "text" as const, text: `Render job created.\nJob ID: ${job.id}\nMode: ${job.mode}\nStatus: ${job.status}\nCall get_render_status with jobId "${job.id}" to track progress and retrieve the MP4 download link.` }] };
  } catch (error) { return { isError: true, content: [{ type: "text" as const, text: `Could not start render: ${(error as Error).message}` }] }; }
});
const renderStatusSchema = z.object({
  jobId: z.string().regex(/^(instabox-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i).describe("The job ID returned by render_video (plain UUID or instabox-<uuid>)."),
});
function verifyInstaboxSignature(
  jobId: string,
  expiresRaw: string | undefined,
  signature: string,
): { ok: true; expires: number; signature: string } | { ok: false; status: 403; message: string } {
  const expires = Number(expiresRaw);
  const secret = process.env.ENGINE_DOWNLOAD_SECRET?.trim() || process.env.PYTHON_WORKER_TOKEN?.trim() || "";
  const now = Math.floor(Date.now() / 1000);
  if (
    !secret ||
    !Number.isSafeInteger(expires) ||
    expires < now ||
    expires > now + 901 ||
    !/^[a-f0-9]{64}$/i.test(signature)
  ) {
    return { ok: false, status: 403, message: "Preview or download link is invalid or expired." };
  }
  const expected = engineDownloadSignature(jobId, expires, secret, 0);
  if (!timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"))) {
    return { ok: false, status: 403, message: "Preview or download link is invalid or expired." };
  }
  return { ok: true, expires, signature };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildRenderPreviewHtml(opts: {
  title: string;
  jobId: string;
  streamUrl: string;
  downloadUrl: string;
  expiresAtUnix?: number;
}): string {
  const title = escapeHtml(opts.title);
  const jobId = escapeHtml(opts.jobId);
  const streamUrl = escapeHtml(opts.streamUrl);
  const downloadUrl = escapeHtml(opts.downloadUrl);
  const expiryNote = opts.expiresAtUnix
    ? `Signed link expires at ${escapeHtml(new Date(opts.expiresAtUnix * 1000).toISOString().replace("T", " ").slice(0, 19))} UTC. Call <code>get_render_status</code> to generate a fresh link.`
    : "Local/Lambda renders stay available until the server restarts or expires after 24 hours.";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="referrer" content="no-referrer" />
  <link rel="icon" href="/dev-signal-logo.jpg" type="image/jpeg" />
  <title>Preview: ${title} — Dev Signal (@DevSignal_yt)</title>
  <style>
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #070d19; color: #f8fafc; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .card { width: 100%; max-width: 960px; background: #0f172a; border: 1px solid rgba(56,189,248,.32); border-radius: 20px; padding: 24px; box-shadow: 0 28px 80px rgba(0,0,0,.55); }
    .header { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 18px; }
    .brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .brand img { width: 44px; height: 44px; border-radius: 50%; object-fit: cover; border: 2px solid #38bdf8; flex-shrink: 0; }
    h1 { margin: 0; font-size: 18px; line-height: 1.3; word-break: break-word; }
    .meta { color: #38bdf8; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; margin-top: 2px; word-break: break-all; }
    .actions { display: flex; gap: 10px; flex-wrap: wrap; }
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 10px 16px; border-radius: 10px; font-size: 13px; font-weight: 700; text-decoration: none; border: 1px solid #334155; background: #1e293b; color: #f8fafc; transition: opacity .15s ease; }
    .btn:hover { opacity: .9; }
    .btn.primary { background: #38bdf8; color: #0b1120; border-color: transparent; }
    .stage { background: #020617; border: 1px solid #1e293b; border-radius: 14px; overflow: hidden; display: flex; align-items: center; justify-content: center; min-height: 280px; position: relative; }
    video { display: block; width: 100%; max-height: 75vh; background: #020617; }
    .status { margin-top: 12px; padding: 10px 14px; border-radius: 10px; background: #111827; border: 1px solid #1e293b; font-size: 12px; color: #94a3b8; line-height: 1.5; }
    .status.error { border-color: rgba(248,113,113,.45); color: #fecaca; background: rgba(127,29,29,.25); }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: #e2e8f0; }
  </style>
</head>
<body>
  <main class="card">
    <div class="header">
      <div class="brand">
        <img src="/dev-signal-logo.jpg" alt="Dev Signal logo" />
        <div>
          <h1>${title}</h1>
          <div class="meta">@DevSignal_yt &middot; ${jobId}</div>
        </div>
      </div>
      <div class="actions">
        <a class="btn primary" href="${downloadUrl}" download>Download MP4</a>
        <a class="btn" href="${streamUrl}" target="_blank" rel="noopener">Open Raw Stream</a>
      </div>
    </div>
    <div class="stage">
      <video id="player" controls playsinline preload="metadata" src="${streamUrl}"></video>
    </div>
    <div id="status" class="status">${expiryNote} First playback may take a few seconds if the InstaBox render VM is waking up.</div>
  </main>
  <script>
    (function () {
      var video = document.getElementById("player");
      var status = document.getElementById("status");
      if (!video || !status) return;
      video.addEventListener("error", function () {
        status.className = "status error";
        status.textContent = "Could not play this MP4 stream. The signed link may have expired or the InstaBox VM may be waking up or in cooldown — call get_render_status for a fresh link.";
      });
    })();
  </script>
</body>
</html>`;
}

export const getRenderStatusTool = server.tool({
  name: "get_render_status",
  description: "Check an MP4 render job's status and progress. Automatically wakes a sleeping InstaBox VM when polling instabox-<uuid> jobs and returns signed 15-minute Preview MP4 and Download MP4 URLs when complete.",
  inputSchema: renderStatusSchema,
}, async ({ jobId }) => {
  if (isInstaboxJobId(jobId)) {
    try {
      const job = await getInstaboxRenderStatus(jobId);
      if (!job) return { isError: true, content: [{ type: "text" as const, text: "InstaBox render job not found on the configured VM." }] };
      const lines = [`Job ID: ${job.id}`, `Mode: ${job.mode}`, `Status: ${job.status}`, `Progress: ${job.progress}%`];
      if (job.retryable) lines.push("Retryable: true");
      if (job.wakeAction) lines.push(`Wake Action: ${job.wakeAction}`);
      if (job.cooldownUntil) lines.push(`Cooldown Until: ${job.cooldownUntil}`);
      if (typeof job.retryAfterSeconds === "number") lines.push(`Retry After Seconds: ${job.retryAfterSeconds}`);
      if (job.error) lines.push(`Error: ${job.error}`);
      if (job.logTail) lines.push(`Log Tail:\n${job.logTail}`);
      if (job.status === "completed") {
        const secret = process.env.ENGINE_DOWNLOAD_SECRET?.trim() || process.env.PYTHON_WORKER_TOKEN?.trim() || "";
        if (!secret) {
          lines.push("Preview MP4: unavailable — set ENGINE_DOWNLOAD_SECRET to sign secure preview links.");
          lines.push("Download MP4: unavailable — set ENGINE_DOWNLOAD_SECRET to sign secure download links.");
        } else {
          const expires = Math.floor(Date.now() / 1000) + 900;
          const signature = engineDownloadSignature(job.id, expires, secret, 0);
          const base = getPublicBaseUrl();
          const query = `expires=${expires}&signature=${signature}`;
          const previewPath = `/renders/${job.id}/preview?${query}`;
          const downloadPath = `/renders/${job.id}?${query}`;
          lines.push(`Preview MP4 (expires in 15 min): ${base ? `${base}${previewPath}` : previewPath}`);
          lines.push(`Download MP4 (expires in 15 min): ${base ? `${base}${downloadPath}` : downloadPath}`);
        }
      } else if (job.status !== "failed") {
        lines.push("Call get_render_status again to refresh progress.");
      }
      return { content: [{ type: "text" as const, text: lines.join("\n") }] };
    } catch (error) {
      return { isError: true, content: [{ type: "text" as const, text: `Could not read InstaBox render status: ${(error as Error).message}` }] };
    }
  }
  const job = await getRenderStatus(jobId);
  if (!job) return { isError: true, content: [{ type: "text" as const, text: "Render job not found. Jobs are stored in memory and are lost when the MCP server restarts." }] };
  const lines = [`Job ID: ${job.id}`, `Mode: ${job.mode}`, `Status: ${job.status}`, `Progress: ${job.progress}%`];
  if (job.error) lines.push(`Error: ${job.error}`);
  if (job.status === "completed") {
    const downloadUrl = renderDownloadUrl(job.id);
    lines.push(`Preview MP4: ${downloadUrl}/preview`);
    lines.push(`Download MP4: ${downloadUrl}`);
  } else if (job.status !== "failed") {
    lines.push("Call get_render_status again to refresh progress.");
  }
  return { content: [{ type: "text" as const, text: lines.join("\n") }] };
});

server.get("/renders/:jobId/preview", async (c) => {
  const jobId = c.req.param("jobId");
  const encodedJobId = encodeURIComponent(jobId);
  c.header("Cache-Control", "private, no-store");
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "no-referrer");

  if (isInstaboxJobId(jobId)) {
    const auth = verifyInstaboxSignature(jobId, c.req.query("expires"), c.req.query("signature") ?? "");
    if (!auth.ok) return c.text(auth.message, auth.status);
    const query = `expires=${auth.expires}&signature=${auth.signature}`;
    return c.html(
      buildRenderPreviewHtml({
        title: `Rendered Video (${jobId.slice(9, 17)})`,
        jobId,
        streamUrl: `/renders/${encodedJobId}?inline=1&${query}`,
        downloadUrl: `/renders/${encodedJobId}?${query}`,
        expiresAtUnix: auth.expires,
      }),
    );
  }

  const job = await getRenderStatus(jobId);
  if (!job || job.status !== "completed") {
    return c.text("Render not found, not completed, or expired.", 404);
  }
  return c.html(
    buildRenderPreviewHtml({
      title: job.fileName,
      jobId: job.id,
      streamUrl: `/renders/${encodedJobId}?inline=1`,
      downloadUrl: `/renders/${encodedJobId}`,
    }),
  );
});

server.get("/renders/:jobId", async (c) => {
  const jobId = c.req.param("jobId");
  const inline = c.req.query("inline") === "1" || c.req.query("preview") === "1";
  const disposition = inline ? "inline" : "attachment";
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "no-referrer");

  if (isInstaboxJobId(jobId)) {
    const auth = verifyInstaboxSignature(jobId, c.req.query("expires"), c.req.query("signature") ?? "");
    if (!auth.ok) return c.text(auth.message, auth.status);
    try {
      const range = c.req.header("range");
      const result = await fetchInstaboxRenderDownload(jobId, undefined, range);
      if (!result || !result.response.body) return c.text("Render not found, not completed, or expired.", 404);
      const safeName = result.fileName.replace(/["\r\n]/g, "");
      c.header("Content-Type", "video/mp4");
      c.header("Content-Disposition", `${disposition}; filename="${safeName}"`);
      c.header("Cache-Control", "private, no-store");
      for (const header of ["content-length", "accept-ranges", "content-range"]) {
        const value = result.response.headers.get(header);
        if (value) c.header(header, value);
      }
      return c.body(result.response.body, result.response.status === 206 ? 206 : 200);
    } catch (error) {
      return c.text(`Could not proxy InstaBox render: ${(error as Error).message}`, 502);
    }
  }
  const download = await getRenderDownload(jobId);
  if (!download) return c.text("Render not found, not completed, or expired.", 404);
  const safeName = download.fileName.replace(/["\r\n]/g, "");
  c.header("Content-Type", "video/mp4");
  c.header("Content-Disposition", `${disposition}; filename="${safeName}"`);
  c.header("Cache-Control", "private, no-store");
  return c.body(download.stream);
});

server.get("/.well-known/openai-apps-challenge", (c) => {
  return c.text("gP0NHv0ywqzsT3-iJ5is_xR6HysaW9Gbls7TeneGl8M");
});

export default server;
