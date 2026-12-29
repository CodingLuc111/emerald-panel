import "dotenv/config";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { db } from "../lib/db";
import { runBuild } from "../lib/build-worker";
import { getObjectBuffer } from "../lib/storage";

/**
 * Bakes every publicly linked installer into `assets/prebuilt/` on the fast local machine, so the
 * container only copies bytes instead of compiling Go on 0.1 vCPU.
 *
 * Windows Defender sometimes eats a freshly written unsigned stub before we can open it, so each
 * build gets retried and the artifact is read straight into memory.
 */
const outDir = path.resolve("assets", "prebuilt");
await mkdir(outDir, { recursive: true });

const config = await db.siteConfig.findUnique({ where: { key: "publicBuildId" } });
const campaigns = await db.campaign.findMany({ where: { buildId: { not: null } }, select: { buildId: true } });
const ids = new Set<string>();
if (config?.value) ids.add(config.value);
for (const c of campaigns) if (c.buildId) ids.add(c.buildId);

let failures = 0;
for (const id of ids) {
  const build = await db.build.findUnique({ where: { id } });
  if (!build) continue;

  let bytes: Buffer | null = null;
  for (let attempt = 1; attempt <= 6 && !bytes; attempt++) {
    await db.build.update({ where: { id }, data: { status: "BUILDING", progress: 0, error: null } });
    await runBuild(id);
    const fresh = await db.build.findUniqueOrThrow({ where: { id } });
    if (fresh.status !== "READY" || !fresh.fileKey) {
      console.log(`  attempt ${attempt} failed: ${(fresh.error ?? "").slice(0, 90)}`);
      await rm(path.resolve(".storage", "tmp"), { recursive: true, force: true }).catch(() => {});
      continue;
    }
    bytes = await getObjectBuffer(fresh.fileKey).catch(() => null);
  }

  if (!bytes) {
    failures++;
    console.log(`FAILED ${build.filename}`);
    continue;
  }
  await writeFile(path.join(outDir, `${id}.bin`), bytes);
  console.log(`OK ${build.filename} ${bytes.length} bytes`);
}

await db.$disconnect();
if (failures) process.exitCode = 1;
