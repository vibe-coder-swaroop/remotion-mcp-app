"""Lightweight serverless librosa-only FastAPI worker for Vercel Python Functions."""
from __future__ import annotations

import base64
import binascii
import json
import os
import secrets
import shutil
import time
import uuid
from pathlib import Path
from typing import Literal

# Writable caches for read-only serverless filesystem (must precede librosa/numba imports)
os.environ.setdefault("NUMBA_CACHE_DIR", "/tmp/numba_cache")
os.environ.setdefault("MPLCONFIGDIR", "/tmp/matplotlib")
os.environ.setdefault("LIBROSA_CACHE_DIR", "/tmp/librosa_cache")

import librosa
import numpy as np
import soundfile as sf
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.responses import FileResponse, JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, Field, model_validator

MAX_AUDIO_BYTES = 20 * 1024 * 1024
JOB_ROOT = Path("/tmp/librosa-jobs")
JOB_TTL_SECONDS = 3600
HOP = 512

app = FastAPI(
    title="Remotion Librosa Worker",
    version="1.0.0",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)
bearer = HTTPBearer(auto_error=False)

Feature = Literal["rms", "silence", "spectral", "spectrogram", "mfcc", "chroma", "segments"]


class AudioProcess(BaseModel):
    model_config = ConfigDict(extra="forbid")
    time_stretch: float = Field(default=1, ge=0.5, le=2)
    pitch_steps: float = Field(default=0, ge=-12, le=12)
    trim_silence_db: float | None = Field(default=None, ge=10, le=80)
    normalize: bool = False


class JobRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    engine: Literal["manim", "librosa"]
    audio_base64: str | None = Field(default=None, max_length=28 * 1024 * 1024)
    audio_format: Literal["wav", "mp3", "flac", "ogg", "m4a"] | None = None
    operation: Literal["analyze", "process"] = "analyze"
    features: list[Feature] = Field(default_factory=lambda: ["rms", "silence", "segments"], max_length=7)
    max_seconds: int = Field(default=240, ge=1, le=600)
    process: AudioProcess = Field(default_factory=AudioProcess)

    @model_validator(mode="after")
    def validate_librosa(self):
        if self.engine != "librosa":
            raise ValueError("This serverless worker supports engine='librosa' only (Manim requires the Docker worker).")
        if not self.audio_base64 or not self.audio_format:
            raise ValueError("Librosa jobs require audio_base64 and audio_format.")
        if self.audio_format == "m4a" and not shutil.which("ffmpeg"):
            raise ValueError("m4a input needs ffmpeg, which is unavailable on Vercel serverless; convert to wav, mp3, flac, or ogg.")
        if len(self.audio_base64) > ((MAX_AUDIO_BYTES + 2) // 3) * 4:
            raise ValueError("Audio payload exceeds the 20 MB limit.")
        return self


def require_auth(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)):
    expected = os.getenv("WORKER_API_TOKEN", "")
    if len(expected) < 32:
        raise HTTPException(status_code=503, detail="WORKER_API_TOKEN is not configured (needs 32+ characters)")
    if (
        not credentials
        or credentials.scheme.lower() != "bearer"
        or not secrets.compare_digest(credentials.credentials.encode(), expected.encode())
    ):
        raise HTTPException(status_code=401, detail="Unauthorized")


def _prune_old_jobs() -> None:
    if not JOB_ROOT.exists():
        return
    cutoff = time.time() - JOB_TTL_SECONDS
    for entry in JOB_ROOT.iterdir():
        try:
            if entry.stat().st_mtime < cutoff:
                shutil.rmtree(entry, ignore_errors=True)
        except OSError:
            pass


def _series(values: np.ndarray, times: np.ndarray, points: int = 400) -> dict:
    length = min(len(values), len(times))
    if length == 0:
        return {"times_seconds": [], "values": []}
    n = min(points, length)
    idx = np.linspace(0, length, n + 1).astype(int)
    return {
        "times_seconds": [round(float(times[a]), 3) for a, b in zip(idx, idx[1:]) if b > a],
        "values": [round(float(np.mean(values[a:b])), 5) for a, b in zip(idx, idx[1:]) if b > a],
    }


