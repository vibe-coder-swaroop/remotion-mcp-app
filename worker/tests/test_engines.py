"""Runs the real engines in the real sandbox. Skips (never passes) when an engine or the sandbox is missing."""
import base64, io, os, shutil, sys, tempfile, time, unittest, wave
from importlib.util import find_spec
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
TOKEN = "t" * 40
os.environ["WORKER_API_TOKEN"] = TOKEN
os.environ["WORKER_DATA_DIR"] = tempfile.mkdtemp(prefix="worker-tests-")
import sandbox
import app as worker
from jobs import JobStore

HAVE_SANDBOX = sandbox.available()[0]
try: from fastapi.testclient import TestClient
except Exception: TestClient = None
# CI sets REQUIRE_ENGINES=1: there, a missing engine is an error instead of a skip
MISSING = [name for name, ok in {"sandbox": HAVE_SANDBOX, "httpx": TestClient, "manim": find_spec("manim"), "librosa": find_spec("librosa"), "latex": shutil.which("latex"), "dvisvgm": shutil.which("dvisvgm")}.items() if not ok]
if os.getenv("REQUIRE_ENGINES") == "1" and MISSING: raise RuntimeError(f"REQUIRE_ENGINES=1 but missing: {', '.join(MISSING)}")
SMALL = {"width": 320, "height": 180, "fps": 10}


def clicks(bpm=120, seconds=12, rate=22050):
    import numpy as np
    y = np.zeros(seconds * rate); n = int(0.05 * rate); t = np.arange(n)
    click = np.sin(2 * np.pi * 1000 * t / rate) * np.exp(-t / 300)
    for start in np.arange(0, seconds, 60 / bpm): y[int(start * rate): int(start * rate) + n] += click[: len(y) - int(start * rate)]
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w: w.setparams((1, 2, rate, 0, "NONE", "")); w.writeframes((y * 30000).astype("<i2").tobytes())
    return base64.b64encode(buf.getvalue()).decode()


@unittest.skipUnless(TestClient and HAVE_SANDBOX, "needs httpx and a Landlock kernel")
class Base(unittest.TestCase):
    @classmethod
    def setUpClass(cls): cls.http = TestClient(worker.app, headers={"Authorization": f"Bearer {TOKEN}"})
    def submit(self, **body):
        r = self.http.post("/v1/jobs", json=body); self.assertEqual(r.status_code, 200, r.text); return r.json()["job_id"]
    def finish(self, job_id, timeout=170):
        end = time.time() + timeout
        while time.time() < end:
            job = self.http.get(f"/v1/jobs/{job_id}").json()
            if job["status"] not in ("queued", "running"): return job
            time.sleep(0.2)
        self.fail("job did not finish")


class ApiTests(Base):
    def test_auth_required(self):
        for headers in ({}, {"Authorization": "Bearer wrong"}): self.assertEqual(TestClient(worker.app, headers=headers).get("/v1/capabilities").status_code, 401)
    def test_unknown_job(self): self.assertEqual(self.http.get("/v1/jobs/00000000-0000-0000-0000-000000000000").status_code, 404)


@unittest.skipUnless(find_spec("manim"), "manim is not installed")
class ManimTests(Base):
    def scene(self, body, **extra):
        src = "from manim import *\nimport os, socket, subprocess, time\nclass S(Scene):\n    def construct(self):\n" + "".join(f"        {l}\n" for l in body.splitlines()) + "        self.play(Create(Circle()), run_time=0.3)\n"
        return self.finish(self.submit(engine="manim", source=src, render=SMALL, **extra))
    def test_custom_scene_renders_video(self):
        job = self.scene("pass"); self.assertEqual(job["status"], "completed", job["error"])
        data = self.http.get(f"/v1/jobs/{job['job_id']}/output"); self.assertEqual(data.headers["content-type"], "video/mp4"); self.assertEqual(data.content[4:8], b"ftyp")
    def test_templates_without_latex(self):
        for body in ({"scene_type": "function_plot", "expression": "-1/x", "x_range": [0.2, 6]}, {"scene_type": "vector_field"}, {"scene_type": "geometry"}, {"scene_type": "number_line", "number_value": 2.5}, {"scene_type": "title_card", "text": "sub"}):
            with self.subTest(body["scene_type"]): job = self.finish(self.submit(engine="manim", render=SMALL, **body)); self.assertEqual(job["status"], "completed", job["error"])
    @unittest.skipUnless(shutil.which("latex") and shutil.which("dvisvgm"), "LaTeX is not installed")
    def test_latex_templates(self):
        for body in ({"scene_type": "equation", "equation": r"r_s = \frac{2GM}{c^2}"}, {"scene_type": "equation_steps", "steps": ["a^2+b^2=c^2", "c=\\sqrt{a^2+b^2}"]}):
            with self.subTest(body["scene_type"]): job = self.finish(self.submit(engine="manim", render=SMALL, **body)); self.assertEqual(job["status"], "completed", job["error"])
    def test_scene_cannot_open_sockets(self): self.assertIn("PermissionError", self.scene("socket.socket()")["error"])
    def test_scene_cannot_read_host_files(self):
        for path in ("/etc/passwd", "/proc/self/environ", f"/proc/{os.getpid()}/environ", str(Path(worker.__file__))):
            with self.subTest(path): job = self.scene(f"open({path!r}).read()"); self.assertEqual(job["status"], "failed"); self.assertRegex(job["error"], "PermissionError|FileNotFound")
    def test_scene_cannot_write_outside_or_kill_worker(self):
        self.assertIn("PermissionError", self.scene("open('/tmp/escape','w')")["error"]); self.assertFalse(Path("/tmp/escape").exists())
        self.assertIn("PermissionError", self.scene(f"os.kill({os.getpid()}, 9)")["error"])
    def test_children_inherit_sandbox(self): self.assertIn("PermissionDenied", self.scene("r=subprocess.run(['/bin/cat','/etc/passwd'],capture_output=True,text=True)\nraise RuntimeError(r.stderr.replace(' ','').replace('denied','Denied'))")["error"])
    def test_environment_has_no_token(self): self.assertIn("KeyError", self.scene("os.environ['WORKER_API_TOKEN']")["error"])
    def test_timeout_and_cancel(self):
        src = "from manim import *\nclass S(Scene):\n    def construct(self):\n        while True: pass\n"
        self.assertIn("limit", self.finish(self.submit(engine="manim", source=src, render={**SMALL, "timeout": 10}))["error"])
        job = self.submit(engine="manim", source=src, render=SMALL); time.sleep(2)
        self.assertEqual(self.http.post(f"/v1/jobs/{job}/cancel").json()["status"], "cancelled"); time.sleep(1); self.assertNotIn(job, worker.store.procs)
    def test_multiple_scenes(self):
        src = "from manim import *\n" + "".join(f"class {n}(Scene):\n    def construct(self): self.play(FadeIn(Square()), run_time=0.3)\n" for n in "AB")
        job = self.finish(self.submit(engine="manim", source=src, render=SMALL)); self.assertEqual(job["status"], "completed", job["error"]); self.assertGreaterEqual(len(job["files"]), 2)


