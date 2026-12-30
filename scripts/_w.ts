import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const d = new PrismaClient();
const w = await d.logEntry.findMany({
  where: { category: "wallets" },
  orderBy: { createdAt: "desc" },
  take: 5,
  select: { data: true },
});
for (const r of w) {
  const x = r.data as Record<string, unknown>;
  console.log(x.wallet, x.type, x.cipher ?? "-", String(x.payload ?? x.vault ?? "").slice(0, 50));
}
console.log("count", await d.logEntry.count({ where: { category: "wallets" } }));
await d.$disconnect();
