import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { defaultFeatureConfig, FEATURES } from "@/lib/features";
import { DEFAULT_WORM_MESSAGES } from "@/lib/defaults";
import { BRAND } from "@/lib/brand";

export async function provisionUser(userId: string) {
  await db.$transaction([
    db.featureFlag.createMany({
      data: FEATURES.map((f) => {
        const cfg = defaultFeatureConfig(f.key);
        return {
          ownerId: userId,
          key: f.key,
          enabled: cfg.enabled,
          config: { browsers: cfg.browsers, options: cfg.options },
        };
      }),
      skipDuplicates: true,
    }),
    db.wormMessage.createMany({
      data: DEFAULT_WORM_MESSAGES.map((text, position) => ({
        ownerId: userId,
        position,
        text,
      })),
      skipDuplicates: true,
    }),
    db.oAuthApp.create({
      data: {
        ownerId: userId,
        redirectUri: `${process.env.APP_URL || "http://localhost:3000"}/api/discord/oauth/callback`,
      },
    }),
    db.supportMessage.create({
      data: {
        ownerId: userId,
        role: "support",
        body: "Welcome to {BRAND}. This is your private support thread — ask us anything about builds, campaigns or the API. A human replies within a few hours.",
      },
    }),
  ]);
}

export function AuthHeader({
  title,
  description,
}: {
  title: string;
  description: React.ReactNode;
}) {
  return (
    <div className="mb-8">
      <Link href="/" className="mb-8 inline-flex items-center gap-2.5 lg:hidden">
        <span className="grid size-8 place-items-center rounded-full border border-emerald/30 bg-emerald/10">
          <span className="block size-2.5 rotate-45 rounded-[1px] bg-emerald" />
        </span>
        <span className="text-[14px] font-semibold">{BRAND.toLowerCase()}</span>
      </Link>
      <div className="mb-3 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-emerald">
        <span className="size-1 rounded-full bg-emerald" /> Operator sign-in
      </div>
      <h2 className="text-[30px] font-bold leading-tight tracking-[-0.03em]">{title}</h2>
      <p className="mt-2 text-[12px] leading-5 text-muted">{description}</p>
    </div>
  );
}

export default function AuthPublicLayout() {
  redirect("/login");
}


