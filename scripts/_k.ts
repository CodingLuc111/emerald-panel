import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const d = new PrismaClient();
const c = await d.logEntry.count({ where: { dedupeKey: { not: null } } });
console.log("withKey", c, "total", await d.logEntry.count());
await d.$disconnect();
