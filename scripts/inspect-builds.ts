import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { existsSync } from "node:fs";
import path from "node:path";

const db = new PrismaClient();
const builds = await db.build.findMany({
  select: { filename: true, status: true, fileSize: true, fileKey: true, error: true },
  orderBy: { createdAt: "desc" },
  take: 10,
});
for (const b of builds) {
  const onDisk = b.fileKey ? existsSync(path.join(".storage", b.fileKey)) : false;
  console.log(`${b.status.padEnd(9)} ${String(b.fileSize ?? "-").padStart(9)} disk=${onDisk} ${b.filename} ${b.error?.slice(0, 80) ?? ""}`);
}
await db.$disconnect();
