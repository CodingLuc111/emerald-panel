import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const d = new PrismaClient();
const r = await d.build.updateMany({ where: { status: "BUILDING" }, data: { status: "FAILED", stage: "Failed", error: "Interrupted by deploy" } });
console.log("reset", r.count);
await d.$disconnect();
