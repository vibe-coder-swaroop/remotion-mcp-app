from __future__ import annotations
import base64, binascii, json, os, re, secrets, shutil, subprocess, sys, threading, time, uuid
from pathlib import Path
from typing import Literal
from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field, model_validator

app = FastAPI(title="Remotion Python Engine Worker", version="1.0.0", docs_url=None, redoc_url=None)
bearer = HTTPBearer(auto_error=False)
DATA_DIR = Path(os.getenv("WORKER_DATA_DIR", str(Path(__file__).resolve().parent / "data" / "jobs"))); DATA_DIR.mkdir(parents=True, exist_ok=True)
MAX_AUDIO_BYTES = 20 * 1024 * 1024
MAX_ACTIVE = int(os.getenv("WORKER_MAX_ACTIVE_JOBS", "2"))
JOB_TTL_SECONDS = 6 * 60 * 60
jobs: dict[str, dict] = {}
lock = threading.RLock()

class JobRequest(BaseModel):
    engine: Literal["manim", "librosa"]
    scene_type: Literal["title_card", "equation", "number_line"] = "title_card"
    title: str = Field(default="Mathematical idea", max_length=120)
    text: str = Field(default="", max_length=240)
    equation: str = Field(default="", max_length=160)
    number_value: float = Field(default=1, ge=-5, le=5)
    audio_base64: str | None = Field(default=None, max_length=28 * 1024 * 1024)
    audio_format: Literal["wav", "mp3", "flac", "ogg", "m4a"] | None = None

    @model_validator(mode="after")
    def validate_engine_payload(self):
        if self.engine == "manim":
            if self.audio_base64 is not None or self.audio_format is not None:
                raise ValueError("Manim jobs cannot include audio payloads")
            if self.scene_type == "equation" and (not self.equation or not re.fullmatch(r"[A-Za-z0-9\s+\-=(){}\[\].,*/^_]{1,160}", self.equation)):
                raise ValueError("Equation must contain only plain math symbols and alphanumeric characters")
        else:
            if not self.audio_base64 or not self.audio_format:
                raise ValueError("Librosa jobs require audio_base64 and audio_format")
            if len(self.audio_base64) > ((MAX_AUDIO_BYTES + 2) // 3) * 4:
                raise ValueError("Audio payload exceeds the 20 MB limit")
        return self

def require_auth(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)):
    expected = os.getenv("WORKER_API_TOKEN", "")
    if len(expected) < 32:
        raise HTTPException(status_code=503, detail="Worker API token is not configured")
    if not credentials or credentials.scheme.lower() != "bearer" or not secrets.compare_digest(credentials.credentials, expected):
        raise HTTPException(status_code=401, detail="Unauthorized")

def job_dir(job_id: str) -> Path:
    return DATA_DIR / job_id

def cleanup_expired():
    now = time.time()
    with lock:
        expired = [key for key, job in jobs.items() if now - job["created_at"] > JOB_TTL_SECONDS]
        for key in expired:
            shutil.rmtree(job_dir(key), ignore_errors=True); jobs.pop(key, None)
        if len(jobs) > 100:
            oldest = sorted(jobs, key=lambda key: jobs[key]["created_at"])
            for key in oldest[:len(jobs) - 100]:
                shutil.rmtree(job_dir(key), ignore_errors=True); jobs.pop(key, None)

def update_job(job_id: str, **values):
    with lock:
        if job_id in jobs: jobs[job_id].update(values)

def build_manim_source(payload: dict) -> str:
    title = json.dumps(payload["title"], ensure_ascii=True)
    text = json.dumps(payload["text"], ensure_ascii=True)
    equation = payload["equation"]
    if not re.fullmatch(r"[A-Za-z0-9\s+\-=(){}\[\].,*/^_]{1,160}", equation or "x"):
        raise ValueError("Unsafe equation characters")
    equation_literal = json.dumps(equation, ensure_ascii=True)
    value = float(payload["number_value"])
    if payload["scene_type"] == "equation":
        body = f'''        heading = Text({title}, font_size=34)
        formula = MathTex({equation_literal}, font_size=56)
        self.play(Write(heading))
        self.play(Transform(heading, heading.copy().scale(0.65).to_edge(UP)))
        self.play(Write(formula))
        self.wait(2)
'''
    elif payload["scene_type"] == "number_line":
        body = f'''        heading = Text({title}, font_size=34).to_edge(UP)
        number_line = NumberLine(x_range=[-5, 5, 1], include_numbers=True, length=9)
        marker = Dot(number_line.n2p({value}), color=YELLOW, radius=0.12)
        label = MathTex({json.dumps(str(value))}, color=YELLOW).next_to(marker, UP)
        self.play(Write(heading), Create(number_line))
        self.play(FadeIn(marker), Write(label))
        self.wait(2)
'''
    else:
        body = f'''        heading = Text({title}, font_size=42)
        caption = Text({text}, font_size=26).next_to(heading, DOWN, buff=0.5)
        self.play(Write(heading))
        if {bool(payload["text"])}:
            self.play(FadeIn(caption))
        self.wait(2)
'''
    return "from manim import *\n\nclass GeneratedScene(Scene):\n    def construct(self):\n" + body

