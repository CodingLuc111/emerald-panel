"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { deleteObject, putObject } from "@/lib/storage";
import { runBuild } from "@/lib/build-worker";
import { randomToken } from "@/lib/utils";

export type BuildActionState = {
  error?: string;
  buildId?: string;
};

const FORMATS = ["EXE", "JAR", "DLL", "MOD"] as const;

export async function startBuildAction(
  _: BuildActionState,
  formData: FormData,
): Promise<BuildActionState> {
  const user = await requireUser();
  const format = String(formData.get("format") ?? "EXE");
  if (!FORMATS.includes(format as (typeof FORMATS)[number])) {
    return { error: "Choose a valid build format." };
  }
  const rawName = String(formData.get("filename") ?? "emerald").trim();
  if (!/^[a-zA-Z0-9._ -]{1,80}$/.test(rawName)) {
    return { error: "Filename may only contain letters, numbers, dots, dashes and spaces." };
  }
  const ext = format === "EXE" ? "exe" : format === "DLL" ? "dll" : "jar";
  const filename = rawName.toLowerCase().endsWith(`.${ext}`) ? rawName : `${rawName}.${ext}`;

  const pumpSize = Math.max(0, Math.min(660, Number(formData.get("pump") ?? 0) || 0));
  const advancedZip = formData.get("advancedZip") === "on";

  const versionMeta = {
    fileDescription: String(formData.get("fileDescription") ?? "").slice(0, 200),
    fileVersion: String(formData.get("fileVersion") ?? "").slice(0, 40),
    productName: String(formData.get("productName") ?? "").slice(0, 200),
    productVersion: String(formData.get("productVersion") ?? "").slice(0, 40),
    companyName: String(formData.get("companyName") ?? "").slice(0, 200),
    originalFilename: String(formData.get("originalFilename") ?? "").slice(0, 200),
    copyright: String(formData.get("copyright") ?? "").slice(0, 300),
  };
  if (versionMeta.fileVersion && !/^\d+(\.\d+){0,3}$/.test(versionMeta.fileVersion)) {
    return { error: "File version must look like 10.42.0 (numbers and dots)." };
  }
  if (versionMeta.productVersion && !/^\d+(\.\d+){0,3}$/.test(versionMeta.productVersion)) {
    return { error: "Product version must look like 1.42.0 (numbers and dots)." };
  }

  let iconKey: string | null = null;
  let iconUrl: string | null = null;
  const icon = formData.get("icon");
  if (icon instanceof File && icon.size > 0) {
    if (icon.size > 2 * 1024 * 1024) return { error: "Icon exceeds 2 MB." };
    const bytes = Buffer.from(await icon.arrayBuffer());
    if (bytes[0] !== 0 || bytes[1] !== 0 || bytes[2] !== 1 || bytes[3] !== 0) {
      return { error: "Upload a valid Windows .ico file." };
    }
    iconKey = `icons/${user.id}/${randomToken(8)}.ico`;
    await putObject(iconKey, bytes, "image/x-icon");
    iconUrl = `/api/files/${iconKey}`;
  }

  let binderKey: string | null = null;
  let binderName: string | null = null;
  const binder = formData.get("binder");
  if (binder instanceof File && binder.size > 0) {
    if (binder.size > 200 * 1024 * 1024) return { error: "Binder exceeds the 200 MB limit." };
    binderKey = `builds/${user.id}/binder-${randomToken(8)}.exe`;
    await putObject(binderKey, Buffer.from(await binder.arrayBuffer()), "application/octet-stream");
    binderName = binder.name.slice(0, 120);
  }

  const build = await db.build.create({
    data: {
      ownerId: user.id,
      format,
      filename,
      pumpSize,
      binder: binderKey,
      binderName,
      iconKey,
      iconUrl,
      versionMeta,
      advancedZip,
      status: "QUEUED",
      progress: 0,
    },
  });

  await audit(user.id, "build.start", { buildId: build.id, format, filename });
  void runBuild(build.id).catch(async (err) => {
    await db.build
      .update({
        where: { id: build.id },
        data: { status: "FAILED", error: String(err).slice(0, 1000), stage: "Failed" },
      })
      .catch(() => {});
  });

  return { buildId: build.id };
}

export async function deleteBuildAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const build = await db.build.findFirst({ where: { id, ownerId: user.id } });
  if (!build) return;
  if (build.fileKey) await deleteObject(build.fileKey);
  if (build.zipKey) await deleteObject(build.zipKey);
  if (build.iconKey) await deleteObject(build.iconKey);
  if (build.binder) await deleteObject(build.binder);
  await db.build.delete({ where: { id } });
  await audit(user.id, "build.delete", { buildId: id });
  revalidatePath("/build");
}
