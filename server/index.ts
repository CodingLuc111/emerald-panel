import "dotenv/config";
import http from "node:http";
import { WebSocket, WebSocketServer, type RawData } from "ws";
import { PrismaClient } from "@prisma/client";
import { verifyWsTicket } from "../lib/ws-ticket";
import Redis from "ioredis";

const db = new PrismaClient();
const port = Number(process.env.WS_PORT || 3001);

type Agent = {
  ws: WebSocket;
  userId: string;
  clientId: string;
  sessionId: string;
  hostname: string;
  user: string;
  ip: string;
  geo: string | null;
  os: string;
  browser: string | null;
  version: string | null;
  connectedAt: number;
  ping: number;
  lastPong: number;
  lastSeenWrite: number;
};

type Panel = { ws: WebSocket; userId: string; lastPong: number };

type Pending = {
  panel: WebSocket;
  clientId: string;
  timer: ReturnType<typeof setTimeout>;
};

const agents = new Map<string, Agent>();
const panelsByUser = new Map<string, Set<WebSocket>>();
const panels = new Map<WebSocket, Panel>();
const pending = new Map<string, Pending>();

const ALLOWED = new Set([
  "ping",
  "sys.kill",
  "fs.list",
  "fs.mkdir",
  "fs.delete",
  "fs.rename",
  "fs.copy",
  "fs.paste",
  "fs.zip",
  "fs.download",
  "fs.upload.begin",
  "fs.upload.chunk",
  "fs.upload.end",
  "proc.list",
  "proc.kill",
  "proc.start",
  "screen.start",
  "screen.stop",
  "shell.exec",
  "exe.run",
  "clipboard.get",
  "clipboard.set",
  "desktop.msgbox",
  "fs.search",
  "window.list",
  "net.info",
]);

function send(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
}

function broadcast(userId: string, payload: unknown) {
  const set = panelsByUser.get(userId);
  if (!set) return;
  for (const ws of set) send(ws, payload);
}

async function clientList(userId: string) {
  const cutoff = new Date(Date.now() - 5 * 60_000);
  const sessions = await db.session.findMany({
    where: { ownerId: userId, OR: [{ online: true }, { lastSeen: { gte: cutoff } }] },
    orderBy: { lastSeen: "desc" },
    take: 60,
  });
  return sessions.map((s) => {
    const live = agents.get(s.clientId);
    return {
      id: s.id,
      clientId: s.clientId,
      hostname: s.hostname,
      user: s.user,
      ip: s.ip,
      geo: s.geo,
      os: s.os,
      browser: s.browser,
      version: s.version,
      ping: live?.ping ?? s.ping,
      online: Boolean(live) && live!.ws.readyState === WebSocket.OPEN,
      connectedAt: (live ? new Date(live.connectedAt) : s.connectedAt).toISOString(),
      lastSeen: s.lastSeen.toISOString(),
    };
  });
}

async function pushClients(userId: string) {
  try {
    broadcast(userId, { type: "clients", clients: await clientList(userId) });
  } catch {
    // ignore
  }
}

async function markOnline(sessionId: string, online: boolean) {
  await db.session
    .update({ where: { id: sessionId }, data: { online, lastSeen: new Date() } })
    .catch(() => {});
}

async function onAgentMessage(agent: Agent, raw: RawData) {
  let msg: {
    type?: string;
    id?: string;
    ok?: boolean;
    data?: unknown;
    error?: string;
    event?: string;
    ping?: number;
  };
  try {
    msg = JSON.parse(raw.toString());
  } catch {
    return;
  }
  const now = Date.now();

  if (msg.type === "heartbeat") {
    agent.lastPong = now;
    if (now - agent.lastSeenWrite > 10_000) {
      agent.lastSeenWrite = now;
      await db.session
        .update({ where: { id: agent.sessionId }, data: { lastSeen: new Date(), online: true } })
        .catch(() => {});
    }
    return;
  }
  agent.lastSeenWrite = now;

  if (msg.type === "result" && msg.id) {
    const entry = pending.get(msg.id);
    if (!entry || entry.clientId !== agent.clientId) return;
    clearTimeout(entry.timer);
    pending.delete(msg.id);
    send(entry.panel, {
      type: "result",
      id: msg.id,
      ok: Boolean(msg.ok),
      data: msg.data,
      error: msg.error,
    });
    return;
  }

  if (msg.type === "event" && msg.event) {
    broadcast(agent.userId, {
      type: "event",
      clientId: agent.clientId,
      event: msg.event,
      payload: msg.data ?? {},
    });
  }
}

