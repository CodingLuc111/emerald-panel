import { Globe2 } from "lucide-react";
import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { CampaignStudio } from "@/components/settings/campaign-studio";

export const metadata = { title: "Site Campaigns" };
export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  const user = await requireUser();
  const campaigns = await db.campaign.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    include: { build: { select: { status: true } } },
  });
  const domain = (process.env.NEXT_PUBLIC_TOOLS_DOMAIN || "localhost:3000").replace(/^https?:\/\//, "");
  const appUrl = process.env.APP_URL || "http://localhost:3000";

  return (
    <div className="mx-auto max-w-[1000px]">
      <div className="mb-5">
        <div className="mb-2 flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-faint">
          <Globe2 className="size-3.5 text-emerald" /> Spreader
        </div>
        <h1 className="text-[28px] font-bold tracking-[-0.03em] sm:text-h1">Site Campaigns</h1>
        <p className="mt-2 max-w-2xl text-[12.5px] text-muted">
          Spin up a credible niche landing page with a real stub behind the download button. Views
          and downloads are counted and attributed to this account.
        </p>
      </div>
      <CampaignStudio
        domain={domain}
        appUrl={appUrl}
        campaigns={campaigns.map((c) => ({
          id: c.id,
          slug: c.slug,
          template: c.template,
          views: c.views,
          downloads: c.downloads,
          createdAt: c.createdAt.toISOString(),
          buildStatus: c.build?.status ?? null,
        }))}
      />
    </div>
  );
}
