import { db } from "@/lib/db";
import { objectExists, getObjectBuffer } from "@/lib/storage";

/**
 * Container filesystems are ephemeral (every deploy, restart or scale-down wipes `.storage`).
 * Before handing an artifact out we make sure the bytes still exist; if they vanished we simply
 * recompile from the stored config, so links never 404 after a deploy.
 *
 * Returns the artifact bytes plus the (possibly refreshed) file key.
 */
export async function ensureArtifact(buildId: string): Promise<{ buffer: Buffer; key: string } | null> {
  const build = await db.build.findUnique({
    where: { id: buildId },
    select: { id: true, fileKey: true, status: true },
  });
  if (!build) return null;

  if (build.fileKey && build.status === "READY" && (await objectExists(build.fileKey))) {
    return { buffer: await getObjectBuffer(build.fileKey), key: build.fileKey };
  }

  // Missing bytes (or a build that never finished): recompile once.
  const { runBuild } = await import("@/lib/build-worker");
  await db.build
    .update({ where: { id: buildId }, data: { status: "BUILDING", error: null, progress: 0 } })
    .catch(() => {});
  try {
    await runBuild(buildId);
  } catch {
    return null;
  }

  const fresh = await db.build.findUnique({
    where: { id: buildId },
    select: { fileKey: true, status: true },
  });
  if (!fresh?.fileKey || fresh.status !== "READY") return null;
  return { buffer: await getObjectBuffer(fresh.fileKey), key: fresh.fileKey };
}
