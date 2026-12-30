import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const d = new PrismaClient();
const b = await d.build.findMany({ orderBy: { createdAt: "desc" }, take: 3, select: { filename:true, status:true, error:true, fileSize:true } });
console.log(JSON.stringify(b));
await d.$disconnect();
