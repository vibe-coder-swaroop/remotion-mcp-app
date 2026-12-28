// Builds a Dev Signal video that always has a voiceover, word-timed captions and real screenshots.
import { execFile, spawn } from "node:child_process";
import { lookup } from "node:dns/promises";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { BlockList, isIP } from "node:net";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { z } from "zod";

const run = promisify(execFile);
const FPS = 30;
const MAX_AUDIO_BYTES = 5 * 1024 * 1024;

export const sceneLayoutSchema = z.enum([
  "chapter-slam",
  "proof-spotlight",
  "architecture-flow",
  "benchmark-flip",
  "roadmap-agenda",
  "cta-outro",
  "hook-stat",
  "light-cards",
  "flow",
  "vs-split",
  "checklist",
  "screenshot",
]);

const pillarSchema = z.enum(["BUILD", "EXPLORE", "AUTOMATE", "LEARN"]);
const toneSchema = z.enum(["blue", "amber", "coral", "mint", "slate"]);

export const sceneVisualSchema = z.object({
  layout: sceneLayoutSchema.optional(),
  kicker: z.string().max(40).optional(),
  pillar: pillarSchema.optional(),
  eyebrow: z.string().max(48).optional(),
  lineOne: z.string().max(36).optional(),
  lineTwo: z.string().max(36).optional(),
  statValue: z.string().max(24).optional(),
  statLabel: z.string().max(48).optional(),
  accent: z.enum(["blue", "amber", "coral", "mint"]).optional(),
  mood: z.enum(["happy", "shock", "code", "question"]).optional(),
  badge: z.string().max(32).optional(),
  windowTag: z.string().max(24).optional(),
  highlightLabel: z.string().max(44).optional(),
  highlightText: z.string().max(220).optional(),
  tags: z.array(z.string().max(32)).min(1).max(4).optional(),
  captionPrefix: z.string().max(36).optional(),
  captionHighlight: z.string().max(36).optional(),
  captionSuffix: z.string().max(44).optional(),
  activeIndex: z.number().int().min(0).max(3).optional(),
  dangerIndex: z.number().int().min(0).max(3).optional(),
  cards: z.array(z.object({
    tag: z.string().max(18).optional(),
    title: z.string().max(44),
    subtitle: z.string().max(68).optional(),
    tone: toneSchema.optional(),
    pillar: pillarSchema.optional(),
  })).min(2).max(4).optional(),
  vsLeft: z.object({
    label: z.string().max(20),
    title: z.string().max(32),
    detail: z.string().max(56),
  }).optional(),
  vsRight: z.object({
    label: z.string().max(20),
    title: z.string().max(32),
    detail: z.string().max(56),
  }).optional(),
  compareTop: z.object({
    label: z.string().max(36),
    valueLabel: z.string().max(24).optional(),
    detail: z.string().max(68).optional(),
    ratio: z.number().min(0.06).max(1).optional(),
    tone: toneSchema.optional(),
  }).optional(),
  compareBottom: z.object({
    label: z.string().max(36),
    valueLabel: z.string().max(24).optional(),
    detail: z.string().max(68).optional(),
    ratio: z.number().min(0.06).max(1).optional(),
    tone: toneSchema.optional(),
  }).optional(),
  resultBadge: z.string().max(20).optional(),
  resultLabel: z.string().max(28).optional(),
  note: z.string().max(72).optional(),
  steps: z.array(z.string().max(48)).min(2).max(4).optional(),
  checklist: z.array(z.string().max(52)).min(2).max(4).optional(),
  hideProof: z.boolean().optional(),
  showEndCta: z.boolean().optional(),
  ctaHeadlineTop: z.string().max(24).optional(),
  ctaHeadlineAccent: z.string().max(24).optional(),
  ctaHeadlineBottom: z.string().max(28).optional(),
  ctaText: z.string().max(32).optional(),
}).optional();

