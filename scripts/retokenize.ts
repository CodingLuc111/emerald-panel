import "dotenv/config";
import { PrismaClient } from "@prisma/client";

/** Re-point every existing build/campaign config at the new operator agent token. */
const db = new PrismaClient();
const me = await db.user.findUnique({ where: { email: process.env.ADMIN_EMAIL || "luca1411w@gmail.com" } });
if (!me) throw new Error("admin missing");

const builds = await db.build.findMany({ select: { id: true, configJson: true } });
let touched = 0;
for (const b of builds) {
  if (!b.configJson) continue;
  const cfg = b.configJson as Record<string, unknown>;
  cfg.token = me.agentToken;
  await db.build.update({ where: { id: b.id }, data: { configJson: cfg as never } });
  touched++;
}
console.log("retokenized", touched, me.agentToken);
await db.$disconnect();
