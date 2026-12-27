import { randomUUID } from "node:crypto";
import path from "node:path";
import type { SessionProjectState } from "./utils.js";

const DEFAULT_API_BASE = "https://api.instabox.sh";
const DEFAULT_RENDER_ROOT = "/data/home/remotion-mcp-render";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_ID_RE = /^(m_[a-z2-7]{26}|[A-Za-z0-9][A-Za-z0-9-]{0,62})$/;

export type InstaboxConfig = {
  apiKey: string;
  machineId: string;
  apiBaseUrl: string;
  renderRoot: string;
};

export type InstaboxWakeResult = {
  configured: boolean;
  machineId: string;
  state: string;
  awake: boolean;
  action: "already_running" | "wake" | "resume" | "start" | "waited" | "cooldown" | "error";
  autoSuspendedAt?: string | null;
  autoSuspendAfterSeconds?: number | null;
  cooldownUntil?: string | null;
  retryAfterSeconds?: number;
  latencyMs: number;
  error?: string;
};

export type InstaboxRenderStatus = {
  id: string;
  mode: "instabox";
  status: "queued" | "preparing" | "rendering" | "completed" | "failed";
  progress: number;
  fileName: string;
  error?: string;
  logTail?: string;
  retryable?: boolean;
  wakeAction?: InstaboxWakeResult["action"];
  cooldownUntil?: string | null;
  retryAfterSeconds?: number;
};

export function isInstaboxConfigured(): boolean {
  return Boolean(process.env.INSTABOX_API_KEY?.trim() && process.env.INSTABOX_MACHINE_ID?.trim());
}

export function getInstaboxConfig(machineOverride?: string): InstaboxConfig {
  const apiKey = process.env.INSTABOX_API_KEY?.trim() ?? "";
  const machineId = (machineOverride?.trim() || process.env.INSTABOX_MACHINE_ID?.trim() || "");
  if (!apiKey) {
    throw new Error("InstaBox is not configured. Set INSTABOX_API_KEY.");
  }
  if (!machineId) {
    throw new Error("InstaBox machine is not configured. Set INSTABOX_MACHINE_ID.");
  }
  if (!SAFE_ID_RE.test(machineId)) {
    throw new Error(`Invalid InstaBox machine ID or name: ${machineId}`);
  }
  const apiBaseUrl = (process.env.INSTABOX_API_BASE_URL?.trim() || DEFAULT_API_BASE).replace(/\/+$/, "");
  const renderRoot = (process.env.INSTABOX_RENDER_ROOT?.trim() || DEFAULT_RENDER_ROOT).replace(/\/+$/, "");
  return { apiKey, machineId, apiBaseUrl, renderRoot };
}

export function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

export function safeFileName(value?: string): string {
  const base = (value || "remotion-video.mp4").split(/[\\/]/).pop() || "remotion-video.mp4";
  const safe = base.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "").slice(0, 100) || "remotion-video";
  return safe.toLowerCase().endsWith(".mp4") ? safe : `${safe}.mp4`;
}

function normalizeProjectPath(filePath: string): string {
  const normalized = path.posix.normalize(`/${filePath.replace(/\\/g, "/").replace(/^\/+/, "")}`);
  if (normalized === "/" || normalized.startsWith("/../") || normalized.includes("/../")) {
    throw new Error(`Invalid project path: ${filePath}`);
  }
  return normalized;
}

