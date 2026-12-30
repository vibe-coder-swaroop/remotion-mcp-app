import { randomUUID } from "node:crypto";
import { planShots } from "./dev-signal-shots.js";
import { FIND_QUOTE_JS, type NarratedInput } from "./dev-signal-narrated.js";
import {
  acquireActivityLease,
  ensureInstaboxAwake,
  execInstabox,
  getInstaboxConfig,
  releaseActivityLease,
  safeFileName,
  shellQuote,
  uploadInstaboxFile,
} from "./instabox.js";
import { DEV_SIGNAL_SHARED_FILES } from "./skills/dev-signal-kit.js";
import {
  DEV_SIGNAL_ALIGN_WORDS_PY,
  DEV_SIGNAL_MIX_LOOKS_TSX,
  DEV_SIGNAL_MIX_PARTS_TSX,
  DEV_SIGNAL_MIX_VIDEO_TSX,
  DEV_SIGNAL_NARRATED_VIDEO_TSX,
} from "./skills/dev-signal-narrated-assets.js";

function buildNarratedRunnerScript(cfg: {
  renderRoot: string;
  jobDir: string;
  projectDir: string;
  jobId: string;
  fileName: string;
}): string {
  return `import { execFile, execSync, spawn } from "node:child_process";
import { lookup } from "node:dns/promises";
import fs from "node:fs";
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { BlockList, isIP } from "node:net";
import { createRequire } from "node:module";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const RENDER_ROOT = ${JSON.stringify(cfg.renderRoot)};
const JOB_DIR = ${JSON.stringify(cfg.jobDir)};
const PROJECT_DIR = ${JSON.stringify(cfg.projectDir)};
const JOB_ID = ${JSON.stringify(cfg.jobId)};
const FILE_NAME = ${JSON.stringify(cfg.fileName)};
const STATUS_PATH = path.join(JOB_DIR, "status.json");
const OUTPUT_PATH = path.join(JOB_DIR, "output.mp4");
const FPS = 30;
const FIND_QUOTE_JS = ${JSON.stringify(FIND_QUOTE_JS)};
const MAX_AUDIO_BYTES = 5 * 1024 * 1024;

function writeStatus(status, progress, error) {
  const tmp = STATUS_PATH + ".tmp";
  fs.writeFileSync(
    tmp,
    JSON.stringify({ id: JOB_ID, mode: "instabox", status, progress, fileName: FILE_NAME, ...(error ? { error } : {}) })
  );
  fs.renameSync(tmp, STATUS_PATH);
}

const blocked = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.168.0.0", 16],
  ["224.0.0.0", 3],
]) blocked.addSubnet(net, bits, "ipv4");
for (const [net, bits] of [
  ["::", 127],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
]) blocked.addSubnet(net, bits, "ipv6");

async function assertPublicHttps(url) {
  if (url.protocol !== "https:") throw new Error("Only https URLs are allowed.");
  const host = url.hostname.replace(/^\\[|\\]$/g, "");
  const addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await lookup(host, { all: true });
  if (addresses.some((a) => a.address.toLowerCase().startsWith("::ffff:") || blocked.check(a.address, a.family === 6 ? "ipv6" : "ipv4"))) {
    throw new Error("URL resolves to a private address.");
  }
}

async function fetchAudio(source) {
  const inline = /^data:audio\\/[\\w.+-]+;base64,(.+)$/s.exec(source);
  if (inline) {
    const decoded = Buffer.from(inline[1], "base64");
    if (decoded.length > MAX_AUDIO_BYTES) throw new Error("Voiceover is larger than 5 MB.");
    return decoded;
  }
  let url = new URL(source);
  for (let hop = 0; hop < 4; hop++) {
    await assertPublicHttps(url);
    const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(30000) });
    if (response.status >= 300 && response.status < 400) {
      url = new URL(response.headers.get("location") ?? "", url);
      continue;
    }
    if (!response.ok || !response.body) throw new Error("Voiceover download failed with HTTP " + response.status + ".");
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > MAX_AUDIO_BYTES) throw new Error("Voiceover is larger than 5 MB.");
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
  throw new Error("Too many redirects.");
}

async function findMediaBins() {
  let compositorDir = null;
  const remotionDir = path.join(RENDER_ROOT, "node_modules", "@remotion");
  const entries = await readdir(remotionDir).catch(() => []);
  for (const name of entries) {
    if (name.startsWith("compositor-")) {
      const candidate = path.join(remotionDir, name);
      if (fs.existsSync(path.join(candidate, "ffmpeg")) && fs.existsSync(path.join(candidate, "ffprobe"))) {
        compositorDir = candidate;
        break;
      }
    }
  }
  const hasSystem = (cmd) => {
    try {
      execSync("command -v " + cmd, { stdio: "ignore" });
      return true;
    } catch {
      return false;
    }
  };
  const useBundled = Boolean(compositorDir && (!hasSystem("ffmpeg") || !hasSystem("ffprobe")));
  const env = useBundled
    ? {
        ...process.env,
        LD_LIBRARY_PATH: compositorDir + (process.env.LD_LIBRARY_PATH ? ":" + process.env.LD_LIBRARY_PATH : ""),
      }
    : process.env;
  return {
    ffmpeg: useBundled ? path.join(compositorDir, "ffmpeg") : "ffmpeg",
    ffprobe: useBundled ? path.join(compositorDir, "ffprobe") : "ffprobe",
    env,
  };
}

function findChromium(fallbackPath) {
  for (const candidate of [
    process.env.CHROMIUM_PATH,
    fallbackPath,
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
  ]) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  return "chromium";
}

function findTaskset() {
  if (process.platform !== "linux") return null;
  for (const candidate of ["/usr/bin/taskset", "/bin/taskset"]) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

async function captureAllPages(chromiumPath, pageUrls, quotes, profile, size, exactViewport) {
  const results = new Array(pageUrls.length).fill(null);
  const tasksetPath = findTaskset();
  // Cross-vCPU TSC skew on microVMs triggers Chromium TimeTicks CHECK crashes; pinning to CPU 0 avoids it even with JS on.
  // If taskset is unavailable or a JS-enabled attempt crashes, fall back to script-disabled SSR capture.
  let disableJs = !tasksetPath;
  let failures = 0;
  let session = 0;
  while (results.some((r) => !r)) {
    const done = results.filter(Boolean).length;
    try {
      await captureSession(chromiumPath, tasksetPath, disableJs, pageUrls, quotes, results, profile + "-" + session++, size, exactViewport);
    } catch (err) {
      if (/section found|did not stay|returned HTTP|Quote not found/.test(err.message)) throw err;
      disableJs = true;
      if (results.filter(Boolean).length === done && ++failures >= 5) {
        throw new Error("Page capture failed 5 times. Last error: " + err.message);
      }
    }
  }
  return results;
}

async function captureSession(chromiumPath, tasksetPath, disableJs, pageUrls, quotes, results, profile, size, exactViewport) {
  const isShell = path.basename(chromiumPath).includes("headless-shell");
  const args = [
    isShell ? "--headless" : "--headless=new",
    "--hide-scrollbars",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--window-size=" + size.width + "," + size.height,
    "--force-device-scale-factor=1.5",
    "--disable-threaded-animation",
    "--disable-threaded-scrolling",
    "--disable-checker-imaging",
    "--remote-debugging-port=0",
    "--user-data-dir=" + profile,
  ];
  if (typeof process.getuid === "function" && process.getuid() === 0) args.push("--no-sandbox");
  args.push("about:blank");

  const browser = tasksetPath
    ? spawn(tasksetPath, ["-c", "0", chromiumPath, ...args], { stdio: "ignore" })
    : spawn(chromiumPath, args, { stdio: "ignore" });
  let spawnError;
  browser.on("error", (e) => (spawnError = e));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pending = new Map();
  let socket;
  const rejectAll = (msg) => {
    const waiters = [...pending.values()];
    pending.clear();
    waiters.forEach((done) => done({ error: { message: msg } }));
  };
  const globalTimer = setTimeout(() => {
    browser.kill("SIGKILL");
    rejectAll("Chromium session timed out.");
  }, 120000);
  try {
    let port = "";
    for (let i = 0; i < 80 && !port; i++) {
      await sleep(80);
      if (spawnError) throw spawnError;
      port = (await readFile(path.join(profile, "DevToolsActivePort"), "utf8").catch(() => "")).split("\\n")[0];
    }
    if (!port) throw new Error("Chromium did not start.");
    const targets = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
    const page = targets.find((t) => t.type === "page");
    if (!page?.webSocketDebuggerUrl) throw new Error("Chromium page target not found.");
    const ws = (socket = new WebSocket(page.webSocketDebuggerUrl));
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });
    let id = 0;
    let crashed = false;
    ws.onmessage = (event) => {
      const message = JSON.parse(String(event.data));
      if (message.method === "Inspector.targetCrashed") {
        crashed = true;
        rejectAll("Chromium page crashed.");
        return;
      }
      pending.get(message.id)?.(message);
    };
    ws.onclose = () => rejectAll("Chromium closed during capture.");
    const send = (method, params = {}, ms = 15000) =>
      new Promise((resolve, reject) => {
        if (crashed) return reject(new Error("Chromium page crashed."));
        const myId = ++id;
        const t = setTimeout(() => {
          pending.delete(myId);
          reject(new Error(method + " timed out after " + ms + "ms"));
        }, ms);
        pending.set(myId, (m) => {
          clearTimeout(t);
          pending.delete(myId);
          m.error ? reject(new Error(m.error.message)) : resolve(m.result);
        });
        ws.send(JSON.stringify({ id: myId, method, params }));
      });
    const evaluate = async (expression) =>
      (await send("Runtime.evaluate", { expression, returnByValue: true }, 25000)).result.value;

    await send("Inspector.enable");
    await send("Page.enable");
    if (exactViewport) await send("Emulation.setDeviceMetricsOverride", { width: size.width, height: size.height, deviceScaleFactor: 1.5, mobile: false });
    if (disableJs) {
      await send("Emulation.setScriptExecutionDisabled", { value: true });
    }
    const groups = new Map();
    pageUrls.forEach((raw, idx) => {
      if (results[idx]) return;
      const u = new URL(raw);
      const base = u.origin + u.pathname;
      if (!groups.has(base)) groups.set(base, []);
      groups.get(base).push({ idx, url: u });
    });

    for (const [base, items] of groups.entries()) {
      await send("Page.navigate", { url: base }, 30000);
      await sleep(1000);
      for (let i = 0; i < 40; i++) {
        if (await evaluate('location.hostname === "github.com" && document.readyState === "complete"')) break;
        await sleep(400);
      }
      await sleep(900);
      if ((await evaluate("location.hostname")) !== "github.com") {
        throw new Error(base + " did not stay on github.com.");
      }
      for (const { idx, url } of items) {
        const anchor = decodeURIComponent(url.hash.slice(1));
        if (anchor) {
          const anchorId = JSON.stringify(anchor);
          const y = await evaluate(
            '(() => { const el = document.getElementById(' + anchorId + ') || document.getElementById("user-content-" + ' + anchorId + ') || (' + anchorId + ' === "readme" ? document.querySelector("article.markdown-body") : null); if (!el) return -1; const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 72); window.scrollTo({ top, behavior: "instant" }); return Math.round(top); })()'
          );
          if (y < 0) throw new Error('No "#' + anchor + '" section found on ' + url.pathname + ".");
          await sleep(300);
        } else {
          await evaluate('window.scrollTo({ top: 0, behavior: "instant" })');
          await sleep(200);
        }
        let box;
        if (quotes[idx]) {
          box = await evaluate("(" + FIND_QUOTE_JS + ")(" + JSON.stringify(quotes[idx]) + ")");
          if (!box) throw new Error('Quote not found on ' + url.pathname + ': "' + quotes[idx] + '"');
          await sleep(300);
        }
        const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 88, fromSurface: true }, 25000);
        const data = Buffer.from(shot.data, "base64");
        if (data.length < 15000) throw new Error("The capture of " + url.href + " looks blank, so it was not used.");
        results[idx] = { image: "data:image/jpeg;base64," + data.toString("base64"), box };
      }
    }
  } finally {
    clearTimeout(globalTimer);
    socket?.close();
    browser.kill("SIGKILL");
    await rm(profile, { recursive: true, force: true }).catch(() => undefined);
  }
}

function alignWords(pythonPath, jobs) {
  return new Promise((resolve, reject) => {
    const modelDir = path.join(RENDER_ROOT, "whisper-cache");
    const child = spawn(pythonPath, [path.join(JOB_DIR, "align_words.py")], {
      timeout: 300000,
      env: { ...process.env, WHISPER_MODEL_DIR: modelDir },
    });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        try {
          resolve(JSON.parse(out));
        } catch (e) {
          reject(new Error("Invalid alignment JSON: " + e.message));
        }
      } else {
        reject(new Error("Caption timing failed: " + err.trim().split("\\n").pop()));
      }
    });
    child.stdin.end(JSON.stringify(jobs));
  });
}

const FONT_SOURCES = {
  "Montserrat.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/montserrat/Montserrat%5Bwght%5D.ttf",
  "JetBrainsMono.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf",
};

async function fontUri(file) {
  const dir = path.join(RENDER_ROOT, "fonts");
  const target = path.join(dir, file);
  let data = await readFile(target).catch(() => null);
  if (!data) {
    const response = await fetch(FONT_SOURCES[file], { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error("Font download failed with HTTP " + response.status + ".");
    data = Buffer.from(await response.arrayBuffer());
    await mkdir(dir, { recursive: true });
    await writeFile(target, data);
  }
  return "data:font/ttf;base64," + data.toString("base64");
}

function shQuote(value) {
  return "'" + String(value).replace(/'/g, "'\\\\''") + "'";
}

function ensureWhisperVenv() {
  const venvDir = path.join(RENDER_ROOT, "venv");
  const venvPython = path.join(venvDir, "bin", "python");
  let ready = false;
  if (fs.existsSync(venvPython)) {
    try {
      execSync(shQuote(venvPython) + ' -c "import faster_whisper"', { stdio: "ignore" });
      ready = true;
    } catch {
      ready = false;
    }
  }
  if (!ready) {
    execSync("python3 -m venv " + shQuote(venvDir), { stdio: "inherit" });
    execSync(shQuote(venvPython) + " -m pip install --no-cache-dir -q 'faster-whisper==1.2.1' 'av>=12,<16'", {
      stdio: "inherit",
    });
  }
  return venvPython;
}

const workDir = path.join(JOB_DIR, "work");
try {
  const input = JSON.parse(await readFile(path.join(JOB_DIR, "input.json"), "utf8"));
  const vertical = input.format === "shorts";
  await mkdir(workDir, { recursive: true });
  await mkdir(RENDER_ROOT, { recursive: true });

  // 1. Ensure Remotion packages + Chromium
  const pkgPath = path.join(RENDER_ROOT, "package.json");
  if (!fs.existsSync(pkgPath)) {
    fs.writeFileSync(pkgPath, JSON.stringify({ name: "remotion-render-host", private: true, type: "module" }, null, 2));
  }
  if (!fs.existsSync(path.join(RENDER_ROOT, "node_modules", "@remotion", "renderer"))) {
    writeStatus("preparing", 8);
    execSync(
      "npm install --no-audit --no-fund remotion@4.0.551 @remotion/bundler@4.0.551 @remotion/renderer@4.0.551 @remotion/transitions@4.0.551 react@19.2.0 react-dom@19.2.0",
      { cwd: RENDER_ROOT, stdio: "inherit" }
    );
  }
  const req = createRequire(pkgPath);
  const { bundle } = req("@remotion/bundler");
  const { ensureBrowser, selectComposition, renderMedia } = req("@remotion/renderer");
  const browserStatus = await ensureBrowser();
  const chromiumPath = findChromium(browserStatus?.path);
  const media = await findMediaBins();

  // 2. Ensure persistent faster-whisper venv
  writeStatus("preparing", 12);
  const pythonPath = ensureWhisperVenv();

  // 3. Download & normalize scene voiceovers
  writeStatus("preparing", 18);
  const audio = [];
  for (const [i, scene] of input.scenes.entries()) {
    const raw = path.join(workDir, "raw-" + i);
    const file = path.join(workDir, "voice-" + i + ".mp3");
    await writeFile(raw, await fetchAudio(scene.voiceoverUrl));
    await execFileAsync(
      media.ffmpeg,
      ["-y", "-loglevel", "error", "-protocol_whitelist", "file", "-i", raw, "-vn", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "44100", "-b:a", "128k", file],
      { timeout: 60000, env: media.env }
    );
    const probe = await execFileAsync(
      media.ffprobe,
      ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file],
      { timeout: 30000, env: media.env }
    );
    const seconds = Number(probe.stdout.trim());
    if (!(seconds > 0.8 && seconds <= 60)) {
      throw new Error("Scene " + (i + 1) + ": voiceover must be 0.8 to 60 seconds long.");
    }
    audio.push({ file, seconds, uri: "data:audio/mpeg;base64," + (await readFile(file)).toString("base64") });
  }

  // 4. Time word captions with faster-whisper
  writeStatus("preparing", 24);
  const words = await alignWords(
    pythonPath,
    input.scenes.map((s, i) => ({ audio: audio[i].file, script: s.script }))
  );

  // 5. Screenshot real github.com pages in a single headless-shell session
  writeStatus("preparing", 30);
  const capturedOn = new Date().toISOString().slice(0, 10);
  const checkedBases = new Set();
  const checkGithubBase = async (initialBase, rawLabel) => {
    let target = new URL(initialBase);
    for (let hop = 0; hop < 4; hop++) {
      if (target.protocol !== "https:" || target.hostname !== "github.com") {
        throw new Error(rawLabel + " redirected outside https://github.com/ (" + target.href + ").");
      }
      const resp = await fetch(target, { redirect: "manual", signal: AbortSignal.timeout(20000) });
      if (resp.status >= 300 && resp.status < 400) {
        const location = resp.headers.get("location");
        if (!location) throw new Error(rawLabel + " returned redirect without Location header.");
        target = new URL(location, target);
        continue;
      }
      if (resp.status !== 200) throw new Error(rawLabel + " returned HTTP " + resp.status + ", so it was not captured.");
      return;
    }
    throw new Error(rawLabel + " caused too many redirects.");
  };
  for (const scene of input.scenes) {
    const url = new URL(scene.pageUrl);
    if (url.protocol !== "https:" || url.hostname !== "github.com") {
      throw new Error("pageUrl must be an https://github.com/ page.");
    }
    const base = url.origin + url.pathname;
    if (!checkedBases.has(base)) {
      await checkGithubBase(base, scene.pageUrl);
      checkedBases.add(base);
    }
  }
  const proofStyle = !!input.style && input.style !== "signal-stage";
  const screenshots = await captureAllPages(
    chromiumPath,
    input.scenes.map((s) => s.pageUrl),
    input.scenes.map((s) => s.proof?.quote),
    path.join(workDir, "chrome-profile"),
    vertical ? proofStyle ? { width: 600, height: 489 } : { width: 760, height: 654 } : { width: 1300, height: 418 },
    proofStyle
  );
  const scenes = input.scenes.map((scene, i) => {
    const url = new URL(scene.pageUrl);
    return {
      headline: scene.headline,
      pageLabel: url.hostname + url.pathname,
      capturedOn,
      screenshot: screenshots[i].image,
      proof: scene.proof && screenshots[i].box ? { ...scene.proof, box: screenshots[i].box } : undefined,
      audio: audio[i].uri,
      words: words[i],
      durationInFrames: Math.ceil((audio[i].seconds + 0.35) * FPS),
      ...(scene.visual ? { visual: scene.visual } : {}),
      ...(scene.shot ? { shot: scene.shot } : {}),
    };
  });

  // 6. Write generated data.ts + __remotion_entry.tsx and render H.264 MP4
  const fonts = { display: await fontUri("Montserrat.ttf"), mono: await fontUri("JetBrainsMono.ttf") };
  const totalFrames = Math.max(1, scenes.reduce((sum, s) => sum + s.durationInFrames, 0));
  const width = vertical ? 1080 : 1920;
  const height = vertical ? 1920 : 1080;
  await writeFile(
    path.join(PROJECT_DIR, "src", "data.ts"),
    "export const SERIES = " + JSON.stringify(input.series) + ";\\nexport const FONTS = " + JSON.stringify(fonts) + ";\\nexport const SCENES = " + JSON.stringify(scenes) + ";\\n"
  );
  await writeFile(
    path.join(PROJECT_DIR, "__remotion_entry.tsx"),
    \`import React from "react";
import { Composition, registerRoot } from "remotion";
import * as VideoModule from "./src/Video";
const VideoComp = VideoModule.default || VideoModule.Video;
const Root = () => (
  <Composition id="Main" component={VideoComp} durationInFrames={\${totalFrames}} fps={\${FPS}} width={\${width}} height={\${height}} />
);
registerRoot(Root);
\`
  );

  writeStatus("preparing", 34);
  const serveUrl = await bundle({
    entryPoint: path.join(PROJECT_DIR, "__remotion_entry.tsx"),
    rootDir: RENDER_ROOT,
  });
  writeStatus("rendering", 35);
  const composition = await selectComposition({ serveUrl, id: "Main", inputProps: {} });
  let lastPct = 35;
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: OUTPUT_PATH,
    inputProps: {},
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
} finally {
  await rm(workDir, { recursive: true, force: true }).catch(() => undefined);
}
`;
}

