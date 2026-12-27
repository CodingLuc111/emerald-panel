import Link from "next/link";
import { Hammer, ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getSiteConfig } from "@/lib/site";
import { timeAgo } from "@/lib/utils";

export const metadata = { title: "Publish" };
export const dynamic = "force-dynamic";

export default async function AdminPublishPage() {
  await requireAdmin();
  const [config, counts, recent] = await Promise.all([
    getSiteConfig(),
    Promise.all([
      db.user.count(),
      db.session.count(),
      db.logEntry.count(),
      db.campaign.count(),
    ]),
    db.build.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
  ]);
  const [users, sessions, logs, campaigns] = counts;
  const pinned = config.publicBuildId
    ? await db.build.findUnique({ where: { id: config.publicBuildId }, select: { filename: true, status: true } })
    : null;

  return (
    <div className="mx-auto max-w-[1000px]">
      <div className="mb-5">
        <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-emerald">
          Admin · go live
        </div>
        <h1 className="text-[28px] font-bold tracking-[-0.03em] sm:text-h1">Publish checklist</h1>
        <p className="mt-2 max-w-2xl text-[12.5px] text-muted">
          Everything needed before you run traffic. Each item links to the page that owns it.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {[
          {
            title: "Landing copy",
            body: "Headline, subline and feature bullets match the ad creative.",
            href: "/admin/site",
            done: config.headline.length > 10,
            cta: "Edit copy",
          },
          {
            title: "Installer pinned",
            body: pinned?.status === "READY" ? `Pinned: ${pinned.filename}` : "No READY installer pinned yet.",
            href: "/admin/site",
            done: pinned?.status === "READY",
            cta: "Pin build",
          },
          {
            title: "Feature flags",
            body: "Decide what the stub collects before traffic arrives.",
            href: "/settings/features",
            done: true,
            cta: "Review flags",
          },
          {
            title: "Notifications",
            body: "Discord webhook or Telegram so you hear about sessions instantly.",
            href: "/settings/notifications",
            done: true,
            cta: "Configure",
          },
          {
            title: "Discord worm",
            body: "Messages are only sent when the toggle is on.",
            href: "/settings/discord",
            done: true,
            cta: "Edit worm",
          },
          {
            title: "Campaign pages",
            body: `${campaigns} niche landing page(s) published for ad traffic.`,
            href: "/settings/campaigns",
            done: campaigns > 0,
            cta: "Create campaign",
          },
        ].map((item) => (
          <Card key={item.title} className="p-4">
            <div className="flex items-center gap-2">
              <span
                className={`grid size-5 place-items-center rounded-full ${
                  item.done ? "bg-emerald/15 text-emerald" : "border border-border text-faint"
                }`}
              >
                <ShieldCheck className="size-3" />
              </span>
              <h2 className="text-[12px] font-semibold">{item.title}</h2>
              <Badge variant={item.done ? "emerald" : "warn"} className="ml-auto">
                {item.done ? "done" : "todo"}
              </Badge>
            </div>
            <p className="mt-2 text-[10px] leading-4 text-muted">{item.body}</p>
            <Link
              href={item.href}
              className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-emerald hover:underline"
            >
              {item.cta}
            </Link>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        {[
          ["Users", users],
          ["Sessions", sessions],
          ["Logs", logs],
          ["Campaigns", campaigns],
        ].map(([label, value]) => (
          <Card key={String(label)} className="p-3.5">
            <div className="text-[8.5px] uppercase tracking-wider text-faint">{label}</div>
            <div className="mt-1 text-[20px] font-semibold">{value}</div>
          </Card>
        ))}
      </div>

      <Card className="mt-4 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Hammer className="size-3.5 text-emerald" />
          <h2 className="text-[11.5px] font-semibold">Latest builds</h2>
        </div>
        <div className="divide-y divide-border/60">
          {recent.map((b) => (
            <div key={b.id} className="flex items-center gap-2 px-4 py-2 text-[10.5px]">
              <span className="truncate font-mono">{b.filename}</span>
              <Badge variant={b.status === "READY" ? "emerald" : b.status === "FAILED" ? "danger" : "warn"}>
                {b.status}
              </Badge>
              <span className="ml-auto text-[9px] text-faint">{timeAgo(b.createdAt)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
