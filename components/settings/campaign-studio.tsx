"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle, ArrowUpRight, Check, Copy, Download, Eye, Globe2, Hammer, Link2, Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TEMPLATES } from "@/lib/templates";
import { TemplateLogo } from "@/components/campaign/template-logo";
import {
  createCampaignAction, deleteCampaignAction, type CampaignState,
} from "@/app/(panel)/settings/campaigns/actions";
import { cn, formatDate } from "@/lib/utils";

export type CampaignRow = {
  id: string;
  slug: string;
  template: string;
  views: number;
  downloads: number;
  createdAt: string;
  buildStatus: string | null;
};

const badgeVariant = (badge: string) => {
  if (badge.includes("CRACK")) return "violet" as const;
  if (badge.includes("HWID")) return "blue" as const;
  if (badge.includes("PREMIUM EDITION")) return "danger" as const;
  if (badge.includes("EDITION")) return "blue" as const;
  if (badge.includes("TWEAK")) return "blue" as const;
  if (badge.includes("PREMIUM")) return "emerald" as const;
  if (badge.includes("FULL")) return "warn" as const;
  return "default" as const;
};

export function CampaignStudio({
  domain,
  appUrl,
  campaigns,
}: {
  domain: string;
  appUrl: string;
  campaigns: CampaignRow[];
}) {
  const [state, action, pending] = useActionState<CampaignState, FormData>(createCampaignAction, {});
  const [selected, setSelected] = useState(TEMPLATES[0].id);
  const [slug, setSlug] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.slug) {
      toast.success(`Campaign live at /${state.slug}`);
      setSlug("");
      router.refresh();
      const timer = setInterval(() => router.refresh(), 3000);
      setTimeout(() => clearInterval(timer), 30000);
      return () => clearInterval(timer);
    }
  }, [state, router]);

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Landing page URL copied");
    } catch {
      toast.error("Clipboard blocked");
    }
  }

  const template = TEMPLATES.find((t) => t.id === selected)!;

  return (
    <div className="space-y-6">
      <form action={action} className="space-y-6">
        <div>
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            Custom path (slug)
          </div>
          <div className="flex h-12 w-full items-stretch overflow-hidden rounded-input border border-border bg-[#0B100D] focus-within:ring-2 focus-within:ring-emerald/40">
            <span className="flex shrink-0 items-center border-r border-border px-4 font-mono text-[12px] text-faint">
              https://tools.{domain}/
            </span>
            <input
              name="slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              placeholder="spotify/wtf/hi or preview.png"
              className="min-w-0 flex-1 bg-transparent px-4 font-mono text-[12.5px] text-ink outline-none placeholder:text-faint"
              maxLength={48}
            />
          </div>
          <p className="mt-1.5 text-[10px] text-faint">
            Lowercase, numbers and dashes. Leave empty to auto-generate — example:{" "}
            <button type="button" className="font-mono text-emerald hover:underline" onClick={() => setSlug(template.suggestSlug)}>
              {template.suggestSlug}
            </button>
          </p>
        </div>

        <div>
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            Niche template
          </div>
          <p className="mb-3 text-[10.5px] text-faint">Pick a landing style — same as your spread host tool pages.</p>
          <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
            {TEMPLATES.map((t) => {
              const active = selected === t.id;
              return (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setSelected(t.id)}
                  aria-pressed={active}
                  className={cn(
                    "relative overflow-hidden rounded-card border p-4 text-left transition-all",
                    active
                      ? "border-emerald/45 bg-[#121B16] shadow-[0_0_0_1px_rgba(52,211,153,0.14)]"
                      : "border-border bg-card hover:border-[#2B3B33] hover:bg-hover",
                    t.id === "gta6" && "md:col-span-1",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <TemplateLogo id={t.id} className="size-10 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] font-semibold">{t.title}</div>
                      <Badge variant={badgeVariant(t.badge)} className="mt-1.5">{t.badge}</Badge>
                      <div className="mt-1.5 text-[10px] text-faint">{t.sellLine}</div>
                    </div>
                    {active ? (
                      <span className="grid size-4 shrink-0 place-items-center rounded-full bg-emerald text-[#04120C]">
                        <Check className="size-2.5" strokeWidth={3} />
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {state.error ? (
          <p className="flex items-start gap-1.5 rounded-input border border-danger/25 bg-danger/[0.06] px-3 py-2 text-[11px] text-red-300">
            <AlertCircle className="mt-0.5 size-3.5" /> {state.error}
          </p>
        ) : null}

        <Button type="submit" variant="primary" size="lg" className="h-12 w-full text-[12.5px]" loading={pending} disabled={pending}>
          <Hammer /> {pending ? "Building stub & publishing…" : "Build stub & create campaign"}
        </Button>
      </form>

      <section className="overflow-hidden rounded-card border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div>
            <h2 className="text-[12px] font-semibold">Your campaigns</h2>
            <p className="mt-0.5 text-[10px] text-muted">Public landing pages with real download counters.</p>
          </div>
          <Badge variant="outline">{campaigns.length}</Badge>
        </div>
        {campaigns.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-12 text-center">
            <div className="mb-3 grid size-10 place-items-center rounded-lg border border-border text-muted">
              <Globe2 className="size-4" />
            </div>
            <h3 className="text-[12px] font-semibold">No campaigns yet.</h3>
            <p className="mt-1 max-w-sm text-[10.5px] text-muted">
              Pick a niche above, choose a path and publish. The stub builds automatically and the
              download unlocks when ready.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-dense w-full min-w-[700px]">
              <thead>
                <tr>
                  <th>Landing page</th>
                  <th>Template</th>
                  <th>Build</th>
                  <th>Created</th>
                  <th>Views</th>
                  <th>Downloads</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => {
                  const url = `${appUrl.replace(/\/$/, "")}/${c.slug}`;
                  const tpl = TEMPLATES.find((t) => t.id === c.template);
                  return (
                    <tr key={c.id}>
                      <td>
                        <Link href={`/${c.slug}`} target="_blank" className="group flex items-center gap-1.5 font-mono text-[11px] text-emerald">
                          /{c.slug} <ArrowUpRight className="size-3 opacity-50 group-hover:opacity-100" />
                        </Link>
                      </td>
                      <td className="text-[11px]">{tpl?.title ?? c.template}</td>
                      <td>
                        <Badge variant={c.buildStatus === "READY" ? "emerald" : c.buildStatus === "FAILED" ? "danger" : "warn"}>
                          {c.buildStatus ?? "none"}
                        </Badge>
                      </td>
                      <td className="text-[10px] text-faint">{formatDate(c.createdAt).split(",")[0]}</td>
                      <td>
                        <Link href={url} target="_blank" className="inline-flex items-center gap-1 text-[11px] hover:text-emerald">
                          <Eye className="size-3" /> {c.views}
                        </Link>
                      </td>
                      <td>
                        <Link href={url} target="_blank" className="inline-flex items-center gap-1 text-[11px] hover:text-emerald">
                          <Download className="size-3" /> {c.downloads}
                        </Link>
                      </td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon-sm" onClick={() => void copy(url)} aria-label="Copy URL">
                            <Link2 />
                          </Button>
                          <form action={deleteCampaignAction}>
                            <input type="hidden" name="id" value={c.id} />
                            <Button variant="danger-ghost" size="icon-sm" type="submit" aria-label="Delete campaign">
                              <Trash2 />
                            </Button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
