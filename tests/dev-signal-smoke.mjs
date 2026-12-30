import assert from "node:assert/strict";
import { readFile, mkdtemp, mkdir, rm, stat, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build as esbuildBuild } from "esbuild";

const repoRoot = process.cwd();
const scratch = await mkdtemp(join(repoRoot, ".dev-signal-smoke-"));

try {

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

// 1. Verify skill registration
const skillsMod = await importTypeScript("skills/index.ts");
assert.ok(skillsMod.VIDEO_SKILL_IDS.includes("dev-signal"), "dev-signal missing from VIDEO_SKILL_IDS");
assert.ok(skillsMod.VIDEO_SKILLS["dev-signal"]?.includes("Dev Signal"), "DEV_SIGNAL_SKILL content missing");
assert.ok(skillsMod.VIDEO_SKILLS["dev-signal"]?.includes("@DevSignal_yt"), "dev-signal skill missing @DevSignal_yt handle");
assert.ok(skillsMod.VIDEO_SKILLS["dev-signal"]?.includes("assets/dev-signal-logo.jpg"), "dev-signal skill missing logo asset path");
const logoStat = await stat(resolve(repoRoot, "assets/dev-signal-logo.jpg"));
assert.ok(logoStat.size > 10000, "assets/dev-signal-logo.jpg is missing or unexpectedly small");
console.log("PASS skill registration & identity: dev-signal (@DevSignal_yt) + assets/dev-signal-logo.jpg");

// 2. Verify skills/dev-signal-kit.ts matches templates/dev-signal/* byte-for-byte
const kitMod = await importTypeScript("skills/dev-signal-kit.ts");
const templatePairs = [
  ["/src/devSignalTheme.ts", "templates/dev-signal/devSignalTheme.ts"],
  ["/src/components.tsx", "templates/dev-signal/components.tsx"],
  ["/src/scenes.tsx", "templates/dev-signal/scenes.tsx"],
];
for (const [virtualPath, diskPath] of templatePairs) {
  const disk = await readFile(resolve(repoRoot, diskPath), "utf8");
  assert.equal(kitMod.DEV_SIGNAL_SHARED_FILES[virtualPath], disk, `Drift detected: ${diskPath}`);
}
assert.equal(
  kitMod.DEV_SIGNAL_ENTRY_FILES.longform,
  await readFile(resolve(repoRoot, "templates/dev-signal/DevSignalDemo.tsx"), "utf8"),
  "Drift detected: DevSignalDemo.tsx",
);
assert.equal(
  kitMod.DEV_SIGNAL_ENTRY_FILES.shorts,
  await readFile(resolve(repoRoot, "templates/dev-signal/DevSignalShortsDemo.tsx"), "utf8"),
  "Drift detected: DevSignalShortsDemo.tsx",
);
const narratedAssetsMod = await importTypeScript("skills/dev-signal-narrated-assets.ts");
assert.equal(
  narratedAssetsMod.DEV_SIGNAL_NARRATED_VIDEO_TSX,
  await readFile(resolve(repoRoot, "templates/dev-signal/NarratedVideo.tsx"), "utf8"),
  "Drift detected: NarratedVideo.tsx",
);
for (const [name, file] of [["MIX_VIDEO", "MixVideo"], ["MIX_LOOKS", "mixLooks"], ["MIX_PARTS", "mixParts"]]) {
  assert.equal(
    narratedAssetsMod[`DEV_SIGNAL_${name}_TSX`],
    await readFile(resolve(repoRoot, `templates/dev-signal/${file}.tsx`), "utf8"),
    `Drift detected: ${file}.tsx`,
  );
}
assert.equal(
  narratedAssetsMod.DEV_SIGNAL_ALIGN_WORDS_PY,
  await readFile(resolve(repoRoot, "scripts/align_words.py"), "utf8"),
  "Drift detected: scripts/align_words.py",
);
console.log("PASS template parity: skills/dev-signal-kit.ts and dev-signal-narrated-assets.ts match disk files byte-for-byte");

// The shot planner must vary neighbouring scenes and respect what each scene can show.
const { planShots, SHOT_OPTIONS } = await importTypeScript("dev-signal-shots.ts");
const proof = { quote: "npm install needs no tsc", stat: "no", crossed: ["tsc"] };
for (let variation = 0; variation < 40; variation++) {
  const input = { title: "t", variation, scenes: Array.from({ length: 5 }, (_, i) => ({ script: `scene ${i}`, ...(i % 2 ? { proof } : {}) })) };
  const plan = planShots(input);
  assert.deepEqual(plan, planShots(input), "plan must be repeatable");
  assert.notEqual(plan[0].opener, "none");
  plan.forEach((shot, i) => {
    for (const axis of ["frame", "cut", "look"]) if (i) assert.notEqual(shot[axis], plan[i - 1][axis], `${axis} repeated`);
    if (!input.scenes[i].proof) assert.ok(!["magnify", "lift"].includes(shot.frame));
    if (shot.caption === "bubble") assert.notEqual(shot.host, "none");
  });
}
assert.throws(() => planShots({ title: "t", scenes: [{ script: "x", shot: { frame: "magnify" } }] }), /needs proof/);
assert.ok(SHOT_OPTIONS.cut.length >= 7);
console.log("PASS shot planner");

// 3. Verify esbuild compiles both longform and shorts kits using virtual file map (matching utils.ts)
for (const format of ["longform", "shorts"]) {
  const kit = kitMod.getDevSignalKit(format);
  assert.equal(kit.entryFile, "/src/Video.tsx");
  const files = kit.files;
  const projectDir = join(scratch, format);
  await mkdir(join(projectDir, "src"), { recursive: true });
  for (const [vPath, contents] of Object.entries(files)) {
    const outPath = join(projectDir, vPath.replace(/^\/+/, ""));
    await writeFile(outPath, contents, "utf8");
  }
  const built = await esbuildBuild({
    entryPoints: [join(projectDir, "src/Video.tsx")],
    bundle: true,
    format: "esm",
    platform: "browser",
    external: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "remotion"],
    jsx: "automatic",
    write: false,
  });
  assert.ok(built.outputFiles[0].text.length > 5000, `${format} bundle unexpectedly small`);
  console.log(`PASS esbuild (${format}): ${built.outputFiles[0].text.length} bytes (${kit.width}x${kit.height}, ${kit.durationInFrames} frames)`);
}

