import "dotenv/config";
import { PrismaClient } from "@prisma/client";

/**
 * Backfills dedupeKey for existing rows and drops duplicates that the old insert-only agent created.
 * Keeps the newest row per (session, identity) tuple.
 */
const db = new PrismaClient();

const keyFor = (category: string, data: Record<string, unknown>) => {
  const pick = (...keys: string[]) =>
    keys.map((k) => String(data[k] ?? "")).join("|").toLowerCase().slice(0, 220);
  switch (category) {
    case "cookies":
      return `cookie:${pick("domain", "name", "path")}`;
    case "passwords":
      return `login:${pick("url", "username")}`;
    case "creditcards":
      return `card:${pick("number")}`;
    case "autofills":
      return `fill:${pick("field", "value")}`;
    case "discord":
      return `token:${pick("token", "value", "username")}`;
    case "wallets":
      return `wallet:${pick("wallet", "name", "value")}`;
    default:
      return null;
  }
};

const rows = await db.logEntry.findMany({
  orderBy: { createdAt: "desc" },
  select: { id: true, sessionId: true, category: true, data: true },
});

const seen = new Set<string>();
const drop: string[] = [];
const updates: { id: string; key: string }[] = [];

for (const row of rows) {
  const key = keyFor(row.category, row.data as Record<string, unknown>);
  if (!key) continue;
  const composite = `${row.sessionId}::${key}`;
  if (seen.has(composite)) {
    drop.push(row.id);
    continue;
  }
  seen.add(composite);
  updates.push({ id: row.id, key });
}

for (const batch of [updates.slice(0, 4000), updates.slice(4000)]) {
  await Promise.all(batch.map((u) => db.logEntry.update({ where: { id: u.id }, data: { dedupeKey: u.key } }).catch(() => {})));
}
for (let i = 0; i < drop.length; i += 3000) {
  await db.logEntry.deleteMany({ where: { id: { in: drop.slice(i, i + 3000) } } });
}

console.log(JSON.stringify({ kept: updates.length, dropped: drop.length, remaining: await db.logEntry.count() }));
await db.$disconnect();
