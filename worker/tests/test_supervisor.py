"""Every way a job can end has its own stable code. Uses tiny scripts, not engines, so runner speed does not matter."""
import json, os, signal, sys, tempfile, time, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import sandbox
from jobs import ACTIVE, JobStore, session_processes

BUSY = "while True: pass"
SLEEP = "import time; time.sleep(600)"
STUBBORN = "import signal\nfor s in (signal.SIGTERM, signal.SIGXCPU): signal.signal(s, signal.SIG_IGN)\n" + BUSY


@unittest.skipUnless(sandbox.available()[0], "needs a Landlock kernel")
class SupervisorTests(unittest.TestCase):
    def store(self, code, root=None, ttl=3600, **limits):
        self.calls = 0
        def runner(store, job_id, payload, work):
            self.calls += 1
            if code is None: raise ValueError("bad input")
            store.execute(job_id, [sys.executable, "-c", code], **{"timeout": 60, "memory_mb": 4096, **limits})
            return {"output_kind": "json", "result": {"ok": True}, "outputs": []}
        return JobStore(root or Path(tempfile.mkdtemp()), {"t": runner}, ttl=ttl, memory_mb=300)

    def until(self, check, seconds=90):
        end = time.monotonic() + seconds
        while time.monotonic() < end:
            if value := check(): return value
            time.sleep(0.02)
        self.fail("condition not reached")

    def finish(self, store, job_id): return self.until(lambda: (job := store.public(job_id))["status"] not in ACTIVE and job)

    def ends_with(self, expected, code, calls=1, **limits):
        store = self.store(code, **limits); job = self.finish(store, store.submit("t", {})["job_id"])
        self.assertEqual((job["error_code"], self.calls), (expected, calls), job["error"])
        return job

    def test_timeout(self):
        for code in (BUSY, SLEEP, STUBBORN):
            with self.subTest(code): self.assertIn("1-second execution limit", self.ends_with("TIMEOUT", code, timeout=1)["error"])
    def test_cpu_limit_is_not_a_timeout(self):
        for code in (BUSY, STUBBORN):
            with self.subTest(code): self.ends_with("CPU_LIMIT", code, cpu_seconds=1)
    def test_memory_limits(self):
        self.ends_with("MEMORY_LIMIT", "b = []\nwhile True: b.append(b'x' * 10**7)")
        self.ends_with("MEMORY_LIMIT", "bytearray(2**31)", memory_mb=1024)
    def test_errors_and_bad_input_are_not_retried(self):
        self.assertIn("boom", self.ends_with("ENGINE_ERROR", "raise RuntimeError('boom')")["error"])
        self.ends_with("ENGINE_UNAVAILABLE", "raise ModuleNotFoundError(\"No module named 'manim'\")")
        self.ends_with("VALIDATION_ERROR", None)
    def test_external_kill_is_a_crash_and_is_retried_once(self):
        store = self.store(SLEEP); job = store.submit("t", {})["job_id"]
        for attempt in (1, 2):
            pid = self.until(lambda: self.calls == attempt and (p := store.procs.get(job)) and p.pid); os.kill(pid, signal.SIGKILL)
            self.until(lambda: store.procs.get(job) is None or store.procs[job].pid != pid)
        self.assertEqual((self.finish(store, job)["error_code"], self.calls), ("PROCESS_CRASH", 2))
    def test_cancel_kills_the_whole_group(self):
        store = self.store("import subprocess, sys\nfor _ in range(2): subprocess.Popen([sys.executable, '-c', 'import time; time.sleep(600)'])\n" + SLEEP)
        job = store.submit("t", {})["job_id"]; pid = self.until(lambda: (p := store.procs.get(job)) and p.pid)
        self.until(lambda: len(session_processes(pid)) == 3)
        self.assertEqual(store.cancel(job)["error_code"], "CANCELLED")
        self.until(lambda: not session_processes(pid)); self.until(lambda: job not in store.procs)
        self.assertEqual((store.public(job)["status"], self.calls), ("cancelled", 1))
    def test_children_cannot_leave_the_group(self):
        for call in ("os.setsid()", "os.setpgid(0, 0)"):
            store = self.store(f"import os\npid = os.fork()\nif pid == 0:\n    try: {call}\n    except PermissionError: os._exit(0)\n    os._exit(3)\nraise SystemExit(os.waitstatus_to_exitcode(os.waitpid(pid, 0)[1]))")
            with self.subTest(call): self.assertEqual(self.finish(store, store.submit("t", {})["job_id"])["status"], "completed")
    def test_restart_recovery(self):
        for attempts, status, code in ((1, "completed", None), (2, "failed", "PROCESS_CRASH")):
            root = Path(tempfile.mkdtemp()); store = self.store("pass", root); job = store.submit("t", {})["job_id"]; self.finish(store, job)
            file = root / job / "job.json"; file.write_text(json.dumps({**json.loads(file.read_text()), "status": "running", "attempts": attempts}))
            after = self.store("pass", root)
            with self.subTest(attempts): done = self.finish(after, job); self.assertEqual((done["status"], done["error_code"]), (status, code))
    def test_cleanup_removes_finished_jobs_only(self):
        store = self.store(SLEEP, ttl=0); running = store.submit("t", {})["job_id"]; cancelled = store.submit("t", {})["job_id"]
        self.until(lambda: len(store.procs) == 2); store.cancel(cancelled); self.until(lambda: cancelled not in store.procs); time.sleep(0.05); store.cleanup()
        self.assertIsNone(store.public(cancelled)); self.assertFalse(store.dir(cancelled).exists()); self.assertEqual(store.public(running)["status"], "running"); store.cancel(running)


if __name__ == "__main__": unittest.main()
