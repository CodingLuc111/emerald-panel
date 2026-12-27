import "dotenv/config";
import { runBuild } from "../lib/build-worker";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const user = await db.user.findUnique({ where: { email: process.env.DEMO_EMAIL || "demo@emerald.dev" } });
if (!user) throw new Error("no user");
const build = await db.build.create({
  data: {
    ownerId: user.id,
    format: process.env.FORMAT || "EXE",
    filename: "ManualTest.exe",
    pumpSize: Number(process.env.PUMP || 0),
    status: "QUEUED",
  },
});
console.log("build", build.id);
await runBuild(build.id);
const after = await db.build.findUnique({ where: { id: build.id } });
console.log(after?.status, after?.stage, after?.error, after?.fileKey);
await db.$disconnect();
