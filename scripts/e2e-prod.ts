import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { WebSocket } from "ws";

/**
 * End-to-end production check. Logs in over HTTP (so the ticket is signed by the *deployed*
 * secret), opens a panel socket, and drives the live agent through the command whitelist.
 *
 * Env: PANEL_URL, ADMIN_EMAIL, ADMIN_PASSWORD, DATABASE_URL
 */
const db = new PrismaClient();
const http = (process.env.PANEL_URL || "https://mrcodingguy.de").replace(/\/$/, "");
const wsBase = http.replace(/^http/, "ws");
const email = process.env.ADMIN_EMAIL || "luca1411w@gmail.com";
const password = process.env.ADMIN_PASSWORD || "Emerald!2026";

let cookie = "";

async function call(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (cookie) headers.set("cookie", cookie);
  const res = await fetch(http + path, { ...init, headers, redirect: "manual" });
  const set = res.headers.getSetCookie?.() ?? [];
  if (set.length) cookie = set.map((c) => c.split(";")[0]).join("; ");
  return res;
}

// 1) Auth.js credentials login.
const csrfRes = await call("/api/auth/csrf");
const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
const body = new URLSearchParams({ email, password, csrfToken, json: "true" });
await call("/api/auth/callback/credentials", {
  method: "POST",
  headers: { "content-type": "application/x-www-form-urlencoded" },
  body,
});
if (!cookie) throw new Error("login failed (no session cookie)");

// 2) Panel ticket + target agent.
const ticketRes = await call("/api/ws/ticket", { method: "POST" });
const { ticket } = (await ticketRes.json()) as { ticket?: string };
if (!ticket) throw new Error("no ticket issued");

const admin = await db.user.findFirstOrThrow({ where: { email } });
const session = await db.session.findFirst({
  where: { ownerId: admin.id, online: true },
  orderBy: { lastSeen: "desc" },
});
if (!session) throw new Error("no online agent");
console.log("target:", session.hostname);

const ws = new WebSocket(`${wsBase}/ws/panel?ticket=${ticket}`);
const results: Record<string, unknown> = {};
let clientId: string | null = null;
let started = false;

function send(cmd: string, payload: unknown, id: string) {
  ws.send(JSON.stringify({ type: "command", clientId, cmd, payload, id }));
}

ws.on("message", (raw) => {
  const msg = JSON.parse(raw.toString()) as {
    type: string;
    clients?: { clientId: string }[];
    id?: string;
    ok?: boolean;
    error?: string;
    data?: unknown;
  };
  if (msg.type === "clients" && !started) {
    started = true;
    clientId = msg.clients?.find((c) => c.clientId === session.clientId)?.clientId ?? null;
    if (!clientId) {
      console.log("agent missing from list");
      ws.close();
      return;
    }
    send("proc.list", {}, "procs");
    send("shell.exec", { command: "whoami" }, "shell");
    send("fs.list", { path: "C:\\" }, "ls");
  }
  if (msg.type === "result" && msg.id) results[msg.id] = msg.ok ? msg.data : msg.error;
});

ws.on("error", (e) => console.log("ws error", e.message));
await new Promise<void>((resolve) => ws.on("open", () => resolve()));
await new Promise((r) => setTimeout(r, 9000));

const answered = Object.keys(results).length;
console.log("answers:", answered, JSON.stringify(results).slice(0, 200));
ws.close();
await db.$disconnect();
process.exit(answered >= 2 ? 0 : 1);
