import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const d = new PrismaClient();
console.log(JSON.stringify(await d.user.findMany({ select: { email:true, role:true, visibility:true, plan:true } })));
await d.$disconnect();
