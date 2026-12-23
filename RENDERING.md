# Rendering configuration

The MCP server exposes two MP4 export backends through `render_video`.

## Local rendering

Call `render_video` with `mode: "local"`. The MCP server uses `@remotion/bundler` and `@remotion/renderer` to bundle and render on the server host. The host must have a supported Node.js runtime, Chromium dependencies, and FFmpeg requirements for Remotion rendering. Local rendering does not require AWS credentials.

Set `REMOTION_MCP_PUBLIC_URL` to the externally reachable base URL of the MCP server so `get_render_status` can return an absolute download URL. `REMOTION_OUTPUT_DIR` optionally changes the MP4 output directory.

## AWS Remotion Lambda

Call `render_video` with `mode: "lambda"`. Before using this mode, deploy a Remotion Lambda function with a Remotion version matching this project (`4.0.505`) and create a Remotion Lambda S3 bucket in the same AWS region. Configure:

- `REMOTION_LAMBDA_REGION` — AWS region for the function and bucket
- `REMOTION_LAMBDA_FUNCTION_NAME` — name of the already-deployed Remotion Lambda function
- `REMOTION_LAMBDA_BUCKET_NAME` — existing Remotion Lambda bucket used to deploy the per-render site
- AWS credentials — use the standard AWS SDK credential provider chain (environment, shared credentials, or workload role); never commit credentials

The server deploys the current project to the configured bucket, starts the Lambda render, polls progress through `get_render_status`, and downloads the private output to the server before exposing the same MP4 download route used by local mode.

## Job and download behavior

`render_video` returns a UUID job ID. Call `get_render_status` repeatedly to read progress. When completed, it returns a download URL served by `GET /renders/:jobId`. Set `REMOTION_MCP_PUBLIC_URL` to make that URL absolute. Render jobs are held in memory and are lost if the MCP server restarts; completed MP4 files are retained for up to 24 hours after their last status update and then pruned when another render starts. Treat the UUID download URL as a bearer link and share it only with intended recipients.

The renderer currently exports H.264 MP4 at the project dimensions, frame rate, duration, and props. The interactive browser player remains a preview; MP4 export runs on the MCP server or AWS Lambda.
