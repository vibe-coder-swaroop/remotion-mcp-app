import assert from "node:assert/strict";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdtemp, mkdir, rm, stat, writeFile } from "node:fs/promises";
import { build as esbuildBuild } from "esbuild";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const repoRoot = process.cwd();
// Keep generated entrypoints under the repo so Webpack resolves the installed
// node_modules exactly as it does for normal Remotion projects.
const scratch = await mkdtemp(join(repoRoot, ".remotion-engine-smoke-"));
const outputRoot = resolve(process.env.VIDEO_ENGINE_SMOKE_OUTPUT ?? "artifacts/video-engine-smoke");

try {
await mkdir(outputRoot, { recursive: true });

async function importTypeScript(relativePath) {
  const result = await esbuildBuild({
    entryPoints: [resolve(repoRoot, relativePath)],
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node22",
    write: false,
  });
  const output = join(scratch, basename(relativePath).replace(/\.ts$/, ".mjs"));
  await writeFile(output, result.outputFiles[0].text, "utf8");
  return import(pathToFileURL(output).href);
}

async function prepareComposition(name, sceneSource) {
  const projectDir = join(scratch, name);
  const publicDir = join(projectDir, "public");
  await mkdir(publicDir, { recursive: true });
  await writeFile(join(projectDir, "scene.tsx"), sceneSource, "utf8");
  const entryPoint = join(projectDir, "entry.tsx");
  await writeFile(entryPoint, `
import React from "react";
import { Composition, registerRoot } from "remotion";
import Scene from "./scene";
const Root = () => (
  <Composition
    id="EngineSmoke"
    component={Scene}
    durationInFrames={4}
    fps={30}
    width={1920}
    height={1080}
  />
);
registerRoot(Root);
`, "utf8");
  const serveUrl = await bundle({ entryPoint, rootDir: repoRoot, publicDir });
  return { serveUrl };
}

async function renderComposition(name, sceneSource) {
  const { serveUrl } = await prepareComposition(name, sceneSource);
  const composition = await selectComposition({ serveUrl, id: "EngineSmoke", inputProps: {} });
  const outputLocation = join(outputRoot, `${name}.mp4`);
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation,
    inputProps: {},
  });
  const result = await stat(outputLocation);
  assert.ok(result.size > 1024, `${name} render output is unexpectedly small`);
  console.log(`PASS ${name}: rendered ${result.size} bytes`);
}

const engineModule = await importTypeScript("skills/engine-examples.ts");
const engineIds = engineModule.VIDEO_ENGINE_EXAMPLE_IDS;
assert.deepEqual(
  [...engineIds].sort(),
  ["blender", "lemo-opuscar", "librosa", "manim", "pixelfx", "rapier", "shotcraft"].sort(),
  "The seven-engine catalog changed unexpectedly",
);
const examples = Object.fromEntries(engineIds.map((id) => [id, engineModule.getVideoEngineExampleContent(id)]));
for (const id of engineIds) assert.ok(examples[id]?.name, `Missing engine example: ${id}`);
console.log("PASS seven-engine catalog: all seven examples resolve");

const lemoModule = await importTypeScript("skills/lemo-opuscar.ts");
const catalog = lemoModule.searchLemoOpuscarStyles({ page: 1, pageSize: 100 });
assert.equal(catalog.total, 99, "Expected all 99 Lemo-Opuscar style guides");
assert.equal(catalog.styles.length, 99, "Expected one page containing all 99 style entries");
const selectedStyle = catalog.styles[0];
const guide = lemoModule.getLemoOpuscarStyle(selectedStyle.id);
assert.ok(guide?.guideMarkdown?.length > 100, "Selected Lemo style guide is missing or empty");
const lemoScene = `
import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion";
const styleName = ${JSON.stringify(selectedStyle.name)};
const guideExcerpt = ${JSON.stringify(guide.guideMarkdown.slice(0, 220))};
export default function LemoGuideSmoke() {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 3], [0.4, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#101827", color: "white", padding: 100, fontFamily: "Arial", opacity }}>
      <div style={{ color: "#fbbf24", fontSize: 34 }}>LEMO-OPUSCAR STYLE GUIDE SMOKE</div>
      <div style={{ fontSize: 72, fontWeight: 800, marginTop: 35 }}>{styleName}</div>
      <div style={{ fontSize: 28, lineHeight: 1.5, marginTop: 40, maxWidth: 1500 }}>{guideExcerpt}</div>
    </AbsoluteFill>
  );
}
`;
await renderComposition("lemo-guide", lemoScene);
assert.ok(examples["pixelfx"].sourceTemplate, "PixelFX template missing");
await renderComposition("pixelfx", examples["pixelfx"].sourceTemplate);
assert.ok(examples["shotcraft"].sourceTemplate, "ShotCraft template missing");
await renderComposition("shotcraft", examples["shotcraft"].sourceTemplate);

assert.ok(examples["rapier"].sourceTemplate, "Rapier template missing");
await prepareComposition("rapier", examples["rapier"].sourceTemplate);
console.log("PASS rapier: React Three Fiber/Rapier scene bundles (live physics frame determinism remains a separate visual check)");

assert.match(examples["blender"].execution, /external Blender MCP server/i);
console.log("SKIP blender render: requires a separately configured Blender MCP server and running Blender instance");

console.log("PASS Remotion-native engine smoke tests. Manim and librosa MP4/audio-analysis smoke tests run in worker/tests/smoke.py.");
} finally {
  await rm(scratch, { recursive: true, force: true });
}
