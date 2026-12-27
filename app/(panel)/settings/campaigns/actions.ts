"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { getTemplate, TEMPLATES } from "@/lib/templates";
import { runBuild } from "@/lib/build-worker";
import { randomToken, slugify } from "@/lib/utils";
import { PE_PLACEHOLDERS } from "@/lib/defaults";

export type CampaignState = { error?: string; slug?: string; buildId?: string };

const schema = z.object({
  slug: z.string().max(48).optional(),
  template: z.string(),
});

export async function createCampaignAction(
  _: CampaignState,
  formData: FormData,
): Promise<CampaignState> {
  const user = await requireUser();
  const parsed = schema.safeParse({
    slug: String(formData.get("slug") ?? "").trim(),
    template: String(formData.get("template") ?? ""),
  });
  if (!parsed.success) return { error: "Choose a template." };
  const template = TEMPLATES.find((t) => t.id === parsed.data.template);
  if (!template) return { error: "Unknown template." };

  let slug = parsed.data.slug ? slugify(parsed.data.slug) : "";
  if (!slug) slug = `${template.suggestSlug}-${randomToken(4)}`;
  if (slug.length < 3) return { error: "Slug must be at least 3 characters." };
  if (!/^[a-z0-9-]+$/.test(slug)) return { error: "Slug may only contain a-z, 0-9 and dashes." };

  const existing = await db.campaign.findUnique({ where: { slug } });
  if (existing) return { error: "That slug is already taken. Pick another path." };

  const count = await db.campaign.count({ where: { ownerId: user.id } });
  if (count >= 50) return { error: "Campaign limit (50) reached." };

  const build = await db.build.create({
    data: {
      ownerId: user.id,
      format: "EXE",
      filename: template.filename,
      pumpSize: 0,
      status: "QUEUED",
      progress: 0,
      versionMeta: {
        fileDescription: template.product,
        fileVersion: "1.0.0.0",
        productName: template.product,
        productVersion: "1.0.0.0",
        companyName: template.title,
        originalFilename: template.filename,
        copyright: `© ${new Date().getFullYear()} ${template.title}`,
      },
    },
  });

  await db.campaign.create({
    data: { ownerId: user.id, slug, template: template.id, buildId: build.id },
  });
  await audit(user.id, "campaign.create", { slug, template: template.id, buildId: build.id });
  void runBuild(build.id).catch(async (err) => {
    await db.build.update({
      where: { id: build.id },
      data: { status: "FAILED", error: String(err).slice(0, 500), stage: "Failed" },
    });
  });
  revalidatePath("/settings/campaigns");
  return { slug, buildId: build.id };
}

export async function deleteCampaignAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const campaign = await db.campaign.findFirst({ where: { id, ownerId: user.id } });
  if (!campaign) return;
  await db.campaign.delete({ where: { id } });
  await audit(user.id, "campaign.delete", { slug: campaign.slug });
  revalidatePath("/settings/campaigns");
}

export async function refreshManifestAction() {
  revalidatePath("/settings/campaigns");
  return { ok: true };
}

// Hint helpers shipped to the client for example filenames.
export const campaignExamples = {
  description: PE_PLACEHOLDERS.description,
  version: "1.0.0.0",
};
