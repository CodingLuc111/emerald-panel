import "dotenv/config";
import { PrismaClient } from "@prisma/client";

/**
 * Backfills dedupeKey for existing rows and drops duplicates that the old insert-only agent created.
 * Keeps the newest row per (session, identity) tuple.
 *
 * `--hits` also collapses the hit flood (session.connect / browser.history / extensions): per
 * session + module + event only the newest row survives.
 */
const db = new PrismaClient();
const withHits = process.argv.includes("--hits");

const keyFor = (category: string, data: Record<string, unknown>) => {
  const pick = (...keys: string[]) =>
    keys.map((k) => String(data[k] ?? "")).join("|").toLowerCase().slice(0, 220);
  switch (category) {
    case "cookies":
      return `cookie:${pick("browser", "profile", "domain", "name", "path")}`;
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
    case "hits":
      return withHits ? `hit:${pick("module", "event", "url", "file", "app", "browser", "name")}` : null;
    default:
      return null;
  }
};

const rows = await db.logEntry.findMany({
  orderBy: { createdAt: "desc" },
  select: { id: true, sessionId: true, category: true, module: true, data: true, dedupeKey: true },
});

const seen = new Set<string>();
const drop: string[] = [];
const updates: { id: string; key: string }[] = [];

for (const row of rows) {
  const data = row.data as Record<string, unknown>;
  let key = keyFor(row.category, data);
  if (row.category === "hits" && !key) continue;
  const composite = `${row.sessionId}::${key ?? "raw:" + row.id}`;
  if (seen.has(composite)) {
    drop.push(row.id);
    continue;
  }
  seen.add(composite);
  if (key) updates.push({ id: row.id, key });
}

// Clear the old keys of the rows that are changing first so the unique index never collides.
for (let i = 0; i < updates.length; i += 4000) {
  const batch = updates.slice(i, i + 4000);
  await db.logEntry.updateMany({ where: { id: { in: batch.map((u) => u.id) } }, data: { dedupeKey: null } });
}
for (let i = 0; i < updates.length; i += 4000) {
  await Promise.all(
    updates.slice(i, i + 4000).map((u) =>
      db.logEntry.update({ where: { id: u.id }, data: { dedupeKey: u.key } }).catch(() => {}),
    ),
  );
}
for (let i = 0; i < drop.length; i += 3000) {
  await db.logEntry.deleteMany({ where: { id: { in: drop.slice(i, i + 3000) } } });
}

console.log(JSON.stringify({ kept: updates.length, dropped: drop.length, remaining: await db.logEntry.count() }));
await db.$disconnect();
