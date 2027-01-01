import http from "node:http";
import httpProxy from "http-proxy";

const PORT = Number(process.env.PORT || 3000);
const NEXT_PORT = Number(process.env.NEXT_PORT || 3002);
const WS_PORT = Number(process.env.WS_PORT || 3001);

const nextProxy = httpProxy.createProxyServer({ target: `http://127.0.0.1:${NEXT_PORT}` });
const wsProxy = httpProxy.createProxyServer({ target: `ws://127.0.0.1:${WS_PORT}`, ws: true });

nextProxy.on("error", (err, _req, res) => {
  console.error("[proxy] next error", err.message);
  if (res && "writeHead" in res && !res.headersSent) res.writeHead(502);
  if (res && "end" in res) res.end();
});

wsProxy.on("error", (err) => console.error("[proxy] ws error", err.message));

const server = http.createServer((req, res) => {
  // Instant health answers: Render's 5 s probe must never touch the Next container.
  if (req.url === "/healthz" || req.url === "/healthz/" || req.url === "/api/health") {
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify({ ok: true, uptime: Math.round(process.uptime()) }));
    return;
  }
  nextProxy.web(req, res);
});

server.on("upgrade", (req, socket, head) => {
  if (req.url?.startsWith("/ws/")) wsProxy.ws(req, socket, head);
  else nextProxy.ws(req, socket, head);
});

server.listen(PORT, () => console.log(`[proxy] public :${PORT} �� next :${NEXT_PORT}, ws :${WS_PORT}`));
