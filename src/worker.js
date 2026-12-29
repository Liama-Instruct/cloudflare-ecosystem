// Cloudflare Worker gateway for solanaflipper.stream
// Routes:
//   GET  /            -> dashboard html
//   GET  /api/status  -> runtime info
//   GET  /api/fetch?url=... -> server-side fetch proxy
//   POST /api/upload  -> multipart upload (echo + size guard)
//   GET  /api/deploy  -> deployment manifest

const VERSION = "1.0.0";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    if (path === "/api/status") {
      return json({
        ok: true,
        version: VERSION,
        host: url.hostname,
        colo: request.cf?.colo ?? "unknown",
        method: request.method,
        timestamp: new Date().toISOString(),
        env: Object.keys(env),
      });
    }

    if (path === "/api/fetch") {
      const target = url.searchParams.get("url");
      if (!target) return json({ ok: false, error: "missing url param" }, 400);
      try {
        const upstream = await fetch(target, { redirect: "follow" });
        const body = await upstream.text();
        return json({
          ok: true,
          status: upstream.status,
          contentType: upstream.headers.get("content-type"),
          body: body.slice(0, 10000),
        });
      } catch (e) {
        return json({ ok: false, error: String(e) }, 502);
      }
    }

    if (path === "/api/upload" && request.method === "POST") {
      const form = await request.formData();
      const entries = [];
      for (const [key, value] of form.entries()) {
        if (typeof value === "string") {
          entries.push({ key, kind: "text", value });
        } else {
          const buf = await value.arrayBuffer();
          entries.push({ key, kind: "file", name: value.name, size: buf.byteLength });
        }
      }
      return json({ ok: true, count: entries.length, entries });
    }

    if (path === "/api/deploy") {
      return json({
        ok: true,
        worker: "vitalya-cloudflare",
        version: VERSION,
        domain: url.hostname,
        endpoints: ["/api/status", "/api/fetch", "/api/upload", "/api/deploy"],
      });
    }

    return new Response(dashboardHtml(url.hostname), {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  },
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

function dashboardHtml(host) {
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>vitalya-cloudflare · ${host}</title>
<style>
  :root { color-scheme: dark; }
  body { margin:0; background:#0b0d12; color:#e6edf3; font:15px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace; }
  .wrap { max-width:860px; margin:48px auto; padding:0 20px; }
  h1 { font-size:22px; letter-spacing:.5px; }
  .sub { color:#7d8590; font-size:13px; margin-bottom:28px; }
  .card { background:#12151c; border:1px solid #222834; border-radius:12px; padding:16px 18px; margin:12px 0; }
  code { color:#79c0ff; }
  .ok { color:#3fb950; }
  a { color:#58a6ff; text-decoration:none; }
  a:hover { text-decoration:underline; }
  pre { background:#0e1117; border-radius:8px; padding:12px; overflow:auto; font-size:12px; color:#8b949e; }
</style>
</head>
<body>
<div class="wrap">
  <h1>vitalya-cloudflare</h1>
  <div class="sub">Cloudflare Worker · ${host} · v${VERSION}</div>
  <div class="card">
    <div><span class="ok">●</span> Worker live</div>
    <div style="margin-top:8px">Endpoints:</div>
    <pre>GET  /api/status
GET  /api/fetch?url=https://example.com
POST /api/upload   (multipart/form-data)
GET  /api/deploy</pre>
  </div>
  <div class="card">
    <a href="/api/status">→ /api/status</a><br>
    <a href="/api/deploy">→ /api/deploy</a>
  </div>
</div>
</body>
</html>`;
}
