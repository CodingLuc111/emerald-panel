import "dotenv/config";
import { db } from "../lib/db";
import { runBuild } from "../lib/build-worker";
import { objectExists } from "../lib/storage";

/**
 * Runs at container build time. Container filesystems are ephemeral, so every installer that is
 * referenced publicly (the pinned landing build and all campaign builds) is compiled into the image
 * once. Downloads then hit local disk instead of compiling on first request.
 */
async function main() {
  const config = await db.siteConfig.findUnique({ where: { key: "publicBuildId" } });
  const campaigns = await db.campaign.findMany({ where: { buildId: { not: null } }, select: { buildId: true } });

  const ids = new Set<string>();
  if (config?.value) ids.add(config.value);
  for (const c of campaigns) if (c.buildId) ids.add(c.buildId);

  const targets = await db.build.findMany({
    where: { id: { in: [...ids] }, status: "READY" },
    select: { id: true, fileKey: true, filename: true },
  });

  console.log(`[prebuild] ${targets.length} artifact(s) referenced`);
  for (const build of targets) {
    if (build.fileKey && (await objectExists(build.fileKey))) {
      console.log(`[prebuild] present ${build.filename}`);
      continue;
    }
    console.log(`[prebuild] compiling ${build.filename}`);
    await runBuild(build.id).catch((err) => console.error("[prebuild] failed", build.filename, err));
  }
}

main()
  .catch((err) => console.error("[prebuild] error", err))
  .finally(() => db.$disconnect());
