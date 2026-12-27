import { requireUser } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { FeaturesManager } from "@/components/settings/features-manager";
import { defaultFeatureConfig, FEATURES } from "@/lib/features";
import { defaultBrowserConfig, type BrowserConfig } from "@/lib/browsers";

export const metadata = { title: "General Features" };
export const dynamic = "force-dynamic";

export default async function FeaturesPage() {
  const user = await requireUser();
  const stored = await db.featureFlag.findMany({ where: { ownerId: user.id } });
  const flags = FEATURES.map((f) => {
    const row = stored.find((s) => s.key === f.key);
    const cfg = defaultFeatureConfig(f.key);
    return {
      key: f.key,
      enabled: row?.enabled ?? cfg.enabled,
      config: (row?.config as Record<string, unknown> | null) ?? { options: cfg.options },
    };
  });
  const browserRow = stored.find((s) => s.key === "browser_extraction");
  const fallback = defaultBrowserConfig();
  const raw = (browserRow?.config ?? {}) as Partial<BrowserConfig>;
  const browsers: BrowserConfig = {
    browsers: Array.isArray(raw.browsers) ? raw.browsers : fallback.browsers,
    dataTypes: raw.dataTypes && typeof raw.dataTypes === "object" ? raw.dataTypes : fallback.dataTypes,
  };

  return (
    <div className="mx-auto max-w-[900px]">
      <div className="mb-5">
        <h1 className="text-[30px] font-bold tracking-[-0.03em]">General Features</h1>
        <p className="mt-1.5 text-[11.5px] text-muted">
          Decide what the stub collects before it is compiled.
        </p>
      </div>
      <FeaturesManager initialFlags={flags} initialBrowsers={browsers} />
    </div>
  );
}
