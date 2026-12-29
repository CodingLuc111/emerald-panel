import path from "node:path";
import { readFile } from "node:fs/promises";
import { db } from "@/lib/db";
import { objectExists } from "@/lib/storage";

/**
 * Runs inside the container image. Copies the locally precompiled installers into `.storage` so the
 * first ad click streams bytes instead of compiling Go on 0.1 vCPU.
 */
async function main() {
  const dir = path.join(process.cwd(), "assets", "prebuilt");
  const { readdir, mkdir, writeFile } = await import("node:fs/promises");
  const files = await readdir(dir).catch(() => [] as string[]);
  if (files.length === 0) {
    console.log("[prebuild] nothing to seed");
    return;
  }

  for (const file of files) {
    if (!file.endsWith(".bin")) continue;
    const id = file.slice(0, -4);
    const build = await db.build.findUnique({ where: { id } });
    if (!build) continue;
    const key = build.fileKey ?? `builds/prebuilt/${id}.bin`;
    const bytes = await readFile(path.join(dir, file));
    if (build.fileKey && (await objectExists(key))) {
      console.log(`[prebuild] present ${build.filename}`);
      continue;
    }
    const target = path.join(process.cwd(), ".storage", key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes);
    await db.build
      .update({
        where: { id },
        data: { status: "READY", progress: 100, stage: "Ready", fileKey: key, fileSize: bytes.byteLength, error: null },
      })
      .catch(() => {});
    console.log(`[prebuild] seeded ${build.filename} ${bytes.byteLength}`);
  }
}

main()
  .catch((err) => console.error("[prebuild] error", err))
  .finally(() => db.$disconnect());