async function onPanelMessage(panel: Panel, raw: RawData) {
  let msg: {
    type?: string;
    clientId?: string;
    id?: string;
    cmd?: string;
    payload?: unknown;
  };
  try {
    msg = JSON.parse(raw.toString());
  } catch {
    return;
  }
  if (msg.type !== "command" || !msg.clientId || !msg.cmd || !msg.id) return;
  if (!ALLOWED.has(msg.cmd)) {
    send(panel.ws, { type: "result", id: msg.id, ok: false, error: `Command ${msg.cmd} is not whitelisted` });
    return;
  }
  const agent = agents.get(msg.clientId);
  if (!agent || agent.userId !== panel.userId || agent.ws.readyState !== WebSocket.OPEN) {
    send(panel.ws, { type: "result", id: msg.id, ok: false, error: "Client is offline" });
    return;
  }
  const timer = setTimeout(() => {
    if (!pending.has(msg.id!)) return;
    pending.delete(msg.id!);
    send(panel.ws, {
      type: "result",
      id: msg.id,
      ok: false,
      error: "Command timed out after 30 seconds",
    });
  }, 30_000);
  pending.set(msg.id, { panel: panel.ws, clientId: agent.clientId, timer });
  send(agent.ws, { id: msg.id, cmd: msg.cmd, payload: msg.payload ?? {} });
}

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, agents: agents.size, panels: panels.size }));
    return;
  }
  res.writeHead(404);
  res.end();
});

const agentWss = new WebSocketServer({ noServer: true, maxPayload: 24 * 1024 * 1024 });
const panelWss = new WebSocketServer({ noServer: true, maxPayload: 24 * 1024 * 1024 });

server.on("upgrade", async (req, socket, head) => {
  const url = new URL(req.url ?? "/", `http://localhost:${port}`);
  try {
    if (url.pathname === "/ws/agent") {
      const token = url.searchParams.get("token");
      const clientId = url.searchParams.get("clientId");
      if (!token || !clientId) throw new Error("missing credentials");
      const user = await db.user.findUnique({ where: { agentToken: token } });
      if (!user) throw new Error("bad token");
      const session = await db.session.findFirst({ where: { clientId, ownerId: user.id } });
      if (!session) throw new Error("unknown client");
      agentWss.handleUpgrade(req, socket, head, (ws) => {
        agentWss.emit("connection", ws, req, { user, clientId, session });
      });
    } else if (url.pathname === "/ws/panel") {
      const ticket = url.searchParams.get("ticket") ?? "";
      const data = verifyWsTicket(ticket);
      if (!data) throw new Error("bad ticket");
      panelWss.handleUpgrade(req, socket, head, (ws) => {
        panelWss.emit("connection", ws, req, { userId: data.uid });
      });
    } else {
      socket.destroy();
    }
  } catch (err) {
    socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
    socket.destroy();
  }
});

