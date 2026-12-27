import { db } from "@/lib/db";
import { getSiteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Public build selector: the configured build wins, otherwise the newest READY artifact. */
export async function resolvePublicBuild() {
  const config = await getSiteConfig();
  if (config.publicBuildId) {
    const pinned = await db.build.findFirst({
      where: { id: config.publicBuildId, status: "READY" },
    });
    if (pinned) return { build: pinned, config };
  }
  const build = await db.build.findFirst({
    where: { status: "READY" },
    orderBy: { createdAt: "desc" },
  });
  return { build, config };
}
