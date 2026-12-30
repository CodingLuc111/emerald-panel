import "dotenv/config";
import { PrismaClient } from "@prisma/client";

/**
 * Removes the seeded demo sessions (and their logs) so only real machine hits remain.
 * Campaign counters are reset to zero as well – they were seeded placeholders.
 */
const db = new PrismaClient();

const keep = process.env.KEEP_HOSTS?.split(",").map((h) => h.trim()).filter(Boolean) ?? [
  "DESKTOP-VDDNRD7",
];

const sessions = await db.session.findMany({ select: { id: true, hostname: true } });
const doomed = sessions.filter((s) => !keep.includes(s.hostname));

if (doomed.length) {
  const ids = doomed.map((s) => s.id);
  const logs = await db.logEntry.deleteMany({ where: { sessionId: { in: ids } } });
  await db.session.deleteMany({ where: { id: { in: ids } } });
  console.log(`removed ${doomed.length} sessions / ${logs.count} logs:`, doomed.map((d) => d.hostname).join(", "));
}

const campaigns = await db.campaign.updateMany({ data: { downloads: 0, views: 0 } });
console.log(`reset ${campaigns.count} campaign counters`);
console.log(JSON.stringify({ sessions: await db.session.count(), logs: await db.logEntry.count() }));
await db.$disconnect();
