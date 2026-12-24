# Python engine worker (ManimCE + librosa)

Separate authenticated service; Node MCP sends structured jobs. It never executes user-supplied Python, shell commands, arbitrary paths, or remote URLs.

## Engines
- **ManimCE**: fixed `title_card`, `equation`, and `number_line` templates; output is a low-quality MP4 preview.
- **librosa**: base64 audio (`wav`, `mp3`, `flac`, `ogg`, `m4a`, max 20 MB), analyzes up to 240 seconds, returns tempo estimate, beat timestamps and onset timestamps.

## Run locally
```bash
cd worker
export WORKER_API_TOKEN="$(python -c 'import secrets; print(secrets.token_urlsafe(32))')"
docker compose up --build -d
```
The service binds to `127.0.0.1:8010`. Configure the MCP server:
```env
PYTHON_WORKER_URL=http://127.0.0.1:8010
PYTHON_WORKER_TOKEN=<same token>
ENGINE_DOWNLOAD_SECRET=<separate random 32+ character secret>
PUBLIC_MCP_BASE_URL=https://your-public-mcp-host
```
For separate containers, put both services on a private network. Do not expose port 8010 publicly.

## MCP workflow
1. `submit_engine_job` with `engine=manim` + `sceneType`, or `engine=librosa` + audio base64/format.
2. Poll `get_engine_job_status`.
3. `get_engine_job_output` returns librosa JSON or a 15-minute signed MP4 link proxied by MCP.
4. Use the Manim MP4 in a Remotion composition; call `render_video` for final export.

## Limits and security
- Bearer auth on `/v1`; use a random 32+ character token.
- Two active jobs, 20 MB audio, 240 seconds analyzed, 180-second Manim timeout, 200 MB MP4 output, six-hour retention.
- No arbitrary scripts, shell arguments, archive extraction, URL fetching, or user-controlled paths.
- Docker runs non-root with read-only root filesystem, dropped capabilities, internal network, resource limits, and dedicated data volume.
- Queue/status is single-process in-memory and resets on restart; use a durable queue/database before multi-replica deployment.
