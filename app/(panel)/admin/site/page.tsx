import { requireAdmin } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { getSiteConfig, siteFeatures } from "@/lib/site";
import SiteEditor from "@/components/admin/site-editor";

export const metadata = { title: "Landing page" };
export const dynamic = "force-dynamic";

export default async function AdminSitePage() {
  await requireAdmin();
  const config = await getSiteConfig();
  const [builds, pinned] = await Promise.all([
    db.build.findMany({
      where: { status: "READY" },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, filename: true, fileSize: true, createdAt: true, status: true },
    }),
    config.publicBuildId
      ? db.build.findUnique({
          where: { id: config.publicBuildId },
          select: { id: true, filename: true, fileSize: true },
        })
      : Promise.resolve(null),
  ]);

  return (
    <div className="mx-auto max-w-[1250px]">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-emerald">
            Admin · public site
          </div>
          <h1 className="text-[28px] font-bold tracking-[-0.03em] sm:text-h1">Landing page</h1>
          <p className="mt-2 max-w-2xl text-[12.5px] text-muted">
            The front door people see from your ads. Copy, installer pin and sign-up switch —
            everything here is served on <code className="text-emerald">/</code>.
          </p>
        </div>
      </div>
      <SiteEditor
        config={config}
        features={siteFeatures(config.featureList)}
        builds={builds.map((b) => ({ ...b, createdAt: b.createdAt.toISOString() }))}
        pinned={pinned}
      />
    </div>
  );
}