def run_manim(job_id: str, payload: dict, directory: Path) -> dict:
    scene_file = directory / "scene.py"; scene_file.write_text(build_manim_source(payload), encoding="utf-8")
    media_dir = directory / "media"
    env = {"PATH": os.getenv("PATH", "/usr/local/bin:/usr/bin:/bin"), "HOME": str(directory), "LANG": "C.UTF-8", "PYTHONNOUSERSITE": "1", "MPLCONFIGDIR": str(directory / ".mpl")}
    command = [sys.executable, "-m", "manim", "-ql", "--format", "mp4", "--media_dir", str(media_dir), str(scene_file), "GeneratedScene"]
    completed = subprocess.run(command, cwd=directory, env=env, capture_output=True, text=True, timeout=180, check=False)
    if completed.returncode != 0: raise RuntimeError((completed.stderr or completed.stdout or "Manim render failed")[-1200:])
    outputs = list(media_dir.rglob("GeneratedScene.mp4"))
    if not outputs: raise RuntimeError("Manim finished without producing an MP4")
    output_path = outputs[0]
    if output_path.stat().st_size > 200 * 1024 * 1024: raise RuntimeError("Rendered MP4 exceeds the 200 MB output limit")
    return {"output_kind": "video", "output_path": str(output_path), "file_name": f"manim-{job_id}.mp4", "result": {"engine": "manim", "scene_type": payload["scene_type"], "resolution": "Manim low-quality preview"}}

def run_librosa(job_id: str, payload: dict, directory: Path) -> dict:
    import librosa, numpy as np
    try: audio = base64.b64decode(payload["audio_base64"], validate=True)
    except (binascii.Error, ValueError): raise ValueError("audio_base64 is not valid base64")
    if not audio or len(audio) > MAX_AUDIO_BYTES: raise ValueError("Audio must be between 1 byte and 20 MB")
    audio_path = directory / ("input." + payload["audio_format"]); audio_path.write_bytes(audio)
    y, sr = librosa.load(str(audio_path), sr=22050, mono=True, duration=240)
    if y.size == 0: raise ValueError("Audio file contains no decodable samples")
    tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
    onset_frames = librosa.onset.onset_detect(y=y, sr=sr, backtrack=False)
    beat_times = librosa.frames_to_time(beat_frames, sr=sr).tolist()
    onset_times = librosa.frames_to_time(onset_frames, sr=sr).tolist()
    tempo_value = float(np.asarray(tempo).reshape(-1)[0])
    result = {"engine":"librosa", "sample_rate":int(sr), "duration_seconds":round(float(len(y)/sr),3), "tempo_bpm_estimate":round(tempo_value,2), "beat_times_seconds":[round(float(x),3) for x in beat_times[:5000]], "onset_times_seconds":[round(float(x),3) for x in onset_times[:5000]], "beat_count":len(beat_times), "onset_count":len(onset_times), "notes":["Tempo estimates can be half-time or double-time; review against the audio.","Onsets are not necessarily downbeats. Phrase boundaries require musical/contextual review.","Audio analysis is limited to the first 240 seconds."]}
    return {"output_kind":"json", "result":result, "file_name":None}

def run_job(job_id: str, payload: dict):
    directory = job_dir(job_id)
    try:
        update_job(job_id, status="running", progress=10); directory.mkdir(parents=True, exist_ok=True)
        output = run_manim(job_id, payload, directory) if payload["engine"] == "manim" else run_librosa(job_id, payload, directory)
        update_job(job_id, status="completed", progress=100, **output, completed_at=time.time())
    except subprocess.TimeoutExpired:
        update_job(job_id, status="failed", progress=100, error="Manim render exceeded the 180-second execution limit", completed_at=time.time())
    except Exception as exc:
        update_job(job_id, status="failed", progress=100, error=str(exc)[:1200], completed_at=time.time())

@app.get("/healthz")
def healthz(): return {"ok": True, "service": "python-engine-worker"}

@app.post("/v1/jobs", dependencies=[Depends(require_auth)])
def submit_job(request: JobRequest, background_tasks: BackgroundTasks):
    cleanup_expired()
    with lock:
        active = sum(1 for job in jobs.values() if job["status"] in ("queued", "running"))
        if active >= MAX_ACTIVE: raise HTTPException(status_code=429, detail="Worker is at its active job limit; retry later")
        job_id = str(uuid.uuid4())
        jobs[job_id] = {"job_id":job_id,"engine":request.engine,"status":"queued","progress":0,"created_at":time.time(),"output_kind":None,"file_name":None}
    background_tasks.add_task(run_job, job_id, request.model_dump())
    return {"job_id":job_id,"engine":request.engine,"status":"queued"}

@app.get("/v1/jobs/{job_id}", dependencies=[Depends(require_auth)])
def get_job(job_id: str):
    try: uuid.UUID(job_id)
    except ValueError: raise HTTPException(status_code=400, detail="Invalid job ID")
    with lock:
        job = jobs.get(job_id)
        if not job: raise HTTPException(status_code=404, detail="Job not found or expired")
        return {k:v for k,v in job.items() if k not in ("output_path","created_at","completed_at")}

@app.get("/v1/jobs/{job_id}/output", dependencies=[Depends(require_auth)])
def get_output(job_id: str):
    with lock:
        job = jobs.get(job_id)
        if not job or job.get("status") != "completed": raise HTTPException(status_code=404, detail="Completed output not found")
        if job.get("output_kind") == "json": return JSONResponse(job["result"])
        path = Path(job.get("output_path", ""))
        if not path.is_file() or path.stat().st_size > 200 * 1024 * 1024: raise HTTPException(status_code=404, detail="Output file is missing or exceeds the size limit")
        return FileResponse(path, media_type="video/mp4", filename=job.get("file_name") or "manim-render.mp4")
