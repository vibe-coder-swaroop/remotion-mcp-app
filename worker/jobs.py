"""Persistent job queue. One JSON file per job; engine work always runs in a sandboxed child process group.

Every job that does not complete ends with a stable `error_code`:

VALIDATION_ERROR     the input was rejected
TIMEOUT              the wall-clock limit was reached (measured by the supervisor, not by the child)
CANCELLED            a caller cancelled the job
MEMORY_LIMIT         the job used more memory than it may
CPU_LIMIT            the job used more CPU time than it may
ENGINE_ERROR         the engine ran and reported an error, for example an exception in a Manim scene
PROCESS_CRASH        something else killed the engine or the worker; the only category that is retried
SANDBOX_UNAVAILABLE  the host cannot confine the job, so it was not run
ENGINE_UNAVAILABLE   the engine is not installed
"""
from __future__ import annotations
import json, logging, os, re, shutil, signal, subprocess, threading, time, uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Callable
import sandbox

log = logging.getLogger("worker.jobs")
ACTIVE = ("queued", "running")
PRIVATE = {"payload", "outputs"}
PAGE = os.sysconf("SC_PAGE_SIZE")
CPU_PER_SECOND = 4   # CPU seconds per second of the time limit: multi-threaded engines reach the wall-clock limit first


class JobError(Exception):
    def __init__(self, code: str, message: str): super().__init__(message); self.code = code


def session_processes(session: int) -> dict[int, int]:
    """pid -> resident bytes of every live process in a job's session."""
    found = {}
    for stat in Path("/proc").glob("[0-9]*/stat"):
        try: fields = stat.read_text().rpartition(")")[2].split()
        except OSError: continue
        if int(fields[3]) == session and fields[0] != "Z": found[int(stat.parent.name)] = int(fields[21]) * PAGE
    return found


def oom_kills() -> int:
    """How often the kernel's out-of-memory killer has run in this container, or on this host."""
    for path in ("/sys/fs/cgroup/memory.events", "/proc/vmstat"):
        try: return int(re.search(r"^oom_kill (\d+)", Path(path).read_text(), re.M)[1])
        except (OSError, TypeError): continue
    return 0


