# Rendering configuration

The MCP server exposes three MP4 export backends through `render_video`.

## Local rendering

Call `render_video` with `mode: "local"`. The MCP server uses `@remotion/bundler` and `@remotion/renderer` to bundle and render on the server host. The host must have a supported Node.js runtime, Chromium dependencies, and FFmpeg requirements for Remotion rendering. Local rendering does not require AWS credentials.

Set `REMOTION_MCP_PUBLIC_URL` to the externally reachable base URL of the MCP server so `get_render_status` can return an absolute download URL. `REMOTION_OUTPUT_DIR` optionally changes the MP4 output directory.

## InstaBox cloud VM rendering (auto-wake)

Call `render_video` with `mode: "instabox"`. This renders H.264 MP4s inside a persistent InstaBox Linux VM using Remotion (`4.0.551`) and Chromium installed once under `INSTABOX_RENDER_ROOT` (default `/data/home/remotion-mcp-render`), surviving VM sleep/wake cycles.

Configure:

- `INSTABOX_API_KEY` — InstaBox API key (`ibk_...` from `https://dashboard.instabox.sh/api-keys`) with `machines:read` and `machines:write` scopes
- `INSTABOX_MACHINE_ID` — machine ID (`m_...`) or machine name
- `INSTABOX_API_BASE_URL` — optional API base URL override (default `https://api.instabox.sh`)
- `INSTABOX_RENDER_ROOT` — optional persistent render directory on the VM (default `/data/home/remotion-mcp-render`)
- `ENGINE_DOWNLOAD_SECRET` — recommended HMAC signing secret for 15-minute `/renders/instabox-<uuid>` download links (falls back to `PYTHON_WORKER_TOKEN` if unset)
- `PUBLIC_MCP_BASE_URL` — optional base URL to return absolute signed download URLs

### Sleep, wake, and cooldown handling

InstaBox machines automatically pause when idle (default 30 minutes on the free plan; configurable on paid plans) and free-plan machines also enter a cooldown after hitting their max-run limit. The MCP server handles this automatically:

- Before `initialize` (when `wakeInstabox` is `true`), `instabox_wake`, `instabox_exec`, `render_video` (`mode: "instabox"`), `get_render_status`, and signed `/renders/instabox-<uuid>` downloads, the server checks `GET /v1/machines/{id}` (non-waking) and triggers the exact right lifecycle endpoint:
  - `POST /wake` when `state === "suspended"` and `autoSuspendedAt` is set
  - `POST /resume` when `state === "suspended"` (manual or max-run pause)
  - `POST /start` when `state === "stopped"`
- During uploads, commands, and active renders, the server holds an activity lease (`PUT /v1/machines/{id}/activity-leases/{taskId}`) so the VM stays awake until the job completes or fails (and refreshes the lease when `get_render_status` is polled).
- If the VM is in a free-plan cooldown (`409 machine_cooldown`), tools return `retryable: true` along with `cooldownUntil` and `retryAfterSeconds` instead of misreporting a render failure.
- `status.json` and `output.mp4` persist on `/data`, so `get_render_status` and signed download URLs survive Vercel cold starts.

## AWS Remotion Lambda

Call `render_video` with `mode: "lambda"`. Before using this mode, deploy a Remotion Lambda function with a Remotion version matching this project (`4.0.551`) and create a Remotion Lambda S3 bucket in the same AWS region. Configure:

- `REMOTION_LAMBDA_REGION` — AWS region for the function and bucket
- `REMOTION_LAMBDA_FUNCTION_NAME` — name of the already-deployed Remotion Lambda function
- `REMOTION_LAMBDA_BUCKET_NAME` — existing Remotion Lambda bucket used to deploy the per-render site
- AWS credentials — use the standard AWS SDK credential provider chain (environment, shared credentials, or workload role); never commit credentials

The server deploys the current project to the configured bucket, starts the Lambda render, polls progress through `get_render_status`, and downloads the private output to the server before exposing the same MP4 download route used by local mode.

## Job, preview, and download behavior

`render_video` returns a job ID: a plain UUID for `local`/`lambda` mode, or `instabox-<uuid>` for `instabox` mode. Call `get_render_status` repeatedly to read progress. When completed, it returns both a browser **Preview MP4** URL (`GET /renders/:jobId/preview`) and a **Download MP4** URL (`GET /renders/:jobId`). Set `PUBLIC_MCP_BASE_URL` (or `REMOTION_MCP_PUBLIC_URL` for local/lambda) to make those URLs absolute.

- `GET /renders/:jobId/preview` renders an HTML5 `<video controls playsinline preload="metadata">` preview page with a Download MP4 button and raw stream link.
- `GET /renders/:jobId?inline=1` (or `?preview=1`) streams the MP4 with `Content-Disposition: inline` instead of `attachment` and forwards HTTP `Range` headers for InstaBox seeking when supported by the upstream response.
- `local`/`lambda` jobs are held in memory and are lost if the MCP server restarts; completed MP4 files are retained for up to 24 hours after their last status update and then pruned when another render starts.
- `instabox` jobs persist `status.json` and `output.mp4` on the VM's `/data` volume and expose HMAC-SHA256 signed 15-minute bearer links for both `/renders/:jobId/preview` and `/renders/:jobId`.

The interactive Remotion Player View remains a live code preview inside MCP App clients; MP4 export runs on the MCP server, InstaBox VM, or AWS Lambda using H.264 MP4 at the project dimensions, frame rate, duration, and props.