async function instaboxFetch(
  cfg: InstaboxConfig,
  apiPath: string,
  init: RequestInit = {},
  timeoutMs = 30_000,
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${cfg.apiKey}`);
  return fetch(`${cfg.apiBaseUrl}${apiPath}`, {
    ...init,
    headers,
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function parseErrorBody(resp: Response): Promise<{ code?: string; message: string; operationId?: string; retryAfterSeconds?: number }> {
  const retryHeader = Number(resp.headers.get("retry-after"));
  const data = (await resp.json().catch(() => null)) as Record<string, any> | null;
  const err = data?.error;
  return {
    code: typeof err?.code === "string" ? err.code : undefined,
    message: typeof err?.message === "string" ? err.message : `InstaBox API returned HTTP ${resp.status}`,
    operationId: typeof err?.operationId === "string" ? err.operationId : undefined,
    retryAfterSeconds:
      typeof err?.retryAfterSeconds === "number"
        ? err.retryAfterSeconds
        : Number.isFinite(retryHeader) && retryHeader > 0
          ? retryHeader
          : undefined,
  };
}

export async function getInstaboxMachine(machineId?: string): Promise<Record<string, any>> {
  const cfg = getInstaboxConfig(machineId);
  const resp = await instaboxFetch(cfg, `/v1/machines/${encodeURIComponent(cfg.machineId)}`, { method: "GET" }, 20_000);
  if (!resp.ok) {
    const err = await parseErrorBody(resp);
    throw new Error(`${err.code ? `${err.code}: ` : ""}${err.message}`);
  }
  return (await resp.json()) as Record<string, any>;
}

async function waitForOperation(cfg: InstaboxConfig, operationId: string, deadlineMs: number): Promise<void> {
  while (Date.now() < deadlineMs) {
    const resp = await instaboxFetch(cfg, `/v1/operations/${encodeURIComponent(operationId)}`, { method: "GET" }, 20_000);
    if (!resp.ok) {
      const err = await parseErrorBody(resp);
      throw new Error(`Failed polling operation ${operationId}: ${err.message}`);
    }
    const op = (await resp.json()) as Record<string, any>;
    if (op.state === "succeeded") return;
    if (op.state === "failed" || op.state === "canceled" || op.state === "cancelled") {
      const msg = typeof op.error?.message === "string" ? op.error.message : `Operation ${operationId} ended with state ${op.state}`;
      throw new Error(msg);
    }
    await new Promise((r) => setTimeout(r, 2_000));
  }
  throw new Error(`Timed out waiting for InstaBox operation ${operationId}.`);
}

async function waitForRunning(cfg: InstaboxConfig, deadlineMs: number): Promise<Record<string, any>> {
  while (Date.now() < deadlineMs) {
    const machine = await getInstaboxMachine(cfg.machineId);
    if (machine.state === "running") return machine;
    if (machine.state === "error" || machine.state === "deleted" || machine.state === "deleting") {
      throw new Error(`InstaBox machine is in state "${machine.state}".`);
    }
    await new Promise((r) => setTimeout(r, 2_000));
  }
  throw new Error(`Timed out waiting for InstaBox machine "${cfg.machineId}" to reach running state.`);
}

/**
 * Checks machine state without waking first, then uses the exact right InstaBox
 * lifecycle endpoint: /wake (auto-paused), /resume (manually/max-run paused),
 * or /start (stopped). Also handles active operations and cooldowns cleanly.
 */
export async function ensureInstaboxAwake(options?: {
  machineId?: string;
  waitSeconds?: number;
}): Promise<InstaboxWakeResult> {
  const startedAt = Date.now();
  const cfg = getInstaboxConfig(options?.machineId);
  const maxWaitSeconds = process.env.VERCEL ? 45 : 600;
  const waitMs = Math.max(10, Math.min(maxWaitSeconds, options?.waitSeconds ?? (process.env.VERCEL ? 45 : 120))) * 1_000;
  const deadlineMs = startedAt + waitMs;

  let machine: Record<string, any>;
  try {
    machine = await getInstaboxMachine(cfg.machineId);
  } catch (error) {
    return {
      configured: true,
      machineId: cfg.machineId,
      state: "unknown",
      awake: false,
      action: "error",
      latencyMs: Date.now() - startedAt,
      error: (error as Error).message,
    };
  }

  const baseMeta = {
    configured: true,
    machineId: String(machine.id || cfg.machineId),
    autoSuspendedAt: (machine.autoSuspendedAt as string | null | undefined) ?? null,
    autoSuspendAfterSeconds:
      typeof machine.autoSuspendAfterSeconds === "number" ? machine.autoSuspendAfterSeconds : null,
    cooldownUntil: (machine.cooldownUntil as string | null | undefined) ?? null,
  };

  if (machine.state === "running") {
    return {
      ...baseMeta,
      state: "running",
      awake: true,
      action: "already_running",
      latencyMs: Date.now() - startedAt,
    };
  }

  let action: InstaboxWakeResult["action"] = "waited";
  let endpoint: string | null = null;
  if (machine.state === "suspended") {
    if (machine.autoSuspendedAt) {
      action = "wake";
      endpoint = `/v1/machines/${encodeURIComponent(cfg.machineId)}/wake`;
    } else {
      action = "resume";
      endpoint = `/v1/machines/${encodeURIComponent(cfg.machineId)}/resume`;
    }
  } else if (machine.state === "stopped") {
    action = "start";
    endpoint = `/v1/machines/${encodeURIComponent(cfg.machineId)}/start`;
  } else if (machine.operationId && typeof machine.operationId === "string") {
    try {
      await waitForOperation(cfg, machine.operationId, deadlineMs);
      const updated = await waitForRunning(cfg, deadlineMs);
      return { ...baseMeta, state: String(updated.state), awake: true, action: "waited", latencyMs: Date.now() - startedAt };
    } catch (error) {
      return { ...baseMeta, state: String(machine.state), awake: false, action: "error", latencyMs: Date.now() - startedAt, error: (error as Error).message };
    }
  }

  if (endpoint) {
    const resp = await instaboxFetch(
      cfg,
      endpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": randomUUID(),
        },
        body: "{}",
      },
      Math.min(55_000, waitMs),
    );

    if (resp.status === 409) {
      const err = await parseErrorBody(resp);
      if (err.code === "machine_cooldown") {
        return {
          ...baseMeta,
          state: String(machine.state),
          awake: false,
          action: "cooldown",
          retryAfterSeconds: err.retryAfterSeconds,
          latencyMs: Date.now() - startedAt,
          error: err.message,
        };
      }
      if (err.code === "operation_conflict" && err.operationId) {
        await waitForOperation(cfg, err.operationId, deadlineMs);
        const updated = await waitForRunning(cfg, deadlineMs);
        return { ...baseMeta, state: String(updated.state), awake: true, action: "waited", latencyMs: Date.now() - startedAt };
      }
      return {
        ...baseMeta,
        state: String(machine.state),
        awake: false,
        action: "error",
        latencyMs: Date.now() - startedAt,
        error: `${err.code ? `${err.code}: ` : ""}${err.message}`,
      };
    }

    if (!resp.ok) {
      const err = await parseErrorBody(resp);
      return {
        ...baseMeta,
        state: String(machine.state),
        awake: false,
        action: "error",
        latencyMs: Date.now() - startedAt,
        error: `${err.code ? `${err.code}: ` : ""}${err.message}`,
      };
    }

    if (resp.status === 202) {
      const op = (await resp.json().catch(() => ({}))) as Record<string, any>;
      if (typeof op.id === "string") {
        await waitForOperation(cfg, op.id, deadlineMs);
      }
    }
  }

  const ready = await waitForRunning(cfg, deadlineMs);
  return {
    ...baseMeta,
    state: String(ready.state),
    awake: true,
    action,
    latencyMs: Date.now() - startedAt,
  };
}

export async function acquireActivityLease(
  machineId: string | undefined,
  taskId: string,
  ttlSeconds = 600,
): Promise<void> {
  const cfg = getInstaboxConfig(machineId);
  const clamped = Math.max(30, Math.min(3600, Math.round(ttlSeconds)));
  const resp = await instaboxFetch(
    cfg,
    `/v1/machines/${encodeURIComponent(cfg.machineId)}/activity-leases/${encodeURIComponent(taskId)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ttlSeconds: clamped }),
    },
    30_000,
  );
  if (!resp.ok) {
    const err = await parseErrorBody(resp);
    throw new Error(`Failed to acquire InstaBox lease: ${err.message}`);
  }
}