agentWss.on("connection", async (ws: WebSocket, req: http.IncomingMessage, meta: { user: { id: string }; clientId: string; session: { id: string; hostname: string; user: string; ip: string; geo: string | null; os: string; browser: string | null; version: string | null } }) => {
  const existing = agents.get(meta.clientId);
  if (existing && existing.ws !== ws) {
    existing.ws.close(4001, "Superseded by a new connection");
  }
  const now = Date.now();
  const agent: Agent = {
    ws,
    userId: meta.user.id,
    clientId: meta.clientId,
    sessionId: meta.session.id,
    hostname: meta.session.hostname,
    user: meta.session.user,
    ip: meta.session.ip,
    geo: meta.session.geo,
    os: meta.session.os,
    browser: meta.session.browser,
    version: meta.session.version,
    connectedAt: now,
    ping: 0,
    lastPong: now,
    lastSeenWrite: now,
  };
  agents.set(meta.clientId, agent);
  await markOnline(meta.session.id, true);
  broadcast(meta.user.id, { type: "agent:online", clientId: meta.clientId, hostname: meta.session.hostname });
  await pushClients(meta.user.id);
  console.log(`[agent] ${meta.session.hostname} (${meta.clientId}) connected`);

  ws.on("pong", () => {
    agent.ping = Math.max(1, Date.now() - agent.lastPong);
    agent.lastPong = Date.now();
  });

  ws.on("message", (raw) => void onAgentMessage(agent, raw));
  ws.on("close", async () => {
    if (agents.get(meta.clientId)?.ws !== ws) return;
    agents.delete(meta.clientId);
    await markOnline(meta.session.id, false);
    broadcast(meta.user.id, { type: "agent:offline", clientId: meta.clientId });
    await pushClients(meta.user.id);
    console.log(`[agent] ${meta.session.hostname} disconnected`);
  });
  ws.on("error", () => ws.close());
});

panelWss.on("connection", async (ws: WebSocket, _req: http.IncomingMessage, meta: { userId: string }) => {
  console.log(`[panel] user ${meta.userId} connected`);
  const panel: Panel = { ws, userId: meta.userId, lastPong: Date.now() };
  panels.set(ws, panel);
  let set = panelsByUser.get(meta.userId);
  if (!set) {
    set = new Set();
    panelsByUser.set(meta.userId, set);
  }
  set.add(ws);
  ws.on("pong", () => (panel.lastPong = Date.now()));
  ws.on("message", (raw) => void onPanelMessage(panel, raw));
  ws.on("close", () => {
    panels.delete(ws);
    panelsByUser.get(meta.userId)?.delete(ws);
  });
  ws.on("error", () => ws.close());
  send(ws, { type: "clients", clients: await clientList(meta.userId) });
});

setInterval(() => {
  for (const agent of agents.values()) {
    agent.lastPong = Date.now();
    if (agent.ws.readyState === WebSocket.OPEN) agent.ws.ping();
  }
  for (const panel of panels.values()) {
    if (panel.ws.readyState === WebSocket.OPEN) panel.ws.ping();
  }
}, 20_000);

setInterval(() => {
  const cutoff = Date.now() - 70_000;
  for (const [clientId, agent] of agents) {
    if (agent.lastPong < cutoff) {
      agent.ws.terminate();
      agents.delete(clientId);
      void markOnline(agent.sessionId, false);
      void pushClients(agent.userId);
    }
  }
  for (const [ws, panel] of panels) {
    if (panel.lastPong < cutoff) ws.terminate();
  }
}, 25_000);

// Optional Redis fanout: run API publish events for live dashboards.
const redisUrl = process.env.REDIS_URL;
let sub: Redis | null = null;
if (redisUrl) {
  sub = new Redis(redisUrl);
  sub.on("error", () => {});
  void sub.subscribe("emerald:log", "emerald:session");
  sub.on("message", (channel, raw) => {
    try {
      const data = JSON.parse(raw) as { ownerId?: string; clientId?: string };
      if (!data.ownerId) return;
      if (channel === "emerald:log") broadcast(data.ownerId, { type: "log:new", ...data });
      if (channel === "emerald:session") void pushClients(data.ownerId);
    } catch {
      // ignore
    }
  });
}

server.listen(port, () => {
  console.log(`[ws] Emerald control socket listening on :${port}`);
});

async function shutdown() {
  console.log("[ws] shutting down");
  for (const agent of agents.values()) agent.ws.close(1001, "Server shutdown");
  for (const ws of panels.keys()) ws.close(1001, "Server shutdown");
  await db.$disconnect().catch(() => {});
  sub?.disconnect();
  server.close();
  setTimeout(() => process.exit(0), 500);
}
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

