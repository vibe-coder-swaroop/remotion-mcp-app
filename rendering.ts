import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { Readable } from "node:stream";
import os from "node:os";
import path from "node:path";
import type { AwsRegion } from "@remotion/lambda/client";
import type { SessionProjectState } from "./utils.js";

type RenderMode = "local" | "lambda";
type RenderStatus = "queued" | "preparing" | "rendering" | "finalizing" | "completed" | "failed";
type LambdaJob = { region: AwsRegion; functionName: string; bucketName: string; renderId: string };
type RenderJob = { id: string; mode: RenderMode; status: RenderStatus; progress: number; fileName: string; createdAt: number; updatedAt: number; outputPath: string; error?: string; lambda?: LambdaJob; polling: boolean };
const jobs = new Map<string, RenderJob>();
const JOB_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CONCURRENT_RENDERS = 2;
function outputDirectory(): string { return path.resolve(process.env.REMOTION_OUTPUT_DIR || path.join(os.tmpdir(), "remotion-mcp-renders")); }
function safeFileName(value?: string): string {
  const base = (value || "remotion-video.mp4").split(/[\\/]/).pop() || "remotion-video.mp4";
  const safe = base.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "").slice(0, 100) || "remotion-video";
  return safe.toLowerCase().endsWith(".mp4") ? safe : `${safe}.mp4`;
}
function touch(job: RenderJob): void { job.updatedAt = Date.now(); }
async function pruneJobs(): Promise<void> {
  const cutoff = Date.now() - JOB_TTL_MS;
  for (const [id, job] of jobs) if (job.updatedAt < cutoff && ["completed", "failed"].includes(job.status)) {
    jobs.delete(id); await rm(job.outputPath, { force: true }).catch(() => undefined);
  }
}
function normalizeProjectPath(filePath: string): string {
  const normalized = path.posix.normalize(`/${filePath.replace(/\\/g, "/").replace(/^\/+/, "")}`);
  if (normalized === "/" || normalized.startsWith("/../")) throw new Error(`Invalid project path: ${filePath}`);
  return normalized;
}
async function materializeProject(project: SessionProjectState): Promise<{ tempDir: string; entryPoint: string }> {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "remotion-mcp-project-"));
  try {
    const entries = Object.entries(project.files);
    if (entries.length > 250) throw new Error("The project exceeds the 250-file render limit.");
    if (entries.reduce((sum, [, source]) => sum + Buffer.byteLength(source, "utf8"), 0) > 25 * 1024 * 1024) throw new Error("The project exceeds the 25 MB source limit.");
    for (const [rawPath, source] of entries) {
      if (typeof source !== "string") throw new Error(`Project file ${rawPath} must contain text.`);
      const normalized = normalizeProjectPath(rawPath);
      const destination = path.join(tempDir, normalized.slice(1));
      if (!destination.startsWith(`${tempDir}${path.sep}`)) throw new Error(`Invalid project path: ${rawPath}`);
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, source, "utf8");
    }
    await mkdir(path.join(tempDir, "public"), { recursive: true });
    const entryFile = normalizeProjectPath(project.entryFile);
    const sourcePath = path.join(tempDir, entryFile.slice(1));
    if (!sourcePath.startsWith(`${tempDir}${path.sep}`) || !await stat(sourcePath).then(() => true).catch(() => false)) throw new Error(`Entry file ${project.entryFile} does not exist in the project.`);
    const importPath = `./${path.posix.relative("/", entryFile)}`;
    const generatedEntry = `
import React from "react";
import { Composition, registerRoot } from "remotion";
import * as VideoModule from ${JSON.stringify(importPath)};
const Video = VideoModule.default as React.ComponentType<Record<string, unknown>>;
const metadata = typeof VideoModule.calculateMetadata === "function" ? VideoModule.calculateMetadata as any : undefined;
const Root: React.FC = () => <Composition id=${JSON.stringify(project.compositionId)} component={Video} durationInFrames={${project.durationInFrames}} fps={${project.fps}} width={${project.width}} height={${project.height}} defaultProps={${JSON.stringify(project.defaultProps)}} calculateMetadata={metadata} />;
registerRoot(Root);
`;
    const generatedPath = path.join(tempDir, "__remotion_mcp_entry__.tsx");
    await writeFile(generatedPath, generatedEntry, "utf8");
    return { tempDir, entryPoint: generatedPath };
  } catch (error) { await rm(tempDir, { recursive: true, force: true }).catch(() => undefined); throw error; }
}
function updateProgress(job: RenderJob, value: number, status?: RenderStatus): void {
  if (Number.isFinite(value)) job.progress = Math.max(job.progress, Math.min(99, Math.round(value)));
  if (status) job.status = status;
  touch(job);
}
function fail(job: RenderJob, error: unknown): void { job.status = "failed"; job.error = error instanceof Error ? error.message : String(error); touch(job); }
async function runLocal(job: RenderJob, project: SessionProjectState): Promise<void> {
  let tempDir: string | undefined;
  try {
    job.status = "preparing"; touch(job);
    const files = await materializeProject(project); tempDir = files.tempDir;
    const { bundle } = await import("@remotion/bundler");
    const { renderMedia, selectComposition } = await import("@remotion/renderer");
    const serveUrl = await bundle({ entryPoint: files.entryPoint, rootDir: process.cwd(), publicDir: path.join(tempDir, "public"), onProgress: (progress: number) => updateProgress(job, progress * 0.2, "preparing") });
    updateProgress(job, 20, "rendering");
    const inputProps = project.inputProps || {};
    const composition = await selectComposition({ serveUrl, id: project.compositionId, inputProps });
    await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: job.outputPath, inputProps, onProgress: ({ progress }: { progress: number }) => updateProgress(job, 20 + progress * 79, "rendering") });
    job.status = "completed"; job.progress = 100; touch(job);
  } catch (error) { fail(job, error); }
  finally { if (tempDir) await rm(tempDir, { recursive: true, force: true }).catch(() => undefined); }
}
async function runLambda(job: RenderJob, project: SessionProjectState): Promise<void> {
  let tempDir: string | undefined;
  try {
    const regionValue = process.env.REMOTION_LAMBDA_REGION;
    const functionName = process.env.REMOTION_LAMBDA_FUNCTION_NAME;
    const bucketName = process.env.REMOTION_LAMBDA_BUCKET_NAME;
    if (!regionValue || !functionName || !bucketName) throw new Error("Lambda mode requires REMOTION_LAMBDA_REGION, REMOTION_LAMBDA_FUNCTION_NAME, and REMOTION_LAMBDA_BUCKET_NAME. Configure AWS credentials through the standard AWS SDK credential chain.");
    const region = regionValue as AwsRegion;
    job.status = "preparing"; touch(job);
    const files = await materializeProject(project); tempDir = files.tempDir;
    const { deploySite } = await import("@remotion/lambda");
    const { renderMediaOnLambda } = await import("@remotion/lambda/client");
    const { serveUrl } = await deploySite({ entryPoint: files.entryPoint, bucketName, region, options: {
      rootDir: process.cwd(), publicDir: path.join(tempDir, "public"),
      onBundleProgress: (progress: number) => updateProgress(job, progress * 0.2, "preparing"),
      onUploadProgress: ({ totalSize, sizeUploaded }: { totalSize: number; sizeUploaded: number }) => { if (totalSize > 0) updateProgress(job, 20 + (sizeUploaded / totalSize) * 10, "preparing"); },
    } });
    updateProgress(job, 30, "preparing");
    const result = await renderMediaOnLambda({ region, functionName, serveUrl, composition: project.compositionId, inputProps: project.inputProps || {}, codec: "h264", privacy: "private", downloadBehavior: { type: "download", fileName: job.fileName } });
    job.lambda = { region, functionName, bucketName: result.bucketName, renderId: result.renderId };
    updateProgress(job, 30, "rendering");
  } catch (error) { fail(job, error); }
  finally { if (tempDir) await rm(tempDir, { recursive: true, force: true }).catch(() => undefined); }
}
export async function startRender(project: SessionProjectState, mode: RenderMode, requestedFileName?: string): Promise<RenderJob> {
  await pruneJobs();
  const activeJobs = [...jobs.values()].filter((job) => ["queued", "preparing", "rendering", "finalizing"].includes(job.status)).length;
  if (activeJobs >= MAX_CONCURRENT_RENDERS) {
    throw new Error(`The server is already running ${MAX_CONCURRENT_RENDERS} renders. Wait for one to finish before starting another.`);
  }
  const id = randomUUID(); const fileName = safeFileName(requestedFileName || `${project.title}.mp4`);
  const directory = outputDirectory(); await mkdir(directory, { recursive: true });
  const job: RenderJob = { id, mode, status: "queued", progress: 0, fileName, createdAt: Date.now(), updatedAt: Date.now(), outputPath: path.join(directory, `${id}.mp4`), polling: false };
  jobs.set(id, job); void (mode === "local" ? runLocal(job, project) : runLambda(job, project)); return job;
}
export async function getRenderStatus(jobId: string): Promise<RenderJob | null> {
  const job = jobs.get(jobId); if (!job) return null;
  if (job.mode === "lambda" && job.status === "rendering" && job.lambda && !job.polling) {
    job.polling = true;
    try {
      const { getRenderProgress } = await import("@remotion/lambda/client");
      const { downloadMedia } = await import("@remotion/lambda");
      const progress = await getRenderProgress({ region: job.lambda.region, functionName: job.lambda.functionName, renderId: job.lambda.renderId, bucketName: job.lambda.bucketName });
      updateProgress(job, 30 + progress.overallProgress * 69, "rendering");
      if (progress.fatalErrorEncountered) throw new Error(JSON.stringify(progress.errors || "Remotion Lambda render failed."));
      if (progress.done) {
        job.status = "finalizing"; touch(job);
        await downloadMedia({ region: job.lambda.region, renderId: job.lambda.renderId, bucketName: job.lambda.bucketName, outPath: job.outputPath });
        job.status = "completed"; job.progress = 100; touch(job);
      }
    } catch (error) { fail(job, error); }
    finally { job.polling = false; }
  }
  return job;
}
export function renderDownloadUrl(jobId: string): string {
  const configured =
    process.env.REMOTION_MCP_PUBLIC_URL?.trim() ||
    process.env.PUBLIC_MCP_BASE_URL?.trim() ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim() ||
    "";
  const baseUrl = configured
    ? `${configured.startsWith("http://") || configured.startsWith("https://") ? "" : "https://"}${configured.replace(/\/+$/, "")}`
    : "";
  return `${baseUrl}/renders/${encodeURIComponent(jobId)}`;
}
export async function getRenderDownload(jobId: string): Promise<{ stream: ReadableStream; fileName: string } | null> {
  const job = jobs.get(jobId); if (!job || job.status !== "completed") return null;
  if (!await stat(job.outputPath).then(() => true).catch(() => false)) return null;
  return { stream: Readable.toWeb(createReadStream(job.outputPath)) as ReadableStream, fileName: job.fileName };
}
