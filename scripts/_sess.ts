import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const d = new PrismaClient();
const s = await d.session.findMany({ select: { id:true, hostname:true, user:true, ip:true, createdAt:true, lastSeen:true, _count:{select:{logs:true}} }, orderBy:{createdAt:"asc"} });
for (const x of s) console.log(x.hostname, x.ip, x._count.logs, x.createdAt.toISOString());
await d.$disconnect();