export async function releaseActivityLease(machineId: string | undefined, taskId: string): Promise<void> {
  try {
    const cfg = getInstaboxConfig(machineId);
    await instaboxFetch(
      cfg,
      `/v1/machines/${encodeURIComponent(cfg.machineId)}/activity-leases/${encodeURIComponent(taskId)}`,
      { method: "DELETE" },
      15_000,
    );
  } catch {
    // Best effort: the lease TTL expires automatically.
  }
}

export async function uploadInstaboxFile(
  machineId: string | undefined,
  remotePath: string,
  content: string | Uint8Array,
): Promise<void> {
  const cfg = getInstaboxConfig(machineId);
  const urlPath = `/v1/machines/${encodeURIComponent(cfg.machineId)}/files?path=${encodeURIComponent(remotePath)}&parents=true`;
  const resp = await instaboxFetch(
    cfg,
    urlPath,
    {
      method: "PUT",
      headers: { "Content-Type": "application/octet-stream" },
      body: typeof content === "string" ? Buffer.from(content, "utf8") : Buffer.from(content),
    },
    45_000,
  );
  if (!resp.ok) {
    const err = await parseErrorBody(resp);
    throw new Error(`Failed uploading ${remotePath}: ${err.message}`);
  }
}

export async function downloadInstaboxFile(
  machineId: string | undefined,
  remotePath: string,
  range?: string,
): Promise<Response> {
  const cfg = getInstaboxConfig(machineId);
  const urlPath = `/v1/machines/${encodeURIComponent(cfg.machineId)}/files/content?path=${encodeURIComponent(remotePath)}`;
  const headers = range ? { Range: range } : undefined;
  return instaboxFetch(cfg, urlPath, { method: "GET", headers }, 60_000);
}

