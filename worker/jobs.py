"""Persistent job queue. One JSON file per job; engine work always runs in a sandboxed child process group."""
from __future__ import annotations
import json, logging, os, re, shutil, signal, subprocess, threading, time, uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Callable
import sandbox

log = logging.getLogger("worker.jobs")
ACTIVE = ("queued", "running")
PRIVATE = {"payload", "outputs", "pid"}


class EngineError(Exception):
    """A deterministic failure: retrying the same input would fail again."""


class Cancelled(Exception): ...


class JobStore:
    def __init__(self, root: Path, runners: dict[str, Callable], *, max_active: int = 2, max_queued: int = 20, ttl: int = 6 * 3600, max_attempts: int = 2):
        self.root, self.runners, self.max_active, self.max_queued, self.ttl, self.max_attempts = root, runners, max_active, max_queued, ttl, max_attempts
        self.lock, self.jobs, self.procs = threading.RLock(), {}, {}
        self.pool = ThreadPoolExecutor(max_workers=max_active, thread_name_prefix="job")
        root.mkdir(parents=True, exist_ok=True)
        self._recover()

    def dir(self, job_id: str) -> Path: return self.root / job_id
    def workspace(self, job_id: str) -> Path: return self.dir(job_id) / "work"

    def _save(self, job: dict) -> None:
        path = self.dir(job["job_id"]) / "job.json"; path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(".tmp"); tmp.write_text(json.dumps(job)); tmp.replace(path)

    def _recover(self) -> None:
        for path in self.root.glob("*/job.json"):
            try: job = json.loads(path.read_text())
            except (OSError, ValueError): continue
            self.jobs[job["job_id"]] = job
            if job["status"] in ACTIVE:   # the worker stopped while this job was pending
                if job["attempts"] >= self.max_attempts: self.update(job["job_id"], status="failed", error="The worker restarted while this job was running", completed_at=time.time())
                else: self.update(job["job_id"], status="queued", progress=0); self.pool.submit(self._run, job["job_id"])

    def update(self, job_id: str, **values) -> None:
        with self.lock:
            job = self.jobs.get(job_id)
            if job: job.update(values, updated_at=time.time()); self._save(job)

    def cleanup(self) -> None:
        with self.lock:
            for key, job in list(self.jobs.items()):
                if job["status"] not in ACTIVE and time.time() - job["updated_at"] > self.ttl:
                    self.jobs.pop(key); shutil.rmtree(self.dir(key), ignore_errors=True)

    def submit(self, engine: str, payload: dict) -> dict:
        self.cleanup()
        with self.lock:
            if sum(j["status"] in ACTIVE for j in self.jobs.values()) >= self.max_active + self.max_queued: raise OverflowError("The job queue is full; retry later")
            now = time.time()
            job = dict(job_id=str(uuid.uuid4()), engine=engine, status="queued", progress=0, stage="queued", attempts=0, created_at=now, updated_at=now,
                       output_kind=None, file_name=None, error=None, payload=payload, outputs=[])
            self.jobs[job["job_id"]] = job; self._save(job)
        self.pool.submit(self._run, job["job_id"])
        return self.public(job["job_id"])

    def public(self, job_id: str) -> dict | None:
        with self.lock:
            job = self.jobs.get(job_id)
            if not job: return None
            if job["status"] == "running":
                try: job.update(json.loads((self.workspace(job_id) / "progress.json").read_text()))
                except (OSError, ValueError): pass
            view = {k: v for k, v in job.items() if k not in PRIVATE}
            view["files"] = [{"index": i, "name": o["name"], "media_type": o["media_type"], "bytes": o["bytes"], "sha256": o["sha256"]} for i, o in enumerate(job["outputs"])]
            return view

    def output(self, job_id: str, index: int) -> dict | None:
        with self.lock:
            job = self.jobs.get(job_id)
            if not job or job["status"] != "completed" or not 0 <= index < len(job["outputs"]): return None
            return job["outputs"][index]

    def cancel(self, job_id: str) -> dict | None:
        with self.lock:
            job = self.jobs.get(job_id)
            if not job: return None
            if job["status"] in ACTIVE:
                self.update(job_id, status="cancelled", stage="cancelled", completed_at=time.time())
                self._kill(self.procs.get(job_id))
        return self.public(job_id)

    @staticmethod
    def _kill(proc) -> None:
        if proc and proc.poll() is None:
            try: os.killpg(proc.pid, signal.SIGKILL)
            except ProcessLookupError: pass

    def execute(self, job_id: str, argv: list[str], *, timeout: int, memory_mb: int, env: dict | None = None, file_mb: int = 200) -> str:
        """Run argv sandboxed in the job workspace; return combined output. Raises EngineError / TimeoutError / Cancelled."""
        work = self.workspace(job_id).resolve()
        clean = {"PATH": "/usr/local/bin:/usr/bin:/bin", "HOME": str(work), "TMPDIR": str(work / "tmp"), "LANG": "C.UTF-8", "PYTHONNOUSERSITE": "1", "PYTHONDONTWRITEBYTECODE": "1",
                 "OMP_NUM_THREADS": "2", "OPENBLAS_NUM_THREADS": "2", "NUMBA_NUM_THREADS": "2", "NUMBA_CACHE_DIR": str(work / "tmp"), "MPLCONFIGDIR": str(work / "tmp"), **(env or {})}
        (work / "tmp").mkdir(parents=True, exist_ok=True)
        logfile = work / "engine.log"
        with self.lock:
            if self.jobs[job_id]["status"] == "cancelled": raise Cancelled()
            with logfile.open("ab") as sink:
                proc = subprocess.Popen(sandbox.command(str(work), argv, cpu=timeout, memory_mb=memory_mb, file_mb=file_mb), cwd=work, env=clean, stdin=subprocess.DEVNULL, stdout=sink, stderr=subprocess.STDOUT, start_new_session=True)
            self.procs[job_id] = proc
        try: code = proc.wait(timeout=timeout)
        except subprocess.TimeoutExpired: raise TimeoutError(f"Exceeded the {timeout}-second execution limit")
        finally:
            self._kill(proc)
            try: os.killpg(proc.pid, signal.SIGKILL)   # descendants that outlived the leader
            except (ProcessLookupError, PermissionError): pass
            proc.wait(); self.procs.pop(job_id, None)
        text = re.sub(r"\x1b\[[0-9;]*m", "", logfile.read_text(errors="replace")[-20000:])
        with self.lock:
            if self.jobs[job_id]["status"] == "cancelled": raise Cancelled()
        if code == sandbox.EX_CONFIG: raise EngineError(text.strip()[-400:])
        if code in (-signal.SIGXCPU,): raise TimeoutError("Exceeded the CPU time limit")
        if code < 0: raise RuntimeError(f"The engine was killed by signal {-code} (often out of memory)")
        if code: raise EngineError(text.strip().replace(str(work), "<job>")[-1500:] or f"exit code {code}")
        return text

    def _run(self, job_id: str) -> None:
        while True:
            with self.lock:
                job = self.jobs.get(job_id)
                if not job or job["status"] != "queued": return
                self.update(job_id, status="running", stage="starting", progress=5, attempts=job["attempts"] + 1)
            work = self.workspace(job_id); shutil.rmtree(work, ignore_errors=True); work.mkdir(parents=True)
            started = time.time()
            try:
                result = self.runners[job["engine"]](self, job_id, job["payload"], work)
                with self.lock:
                    if job["status"] == "cancelled": raise Cancelled()
                    self.update(job_id, status="completed", stage="completed", progress=100, completed_at=time.time(), payload={}, **result)
            except Cancelled: pass
            except (EngineError, TimeoutError, ValueError) as exc: self._fail(job_id, exc)
            except Exception as exc:   # crash of the child or of the machine: worth another attempt
                if job["attempts"] < self.max_attempts and job["status"] == "running":
                    log.warning(json.dumps({"event": "job_retry", "job_id": job_id, "error": str(exc)[:200]})); self.update(job_id, status="queued", error=str(exc)[:1500]); continue
                self._fail(job_id, exc)
            log.info(json.dumps({"event": "job_finished", "job_id": job_id, "engine": job["engine"], "status": job["status"], "attempts": job["attempts"], "seconds": round(time.time() - started, 2)}))
            return

    def _fail(self, job_id: str, exc: Exception) -> None:
        with self.lock:
            if self.jobs[job_id]["status"] != "cancelled": self.update(job_id, status="failed", stage="failed", error=str(exc)[:1500], completed_at=time.time(), payload={})
