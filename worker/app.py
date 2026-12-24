"""HTTP front of the Python engine worker: authentication, validation and the job API."""
from __future__ import annotations
import json, logging, os, secrets, uuid
from pathlib import Path
from typing import Annotated, Literal
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.responses import FileResponse, JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, Field, model_validator
import sandbox
from engines import librosa as librosa_engine, manim as manim_engine
from engines.manim.templates import safe_equation, safe_function
from jobs import JobStore



class JsonLog(logging.Formatter):
    def format(self, record):
        try: message = json.loads(record.getMessage())
        except ValueError: message = record.getMessage()
        return json.dumps({"time": self.formatTime(record), "level": record.levelname, "logger": record.name, "message": message, **({"exception": self.formatException(record.exc_info)} if record.exc_info else {})})


handler = logging.StreamHandler(); handler.setFormatter(JsonLog())
logging.basicConfig(level=os.getenv("WORKER_LOG_LEVEL", "INFO"), handlers=[handler])
app = FastAPI(title="Remotion Python Engine Worker", version="2.0.0", docs_url=None, redoc_url=None, openapi_url=None)
bearer = HTTPBearer(auto_error=False)
DATA_DIR = Path(os.getenv("WORKER_DATA_DIR", str(Path(__file__).resolve().parent / "data" / "jobs")))
MAX_AUDIO_BYTES = librosa_engine.MAX_AUDIO_BYTES
store = JobStore(DATA_DIR, {"manim": manim_engine.run, "librosa": librosa_engine.run}, max_active=int(os.getenv("WORKER_MAX_ACTIVE_JOBS", "2")))


class Strict(BaseModel): model_config = ConfigDict(extra="forbid")


class ManimRender(Strict):
    width: int = Field(default=1280, ge=128, le=3840, multiple_of=2)
    height: int = Field(default=720, ge=128, le=2160, multiple_of=2)
    fps: int = Field(default=30, ge=5, le=60)
    format: Literal["mp4", "webm", "mov", "gif"] = "mp4"
    transparent: bool = False
    timeout: int = Field(default=300, ge=10, le=900)

    @model_validator(mode="after")
    def alpha_needs_container(self):
        if self.transparent and self.format not in ("mov", "webm"): raise ValueError("Transparent output needs format mov or webm")
        return self


class AudioProcess(Strict):
    time_stretch: float = Field(default=1, ge=0.5, le=2)
    pitch_steps: float = Field(default=0, ge=-12, le=12)
    trim_silence_db: float | None = Field(default=None, ge=10, le=80)
    normalize: bool = False


Feature = Literal["rms", "silence", "spectral", "spectrogram", "mfcc", "chroma", "segments"]


