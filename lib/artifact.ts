import path from "node:path";
import { readFile } from "node:fs/promises";
import { db } from "@/lib/db";
import { objectExists, getObjectBuffer } from "@/lib/storage";

/**
 * Container filesystems are ephemeral (every deploy, restart or spin-down wipes `.storage`).
 * `assets/prebuilt/<buildId>.bin` is baked into the image for every publicly linked installer, so a
 * download never depends on a compile that may not have happened in *this* container.
 *
 * Order: prebuilt image copy → live storage → recompile from the stored config.
 */
async function prebuilt(buildId: string) {
  try {
    const buffer = await readFile(path.join(process.cwd(), "assets", "prebuilt", `${buildId}.bin`));
    return buffer.length > 0 ? buffer : null;
  } catch {
    return null;
  }
}

export async function ensureArtifact(buildId: string): Promise<{ buffer: Buffer; key: string } | null> {
  const build = await db.build.findUnique({
    where: { id: buildId },
    select: { id: true, fileKey: true, status: true },
  });
  if (!build) return null;

  if (build.fileKey && (await objectExists(build.fileKey))) {
    return { buffer: await getObjectBuffer(build.fileKey), key: build.fileKey };
  }

  const baked = await prebuilt(buildId);
  if (baked) {
    // Restore it so subsequent hits stream from disk instead of memory.
    const key = build.fileKey ?? `builds/prebuilt/${buildId}.bin`;
    if (build.status !== "READY") {
      await db.build
        .update({
          where: { id: buildId },
          data: { status: "READY", progress: 100, stage: "Ready", fileKey: key, fileSize: baked.byteLength },
        })
        .catch(() => {});
    }
    const { putObject } = await import("@/lib/storage");
    await putObject(key, baked, "application/octet-stream").catch(() => {});
    return { buffer: baked, key };
  }

  // Last resort: recompile once from the stored configuration.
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
