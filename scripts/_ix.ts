import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const d = new PrismaClient();
const r = await d.$queryRaw`SELECT indexname FROM pg_indexes WHERE tablename = 'LogEntry'`;
console.log(JSON.stringify(r));
await d.$disconnect();
