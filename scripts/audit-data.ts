import "dotenv/config";
import { PrismaClient } from "@prisma/client";

/**
 * Read-only diagnostics: sessions per host, hit flood, category totals.
 *   npx tsx scripts/audit-data.ts
 */
const db = new PrismaClient();

const sessions = await db.session.findMany({ orderBy: { lastSeen: "desc" } });
const byHost = new Map<string, typeof sessions>();
for (const s of sessions) {
  const key = s.hostname.trim().toLowerCase();
  byHost.set(key, [...(byHost.get(key) ?? []), s]);
}
console.log(`sessions=${sessions.length} hosts=${byHost.size}`);
for (const [host, list] of byHost) {
  console.log(`  ${host}: ${list.length} session(s) — ${list.map((s) => `${s.clientId.slice(0, 8)}@${s.lastSeen.toISOString().slice(0, 16)}`).join(", ")}`);
}

const counts = await db.logEntry.groupBy({ by: ["category"], _count: { _all: true } });
console.log("categories:", counts.map((c) => `${c.category}=${c._count._all}`).join(", "));

const rawHits = await db.logEntry.count({ where: { category: "hits", dedupeKey: null } });
console.log(`hits without dedupeKey: ${rawHits} (run \`npx tsx scripts/dedupe-logs.ts --hits\` to collapse)`);

const modules = await db.logEntry.groupBy({ by: ["module"], where: { category: "hits" }, _count: { _all: true } });
console.log("hit modules:", modules.sort((a, b) => b._count._all - a._count._all).slice(0, 12).map((m) => `${m.module}=${m._count._all}`).join(", "));

await db.$disconnect();
