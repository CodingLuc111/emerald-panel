import "dotenv/config";
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { db } from "../lib/db";
import { runBuild } from "../lib/build-worker";
import { getObjectBuffer, putObject } from "../lib/storage";

/**
 * Recreates the public installer and the campaign builds after the old rows were deleted, then bakes
 * the artifacts into `assets/prebuilt/`.
 *
 * Public build  → EmeraldSetup.exe (the landing download)
 * Campaigns     → one build per live campaign, linked back to the campaign row
 */
const admin = await db.user.findFirstOrThrow({ where: { role: "ADMIN" } });
await mkdir(path.resolve("assets", "prebuilt"), { recursive: true });

const versionMeta = {
  fileDescription: "Windows driver and tuning service",
  fileVersion: "1.42.0.0",
  productName: "Emerald Driver Suite",
  productVersion: "1.42.0.0",
  companyName: "Emerald Labs",
  originalFilename: "EmeraldSetup.exe",
  copyright: "© 2026 Emerald Labs",
};

async function ensureBuild(filename: string, existingId?: string | null) {
  const existing = existingId ? await db.build.findUnique({ where: { id: existingId } }) : null;
  if (existing) {
    await db.build.update({ where: { id: existing.id }, data: { status: "BUILDING", progress: 0, error: null } });
    return existing.id;
  }
  // The pinned id may point at a build row that was deleted (the DB was wiped at some point) —
  // reuse that id so the baked `assets/prebuilt/<id>.bin` and the pin stay in sync.
  if (existingId) {
    const created = await db.build.create({
      data: {
        id: existingId,
        ownerId: admin.id,
        format: "EXE",
        filename,
        publicTitle: path.parse(filename).name,
        versionMeta,
        status: "BUILDING",
        progress: 0,
      },
    });
    return created.id;
  }
  const created = await db.build.create({
    data: {
      ownerId: admin.id,
      format: "EXE",
      filename,
      publicTitle: path.parse(filename).name,
      versionMeta,
      status: "BUILDING",
      progress: 0,
    },
  });
  return created.id;
}

async function compile(id: string) {
  let bytes: Buffer | null = null;
  for (let attempt = 1; attempt <= 5 && !bytes; attempt++) {
    await db.build.update({ where: { id }, data: { status: "BUILDING", progress: 0, error: null } });
    await runBuild(id);
    const fresh = await db.build.findUniqueOrThrow({ where: { id } });
    if (fresh.status !== "READY" || !fresh.fileKey) {
      console.log(`  retry ${attempt}: ${(fresh.error ?? "").slice(0, 80)}`);
      await rm(path.resolve(".storage", "tmp"), { recursive: true, force: true }).catch(() => {});
      continue;
    }
    bytes = await getObjectBuffer(fresh.fileKey).catch(() => null);
  }
  if (!bytes) throw new Error(`compile failed for ${id}`);
  await writeFile(path.join("assets", "prebuilt", `${id}.bin`), bytes);
  console.log("baked", id, bytes.length);
  return bytes;
}

// ---- public installer
const pinned = await db.siteConfig.findUnique({ where: { key: "publicBuildId" } });
let publicId = pinned?.value ?? null;
const pinnedRow = publicId ? await db.build.findUnique({ where: { id: publicId } }) : null;
publicId = await ensureBuild("EmeraldSetup.exe", pinnedRow?.id ?? null);
await db.build.update({ where: { id: publicId }, data: { filename: "EmeraldSetup.exe" } });
await db.siteConfig.upsert({
  where: { key: "publicBuildId" },
  create: { key: "publicBuildId", value: publicId },
  update: { value: publicId },
});
await compile(publicId);

// ---- campaigns
const campaigns = await db.campaign.findMany();
for (const campaign of campaigns) {
  const name = `${campaign.template.replace(/[^a-z0-9]/gi, "")}_Setup.exe`;
  const id = await ensureBuild(name, campaign.buildId);
  await db.campaign.update({ where: { id: campaign.id }, data: { buildId: id } });
  await compile(id);
}

await copyFile(path.resolve("assets", "icon.ico"), path.resolve(".storage", "icon.ico")).catch(() => {});
void putObject;
void readFile;
console.log("done");
await db.$disconnect();
