import server from "../.mcp-use/build/index.js";

const LANDING_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Remotion MCP App — Dev Signal (@DevSignal_yt)</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0b1120; color: #f8fafc; min-height: 100vh; display: grid; place-items: center; padding: 24px; }
    .card { max-width: 560px; width: 100%; background: #111827; border: 1px solid rgba(56,189,248,.35); border-radius: 20px; padding: 32px; box-shadow: 0 24px 64px rgba(0,0,0,.45); }
    .top { display: flex; align-items: center; gap: 16px; }
    img { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; border: 2px solid #38bdf8; }
    h1 { margin: 0; font-size: 22px; }
    .handle { color: #38bdf8; font-family: ui-monospace, monospace; font-size: 13px; margin-top: 4px; }
    p { color: #94a3b8; line-height: 1.55; font-size: 14px; }
    code { display: block; background: #0b1120; border: 1px solid #334155; color: #38bdf8; padding: 12px 14px; border-radius: 10px; font-size: 13px; word-break: break-all; margin: 14px 0; }
    .pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
    .pill { font-size: 11px; font-weight: 800; letter-spacing: .08em; padding: 5px 12px; border-radius: 999px; background: #1e293b; color: #f8fafc; border: 1px solid #475569; }
    .pill.blue { background: #38bdf8; color: #0b1120; border-color: transparent; }
    .pill.amber { background: #f59e0b; color: #0b1120; border-color: transparent; }
    .note { margin-top: 18px; padding-top: 14px; border-top: 1px solid #1e293b; font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <main class="card">
    <div class="top">
      <img src="/dev-signal-logo.jpg" alt="Dev Signal logo" />
      <div>
        <h1>Remotion MCP App</h1>
        <div class="handle">Dev Signal &middot; @DevSignal_yt</div>
      </div>
    </div>
    <p>Remote MCP server for interactive Remotion videos, 99 Lemo-Opuscar style guides, and the reusable <strong>Dev Signal ("Signal Stage")</strong> channel kit.</p>
    <p style="margin-bottom:4px;font-weight:600;color:#f8fafc;">MCP Endpoint</p>
    <code id="mcp-url">/mcp</code>
    <div class="pills">
      <span class="pill blue">BUILD</span>
      <span class="pill">EXPLORE</span>
      <span class="pill">AUTOMATE</span>
      <span class="pill amber">LEARN</span>
    </div>
    <p class="note">Single unified MCP hub: call <code>initialize</code> first to wake up connected Vercel containers (<code>librosa 1.1.0</code> worker included) and your InstaBox render VM, then check all connections. Interactive preview player, <code>create_video</code>, <code>get_dev_signal_kit</code>, and 99 film styles run serverless on Vercel. Configure InstaBox (<code>mode: "instabox"</code>) or AWS Lambda (<code>mode: "lambda"</code>) for cloud MP4 export.</p>
  </main>
  <script>document.getElementById('mcp-url').textContent = location.origin + '/mcp';</script>
</body>
</html>`;

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if ((request.method === "GET" || request.method === "HEAD") && url.pathname === "/") {
      const accept = request.headers.get("accept") || "";
      if (accept.includes("text/html")) {
        return new Response(request.method === "HEAD" ? null : LANDING_HTML, {
          status: 200,
          headers: { "content-type": "text/html; charset=utf-8" },
        });
      }
      return Response.json({
        name: "remotion-mcp",
        status: "ok",
        channel: "Dev Signal",
        handle: "@DevSignal_yt",
        mcpEndpoint: `${url.origin}/mcp`,
        initializeTool: "initialize",
        connections: {
          librosaConfigured: Boolean(process.env.PYTHON_WORKER_URL?.trim() && process.env.PYTHON_WORKER_TOKEN?.trim()),
          instaboxConfigured: Boolean(process.env.INSTABOX_API_KEY?.trim() && process.env.INSTABOX_MACHINE_ID?.trim()),
          lambdaConfigured: Boolean(
            process.env.REMOTION_LAMBDA_REGION?.trim() &&
            process.env.REMOTION_LAMBDA_FUNCTION_NAME?.trim() &&
            process.env.REMOTION_LAMBDA_BUCKET_NAME?.trim()
          ),
        },
      });
    }
    return server.fetch(request);
  },
};
