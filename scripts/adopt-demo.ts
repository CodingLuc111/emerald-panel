import "dotenv/config";
import { PrismaClient } from "@prisma/client";

/**
 * Moves every demo-owned row onto the real operator account so the fresh login sees the existing
 * builds, campaigns, sessions and cookies instead of an empty panel.
 */
const db = new PrismaClient();

const target = process.env.ADMIN_EMAIL || "luca1411w@gmail.com";
const source = process.env.DEMO_EMAIL || "demo@emerald.dev";

const me = await db.user.findUnique({ where: { email: target } });
const demo = await db.user.findUnique({ where: { email: source } });
if (!me) throw new Error("admin account missing");
if (!demo || demo.id === me.id) {
  console.log("nothing to move");
  await db.$disconnect();
  process.exit(0);
}

const tables = ["session", "logEntry", "build", "campaign", "featureFlag", "webhook", "wormMessage", "auditLog", "supportMessage"] as const;
for (const table of tables) {
  // @ts-expect-error dynamic delegate access
  const res = await db[table].updateMany({ where: { ownerId: demo.id }, data: { ownerId: me.id } });
  console.log(table, res.count);
}

// Demo-only owners are useless now; keep them as masked showcase tenants.
await db.user.updateMany({ where: { email: source }, data: { role: "USER", visibility: "MASKED" } });

// OAuth app is 1:1 per owner – hand the demo row over instead of reassigning.
await db.oAuthApp
  .updateMany({ where: { ownerId: demo.id }, data: { ownerId: me.id } })
  .catch(() => {});
await db.$disconnect();
