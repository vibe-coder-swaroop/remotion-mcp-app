"""Check a running worker over HTTP, standard library only: WORKER_API_TOKEN=... python3 smoke.py [base_url]"""
import base64, io, json, math, os, struct, sys, time, urllib.request, wave

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8010"


def call(path, body=None):
    headers = {"Authorization": f"Bearer {os.environ['WORKER_API_TOKEN']}", "Content-Type": "application/json"}
    request = urllib.request.Request(BASE + path, None if body is None else json.dumps(body).encode(), headers)
    with urllib.request.urlopen(request, timeout=30) as response: return response.read()


def run(**body):
    job = json.loads(call("/v1/jobs", body))
    for _ in range(240):
        job = json.loads(call(f"/v1/jobs/{job['job_id']}"))
        if job["status"] not in ("queued", "running"): break
        time.sleep(1)
    if job["status"] != "completed": sys.exit(f"{body['engine']} job {job['status']}: {job.get('error')}")
    return job


def click_track(rate=22050, seconds=8):
    times = ((n % (rate // 2)) / rate for n in range(rate * seconds))
    frames = b"".join(struct.pack("<h", int(28000 * math.sin(2 * math.pi * 1000 * t) * math.exp(-60 * t))) for t in times)
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as out: out.setparams((1, 2, rate, 0, "NONE", "")); out.writeframes(frames)
    return base64.b64encode(buffer.getvalue()).decode()


print(json.dumps(json.loads(call("/v1/capabilities"))))
video = run(engine="manim", scene_type="equation", title="Schwarzschild radius", equation=r"r_s = \frac{2GM}{c^2}", render={"width": 320, "height": 180, "fps": 10})
data = call(f"/v1/jobs/{video['job_id']}/output")
if data[4:8] != b"ftyp": sys.exit("Manim output is not an MP4")
beats = run(engine="librosa", audio_base64=click_track(), audio_format="wav")["result"]
if abs(beats["tempo_bpm_from_intervals"] - 120) > 5: sys.exit(f"Expected 120 BPM, got {beats['tempo_bpm_from_intervals']}")
print(f"OK: {len(data)} byte MP4, {beats['beat_count']} beats at {beats['tempo_bpm_from_intervals']} BPM")
