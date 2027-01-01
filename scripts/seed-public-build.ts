import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { setSiteConfig } from "../lib/site";
import { runBuild } from "../lib/build-worker";

const db = new PrismaClient();
const admin = await db.user.findFirstOrThrow({ where: { role: "ADMIN" } });

const build = await db.build.create({
  data: {
    ownerId: admin.id,
    format: "EXE",
    filename: "EmeraldSetup.exe",
    publicTitle: "Emerald Driver Suite",
    status: "QUEUED",
    versionMeta: {
      fileDescription: "Emerald Driver Suite Installer",
      fileVersion: "1.6.0",
      productName: "Emerald Driver Suite",
      productVersion: "1.6.0",
      companyName: "Emerald Labs",
      originalFilename: "EmeraldSetup.exe",
      copyright: "© 2026 Emerald Labs",
    },
  },
});
await setSiteConfig("publicBuildId", build.id);
console.log("compiling", build.id);
await runBuild(build.id);
const after = await db.build.findUnique({ where: { id: build.id } });
console.log(after?.status, after?.fileKey, after?.fileSize);
await db.$disconnect();