@unittest.skipUnless(find_spec("librosa"), "librosa is not installed")
class LibrosaTests(Base):
    def test_beat_grid_on_known_tempo(self):
        job = self.finish(self.submit(engine="librosa", audio_base64=clicks(), audio_format="wav", features=["rms", "silence", "spectral", "spectrogram", "mfcc", "chroma", "segments"]))
        self.assertEqual(job["status"], "completed", job["error"]); r = job["result"]
        self.assertAlmostEqual(r["tempo_bpm_from_intervals"], 120, delta=4); errors = sorted(abs(t - round(t * 2) / 2) for t in r["beat_times_seconds"]); self.assertLess(errors[len(errors) // 2], 0.05)
        self.assertEqual(len(r["mfcc"]["mean"]), 13); self.assertEqual(len(r["chroma"]["mean"]), 12); self.assertEqual(len(r["mel_spectrogram_db"]["frames"][0]), 32); self.assertAlmostEqual(r["segments"][-1]["end_seconds"], 12, delta=0.1)
    def test_time_stretch(self):
        job = self.finish(self.submit(engine="librosa", audio_base64=clicks(seconds=4), audio_format="wav", operation="process", process={"time_stretch": 2, "pitch_steps": 2}))
        self.assertEqual(job["status"], "completed", job["error"]); self.assertAlmostEqual(job["result"]["duration_seconds"], 2, delta=0.1); self.assertEqual(self.http.get(f"/v1/jobs/{job['job_id']}/output").content[:4], b"RIFF")
    def test_garbage_audio_fails(self): self.assertEqual(self.finish(self.submit(engine="librosa", audio_base64=base64.b64encode(b"nope" * 50).decode(), audio_format="wav"))["status"], "failed")


class StoreTests(unittest.TestCase):
    def wait(self, store, job):
        for _ in range(100):
            if store.public(job)["status"] not in ("queued", "running"): break
            time.sleep(0.05)
        return store.public(job)
    def test_retries_crashes_but_not_bad_input(self):
        calls = []
        def crash(store, job_id, payload, work):
            calls.append(1)
            if len(calls) == 1: raise RuntimeError("killed")
            return {"output_kind": "json", "result": {"ok": 1}, "outputs": []}
        def bad(*_): calls.append(1); raise ValueError("bad input")
        s = JobStore(Path(tempfile.mkdtemp()), {"a": crash, "b": bad})
        self.assertEqual((self.wait(s, s.submit("a", {})["job_id"])["status"], len(calls)), ("completed", 2)); calls.clear()
        self.assertEqual((self.wait(s, s.submit("b", {})["job_id"])["status"], len(calls)), ("failed", 1))
    def test_jobs_survive_restart(self):
        root = Path(tempfile.mkdtemp()); ok = lambda *_: {"output_kind": "json", "result": {"n": 7}, "outputs": []}
        s = JobStore(root, {"a": ok}); done = self.wait(s, s.submit("a", {})["job_id"])["job_id"]
        s.jobs[done]["status"] = "running"; s._save(s.jobs[done]); again = JobStore(root, {"a": ok})
        self.assertEqual(self.wait(again, done)["result"], {"n": 7})


if __name__ == "__main__": unittest.main()
