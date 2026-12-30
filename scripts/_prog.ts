import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const d = new PrismaClient();
const b = await d.build.findFirst({ orderBy: { createdAt: "desc" } });
console.log(b?.id, b?.status, b?.progress, b?.stage, b?.error);
await d.$disconnect();
