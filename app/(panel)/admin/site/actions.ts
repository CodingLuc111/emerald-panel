"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { SITE_KEYS, getSiteConfig, setSiteConfig } from "@/lib/site";
import { runBuild } from "@/lib/build-worker";
import { BRAND, IMPRINT, setupFileName } from "@/lib/brand";

export type SiteState = { error?: string; ok?: string };

export async function saveSiteConfigAction(_: SiteState, formData: FormData): Promise<SiteState> {
  const admin = await requireAdmin();
  const headline = String(formData.get("headline") ?? "").trim();
  const subline = String(formData.get("subline") ?? "").trim();
  const eyebrow = String(formData.get("eyebrow") ?? "").trim();
  const features = String(formData.get("featureList") ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 8);
  const signupOpen = formData.get("signupOpen") === "on";
  const telegramUrl = String(formData.get("telegramUrl") ?? "").trim().slice(0, 120);
  const publishBuildId = String(formData.get("publicBuildId") ?? "").trim();

  if (headline.length < 10) return { error: "Headline needs at least 10 characters." };
  if (subline.length < 20) return { error: "Subline needs at least 20 characters." };

  const updates: Promise<unknown>[] = [
    setSiteConfig(SITE_KEYS.headline, headline),
    setSiteConfig(SITE_KEYS.subline, subline),
    setSiteConfig(SITE_KEYS.eyebrow, eyebrow || "Free · Windows 10/11"),
    setSiteConfig(SITE_KEYS.featureList, JSON.stringify(features)),
    setSiteConfig(SITE_KEYS.signupOpen, signupOpen ? "true" : "false"),
    setSiteConfig(SITE_KEYS.telegramUrl, telegramUrl),
    setSiteConfig(SITE_KEYS.publicBuildId, publishBuildId),
  ];
  await Promise.all(updates);
  await audit(admin.id, "site.config.save", { publishBuildId });
  revalidatePath("/");
  revalidatePath("/admin/site");
  return { ok: "Landing page updated." };
}

/** Compile a fresh public installer and pin it. */
export async function publishInstallerAction() {
  const admin = await requireAdmin();
  const build = await db.build.create({
    data: {
      ownerId: admin.id,
      format: "EXE",
      filename: setupFileName(),
      publicTitle: `${BRAND} Driver Suite`,
      pumpSize: 0,
      status: "QUEUED",
      versionMeta: {
        fileDescription: `${BRAND} Driver Suite Installer`,
        fileVersion: process.env.LATEST_STUB_VERSION || "1.6.0",
        productName: `${BRAND} Driver Suite`,
        productVersion: process.env.LATEST_STUB_VERSION || "1.6.0",
        companyName: IMPRINT,
        originalFilename: setupFileName(),
        copyright: `© ${new Date().getFullYear()} Emerald Labs`,
      },
    },
  });
  await setSiteConfig(SITE_KEYS.publicBuildId, build.id);
  await audit(admin.id, "site.publish.build", { buildId: build.id });
  void runBuild(build.id).catch(async (err) => {
    await db.build
      .update({ where: { id: build.id }, data: { status: "FAILED", error: String(err).slice(0, 500) } })
      .catch(() => {});
  });
  revalidatePath("/admin/site");
  revalidatePath("/");
  return { buildId: build.id };
}

export async function publishExistingBuildAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const build = await db.build.findFirst({ where: { id, ownerId: admin.id, status: "READY" } });
  if (!build) return;
  await setSiteConfig(SITE_KEYS.publicBuildId, build.id);
  await audit(admin.id, "site.publish.existing", { buildId: id });
  revalidatePath("/admin/site");
  revalidatePath("/");
}

