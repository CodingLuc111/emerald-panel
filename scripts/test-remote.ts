import "dotenv/config";
import { createHmac } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { WebSocket } from "ws";

const db = new PrismaClient();
const user = await db.user.findUniqueOrThrow({
  where: { email: process.env.DEMO_EMAIL || "demo@emerald.dev" },
});
const session = await db.session.findFirst({ where: { ownerId: user.id, online: true } });
if (!session) throw new Error("No online session");

const payload = Buffer.from(JSON.stringify({ uid: user.id, exp: Date.now() + 600000 })).toString("base64url");
const sig = createHmac("sha256", process.env.AUTH_SECRET!).update(payload).digest("base64url");
const ws = new WebSocket(`ws://localhost:3001/ws/panel?ticket=${payload}.${sig}`);
const run = (id: string, cmd: string, payload: Record<string, unknown> = {}) =>
  new Promise<Record<string, any>>((resolve) => {
    const timer = setTimeout(() => resolve({ id, ok: false, error: "timeout" }), 30000);
    const handler = (raw: any) => {
      const msg = JSON.parse(String(raw));
      if (msg.type === "result" && msg.id === id) {
        clearTimeout(timer);
        ws.off("message", handler);
        resolve(msg);
      }
    };
    ws.on("message", handler);
    ws.send(JSON.stringify({ type: "command", clientId: session.clientId, id, cmd, payload }));
  });

await new Promise((r) => ws.on("open", r));
const json = (x: unknown) => JSON.stringify(x).slice(0, 300);
console.log("list", json(await run("1", "fs.list", { path: "%APPDATA%" })));
console.log("shell", json(await run("2", "shell.exec", { command: "whoami" })));
console.log("proc", json((await run("3", "proc.list")).data?.processes?.slice(0, 2)));
console.log("screen", json(await run("4", "screen.start", { fps: 2 })));
const frame = await new Promise<Record<string, any>>((resolve) => {
  const handler = (raw: any) => {
    const msg = JSON.parse(String(raw));
    if (msg.type === "event" && msg.event === "screen.frame") {
      ws.off("message", handler);
      resolve({ bytes: msg.payload.data.length, mime: msg.payload.mime });
    }
    if (msg.type === "event" && msg.event === "screen.error") resolve(msg.payload);
  };
  ws.on("message", handler);
  setTimeout(() => resolve({ timeout: true }), 8000);
});
console.log("frame", json(frame));
console.log("stop", json(await run("5", "screen.stop")));
ws.close();
await db.$disconnect();