class JobRequest(Strict):
    engine: Literal["manim", "librosa"]
    scene_type: Literal["title_card", "equation", "equation_steps", "number_line", "function_plot", "vector_field", "geometry"] = "title_card"
    title: str = Field(default="Mathematical idea", max_length=120)
    text: str = Field(default="", max_length=240)
    equation: str = Field(default="", max_length=400)
    steps: list[Annotated[str, Field(max_length=400)]] = Field(default_factory=list, max_length=12)
    number_value: float = Field(default=1, ge=-5, le=5)
    expression: str = Field(default="", max_length=160)
    x_range: tuple[float, float] = (-5, 5)
    field: Literal["inward", "outward", "rotation"] = "inward"
    source: str | None = Field(default=None, max_length=200_000, description="Complete Manim Python file; always sandboxed")
    scenes: list[Annotated[str, Field(pattern=r"^[A-Za-z_]\w{0,80}$")]] = Field(default_factory=list, max_length=20)
    combine: bool = True
    render: ManimRender = Field(default_factory=ManimRender)
    audio_base64: str | None = Field(default=None, max_length=28 * 1024 * 1024)
    audio_format: Literal["wav", "mp3", "flac", "ogg", "m4a"] | None = None
    operation: Literal["analyze", "process"] = "analyze"
    features: list[Feature] = Field(default_factory=lambda: ["rms", "silence", "segments"], max_length=7)
    max_seconds: int = Field(default=240, ge=1, le=600)
    process: AudioProcess = Field(default_factory=AudioProcess)

    @model_validator(mode="after")
    def validate_engine_payload(self):
        if self.engine == "manim":
            if self.audio_base64 is not None or self.audio_format is not None: raise ValueError("Manim jobs cannot include audio payloads")
            if self.source is None:
                if self.scene_type == "equation" and not safe_equation(self.equation): raise ValueError("Equation is empty or uses a disallowed TeX command")
                if self.scene_type == "equation_steps" and (len(self.steps) < 2 or not all(map(safe_equation, self.steps))): raise ValueError("equation_steps needs 2-12 valid equations")
                if self.scene_type == "function_plot" and not safe_function(self.expression): raise ValueError("Expression must be a function of x using + - * / **, sin, cos, tan, exp, log, sqrt, abs and pi")
                if self.scene_type == "function_plot" and not (-1000 <= self.x_range[0] < self.x_range[1] <= 1000): raise ValueError("x_range must be increasing and within -1000..1000")
        else:
            if self.source is not None: raise ValueError("Librosa jobs do not accept source code")
            if not self.audio_base64 or not self.audio_format: raise ValueError("Librosa jobs require audio_base64 and audio_format")
            if len(self.audio_base64) > ((MAX_AUDIO_BYTES + 2) // 3) * 4: raise ValueError("Audio payload exceeds the 20 MB limit")
        return self


def require_auth(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)):
    expected = os.getenv("WORKER_API_TOKEN", "")
    if len(expected) < 32: raise HTTPException(status_code=503, detail="Worker API token is not configured")
    if not credentials or credentials.scheme.lower() != "bearer" or not secrets.compare_digest(credentials.credentials.encode(), expected.encode()):
        raise HTTPException(status_code=401, detail="Unauthorized")


def found(value, detail="Job not found or expired"):
    if value is None: raise HTTPException(status_code=404, detail=detail)
    return value


@app.get("/healthz")
def healthz(): return {"ok": True, "service": "python-engine-worker"}


@app.get("/v1/capabilities", dependencies=[Depends(require_auth)])
def capabilities():
    ok, detail = sandbox.available()
    return {"sandbox": {"available": ok, "detail": detail}, "engines": {"manim": manim_engine.capabilities(), "librosa": librosa_engine.capabilities()}}


@app.post("/v1/jobs", dependencies=[Depends(require_auth)])
def submit_job(request: JobRequest):
    ok, detail = sandbox.available()
    if not ok: raise HTTPException(status_code=503, detail=f"Jobs are disabled because this host cannot sandbox them: {detail}")
    try: return store.submit(request.engine, request.model_dump())
    except OverflowError as exc: raise HTTPException(status_code=429, detail=str(exc))


@app.get("/v1/jobs/{job_id}", dependencies=[Depends(require_auth)])
def get_job(job_id: uuid.UUID): return found(store.public(str(job_id)))


@app.post("/v1/jobs/{job_id}/cancel", dependencies=[Depends(require_auth)])
def cancel_job(job_id: uuid.UUID): return found(store.cancel(str(job_id)))


@app.get("/v1/jobs/{job_id}/output", dependencies=[Depends(require_auth)])
def get_output(job_id: uuid.UUID, index: int = Query(default=0, ge=0, le=100)):
    job = found(store.public(str(job_id)))
    if job["status"] == "completed" and job["output_kind"] == "json": return JSONResponse(job["result"])
    item = found(store.output(str(job_id), index), "Completed output not found")
    if not Path(item["path"]).is_file(): raise HTTPException(status_code=404, detail="Output file is missing")
    return FileResponse(item["path"], media_type=item["media_type"], filename=item["name"])