export async function execInstabox(
  cmd: string,
  options?: {
    machineId?: string;
    cwd?: string;
    envs?: Record<string, string>;
    timeoutSeconds?: number;
    leaseTaskId?: string;
    wakeWaitSeconds?: number;
  },
): Promise<{
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
  truncated: boolean;
  wake: InstaboxWakeResult;
}> {
  const cfg = getInstaboxConfig(options?.machineId);
  const wake = await ensureInstaboxAwake({
    machineId: cfg.machineId,
    waitSeconds: options?.wakeWaitSeconds ?? 120,
  });
  if (!wake.awake) {
    throw new Error(wake.error || `InstaBox machine "${cfg.machineId}" could not be woken (state: ${wake.state}).`);
  }

  const timeoutSeconds = Math.max(1, Math.min(600, Math.round(options?.timeoutSeconds ?? 120)));
  const leaseId = options?.leaseTaskId;
  if (leaseId) {
    await acquireActivityLease(cfg.machineId, leaseId, Math.max(60, timeoutSeconds + 60));
  }
  try {
    const payload: Record<string, unknown> = { cmd, timeoutSeconds };
    if (options?.cwd) payload.cwd = options.cwd;
    if (options?.envs) payload.envs = options.envs;

    const resp = await instaboxFetch(
      cfg,
      `/v1/machines/${encodeURIComponent(cfg.machineId)}/exec`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Instabox-Exec-Keepalive": "1",
        },
        body: JSON.stringify(payload),
      },
      (timeoutSeconds + 30) * 1_000,
    );
    const rawText = (await resp.text()).trim();
    if (!resp.ok) {
      const parsed = (() => {
        try { return JSON.parse(rawText); } catch { return null; }
      })();
      const msg = parsed?.error?.message ?? (rawText || `InstaBox exec failed with HTTP ${resp.status}`);
      throw new Error(msg);
    }
    const result = JSON.parse(rawText) as Record<string, any>;
    if (result.error) {
      throw new Error(typeof result.error.message === "string" ? result.error.message : "InstaBox exec error");
    }
    return {
      stdout: String(result.stdout ?? ""),
      stderr: String(result.stderr ?? ""),
      exitCode: Number(result.exitCode ?? 0),
      timedOut: Boolean(result.timedOut),
      truncated: Boolean(result.truncated),
      wake,
    };
  } finally {
    if (leaseId) {
      await releaseActivityLease(cfg.machineId, leaseId);
    }
  }
}

function parseInstaboxJobId(jobId: string): string | null {
  const match = /^instabox-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(jobId);
  return match ? match[1] : null;
}

export function isInstaboxJobId(jobId: string): boolean {
  return parseInstaboxJobId(jobId) !== null;
}