class JobStore:
    def __init__(self, root: Path, runners: dict[str, Callable], *, max_active: int = 2, max_queued: int = 20, ttl: int = 6 * 3600, max_attempts: int = 2, memory_mb: int | None = None):
        self.root, self.runners, self.max_active, self.max_queued, self.ttl, self.max_attempts = root, runners, max_active, max_queued, ttl, max_attempts
        self.memory_mb = memory_mb or int(os.getenv("WORKER_JOB_MEMORY_MB", "1400"))   # two jobs fit the container's 3 GB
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
                if job["attempts"] >= self.max_attempts: self._fail(job["job_id"], "PROCESS_CRASH", "The worker restarted while this job was running")
                else: self.update(job["job_id"], status="queued", progress=0); self.pool.submit(self._run, job["job_id"])

    def update(self, job_id: str, **values) -> None:
        with self.lock:
            job = self.jobs.get(job_id)
            if job: job.update(values, updated_at=time.time()); self._save(job)

    def cleanup(self) -> None:
        with self.lock:
            for key, job in list(self.jobs.items()):
                if job["status"] not in ACTIVE and key not in self.procs and time.time() - job["updated_at"] > self.ttl:
                    self.jobs.pop(key); shutil.rmtree(self.dir(key), ignore_errors=True)

    def submit(self, engine: str, payload: dict) -> dict:
        self.cleanup()
        with self.lock:
            if sum(j["status"] in ACTIVE for j in self.jobs.values()) >= self.max_active + self.max_queued: raise OverflowError("The job queue is full; retry later")
            now = time.time()
            job = dict(job_id=str(uuid.uuid4()), engine=engine, status="queued", progress=0, stage="queued", attempts=0, created_at=now, updated_at=now,
                       output_kind=None, file_name=None, error=None, error_code=None, payload=payload, outputs=[])
            self.jobs[job["job_id"]] = job; self._save(job)
        self.pool.submit(self._run, job["job_id"])
        return self.public(job["job_id"])

    def public(self, job_id: str) -> dict | None:
        with self.lock:
            job = self.jobs.get(job_id)
            if not job: return None
            if job["status"] == "running":
                try: seen = json.loads((self.workspace(job_id) / "progress.json").read_text()); job.update(progress=min(99, int(seen["progress"])), stage=str(seen["stage"])[:80])
                except (OSError, ValueError, KeyError, TypeError): pass   # written by the confined child: optional, never trusted
            view = {k: v for k, v in job.items() if k not in PRIVATE}
            view["files"] = [{"index": i, "name": o["name"], "media_type": o["media_type"], "bytes": o["bytes"], "sha256": o["sha256"]} for i, o in enumerate(job["outputs"])]
            return view

    def output(self, job_id: str, index: int) -> dict | None:
        with self.lock:
            job = self.jobs.get(job_id)
            if not job or job["status"] != "completed" or not 0 <= index < len(job["outputs"]): return None
            return job["outputs"][index]

    def cancel(self, job_id: str) -> dict | None:
        """Mark the job; its supervisor sees that within 50 ms and kills the process group."""
        with self.lock:
            job = self.jobs.get(job_id)
            if not job: return None
            if job["status"] in ACTIVE: self.update(job_id, status="cancelled", stage="cancelled", error="The job was cancelled", error_code="CANCELLED", completed_at=time.time(), payload={})
        return self.public(job_id)

    def _supervise(self, job_id: str, proc: subprocess.Popen, timeout: float) -> tuple[JobError | None, int, float]:
        """Enforce time, memory and cancellation from outside the child, then kill whatever is left of its group.

        The child is reaped only after its group is dead, so the group id cannot be reused in between."""
        deadline, stopped = time.monotonic() + timeout, None
        while not os.waitid(os.P_PID, proc.pid, os.WEXITED | os.WNOWAIT | os.WNOHANG):
            if self.jobs[job_id]["status"] == "cancelled": stopped = JobError("CANCELLED", "The job was cancelled")
            elif time.monotonic() >= deadline: stopped = JobError("TIMEOUT", f"Exceeded the {timeout:g}-second execution limit")
            elif sum(session_processes(proc.pid).values()) > self.memory_mb << 20: stopped = JobError("MEMORY_LIMIT", f"Used more than the {self.memory_mb} MB memory limit")
            if stopped: break
            time.sleep(0.05)
        try: os.killpg(proc.pid, signal.SIGKILL)
        except (ProcessLookupError, PermissionError): pass
        _, status, usage = os.wait4(proc.pid, 0)
        proc.returncode = os.waitstatus_to_exitcode(status)
        return stopped, proc.returncode, usage.ru_utime + usage.ru_stime

    def execute(self, job_id: str, argv: list[str], *, timeout: float, memory_mb: int, env: dict | None = None, file_mb: int = 200, cpu_seconds: int | None = None) -> str:
        """Run argv sandboxed in the job workspace and return its output. memory_mb limits address space; self.memory_mb limits resident memory."""
        work = self.workspace(job_id).resolve()
        clean = {"PATH": "/usr/local/bin:/usr/bin:/bin", "HOME": str(work), "TMPDIR": str(work / "tmp"), "LANG": "C.UTF-8", "PYTHONNOUSERSITE": "1", "PYTHONDONTWRITEBYTECODE": "1",
                 "OMP_NUM_THREADS": "2", "OPENBLAS_NUM_THREADS": "2", "NUMBA_NUM_THREADS": "2", "NUMBA_CACHE_DIR": str(work / "tmp"), "MPLCONFIGDIR": str(work / "tmp"), **(env or {})}
        (work / "tmp").mkdir(parents=True, exist_ok=True)
        logfile, cpu, ooms = work / "engine.log", cpu_seconds or max(1, int(timeout * CPU_PER_SECOND)), oom_kills()
        with self.lock:
            if self.jobs[job_id]["status"] == "cancelled": raise JobError("CANCELLED", "The job was cancelled")
            with logfile.open("ab") as sink:
                proc = subprocess.Popen(sandbox.command(str(work), argv, cpu=cpu, memory_mb=memory_mb, file_mb=file_mb), cwd=work, env=clean, stdin=subprocess.DEVNULL, stdout=sink, stderr=subprocess.STDOUT, start_new_session=True)
            self.procs[job_id] = proc
        try: stopped, code, used = self._supervise(job_id, proc, timeout)
        finally: self.procs.pop(job_id, None)
        if stopped: raise stopped
        text = re.sub(r"\x1b\[[0-9;]*m", "", logfile.read_text(errors="replace")[-20000:])
        if code == 0: return text
        if code == sandbox.EX_CONFIG: raise JobError("SANDBOX_UNAVAILABLE", text.strip()[-400:])
        if code == -signal.SIGXCPU or used >= cpu: raise JobError("CPU_LIMIT", f"Exceeded the limit of {cpu} CPU seconds")
        if re.search(r"MemoryError|std::bad_alloc", text[-3000:]) or (code == -signal.SIGKILL and oom_kills() > ooms): raise JobError("MEMORY_LIMIT", "The engine ran out of memory")
        if code < 0: raise JobError("PROCESS_CRASH", f"The engine was killed by signal {-code}")
        if missing := re.search(r"No module named '?(manim|librosa)\b", text): raise JobError("ENGINE_UNAVAILABLE", f"{missing[1]} is not installed on this worker")
        raise JobError("ENGINE_ERROR", text.strip().replace(str(work), "<job>")[-1500:] or f"The engine exited with code {code}")

    def _run(self, job_id: str) -> None:
        while True:
            with self.lock:
                job = self.jobs.get(job_id)
                if not job or job["status"] != "queued": return
                self.update(job_id, status="running", stage="starting", progress=5, attempts=job["attempts"] + 1)
            work = self.workspace(job_id); shutil.rmtree(work, ignore_errors=True); work.mkdir(parents=True)
            started, failure = time.time(), None
            try:
                result = self.runners[job["engine"]](self, job_id, job["payload"], work)
                with self.lock:
                    if job["status"] == "running": self.update(job_id, status="completed", stage="completed", progress=100, error=None, completed_at=time.time(), payload={}, **result)
            except JobError as exc: failure = exc
            except ValueError as exc: failure = JobError("VALIDATION_ERROR", str(exc))
            except Exception as exc: failure = JobError("PROCESS_CRASH", f"{type(exc).__name__}: {exc}")
            retry = failure is not None and failure.code == "PROCESS_CRASH" and job["attempts"] < self.max_attempts and job["status"] == "running"
            if retry: self.update(job_id, status="queued", error=str(failure)[:1500])
            elif failure: self._fail(job_id, failure.code, str(failure))
            log.info(json.dumps({"event": "job_retry" if retry else "job_finished", "job_id": job_id, "engine": job["engine"], "status": job["status"], "error_code": failure and failure.code, "attempts": job["attempts"], "seconds": round(time.time() - started, 2)}))
            if not retry: return

    def _fail(self, job_id: str, code: str, message: str) -> None:
        with self.lock:
            if self.jobs[job_id]["status"] != "cancelled": self.update(job_id, status="failed", stage="failed", error=message[:1500], error_code=code, completed_at=time.time(), payload={})
