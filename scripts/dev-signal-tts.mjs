#!/usr/bin/env node
/**
 * Dev Signal (@DevSignal_yt) locked Gemini TTS generator.
 * Reads skills/dev-signal/voice-profile.json so every video uses the exact
 * same model, voice, languageCode, speechMetadata.style, and ffmpeg mastering.
 *
 * Usage:
 *   node scripts/dev-signal-tts.mjs --text "Hook line here" --out /tmp/s1.mp3
 *   node scripts/dev-signal-tts.mjs --scenes scenes.json --out-dir ./out
 *   node scripts/dev-signal-tts.mjs --text "Dry run check" --dry-run
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROFILE_PATH = path.resolve(__dirname, "../skills/dev-signal/voice-profile.json");
const profile = JSON.parse(fs.readFileSync(PROFILE_PATH, "utf8"));

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--dry-run") {
      args.dryRun = true;
    } else if (k.startsWith("--")) {
      args[k.slice(2)] = argv[++i];
    }
  }
  return args;
}

function resolveFfmpeg() {
  const bundledDir = path.resolve(__dirname, "../node_modules/@remotion/compositor-linux-x64-gnu");
  const bundledBin = path.join(bundledDir, "ffmpeg");
  if (fs.existsSync(bundledBin)) {
    return {
      bin: bundledBin,
      env: { ...process.env, LD_LIBRARY_PATH: `${bundledDir}:${process.env.LD_LIBRARY_PATH || ""}` },
    };
  }
  return { bin: "ffmpeg", env: process.env };
}

function buildPayload(text) {
  return {
    contents: [
      {
        parts: [
          {
            text,
            speechMetadata: { ...profile.request.speechMetadata },
          },
        ],
      },
    ],
    generationConfig: structuredClone(profile.request.generationConfig),
  };
}

function extractAudioPart(body) {
  const parts = body?.candidates?.[0]?.content?.parts || [];
  for (const p of parts) {
    if (p?.inlineData?.data && String(p.inlineData.mimeType || "").startsWith("audio/")) {
      return { data: p.inlineData.data, mimeType: p.inlineData.mimeType };
    }
  }
  throw new Error(`No audio inlineData returned from ${profile.lockedModel}`);
}

async function synthesizeOne(text, outPath, { atempo, apiKey, ffmpeg }) {
  const [minT, maxT] = profile.postProcessing.atempoBounds;
  const clampedTempo = Math.min(maxT, Math.max(minT, Number(atempo ?? profile.postProcessing.defaultAtempo)));
  const url = profile.endpoint.replace("{model}", profile.lockedModel);
  const tmpRaw = `${outPath}.raw`;
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });

  let buf, mimeType = "audio/wav";
  if (fs.existsSync(tmpRaw) && fs.statSync(tmpRaw).size > 1000) {
    buf = fs.readFileSync(tmpRaw);
  } else {
    let body, ok = false;
    for (let attempt = 1; attempt <= 3; attempt++) {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(buildPayload(text)),
      });
      body = await res.json();
      if (res.ok) { ok = true; break; }
      if (![429, 500, 502, 503, 504].includes(res.status) || attempt === 3) {
        // Strictly no silent fallback to a different model — keeps the brand voice locked.
        throw new Error(`${profile.lockedModel} HTTP ${res.status}: ${JSON.stringify(body).slice(0, 400)}`);
      }
      await new Promise((r) => setTimeout(r, 4000 * attempt));
    }
    if (!ok) throw new Error(`${profile.lockedModel} failed after retries`);
    const extracted = extractAudioPart(body);
    mimeType = extracted.mimeType;
    buf = Buffer.from(extracted.data, "base64");
    fs.writeFileSync(tmpRaw, buf);
  }

  const isWav = buf.subarray(0, 4).toString("ascii") === "RIFF" || mimeType.includes("wav");
  const filter = profile.postProcessing.ffmpegFilterChain.replace("{atempo}", clampedTempo.toFixed(3));
  const inputArgs = isWav ? ["-i", tmpRaw] : ["-f", "s16le", "-ar", "24000", "-ac", "1", "-i", tmpRaw];
  execFileSync(
    ffmpeg.bin,
    [
      "-y", "-loglevel", "error",
      ...inputArgs,
      "-vn",
      "-filter:a", filter,
      "-ac", String(profile.postProcessing.channels),
      "-ar", String(profile.postProcessing.sampleRate),
      "-b:a", profile.postProcessing.bitrate,
      outPath,
    ],
    { env: ffmpeg.env }
  );
  fs.unlinkSync(tmpRaw);
  return { outPath, model: profile.lockedModel, voice: profile.request.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig?.voiceName, atempo: clampedTempo };
}

const args = parseArgs(process.argv.slice(2));
if (args.dryRun) {
  const sampleText = args.text || "Dev Signal brand voice check.";
  console.log(JSON.stringify({
    lockedModel: profile.lockedModel,
    allowFallbackModels: profile.allowFallbackModels,
    endpoint: profile.endpoint.replace("{model}", profile.lockedModel),
    apiKeyEnv: profile.apiKeyEnv,
    postProcessing: profile.postProcessing,
    payload: buildPayload(sampleText),
  }, null, 2));
  process.exit(0);
}

const apiKey = process.env[profile.apiKeyEnv];
if (!apiKey) {
  throw new Error(`Missing ${profile.apiKeyEnv} in environment`);
}
const ffmpeg = resolveFfmpeg();

if (args.scenes) {
  const scenes = JSON.parse(fs.readFileSync(args.scenes, "utf8"));
  const outDir = args["out-dir"] || "./tts-out";
  const results = [];
  for (let i = 0; i < scenes.length; i++) {
    const text = typeof scenes[i] === "string" ? scenes[i] : scenes[i].script;
    const outPath = path.join(outDir, `scene-${i + 1}.mp3`);
    results.push(await synthesizeOne(text, outPath, { atempo: args.atempo, apiKey, ffmpeg }));
  }
  console.log(JSON.stringify(results, null, 2));
} else if (args.text && args.out) {
  console.log(JSON.stringify(await synthesizeOne(args.text, args.out, { atempo: args.atempo, apiKey, ffmpeg }), null, 2));
} else {
  console.error("Usage: node scripts/dev-signal-tts.mjs (--text <str> --out <file.mp3> | --scenes <file.json> --out-dir <dir> | --dry-run)");
  process.exit(1);
}
