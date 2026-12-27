import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const campaign = await db.campaign.findUnique({
    where: { slug },
    select: { views: true, downloads: true, build: { select: { status: true, filename: true, fileSize: true } } },
  });
  if (!campaign) return Response.json({ ready: false }, { status: 404 });
  return Response.json({
    ready: campaign.build?.status === "READY",
    status: campaign.build?.status ?? "MISSING",
    filename: campaign.build?.filename,
    size: campaign.build?.fileSize,
    views: campaign.views,
    downloads: campaign.downloads,
  });
}