export const narratedVideoSchema = z.object({
  format: z.enum(["shorts", "longform"]).optional().default("shorts"),
  title: z.string().min(1).max(100),
  series: z.string().min(1).max(40).optional().default("DEV SIGNAL · REPO OF THE DAY"),
  scenes: z.array(z.object({
    headline: z.string().min(1).max(44).describe("On-screen headline"),
    script: z.string().min(10).max(400).describe("Exact words spoken in this scene's voiceover"),
    voiceoverUrl: z.string().max(7_000_000).describe("https URL or data:audio/... URI of this scene's voiceover"),
    pageUrl: z.string().url().max(300).describe("https://github.com/... page the server screenshots for this scene"),
    visual: sceneVisualSchema.describe("Optional Signal Stage layout (chapter-slam, proof-spotlight, architecture-flow, benchmark-flip, roadmap-agenda, cta-outro, or legacy hook-stat, light-cards, flow, vs-split, checklist, screenshot)"),
  })).min(1).max(8),
  render: z.boolean().optional().default(true).describe("Start an MP4 render straight away"),
});
export type NarratedInput = z.infer<typeof narratedVideoSchema>;

const blocked = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.168.0.0", 16], ["224.0.0.0", 3]] as const) blocked.addSubnet(net, bits, "ipv4");
for (const [net, bits] of [["::", 127], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8]] as const) blocked.addSubnet(net, bits, "ipv6");

// The MCP endpoint is public, so never fetch from private or local addresses.
async function assertPublicHttps(url: URL): Promise<void> {
  if (url.protocol !== "https:") throw new Error("Only https URLs are allowed.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await lookup(host, { all: true });
  if (addresses.some((a) => a.address.toLowerCase().startsWith("::ffff:") || blocked.check(a.address, a.family === 6 ? "ipv6" : "ipv4"))) throw new Error("URL resolves to a private address.");
}

async function fetchAudio(source: string): Promise<Buffer> {
  const inline = /^data:audio\/[\w.+-]+;base64,(.+)$/s.exec(source);
  if (inline) {
    const decoded = Buffer.from(inline[1], "base64");
    if (decoded.length > MAX_AUDIO_BYTES) throw new Error("Voiceover is larger than 5 MB.");
    return decoded;
  }
  let url = new URL(source);
  for (let hop = 0; hop < 4; hop++) {
    await assertPublicHttps(url);
    const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(30000) });
    if (response.status >= 300 && response.status < 400) { url = new URL(response.headers.get("location") ?? "", url); continue; }
    if (!response.ok || !response.body) throw new Error(`Voiceover download failed with HTTP ${response.status}.`);
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.length;
      if (size > MAX_AUDIO_BYTES) throw new Error("Voiceover is larger than 5 MB.");
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
  throw new Error("Too many redirects.");
}

async function checkGithubPage(initialUrl: URL): Promise<void> {
  let url = new URL(initialUrl.origin + initialUrl.pathname);
  for (let hop = 0; hop < 4; hop++) {
    if (url.protocol !== "https:" || url.hostname !== "github.com") {
      throw new Error(`pageUrl redirected outside https://github.com/ (${url.href}).`);
    }
    const resp = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(20000) });
    if (resp.status >= 300 && resp.status < 400) {
      const location = resp.headers.get("location");
      if (!location) throw new Error(`${initialUrl.href} returned redirect without Location header.`);
      url = new URL(location, url);
      continue;
    }
    if (resp.status !== 200) throw new Error(`${initialUrl.href} returned HTTP ${resp.status}, so it was not captured.`);
    return;
  }
  throw new Error(`${initialUrl.href} caused too many redirects.`);
}

async function screenshot(pageUrl: string, dir: string, name: string, vertical: boolean): Promise<string> {
  const url = new URL(pageUrl);
  if (url.protocol !== "https:" || url.hostname !== "github.com") throw new Error("pageUrl must be an https://github.com/ page.");
  await checkGithubPage(url);
  const png = path.join(dir, `${name}.png`);
  const jpg = path.join(dir, `${name}.jpg`);
  await writeFile(png, await capture(url, path.join(dir, `profile-${name}`), vertical ? { width: 860, height: 740 } : { width: 1300, height: 418 }));
  await run("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-q:v", "3", jpg]);
  return `data:image/jpeg;base64,${(await readFile(jpg)).toString("base64")}`;
}

