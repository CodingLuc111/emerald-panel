import http from "node:http";
import httpProxy from "http-proxy";

/**
 * Single-public-port front. Terminates nothing itself (Railway does TLS): HTTP goes to Next on
 * NEXT_PORT and `/ws/*` upgrades go to the socket hub on WS_PORT. Keeps one Railway service and
 * same-origin WebSockets, so no CORS/ticket-domain juggling.
 */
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
  if (req.url === "/healthz") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }
  nextProxy.web(req, res);
});

server.on("upgrade", (req, socket, head) => {
  if (req.url?.startsWith("/ws/")) wsProxy.ws(req, socket, head);
  else nextProxy.ws(req, socket, head);
});

server.listen(PORT, () => console.log(`[proxy] public :${PORT} → next :${NEXT_PORT}, ws :${WS_PORT}`));
