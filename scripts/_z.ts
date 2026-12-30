import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const d = new PrismaClient();
const s = await d.session.findFirst({ orderBy: { createdAt: "desc" }, select: { id: true, hostname: true } });
const g = await d.logEntry.groupBy({ by: ["category"], where: { sessionId: s!.id }, _count: { _all: true } });
console.log(s!.hostname, JSON.stringify(g));
const p = await d.logEntry.findMany({
  where: { sessionId: s!.id, category: "passwords" },
  orderBy: { createdAt: "desc" },
  take: 3,
  select: { data: true },
});
console.log(JSON.stringify(p).slice(0, 500));
const c = await d.logEntry.findMany({
  where: { sessionId: s!.id, category: "cookies" },
  orderBy: { createdAt: "desc" },
  take: 2,
  select: { data: true },
});
console.log(JSON.stringify(c).slice(0, 400));
await d.$disconnect();