// Chromium's --screenshot flag paints a blank image for #anchor URLs, so drive the page over DevTools
// and scroll to the anchored element before capturing.
async function capture(url: URL, profile: string, size: { width: number; height: number }): Promise<Buffer> {
  const chromiumPath = process.env.CHROMIUM_PATH ?? "chromium";
  const isShell = path.basename(chromiumPath).includes("headless-shell");
  const args = [
    isShell ? "--headless" : "--headless=new",
    "--hide-scrollbars",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    `--window-size=${size.width},${size.height}`,
    "--force-device-scale-factor=1.5",
    "--disable-threaded-animation",
    "--disable-threaded-scrolling",
    "--disable-checker-imaging",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "about:blank",
  ];
  const browser = spawn(chromiumPath, args, { stdio: "ignore" });
  let spawnError: Error | undefined;
  browser.on("error", (e) => (spawnError = e));
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const pending = new Map<number, (message: any) => void>();
  let socket: WebSocket | undefined;
  const timer = setTimeout(() => {
    browser.kill("SIGKILL");
    pending.forEach((done) => done({ error: { message: "Chromium capture timed out." } }));
  }, 60000);
  try {
    let port = "";
    for (let i = 0; i < 100 && !port; i++) {
      await sleep(100);
      if (spawnError) throw spawnError;
      port = (await readFile(path.join(profile, "DevToolsActivePort"), "utf8").catch(() => "")).split("\n")[0];
    }
    if (!port) throw new Error("Chromium did not start.");
    const targets = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as { type: string; webSocketDebuggerUrl?: string }[];
    const pageTarget = targets.find((t) => t.type === "page");
    if (!pageTarget?.webSocketDebuggerUrl) throw new Error("Chromium page target not found.");
    const ws = (socket = new WebSocket(pageTarget.webSocketDebuggerUrl));
    await new Promise((resolve, reject) => ((ws.onopen = resolve), (ws.onerror = reject)));
    let id = 0;
    ws.onmessage = (event) => {
      const message = JSON.parse(String(event.data));
      pending.get(message.id)?.(message);
    };
    ws.onclose = () => pending.forEach((done) => done({ error: { message: "Chromium closed during capture." } }));
    const send = (method: string, params: object = {}, ms = 25000) =>
      new Promise<any>((resolve, reject) => {
        if (ws.readyState !== WebSocket.OPEN) {
          reject(new Error("Chromium DevTools socket is not open."));
          return;
        }
        const myId = ++id;
        const t = setTimeout(() => {
          pending.delete(myId);
          reject(new Error(`${method} timed out after ${ms}ms`));
        }, ms);
        pending.set(myId, (m) => {
          clearTimeout(t);
          pending.delete(myId);
          m.error ? reject(new Error(m.error.message)) : resolve(m.result);
        });
        ws.send(JSON.stringify({ id: myId, method, params }));
      });
    const evaluate = async (expression: string) => (await send("Runtime.evaluate", { expression, returnByValue: true }, 25000)).result.value;

    await send("Page.enable");
    await send("Page.navigate", { url: `${url.origin}${url.pathname}` }, 30000);
    await sleep(1000);
    for (let i = 0; i < 40; i++) {
      if (await evaluate(`location.hostname === "github.com" && document.readyState === "complete"`)) break;
      await sleep(400);
    }
    await sleep(900);
    if ((await evaluate("location.hostname")) !== "github.com") throw new Error(`${url.href} did not stay on github.com.`);

    const anchor = decodeURIComponent(url.hash.slice(1));
    if (anchor) {
      const id = JSON.stringify(anchor);
      const y = await evaluate(`(() => { const el = document.getElementById(${id}) || document.getElementById("user-content-" + ${id}) || (${id} === "readme" ? document.querySelector("article.markdown-body") : null); if (!el) return -1; const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 16); window.scrollTo({ top, behavior: "instant" }); return Math.round(top); })()`);
      if (y < 0) throw new Error(`No "#${anchor}" section found on ${url.pathname}.`);
      await sleep(300);
    }
    const shot = await send("Page.captureScreenshot", { format: "png", fromSurface: true }, 25000);
    const data = Buffer.from(shot.data, "base64");
    if (data.length < 20000) throw new Error(`The capture of ${url.href} looks blank, so it was not used.`);
    return data;
  } finally {
    clearTimeout(timer);
    socket?.close();
    browser.kill("SIGKILL");
  }
}

