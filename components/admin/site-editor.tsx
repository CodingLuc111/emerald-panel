"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  AlertCircle, ArrowUpRight, CheckCircle2, Download, ExternalLink, Eye, Hammer,
  Image as ImageIcon, Layers, Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea, Hint } from "@/components/ui/input";

import {
  saveSiteConfigAction,
  publishInstallerAction,
  publishExistingBuildAction,
  type SiteState,
} from "@/app/(panel)/admin/site/actions";
import { formatBytes, formatDate } from "@/lib/utils";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" size="sm" loading={pending}>
      {pending ? "Saving…" : "Save landing page"}
    </Button>
  );
}

export default function SiteEditor({
  config,
  features,
  builds,
  pinned,
}: {
  config: Record<string, string>;
  features: string[];
  builds: { id: string; filename: string; fileSize: number | null; createdAt: string; status: string }[];
  pinned: { id: string; filename: string; fileSize: number | null } | null;
}) {
  const [state, action] = useActionState<SiteState, FormData>(saveSiteConfigAction, {});
  const [, publish] = useTransition();
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (state.ok) toast.success(state.ok);
    if (state.error) toast.error(state.error);
  }, [state]);

  function compile() {
    setPublishing(true);
    publish(async () => {
      const result = await publishInstallerAction().catch(() => null);
      setPublishing(false);
      if (result?.buildId) {
        toast.success("Installer compiling — it goes live automatically when READY");
      } else {
        toast.error("Could not start the compile");
      }
    });
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <form action={action} className="space-y-4">
        <div className="rounded-card border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <ImageIcon className="size-4 text-ink" />
            <h2 className="text-[13px] font-semibold">Hero copy</h2>
            <Badge variant="outline" className="ml-auto">public</Badge>
          </div>
          <div className="space-y-3">
            <div>
              <Label htmlFor="eyebrow">Eyebrow badge</Label>
              <Input id="eyebrow" name="eyebrow" defaultValue={config.eyebrow} maxLength={60} />
            </div>
            <div>
              <Label htmlFor="headline">Headline</Label>
              <Input id="headline" name="headline" defaultValue={config.headline} maxLength={90} />
              <Hint>Shown as the H1. Keep it under 60 characters for two clean lines.</Hint>
            </div>
            <div>
              <Label htmlFor="subline">Subline</Label>
              <Textarea id="subline" name="subline" defaultValue={config.subline} maxLength={320} rows={3} />
            </div>
            <div>
              <Label htmlFor="telegramUrl">Telegram link (FOR SALE button)</Label>
              <Input id="telegramUrl" name="telegramUrl" defaultValue={config.telegramUrl ?? ""} placeholder="https://t.me/yourname" maxLength={120} />
              <Hint>Opens when someone clicks the FOR SALE pill on the public pages.</Hint>
            </div>
            <div>
              <Label htmlFor="featureList">Feature bullets</Label>
              <Textarea
                id="featureList"
                name="featureList"
                defaultValue={features.join("\n")}
                rows={5}
                placeholder={"One per line\nMax 8 bullets"}
              />
            </div>
          </div>
        </div>

        <div className="rounded-card border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[13px] font-semibold">Sign-ups</h2>
              <p className="mt-0.5 text-[10.5px] text-muted">
                When closed, the landing page hides the register button.
              </p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted">
              Open
              <input
                type="checkbox"
                name="signupOpen"
                defaultChecked={config.signupOpen === "true"}
                className="size-4 accent-emerald"
              />
            </label>
          </div>
          <div className="mt-3 rounded-lg border border-border bg-[#0C110E] p-3 text-[10px] leading-5 text-muted">
            <strong className="text-ink">Visibility model:</strong> self-service users land in
            masked mode — they see a curated preview (5 cookies). Only admins see the full archive.
          </div>
        </div>

        {state.error ? (
          <p className="flex items-start gap-1.5 rounded-input border border-danger/25 bg-danger/[0.06] px-3 py-2 text-[11px] text-red-300">
            <AlertCircle className="mt-0.5 size-3.5" /> {state.error}
          </p>
        ) : null}
        {state.ok ? (
          <p className="flex items-center gap-1.5 text-[11px] text-ink">
            <CheckCircle2 className="size-3.5" /> {state.ok}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <SaveButton />
          <Button asChild variant="secondary" size="sm">
            <Link href="/" target="_blank">
              <Eye /> Preview page
            </Link>
          </Button>
        </div>
      </form>

      <div className="space-y-4">
        <div className="rounded-card border border-white/10 bg-card p-4">
          <div className="flex items-center gap-2 text-[11.5px] font-semibold">
            <Download className="size-3.5 text-ink" /> Live installer
          </div>
          {pinned ? (
            <div className="mt-2 rounded-lg border border-border bg-[#0C110E] p-3">
              <div className="truncate text-[11px] font-medium">{pinned.filename}</div>
              <div className="mt-0.5 text-[9.5px] text-faint">
                {formatBytes(pinned.fileSize)} · pinned
              </div>
            </div>
          ) : (
            <p className="mt-2 text-[10px] text-muted">
              Nothing pinned — the newest READY build of any tenant is served.
            </p>
          )}
          <Button variant="primary" size="sm" className="mt-3 w-full" loading={publishing} onClick={compile}>
            <Hammer /> Compile fresh installer
          </Button>
          <p className="mt-2 text-[9px] leading-4 text-faint">
            Compiles an EXE from the admin account with the current feature flags and pins it.
            Download unlocks automatically at 100%.
          </p>
          <Button asChild variant="ghost" size="sm" className="mt-1 w-full">
            <Link href="/api/public/download" target="_blank">
              Download current <ArrowUpRight className="size-3" />
            </Link>
          </Button>
        </div>

        <div className="rounded-card border border-border bg-card p-4">
          <div className="mb-2 flex items-center gap-2 text-[11.5px] font-semibold">
            <Layers className="size-3.5 text-muted" /> Recent ready builds
          </div>
          {builds.length === 0 ? (
            <p className="text-[10px] text-muted">No ready builds yet.</p>
          ) : (
            <div className="space-y-1.5">
              {builds.map((b) => (
                <div key={b.id} className="flex items-center gap-2 rounded-lg border border-border bg-[#0C110E] px-2 py-1.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[10px] font-medium">{b.filename}</div>
                    <div className="text-[8.5px] text-faint">{formatBytes(b.fileSize)} · {formatDate(b.createdAt).split(",")[0]}</div>
                  </div>
                  <form action={publishExistingBuildAction}>
                    <input type="hidden" name="id" value={b.id} />
                    <Button type="submit" size="sm" variant="ghost" className="h-6 px-1.5 text-[9px]">
                      Pin
                    </Button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-card border border-border bg-[#0D1210] p-4 text-[9.5px] leading-5 text-muted">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-ink">
            <Smartphone className="size-3" /> Campaign pages
          </div>
          Niche campaign landing pages live at <code className="text-ink">/slug</code>. Their copy
          comes from the template library, not this page.
          <Button asChild variant="ghost" size="sm" className="mt-2 h-7 w-full text-[9.5px]">
            <Link href="/settings/campaigns">Open campaigns <ExternalLink className="size-3" /></Link>
          </Button>
        </div>
      </div>
    </div>
  );
}