export async function startInstaboxRender(
  project: SessionProjectState,
  fileName?: string,
  machineId?: string,
): Promise<{ id: string; mode: "instabox"; status: "queued"; machineId: string }> {
  const cfg = getInstaboxConfig(machineId);
  const rawUuid = randomUUID();
  const jobId = `instabox-${rawUuid}`;
  const safeName = safeFileName(fileName ?? project.title);
  const jobDir = `${cfg.renderRoot}/jobs/${rawUuid}`;
  const projectDir = `${jobDir}/project`;

  const wake = await ensureInstaboxAwake({ machineId: cfg.machineId, waitSeconds: 120 });
  if (!wake.awake) {
    throw new Error(wake.error || `Could not wake InstaBox machine "${cfg.machineId}".`);
  }

  // Keep the box awake during file upload + optional first-time Remotion setup.
  const leaseId = `remotion-render-${rawUuid}`;
  await acquireActivityLease(cfg.machineId, leaseId, 600);

  const entries = Object.entries(project.files);
  if (entries.length > 250) {
    await releaseActivityLease(cfg.machineId, leaseId);
    throw new Error("The project exceeds the 250-file render limit.");
  }

  try {
    // 1. Upload initial status.json
    await uploadInstaboxFile(
      cfg.machineId,
      `${jobDir}/status.json`,
      JSON.stringify({ id: jobId, mode: "instabox", status: "preparing", progress: 5, fileName: safeName }),
    );

    // 2. Upload project files
    for (const [rawPath, contents] of entries) {
      const normalized = normalizeProjectPath(rawPath);
      await uploadInstaboxFile(cfg.machineId, `${projectDir}${normalized}`, contents);
    }

    // 3. Upload Remotion entry wrapper
    const entryNormalized = normalizeProjectPath(project.entryFile);
    const importRel = `./${entryNormalized.slice(1).replace(/\.(tsx|ts|jsx|js)$/i, "")}`;
    const entryCode = `import React from "react";
import { Composition, registerRoot } from "remotion";
import * as VideoModule from ${JSON.stringify(importRel)};
const VideoComp = VideoModule.default || VideoModule.Video;
const Root = () => (
  <Composition
    id=${JSON.stringify(project.compositionId || "Main")}
    component={VideoComp}
    durationInFrames={${Math.max(1, Math.round(project.durationInFrames))}}
    fps={${Math.max(1, project.fps)}}
    width={${Math.max(1, Math.round(project.width))}}
    height={${Math.max(1, Math.round(project.height))}}
    defaultProps={${JSON.stringify(project.defaultProps ?? {})}}
  />
);
registerRoot(Root);
`;
    await uploadInstaboxFile(cfg.machineId, `${projectDir}/__remotion_entry.tsx`, entryCode);

    // 4. Upload self-contained render runner (installs Remotion + Chromium once into persistent renderRoot)
    const runnerScript = `import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";

const RENDER_ROOT = ${JSON.stringify(cfg.renderRoot)};
const JOB_DIR = ${JSON.stringify(jobDir)};
const PROJECT_DIR = ${JSON.stringify(projectDir)};
const COMP_ID = ${JSON.stringify(project.compositionId || "Main")};
const FILE_NAME = ${JSON.stringify(safeName)};
const JOB_ID = ${JSON.stringify(jobId)};
const INPUT_PROPS = ${JSON.stringify(project.inputProps ?? {})};
const STATUS_PATH = path.join(JOB_DIR, "status.json");
const OUTPUT_PATH = path.join(JOB_DIR, "output.mp4");

function writeStatus(status, progress, error) {
  const tmp = STATUS_PATH + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify({ id: JOB_ID, mode: "instabox", status, progress, fileName: FILE_NAME, ...(error ? { error } : {}) }));
  fs.renameSync(tmp, STATUS_PATH);
}

try {
  fs.mkdirSync(RENDER_ROOT, { recursive: true });
  const pkgPath = path.join(RENDER_ROOT, "package.json");
  if (!fs.existsSync(pkgPath)) {
    fs.writeFileSync(pkgPath, JSON.stringify({ name: "remotion-render-host", private: true, type: "module" }, null, 2));
  }
  if (!fs.existsSync(path.join(RENDER_ROOT, "node_modules", "@remotion", "renderer"))) {
    writeStatus("preparing", 12);
    execSync(
      "npm install --no-audit --no-fund remotion@4.0.551 @remotion/bundler@4.0.551 @remotion/renderer@4.0.551 @remotion/transitions@4.0.551 react@19.2.0 react-dom@19.2.0",
      { cwd: RENDER_ROOT, stdio: "inherit" }
    );
  }
  const req = createRequire(path.join(RENDER_ROOT, "package.json"));
  const { bundle } = req("@remotion/bundler");
  const { ensureBrowser, selectComposition, renderMedia } = req("@remotion/renderer");
  writeStatus("preparing", 18);
  await ensureBrowser();
  writeStatus("preparing", 25);
  const serveUrl = await bundle({
    entryPoint: path.join(PROJECT_DIR, "__remotion_entry.tsx"),
    rootDir: RENDER_ROOT,
  });
  writeStatus("rendering", 35);
  const composition = await selectComposition({ serveUrl, id: COMP_ID, inputProps: INPUT_PROPS });
  let lastPct = 35;
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: OUTPUT_PATH,
    inputProps: INPUT_PROPS,
    onProgress: ({ progress }) => {
      const pct = Math.min(99, Math.max(35, Math.round(35 + progress * 64)));
      if (pct !== lastPct) {
        lastPct = pct;
        writeStatus("rendering", pct);
      }
    },
  });
  writeStatus("completed", 100);
} catch (err) {
  writeStatus("failed", 0, err?.stack || err?.message || String(err));
  process.exitCode = 1;
}
`;
    await uploadInstaboxFile(cfg.machineId, `${jobDir}/render.mjs`, runnerScript);

    // 5. Launch background render detached from HTTP response
    const launchCmd = `mkdir -p ${shellQuote(cfg.renderRoot)} && { nohup node ${shellQuote(`${jobDir}/render.mjs`)} > ${shellQuote(`${jobDir}/render.log`)} 2>&1 < /dev/null & echo $!; }`;
    const execRes = await execInstabox(launchCmd, {
      machineId: cfg.machineId,
      timeoutSeconds: 30,
      wakeWaitSeconds: 60,
    });
    if (execRes.exitCode !== 0) {
      await releaseActivityLease(cfg.machineId, leaseId);
      throw new Error(`Failed launching InstaBox render: ${execRes.stderr || execRes.stdout}`);
    }
    return { id: jobId, mode: "instabox", status: "queued", machineId: wake.machineId };
  } catch (err) {
    await releaseActivityLease(cfg.machineId, leaseId);
    throw err;
  }
}