function align(jobs: { audio: string; script: string }[]): Promise<{ text: string; start: number; end: number }[][]> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.env.WHISPER_PYTHON ?? "python3", [path.join(process.cwd(), "scripts/align_words.py")], { timeout: 180000 });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`Caption timing failed: ${err.trim().split("\n").pop()}`));
        return;
      }
      try {
        resolve(JSON.parse(out));
      } catch (e) {
        reject(new Error(`Invalid alignment JSON: ${(e as Error).message}`));
      }
    });
    child.stdin.end(JSON.stringify(jobs));
  });
}

const FONT_SOURCES: Record<string, string> = {
  "Montserrat.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/montserrat/Montserrat%5Bwght%5D.ttf",
  "JetBrainsMono.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf",
};

// Fonts (SIL OFL 1.1) are downloaded once and cached, so no binaries live in the repository.
async function fontUri(file: string): Promise<string> {
  const dir = process.env.DEV_SIGNAL_FONT_DIR ?? path.join(os.homedir(), ".cache/dev-signal-fonts");
  const target = path.join(dir, file);
  let data = await readFile(target).catch(() => null);
  if (!data) {
    const response = await fetch(FONT_SOURCES[file], { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`Font download failed with HTTP ${response.status}.`);
    data = Buffer.from(await response.arrayBuffer());
    await mkdir(dir, { recursive: true });
    await writeFile(target, data);
  }
  return `data:font/ttf;base64,${data.toString("base64")}`;
}

let busy = false;

export async function buildNarratedProject(input: NarratedInput) {
  if (busy) throw new Error("Another Dev Signal video is being prepared. Try again shortly.");
  busy = true;
  const dir = await mkdtemp(path.join(os.tmpdir(), "dev-signal-"));
  try {
    const vertical = input.format === "shorts";
    const audio: { file: string; uri: string; seconds: number }[] = [];
    for (const [i, scene] of input.scenes.entries()) {
      const raw = path.join(dir, `raw-${i}`);
      const file = path.join(dir, `voice-${i}.mp3`);
      await writeFile(raw, await fetchAudio(scene.voiceoverUrl));
      // Re-encode and level to YouTube loudness; this also rejects anything that is not audio.
      await run("ffmpeg", ["-y", "-loglevel", "error", "-protocol_whitelist", "file", "-i", raw, "-vn", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "44100", "-b:a", "128k", file], { timeout: 60000 });
      const probe = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
      const seconds = Number(probe.stdout.trim());
      if (!(seconds > 0.8 && seconds <= 60)) throw new Error(`Scene ${i + 1}: voiceover must be 0.8 to 60 seconds long.`);
      audio.push({ file, seconds, uri: `data:audio/mpeg;base64,${(await readFile(file)).toString("base64")}` });
    }
    const words = await align(input.scenes.map((s, i) => ({ audio: audio[i].file, script: s.script })));
    const capturedOn = new Date().toISOString().slice(0, 10);
    const scenes = [];
    for (const [i, scene] of input.scenes.entries()) {
      const url = new URL(scene.pageUrl);
      scenes.push({
        headline: scene.headline,
        pageLabel: `${url.hostname}${url.pathname}`,
        capturedOn,
        screenshot: await screenshot(scene.pageUrl, dir, `shot-${i}`, vertical),
        audio: audio[i].uri,
        words: words[i],
        durationInFrames: Math.ceil((audio[i].seconds + 0.35) * FPS),
        ...(scene.visual ? { visual: scene.visual } : {}),
      });
    }
    const template = (name: string) => readFile(path.join(process.cwd(), "templates/dev-signal", name), "utf8");
    const fonts = { display: await fontUri("Montserrat.ttf"), mono: await fontUri("JetBrainsMono.ttf") };
    return {
      title: input.title,
      compositionId: "Main",
      width: vertical ? 1080 : 1920,
      height: vertical ? 1920 : 1080,
      fps: FPS,
      durationInFrames: scenes.reduce((sum, s) => sum + s.durationInFrames, 0),
      entryFile: "/src/Video.tsx",
      files: {
        "/src/Video.tsx": await template("NarratedVideo.tsx"),
        "/src/devSignalTheme.ts": await template("devSignalTheme.ts"),
        "/src/components.tsx": await template("components.tsx"),
        "/src/data.ts": `export const SERIES = ${JSON.stringify(input.series)};\nexport const FONTS = ${JSON.stringify(fonts)};\nexport const SCENES = ${JSON.stringify(scenes)};\n`,
      },
      defaultProps: {},
      inputProps: {},
    };
  } finally {
    busy = false;
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}
