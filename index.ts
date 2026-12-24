import { MCPServer } from "mcp-use";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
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

// --- Rule tools ---

export const readMe = server.tool(
  { name: "read_me", description: "IMPORTANT: Call this FIRST. Returns the guide overview and lists all available rule tools." },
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
      "For edits, only include changed files — previous files are preserved automatically.",
    inputSchema: createVideoSchema,
    outputSchema: createVideoOutputSchema,
    view: {
      name: "remotion-player",
      description: "Interactive Remotion video player",
      prefersBorder: false,
      csp: {
        resourceDomains: ["https://images.unsplash.com", "https://picsum.photos"],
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
async function callEngineWorker(path: string, init: RequestInit = {}) {
  const { baseUrl, token } = getEngineWorkerConfig();
  const response = await fetch(`${baseUrl}${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(30000) });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof payload.detail === "string" ? payload.detail : `Python worker returned HTTP ${response.status}`);
  return payload as Record<string, any>;
}
function engineDownloadSignature(jobId: string, expires: number, secret: string) {
  return createHmac("sha256", secret).update(`${jobId}.${expires}`).digest("hex");
}
const submitEngineJobSchema = z.object({
  engine: z.enum(["manim", "librosa"]),
  sceneType: z.enum(["title_card", "equation", "number_line"]).optional(),
  title: z.string().max(120).optional(),
  text: z.string().max(240).optional(),
  equation: z.string().max(160).optional(),
  numberValue: z.number().min(-5).max(5).optional(),
  audioBase64: z.string().max(28 * 1024 * 1024).optional(),
  audioFormat: z.enum(["wav", "mp3", "flac", "ogg", "m4a"]).optional(),
});
export const submitEngineJob = server.tool({
  name: "submit_engine_job",
  description: "Submit a constrained Python job. Use engine=manim with sceneType title_card, equation, or number_line; or engine=librosa with base64 audio and audioFormat. Arbitrary Python/shell code and remote URLs are not accepted.",
  inputSchema: submitEngineJobSchema,
}, async (params) => {
  try {
    const body: Record<string, unknown> = { engine: params.engine };
    if (params.engine === "manim") Object.assign(body, { scene_type: params.sceneType ?? "title_card", title: params.title ?? "Mathematical idea", text: params.text ?? "", equation: params.equation ?? "", number_value: params.numberValue ?? 1 });
    else {
      if (!params.audioBase64 || !params.audioFormat) return { isError: true, content: [{ type: "text" as const, text: "For librosa, provide audioBase64 and audioFormat. Maximum decoded audio size is 20 MB." }] };
      Object.assign(body, { audio_base64: params.audioBase64, audio_format: params.audioFormat });
    }
    const job = await callEngineWorker("/v1/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { content: [{ type: "text" as const, text: JSON.stringify({ jobId: job.job_id, engine: job.engine, status: job.status, statusTool: "get_engine_job_status", outputTool: "get_engine_job_output" }, null, 2) }] };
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
export const getEngineJobOutput = server.tool({
  name: "get_engine_job_output",
  description: "Retrieve completed librosa analysis JSON or a 15-minute signed download URL for a rendered Manim MP4. Set PUBLIC_MCP_BASE_URL for an absolute URL.",
  inputSchema: engineJobIdSchema,
}, async ({ jobId }) => {
  try {
    const job = await callEngineWorker(`/v1/jobs/${jobId}`);
    if (job.status !== "completed") return { isError: true, content: [{ type: "text" as const, text: `Job is ${job.status}; call get_engine_job_status again after it completes.` }] };
    if (job.output_kind === "json") return { content: [{ type: "text" as const, text: JSON.stringify(job.result, null, 2) }] };
    const secret = process.env.ENGINE_DOWNLOAD_SECRET ?? process.env.PYTHON_WORKER_TOKEN;
    if (!secret) throw new Error("Set ENGINE_DOWNLOAD_SECRET to sign secure MP4 download links.");
    const expires = Math.floor(Date.now() / 1000) + 900;
    const signature = engineDownloadSignature(jobId, expires, secret);
    const base = process.env.PUBLIC_MCP_BASE_URL?.replace(/\/+$/, "");
    const path = `/engine-jobs/${jobId}/output?expires=${expires}&signature=${signature}`;
    return { content: [{ type: "text" as const, text: JSON.stringify({ jobId, fileName: job.file_name ?? "manim-render.mp4", downloadUrl: base ? `${base}${path}` : path, expiresInSeconds: 900 }, null, 2) }] };
  } catch (error) { return { isError: true, content: [{ type: "text" as const, text: `Could not retrieve engine output: ${(error as Error).message}` }] }; }
});
server.get("/engine-jobs/:jobId/output", async (c) => {
  const jobId = c.req.param("jobId");
  if (!/^[0-9a-f-]{36}$/i.test(jobId)) return c.text("Invalid job ID.", 400);
  const expires = Number(c.req.query("expires"));
  const signature = c.req.query("signature") ?? "";
  const secret = process.env.ENGINE_DOWNLOAD_SECRET ?? process.env.PYTHON_WORKER_TOKEN ?? "";
  const now = Math.floor(Date.now() / 1000);
  if (!secret || !Number.isSafeInteger(expires) || expires < now || expires > now + 901 || !/^[a-f0-9]{64}$/i.test(signature)) return c.text("Download link is invalid or expired.", 403);
  const expected = engineDownloadSignature(jobId, expires, secret);
  if (!timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"))) return c.text("Download link is invalid or expired.", 403);
  try {
    const { baseUrl, token } = getEngineWorkerConfig();
    const upstream = await fetch(`${baseUrl}/v1/jobs/${jobId}/output`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(60000) });
    if (!upstream.ok || !upstream.body) return c.text("Engine output is unavailable or expired.", upstream.status === 404 ? 404 : 502);
    c.header("Content-Type", upstream.headers.get("content-type") ?? "video/mp4");
    c.header("Content-Disposition", upstream.headers.get("content-disposition") ?? `attachment; filename="manim-${jobId}.mp4"`);
    c.header("Cache-Control", "private, no-store");
    return c.body(upstream.body);
  } catch (error) { return c.text(`Could not proxy engine output: ${(error as Error).message}`, 502); }
});

// --- Video rendering and export tools ---
const renderVideoSchema = z.object({
  mode: z.enum(["local", "lambda"]).default("local").describe("Render locally on this MCP server or use AWS Remotion Lambda."),
  fileName: z.string().optional().describe("Optional MP4 filename for the exported video."),
});
export const renderVideo = server.tool({
  name: "render_video",
  description: "Render the current session's Remotion project to an MP4. Choose local rendering or AWS Remotion Lambda. Returns a job ID; call get_render_status to track progress and obtain the download URL.",
  inputSchema: renderVideoSchema,
}, async (params, ctx) => {
  const caller = ctx.client.user();
  const sessionId = caller?.conversationId ?? caller?.subject ?? ctx.request?.header("mcp-session-id");
  if (!sessionId) return { isError: true, content: [{ type: "text" as const, text: "This MCP client did not provide a stable session identity. Reconnect using MCP session IDs before rendering." }] };
  const project = getSessionProject(sessionId);
  if (!project) return { isError: true, content: [{ type: "text" as const, text: "No video project exists in this session. Call create_video first." }] };
  try {
    const job = await startRender(project, params.mode, params.fileName);
    return { content: [{ type: "text" as const, text: `Render job created.\nJob ID: ${job.id}\nMode: ${job.mode}\nStatus: ${job.status}\nCall get_render_status with jobId "${job.id}" to track progress and retrieve the MP4 download link.` }] };
  } catch (error) { return { isError: true, content: [{ type: "text" as const, text: `Could not start render: ${(error as Error).message}` }] }; }
});
const renderStatusSchema = z.object({ jobId: z.string().uuid().describe("The job ID returned by render_video.") });
export const getRenderStatusTool = server.tool({
  name: "get_render_status",
  description: "Check an MP4 render job's status and progress. When completed, returns a download URL.",
  inputSchema: renderStatusSchema,
}, async ({ jobId }) => {
  const job = await getRenderStatus(jobId);
  if (!job) return { isError: true, content: [{ type: "text" as const, text: "Render job not found. Jobs are stored in memory and are lost when the MCP server restarts." }] };
  const lines = [`Job ID: ${job.id}`, `Mode: ${job.mode}`, `Status: ${job.status}`, `Progress: ${job.progress}%`];
  if (job.error) lines.push(`Error: ${job.error}`);
  if (job.status === "completed") lines.push(`Download MP4: ${renderDownloadUrl(job.id)}`);
  else if (job.status !== "failed") lines.push("Call get_render_status again to refresh progress.");
  return { content: [{ type: "text" as const, text: lines.join("\n") }] };
});
server.get("/renders/:jobId", async (c) => {
  const download = await getRenderDownload(c.req.param("jobId"));
  if (!download) return c.text("Render not found, not completed, or expired.", 404);
  c.header("Content-Type", "video/mp4");
  c.header("Content-Disposition", `attachment; filename="${download.fileName.replace(/"/g, "")}"`);
  c.header("Cache-Control", "private, no-store");
  return c.body(download.stream);
});

server.get("/.well-known/openai-apps-challenge", (c) => {
  return c.text("gP0NHv0ywqzsT3-iJ5is_xR6HysaW9Gbls7TeneGl8M");
});

export default server;
