import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const b = await db.build.findMany({
  select: { id: true, filename: true, status: true, createdAt: true, fileSize: true },
  orderBy: { createdAt: "desc" },
  take: 12,
});
console.log(JSON.stringify(b, null, 1));
console.log(
  JSON.stringify(
    await db.siteConfig.findMany({ where: { key: { in: ["publicBuildId", "headline", "eyebrow"] } } }),
  ),
);
await db.$disconnect();

