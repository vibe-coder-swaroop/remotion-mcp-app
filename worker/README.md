# Python engine worker

A FastAPI service that runs two engines for the MCP server: **Manim Community** (animation) and **librosa** (audio analysis and processing). It is separate from the Node server because both need Python and native libraries. The versions match the pinned submodules `upstream/manim` (0.22.1) and `upstream/librosa` (1.1.0).

## Run it

```bash
export WORKER_API_TOKEN="$(python3 -c 'import secrets; print(secrets.token_hex(32))')"
docker compose -f worker/compose.yaml up -d --build --wait
python3 worker/tests/smoke.py   # renders an equation and finds the beats of a click track
```

Then configure the MCP server:

```env
PYTHON_WORKER_URL=http://127.0.0.1:8010
PYTHON_WORKER_TOKEN=<the same token>
ENGINE_DOWNLOAD_SECRET=<another random secret, 32+ characters>
PUBLIC_MCP_BASE_URL=https://your-public-mcp-host
```

Without Docker you need Linux, Python 3.13+, ffmpeg, Cairo, Pango and, for equations, LaTeX with `dvisvgm` (the `apt-get` line in the [Dockerfile](Dockerfile) lists the Debian packages):

```bash
pip install -r worker/requirements.txt
cd worker && uvicorn app:app --port 8010
```

Do not expose port 8010 publicly.

## API

Every `/v1` route needs `Authorization: Bearer <token>`.

| Route | Purpose |
|---|---|
| `GET /healthz` | Liveness, no authentication |
| `GET /v1/capabilities` | Installed engines, whether LaTeX is present, whether jobs can be sandboxed |
| `POST /v1/jobs` | Submit a job; returns `job_id` |
| `GET /v1/jobs/{id}` | Status, stage, progress, attempts, error, result and output files |
| `POST /v1/jobs/{id}/cancel` | Stop a queued or running job |
| `GET /v1/jobs/{id}/output?index=0` | Download an output file, or the JSON result |

### Manim

Pass `source` (a complete Manim file, with an optional `scenes` list) or a `scene_type`:

| `scene_type` | Fields | Needs LaTeX |
|---|---|---|
| `title_card` | `title`, `text` | no |
| `equation` | `title`, `equation` | yes |
| `equation_steps` | `title`, `steps` (2-12 equations) | yes |
| `number_line` | `title`, `number_value` | no |
| `function_plot` | `title`, `expression` in `x`, `x_range` | no |
| `vector_field` | `title`, `field` (`inward`, `outward`, `rotation`) | no |
| `geometry` | `title` (Pythagorean theorem) | no |

`render` sets `width`, `height`, `fps`, `format` (`mp4`, `webm`, `mov`, `gif`), `transparent` (webm or mov only) and `timeout` in seconds per scene. Several scenes also produce a joined `combined` file unless `combine` is false.

### librosa

Pass `audio_base64` and `audio_format` (`wav`, `mp3`, `flac`, `ogg`, `m4a`).

- `operation: "analyze"` always returns tempo, beats and onsets. `features` adds any of `rms`, `silence`, `spectral`, `spectrogram`, `mfcc`, `chroma`, `segments`.
- `operation: "process"` returns a WAV after `time_stretch`, `pitch_steps`, `trim_silence_db` and `normalize`.

Tempo can come out at half or double time, and downbeats are not detected.

## How jobs are confined

Manim source is arbitrary Python, so every engine process starts through [`sandbox.py`](sandbox.py):

- **Files:** Landlock hides everything except read-only runtime paths and the job's own directory.
- **System calls:** seccomp denies sockets, signals to other processes, ptrace, mounts, namespaces and io_uring.
- **Resources:** limits on CPU time, address space, file size, open files and processes, plus a wall-clock timeout that kills the whole process group.
- **Environment:** the worker's variables, including the API token, are not passed on.

This needs Linux with Landlock (kernel 5.13+) on x86_64 or arm64, and a container runtime whose seccomp profile allows the `landlock_*` calls. If the host cannot sandbox jobs, the worker refuses them with HTTP 503. The arm64 system call table has not been tested yet.

The container adds a non-root user, a read-only root filesystem, no capabilities, and limits of 3 GB of memory and 2 CPUs.

## Limits

| | Default | Maximum |
|---|---|---|
| Running jobs | 2 (`WORKER_MAX_ACTIVE_JOBS`) | - |
| Waiting jobs | 20 | 20 |
| Manim time per scene | 300 s | 900 s |
| Manim size | 1280x720, 30 fps | 3840x2160, 60 fps |
| Audio | first 240 s analysed | 20 MB, 600 s |
| Output file | - | 200 MB |
| Retention | 6 hours | - |

Jobs are saved to `WORKER_DATA_DIR` and resume after a restart. A crashed engine is retried once; invalid input is not. Run one worker process per data directory.

## Tests

```bash
pip install -r worker/requirements-dev.txt
REQUIRE_ENGINES=1 python -m unittest discover -s worker/tests -v
```

The tests run the real engines in the real sandbox. Without `REQUIRE_ENGINES=1`, tests for missing engines are reported as skipped.

## Known dependency advisory

Manim depends on Pillow, and Pillow 13.0.0 is flagged for CVE-2026-137940 with no patched release as of 2026-12-24. Manim scenes can reach Pillow, but scene code is already arbitrary code confined by the sandbox, so the flaw gives it nothing extra. CI ignores only this advisory. Upgrade and remove the exception when Pillow 13.1.0 or later is released.