def _rounded(values: np.ndarray, digits: int = 3) -> list[float]:
    return [round(float(v), digits) for v in np.asarray(values).reshape(-1)[:5000]]


def _run_librosa(source: Path, work: Path, req: JobRequest) -> tuple[str, str | None, dict]:
    info = sf.info(str(source))
    if req.operation == "process":
        p = req.process
        y, sr = librosa.load(str(source), sr=None, mono=False, duration=req.max_seconds)
        before = y.shape[-1] / sr
        applied: list[str] = []
        if p.trim_silence_db:
            _, (a, b) = librosa.effects.trim(y, top_db=p.trim_silence_db)
            y = y[..., a:b]
            applied.append("trim_silence")
        if p.time_stretch != 1:
            y = librosa.effects.time_stretch(y, rate=p.time_stretch)
            applied.append("time_stretch")
        if p.pitch_steps:
            y = librosa.effects.pitch_shift(y, sr=sr, n_steps=p.pitch_steps)
            applied.append("pitch_shift")
        if p.normalize and np.max(np.abs(y)) > 0:
            y = librosa.util.normalize(y, axis=None) * 0.98
            applied.append("normalize")
        if not y.size:
            raise ValueError("Nothing is left of the audio after processing.")
        out_path = work / "processed.wav"
        sf.write(str(out_path), y.T, sr, subtype="PCM_16")
        result = {
            "engine": "librosa",
            "version": librosa.__version__,
            "applied": applied,
            "sample_rate": sr,
            "channels": 1 if y.ndim == 1 else y.shape[0],
            "input_seconds": round(before, 3),
            "duration_seconds": round(y.shape[-1] / sr, 3),
        }
        return "audio", "processed.wav", result

    want = set(req.features)
    y, sr = librosa.load(str(source), sr=22050, mono=True, duration=req.max_seconds)
    if not y.size:
        raise ValueError("Audio file contains no decodable samples.")
    duration = len(y) / sr
    silent = float(np.max(np.abs(y))) < 1e-4

    env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=HOP)
    times = librosa.times_like(env, sr=sr, hop_length=HOP)
    if silent:
        tempo, beats, onsets = 0.0, np.array([], int), np.array([], int)
    else:
        tempo_arr, beats = librosa.beat.beat_track(onset_envelope=env, sr=sr, hop_length=HOP)
        tempo = float(np.atleast_1d(tempo_arr)[0])
        onsets = librosa.onset.onset_detect(onset_envelope=env, sr=sr, hop_length=HOP)
    bt = librosa.frames_to_time(beats, sr=sr, hop_length=HOP)
    peak = float(env.max()) or 1.0

    result: dict = {
        "engine": "librosa",
        "version": librosa.__version__,
        "sample_rate": sr,
        "source_sample_rate": info.samplerate,
        "source_channels": info.channels,
        "source_duration_seconds": round(info.duration, 3),
        "duration_seconds": round(duration, 3),
        "truncated": info.duration > duration + 0.05,
        "tempo_bpm_estimate": round(tempo, 2),
        "beat_times_seconds": _rounded(bt),
        "beat_strengths": _rounded(env[beats] / peak) if len(beats) else [],
        "onset_times_seconds": _rounded(librosa.frames_to_time(onsets, sr=sr, hop_length=HOP)),
        "beat_count": len(beats),
        "onset_count": len(onsets),
        "notes": [
            "Tempo estimates can be half-time or double-time.",
            "Beats carry no bar position: downbeats are not detected.",
        ],
    }
    if len(bt) > 2:
        result["tempo_bpm_from_intervals"] = round(60 / float(np.median(np.diff(bt))), 2)

    need_stft = bool(want & {"rms", "spectral", "chroma", "segments", "mfcc", "spectrogram"})
    S = np.abs(librosa.stft(y, hop_length=HOP)) if need_stft else None
    rms = librosa.feature.rms(S=S)[0] if S is not None else None
    if "rms" in want and rms is not None:
        result["rms"] = _series(rms, times)
    if "silence" in want:
        result["non_silent_intervals_seconds"] = (
            []
            if silent
            else [[round(a / sr, 3), round(b / sr, 3)] for a, b in librosa.effects.split(y, top_db=40)][:1000]
        )
    if S is not None and rms is not None:
        mel = librosa.feature.melspectrogram(S=S**2, sr=sr)
        mfcc = librosa.feature.mfcc(S=librosa.power_to_db(mel, ref=np.max), n_mfcc=13)
        chroma = librosa.feature.chroma_stft(S=S**2, sr=sr)
        if "spectral" in want:
            result["spectral"] = {
                "centroid_hz": _series(librosa.feature.spectral_centroid(S=S, sr=sr)[0], times, 200),
                "rolloff_hz": _series(librosa.feature.spectral_rolloff(S=S, sr=sr)[0], times, 200),
            }
        if "spectrogram" in want:
            db = librosa.power_to_db(librosa.feature.melspectrogram(S=S**2, sr=sr, n_mels=32), ref=np.max)
            idx = np.linspace(0, db.shape[1], min(200, db.shape[1]) + 1).astype(int)
            result["mel_spectrogram_db"] = {
                "bands": 32,
                "times_seconds": _rounded(times[idx[:-1]]),
                "frames": [[round(float(v), 1) for v in db[:, a:b].mean(axis=1)] for a, b in zip(idx, idx[1:])],
            }
        if "mfcc" in want:
            result["mfcc"] = {"mean": _rounded(mfcc.mean(1), 2), "std": _rounded(mfcc.std(1), 2)}
        if "chroma" in want:
            result["chroma"] = {
                "pitch_classes": ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"],
                "mean": _rounded(chroma.mean(1)),
            }
        if "segments" in want:
            feats = np.vstack([librosa.util.normalize(mfcc, axis=1), chroma, 3 * rms[None, :] / (rms.max() or 1)])
            sync = beats if len(beats) > 8 else np.arange(0, feats.shape[1], max(1, sr // HOP // 2))
            blocks = librosa.util.sync(feats, sync)
            starts = np.concatenate([[0.0], librosa.frames_to_time(sync, sr=sr, hop_length=HOP)])[: blocks.shape[1]]
            k = int(np.clip(round(duration / 12), 1, 16))
            k = min(k, blocks.shape[1])
            bounds = (
                [0.0, *[float(starts[i]) for i in librosa.segment.agglomerative(blocks, k) if starts[i] > 0.5]]
                if k > 1
                else [0.0]
            )
            ends = [*bounds[1:], duration]

            def level(a: float, b: float) -> float:
                mask = (times[: len(rms)] >= a) & (times[: len(rms)] < b)
                return float(rms[mask].mean()) if b - a > 0.05 and np.any(mask) else 0.0

            top = max(level(a, b) for a, b in zip(bounds, ends)) or 1.0
            result["segments"] = [
                {"start_seconds": round(a, 3), "end_seconds": round(b, 3), "energy": round(level(a, b) / top, 3)}
                for a, b in zip(bounds, ends)
            ]
    return "json", None, result


def _load_job(job_id: str) -> dict:
    meta_path = JOB_ROOT / job_id / "meta.json"
    if not meta_path.is_file():
        raise HTTPException(status_code=404, detail="Job not found or expired on serverless instance.")
    return json.loads(meta_path.read_text())


@app.get("/")
def root():
    return {"ok": True, "service": "librosa-worker", "runtime": "vercel", "version": librosa.__version__}


@app.get("/healthz")
def healthz():
    return {"ok": True, "service": "librosa-worker", "runtime": "vercel"}


@app.get("/v1/capabilities", dependencies=[Depends(require_auth)])
def capabilities():
    return {
        "sandbox": {
            "available": True,
            "detail": "librosa-only serverless worker (no arbitrary Python execution)",
        },
        "engines": {
            "manim": {
                "available": False,
                "detail": "Not installed on Vercel librosa-only worker; use Docker worker/ for ManimCE.",
            },
            "librosa": {
                "available": True,
                "version": librosa.__version__,
                "m4a": bool(shutil.which("ffmpeg")),
                "operations": ["analyze", "process"],
                "max_audio_mb": MAX_AUDIO_BYTES >> 20,
            },
        },
    }


_WARMED = False


@app.post("/v1/warmup", dependencies=[Depends(require_auth)])
def warmup():
    """Pre-warm librosa + numba JIT kernels on a tiny in-memory signal."""
    global _WARMED
    if _WARMED:
        return {
            "ok": True,
            "service": "librosa-worker",
            "runtime": "vercel",
            "version": librosa.__version__,
            "warmed": True,
            "already_warm": True,
            "warmup_ms": 0,
        }
    t0 = time.perf_counter()
    sr = 22050
    t = np.linspace(0.0, 1.0, sr, endpoint=False, dtype=np.float32)
    # Tiny dual-click pulse so onset/beat/STFT JIT paths execute cleanly
    y = (np.exp(-((t % 0.5) * 40.0)) * np.sin(2.0 * np.pi * 440.0 * t)).astype(np.float32)
    env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=HOP)
    librosa.beat.beat_track(onset_envelope=env, sr=sr, hop_length=HOP)
    librosa.onset.onset_detect(onset_envelope=env, sr=sr, hop_length=HOP)
    np.abs(librosa.stft(y, hop_length=HOP))
    _WARMED = True
    return {
        "ok": True,
        "service": "librosa-worker",
        "runtime": "vercel",
        "version": librosa.__version__,
        "warmed": True,
        "already_warm": False,
        "warmup_ms": int((time.perf_counter() - t0) * 1000),
    }


@app.post("/v1/jobs", dependencies=[Depends(require_auth)])
def submit_job(request: JobRequest):
    _prune_old_jobs()
    try:
        audio = base64.b64decode(request.audio_base64 or "", validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(status_code=400, detail="audio_base64 is not valid base64")
    if not 0 < len(audio) <= MAX_AUDIO_BYTES:
        raise HTTPException(status_code=400, detail="Audio must be between 1 byte and 20 MB")

    job_id = str(uuid.uuid4())
    work = JOB_ROOT / job_id
    work.mkdir(parents=True, exist_ok=True)
    source = work / f"input.{request.audio_format}"
    source.write_bytes(audio)

    try:
        output_kind, file_name, result = _run_librosa(source, work, request)
    except HTTPException:
        shutil.rmtree(work, ignore_errors=True)
        raise
    except Exception as exc:
        shutil.rmtree(work, ignore_errors=True)
        raise HTTPException(status_code=400, detail=f"librosa failed: {exc}")
    finally:
        source.unlink(missing_ok=True)

    meta = {
        "job_id": job_id,
        "engine": "librosa",
        "status": "completed",
        "stage": "completed",
        "progress": 100,
        "output_kind": output_kind,
        "file_name": file_name,
        "files": [{"name": file_name, "media_type": "audio/wav", "index": 0}] if file_name else [],
        "result": result,
    }
    (work / "meta.json").write_text(json.dumps(meta))
    return meta


@app.get("/v1/jobs/{job_id}", dependencies=[Depends(require_auth)])
def get_job(job_id: uuid.UUID):
    return _load_job(str(job_id))


@app.post("/v1/jobs/{job_id}/cancel", dependencies=[Depends(require_auth)])
def cancel_job(job_id: uuid.UUID):
    return _load_job(str(job_id))


@app.get("/v1/jobs/{job_id}/output", dependencies=[Depends(require_auth)])
def get_output(job_id: uuid.UUID, index: int = Query(default=0, ge=0, le=100)):
    meta = _load_job(str(job_id))
    if meta["output_kind"] == "json":
        return JSONResponse(meta["result"])
    if index != 0 or not meta.get("file_name"):
        raise HTTPException(status_code=404, detail="Completed output not found")
    path = JOB_ROOT / str(job_id) / meta["file_name"]
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Output file is missing or expired")
    return FileResponse(path, media_type="audio/wav", filename=meta["file_name"])
