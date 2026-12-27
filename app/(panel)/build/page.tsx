import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { BuildStudio } from "@/components/build/build-studio";
import { LATEST_STUB_VERSION } from "@/lib/defaults";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Build Studio" };
export const dynamic = "force-dynamic";

export default async function BuildPage() {
  const user = await requireUser();
  const [builds, activeModules] = await Promise.all([
    db.build.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        format: true,
        filename: true,
        pumpSize: true,
        status: true,
        progress: true,
        stage: true,
        error: true,
        fileUrl: true,
        fileSize: true,
        createdAt: true,
        advancedZip: true,
      },
    }),
    db.featureFlag.count({ where: { ownerId: user.id, enabled: true } }),
  ]);

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-[30px] font-bold tracking-[-0.03em]">Build Executable</h1>
        <div className="mt-1.5 flex items-center gap-2 text-[11px] text-muted">
          Latest stub: {LATEST_STUB_VERSION}
          <Badge variant="emerald">Latest</Badge>
        </div>
      </div>
      <BuildStudio
        recent={builds.map((b) => ({ ...b, createdAt: b.createdAt.toISOString() }))}
        activeModules={activeModules}
      />
    </div>
  );
}
