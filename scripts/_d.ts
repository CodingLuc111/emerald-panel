import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const d = new PrismaClient();
const x = await d.build.findMany({ select: { id:true, status:true, fileKey:true, fileSize:true } });
console.log(JSON.stringify(x));
console.log(JSON.stringify(await d.siteConfig.findMany()));
await d.$disconnect();
