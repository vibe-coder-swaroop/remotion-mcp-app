"""librosa adapter. Decoding and analysis of untrusted audio happens in the sandboxed runner process."""
from __future__ import annotations
import base64, binascii, json, shutil, sys
from importlib.metadata import PackageNotFoundError, version
from pathlib import Path
from engines import output

MAX_AUDIO_BYTES = 20 * 1024 * 1024


def capabilities() -> dict:
    try: installed = version("librosa")
    except PackageNotFoundError: installed = None
    return {"available": installed is not None, "version": installed, "m4a": bool(shutil.which("ffmpeg")), "operations": ["analyze", "process"], "max_audio_mb": MAX_AUDIO_BYTES >> 20}


def run(store, job_id: str, payload: dict, work: Path) -> dict:
    try: audio = base64.b64decode(payload["audio_base64"], validate=True)
    except (binascii.Error, ValueError): raise ValueError("audio_base64 is not valid base64")
    if not 0 < len(audio) <= MAX_AUDIO_BYTES: raise ValueError("Audio must be between 1 byte and 20 MB")
    source = work / f"input.{payload['audio_format']}"; source.write_bytes(audio)
    if payload["audio_format"] == "m4a":   # libsndfile cannot read AAC
        if not shutil.which("ffmpeg"): raise ValueError("m4a input needs ffmpeg on the worker")
        store.execute(job_id, [shutil.which("ffmpeg"), "-y", "-loglevel", "error", "-i", source.name, "-t", str(payload["max_seconds"]), "input.wav"], timeout=60, memory_mb=2048)
        source = work / "input.wav"
    (work / "request.json").write_text(json.dumps({"source": source.name, **{k: payload[k] for k in ("operation", "features", "max_seconds", "process")}}))
    store.execute(job_id, [sys.executable, str(Path(__file__).with_name("runner.py"))], timeout=300, memory_mb=6144)
    result = json.loads((work / "result.json").read_text())
    if payload["operation"] == "process":
        file = output(work / "processed.wav", "processed.wav", "audio/wav")
        return {"output_kind": "audio", "file_name": file["name"], "outputs": [file], "result": result}
    return {"output_kind": "json", "file_name": None, "outputs": [], "result": result}
