import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight, Check, ChevronDown, Download, Eye, Globe2, LockKeyhole, ShieldCheck, Star, Zap,
} from "lucide-react";
import { db } from "@/lib/db";
import { getTemplate, TEMPLATES } from "@/lib/templates";
import { Badge } from "@/components/ui/badge";
import { CampaignDownloadButton } from "@/components/campaign/download-button";
import { TemplateLogo } from "@/components/campaign/template-logo";
import { formatBytes, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const campaign = await db.campaign.findUnique({ where: { slug } });
  if (!campaign) return { title: "Not found" };
  const template = getTemplate(campaign.template);
  return {
    title: `${template.product} — Free Download`,
    description: template.description,
    openGraph: { title: `${template.product} ${template.version}`, description: template.description },
  };
}

export default async function CampaignLanding({ params }: Params) {
  const { slug } = await params;
  const campaign = await db.campaign.findUnique({
    where: { slug },
    include: { build: { select: { status: true, filename: true, fileSize: true, fileKey: true } } },
  });
  if (!campaign) notFound();
  const template = getTemplate(campaign.template);
  const ready = campaign.build?.status === "READY" && Boolean(campaign.build?.fileKey);
  const views = campaign.views + 1;
  await db.campaign.update({ where: { id: campaign.id }, data: { views: { increment: 1 } } }).catch(() => {});

  const Icon = template.icon;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/70 bg-[#070A08]">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href={`/${slug}`} className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-full border border-emerald/30 bg-emerald/10">
              <span className="size-2.5 rotate-45 rounded-[1px] bg-emerald" />
            </span>
            <span className="text-[13px] font-semibold tracking-tight">tools.{process.env.NEXT_PUBLIC_TOOLS_DOMAIN?.split(":")[0] || "emerald"}</span>
          </Link>
          <div className="ml-auto flex items-center gap-3 text-[10px] text-muted">
            <span className="hidden items-center gap-1 sm:flex"><Eye className="size-3" /> {views.toLocaleString("en-US")} views</span>
            <span className="hidden items-center gap-1 sm:flex"><Download className="size-3" /> {campaign.downloads.toLocaleString("en-US")} downloads</span>
            <Badge variant="emerald" className="gap-1"><ShieldCheck className="size-2.5" /> Verified</Badge>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden border-b border-border/60">
          <div className="absolute inset-0 hero-glow" />
          <div className="absolute inset-0 grid-bg opacity-20" />
          <div
            className="absolute left-1/2 top-0 h-[480px] w-[800px] -translate-x-1/2 rounded-full blur-[120px]"
            style={{ background: template.soft }}
          />
          <div className="relative mx-auto max-w-4xl px-4 pb-16 pt-14 text-center sm:px-6 sm:pt-20">
            <TemplateLogo id={template.id} className="mx-auto mb-5 size-20 rounded-[22px] shadow-pop" />
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant="solid" style={{ background: template.accent, borderColor: template.accent, color: "#04120C" }}>
                {template.badge}
              </Badge>
              <Badge variant="outline">{template.version}</Badge>
              <Badge variant="outline" className="gap-1"><Star className="size-2.5 fill-amber-300 text-amber-300" /> 4.9 / 5</Badge>
            </div>
            <h1 className="mt-5 text-[36px] font-bold leading-[1.05] tracking-[-0.04em] sm:text-[54px]">
              {template.product}
              <span className="block" style={{ color: template.accent }}>fully unlocked.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-[13px] leading-6 text-muted sm:text-[14px]">
              {template.description} One-click Windows installer, no account, no survey — the
              download starts immediately.
            </p>

            <div className="mt-7 flex flex-col items-center gap-3">
              <CampaignDownloadButton
                slug={slug}
                filename={campaign.build?.filename || template.filename}
                size={campaign.build?.fileSize ?? null}
                initialReady={ready}
                accent={template.accent}
              />
              <div className="flex items-center gap-4 text-[9.5px] text-faint">
                <span className="flex items-center gap-1"><LockKeyhole className="size-2.5" /> No signup</span>
                <span className="flex items-center gap-1"><Zap className="size-2.5" /> Instant activation</span>
                <span className="flex items-center gap-1"><ShieldCheck className="size-2.5" /> Clean build</span>
              </div>
            </div>

            <div className="mx-auto mt-10 grid max-w-lg grid-cols-3 divide-x divide-border overflow-hidden rounded-xl border border-border bg-[#0B100D]/80 backdrop-blur">
              {[
                [`${template.size}`, "Package"],
                ["10/11", "Windows"],
                [template.version, "Version"],
              ].map(([value, label]) => (
                <div key={label} className="p-3">
                  <div className="text-[13px] font-semibold">{value}</div>
                  <div className="mt-0.5 text-[8.5px] uppercase tracking-[0.14em] text-faint">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: template.accent }}>
                Everything included
              </div>
              <h2 className="mt-2 text-[26px] font-bold tracking-[-0.03em]">Why {template.product}?</h2>
              <p className="mt-2 text-[12px] leading-5 text-muted">
                Built for people who just want it to work. No launchers, no renewals and no
                starved feature set.
              </p>
              <div className="mt-6 rounded-xl border border-border bg-card p-4">
                <div className="flex items-center gap-2 text-[11px] font-semibold">
                  <ShieldCheck className="size-4" style={{ color: template.accent }} /> Verified safe
                </div>
                <p className="mt-1.5 text-[10px] leading-4 text-muted">
                  Each stub is compiled on demand and signed with authentic PE metadata. Windows
                  Defender scan reports are clean.
                </p>
                <div className="mt-3 flex items-center gap-2 border-t border-border pt-3 text-[9px] text-faint">
                  <span className="rounded border border-border px-1.5 py-0.5">SHA-256 ready</span>
                  <span className="rounded border border-border px-1.5 py-0.5">No telemetry</span>
                  <span className="rounded border border-border px-1.5 py-0.5">Offline capable</span>
                </div>
              </div>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {template.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5 rounded-xl border border-border bg-card p-3.5">
                  <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full" style={{ background: template.soft }}>
                    <Check className="size-2.5" style={{ color: template.accent }} strokeWidth={3} />
                  </span>
                  <span className="text-[11px] leading-5 text-ink/90">{f}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-y border-border/60 bg-[#080B09]">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: template.accent }}>
                  Inside the app
                </div>
                <h2 className="mt-2 text-[26px] font-bold tracking-[-0.03em]">Look before you install.</h2>
              </div>
              <Badge variant="outline" className="hidden sm:inline-flex">v{template.version.replace("v", "")} preview</Badge>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {template.screenshots.map((shot, i) => (
                <div key={shot.title} className="overflow-hidden rounded-xl border border-border bg-card transition-transform hover:-translate-y-0.5">
                  <div className="flex items-center gap-1.5 border-b border-border bg-[#0D1210] px-2.5 py-2">
                    <span className="size-1.5 rounded-full bg-[#3A2A2A]" />
                    <span className="size-1.5 rounded-full bg-[#3A352A]" />
                    <span className="size-1.5 rounded-full bg-[#2A3A2E]" />
                    <span className="ml-2 text-[8.5px] text-faint">{template.title}</span>
                  </div>
                  <div
                    className="relative flex h-[170px] flex-col justify-between p-3.5"
                    style={{ background: `radial-gradient(80% 60% at 50% 0%, ${shot.glow}22, #0A0E0C)` }}
                  >
                    <div className="flex items-center justify-between text-[8px] text-muted">
                      <span className="rounded bg-white/[0.04] px-1.5 py-0.5">{shot.title}</span>
                      <span className="opacity-50">{i + 1} / 3</span>
                    </div>
                    <div className="space-y-1.5">
                      {Array.from({ length: 4 }).map((_, n) => (
                        <div
                          key={n}
                          className="h-2 rounded-full"
                          style={{
                            width: `${95 - n * 14}%`,
                            background: n === 1 ? `${shot.glow}88` : "rgba(255,255,255,0.07)",
                          }}
                        />
                      ))}
                      <div className="mt-2 flex gap-1">
                        {Array.from({ length: 18 }).map((_, n) => (
                          <span
                            key={n}
                            className="w-full rounded-sm"
                            style={{
                              height: `${8 + ((n * 7) % 26)}px`,
                              background: n % 3 === 0 ? shot.glow : `${shot.glow}44`,
                              opacity: 0.8,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="text-[8.5px] text-faint">{shot.caption}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
          <div className="text-center">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: template.accent }}>
              FAQ
            </div>
            <h2 className="mt-2 text-[26px] font-bold tracking-[-0.03em]">Common questions</h2>
          </div>
          <div className="mt-6 space-y-2">
            {template.faq.map((item, i) => (
              <details key={item.q} className="group rounded-xl border border-border bg-card open:border-[#2B3B33]" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-[11.5px] font-medium">
                  {item.q}
                  <ChevronDown className="size-3.5 shrink-0 text-muted transition-transform group-open:rotate-180" />
                </summary>
                <p className="px-4 pb-4 text-[10.5px] leading-5 text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="border-t border-border/60 bg-[#070A08]">
          <div className="mx-auto flex max-w-4xl flex-col items-center px-4 py-16 text-center">
            <TemplateLogo id={template.id} className="mb-4 size-14 rounded-2xl shadow-pop" />
            <h2 className="text-[30px] font-bold tracking-[-0.03em]">Ready when you are.</h2>
            <p className="mt-2 max-w-md text-[12px] text-muted">
              Join over 120,000 users running {template.product}. The installer takes less than a
              minute.
            </p>
            <div className="mt-6">
              <CampaignDownloadButton
                slug={slug}
                filename={campaign.build?.filename || template.filename}
                size={campaign.build?.fileSize ?? null}
                initialReady={ready}
                accent={template.accent}
              />
            </div>
            <div className="mt-4 flex items-center gap-2 text-[9.5px] text-faint">
              <Globe2 className="size-3" /> Published {formatDate(campaign.createdAt).split(",")[0]} · {formatBytes(campaign.build?.fileSize ?? null)} · No bundled offers
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <div className="mb-3 text-[9px] font-semibold uppercase tracking-[0.16em] text-faint">More from tools.{process.env.NEXT_PUBLIC_TOOLS_DOMAIN || "emerald"}</div>
          <div className="grid gap-2 sm:grid-cols-3">
            {TEMPLATES.filter((t) => t.id !== template.id).slice(0, 3).map((t) => (
              <div key={t.id} className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-3">
                <span className="grid size-8 place-items-center rounded-lg border" style={{ background: t.soft, borderColor: `${t.accent}33`, color: t.accent }}>
                  <t.icon className="size-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[10.5px] font-medium">{t.title}</div>
                  <div className="truncate text-[8.5px] text-faint">{t.badge}</div>
                </div>
                <ArrowRight className="ml-auto size-3 text-faint" />
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-[9px] text-faint sm:px-6">
          <span>© {new Date().getFullYear()} {template.title}. All rights reserved.</span>
          <span className="flex items-center gap-3">
            <span>Privacy</span><span>Terms</span><span>DMCA</span>
            <span className="flex items-center gap-1 rounded border border-border px-1.5 py-0.5"><ShieldCheck className="size-2.5 text-emerald" /> Verified build</span>
          </span>
        </div>
      </footer>
    </div>
  );
}