export async function getInstaboxRenderStatus(jobId: string, machineId?: string): Promise<InstaboxRenderStatus | null> {
  const rawUuid = parseInstaboxJobId(jobId);
  if (!rawUuid || !UUID_RE.test(rawUuid)) return null;
  const cfg = getInstaboxConfig(machineId);
  const wake = await ensureInstaboxAwake({ machineId: cfg.machineId, waitSeconds: 90 });
  if (!wake.awake) {
    return {
      id: jobId,
      mode: "instabox",
      status: wake.action === "cooldown" ? "queued" : "failed",
      progress: 0,
      fileName: "remotion-video.mp4",
      retryable: wake.action === "cooldown",
      wakeAction: wake.action,
      cooldownUntil: wake.cooldownUntil ?? null,
      retryAfterSeconds: wake.retryAfterSeconds,
      error: wake.error || `InstaBox machine "${cfg.machineId}" could not be woken.`,
    };
  }
  const jobDir = `${cfg.renderRoot}/jobs/${rawUuid}`;
  const resp = await downloadInstaboxFile(cfg.machineId, `${jobDir}/status.json`);
  if (resp.status === 404) return null;
  if (!resp.ok) {
    const err = await parseErrorBody(resp);
    throw new Error(`Could not read InstaBox render status: ${err.message}`);
  }
  const data = (await resp.json()) as InstaboxRenderStatus;
  if (data.status === "completed" || data.status === "failed") {
    await releaseActivityLease(cfg.machineId, `remotion-render-${rawUuid}`);
  } else {
    // Keep the VM awake for long-running renders as long as status is polled.
    await acquireActivityLease(cfg.machineId, `remotion-render-${rawUuid}`, 600).catch(() => {});
  }
  if (data.status === "failed" && !data.logTail) {
    const logResp = await downloadInstaboxFile(cfg.machineId, `${jobDir}/render.log`);
    if (logResp.ok) {
      const log = await logResp.text();
      data.logTail = log.slice(-1500);
    }
  }
  return data;
}

export async function fetchInstaboxRenderDownload(
  jobId: string,
  machineId?: string,
  range?: string,
): Promise<{ response: Response; fileName: string } | null> {
  const rawUuid = parseInstaboxJobId(jobId);
  if (!rawUuid || !UUID_RE.test(rawUuid)) return null;
  const cfg = getInstaboxConfig(machineId);
  const wake = await ensureInstaboxAwake({ machineId: cfg.machineId, waitSeconds: 90 });
  if (!wake.awake) {
    throw new Error(wake.error || `InstaBox machine "${cfg.machineId}" could not be woken.`);
  }
  const jobDir = `${cfg.renderRoot}/jobs/${rawUuid}`;
  const statusResp = await downloadInstaboxFile(cfg.machineId, `${jobDir}/status.json`);
  if (!statusResp.ok) return null;
  const status = (await statusResp.json()) as InstaboxRenderStatus;
  if (status.status !== "completed") return null;
  const fileResp = await downloadInstaboxFile(cfg.machineId, `${jobDir}/output.mp4`, range);
  if (!fileResp.ok && fileResp.status !== 206) return null;
  return { response: fileResp, fileName: safeFileName(status.fileName) };
}