// 4. Optionally render MP4 frames when RUN_REMOTION_RENDER=1
if (process.env.RUN_REMOTION_RENDER === "1") {
  const { bundle } = await import("@remotion/bundler");
  const { renderMedia, selectComposition } = await import("@remotion/renderer");
  const outputRoot = resolve(process.env.DEV_SIGNAL_SMOKE_OUTPUT ?? "artifacts/dev-signal-smoke");
  await mkdir(outputRoot, { recursive: true });

  for (const format of ["longform", "shorts"]) {
    const kit = kitMod.getDevSignalKit(format);
    const projectDir = join(scratch, `render-${format}`);
    const publicDir = join(projectDir, "public");
    await mkdir(join(projectDir, "src"), { recursive: true });
    await mkdir(publicDir, { recursive: true });
    for (const [vPath, contents] of Object.entries(kit.files)) {
      await writeFile(join(projectDir, vPath.replace(/^\/+/, "")), contents, "utf8");
    }
    const entryPoint = join(projectDir, "entry.tsx");
    await writeFile(
      entryPoint,
      `import React from "react";
import { Composition, registerRoot } from "remotion";
import Video from "./src/Video";
const Root = () => (
  <Composition id="DevSignalSmoke" component={Video} durationInFrames={${kit.durationInFrames}} fps={${kit.fps}} width={${kit.width}} height={${kit.height}} />
);
registerRoot(Root);
`,
      "utf8",
    );
    const serveUrl = await bundle({ entryPoint, rootDir: repoRoot, publicDir });
    const composition = await selectComposition({ serveUrl, id: "DevSignalSmoke", inputProps: {} });
    const outputLocation = join(outputRoot, `dev-signal-${format}.mp4`);
    await renderMedia({
      composition,
      serveUrl,
      codec: "h264",
      frameRange: [0, 3],
      outputLocation,
      inputProps: {},
    });
    const info = await stat(outputLocation);
    assert.ok(info.size > 1024, `${format} MP4 render output unexpectedly small`);
    console.log(`PASS render (${format}): ${info.size} bytes -> ${outputLocation}`);
  }
} else {
  console.log("SKIP MP4 render (set RUN_REMOTION_RENDER=1 with Remotion browser installed to render sample MP4s)");
}
} finally {
  await rm(scratch, { recursive: true, force: true });
}
