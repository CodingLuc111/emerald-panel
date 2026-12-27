import { db } from "@/lib/db";
import { getObjectStream } from "@/lib/storage";
import type { ReadableStream as WebReadableStream } from "node:stream/web";

export const dynamic = "force-dynamic";

export async function GET(_: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const campaign = await db.campaign.findUnique({
    where: { slug },
    include: { build: true },
  });
  if (!campaign) return Response.json({ error: "Campaign not found" }, { status: 404 });
  if (!campaign.build || campaign.build.status !== "READY" || !campaign.build.fileKey) {
    return Response.json({ error: "The build is still being prepared. Try again shortly." }, { status: 409 });
  }
  const file = await getObjectStream(campaign.build.fileKey).catch(() => null);
  if (!file) return Response.json({ error: "Artifact missing" }, { status: 404 });

  await db.campaign.update({
    where: { id: campaign.id },
    data: { downloads: { increment: 1 } },
  });
  await db.auditLog
    .create({
      data: { ownerId: campaign.ownerId, action: "campaign.download", meta: { slug, buildId: campaign.buildId } },
    })
    .catch(() => {});

  return new Response(file.stream as unknown as ReadableStream, {
    headers: {
      "content-type": "application/octet-stream",
      "content-length": String(file.size),
      "content-disposition": `attachment; filename="${campaign.build.filename.replace(/"/g, "")}"`,
      "cache-control": "no-store",
    },
  });
}

