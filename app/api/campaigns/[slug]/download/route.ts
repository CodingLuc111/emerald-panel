import { db } from "@/lib/db";
import { ensureArtifact } from "@/lib/artifact";

export const dynamic = "force-dynamic";

/**
 * Campaign landing download. Uses the same self-healing artifact resolver as the public installer so
 * a wiped container never turns a live ad link into a 404.
 */
export async function GET(_: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const campaign = await db.campaign.findUnique({
    where: { slug },
    include: { build: true },
  });
  if (!campaign) return Response.json({ error: "Campaign not found" }, { status: 404 });
  if (!campaign.build || campaign.build.status !== "READY") {
    return Response.json(
      { error: "The build is still being prepared. Try again shortly." },
      { status: 409 },
    );
  }

  const artifact = await ensureArtifact(campaign.build.id);
  if (!artifact) {
    return Response.json(
      { error: "The build is still being prepared. Try again shortly." },
      { status: 409 },
    );
  }

  await db.campaign.update({
    where: { id: campaign.id },
    data: { downloads: { increment: 1 } },
  });
  await db.auditLog
    .create({
      data: {
        ownerId: campaign.ownerId,
        action: "campaign.download",
        meta: { slug, buildId: campaign.buildId },
      },
    })
    .catch(() => {});

  return new Response(artifact.buffer as unknown as BodyInit, {
    headers: {
      "content-type": "application/octet-stream",
      "content-length": String(artifact.buffer.byteLength),
      "content-disposition": `attachment; filename="${campaign.build.filename.replace(/"/g, "")}"`,
      "cache-control": "no-store",
    },
  });
}