export async function startInstaboxNarratedRender(
  input: NarratedInput,
  machineId?: string,
): Promise<{ id: string; mode: "instabox"; status: "queued"; machineId: string }> {
  for (const scene of input.scenes) {
    const url = new URL(scene.pageUrl);
    if (url.protocol !== "https:" || url.hostname !== "github.com") {
      throw new Error("pageUrl must be an https://github.com/ page.");
    }
  }

  const shots = input.style === "mix" ? planShots(input) : undefined;
  const planned = shots ? { ...input, scenes: input.scenes.map((scene, i) => ({ ...scene, shot: shots[i] })) } : input;

  const cfg = getInstaboxConfig(machineId);
  const rawUuid = randomUUID();
  const jobId = `instabox-${rawUuid}`;
  const safeName = safeFileName(input.title);
  const jobDir = `${cfg.renderRoot}/jobs/${rawUuid}`;
  const projectDir = `${jobDir}/project`;

  const wake = await ensureInstaboxAwake({ machineId: cfg.machineId, waitSeconds: 120 });
  if (!wake.awake) {
    throw new Error(wake.error || `Could not wake InstaBox machine "${cfg.machineId}".`);
  }

  const leaseId = `remotion-render-${rawUuid}`;
  await acquireActivityLease(cfg.machineId, leaseId, 600);

  try {
    await uploadInstaboxFile(
      cfg.machineId,
      `${jobDir}/status.json`,
      JSON.stringify({ id: jobId, mode: "instabox", status: "preparing", progress: 5, fileName: safeName }),
    );
    await uploadInstaboxFile(cfg.machineId, `${jobDir}/input.json`, JSON.stringify(planned));
    await uploadInstaboxFile(cfg.machineId, `${jobDir}/align_words.py`, DEV_SIGNAL_ALIGN_WORDS_PY);
    await uploadInstaboxFile(cfg.machineId, `${projectDir}/src/Video.tsx`, shots ? DEV_SIGNAL_MIX_VIDEO_TSX : DEV_SIGNAL_NARRATED_VIDEO_TSX);
    if (shots) {
      await uploadInstaboxFile(cfg.machineId, `${projectDir}/src/mixLooks.tsx`, DEV_SIGNAL_MIX_LOOKS_TSX);
      await uploadInstaboxFile(cfg.machineId, `${projectDir}/src/mixParts.tsx`, DEV_SIGNAL_MIX_PARTS_TSX);
    }
    await uploadInstaboxFile(
      cfg.machineId,
      `${projectDir}/src/devSignalTheme.ts`,
      DEV_SIGNAL_SHARED_FILES["/src/devSignalTheme.ts"],
    );
    await uploadInstaboxFile(
      cfg.machineId,
      `${projectDir}/src/components.tsx`,
      DEV_SIGNAL_SHARED_FILES["/src/components.tsx"],
    );
    await uploadInstaboxFile(
      cfg.machineId,
      `${jobDir}/narrated-runner.mjs`,
      buildNarratedRunnerScript({ renderRoot: cfg.renderRoot, jobDir, projectDir, jobId, fileName: safeName }),
    );

    const launchCmd = `mkdir -p ${shellQuote(cfg.renderRoot)} && { nohup node ${shellQuote(`${jobDir}/narrated-runner.mjs`)} > ${shellQuote(`${jobDir}/render.log`)} 2>&1 < /dev/null & echo $!; }`;
    const execRes = await execInstabox(launchCmd, {
      machineId: cfg.machineId,
      timeoutSeconds: 30,
      wakeWaitSeconds: 60,
    });
    if (execRes.exitCode !== 0) {
      await releaseActivityLease(cfg.machineId, leaseId);
      throw new Error(`Failed launching InstaBox narrated render: ${execRes.stderr || execRes.stdout}`);
    }
    return { id: jobId, mode: "instabox", status: "queued", machineId: wake.machineId };
  } catch (err) {
    await releaseActivityLease(cfg.machineId, leaseId);
    throw err;
  }
}
